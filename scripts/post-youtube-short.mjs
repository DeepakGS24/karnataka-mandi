import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { google } from 'googleapis';
import { GoogleGenAI } from '@google/genai';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import ffmpegPath from 'ffmpeg-static';
import {
  UNIT_1000_NUTS,
  formatPriceValue,
  getRowUnitMode,
} from '../src/utils/priceUnits.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const STATE_FILE = path.join(__dirname, '.last-posted-youtube-date.txt');
const MUSIC_DIR = path.join(__dirname, 'music');

const TEMP_PNG = path.join(__dirname, '.tmp-yt-card.png');
const TEMP_VOICE = path.join(__dirname, '.tmp-yt-voice.mp3');
const TEMP_MP4 = path.join(__dirname, '.tmp-yt-short.mp4');

// Load .env
const envPath = path.join(ROOT_DIR, '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
    }
  }
}

for (const fontPath of [
  'C:\\Windows\\Fonts\\Nirmala.ttf',
  'C:\\Windows\\Fonts\\NirmalaB.ttf',
  'C:\\Windows\\Fonts\\NirmalaS.ttf',
]) {
  try {
    if (fs.existsSync(fontPath)) GlobalFonts.registerFromPath(fontPath, 'Nirmala UI');
  } catch {}
}

const {
  VITE_SUPABASE_URL,
  SUPABASE_SECRET_KEY,
  GEMINI_API_KEY,
  YOUTUBE_CLIENT_ID,
  YOUTUBE_CLIENT_SECRET,
  YOUTUBE_REFRESH_TOKEN,
} = process.env;

const SITE_URL = 'https://www.karnatakamandi.com';
const DISPLAY_URL = 'www.karnatakamandi.com';

const TARGET_CROPS = [
  {
    key: 'COCONUT',
    labelEn: 'COCONUT',
    labelKn: 'ತೆಂಗಿನಕಾಯಿ',
    filterQuery: 'commodity=ilike.*Coconut*&commodity=not.ilike.*Copra*',
  },
  {
    key: 'ARECANUT',
    labelEn: 'ARECANUT',
    labelKn: 'ಅಡಿಕೆ',
    filterQuery: 'or=(commodity.ilike.*Areca*,commodity.ilike.*Betel*)',
  },
  {
    key: 'COPRA',
    labelEn: 'COPRA',
    labelKn: 'ಕೊಬ್ಬರಿ',
    filterQuery: 'commodity=ilike.*Copra*',
  },
  {
    key: 'BANANA',
    labelEn: 'BANANA',
    labelKn: 'ಬಾಳೆಹಣ್ಣು',
    filterQuery: 'commodity=ilike.*Banana*',
  },
];

function formatINR(num) {
  return `₹${Math.round(Number(num)).toLocaleString('en-IN')}`;
}

function cleanupTempFiles() {
  for (const file of [TEMP_PNG, TEMP_VOICE, TEMP_MP4]) {
    try {
      if (fs.existsSync(file)) fs.unlinkSync(file);
    } catch {}
  }
}

async function fetchTopMarketsByCrop() {
  const headers = {
    apikey: SUPABASE_SECRET_KEY,
    Authorization: `Bearer ${SUPABASE_SECRET_KEY}`,
  };

  const dateRes = await fetch(
    `${VITE_SUPABASE_URL}/rest/v1/mandi_prices?select=price_date&order=price_date.desc&limit=1`,
    { headers }
  );
  const dateRows = await dateRes.json();
  const latestDate = dateRows?.[0]?.price_date;
  if (!latestDate) throw new Error('No records found in mandi_prices.');

  if (fs.existsSync(STATE_FILE) && fs.readFileSync(STATE_FILE, 'utf8').trim() === latestDate) {
    console.log(`YouTube Short already posted for ${latestDate}. Skipping.`);
    return null;
  }

  const topCrops = await Promise.all(
    TARGET_CROPS.map(async (crop) => {
      const cropDateRes = await fetch(
        `${VITE_SUPABASE_URL}/rest/v1/mandi_prices?select=price_date&${crop.filterQuery}&order=price_date.desc&limit=1`,
        { headers }
      );
      const cropDateRows = await cropDateRes.json();
      const cropLatestDate = cropDateRows?.[0]?.price_date;
      if (!cropLatestDate) return { ...crop, top: null };

      const rowsRes = await fetch(
        `${VITE_SUPABASE_URL}/rest/v1/mandi_prices?select=market,district,commodity,modal_price,unit,price_date&${crop.filterQuery}&price_date=eq.${cropLatestDate}&order=modal_price.desc&limit=20`,
        { headers }
      );
      const rows = await rowsRes.json();
      return { ...crop, top: Array.isArray(rows) && rows.length > 0 ? rows[0] : null };
    })
  );

  const validCrops = topCrops.filter((c) => c.top !== null);
  if (validCrops.length === 0) throw new Error('No matching crops found.');
  return { latestDate, topCrops: validCrops };
}

async function generateYouTubeMetadata(latestDate, topCrops) {
  const title = `Karnataka APMC Mandi Rates (${latestDate}) | Coconut, Arecanut, Copra, Banana #Shorts`;

  const lines = topCrops.map((c) => {
    const mode = getRowUnitMode(c.top);
    if (mode === UNIT_1000_NUTS) {
      const perNut = formatPriceValue(c.top.modal_price, 'KG', mode);
      return `• ${c.labelKn} (${c.labelEn}): ${formatINR(c.top.modal_price)}/1,000 nuts (≈ ${perNut}/nut) — ${c.top.market} (${c.top.district})`;
    }
    return `• ${c.labelKn} (${c.labelEn}): ${formatINR(c.top.modal_price)}/Quintal — ${c.top.market} (${c.top.district})`;
  });

  const fallbackDesc = [
    `🌾 ಇಂದಿನ ಕರ್ನಾಟಕ ಪ್ರಮುಖ APMC ಮಾರುಕಟ್ಟೆ ದರಗಳು (${latestDate})`,
    `Today's Top Karnataka APMC Wholesale Mandi Rates:`,
    '',
    ...lines,
    '',
    `ಎಲ್ಲಾ ಜಿಲ್ಲೆಗಳ ದರ, ₹/Kg ಬೆಲೆ & 7 ದಿನಗಳ ಟ್ರೆಂಡ್ ನೋಡಿ: ${SITE_URL}`,
    '',
    '#KarnatakaMandi #APMCKarnataka #KarnatakaFarmers #MandiRates #Shorts #ಕೃಷಿಬೆಲೆ',
  ].join('\n');

  if (!GEMINI_API_KEY) return { title, description: fallbackDesc };

  try {
    const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
    const prompt = `Write a short bilingual (Kannada + English) YouTube Shorts video description (under 700 characters) for Karnataka farmers summarizing today's APMC modal rates (${latestDate}):
${lines.join('\n')}
Keep every unit exact (do NOT label Coconut as per Quintal when listed per 1,000 nuts; keep the approximate ₹/nut rate). Include a clear call to visit ${SITE_URL} (${DISPLAY_URL}) for all district rates and ₹/Kg prices, and end with 6 hashtags including #Shorts #KarnatakaMandi #APMCKarnataka. Return ONLY the description text.`;

    const res = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: prompt,
    });
    return { title, description: res?.text?.trim() || fallbackDesc };
  } catch {
    return { title, description: fallbackDesc };
  }
}

async function renderVerticalShortPng(latestDate, topCrops) {
  const width = 1080;
  const height = 1920;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const fontFamily = '"Nirmala UI", "Noto Sans Kannada", Sans';

  // Full vertical plum gradient background
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, '#280a3b');
  bgGrad.addColorStop(0.55, '#42145f');
  bgGrad.addColorStop(1, '#1e072d');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Header block
  ctx.fillStyle = '#fde047';
  ctx.font = `bold 44px ${fontFamily}`;
  ctx.fillText('KARNATAKA MANDI', 64, 175);

  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 34px ${fontFamily}`;
  ctx.fillText('ಇಂದಿನ ಅಗ್ರ APMC ಮಾರುಕಟ್ಟೆ ದರಗಳು', 64, 232);

  // Date badge
  ctx.fillStyle = '#16a34a';
  ctx.beginPath();
  ctx.roundRect(64, 264, 370, 48, 24);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 24px ${fontFamily}`;
  ctx.fillText(`● Updated: ${latestDate}`, 88, 296);

  // 4 stacked cards in YouTube Shorts safe zone
  const cardX = 64;
  const cardW = 876;
  const cardH = 215;
  const gap = 26;
  let y = 350;

  for (const item of topCrops.slice(0, 4)) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(cardX, y, cardW, cardH, 24);
    ctx.fill();

    // Left accent strip
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.roundRect(cardX, y, 16, cardH, [24, 0, 0, 24]);
    ctx.fill();

    // Crop title
    ctx.fillStyle = '#280a3b';
    ctx.font = `bold 34px ${fontFamily}`;
    ctx.fillText(`${item.labelKn} • ${item.labelEn}`, cardX + 40, y + 58);

    // Price
    const unitMode = getRowUnitMode(item.top);
    const isPer1000Nuts = unitMode === UNIT_1000_NUTS;
    const priceText = formatINR(item.top.modal_price);
    ctx.fillStyle = '#42145f';
    ctx.font = `bold 52px ${fontFamily}`;
    ctx.fillText(priceText, cardX + 40, y + 126);

    const unitText = isPer1000Nuts
      ? `per 1,000 nuts (≈ ${formatPriceValue(item.top.modal_price, 'KG', unitMode)}/nut)`
      : 'per Quintal (100 kg)';
    ctx.fillStyle = '#6b7280';
    ctx.font = `600 22px ${fontFamily}`;
    ctx.fillText(unitText, cardX + 40 + ctx.measureText(priceText).width + 18, y + 122);

    // Top Market & District
    ctx.fillStyle = '#42145f';
    ctx.font = `bold 25px ${fontFamily}`;
    ctx.fillText(
      `🏆 ${item.top.market} (${item.top.district})`,
      cardX + 40,
      y + 180
    );

    y += cardH + gap;
  }

  // CTA Box
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.roundRect(64, 1335, 876, 130, 24);
  ctx.fill();

  ctx.fillStyle = '#280a3b';
  ctx.font = `bold 26px ${fontFamily}`;
  ctx.fillText('ಎಲ್ಲಾ ಜಿಲ್ಲೆಗಳ ದರ & ₹/Kg ಬೆಲೆಗಾಗಿ ಭೇಟಿ ನೀಡಿ:', 92, 1386);

  ctx.font = `bold 38px ${fontFamily}`;
  ctx.fillText(`🌐 ${DISPLAY_URL}`, 92, 1440);

  const pngBuffer = await canvas.encode('png');
  fs.writeFileSync(TEMP_PNG, pngBuffer);
}

function generateKannadaVoiceover(latestDate, topCrops) {
  const spokenCrops = topCrops
    .slice(0, 4)
    .map((c) => {
      const mode = getRowUnitMode(c.top);
      const roundedModal = Math.round(Number(c.top.modal_price));
      if (mode === UNIT_1000_NUTS) {
        const perNut = Number((roundedModal / 1000).toFixed(1));
        return `${c.labelKn}, ${c.top.market} ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ ಸಾವಿರ ಕಾಯಿಗೆ ${roundedModal} ರೂಪಾಯಿ, ಅಂದರೆ ಒಂದು ಕಾಯಿಗೆ ಸುಮಾರು ${perNut} ರೂಪಾಯಿ.`;
      }
      return `${c.labelKn}, ${c.top.market} ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ ಕ್ವಿಂಟಾಲ್‌ಗೆ ${roundedModal} ರೂಪಾಯಿ.`;
    })
    .join(' ');

  const narrationText = [
    `ನಮಸ್ಕಾರ ರೈತ ಬಾಂಧವರೇ.`,
    `${latestDate} ರ ಕರ್ನಾಟಕದ ಪ್ರಮುಖ ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆ ದರಗಳು.`,
    spokenCrops,
    `ಎಲ್ಲಾ ಜಿಲ್ಲೆಗಳ ಸಂಪೂರ್ಣ ದರ ಮತ್ತು ಪ್ರತಿ ಕೆ.ಜಿ ಬೆಲೆಗಾಗಿ karnatakamandi.com ಭೇಟಿ ನೀಡಿ.`,
  ].join(' ');

  // Use kn-IN-GaganNeural (male) or kn-IN-SapnaNeural (female)
  const ttsArgs = [
    '--voice', 'kn-IN-GaganNeural',
    '--rate=+5%',
    '--text', narrationText,
    '--write-media', TEMP_VOICE,
  ];

  const runners = [
    { cmd: 'edge-tts', args: ttsArgs },
    { cmd: 'python', args: ['-m', 'edge_tts', ...ttsArgs] },
    { cmd: 'py', args: ['-m', 'edge_tts', ...ttsArgs] },
  ];

  for (const runner of runners) {
    try {
      execFileSync(runner.cmd, runner.args, { stdio: 'ignore' });
      if (fs.existsSync(TEMP_VOICE) && fs.statSync(TEMP_VOICE).size > 0) {
        console.log(`Generated Kannada voiceover via ${runner.cmd}.`);
        return true;
      }
    } catch {
      // Try next runner
    }
  }

  console.warn('edge-tts unavailable; continuing with background audio only.');
  return false;
}

function pickRandomMusicTrack() {
  if (!fs.existsSync(MUSIC_DIR)) return null;
  const files = fs
    .readdirSync(MUSIC_DIR)
    .filter((f) => /\.(mp3|wav|m4a)$/i.test(f));
  if (files.length === 0) return null;
  const picked = files[Math.floor(Math.random() * files.length)];
  console.log('Selected background music:', picked);
  return path.join(MUSIC_DIR, picked);
}

function buildMp4FromAssets(hasVoice) {
  const trackPath = pickRandomMusicTrack();
  let args;

  if (hasVoice && trackPath) {
    // Mix Kannada voiceover (100% volume + 1.2s ending pause) with background music (18% volume)
    args = [
      '-y',
      '-loop', '1',
      '-i', TEMP_PNG,
      '-i', TEMP_VOICE,
      '-stream_loop', '-1',
      '-i', trackPath,
      '-filter_complex',
      '[1:a]apad=pad_dur=1.2,volume=1.0[voice];[2:a]volume=0.18[music];[voice][music]amix=inputs=2:duration=first:dropout_transition=2[a]',
      '-map', '0:v',
      '-map', '[a]',
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-vf', 'scale=1080:1920',
      '-c:a', 'aac',
      '-b:a', '128k',
      '-shortest',
      TEMP_MP4,
    ];
  } else if (hasVoice) {
    // Voiceover only + 1.2s ending pause
    args = [
      '-y',
      '-loop', '1',
      '-i', TEMP_PNG,
      '-i', TEMP_VOICE,
      '-map', '0:v',
      '-map', '1:a',
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-vf', 'scale=1080:1920',
      '-af', 'apad=pad_dur=1.2',
      '-c:a', 'aac',
      '-b:a', '128k',
      '-shortest',
      TEMP_MP4,
    ];
  } else if (trackPath) {
    // Background music only (12 seconds)
    args = [
      '-y',
      '-loop', '1',
      '-i', TEMP_PNG,
      '-stream_loop', '-1',
      '-i', trackPath,
      '-c:v', 'libx264',
      '-t', '12',
      '-pix_fmt', 'yuv420p',
      '-vf', 'scale=1080:1920',
      '-af', 'afade=t=in:st=0:d=0.5,afade=t=out:st=10.5:d=1.5,volume=0.45',
      '-c:a', 'aac',
      '-b:a', '128k',
      '-shortest',
      TEMP_MP4,
    ];
  } else {
    // Silent fallback (12 seconds)
    args = [
      '-y',
      '-loop', '1',
      '-i', TEMP_PNG,
      '-f', 'lavfi',
      '-i', 'anullsrc=r=44100:cl=stereo',
      '-c:v', 'libx264',
      '-t', '12',
      '-pix_fmt', 'yuv420p',
      '-vf', 'scale=1080:1920',
      '-c:a', 'aac',
      '-shortest',
      TEMP_MP4,
    ];
  }

  execFileSync(ffmpegPath, args, { stdio: 'ignore' });
}

async function uploadToYouTube({ title, description }) {
  const oauth2Client = new google.auth.OAuth2(
    YOUTUBE_CLIENT_ID,
    YOUTUBE_CLIENT_SECRET,
    'http://localhost:3000/oauth2callback'
  );
  oauth2Client.setCredentials({ refresh_token: YOUTUBE_REFRESH_TOKEN });

  const youtube = google.youtube({ version: 'v3', auth: oauth2Client });

  const res = await youtube.videos.insert({
    part: ['snippet', 'status'],
    notifySubscribers: true,
    requestBody: {
      snippet: {
        title,
        description,
        tags: [
          'Karnataka Mandi',
          'Karnataka APMC rates',
          'Coconut rate Karnataka',
          'Arecanut rate Karnataka',
          'Copra rate Tiptur',
          'Banana rate Karnataka',
          'Shorts',
        ],
        categoryId: '22',
        defaultLanguage: 'kn',
      },
      status: {
        privacyStatus: 'public', // Change to 'unlisted' if you want a private test run first
        selfDeclaredMadeForKids: false,
      },
    },
    media: {
      body: fs.createReadStream(TEMP_MP4),
    },
  });

  console.log('Published YouTube Short! Video ID:', res.data.id);
  console.log('Watch URL:', `https://youtube.com/shorts/${res.data.id}`);
}

async function main() {
  try {
    const result = await fetchTopMarketsByCrop();
    if (!result) return;

    const { latestDate, topCrops } = result;
    console.log(`Rendering YouTube Short with Kannada voiceover for ${latestDate}...`);

    const meta = await generateYouTubeMetadata(latestDate, topCrops);
    await renderVerticalShortPng(latestDate, topCrops);
    const hasVoice = generateKannadaVoiceover(latestDate, topCrops);
    buildMp4FromAssets(hasVoice);
    await uploadToYouTube(meta);

    fs.writeFileSync(STATE_FILE, latestDate, 'utf8');
    console.log('YouTube Short automation completed.');
  } finally {
    cleanupTempFiles();
  }
}

main().catch((err) => {
  console.error('YouTube upload failed:', err.message || err);
  process.exit(1);
});