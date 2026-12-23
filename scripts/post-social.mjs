import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import {
  UNIT_1000_NUTS,
  formatPriceValue,
  getRowUnitMode,
} from '../src/utils/priceUnits.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const STATE_FILE = path.join(__dirname, '.last-posted-date.txt');

// Load .env without external dependencies
const envPath = path.join(ROOT_DIR, '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
    }
  }
}

// Register Windows Kannada-capable system fonts (Nirmala UI) for clean Kannada rendering on canvas
for (const fontPath of [
  'C:\\Windows\\Fonts\\Nirmala.ttf',
  'C:\\Windows\\Fonts\\NirmalaB.ttf',
  'C:\\Windows\\Fonts\\NirmalaS.ttf',
]) {
  try {
    if (fs.existsSync(fontPath)) {
      GlobalFonts.registerFromPath(fontPath, 'Nirmala UI');
    }
  } catch {
    // Fallback to default system fonts if unavailable
  }
}

const {
  VITE_SUPABASE_URL,
  SUPABASE_SECRET_KEY,
  GEMINI_API_KEY,
  META_ACCESS_TOKEN,
  META_PAGE_ID,
  META_IG_USER_ID,
} = process.env;

const SITE_URL = 'https://www.karnatakamandi.com';
const DISPLAY_URL = 'www.karnatakamandi.com';
const GRAPH_BASE = 'https://graph.facebook.com/v25.0';
const BUCKET_NAME = 'social-cards';
const CLEANUP_RETENTION_DAYS = 30;

const HASHTAGS = [
  '#KarnatakaMandiPrices',
  '#KarnatakaMarketRates',
  '#TodayMandiRates',
  '#KarnatakaFarmers',
  '#ರೈತರು',
  '#ರೈತರಮಾಹಿತಿ',
  '#ಕೃಷಿಬೆಲೆ',
  '#ಇಂದಿನಮಾರುಕಟ್ಟೆಬೆಲೆ',
  '#APMCPrices',
  '#APMCMarket',
  '#AgricultureKarnataka',
  '#FarmerUpdates',
  '#CropPrices',
  '#WholesaleMarket',
  '#ಕೃಷಿಮಾರುಕಟ್ಟೆ',
  '#ರೈತಬಾಂಧವರು',
  '#KarnatakaAgriculture',
  '#MarketPriceToday',
  '#ಬೆಳೆಬೆಲೆ',
  '#ಕೃಷಿಸುದ್ದಿ',
].join(' ');

// Exact 4-crop order: Coconut, Arecanut, Copra, Banana
const TARGET_CROPS = [
  {
    key: 'COCONUT',
    labelEn: 'Coconut',
    labelKn: 'ತೆಂಗಿನಕಾಯಿ',
    filterQuery: 'commodity=ilike.*Coconut*&commodity=not.ilike.*Copra*',
  },
  {
    key: 'ARECANUT',
    labelEn: 'Arecanut',
    labelKn: 'ಅಡಿಕೆ',
    filterQuery: 'or=(commodity.ilike.*Areca*,commodity.ilike.*Betel*)',
  },
  {
    key: 'COPRA',
    labelEn: 'Copra',
    labelKn: 'ಕೊಬ್ಬರಿ',
    filterQuery: 'commodity=ilike.*Copra*',
  },
  {
    key: 'BANANA',
    labelEn: 'Banana',
    labelKn: 'ಬಾಳೆಹಣ್ಣು',
    filterQuery: 'commodity=ilike.*Banana*',
  },
];

function formatINR(num) {
  return `₹${Math.round(Number(num)).toLocaleString('en-IN')}`;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchTopMarketsByCrop() {
  const headers = {
    apikey: SUPABASE_SECRET_KEY,
    Authorization: `Bearer ${SUPABASE_SECRET_KEY}`,
  };

  // 1. Get latest global auction date in database
  const dateRes = await fetch(
    `${VITE_SUPABASE_URL}/rest/v1/mandi_prices?select=price_date&order=price_date.desc&limit=1`,
    { headers }
  );
  const dateRows = await dateRes.json();
  const latestDate = dateRows?.[0]?.price_date;
  if (!latestDate) throw new Error('No records found in mandi_prices.');

  // 2. Skip if already posted for this auction date
  if (fs.existsSync(STATE_FILE) && fs.readFileSync(STATE_FILE, 'utf8').trim() === latestDate) {
    console.log(`Already posted for ${latestDate}. Skipping duplicate post.`);
    return null;
  }

  // 3. For each of the 4 crops, find its own most recent auction date & highest modal rate
  const topCrops = await Promise.all(
    TARGET_CROPS.map(async (crop) => {
      const cropDateRes = await fetch(
        `${VITE_SUPABASE_URL}/rest/v1/mandi_prices?select=price_date&${crop.filterQuery}&order=price_date.desc&limit=1`,
        { headers }
      );
      const cropDateRows = await cropDateRes.json();
      const cropLatestDate = cropDateRows?.[0]?.price_date;

      if (!cropLatestDate) {
        return { ...crop, top: null };
      }

      const rowsRes = await fetch(
        `${VITE_SUPABASE_URL}/rest/v1/mandi_prices?select=market,district,commodity,variety,min_price,max_price,modal_price,unit,price_date&${crop.filterQuery}&price_date=eq.${cropLatestDate}&order=modal_price.desc&limit=50`,
        { headers }
      );
      const rows = await rowsRes.json();
      const topRow = Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
      return { ...crop, top: topRow };
    })
  );

  const validCrops = topCrops.filter((c) => c.top !== null);
  if (validCrops.length === 0) {
    throw new Error('No matching target crops found in mandi_prices.');
  }

  return { latestDate, topCrops: validCrops };
}

async function generateGeminiCaption(latestDate, topCrops, lang) {
  const isKn = lang === 'KN';

  const formatCropUnitLine = (c, forKn) => {
    const mode = getRowUnitMode(c.top);
    if (mode === UNIT_1000_NUTS) {
      const perNut = formatPriceValue(c.top.modal_price, 'KG', mode);
      return forKn
        ? `${formatINR(c.top.modal_price)}/1,000 ಕಾಯಿ (≈ ${perNut}/ಕಾಯಿ)`
        : `${formatINR(c.top.modal_price)}/1,000 nuts (≈ ${perNut}/nut)`;
    }
    return forKn
      ? `${formatINR(c.top.modal_price)}/ಕ್ವಿಂಟಾಲ್`
      : `${formatINR(c.top.modal_price)}/Qtl`;
  };

  const summaryLines = topCrops
    .map(
      (c) =>
        `- ${isKn ? c.labelKn : c.labelEn}: ${formatCropUnitLine(c, isKn)} at ${c.top.market} (${c.top.district}) [Date: ${c.top.price_date}]`
    )
    .join('\n');

  const fallbackBody = isKn
    ? [
        `🌾 ಕರ್ನಾಟಕ ಪ್ರಮುಖ APMC ಮಾರುಕಟ್ಟೆ ದರಗಳು (${latestDate})`,
        '',
        ...topCrops.map(
          (c) =>
            `• ${c.labelKn}: ${formatCropUnitLine(c, true)} — ${c.top.market} (${c.top.district})`
        ),
        '',
        `ಎಲ್ಲಾ ಜಿಲ್ಲೆಗಳ ದರ, ₹/ಕೆ.ಜಿ ಬೆಲೆ ಹಾಗೂ 7 ದಿನಗಳ ದರ ಏರಿಳಿತ ನೋಡಿ: ${SITE_URL}`,
      ].join('\n')
    : [
        `🌾 Karnataka Top APMC Mandi Rates (${latestDate})`,
        '',
        ...topCrops.map(
          (c) =>
            `• ${c.labelEn}: ${formatCropUnitLine(c, false)} — ${c.top.market} (${c.top.district})`
        ),
        '',
        `Check all district rates, ₹/Kg prices & 7-day trends: ${SITE_URL}`,
      ].join('\n');

  if (!GEMINI_API_KEY) {
    return `${fallbackBody}\n\n${HASHTAGS}`;
  }

  try {
    const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
    const prompt = isKn
      ? `ಕರ್ನಾಟಕದ ರೈತರು ಮತ್ತು ಹೋಲ್‌ಸೇಲ್ ವ್ಯಾಪಾರಿಗಳಿಗಾಗಿ ಇಂದಿನ ಪ್ರಮುಖ APMC ಮಾರುಕಟ್ಟೆ ದರಗಳ (${latestDate}) ಬಗ್ಗೆ ಸಂಪೂರ್ಣ ಕನ್ನಡದಲ್ಲಿ ಸಂಕ್ಷಿಪ್ತ ಮತ್ತು ಆಕರ್ಷಕ ಸೋಶಿಯಲ್ ಮೀಡಿಯಾ ಪೋಸ್ಟ್ ಬರೆಯಿರಿ (750 ಅಕ್ಷರಗಳ ಒಳಗೆ):

${summaryLines}

ನಿಯಮಗಳು:
- ಕೇವಲ ಕನ್ನಡ ಭಾಷೆಯಲ್ಲಿ ಬರೆಯಿರಿ (ಮಾರುಕಟ್ಟೆ ಹೆಸರು ಮತ್ತು ಸಂಖ್ಯೆಗಳನ್ನು ನಿಖರವಾಗಿ ಉಳಿಸಿ).
- ಪ್ರತಿ ಬೆಳೆಯ ನಿಖರ ಮಾನದಂಡವನ್ನು (1,000 ಕಾಯಿ / ಕಾಯಿ ಅಥವಾ ಕ್ವಿಂಟಾಲ್) ಹಾಗೆಯೇ ಉಳಿಸಿ. ತೆಂಗಿನಕಾಯಿ ದರವನ್ನು ಕ್ವಿಂಟಾಲ್ ಎಂದು ಬರೆಯಬೇಡಿ.
- ಇದೇ ಕ್ರಮವನ್ನು ಪಾಲಿಸಿ: ತೆಂಗಿನಕಾಯಿ, ಅಡಿಕೆ, ಕೊಬ್ಬರಿ, ಬಾಳೆಹಣ್ಣು.
- ಕೊನೆಯಲ್ಲಿ ಎಲ್ಲಾ ಜಿಲ್ಲೆಗಳ ದರ, ₹/ಕೆ.ಜಿ ಪರಿವರ್ತನೆ ಮತ್ತು 7 ದಿನಗಳ ಟ್ರೆಂಡ್ ನೋಡಲು ${SITE_URL} (${DISPLAY_URL}) ಭೇಟಿ ನೀಡುವಂತೆ ತಿಳಿಸಿ.
- ಯಾವುದೇ ಹ್ಯಾಶ್‌ಟ್ಯಾಗ್‌ಗಳನ್ನು ನೀವೇ ಸೇರಿಸಬೇಡಿ (ನಾವು ಅವುಗಳನ್ನು ಕೆಳಗೆ ಪ್ರತ್ಯೇಕವಾಗಿ ಸೇರಿಸುತ್ತೇವೆ).
- ಕೇವಲ ಪೋಸ್ಟ್ ಪಠ್ಯವನ್ನು ಮಾತ್ರ ಹಿಂತಿರುಗಿಸಿ.`
      : `Write a concise, engaging social media post in English ONLY (under 750 characters) for Karnataka farmers and wholesale traders summarizing today's Top Market by Crop APMC modal prices (${latestDate}):

${summaryLines}

Requirements:
- Write strictly in clear English (no Kannada text in this version).
- Keep the exact order: Coconut, Arecanut, Copra, Banana.
- Keep all numbers, dates, units (1,000 nuts / per nut vs. Quintal), and market names exact. Do NOT label Coconut as per Quintal when listed per 1,000 nuts.
- End with a clear call to action to check full district rates, ₹/Kg conversion, and 7-day trends at ${SITE_URL} (${DISPLAY_URL}).
- Do NOT include hashtags (they will be appended automatically).
- Return ONLY the post caption text.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: prompt,
    });

    const text = response?.text?.trim();
    const bodyText = text || fallbackBody;
    return `${bodyText}\n\n${HASHTAGS}`;
  } catch (err) {
    console.warn(`Gemini ${lang} caption failed, using fallback:`, err.message);
    return `${fallbackBody}\n\n${HASHTAGS}`;
  }
}

async function renderRateCardJpeg(latestDate, topCrops, lang) {
  const isKn = lang === 'KN';
  const width = 1080;
  const height = 1080;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const fontFamily = '"Nirmala UI", "Noto Sans Kannada", Sans';

  // Background
  ctx.fillStyle = '#f8f5fc';
  ctx.fillRect(0, 0, width, height);

  // Top Plum Header (#42145f)
  const headerGrad = ctx.createLinearGradient(0, 0, width, 230);
  headerGrad.addColorStop(0, '#280a3b');
  headerGrad.addColorStop(1, '#42145f');
  ctx.fillStyle = headerGrad;
  ctx.fillRect(0, 0, width, 230);

  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 46px ${fontFamily}`;
  ctx.fillText(isKn ? 'ಕರ್ನಾಟಕ ಮಂಡಿ' : 'KARNATAKA MANDI', 64, 92);

  ctx.fillStyle = '#e9d8fd';
  ctx.font = `600 26px ${fontFamily}`;
  ctx.fillText(
    isKn
      ? 'ಪ್ರಮುಖ ಬೆಳೆಗಳ ಅಗ್ರ ಮಾರುಕಟ್ಟೆ • APMC ಮಾದರಿ ದರಗಳು'
      : 'TOP MARKET BY CROP • APMC MODAL RATES',
    64,
    142
  );

  // Latest Date Badge
  ctx.fillStyle = '#16a34a';
  ctx.beginPath();
  ctx.roundRect(64, 166, 360, 42, 21);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 21px ${fontFamily}`;
  ctx.fillText(
    isKn ? `● ನವೀಕರಿಸಿದ ದಿನಾಂಕ: ${latestDate}` : `● Updated: ${latestDate}`,
    84,
    194
  );

  // 2x2 Crop Cards (1: Coconut, 2: Arecanut, 3: Copra, 4: Banana)
  const cardW = 456;
  const cardH = 310;
  const startX = 64;
  const startY = 270;
  const gap = 40;

  topCrops.slice(0, 4).forEach((item, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = startX + col * (cardW + gap);
    const y = startY + row * (cardH + gap);

    // Card surface
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(x, y, cardW, cardH, 24);
    ctx.fill();
    ctx.strokeStyle = '#dfd0ec';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Top accent bar
    ctx.fillStyle = '#42145f';
    ctx.beginPath();
    ctx.roundRect(x, y, cardW, 14, [24, 24, 0, 0]);
    ctx.fill();

    // Crop Title
    ctx.fillStyle = '#280a3b';
    ctx.font = `bold 32px ${fontFamily}`;
    ctx.fillText(isKn ? item.labelKn : item.labelEn.toUpperCase(), x + 30, y + 66);

    // Per-crop auction date pill (top-right of card)
    ctx.fillStyle = '#f3e8ff';
    ctx.beginPath();
    ctx.roundRect(x + cardW - 156, y + 36, 128, 34, 10);
    ctx.fill();
    ctx.fillStyle = '#42145f';
    ctx.font = `bold 18px ${fontFamily}`;
    ctx.fillText(item.top.price_date, x + cardW - 144, y + 59);

    // Modal Price
    ctx.fillStyle = '#42145f';
    ctx.font = `bold 52px ${fontFamily}`;
    ctx.fillText(formatINR(item.top.modal_price), x + 30, y + 142);

    const unitMode = getRowUnitMode(item.top);
    const isPer1000Nuts = unitMode === UNIT_1000_NUTS;
    const perNut = isPer1000Nuts ? formatPriceValue(item.top.modal_price, 'KG', unitMode) : null;
    ctx.fillStyle = '#6b7280';
    ctx.font = `600 20px ${fontFamily}`;
    ctx.fillText(
      isPer1000Nuts
        ? isKn
          ? `1,000 ಕಾಯಿಗೆ (≈ ${perNut}/ಕಾಯಿ)`
          : `per 1,000 nuts (≈ ${perNut}/nut)`
        : isKn
        ? 'ಪ್ರತಿ ಕ್ವಿಂಟಾಲ್‌ಗೆ (100 ಕೆ.ಜಿ)'
        : 'per Quintal (100 kg)',
      x + 30,
      y + 178
    );

    // Top Market & District
    ctx.fillStyle = '#f3e8ff';
    ctx.beginPath();
    ctx.roundRect(x + 26, y + 204, cardW - 52, 80, 14);
    ctx.fill();

    ctx.fillStyle = '#42145f';
    ctx.font = `bold 22px ${fontFamily}`;
    const marketName = String(item.top.market || '').slice(0, 26);
    ctx.fillText(`🏆 ${marketName}`, x + 42, y + 240);

    ctx.fillStyle = '#4b5563';
    ctx.font = `20px ${fontFamily}`;
    ctx.fillText(
      isKn ? `ಜಿಲ್ಲೆ: ${item.top.district}` : `District: ${item.top.district}`,
      x + 42,
      y + 270
    );
  });

  // Footer CTA Strip
  ctx.fillStyle = '#280a3b';
  ctx.fillRect(0, 955, width, 125);

  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 25px ${fontFamily}`;
  ctx.fillText(
    isKn
      ? 'ಎಲ್ಲಾ ಜಿಲ್ಲೆಗಳ ದರ, ₹/ಕೆ.ಜಿ ಹಾಗೂ 7 ದಿನಗಳ ಟ್ರೆಂಡ್ ನೋಡಿ:'
      : 'Check all districts, ₹/Kg rates & 7-day trends:',
    64,
    1006
  );

  ctx.fillStyle = '#fde047';
  ctx.font = `bold 34px ${fontFamily}`;
  ctx.fillText(DISPLAY_URL, 64, 1052);

  return await canvas.encode('jpeg', 92);
}

async function uploadToSupabaseStorage(jpegBuffer, fileName) {
  const uploadUrl = `${VITE_SUPABASE_URL}/storage/v1/object/${BUCKET_NAME}/${fileName}`;

  const res = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_SECRET_KEY,
      Authorization: `Bearer ${SUPABASE_SECRET_KEY}`,
      'Content-Type': 'image/jpeg',
      'x-upsert': 'true',
    },
    body: jpegBuffer,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Supabase Storage upload failed (${res.status}): ${errText}`);
  }

  return `${VITE_SUPABASE_URL}/storage/v1/object/public/${BUCKET_NAME}/${fileName}`;
}

async function cleanupOldSupabaseCards(retentionDays = CLEANUP_RETENTION_DAYS) {
  try {
    const headers = {
      apikey: SUPABASE_SECRET_KEY,
      Authorization: `Bearer ${SUPABASE_SECRET_KEY}`,
      'Content-Type': 'application/json',
    };

    const listRes = await fetch(`${VITE_SUPABASE_URL}/storage/v1/object/list/${BUCKET_NAME}`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        prefix: '',
        limit: 1000,
        offset: 0,
        sortBy: { column: 'name', order: 'asc' },
      }),
    });

    if (!listRes.ok) {
      console.warn(`Supabase Storage list failed (${listRes.status}), skipping cleanup.`);
      return;
    }

    const files = await listRes.json();
    if (!Array.isArray(files) || files.length === 0) return;

    const cutoffMs = Date.now() - retentionDays * 24 * 60 * 60 * 1000;
    const expiredNames = files
      .filter((f) => f && f.name && !f.name.endsWith('/'))
      .filter((f) => {
        const dateMatch = f.name.match(/(\d{4}-\d{2}-\d{2})/);
        if (dateMatch) {
          const fileDateMs = Date.parse(`${dateMatch[1]}T00:00:00Z`);
          return Number.isFinite(fileDateMs) && fileDateMs < cutoffMs;
        }
        if (f.created_at) {
          const createdMs = Date.parse(f.created_at);
          return Number.isFinite(createdMs) && createdMs < cutoffMs;
        }
        return false;
      })
      .map((f) => f.name);

    if (expiredNames.length === 0) {
      console.log(`Storage cleanup: no rate cards older than ${retentionDays} days.`);
      return;
    }

    const delRes = await fetch(`${VITE_SUPABASE_URL}/storage/v1/object/${BUCKET_NAME}`, {
      method: 'DELETE',
      headers,
      body: JSON.stringify({ prefixes: expiredNames }),
    });

    if (!delRes.ok) {
      const errText = await delRes.text();
      console.warn(`Storage cleanup delete failed (${delRes.status}): ${errText}`);
      return;
    }

    console.log(`Storage cleanup: deleted ${expiredNames.length} old card(s):`, expiredNames.join(', '));
  } catch (err) {
    console.warn('Storage cleanup error (non-fatal):', err.message);
  }
}

async function publishToFacebookPage(imageUrl, caption, label) {
  const res = await fetch(`${GRAPH_BASE}/${META_PAGE_ID}/photos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      url: imageUrl,
      message: caption,
      access_token: META_ACCESS_TOKEN,
    }),
  });
  const data = await res.json();
  if (!res.ok || data.error) {
    throw new Error(`Facebook (${label}) publish error: ${JSON.stringify(data.error || data)}`);
  }
  console.log(`Published [${label}] to Facebook Page. Post ID:`, data.post_id || data.id);
}

async function publishToInstagram(imageUrl, caption, label) {
  // Step 1: Create media container
  const createRes = await fetch(`${GRAPH_BASE}/${META_IG_USER_ID}/media`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      image_url: imageUrl,
      caption,
      access_token: META_ACCESS_TOKEN,
    }),
  });
  const container = await createRes.json();
  if (!createRes.ok || !container.id) {
    throw new Error(`Instagram (${label}) container error: ${JSON.stringify(container.error || container)}`);
  }

  // Step 2: Poll until container status is FINISHED
  for (let attempt = 0; attempt < 12; attempt++) {
    await sleep(2500);
    const statusRes = await fetch(
      `${GRAPH_BASE}/${container.id}?fields=status_code&access_token=${META_ACCESS_TOKEN}`
    );
    const statusData = await statusRes.json();
    if (statusData.status_code === 'FINISHED') break;
    if (statusData.status_code === 'ERROR') {
      throw new Error(`Instagram (${label}) media processing failed for container ${container.id}`);
    }
  }

  // Step 3: Publish container
  const pubRes = await fetch(`${GRAPH_BASE}/${META_IG_USER_ID}/media_publish`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      creation_id: container.id,
      access_token: META_ACCESS_TOKEN,
    }),
  });
  const published = await pubRes.json();
  if (!pubRes.ok || !published.id) {
    throw new Error(`Instagram (${label}) publish error: ${JSON.stringify(published.error || published)}`);
  }
  console.log(`Published [${label}] to Instagram. Media ID:`, published.id);
}

async function publishLanguagePost(latestDate, topCrops, lang) {
  const tag = lang.toLowerCase();
  const fileName = `top-markets-${latestDate}-${tag}.jpg`;

  const [caption, jpegBuffer] = await Promise.all([
    generateGeminiCaption(latestDate, topCrops, lang),
    renderRateCardJpeg(latestDate, topCrops, lang),
  ]);

  const publicImageUrl = await uploadToSupabaseStorage(jpegBuffer, fileName);
  console.log(`Uploaded [${lang}] rate card:`, publicImageUrl);

  await publishToFacebookPage(publicImageUrl, caption, lang);
  await publishToInstagram(publicImageUrl, caption, lang);
}

async function main() {
  const result = await fetchTopMarketsByCrop();
  if (!result) return;

  const { latestDate, topCrops } = result;
  console.log(
    `Preparing English & Kannada posts for ${latestDate} with ${topCrops.length} crops:`,
    topCrops.map((c) => `${c.labelEn} (${c.top.price_date})`).join(', ')
  );

  // 1. Publish English version to Facebook & Instagram
  await publishLanguagePost(latestDate, topCrops, 'EN');

  // Brief pause between separate Instagram posts to avoid burst limits
  await sleep(4000);

  // 2. Publish Kannada version to Facebook & Instagram
  await publishLanguagePost(latestDate, topCrops, 'KN');

  // 3. Clean up rate cards older than 30 days in Supabase Storage
  await cleanupOldSupabaseCards(CLEANUP_RETENTION_DAYS);

  fs.writeFileSync(STATE_FILE, latestDate, 'utf8');
  console.log('All English & Kannada social posts completed successfully.');
}

main().catch((err) => {
  console.error('Social automation failed:', err);
  process.exit(1);
});