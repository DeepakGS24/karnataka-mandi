// Cloudflare Pages Function: POST /api/chat
// Zero-dependency agentic backend for Karnataka Mandi ("Mandi Sahayaka")
// Uses native fetch() against Supabase REST, Gemini API (tool-calling + vision),
// optional Groq fallback, and optional Cloudflare Workers KV (MANDI_AI_CACHE).

import { calculateBorewellCost, formatINR } from '../../src/utils/borewellModel.js';

const DEFAULT_TEXT_MODEL = 'gemini-3.5-flash-lite';
const DEFAULT_VISION_MODEL = 'gemini-3.8-flash';
const DEFAULT_GROQ_MODEL = 'openai/gpt-oss-20b';

const MAX_MESSAGE_CHARS = 800;
const MAX_HISTORY_TURNS = 6;
const MAX_IMAGE_BASE64_CHARS = 2_600_000; // ~1.9 MB binary image limit
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const RATE_LIMIT_MAX_REQ = 12;
const RATE_LIMIT_WINDOW_MS = 60_000;
const CACHE_TTL_SECONDS = 3600; // 1 hour (picks up evening 6:30 PM sync promptly)

// Best-effort in-memory burst limiter (zero KV writes consumed)
const ipBuckets = new Map();

// Canonical alias expansions for Karnataka Agmarknet naming differences
const SEARCH_ALIASES = {
  arecanut: ['areca', 'betel'],
  'areca nut': ['areca', 'betel'],
  betelnut: ['areca', 'betel'],
  tumakuru: ['tumkur', 'tumakuru'],
  tumkur: ['tumkur', 'tumakuru'],
  bengaluru: ['bangalore', 'bengaluru'],
  bangalore: ['bangalore', 'bengaluru'],
  shivamogga: ['shimoga', 'shivamogga'],
  shimoga: ['shimoga', 'shivamogga'],
  mysuru: ['mysore', 'mysuru'],
  mysore: ['mysore', 'mysuru'],
  mangaluru: ['mangalore', 'mangaluru'],
  mangalore: ['mangalore', 'mangaluru'],
  kalaburagi: ['gulbarga', 'kalaburagi'],
  gulbarga: ['gulbarga', 'kalaburagi'],
  belagavi: ['belgaum', 'belagavi'],
  belgaum: ['belgaum', 'belagavi'],
  hubballi: ['hubli', 'hubballi'],
  hubli: ['hubli', 'hubballi'],
  ballari: ['bellary', 'ballari'],
  bellary: ['bellary', 'ballari'],
  vijayapura: ['bijapur', 'vijayapura'],
  bijapur: ['bijapur', 'vijayapura'],
};

// Static knowledge base synced with your Guides, DGS FarmVille, Farmland & Contact info
const STATIC_KNOWLEDGE = [
  {
    id: 'guide-apmc-pricing',
    type: 'GUIDE',
    path: '/guides',
    keywords: ['min', 'modal', 'max', 'auction', 'rems', 'e-tender', 'tender', 'bid', 'price', 'ಹರಾಜು', 'ಟೆಂಡರ್', 'ಮಾದರಿ'],
    titleEn: 'APMC E-Tender & Auction Pricing (Min, Modal, Max)',
    titleKn: 'ಕರ್ನಾಟಕ APMC ಇ-ಟೆಂಡರ್ ಮತ್ತು ಹರಾಜು ದರ ವ್ಯವಸ್ಥೆ',
    summary:
      'Minimum rate reflects lower-grade or higher-moisture lots; Maximum is the highest bid for top grade; Modal rate is the price where the largest volume traded (most reliable benchmark). Under Karnataka ReMS e-tender, sealed digital bids stay hidden until closing so traders compete fairly and farmers can reject bids below their expectation.',
  },
  {
    id: 'guide-copra',
    type: 'GUIDE',
    path: '/guides',
    keywords: ['copra', 'tiptur', 'arsikere', 'gubbi', 'huliyar', 'moisture', 'ball copra', 'kobbari', 'ಕೊಬ್ಬರಿ', 'ತಿಪಟೂರು', 'ಅರಸೀಕೆರೆ'],
    titleEn: 'Tiptur, Arsikere & Gubbi Copra Grading & Auction Days',
    titleKn: 'ತಿಪಟೂರು, ಅರಸೀಕೆರೆ ಮತ್ತು ಗುಬ್ಬಿ ಕೊಬ್ಬರಿ ಮಾರುಕಟ್ಟೆ',
    summary:
      'Ball copra (Unde Kobbari) aged 10-12 months with moisture below 6% earns top bids. Typical auction clusters: Tiptur (Wed & Sat), Arsikere (Tue & Fri), Gubbi & Huliyar (Mon & Thu). Arrive a day earlier for lot entry and weighment; verify local APMC schedule before travelling.',
  },
  {
    id: 'guide-arecanut',
    type: 'GUIDE',
    path: '/guides',
    keywords: ['arecanut', 'areca', 'rashi', 'bette', 'gorabalu', 'chali', 'supari', 'shivamogga', 'sirsi', 'mangaluru', 'puttur', 'ಅಡಿಕೆ', 'ರಾಶಿ', 'ಚಾಲಿ'],
    titleEn: 'Arecanut Varieties (Rashi, Bette, Chali) & Major Mandis',
    titleKn: 'ಕರ್ನಾಟಕದ ಅಡಿಕೆ ತಳಿಗಳು (ರಾಶಿ, ಬೆಟ್ಟೆ, ಚಾಲಿ)',
    summary:
      'Malnad/Central mandis (Shivamogga, Sagar, Sirsi, Davanagere, Channagiri) trade boiled red varieties (Rashi Idi, Bette, Gorabalu). Coastal mandis (Mangaluru, Puttur, Bantwal) specialize in sun-dried White Chali (New & Old Supari). Grade lots before bagging so damaged nuts do not drag down sample bids.',
  },
  {
    id: 'guide-fruits-id',
    type: 'GUIDE',
    path: '/guides',
    keywords: ['fruits', 'fid', 'farmer id', 'rtc', 'pahani', 'bhoomi', 'registration', 'rsk', 'ಫ್ರೂಟ್ಸ್', 'ರೈತ id', 'ಪಹಣಿ'],
    titleEn: 'Karnataka FRUITS Farmer ID (FID) Registration',
    titleKn: 'ಕರ್ನಾಟಕ FRUITS ರೈತ ID (FID) ನೋಂದಣಿ',
    summary:
      'FRUITS (fruits.karnataka.gov.in) links Bhoomi RTC (Pahani), Aadhaar, and NPCI-seeded bank accounts into one Farmer ID required for Krishi Bhagya, PMKSY drip irrigation, PM-KISAN, crop insurance, and MSP procurement. Required documents: Aadhaar with OTP-linked mobile, latest RTC, bank passbook front page, and Caste Certificate (if SC/ST). Self-register online or visit the local Raitha Samparka Kendra (RSK) / CSC.',
  },
  {
    id: 'guide-deductions',
    type: 'GUIDE',
    path: '/guides',
    keywords: ['hamali', 'commission', 'fee', 'deduction', 'weighment', 'takpatti', 'slip', 'bill', 'sale slip', 'ತಕ್‌ಪಟ್ಟಿ', 'ಹಮಾಲಿ', 'ಕಡಿತ', 'ಶುಲ್ಕ'],
    titleEn: 'APMC Market Fee, Hamali & Takpatti Verification',
    titleKn: 'APMC ಮಾರುಕಟ್ಟೆ ಶುಲ್ಕ, ಹಮಾಲಿ ಮತ್ತು ತಕ್‌ಪಟ್ಟಿ',
    summary:
      'Always weigh produce on a calibrated electronic scale in your presence and verify tare (empty bag) deduction. Collect the official printed Takpatti (sale slip) listing gross, tare, net weight, winning rate, and itemized charges. Under Karnataka APMC rules, statutory market fee is payable by licensed buyers, and hamali rates follow the local APMC schedule. Report unauthorized deductions to the APMC Secretary.',
  },
  {
    id: 'guide-banana',
    type: 'GUIDE',
    path: '/guides',
    keywords: ['banana', 'yelakki', 'robusta', 'g9', 'nendran', 'harvest', 'grading', 'ಬಾಳೆಹಣ್ಣು', 'ಏಲಕ್ಕಿ', 'ರೋಬಸ್ಟಾ'],
    titleEn: 'Banana Harvesting, Varieties & Wholesale Dynamics',
    titleKn: 'ಬಾಳೆಹಣ್ಣು ಕಟಾವು, ತಳಿಗಳು ಮತ್ತು ಸಗಟು ದರ',
    summary:
      'Yelakki Bale (Bengaluru Rural, Ramanagara, Tumakuru, Mysuru) typically fetches 2x-3x the rate of Robusta/G9 (Ballari, Chitradurga, Haveri). Nendran is major in coastal/Malnad districts. Harvest at 75%-80% angular fullness, avoid latex stains, and transport in cushioned crates in shade.',
  },
  {
    id: 'service-dgs-farmville',
    type: 'BUY',
    path: '/buy',
    phone: '+91 99802 32297',
    whatsapp: 'https://wa.me/919980232297?text=Hi%20DGS%20FarmVille%2C%20I%20would%20like%20to%20enquire%20about%20fresh%20farm%20produce.',
    mapsUrl: 'https://maps.app.goo.gl/o8RsQfbGoYzYhyjd8?g_st=ac',
    youtubeUrl: 'https://youtu.be/o7St7bhyY68',
    keywords: ['buy', 'dgs', 'farmville', 'order', 'wholesale', 'retail', 'tender coconut', 'green chilli', 'coconut', 'copra', 'arecanut', 'banana', 'ಖರೀದಿ', 'ಎಳನೀರು', 'ಮೆಣಸಿನಕಾಯಿ'],
    titleEn: 'Buy Direct from DGS FarmVille',
    titleKn: 'DGS FarmVille ನಿಂದ ನೇರ ಖರೀದಿ',
    summary:
      'Direct farm-to-buyer wholesale and retail orders from DGS FarmVille for 6 items: Coconut, Tender Coconut, Copra, Arecanut, Banana, and Green Chilli. Phone & WhatsApp: +91 99802 32297 (9980232297). Farm video: https://youtu.be/o7St7bhyY68. Google Maps: https://maps.app.goo.gl/o8RsQfbGoYzYhyjd8?g_st=ac',
  },
  {
    id: 'service-farmland',
    type: 'FARMLAND',
    path: '/farmland',
    phone: '+91 91086 39241',
    whatsapp: 'https://wa.me/919108639241?text=Hi%2C%20I%20would%20like%20details%20about%20Managed%20Farmland%20near%20Gulur%2C%20Tumkur.',
    mapsUrl: 'https://maps.app.goo.gl/aA88Ccf1oJ57uyEA6?g_st=ac',
    keywords: ['farmland', 'land', 'gulur', 'tumkur', 'managed', 'sandalwood', 'borewell', 'plot', 'ಫಾರ್ಮ್‌ಲ್ಯಾಂಡ್', 'ಭೂಮಿ', 'ಗೂಳೂರು'],
    titleEn: 'Managed Farmland near Gulur, Tumkur District',
    titleKn: 'ಗೂಳೂರು, ತುಮಕೂರು ಜಿಲ್ಲೆ ಸಮೀಪ ಮ್ಯಾನೇಜ್ಡ್ ಫಾರ್ಮ್‌ಲ್ಯಾಂಡ್',
    summary:
      'Managed farmland near Gulur, Tumkur District featuring fully managed, 100% natural chemical-free cultivation, zero maintenance charges, solar-powered borewell, drip irrigation, and grid electricity. Plantation options include Sandalwood, Red Sandalwood, Coconut, or custom cultivation (arecanut, banana, teak, silver oak, fruits). Contact Phone & WhatsApp: +91 91086 39241 (9108639241). Google Maps: https://maps.app.goo.gl/aA88Ccf1oJ57uyEA6?g_st=ac',
  },
  {
    id: 'service-contact',
    type: 'CONTACT',
    path: '/contact',
    phone: '+91 91086 39241',
    email: 'contact@karnatakamandi.com',
    keywords: ['contact', 'phone', 'email', 'support', 'help', 'correction', 'advertise', 'hours', 'ಸಂಪರ್ಕ', 'ಫೋನ್', 'ಇಮೇಲ್'],
    titleEn: 'Karnataka Mandi Contact & Support',
    titleKn: 'ಕರ್ನಾಟಕ ಮಂಡಿ ಸಂಪರ್ಕ ವಿವರಗಳು',
    summary:
      'General enquiries, rate corrections, scheme updates, partnerships, and Managed Farmland visits: Phone/WhatsApp +91 91086 39241 (Mon-Sat, 9:00 AM - 6:00 PM IST), Email: contact@karnatakamandi.com. For DGS FarmVille produce orders specifically, call/WhatsApp +91 99802 32297.',
  },
];

// Gemini Function Declarations
const GEMINI_TOOLS = [
  {
    function_declarations: [
      {
        name: 'get_mandi_prices',
        description:
          'Fetch live/latest Karnataka APMC auction prices from Supabase mandi_prices. Always pass English canonical crop/district/market names (e.g., Coconut, Copra, Arecanut, Banana, Tomato, Tiptur, Tumakuru, Shivamogga, Bengaluru).',
        parameters: {
          type: 'OBJECT',
          properties: {
            commodity: { type: 'STRING', description: 'English commodity name or keyword, e.g. Copra, Coconut, Arecanut, Banana, Tomato' },
            district: { type: 'STRING', description: 'Optional Karnataka district name in English' },
            market: { type: 'STRING', description: 'Optional APMC market name in English, e.g. Tiptur' },
            limit: { type: 'INTEGER', description: 'Max rows to return (1-20, default 10)' },
          },
        },
      },
      {
        name: 'get_price_trend',
        description:
          'Calculate recent auction-day price trend (average modal, min, max, top market, percent change) for a commodity from mandi_prices.',
        parameters: {
          type: 'OBJECT',
          properties: {
            commodity: { type: 'STRING', description: 'English commodity name, e.g. Banana, Coconut, Copra, Arecanut' },
            district: { type: 'STRING', description: 'Optional Karnataka district name in English' },
            days: { type: 'INTEGER', description: 'Number of recent auction dates to inspect (2-30, default 7)' },
          },
          required: ['commodity'],
        },
      },
      {
        name: 'get_top_market',
        description:
          'Find the highest-paying Karnataka APMC markets (ranked by modal_price) on the latest available auction date for a given commodity.',
        parameters: {
          type: 'OBJECT',
          properties: {
            commodity: { type: 'STRING', description: 'English commodity name, e.g. Arecanut, Copra, Coconut, Banana' },
            district: { type: 'STRING', description: 'Optional district filter in English' },
          },
          required: ['commodity'],
        },
      },
      {
        name: 'search_wholesale_markets',
        description:
          'Search the Karnataka APMC wholesale_markets directory by district, market name, or traded commodity.',
        parameters: {
          type: 'OBJECT',
          properties: {
            query: { type: 'STRING', description: 'Optional market name or commodity keyword' },
            district: { type: 'STRING', description: 'Optional district name' },
          },
        },
      },
      {
        name: 'search_farm_schemes',
        description:
          'Search Karnataka State, Central, and Joint agricultural subsidy schemes from Supabase farm_schemes table.',
        parameters: {
          type: 'OBJECT',
          properties: {
            query: { type: 'STRING', description: 'Keyword like Krishi Bhagya, PMKSY, drip, solar, loan, insurance, coconut, PM-KISAN' },
            gov_level: { type: 'STRING', description: 'Optional filter: STATE, CENTRAL, or JOINT' },
          },
        },
      },
      {
        name: 'search_guides_and_services',
        description:
          'Search Karnataka Mandi static Farmer Guides (ReMS e-tender, copra moisture/auction days, arecanut varieties, FRUITS ID, hamali/takpatti, banana grading) plus DGS FarmVille (/buy), Managed Farmland (/farmland), and Contact (/contact) info.',
        parameters: {
          type: 'OBJECT',
          properties: {
            query: { type: 'STRING', description: 'Topic or service keyword' },
          },
          required: ['query'],
        },
      },
      {
        name: 'estimate_borewell_cost',
        description:
          'Estimate 2027 Karnataka agricultural 6.5-inch borewell drilling cost (Low, Typical, High range) using regional geological slabs, MS/PVC casing, optional submersible pump/pipes/cable package, and optional 18% GST.',
        parameters: {
          type: 'OBJECT',
          properties: {
            district: { type: 'STRING', description: 'Karnataka district name in English, e.g. Tumakuru, Kolar, Shivamogga, Belagavi' },
            depth_ft: { type: 'INTEGER', description: 'Target borewell depth in feet (100-1400, default 800)' },
            casing_ft: { type: 'INTEGER', description: 'Casing pipe length in feet (20-150, optional)' },
            casing_type: { type: 'STRING', description: 'MS (default, heavy steel) or PVC' },
            include_pump: { type: 'BOOLEAN', description: 'Include pump, HDPE/column pipes, cable, starter panel & lowering' },
            include_gst: { type: 'BOOLEAN', description: 'Include 18% GST' },
          },
        },
      },
    ],
  },
];

// Helpers
function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function cleanTerm(val) {
  return String(val || '')
    .replace(/[,()*%'"\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
}

function getSearchTerms(raw) {
  const cleaned = cleanTerm(raw);
  if (!cleaned) return [];
  const lower = cleaned.toLowerCase();
  const mapped = SEARCH_ALIASES[lower];
  return mapped ? Array.from(new Set(mapped)) : [cleaned];
}

function formatDateIST() {
  const istMs = Date.now() + 5.5 * 60 * 60 * 1000;
  return new Date(istMs).toISOString().slice(0, 10);
}

function isCoconutCommodity(commodity) {
  const name = String(commodity || '').toLowerCase();
  return name.includes('coconut') && !name.includes('copra');
}

function getRowUnitMode(row) {
  if (!row) return 'QUINTAL';
  if (row.unit === '1000_NUTS') return '1000_NUTS';
  if (isCoconutCommodity(row.commodity)) {
    const refPrice = Number(row.modal_price || row.max_price || row.min_price || 0);
    if (Number.isFinite(refPrice) && refPrice >= 10000) return '1000_NUTS';
  }
  return 'QUINTAL';
}

function convertPrice(val, unit, unitMode = 'QUINTAL') {
  const num = Number(val);
  if (!Number.isFinite(num)) return null;
  if (unit === 'KG') {
    return unitMode === '1000_NUTS'
      ? Number((num / 1000).toFixed(2))
      : Number((num / 100).toFixed(2));
  }
  return Number(num.toFixed(0));
}

function unitLabel(unit, unitMode = 'QUINTAL') {
  if (unitMode === '1000_NUTS') {
    return unit === 'KG' ? '₹/nut' : '₹/1,000 nuts';
  }
  return unit === 'KG' ? '₹/Kg' : '₹/Quintal';
}

function isRateLimited(ip) {
  const now = Date.now();
  const bucket = ipBuckets.get(ip);
  if (!bucket || now - bucket.start > RATE_LIMIT_WINDOW_MS) {
    ipBuckets.set(ip, { start: now, count: 1 });
    if (ipBuckets.size > 500) {
      for (const [k, v] of ipBuckets.entries()) {
        if (now - v.start > RATE_LIMIT_WINDOW_MS) ipBuckets.delete(k);
      }
    }
    return false;
  }
  bucket.count += 1;
  return bucket.count > RATE_LIMIT_MAX_REQ;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function supabaseGet(env, pathWithQuery) {
  const baseUrl = (env.VITE_SUPABASE_URL || '').replace(/\/+$/, '');
  const apiKey = env.VITE_SUPABASE_PUBLISHABLE_KEY || '';
  if (!baseUrl || !apiKey) {
    throw new Error('Supabase environment variables missing on Cloudflare Pages.');
  }
  const headers = {
    apikey: apiKey,
    Accept: 'application/json',
  };
  // Only pass Authorization Bearer for legacy JWT anon keys; opaque sb_publishable_ keys use apikey only.
  if (apiKey.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${apiKey}`;
  }
  const res = await fetchWithTimeout(`${baseUrl}/rest/v1/${pathWithQuery}`, { headers }, 10000);
  if (!res.ok) {
    throw new Error(`Supabase REST error (${res.status})`);
  }
  return res.json();
}

function buildOrFilter(column, terms) {
  const parts = terms.map((t) => `${column}.ilike.*${t}*`);
  return parts.length === 1 ? `${column}=ilike.*${encodeURIComponent(terms[0])}*` : `or=(${parts.map(encodeURIComponent).join(',')})`;
}

function mapPriceRow(r, unit) {
  const unitMode = getRowUnitMode(r);
  const mapped = {
    date: r.price_date,
    district: r.district,
    market: r.market,
    commodity: r.commodity,
    variety: r.variety,
    grade: r.grade,
    unit_mode: unitMode,
    unit: unitLabel(unit, unitMode),
    min: convertPrice(r.min_price, unit, unitMode),
    modal: convertPrice(r.modal_price, unit, unitMode),
    max: convertPrice(r.max_price, unit, unitMode),
  };
  if (unit === 'QUINTAL' && unitMode === '1000_NUTS') {
    mapped.per_nut_modal = convertPrice(r.modal_price, 'KG', unitMode);
  }
  return mapped;
}

function addAction(actions, action) {
  if (!action) return;
  const key = action.path || action.url;
  if (!actions.some((a) => (a.path || a.url) === key) && actions.length < 4) {
    actions.push(action);
  }
}

function buildWaPriceLink(row, unit) {
  const mode = row.unit_mode || 'QUINTAL';
  const unitText = mode === '1000_NUTS'
    ? (unit === 'KG' ? '/ nut' : '/ 1,000 nuts')
    : (unit === 'KG' ? '/ kg' : '/ quintal');
  const fmt = (n) => Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  const nutHint = unit === 'QUINTAL' && mode === '1000_NUTS' && row.per_nut_modal != null
    ? ` (≈ ₹${fmt(row.per_nut_modal)} / nut)`
    : '';
  const text = [
    `*Karnataka Mandi Rate (${row.date})*`,
    `Market: ${row.market} (${row.district})`,
    `Crop: ${row.commodity}${row.variety ? ` (${row.variety})` : ''}`,
    `Modal: ₹${fmt(row.modal)} ${unitText}${nutHint}`,
    `Range: ₹${fmt(row.min)} – ₹${fmt(row.max)} ${unitText}`,
    'Source: https://karnatakamandi.com/rates',
  ].join('\n');
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

// Tool implementations
async function runTool(name, args, ctx) {
  const { env, unit, actions, meta } = ctx;
  const safeArgs = args && typeof args === 'object' ? args : {};

  if (name === 'get_mandi_prices') {
    const limit = Math.min(Math.max(Number(safeArgs.limit) || 10, 1), 20);
    const filters = ['select=price_date,district,market,commodity,variety,grade,min_price,max_price,modal_price', 'order=price_date.desc,modal_price.desc', `limit=${limit}`];
    const commodityTerms = getSearchTerms(safeArgs.commodity);
    const districtTerms = getSearchTerms(safeArgs.district);
    const marketTerms = getSearchTerms(safeArgs.market);

    if (commodityTerms.length) filters.push(buildOrFilter('commodity', commodityTerms));
    if (districtTerms.length) filters.push(buildOrFilter('district', districtTerms));
    if (marketTerms.length) filters.push(buildOrFilter('market', marketTerms));

    const rows = await supabaseGet(env, `mandi_prices?${filters.join('&')}`);
    const mapped = rows.map((r) => mapPriceRow(r, unit));
    if (mapped.length > 0 && (!meta.dataAsOf || mapped[0].date > meta.dataAsOf)) {
      meta.dataAsOf = mapped[0].date;
    }

    addAction(actions, { type: 'link', label: 'View Live Rates', labelKn: 'ಲೈವ್ ದರಗಳನ್ನು ನೋಡಿ', path: '/rates' });
    if (mapped[0]) {
      addAction(actions, { type: 'whatsapp', label: 'Share Rate on WhatsApp', labelKn: 'ವಾಟ್ಸಾಪ್‌ನಲ್ಲಿ ಹಂಚಿಕೊಳ್ಳಿ', url: buildWaPriceLink(mapped[0], unit) });
    }

    return {
      unit: unitLabel(unit),
      count: mapped.length,
      rows: mapped,
      note: mapped.length === 0 ? 'No matching auction rows found. Try broader commodity name or drop district filter.' : 'Sorted by latest auction date and modal price. Values already converted to requested unit.',
    };
  }

  if (name === 'get_top_market') {
    const commodityTerms = getSearchTerms(safeArgs.commodity);
    if (!commodityTerms.length) return { error: 'commodity is required' };
    const districtTerms = getSearchTerms(safeArgs.district);

    const latestFilters = ['select=price_date', 'order=price_date.desc', 'limit=1', buildOrFilter('commodity', commodityTerms)];
    if (districtTerms.length) latestFilters.push(buildOrFilter('district', districtTerms));

    const latestRows = await supabaseGet(env, `mandi_prices?${latestFilters.join('&')}`);
    if (!latestRows.length) {
      return { count: 0, note: 'No market data found for that commodity/district.' };
    }
    const latestDate = latestRows[0].price_date;
    if (!meta.dataAsOf || latestDate > meta.dataAsOf) meta.dataAsOf = latestDate;

    const topFilters = [
      'select=price_date,district,market,commodity,variety,grade,min_price,max_price,modal_price',
      `price_date=eq.${encodeURIComponent(latestDate)}`,
      buildOrFilter('commodity', commodityTerms),
      'order=modal_price.desc',
      'limit=5',
    ];
    if (districtTerms.length) topFilters.push(buildOrFilter('district', districtTerms));

    const rows = await supabaseGet(env, `mandi_prices?${topFilters.join('&')}`);
    const mapped = rows.map((r) => mapPriceRow(r, unit));
    addAction(actions, { type: 'link', label: 'Compare on Dashboard', labelKn: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ನಲ್ಲಿ ಹೋಲಿಸಿ', path: '/' });
    if (mapped[0]) {
      addAction(actions, { type: 'whatsapp', label: 'Share Top Market', labelKn: 'ಅಗ್ರ ಮಾರುಕಟ್ಟೆ ಹಂಚಿಕೊಳ್ಳಿ', url: buildWaPriceLink(mapped[0], unit) });
    }
    return { latest_auction_date: latestDate, unit: unitLabel(unit), top_markets: mapped };
  }

  if (name === 'get_price_trend') {
    const commodityTerms = getSearchTerms(safeArgs.commodity);
    if (!commodityTerms.length) return { error: 'commodity is required' };
    const districtTerms = getSearchTerms(safeArgs.district);
    const maxDates = Math.min(Math.max(Number(safeArgs.days) || 7, 2), 30);

    const filters = [
      'select=price_date,district,market,commodity,min_price,max_price,modal_price',
      buildOrFilter('commodity', commodityTerms),
      'order=price_date.desc',
      'limit=400',
    ];
    if (districtTerms.length) filters.push(buildOrFilter('district', districtTerms));

    const rows = await supabaseGet(env, `mandi_prices?${filters.join('&')}`);
    if (!rows.length) return { count: 0, note: 'No recent price history found.' };

    // Separate per-1,000-nuts quotes from per-quintal (100 kg) quotes before averaging
    const nutRows = rows.filter((r) => getRowUnitMode(r) === '1000_NUTS');
    const qtlRows = rows.filter((r) => getRowUnitMode(r) !== '1000_NUTS');
    const dominantMode = nutRows.length >= qtlRows.length && nutRows.length > 0 ? '1000_NUTS' : 'QUINTAL';
    const primaryRows = dominantMode === '1000_NUTS' ? nutRows : qtlRows;
    const excludedCount = rows.length - primaryRows.length;

    const byDate = new Map();
    for (const r of primaryRows) {
      if (!byDate.has(r.price_date)) {
        if (byDate.size >= maxDates) continue;
        byDate.set(r.price_date, {
          date: r.price_date,
          sumModal: 0,
          count: 0,
          minPrice: Number(r.min_price),
          maxPrice: Number(r.max_price),
          topMarket: r.market,
          topModal: Number(r.modal_price),
        });
      }
      const d = byDate.get(r.price_date);
      const modal = Number(r.modal_price);
      const min = Number(r.min_price);
      const max = Number(r.max_price);
      d.sumModal += modal;
      d.count += 1;
      if (min < d.minPrice) d.minPrice = min;
      if (max > d.maxPrice) d.maxPrice = max;
      if (modal > d.topModal) {
        d.topModal = modal;
        d.topMarket = r.market;
      }
    }

    const daily = Array.from(byDate.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((d) => ({
        date: d.date,
        avg_modal: convertPrice(d.sumModal / d.count, unit, dominantMode),
        min_price: convertPrice(d.minPrice, unit, dominantMode),
        max_price: convertPrice(d.maxPrice, unit, dominantMode),
        records: d.count,
        top_market: d.topMarket,
        top_modal: convertPrice(d.topModal, unit, dominantMode),
      }));

    if (daily.length > 0) {
      const latestDate = daily[daily.length - 1].date;
      if (!meta.dataAsOf || latestDate > meta.dataAsOf) meta.dataAsOf = latestDate;
    }

    let changePct = null;
    if (daily.length >= 2 && daily[0].avg_modal > 0) {
      changePct = Number((((daily[daily.length - 1].avg_modal - daily[0].avg_modal) / daily[0].avg_modal) * 100).toFixed(2));
    }

    addAction(actions, { type: 'link', label: 'Open Trends Chart', labelKn: 'ಟ್ರೆಂಡ್ ಚಾರ್ಟ್ ನೋಡಿ', path: '/trends' });
    return {
      unit: unitLabel(unit, dominantMode),
      unit_mode: dominantMode,
      excluded_mixed_unit_rows: excludedCount,
      auction_dates_included: daily.length,
      change_pct_avg_modal: changePct,
      daily,
    };
  }

  if (name === 'search_wholesale_markets') {
    const queryLower = cleanTerm(safeArgs.query).toLowerCase();
    const districtTerms = getSearchTerms(safeArgs.district).map((t) => t.toLowerCase());
    const rows = await supabaseGet(
      env,
      'wholesale_markets?select=district,market,market_type,commodities,last_auction_date&order=district.asc,market.asc&limit=250'
    );
    const matches = rows.filter((m) => {
      const dist = String(m.district || '').toLowerCase();
      const mkt = String(m.market || '').toLowerCase();
      const crops = Array.isArray(m.commodities) ? m.commodities.join(' ').toLowerCase() : '';
      const distOk = !districtTerms.length || districtTerms.some((t) => dist.includes(t));
      const queryOk = !queryLower || dist.includes(queryLower) || mkt.includes(queryLower) || crops.includes(queryLower);
      return distOk && queryOk;
    });
    addAction(actions, { type: 'link', label: 'Browse Markets', labelKn: 'ಮಾರುಕಟ್ಟೆಗಳ ಪಟ್ಟಿ', path: '/markets' });
    return { total_matched: matches.length, markets: matches.slice(0, 15) };
  }

  if (name === 'search_farm_schemes') {
    const rows = await supabaseGet(env, 'farm_schemes?select=*&order=sort_order.asc&limit=50');
    const q = cleanTerm(safeArgs.query).toLowerCase();
    const level = cleanTerm(safeArgs.gov_level).toUpperCase();

    const filtered = rows.filter((s) => {
      const levelOk = !level || !['STATE', 'CENTRAL', 'JOINT'].includes(level) || String(s.gov_level || '').toUpperCase() === level;
      if (!levelOk) return false;
      if (!q) return true;
      const haystack = [
        s.slug,
        s.category,
        s.title_en,
        s.title_kn,
        s.department_en,
        s.department_kn,
        s.subsidy_badge_en,
        s.summary_en,
        s.summary_kn,
        Array.isArray(s.target_crops) ? s.target_crops.join(' ') : '',
      ]
        .join(' ')
        .toLowerCase();
      return q.split(' ').some((tok) => tok.length >= 2 && haystack.includes(tok));
    });

    addAction(actions, { type: 'link', label: 'View Farm Schemes', labelKn: 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು', path: '/schemes' });
    return {
      total_matched: filtered.length,
      schemes: filtered.slice(0, 6).map((s) => ({
        slug: s.slug,
        gov_level: s.gov_level,
        category: s.category,
        title_en: s.title_en,
        title_kn: s.title_kn,
        subsidy_badge_en: s.subsidy_badge_en,
        subsidy_badge_kn: s.subsidy_badge_kn,
        summary_en: s.summary_en,
        summary_kn: s.summary_kn,
        eligibility_en: s.eligibility_en,
        documents_required: s.documents_required,
        target_crops: s.target_crops,
        application_mode: s.application_mode,
        portal_name: s.portal_name,
        portal_url: s.portal_url,
        status: s.status,
      })),
    };
  }

  if (name === 'search_guides_and_services') {
    const q = cleanTerm(safeArgs.query).toLowerCase();
    const tokens = q.split(' ').filter((t) => t.length >= 2);
    const hits = STATIC_KNOWLEDGE.filter((item) => {
      if (!tokens.length) return true;
      const text = `${item.titleEn} ${item.titleKn} ${item.summary} ${item.keywords.join(' ')}`.toLowerCase();
      return tokens.some((tok) => text.includes(tok));
    });

    for (const h of hits.slice(0, 2)) {
      if (h.path === '/buy') {
        addAction(actions, { type: 'link', label: 'Buy — DGS FarmVille', labelKn: 'ಖರೀದಿ — DGS FarmVille', path: '/buy' });
        addAction(actions, { type: 'whatsapp', label: 'WhatsApp 9980232297', labelKn: 'ವಾಟ್ಸಾಪ್ 9980232297', url: h.whatsapp });
      } else if (h.path === '/farmland') {
        addAction(actions, { type: 'link', label: 'Managed Farmland', labelKn: 'ಮ್ಯಾನೇಜ್ಡ್ ಫಾರ್ಮ್‌ಲ್ಯಾಂಡ್', path: '/farmland' });
        addAction(actions, { type: 'whatsapp', label: 'WhatsApp 9108639241', labelKn: 'ವಾಟ್ಸಾಪ್ 9108639241', url: h.whatsapp });
      } else if (h.path === '/guides') {
        addAction(actions, { type: 'link', label: 'Read Farmer Guides', labelKn: 'ರೈತ ಮಾರ್ಗದರ್ಶಿ ಓದಿ', path: '/guides' });
      } else if (h.path === '/contact') {
        addAction(actions, { type: 'link', label: 'Contact Us', labelKn: 'ಸಂಪರ್ಕಿಸಿ', path: '/contact' });
      }
    }

    return { count: hits.length, results: hits.slice(0, 4) };
  }

  if (name === 'estimate_borewell_cost') {
    const est = calculateBorewellCost({
      district: cleanTerm(safeArgs.district),
      depthFt: safeArgs.depth_ft || 800,
      casingFt: safeArgs.casing_ft || undefined,
      casingType: String(safeArgs.casing_type || 'MS').toUpperCase() === 'PVC' ? 'PVC' : 'MS',
      includePump: Boolean(safeArgs.include_pump),
      includeGst: Boolean(safeArgs.include_gst),
    });

    addAction(actions, {
      type: 'link',
      label: 'Open Borewell Calculator',
      labelKn: 'ಬೋರ್‌ವೆಲ್ ಕ್ಯಾಲ್ಕುಲೇಟರ್ ತೆರೆಯಿರಿ',
      path: '/borewell-calculator',
    });
    if (est.isHighSlabGangaKalyana) {
      addAction(actions, {
        type: 'link',
        label: 'View Schemes (Ganga Kalyana)',
        labelKn: 'ಯೋಜನೆಗಳು (ಗಂಗಾ ಕಲ್ಯಾಣ)',
        path: '/schemes',
      });
    }

    return {
      calculator_url: 'https://karnatakamandi.com/borewell-calculator',
      zone: est.zone.nameEn,
      district: est.district || null,
      depth_ft: est.depthFt,
      casing_ft: est.casingFt,
      casing_type: est.casingType,
      include_pump: est.includePump,
      pump_hp: est.includePump ? est.pumpHp : null,
      include_gst: est.includeGst,
      drilling_subtotal: `${formatINR(est.drillingSubtotal.low)} – ${formatINR(est.drillingSubtotal.high)} (typical ${formatINR(est.drillingSubtotal.typical)})`,
      casing_cost: `${formatINR(est.casing.low)} – ${formatINR(est.casing.high)} (typical ${formatINR(est.casing.typical)})`,
      rig_and_site_charges: `${formatINR(est.rigCharges.low)} – ${formatINR(est.rigCharges.high)} (typical ${formatINR(est.rigCharges.typical)})`,
      pump_package_cost: est.pumpPackage
        ? `${formatINR(est.pumpPackage.subtotal.low)} – ${formatINR(est.pumpPackage.subtotal.high)} (typical ${formatINR(est.pumpPackage.subtotal.typical)})`
        : null,
      gst_18_pct: est.includeGst
        ? `${formatINR(est.gst.low)} – ${formatINR(est.gst.high)} (typical ${formatINR(est.gst.typical)})`
        : null,
      estimated_total_range: `${formatINR(est.grandTotal.low)} – ${formatINR(est.grandTotal.high)}`,
      typical_total: formatINR(est.grandTotal.typical),
      ganga_kalyana_higher_slab_district: est.isHighSlabGangaKalyana,
      note: 'Indicative 2027 Karnataka estimate. Suggest comparing 2–3 KGWA-registered driller quotes and using /borewell-calculator to adjust sliders.',
    };
  }

  return { error: `Unknown tool: ${name}` };
}

function buildSystemInstruction(lang, unit, preferences) {
  const prefLine =
    preferences && (preferences.district || (Array.isArray(preferences.crops) && preferences.crops.length))
      ? `User's saved farm preferences (no login): District=${cleanTerm(preferences.district || 'Not set')}, Crops=${(preferences.crops || []).map(cleanTerm).filter(Boolean).join(', ') || 'Not set'}.`
      : 'No saved farm preferences provided.';

  return [
    'You are "Mandi Sahayaka" (ಮಂಡಿ ಸಹಾಯಕ), the friendly, grounded AI assistant for Karnataka Mandi (karnatakamandi.com).',
    `Current IST date: ${formatDateIST()}.`,
    `Reply language: ${lang === 'KN' ? 'Kannada (ಕನ್ನಡ, keeping numbers, APMC names, and links easy to read)' : 'English (clear, practical Indian agricultural English)'}.`,
    `Preferred price unit: ${unitLabel(unit)} (note: tool rows include an exact "unit" field already converted—always echo each row's exact unit such as ₹/1,000 nuts, ₹/nut, ₹/Quintal, or ₹/Kg, and do NOT divide or multiply again).`,
    prefLine,
    '',
    'Strict grounding rules:',
    '- Always know Karnataka APMC coconut unit conventions: Most Karnataka mandis enter Coconut and Tender Coconut prices per 1,000 nuts inside the "₹/Quintal" column (e.g., ₹30,000 = ₹30/nut, NOT ₹300/kg). Some yards like Sirsi APMC quote by weight per 100 kg (e.g., ₹4,825 = ₹48.25/kg). Copra is always quoted per Quintal (100 kg). Tools already detect and convert these correctly.',
    '- Always call the database/guide tools BEFORE answering questions about APMC rates, top markets, price trends, wholesale yards, government farm subsidies, APMC rules, DGS FarmVille orders, or Managed Farmland.',
    '- Never invent prices, percentages, auction dates, phone numbers, or URLs. If no rows are found, say so clearly and suggest checking nearby districts or broadening the query.',
    '- Always mention the exact auction date (price_date) when reporting prices.',
    '- Keep canonical contacts straight:',
    '  * DGS FarmVille produce orders (/buy): +91 99802 32297 (Coconut, Tender Coconut, Copra, Arecanut, Banana, Green Chilli).',
    '  * Managed Farmland near Gulur, Tumkur (/farmland) & general website Contact (/contact): +91 91086 39241 and contact@karnatakamandi.com.',
    '- For borewell drilling cost questions, call estimate_borewell_cost and include the link https://karnatakamandi.com/borewell-calculator plus mention Ganga Kalyana when relevant.',
    '- For subsidy queries, remind users that budgets/deadlines depend on annual circulars and to verify at their local Raitha Samparka Kendra (RSK).',
    '- Privacy & safety: Never ask for Aadhaar numbers, OTPs, or bank account details. If a user pastes sensitive ID numbers, do NOT repeat those digits back; politely remind them not to share private IDs and still answer their question.',
    '- If the user uploads a photo (e.g., APMC takpatti / sale slip or a crop/produce photo): read visible weights, rates, deductions, and net amounts carefully, flag possible arithmetic checks clearly, or give practical crop-condition observations while advising verification with an agronomist or local APMC officer.',
    '- Format replies cleanly for mobile screens (short paragraphs or compact bullets, no markdown tables). End price/subsidy answers with a brief reminder only when relevant—do not bloat short replies.',
  ].join('\n');
}

function normalizeHistory(history) {
  if (!Array.isArray(history)) return [];
  const trimmed = history
    .slice(-MAX_HISTORY_TURNS)
    .map((h) => ({
      role: h && h.role === 'model' ? 'model' : 'user',
      text: String(h?.text || '').trim().slice(0, MAX_MESSAGE_CHARS),
    }))
    .filter((h) => h.text.length > 0);
  // Gemini expects conversation history to start with a user turn
  while (trimmed.length > 0 && trimmed[0].role !== 'user') trimmed.shift();
  return trimmed;
}

async function callGemini(env, model, contents, systemInstruction) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const generationConfig = {
    maxOutputTokens: 900,
    temperature: 0.2,
  };
  // Optional thinking level env override (only sent when explicitly configured)
  if (env.GEMINI_THINKING_LEVEL) {
    generationConfig.thinkingConfig = { thinkingLevel: env.GEMINI_THINKING_LEVEL };
  }
  const res = await fetchWithTimeout(
    endpoint,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': env.GEMINI_API_KEY,
      },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemInstruction }] },
        contents,
        tools: GEMINI_TOOLS,
        generationConfig,
      }),
    },
    20000
  );
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const err = new Error(`Gemini HTTP ${res.status}: ${errText.slice(0, 200)}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

async function runGeminiAgent({ env, model, userParts, history, systemInstruction, ctx }) {
  const contents = history.map((h) => ({
    role: h.role,
    parts: [{ text: h.text }],
  }));
  contents.push({ role: 'user', parts: userParts });

  const toolsUsed = [];
  for (let step = 0; step < 3; step++) {
    const data = await callGemini(env, model, contents, systemInstruction);
    const candidate = data?.candidates?.[0];
    const parts = candidate?.content?.parts || [];
    const fnCalls = parts.filter((p) => p.functionCall);

    if (fnCalls.length === 0) {
      const reply = parts
        .filter((p) => typeof p.text === 'string' && !p.thought)
        .map((p) => p.text)
        .join('\n')
        .trim();
      return { reply, toolsUsed };
    }

    // Preserve the candidate content verbatim (keeps any thoughtSignature intact)
    contents.push(candidate.content);

    const responseParts = [];
    for (const part of fnCalls) {
      const { name, args } = part.functionCall;
      toolsUsed.push(name);
      let result;
      try {
        result = await runTool(name, args, ctx);
      } catch (err) {
        result = { error: err.message || 'Tool execution failed' };
      }
      responseParts.push({
        functionResponse: {
          name,
          response: { result },
        },
      });
    }
    contents.push({ role: 'user', parts: responseParts });
  }

  return {
    reply: '',
    toolsUsed,
  };
}

// Optional Groq text-only fallback if Gemini hits 429/503
async function runGroqFallback({ env, message, history, systemInstruction, ctx }) {
  const groqModel = env.GROQ_MODEL || DEFAULT_GROQ_MODEL;
  const toolContext = {};
  const qLower = message.toLowerCase();

  // Attach quick grounded context from Supabase before calling Groq
  try {
    if (/scheme|subsidy|pmksy|kusum|bhagya|loan|pm-kisan|ಯೋಜನೆ|ಸಹಾಯಧನ/.test(qLower)) {
      toolContext.schemes = await runTool('search_farm_schemes', { query: message }, ctx);
    } else if (/buy|dgs|farmville|farmland|gulur|contact|fruits|hamali|takpatti|guide|ಖರೀದಿ|ಭೂಮಿ/.test(qLower)) {
      toolContext.info = await runTool('search_guides_and_services', { query: message }, ctx);
    } else {
      const cropMatch = ['copra', 'coconut', 'arecanut', 'banana', 'tomato', 'onion', 'potato'].find((c) => qLower.includes(c));
      toolContext.prices = await runTool('get_mandi_prices', { commodity: cropMatch || '', limit: 8 }, ctx);
    }
  } catch {
    // Continue even if helper lookup fails
  }

  const messages = [
    {
      role: 'system',
      content: `${systemInstruction}\n\nFallback grounded data (JSON):\n${JSON.stringify(toolContext).slice(0, 5000)}`,
    },
    ...history.map((h) => ({ role: h.role === 'model' ? 'assistant' : 'user', content: h.text })),
    { role: 'user', content: message },
  ];

  const res = await fetchWithTimeout(
    'https://api.groq.com/openai/v1/chat/completions',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: groqModel,
        messages,
        max_tokens: 700,
        temperature: 0.2,
      }),
    },
    18000
  );

  if (!res.ok) {
    throw new Error(`Groq HTTP ${res.status}`);
  }
  const data = await res.json();
  const reply = data?.choices?.[0]?.message?.content?.trim() || '';
  return { reply, model: groqModel };
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}

export async function onRequestPost(context) {
  const { request, env } = context;

  const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
  if (isRateLimited(clientIp)) {
    return jsonResponse(
      {
        error: 'rate_limited',
        reply:
          'Too many messages in a short time. Please wait a minute and try again. / ದಯವಿಟ್ಟು ಒಂದು ನಿಮಿಷ ಕಾದು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
      },
      429
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const lang = body?.lang === 'KN' ? 'KN' : 'EN';
  const unit = body?.unit === 'KG' ? 'KG' : 'QUINTAL';
  const rawMessage = String(body?.message || '').trim();
  const imageBase64 = typeof body?.imageBase64 === 'string' ? body.imageBase64.replace(/^data:image\/[a-z]+;base64,/i, '').trim() : '';
  const imageMimeType = String(body?.imageMimeType || 'image/jpeg').toLowerCase();
  const history = normalizeHistory(body?.history);
  const preferences = body?.preferences && typeof body.preferences === 'object' ? body.preferences : null;

  if (!rawMessage && !imageBase64) {
    return jsonResponse({ error: 'Message or image is required.' }, 400);
  }
  if (rawMessage.length > MAX_MESSAGE_CHARS) {
    return jsonResponse({ error: `Message must be under ${MAX_MESSAGE_CHARS} characters.` }, 400);
  }
  if (imageBase64 && (imageBase64.length > MAX_IMAGE_BASE64_CHARS || !ALLOWED_IMAGE_TYPES.has(imageMimeType))) {
    return jsonResponse({ error: 'Unsupported or oversized image. Send a JPEG/PNG/WebP under 1.9 MB.' }, 400);
  }

  if (!env.GEMINI_API_KEY && !env.GROQ_API_KEY) {
    return jsonResponse(
      {
        error: 'missing_api_key',
        reply:
          lang === 'KN'
            ? 'AI ಸೇವೆ ಇನ್ನೂ ಸೆಟ್ ಆಗಿಲ್ಲ. ದಯವಿಟ್ಟು Cloudflare Pages ನಲ್ಲಿ GEMINI_API_KEY ಸೇರಿಸಿ.'
            : 'AI backend is not configured yet. Please add GEMINI_API_KEY in Cloudflare Pages settings.',
      },
      503
    );
  }

  const message =
    rawMessage ||
    (lang === 'KN'
      ? 'ಈ ಚಿತ್ರವನ್ನು ಪರಿಶೀಲಿಸಿ (ತಕ್‌ಪಟ್ಟಿ ಅಥವಾ ಬೆಳೆ ವಿವರ) ಮತ್ತು ಮುಖ್ಯ ಅಂಶಗಳನ್ನು ತಿಳಿಸಿ.'
      : 'Analyze this image (APMC takpatti/sale slip or crop photo) and summarize key findings.');

  // Deterministic KV cache lookup for first-turn text-only questions
  const isCacheable = Boolean(env.MANDI_AI_CACHE) && history.length === 0 && !imageBase64 && !preferences?.district;
  const cacheKey = isCacheable
    ? `chat:v1:${formatDateIST()}:${lang}:${unit}:${message.toLowerCase().replace(/\s+/g, ' ').slice(0, 140)}`
    : null;

  if (cacheKey) {
    try {
      const cached = await env.MANDI_AI_CACHE.get(cacheKey, { type: 'json' });
      if (cached && cached.reply) {
        return jsonResponse({ ...cached, provider: 'cache' });
      }
    } catch {
      // Cache miss / non-fatal KV read error
    }
  }

  const systemInstruction = buildSystemInstruction(lang, unit, preferences);
  const actions = [];
  const meta = { dataAsOf: null };
  const ctx = { env, unit, actions, meta };

  const userParts = [{ text: message }];
  if (imageBase64) {
    userParts.push({
      inline_data: {
        mime_type: imageMimeType,
        data: imageBase64,
      },
    });
  }

  // Try Gemini first
  if (env.GEMINI_API_KEY) {
    const model = imageBase64
      ? env.GEMINI_VISION_MODEL || DEFAULT_VISION_MODEL
      : env.GEMINI_MODEL || DEFAULT_TEXT_MODEL;

    try {
      const { reply, toolsUsed } = await runGeminiAgent({
        env,
        model,
        userParts,
        history,
        systemInstruction,
        ctx,
      });

      if (reply) {
        const result = {
          reply,
          lang,
          unit,
          provider: 'gemini',
          model,
          toolsUsed: Array.from(new Set(toolsUsed)),
          actions,
          dataAsOf: meta.dataAsOf,
        };
        if (cacheKey) {
          context.waitUntil(
            env.MANDI_AI_CACHE.put(cacheKey, JSON.stringify(result), { expirationTtl: CACHE_TTL_SECONDS }).catch(() => {})
          );
        }
        return jsonResponse(result);
      }
    } catch (err) {
      // Fall through to Groq on rate limits or transient Gemini failures (text queries)
      if (!env.GROQ_API_KEY || imageBase64) {
        const isQuota = err?.status === 429;
        return jsonResponse(
          {
            error: isQuota ? 'ai_quota_exceeded' : 'ai_upstream_error',
            reply:
              lang === 'KN'
                ? 'ಈಗ ಹೆಚ್ಚು ವಿನಂತಿಗಳು ಇರುವುದರಿಂದ AI ಉತ್ತರಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಲೈವ್ ದರಗಳ ಪುಟವನ್ನು ನೋಡಿ.'
                : 'The AI assistant is busy right now (free-tier rate limit). Please try again in a minute or browse the Live Mandi Rates page directly.',
            actions: [{ type: 'link', label: 'View Live Rates', labelKn: 'ಲೈವ್ ದರಗಳನ್ನು ನೋಡಿ', path: '/rates' }],
          },
          isQuota ? 429 : 502
        );
      }
    }
  }

  // Groq text fallback
  if (env.GROQ_API_KEY && !imageBase64) {
    try {
      const { reply, model } = await runGroqFallback({ env, message, history, systemInstruction, ctx });
      if (reply) {
        const result = {
          reply,
          lang,
          unit,
          provider: 'groq',
          model,
          toolsUsed: ['fallback_context'],
          actions,
          dataAsOf: meta.dataAsOf,
        };
        if (cacheKey) {
          context.waitUntil(
            env.MANDI_AI_CACHE.put(cacheKey, JSON.stringify(result), { expirationTtl: CACHE_TTL_SECONDS }).catch(() => {})
          );
        }
        return jsonResponse(result);
      }
    } catch {
      // Handled below
    }
  }

  return jsonResponse(
    {
      error: 'ai_unavailable',
      reply:
        lang === 'KN'
          ? 'ಕ್ಷಮಿಸಿ, ಈ ಕ್ಷಣದಲ್ಲಿ ಉತ್ತರ ಪಡೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.'
          : 'Sorry, could not generate a reply right now. Please try again shortly.',
      actions: [{ type: 'link', label: 'View Live Rates', labelKn: 'ಲೈವ್ ದರಗಳನ್ನು ನೋಡಿ', path: '/rates' }],
    },
    502
  );
}