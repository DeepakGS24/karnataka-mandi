import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { createCanvas } from '@napi-rs/canvas';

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

const {
  VITE_SUPABASE_URL,
  SUPABASE_SECRET_KEY,
  GEMINI_API_KEY,
  META_ACCESS_TOKEN,
  META_PAGE_ID,
  META_IG_USER_ID,
} = process.env;

const SITE_URL = 'https://karnataka-mandi.pages.dev/';
const GRAPH_BASE = 'https://graph.facebook.com/v25.0';
const TARGET_CROPS = [
  { key: 'COCONUT', labelEn: 'Coconut', labelKn: 'ತೆಂಗಿನಕಾಯಿ' },
  { key: 'COPRA', labelEn: 'Copra', labelKn: 'ಕೊಬ್ಬರಿ' },
  { key: 'ARECANUT', labelEn: 'Arecanut', labelKn: 'ಅಡಿಕೆ' },
  { key: 'BANANA', labelEn: 'Banana', labelKn: 'ಬಾಳೆಹಣ್ಣು' },
];

function formatINR(num) {
  return `₹${Math.round(Number(num)).toLocaleString('en-IN')}`;
}

async function fetchTopMarketsByCrop() {
  const headers = {
    apikey: SUPABASE_SECRET_KEY,
    Authorization: `Bearer ${SUPABASE_SECRET_KEY}`,
  };

  // 1. Get latest auction date
  const dateRes = await fetch(
    `${VITE_SUPABASE_URL}/rest/v1/mandi_prices?select=price_date&order=price_date.desc&limit=1`,
    { headers }
  );
  const dateRows = await dateRes.json();
  const latestDate = dateRows?.[0]?.price_date;
  if (!latestDate) throw new Error('No records found in mandi_prices.');

  // 2. Skip if already posted for this auction date (Sundays / holidays)
  if (fs.existsSync(STATE_FILE) && fs.readFileSync(STATE_FILE, 'utf8').trim() === latestDate) {
    console.log(`Already posted for ${latestDate}. Skipping duplicate post.`);
    return null;
  }

  // 3. Fetch all rows for latestDate and find peak modal rate per crop
  const rowsRes = await fetch(
    `${VITE_SUPABASE_URL}/rest/v1/mandi_prices?price_date=eq.${latestDate}&select=market,district,commodity,variety,min_price,max_price,modal_price,unit`,
    { headers }
  );
  const rows = await rowsRes.json();

  const topCrops = TARGET_CROPS.map((crop) => {
    const matches = rows.filter((r) =>
      String(r.commodity || '').toUpperCase().includes(crop.key)
    );
    if (matches.length === 0) return { ...crop, top: null };
    matches.sort((a, b) => Number(b.modal_price) - Number(a.modal_price));
    return { ...crop, top: matches[0] };
  }).filter((c) => c.top !== null);

  if (topCrops.length === 0) {
    throw new Error(`No matching target crops found for ${latestDate}.`);
  }

  return { latestDate, topCrops };
}

async function generateGeminiCaption(latestDate, topCrops) {
  const summaryLines = topCrops
    .map(
      (c) =>
        `- ${c.labelEn} (${c.labelKn}): ${formatINR(c.top.modal_price)}/Qtl at ${c.top.market} (${c.top.district})`
    )
    .join('\n');

  const fallbackCaption = [
    `🌾 Karnataka Top APMC Mandi Rates (${latestDate})`,
    '',
    ...topCrops.map(
      (c) =>
        `• ${c.labelEn} (${c.labelKn}): ${formatINR(c.top.modal_price)}/Qtl — ${c.top.market} (${c.top.district})`
    ),
    '',
    `Check all district rates, ₹/Kg prices & 7-day trends: ${SITE_URL}`,
    '#KarnatakaMandi #APMCKarnataka #KarnatakaFarmers #CopraRate #ArecanutRate #CoconutRate',
  ].join('\n');

  if (!GEMINI_API_KEY) return fallbackCaption;

  try {
    const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
    const prompt = `Write a concise, engaging social media post (under 900 characters) for Karnataka farmers and wholesale traders summarizing today's Top Market by Crop APMC modal prices (${latestDate}):

${summaryLines}

Requirements:
- Include both English and simple Kannada highlights so farmers and traders can read easily.
- Keep all numbers and market names 100% exact.
- End with a clear call to action to check full district rates, ₹/Kg conversion, and trends at ${SITE_URL}
- Add 5–6 relevant hashtags (#KarnatakaMandi #APMCKarnataka #KarnatakaFarmers #CopraRate #ArecanutRate #CoconutRate).
- Return ONLY the post caption text (no markdown headers or intro notes).`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    const text = response?.text?.trim();
    return text || fallbackCaption;
  } catch (err) {
    console.warn('Gemini caption failed, using fallback:', err.message);
    return fallbackCaption;
  }
}

async function renderRateCardJpeg(latestDate, topCrops) {
  const width = 1080;
  const height = 1080;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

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
  ctx.font = 'bold 46px Sans';
  ctx.fillText('KARNATAKA MANDI', 64, 92);

  ctx.fillStyle = '#e9d8fd';
  ctx.font = '600 28px Sans';
  ctx.fillText('TOP MARKET BY CROP • APMC MODAL RATES', 64, 142);

  // Auction Date Badge
  ctx.fillStyle = '#16a34a';
  ctx.beginPath();
  ctx.roundRect(64, 166, 330, 42, 21);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px Sans';
  ctx.fillText(`● Auction Date: ${latestDate}`, 84, 194);

  // 2x2 Crop Cards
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
    ctx.font = 'bold 34px Sans';
    ctx.fillText(item.labelEn.toUpperCase(), x + 30, y + 66);

    // Modal Price
    ctx.fillStyle = '#42145f';
    ctx.font = 'bold 54px Sans';
    ctx.fillText(formatINR(item.top.modal_price), x + 30, y + 142);

    ctx.fillStyle = '#6b7280';
    ctx.font = '600 22px Sans';
    ctx.fillText('per Quintal (100 kg)', x + 30, y + 178);

    // Top Market & District
    ctx.fillStyle = '#f3e8ff';
    ctx.beginPath();
    ctx.roundRect(x + 26, y + 204, cardW - 52, 80, 14);
    ctx.fill();

    ctx.fillStyle = '#42145f';
    ctx.font = 'bold 23px Sans';
    const marketName = String(item.top.market || '').slice(0, 26);
    ctx.fillText(`🏆 ${marketName}`, x + 42, y + 240);

    ctx.fillStyle = '#4b5563';
    ctx.font = '20px Sans';
    ctx.fillText(`District: ${item.top.district}`, x + 42, y + 270);
  });

  // Footer CTA Strip
  ctx.fillStyle = '#280a3b';
  ctx.fillRect(0, 955, width, 125);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px Sans';
  ctx.fillText('Check all districts, ₹/Kg rates & 7-day trends:', 64, 1008);

  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 30px Sans';
  ctx.fillText('https://karnataka-mandi.pages.dev/', 64, 1050);

  return await canvas.encode('jpeg', 92);
}

async function uploadToSupabaseStorage(jpegBuffer, latestDate) {
  const fileName = `top-markets-${latestDate}.jpg`;
  const uploadUrl = `${VITE_SUPABASE_URL}/storage/v1/object/social-cards/${fileName}`;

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

  return `${VITE_SUPABASE_URL}/storage/v1/object/public/social-cards/${fileName}`;
}

async function publishToFacebookPage(imageUrl, caption) {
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
    throw new Error(`Facebook publish error: ${JSON.stringify(data.error || data)}`);
  }
  console.log('Published to Facebook Page. Post ID:', data.post_id || data.id);
}

async function publishToInstagram(imageUrl, caption) {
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
    throw new Error(`Instagram container error: ${JSON.stringify(container.error || container)}`);
  }

  // Step 2: Poll until container status is FINISHED
  for (let attempt = 0; attempt < 10; attempt++) {
    await new Promise((r) => setTimeout(r, 2500));
    const statusRes = await fetch(
      `${GRAPH_BASE}/${container.id}?fields=status_code&access_token=${META_ACCESS_TOKEN}`
    );
    const statusData = await statusRes.json();
    if (statusData.status_code === 'FINISHED') break;
    if (statusData.status_code === 'ERROR') {
      throw new Error(`Instagram media processing failed for container ${container.id}`);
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
    throw new Error(`Instagram publish error: ${JSON.stringify(published.error || published)}`);
  }
  console.log('Published to Instagram. Media ID:', published.id);
}

async function main() {
  const result = await fetchTopMarketsByCrop();
  if (!result) return;

  const { latestDate, topCrops } = result;
  console.log(`Preparing social post for auction date ${latestDate}...`);

  const [caption, jpegBuffer] = await Promise.all([
    generateGeminiCaption(latestDate, topCrops),
    renderRateCardJpeg(latestDate, topCrops),
  ]);

  const publicImageUrl = await uploadToSupabaseStorage(jpegBuffer, latestDate);
  console.log('Uploaded rate card:', publicImageUrl);

  await publishToFacebookPage(publicImageUrl, caption);
  await publishToInstagram(publicImageUrl, caption);

  fs.writeFileSync(STATE_FILE, latestDate, 'utf8');
  console.log('All social posts completed successfully.');
}

main().catch((err) => {
  console.error('Social automation failed:', err);
  process.exit(1);
});