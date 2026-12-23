import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const STATE_FILE = path.join(__dirname, '.last-posted-gold-date.txt');
const PREV_RATES_FILE = path.join(__dirname, '.prev-gold-rates.json');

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

// Register Windows Kannada-capable system fonts (Nirmala UI)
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
  GOLD_API_KEY,
  GOLD_INDIA_DUTY_FACTOR,
  META_ACCESS_TOKEN,
  META_PAGE_ID,
  META_IG_USER_ID,
} = process.env;

const DUTY_FACTOR = Number(GOLD_INDIA_DUTY_FACTOR) || 1.06;
const TROY_OUNCE_GRAMS = 31.1034768;
const SITE_URL = 'https://www.karnatakamandi.com';
const DISPLAY_URL = 'www.karnatakamandi.com';
const GRAPH_BASE = 'https://graph.facebook.com/v25.0';
const BUCKET_NAME = 'social-cards';
const CLEANUP_RETENTION_DAYS = 30;

const GOLD_HASHTAGS = [
  '#KarnatakaGoldRate',
  '#BengaluruGoldRate',
  '#TodayGoldRate',
  '#GoldPriceToday',
  '#22KGoldRate',
  '#24KGoldRate',
  '#SilverRateToday',
  '#ಚಿನ್ನದಬೆಲೆ',
  '#ಇಂದಿನಚಿನ್ನದದರ',
  '#ಬೆಂಗಳೂರುಚಿನ್ನದದರ',
  '#ಬೆಳ್ಳಿಬೆಲೆ',
  '#ಚಿನ್ನಬೆಳ್ಳಿದರ',
  '#KarnatakaMarketRates',
  '#GoldRateIndia',
  '#BullionRates',
  '#JewelleryKarnataka',
  '#ಚಿನ್ನದಮಾರುಕಟ್ಟೆ',
  '#ಇಂದಿನಮಾರುಕಟ್ಟೆಬೆಲೆ',
  '#KarnatakaUpdates',
  '#TodaySilverRate',
].join(' ');

function formatINR(num) {
  return `₹${Math.round(Number(num)).toLocaleString('en-IN')}`;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function getTodayIST() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

async function fetchFromGoldApiIo() {
  if (!GOLD_API_KEY) return null;
  const headers = {
    'x-access-token': GOLD_API_KEY,
    'Content-Type': 'application/json',
  };

  const [goldRes, silverRes] = await Promise.all([
    fetch('https://www.goldapi.io/api/XAU/INR', { headers }),
    fetch('https://www.goldapi.io/api/XAG/INR', { headers }),
  ]);

  if (!goldRes.ok || !silverRes.ok) {
    throw new Error(`GoldAPI.io HTTP ${goldRes.status}/${silverRes.status}`);
  }

  const gold = await goldRes.json();
  const silver = await silverRes.json();
  if (!gold?.price || !silver?.price) {
    throw new Error('GoldAPI.io returned incomplete payload');
  }

  const gram24 = (gold.price_gram_24k || gold.price / TROY_OUNCE_GRAMS) * DUTY_FACTOR;
  const gram22 = (gold.price_gram_22k || gram24 * (22 / 24)) * (gold.price_gram_22k ? DUTY_FACTOR : 1);
  const gram18 = (gold.price_gram_18k || gram24 * (18 / 24)) * (gold.price_gram_18k ? DUTY_FACTOR : 1);
  const silverGram = (silver.price_gram_24k || silver.price / TROY_OUNCE_GRAMS) * DUTY_FACTOR;

  return {
    source: 'GoldAPI.io',
    gold24_10g: Math.round(gram24 * 10),
    gold24_1g: Math.round(gram24),
    gold22_10g: Math.round(gram22 * 10),
    gold22_1g: Math.round(gram22),
    gold18_10g: Math.round(gram18 * 10),
    gold18_1g: Math.round(gram18),
    silver_1kg: Math.round(silverGram * 1000),
    silver_10g: Math.round(silverGram * 10),
  };
}

async function fetchFromKeylessFallback() {
  const [xauRes, xagRes, fxRes] = await Promise.all([
    fetch('https://api.gold-api.com/price/XAU'),
    fetch('https://api.gold-api.com/price/XAG'),
    fetch('https://open.er-api.com/v6/latest/USD'),
  ]);

  if (!xauRes.ok || !xagRes.ok || !fxRes.ok) {
    throw new Error('Fallback metal/FX endpoints failed.');
  }

  const [xau, xag, fx] = await Promise.all([xauRes.json(), xagRes.json(), fxRes.json()]);
  const usdInr = Number(fx?.rates?.INR);
  if (!xau?.price || !xag?.price || !usdInr) {
    throw new Error('Incomplete data from fallback metal/FX APIs.');
  }

  const gram24 = ((Number(xau.price) * usdInr) / TROY_OUNCE_GRAMS) * DUTY_FACTOR;
  const gram22 = gram24 * (22 / 24);
  const gram18 = gram24 * (18 / 24);
  const silverGram = ((Number(xag.price) * usdInr) / TROY_OUNCE_GRAMS) * DUTY_FACTOR;

  return {
    source: 'Gold-API + OpenER',
    gold24_10g: Math.round(gram24 * 10),
    gold24_1g: Math.round(gram24),
    gold22_10g: Math.round(gram22 * 10),
    gold22_1g: Math.round(gram22),
    gold18_10g: Math.round(gram18 * 10),
    gold18_1g: Math.round(gram18),
    silver_1kg: Math.round(silverGram * 1000),
    silver_10g: Math.round(silverGram * 10),
  };
}

async function fetchKarnatakaBullionRates() {
  const todayDate = getTodayIST();

  // 1. Skip if already posted today
  if (fs.existsSync(STATE_FILE) && fs.readFileSync(STATE_FILE, 'utf8').trim() === todayDate) {
    console.log(`Already posted gold rates for ${todayDate}. Skipping duplicate post.`);
    return null;
  }

  // 2. Fetch live rates (GoldAPI.io first, keyless fallback second)
  let current = null;
  try {
    current = await fetchFromGoldApiIo();
  } catch (err) {
    console.warn('Primary GoldAPI.io unavailable, switching to free fallback:', err.message);
  }
  if (!current) {
    current = await fetchFromKeylessFallback();
  }

  // 3. Load previous posted rates to compute day-over-day delta & skip static Sunday markets
  let prev = null;
  if (fs.existsSync(PREV_RATES_FILE)) {
    try {
      prev = JSON.parse(fs.readFileSync(PREV_RATES_FILE, 'utf8'));
    } catch {
      prev = null;
    }
  }

  if (
    prev &&
    prev.gold24_10g === current.gold24_10g &&
    prev.silver_1kg === current.silver_1kg
  ) {
    console.log(`Bullion rates unchanged since ${prev.date} (likely Sunday/holiday). Skipping post.`);
    return null;
  }

  const diff24 = prev ? current.gold24_10g - prev.gold24_10g : 0;
  const diff22 = prev ? current.gold22_10g - prev.gold22_10g : 0;
  const diff18 = prev ? current.gold18_10g - prev.gold18_10g : 0;
  const diffSilver = prev ? current.silver_1kg - prev.silver_1kg : 0;

  const cards = [
    {
      key: 'GOLD_24K',
      titleEn: '24K GOLD (999)',
      titleKn: '24 ಕ್ಯಾರೆಟ್ ಚಿನ್ನ (999)',
      price: current.gold24_10g,
      unitEn: 'per 10 Grams',
      unitKn: 'ಪ್ರತಿ 10 ಗ್ರಾಂಗೆ',
      subEn: `1 Gram: ${formatINR(current.gold24_1g)}`,
      subKn: `1 ಗ್ರಾಂ ದರ: ${formatINR(current.gold24_1g)}`,
      diff: diff24,
    },
    {
      key: 'GOLD_22K',
      titleEn: '22K GOLD (916)',
      titleKn: '22 ಕ್ಯಾರೆಟ್ ಚಿನ್ನ (916)',
      price: current.gold22_10g,
      unitEn: 'per 10 Grams (Jewellery)',
      unitKn: 'ಪ್ರತಿ 10 ಗ್ರಾಂಗೆ (ಆಭರಣ)',
      subEn: `1 Gram: ${formatINR(current.gold22_1g)}`,
      subKn: `1 ಗ್ರಾಂ ದರ: ${formatINR(current.gold22_1g)}`,
      diff: diff22,
    },
    {
      key: 'GOLD_18K',
      titleEn: '18K GOLD (750)',
      titleKn: '18 ಕ್ಯಾರೆಟ್ ಚಿನ್ನ (750)',
      price: current.gold18_10g,
      unitEn: 'per 10 Grams',
      unitKn: 'ಪ್ರತಿ 10 ಗ್ರಾಂಗೆ',
      subEn: `1 Gram: ${formatINR(current.gold18_1g)}`,
      subKn: `1 ಗ್ರಾಂ ದರ: ${formatINR(current.gold18_1g)}`,
      diff: diff18,
    },
    {
      key: 'SILVER_999',
      titleEn: 'SILVER (999)',
      titleKn: 'ಬೆಳ್ಳಿ ದರ (999)',
      price: current.silver_1kg,
      unitEn: 'per 1 Kilogram',
      unitKn: 'ಪ್ರತಿ 1 ಕೆ.ಜಿ ಗೆ',
      subEn: `10 Grams: ${formatINR(current.silver_10g)}`,
      subKn: `10 ಗ್ರಾಂ ದರ: ${formatINR(current.silver_10g)}`,
      diff: diffSilver,
    },
  ];

  return { todayDate, current, cards };
}

async function generateGeminiGoldCaption(todayDate, cards, lang) {
  const isKn = lang === 'KN';

  const summaryLines = cards
    .map((c) => {
      const deltaStr =
        c.diff > 0
          ? ` (▲ +${formatINR(c.diff)})`
          : c.diff < 0
          ? ` (▼ -${formatINR(Math.abs(c.diff))})`
          : '';
      return isKn
        ? `- ${c.titleKn}: ${formatINR(c.price)} (${c.unitKn}) | ${c.subKn}${deltaStr}`
        : `- ${c.titleEn}: ${formatINR(c.price)} (${c.unitEn}) | ${c.subEn}${deltaStr}`;
    })
    .join('\n');

  const fallbackBody = isKn
    ? [
        `✨ ಕರ್ನಾಟಕ / ಬೆಂಗಳೂರು ಇಂದಿನ ಚಿನ್ನ ಮತ್ತು ಬೆಳ್ಳಿ ದರಗಳು (${todayDate})`,
        '',
        ...cards.map(
          (c) => `• ${c.titleKn}: ${formatINR(c.price)} (${c.unitKn}) — ${c.subKn}`
        ),
        '',
        `*ಸೂಚನೆ: ಇವು ಅಂದಾಜು ಬುಲಿಯನ್ ದರಗಳಾಗಿವೆ (3% GST ಮತ್ತು ಮೇಕಿಂಗ್ ಚಾರ್ಜ್ ಹೊರತುಪಡಿಸಿ).*`,
        `ಇಂದಿನ APMC ಮಾರುಕಟ್ಟೆ ದರಗಳು ಮತ್ತು ಕೃಷಿ ಮಾಹಿತಿಗಾಗಿ ಭೇಟಿ ನೀಡಿ: ${SITE_URL}`,
      ].join('\n')
    : [
        `✨ Karnataka / Bengaluru Today's Gold & Silver Rates (${todayDate})`,
        '',
        ...cards.map(
          (c) => `• ${c.titleEn}: ${formatINR(c.price)} (${c.unitEn}) — ${c.subEn}`
        ),
        '',
        `Note: Indicative bullion rates (excl. 3% GST & jeweller making charges).`,
        `Check daily Karnataka APMC crop rates & market updates at: ${SITE_URL}`,
      ].join('\n');

  if (!GEMINI_API_KEY) {
    return `${fallbackBody}\n\n${GOLD_HASHTAGS}`;
  }

  try {
    const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
    const prompt = isKn
      ? `ಕರ್ನಾಟಕ ಮತ್ತು ಬೆಂಗಳೂರಿನ ಜನರಿಗಾಗಿ ಇಂದಿನ (${todayDate}) ಚಿನ್ನ ಮತ್ತು ಬೆಳ್ಳಿ ದರಗಳ ಬಗ್ಗೆ ಸಂಪೂರ್ಣ ಕನ್ನಡದಲ್ಲಿ ಸಂಕ್ಷಿಪ್ತ ಮತ್ತು ಆಕರ್ಷಕ ಸೋಶಿಯಲ್ ಮೀಡಿಯಾ ಪೋಸ್ಟ್ ಬರೆಯಿರಿ (750 ಅಕ್ಷರಗಳ ಒಳಗೆ):

${summaryLines}

ನಿಯಮಗಳು:
- ಕೇವಲ ಕನ್ನಡ ಭಾಷೆಯಲ್ಲಿ ಬರೆಯಿರಿ (ಎಲ್ಲಾ ಸಂಖ್ಯೆಗಳು ಮತ್ತು ₹ ದರಗಳನ್ನು ನಿಖರವಾಗಿ ಉಳಿಸಿ).
- 3% GST ಮತ್ತು ಮೇಕಿಂಗ್ ಚಾರ್ಜ್ ಹೊರತುಪಡಿಸಿದ ಬುಲಿಯನ್ ದರಗಳೆಂದು ಒಂದು ಸಣ್ಣ ಸೂಚನೆ ಸೇರಿಸಿ.
- ಕೊನೆಯಲ್ಲಿ ಪ್ರತಿದಿನದ APMC ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳಿಗಾಗಿ ${SITE_URL} (${DISPLAY_URL}) ಭೇಟಿ ನೀಡುವಂತೆ ತಿಳಿಸಿ.
- ಯಾವುದೇ ಹ್ಯಾಶ್‌ಟ್ಯಾಗ್‌ಗಳನ್ನು ನೀವೇ ಸೇರಿಸಬೇಡಿ (ನಾವು ಅವುಗಳನ್ನು ಕೆಳಗೆ ಸೇರಿಸುತ್ತೇವೆ).
- ಕೇವಲ ಪೋಸ್ಟ್ ಪಠ್ಯವನ್ನು ಮಾತ್ರ ಹಿಂತಿರುಗಿಸಿ.`
      : `Write a concise, engaging social media post in English ONLY (under 750 characters) summarizing today's (${todayDate}) Karnataka / Bengaluru Gold and Silver rates:

${summaryLines}

Requirements:
- Write strictly in clear English (no Kannada text in this version).
- Keep all rupee numbers and gram/kg units exact.
- Mention briefly that rates are indicative bullion prices excluding 3% GST and making charges.
- End with a call to action to check daily Karnataka APMC mandi rates and updates at ${SITE_URL} (${DISPLAY_URL}).
- Do NOT include hashtags (they will be appended automatically).
- Return ONLY the post caption text.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: prompt,
    });

    const text = response?.text?.trim();
    const bodyText = text || fallbackBody;
    return `${bodyText}\n\n${GOLD_HASHTAGS}`;
  } catch (err) {
    console.warn(`Gemini ${lang} gold caption failed, using fallback:`, err.message);
    return `${fallbackBody}\n\n${GOLD_HASHTAGS}`;
  }
}

async function renderGoldCardJpeg(todayDate, cards, lang) {
  const isKn = lang === 'KN';
  const width = 1080;
  const height = 1080;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const fontFamily = '"Nirmala UI", "Noto Sans Kannada", Sans';

  // Background matching Karnataka Mandi soft lavender surface
  ctx.fillStyle = '#f8f5fc';
  ctx.fillRect(0, 0, width, height);

  // Top Royal Plum Header (#280a3b -> #42145f)
  const headerGrad = ctx.createLinearGradient(0, 0, width, 230);
  headerGrad.addColorStop(0, '#280a3b');
  headerGrad.addColorStop(1, '#42145f');
  ctx.fillStyle = headerGrad;
  ctx.fillRect(0, 0, width, 230);

  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 44px ${fontFamily}`;
  ctx.fillText(
    isKn ? 'ಕರ್ನಾಟಕ ಚಿನ್ನ ಮತ್ತು ಬೆಳ್ಳಿ ದರ' : 'KARNATAKA GOLD & SILVER RATES',
    64,
    90
  );

  ctx.fillStyle = '#fde047';
  ctx.font = `600 25px ${fontFamily}`;
  ctx.fillText(
    isKn
      ? 'ಬೆಂಗಳೂರು ಬುಲಿಯನ್ ಮಾರುಕಟ್ಟೆ • 24K, 22K, 18K & ಬೆಳ್ಳಿ'
      : 'BENGALURU BULLION • 24K, 22K, 18K GOLD & SILVER',
    64,
    140
  );

  // Date Pill
  ctx.fillStyle = '#16a34a';
  ctx.beginPath();
  ctx.roundRect(64, 166, 360, 42, 21);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 21px ${fontFamily}`;
  ctx.fillText(
    isKn ? `● ದಿನಾಂಕ: ${todayDate}` : `● Updated: ${todayDate}`,
    84,
    194
  );

  // Excl. GST Note Badge (Top-Right)
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect(width - 375, 166, 311, 42, 21);
  ctx.fill();
  ctx.fillStyle = '#e9d8fd';
  ctx.font = `600 18px ${fontFamily}`;
  ctx.fillText(
    isKn ? '3% GST & ಮೇಕಿಂಗ್ ಹೊರತುಪಡಿಸಿ' : 'Excl. 3% GST & Making',
    width - 354,
    193
  );

  // 2x2 Metal Cards
  const cardW = 456;
  const cardH = 310;
  const startX = 64;
  const startY = 270;
  const gap = 40;

  cards.slice(0, 4).forEach((item, idx) => {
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

    // Top accent bar (Gold amber for gold cards, slate-plum for silver)
    ctx.fillStyle = item.key === 'SILVER_999' ? '#64748b' : '#d97706';
    ctx.beginPath();
    ctx.roundRect(x, y, cardW, 14, [24, 24, 0, 0]);
    ctx.fill();

    // Metal Title
    ctx.fillStyle = '#280a3b';
    ctx.font = `bold 29px ${fontFamily}`;
    ctx.fillText(isKn ? item.titleKn : item.titleEn, x + 28, y + 64);

    // Day-over-day delta badge (if previous day exists)
    if (item.diff !== 0) {
      const isUp = item.diff > 0;
      ctx.fillStyle = isUp ? '#dcfce7' : '#fee2e2';
      ctx.beginPath();
      ctx.roundRect(x + cardW - 152, y + 36, 126, 34, 10);
      ctx.fill();
      ctx.fillStyle = isUp ? '#15803d' : '#b91c1c';
      ctx.font = `bold 18px ${fontFamily}`;
      const sign = isUp ? '▲ +' : '▼ -';
      ctx.fillText(`${sign}₹${Math.abs(item.diff)}`, x + cardW - 142, y + 59);
    }

    // Main Price
    ctx.fillStyle = '#42145f';
    ctx.font = `bold 52px ${fontFamily}`;
    ctx.fillText(formatINR(item.price), x + 28, y + 140);

    // Unit Label
    ctx.fillStyle = '#6b7280';
    ctx.font = `600 21px ${fontFamily}`;
    ctx.fillText(isKn ? item.unitKn : item.unitEn, x + 28, y + 176);

    // Per-gram / secondary unit highlight pill
    ctx.fillStyle = '#f3e8ff';
    ctx.beginPath();
    ctx.roundRect(x + 26, y + 206, cardW - 52, 74, 14);
    ctx.fill();

    ctx.fillStyle = '#42145f';
    ctx.font = `bold 24px ${fontFamily}`;
    ctx.fillText(isKn ? `💰 ${item.subKn}` : `💰 ${item.subEn}`, x + 44, y + 251);
  });

  // Footer CTA Strip
  ctx.fillStyle = '#280a3b';
  ctx.fillRect(0, 955, width, 125);

  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 25px ${fontFamily}`;
  ctx.fillText(
    isKn
      ? 'ಇಂದಿನ APMC ಬೆಳೆ ದರಗಳು ಮತ್ತು ಕೃಷಿ ಮಾಹಿತಿಗಾಗಿ:'
      : 'Check daily Karnataka APMC crop rates & updates:',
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

    if (!listRes.ok) return;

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
        return false;
      })
      .map((f) => f.name);

    if (expiredNames.length === 0) return;

    await fetch(`${VITE_SUPABASE_URL}/storage/v1/object/${BUCKET_NAME}`, {
      method: 'DELETE',
      headers,
      body: JSON.stringify({ prefixes: expiredNames }),
    });

    console.log(`Storage cleanup: deleted ${expiredNames.length} old card(s).`);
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
  console.log(`Published Gold [${label}] to Facebook Page. Post ID:`, data.post_id || data.id);
}

async function publishToInstagram(imageUrl, caption, label) {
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
  console.log(`Published Gold [${label}] to Instagram. Media ID:`, published.id);
}

async function publishLanguagePost(todayDate, cards, lang) {
  const tag = lang.toLowerCase();
  const fileName = `gold-rates-${todayDate}-${tag}.jpg`;

  const [caption, jpegBuffer] = await Promise.all([
    generateGeminiGoldCaption(todayDate, cards, lang),
    renderGoldCardJpeg(todayDate, cards, lang),
  ]);

  const publicImageUrl = await uploadToSupabaseStorage(jpegBuffer, fileName);
  console.log(`Uploaded Gold [${lang}] card:`, publicImageUrl);

  await publishToFacebookPage(publicImageUrl, caption, lang);
  await publishToInstagram(publicImageUrl, caption, lang);
}

async function main() {
  const result = await fetchKarnatakaBullionRates();
  if (!result) return;

  const { todayDate, current, cards } = result;
  console.log(
    `Preparing English & Kannada Gold/Silver posts for ${todayDate} (Source: ${current.source})...`
  );

  // 1. Publish English version to Facebook & Instagram
  await publishLanguagePost(todayDate, cards, 'EN');

  // Brief pause between separate Instagram posts
  await sleep(4000);

  // 2. Publish Kannada version to Facebook & Instagram
  await publishLanguagePost(todayDate, cards, 'KN');

  // 3. Clean up cards older than 30 days in Supabase Storage
  await cleanupOldSupabaseCards(CLEANUP_RETENTION_DAYS);

  // 4. Save state & today's rates for tomorrow's ▲/▼ delta comparison
  fs.writeFileSync(STATE_FILE, todayDate, 'utf8');
  fs.writeFileSync(
    PREV_RATES_FILE,
    JSON.stringify({ date: todayDate, ...current }, null, 2),
    'utf8'
  );
  console.log('All English & Kannada Gold & Silver posts completed successfully.');
}

main().catch((err) => {
  console.error('Gold social automation failed:', err);
  process.exit(1);
});