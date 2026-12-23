import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import {
  UNIT_1000_NUTS,
  formatPriceValue,
  getRowUnitMode,
} from '../src/utils/priceUnits.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const TEMPLATES_DIR = path.join(__dirname, 'templates');
const STATE_FILE = path.join(__dirname, '.last-posted-template-date.txt');

const IS_DRY_RUN = process.argv.includes('--dry-run');
const IS_CALIBRATE = process.argv.includes('--calibrate');

// Set to true to randomize card order across the 4 key crops each run,
// or false to keep fixed order (Coconut, Arecanut, Copra, Banana).
const SHUFFLE_CROPS = true;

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

// Key commodities for "Top Market by Crop (Peak Modal)"
const KEY_CROPS = [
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

// Exact coordinates calibrated to the 1080x1920 "Top Market by Crop" board templates
const LAYOUT = {
  width: 1080,
  height: 1920,
  datePill: { centerX: 210, centerY: 170, maxWidth: 255 },
  boardInnerX: 448,
  boardInnerWidth: 496,
  slots: [
    { topY: 595, height: 250 },
    { topY: 875, height: 250 },
    { topY: 1155, height: 250 },
    { topY: 1435, height: 250 },
  ],
};

function shuffleArray(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function formatINR(num) {
  return `₹${Math.round(Number(num)).toLocaleString('en-IN')}`;
}

function formatDateBadge(isoDate, lang) {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;

  if (lang === 'KN') {
    const knMonths = [
      'ಜನವರಿ', 'ಫೆಬ್ರವರಿ', 'ಮಾರ್ಚ್', 'ಏಪ್ರಿಲ್', 'ಮೇ', 'ಜೂನ್',
      'ಜುಲೈ', 'ಆಗಸ್ಟ್', 'ಸೆಪ್ಟೆಂಬರ್', 'ಅಕ್ಟೋಬರ್', 'ನವೆಂಬರ್', 'ಡಿಸೆಂಬರ್',
    ];
    return `${parsed.getDate()} ${knMonths[parsed.getMonth()]} ${parsed.getFullYear()}`;
  }

  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatMarketLocation(market, district, isKn) {
  const cleanMarket = String(market || '').trim();
  const cleanDistrict = String(district || '').trim();
  const hasApmc = /apmc|ಎಪಿಎಂಸಿ/i.test(cleanMarket);
  const marketWithSuffix = hasApmc
    ? cleanMarket
    : isKn
      ? `${cleanMarket} ಎಪಿಎಂಸಿ`
      : `${cleanMarket} APMC`;

  return cleanDistrict ? `${marketWithSuffix} (${cleanDistrict})` : marketWithSuffix;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function pickRandomTemplate(lang) {
  const prefix = `board-${lang.toLowerCase()}`;
  if (!fs.existsSync(TEMPLATES_DIR)) {
    throw new Error(`Templates folder not found: ${TEMPLATES_DIR}`);
  }

  const matches = fs
    .readdirSync(TEMPLATES_DIR)
    .filter((f) => f.toLowerCase().startsWith(prefix) && /\.(jpg|jpeg|png)$/i.test(f));

  if (matches.length === 0) {
    throw new Error(
      `No template found starting with "${prefix}" in ${TEMPLATES_DIR}. Save board-${lang.toLowerCase()}-day.jpg or board-${lang.toLowerCase()}-night.jpg first.`
    );
  }

  const chosen = matches[Math.floor(Math.random() * matches.length)];
  console.log(`Selected [${lang}] template:`, chosen);
  return path.join(TEMPLATES_DIR, chosen);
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
  if (
    !IS_DRY_RUN &&
    fs.existsSync(STATE_FILE) &&
    fs.readFileSync(STATE_FILE, 'utf8').trim() === latestDate
  ) {
    console.log(`Already posted Top Market by Crop cards for ${latestDate}. Skipping duplicate post.`);
    return null;
  }

  // 3. For each key crop, find the #1 highest-paying APMC market (Peak Modal) on its latest auction date
  const results = await Promise.all(
    KEY_CROPS.map(async (crop) => {
      const cropDateRes = await fetch(
        `${VITE_SUPABASE_URL}/rest/v1/mandi_prices?select=price_date&${crop.filterQuery}&modal_price=gt.0&order=price_date.desc&limit=1`,
        { headers }
      );
      const cropDateRows = await cropDateRes.json();
      const cropLatestDate = cropDateRows?.[0]?.price_date;
      if (!cropLatestDate) return { ...crop, top: null };

      const rowsRes = await fetch(
        `${VITE_SUPABASE_URL}/rest/v1/mandi_prices?select=market,district,commodity,variety,min_price,max_price,modal_price,unit,price_date&${crop.filterQuery}&price_date=eq.${cropLatestDate}&modal_price=gt.0&order=modal_price.desc,max_price.desc&limit=1`,
        { headers }
      );
      const rows = await rowsRes.json();
      const topRow = Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
      return { ...crop, top: topRow };
    })
  );

  const validCrops = results.filter((c) => c.top !== null);
  if (validCrops.length === 0) {
    throw new Error('No matching target crops found in mandi_prices.');
  }

  const orderedCrops = SHUFFLE_CROPS ? shuffleArray(validCrops) : validCrops;
  return { latestDate, topCrops: orderedCrops.slice(0, 4) };
}

function drawCropIllustration(ctx, cropKey, centerX, centerY) {
  ctx.save();
  ctx.translate(centerX, centerY);

  if (cropKey === 'COCONUT') {
    // Whole green coconut with highlight + cut white kernel half
    const grad = ctx.createRadialGradient(-22, -18, 6, -12, -4, 44);
    grad.addColorStop(0, '#84cc16');
    grad.addColorStop(1, '#3f6212');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(-12, -4, 34, 43, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#273e0b';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Cut half coconut in front-right
    ctx.fillStyle = '#4d7c0f';
    ctx.beginPath();
    ctx.arc(22, 18, 29, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(22, 18, 23, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(22, 18, 13, 0, Math.PI * 2);
    ctx.fill();
  } else if (cropKey === 'COPRA') {
    // Two brown dried copra halves
    for (const [ox, oy, rot] of [
      [-15, -14, -0.35],
      [16, 18, 0.25],
    ]) {
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(rot);
      ctx.fillStyle = '#5c280b';
      ctx.beginPath();
      ctx.arc(0, 0, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fefce8';
      ctx.beginPath();
      ctx.arc(0, 0, 23, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d1d5db';
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (cropKey === 'ARECANUT') {
    // Green stem & leaf + glossy orange-red arecanuts
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-26, -34);
    ctx.quadraticCurveTo(0, -14, 24, 16);
    ctx.stroke();

    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.ellipse(-20, 16, 22, 8, -0.4, 0, Math.PI * 2);
    ctx.fill();

    const nuts = [
      [-12, -8, '#ea580c'],
      [16, -16, '#f59e0b'],
      [10, 20, '#dc2626'],
    ];
    for (const [nx, ny, color] of nuts) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(nx, ny, 16, 22, 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  } else if (cropKey === 'BANANA') {
    // Bunch of 3 curved yellow bananas with brown tips
    for (const [oy, rot] of [
      [-16, -0.15],
      [0, 0],
      [16, 0.15],
    ]) {
      ctx.save();
      ctx.translate(0, oy);
      ctx.rotate(rot);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(-36, -12);
      ctx.quadraticCurveTo(0, 24, 38, -8);
      ctx.quadraticCurveTo(4, 7, -36, -12);
      ctx.fill();
      ctx.strokeStyle = '#a16207';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.restore();
}

function wrapLines(ctx, text, maxWidth, maxLines = 2) {
  const words = String(text || '').split(/\s+/);
  const lines = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

async function renderTopMarketPoster(latestDate, topCrops, lang) {
  const isKn = lang === 'KN';
  const templatePath = pickRandomTemplate(lang);
  const bgImage = await loadImage(templatePath);

  const canvas = createCanvas(LAYOUT.width, LAYOUT.height);
  const ctx = canvas.getContext('2d');
  const fontFamily = '"Nirmala UI", "Noto Sans Kannada", Sans';

  // 1. Draw the @karnatakaagrimarket "Top Market by Crop" board template
  ctx.drawImage(bgImage, 0, 0, LAYOUT.width, LAYOUT.height);

  // 2. Render date inside the top-left green pill
  const dateText = formatDateBadge(latestDate, lang);
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let dateFontSize = isKn ? 25 : 28;
  ctx.font = `bold ${dateFontSize}px ${fontFamily}`;
  while (ctx.measureText(dateText).width > LAYOUT.datePill.maxWidth && dateFontSize > 18) {
    dateFontSize -= 1;
    ctx.font = `bold ${dateFontSize}px ${fontFamily}`;
  }
  ctx.fillText(dateText, LAYOUT.datePill.centerX, LAYOUT.datePill.centerY);
  ctx.restore();

  // 3. Auto-detect card brightness (dark slate night board vs. cream parchment day board)
  const sample = ctx.getImageData(
    LAYOUT.boardInnerX + Math.floor(LAYOUT.boardInnerWidth / 2),
    LAYOUT.slots[0].topY + 40,
    1,
    1
  ).data;
  const luminance = 0.299 * sample[0] + 0.587 * sample[1] + 0.114 * sample[2];
  const isDarkCard = luminance < 128;

  const palette = isDarkCard
    ? {
        cropTitle: '#fde047', // Warm gold on dark slate
        marketText: '#f1f5f9', // Crisp off-white
        priceText: '#4ade80', // High-contrast mint green
        unitText: '#cbd5e1',
      }
    : {
        cropTitle: '#3b1d0e', // Deep wood brown on cream card
        marketText: '#2d3748', // Charcoal slate
        priceText: '#1c4d1e', // Deep forest green matching reference poster
        unitText: '#4b5563',
      };

  // 4. Populate each of the 4 "Top Market by Crop" card slots
  topCrops.slice(0, 4).forEach((item, idx) => {
    const slot = LAYOUT.slots[idx];
    const iconCenterX = LAYOUT.boardInnerX + 78;
    const iconCenterY = slot.topY + Math.floor(slot.height / 2);

    // Left crop illustration
    drawCropIllustration(ctx, item.key, iconCenterX, iconCenterY);

    // Right text column
    const textX = LAYOUT.boardInnerX + 160;
    const maxTextW = LAYOUT.boardInnerWidth - 176;

    // Line 1: Crop Name
    const cropTitle = isKn ? item.labelKn : item.labelEn;
    let titleSize = 37;
    ctx.font = `bold ${titleSize}px ${fontFamily}`;
    while (ctx.measureText(cropTitle).width > maxTextW && titleSize > 24) {
      titleSize -= 1;
      ctx.font = `bold ${titleSize}px ${fontFamily}`;
    }
    ctx.fillStyle = palette.cropTitle;
    ctx.fillText(cropTitle, textX, slot.topY + 64);

    // Line 2: Top APMC Market & District
    const marketLabel = formatMarketLocation(item.top.market, item.top.district, isKn);
    ctx.fillStyle = palette.marketText;
    ctx.font = `600 22px ${fontFamily}`;
    const marketLines = wrapLines(ctx, marketLabel, maxTextW, 2);
    marketLines.forEach((line, lineIdx) => {
      ctx.fillText(line, textX, slot.topY + 105 + lineIdx * 29);
    });

    // Line 3: Peak Modal Price + Actual Unit (per 1,000 nuts vs per Quintal)
    const unitMode = getRowUnitMode(item.top);
    const isPer1000Nuts = unitMode === UNIT_1000_NUTS;
    const priceStr = formatINR(item.top.modal_price);
    ctx.fillStyle = palette.priceText;
    ctx.font = `bold 50px ${fontFamily}`;
    ctx.fillText(priceStr, textX, slot.topY + 206);

    const priceWidth = ctx.measureText(priceStr).width;
    const unitLabel = isKn
      ? isPer1000Nuts ? '/1,000 ಕಾಯಿ' : '/ಕ್ವಿಂ.'
      : isPer1000Nuts ? '/1k nuts' : '/Qtl';
    ctx.fillStyle = palette.unitText;
    let unitFontSize = isPer1000Nuts ? 17 : 20;
    ctx.font = `bold ${unitFontSize}px ${fontFamily}`;
    const remainingUnitW = maxTextW - priceWidth - 8;
    while (ctx.measureText(unitLabel).width > remainingUnitW && unitFontSize > 13) {
      unitFontSize -= 1;
      ctx.font = `bold ${unitFontSize}px ${fontFamily}`;
    }
    ctx.fillText(unitLabel, textX + priceWidth + 8, slot.topY + 204);

    if (isPer1000Nuts) {
      const perNut = formatPriceValue(item.top.modal_price, 'KG', unitMode);
      ctx.fillStyle = palette.unitText;
      ctx.font = `bold 18px ${fontFamily}`;
      ctx.fillText(
        isKn ? `≈ ${perNut} / ಕಾಯಿ` : `≈ ${perNut} / nut`,
        textX,
        slot.topY + 234
      );
    }

    // Optional red alignment boxes (--calibrate)
    if (IS_CALIBRATE) {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.strokeRect(LAYOUT.boardInnerX, slot.topY, LAYOUT.boardInnerWidth, slot.height);
    }
  });

  // 5. Subtle bottom website pill (www.karnatakamandi.com)
  ctx.save();
  ctx.fillStyle = 'rgba(26, 12, 4, 0.78)';
  ctx.beginPath();
  ctx.roundRect(330, 1846, 420, 44, 22);
  ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.font = `bold 23px ${fontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`🌐 ${DISPLAY_URL}`, 540, 1868);
  ctx.restore();

  if (IS_CALIBRATE) {
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.strokeRect(
      LAYOUT.datePill.centerX - LAYOUT.datePill.maxWidth / 2,
      LAYOUT.datePill.centerY - 30,
      LAYOUT.datePill.maxWidth,
      60
    );
  }

  return await canvas.encode('png');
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
        `- ${isKn ? c.labelKn : c.labelEn}: ${formatCropUnitLine(c, isKn)} — ${formatMarketLocation(c.top.market, c.top.district, isKn)} [Date: ${c.top.price_date}]`
    )
    .join('\n');

  const fallbackBody = isKn
    ? [
        `🏆 ಬೆಳೆವಾರು ಅಗ್ರ ಮಾರುಕಟ್ಟೆ ದರಗಳು — ಕರ್ನಾಟಕ ಸಗಟು ಮಾರುಕಟ್ಟೆ (${latestDate})`,
        '',
        ...topCrops.map(
          (c) =>
            `• ${c.labelKn}: ${formatCropUnitLine(c, true)} — ${formatMarketLocation(c.top.market, c.top.district, true)}`
        ),
        '',
        `ಎಲ್ಲಾ ಜಿಲ್ಲೆಗಳ ದರ, ₹/ಕೆ.ಜಿ ಬೆಲೆ ಹಾಗೂ 7 ದಿನಗಳ ದರ ಏರಿಳಿತ ನೋಡಿ: ${SITE_URL}`,
      ].join('\n')
    : [
        `🏆 Top Market by Crop • Karnataka Wholesale Market (${latestDate})`,
        '',
        ...topCrops.map(
          (c) =>
            `• ${c.labelEn}: ${formatCropUnitLine(c, false)} — ${formatMarketLocation(c.top.market, c.top.district, false)}`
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
      ? `ಕರ್ನಾಟಕದ ರೈತರು ಮತ್ತು ಹೋಲ್‌ಸೇಲ್ ವ್ಯಾಪಾರಿಗಳಿಗಾಗಿ ಇಂದಿನ "ಬೆಳೆವಾರು ಅಗ್ರ ಮಾರುಕಟ್ಟೆ" (ಪೀಕ್ ಮೋಡಲ್ ದರಗಳು - ${latestDate}) ಬಗ್ಗೆ ಸಂಪೂರ್ಣ ಕನ್ನಡದಲ್ಲಿ ಸಂಕ್ಷಿಪ್ತ ಸೋಶಿಯಲ್ ಮೀಡಿಯಾ ಪೋಸ್ಟ್ ಬರೆಯಿರಿ (750 ಅಕ್ಷರಗಳ ಒಳಗೆ):

${summaryLines}

ನಿಯಮಗಳು:
- ಕೇವಲ ಕನ್ನಡ ಭಾಷೆಯಲ್ಲಿ ಬರೆಯಿರಿ (ಮಾರುಕಟ್ಟೆ ಹೆಸರು ಮತ್ತು ಸಂಖ್ಯೆಗಳನ್ನು ನಿಖರವಾಗಿ ಉಳಿಸಿ).
- ಪ್ರತಿ ಬೆಳೆಯ ನಿಖರ ಮಾನದಂಡವನ್ನು (1,000 ಕಾಯಿ / ಕಾಯಿ ಅಥವಾ ಕ್ವಿಂಟಾಲ್) ಹಾಗೆಯೇ ಉಳಿಸಿ. ತೆಂಗಿನಕಾಯಿ ದರವನ್ನು ಕ್ವಿಂಟಾಲ್ ಎಂದು ಬರೆಯಬೇಡಿ.
- ಕೊನೆಯಲ್ಲಿ ಎಲ್ಲಾ ಜಿಲ್ಲೆಗಳ ದರ, ₹/ಕೆ.ಜಿ ಪರಿವರ್ತನೆ ಮತ್ತು 7 ದಿನಗಳ ಟ್ರೆಂಡ್ ನೋಡಲು ${SITE_URL} (${DISPLAY_URL}) ಭೇಟಿ ನೀಡುವಂತೆ ತಿಳಿಸಿ.
- ಯಾವುದೇ ಹ್ಯಾಶ್‌ಟ್ಯಾಗ್‌ಗಳನ್ನು ನೀವೇ ಸೇರಿಸಬೇಡಿ.
- ಕೇವಲ ಪೋಸ್ಟ್ ಪಠ್ಯವನ್ನು ಮಾತ್ರ ಹಿಂತಿರುಗಿಸಿ.`
      : `Write a concise, engaging social media post in English ONLY (under 750 characters) summarizing today's "Top Market by Crop" (Peak Modal Rates) across Karnataka APMC wholesale markets (${latestDate}):

${summaryLines}

Requirements:
- Write strictly in clear English (no Kannada text in this version).
- Keep all numbers, dates, units (1,000 nuts / per nut vs. Quintal), and market names exact. Do NOT label Coconut as per Quintal when listed per 1,000 nuts.
- End with a clear call to action to check full district rates, ₹/Kg conversion, and 7-day trends at ${SITE_URL} (${DISPLAY_URL}).
- Do NOT include hashtags (they will be appended automatically).
- Return ONLY the post caption text.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: prompt,
    });

    const text = response?.text?.trim();
    return `${text || fallbackBody}\n\n${HASHTAGS}`;
  } catch (err) {
    console.warn(`Gemini ${lang} caption failed, using fallback:`, err.message);
    return `${fallbackBody}\n\n${HASHTAGS}`;
  }
}

async function uploadToSupabaseStorage(pngBuffer, fileName) {
  const uploadUrl = `${VITE_SUPABASE_URL}/storage/v1/object/${BUCKET_NAME}/${fileName}`;

  const res = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_SECRET_KEY,
      Authorization: `Bearer ${SUPABASE_SECRET_KEY}`,
      'Content-Type': 'image/png',
      'x-upsert': 'true',
    },
    body: pngBuffer,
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
  console.log(`Published [${label}] to Facebook Page. Post ID:`, data.post_id || data.id);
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
  console.log(`Published [${label}] to Instagram. Media ID:`, published.id);
}

async function publishLanguagePost(latestDate, topCrops, lang) {
  const tag = lang.toLowerCase();
  const fileName = `top-market-by-crop-${latestDate}-${tag}.png`;

  const [caption, pngBuffer] = await Promise.all([
    generateGeminiCaption(latestDate, topCrops, lang),
    renderTopMarketPoster(latestDate, topCrops, lang),
  ]);

  if (IS_DRY_RUN) {
    const previewPath = path.join(__dirname, `preview-${tag}.png`);
    fs.writeFileSync(previewPath, pngBuffer);
    console.log(`[DRY RUN] Saved ${previewPath}`);
    console.log(`[DRY RUN] ${lang} Caption:\n${caption}\n---`);
    return;
  }

  const publicImageUrl = await uploadToSupabaseStorage(pngBuffer, fileName);
  console.log(`Uploaded [${lang}] Top Market by Crop board:`, publicImageUrl);

  await publishToFacebookPage(publicImageUrl, caption, lang);
  await publishToInstagram(publicImageUrl, caption, lang);
}

async function main() {
  const result = await fetchTopMarketsByCrop();
  if (!result) return;

  const { latestDate, topCrops } = result;
  console.log(
    `Preparing Top Market by Crop posts for ${latestDate}:`,
    topCrops.map((c) => `${c.labelEn}: ${c.top.market} (${formatINR(c.top.modal_price)})`).join(', ')
  );

  // 1. English "Top Market by Crop" post (Facebook + Instagram)
  await publishLanguagePost(latestDate, topCrops, 'EN');

  if (!IS_DRY_RUN) await sleep(4000);

  // 2. Kannada "ಬೆಳೆವಾರು ಅಗ್ರ ಮಾರುಕಟ್ಟೆ" post (Facebook + Instagram)
  await publishLanguagePost(latestDate, topCrops, 'KN');

  if (!IS_DRY_RUN) {
    await cleanupOldSupabaseCards(CLEANUP_RETENTION_DAYS);
    fs.writeFileSync(STATE_FILE, latestDate, 'utf8');
    console.log('All Top Market by Crop social posts completed successfully.');
  }
}

main().catch((err) => {
  console.error('Template social automation failed:', err);
  process.exit(1);
});