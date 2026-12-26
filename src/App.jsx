import { useEffect, useMemo, useState } from 'react';
import { supabase } from './supabaseClient';
import PriceTrendChart from './PriceTrendChart';
import BuyFarmProduce from './BuyFarmProduce';
import BuyFarmland from './BuyFarmland';
import SubsidiesHub from './SubsidiesHub';
import FarmerGuides from './FarmerGuides';
import LegalPages from './LegalPages';
import MandiAssistant from './MandiAssistant';
import BorewellCalculator from './BorewellCalculator';
import {
  UNIT_1000_NUTS,
  UNIT_QUINTAL,
  formatPriceValue,
  getFullUnitLabel,
  getRowUnitMode,
  getShortUnitLabel,
  isCoconutCommodity,
  pickDominantUnitRows,
} from './utils/priceUnits';

const KANNADA_CROPS = {
  coconut: 'ತೆಂಗಿನಕಾಯಿ (Coconut)',
  'tender coconut': 'ಎಳನೀರು (Tender Coconut)',
  copra: 'ಕೊಬ್ಬರಿ (Copra)',
  arecanut: 'ಅಡಿಕೆ (Arecanut)',
  'areca nut': 'ಅಡಿಕೆ (Areca Nut)',
  banana: 'ಬಾಳೆಹಣ್ಣು (Banana)',
  'banana - green': 'ಹಸಿ ಬಾಳೆಕಾಯಿ (Banana - Green)',
  tomato: 'ಟೊಮೆಟೊ (Tomato)',
  onion: 'ಈರುಳ್ಳಿ (Onion)',
  potato: 'ಆಲೂಗಡ್ಡೆ (Potato)',
  beans: 'ಹುರುಳಿಕಾಯಿ (Beans)',
  'french beans': 'ಫ್ರೆಂಚ್ ಬೀನ್ಸ್ (French Beans)',
  cabbage: 'ಎಲೆಕೋಸು (Cabbage)',
  carrot: 'ಕ್ಯಾರೆಟ್ (Carrot)',
  brinjal: 'ಬದನೆಕಾಯಿ (Brinjal)',
  'green chilli': 'ಹಸಿರು ಮೆಣಸಿನಕಾಯಿ (Green Chilli)',
  capsicum: 'ದೊಡ್ಡ ಮೆಣಸಿನಕಾಯಿ (Capsicum)',
  'ladies finger': 'ಬೆಂಡೆಕಾಯಿ (Ladies Finger)',
};

const VEGETABLE_KEYWORDS = [
  'tomato', 'onion', 'potato', 'beans', 'cabbage', 'carrot', 'brinjal',
  'chilli', 'capsicum', 'ladies finger', 'cucumber', 'gourd', 'radish',
  'beetroot', 'cauliflower', 'drumstick', 'garlic', 'ginger', 'coriander',
];

const KEY_CROPS = [
  {
    id: 'COCONUT',
    titleEn: 'Coconut',
    titleKn: 'ತೆಂಗಿನಕಾಯಿ',
    searchQuery: 'Coconut',
    gradient: 'linear-gradient(135deg, #1d4ed8 0%, #1e3a8a 100%)',
    badgeBg: 'rgba(255, 255, 255, 0.2)',
    match: (crop) => crop.includes('coconut') && !crop.includes('copra'),
  },
  {
    id: 'COPRA',
    titleEn: 'Copra',
    titleKn: 'ಕೊಬ್ಬರಿ',
    searchQuery: 'Copra',
    gradient: 'linear-gradient(135deg, #6b21a8 0%, #3c1053 100%)',
    badgeBg: 'rgba(255, 255, 255, 0.2)',
    match: (crop) => crop.includes('copra'),
  },
  {
    id: 'ARECANUT',
    titleEn: 'Arecanut',
    titleKn: 'ಅಡಿಕೆ',
    searchQuery: 'Areca',
    gradient: 'linear-gradient(135deg, #047857 0%, #064e3b 100%)',
    badgeBg: 'rgba(255, 255, 255, 0.2)',
    match: (crop) => crop.includes('areca') || crop.includes('betel'),
  },
  {
    id: 'BANANA',
    titleEn: 'Banana',
    titleKn: 'ಬಾಳೆಹಣ್ಣು',
    searchQuery: 'Banana',
    gradient: 'linear-gradient(135deg, #b45309 0%, #78350f 100%)',
    badgeBg: 'rgba(255, 255, 255, 0.2)',
    match: (crop) => crop.includes('banana'),
  },
];

// Clean path routing map for SEO & AdSense crawlability
const PAGE_PATH = {
  DASHBOARD:  '/',
  RATES:      '/rates',
  MARKETS:    '/markets',
  TRENDS:     '/trends',
  SCHEMES:    '/schemes',
  GUIDES:     '/guides',
  BOREWELL:   '/borewell-calculator',
  ASSISTANT:  '/assistant',
  BUY:        '/buy',
  FARMLAND:   '/farmland',
  ABOUT:      '/about',
  CONTACT:    '/contact',
  PRIVACY:    '/privacy',
  DISCLAIMER: '/disclaimer',
};

const PATH_PAGE = Object.fromEntries(
  Object.entries(PAGE_PATH).map(([k, v]) => [v, k])
);

const LEGACY_HASH_PAGE = {
  rates:      'RATES',
  markets:    'MARKETS',
  trends:     'TRENDS',
  schemes:    'SCHEMES',
  guides:     'GUIDES',
  'borewell-calculator': 'BOREWELL',
  assistant:  'ASSISTANT',
  buy:        'BUY',
  farmland:   'FARMLAND',
  about:      'ABOUT',
  contact:    'CONTACT',
  privacy:    'PRIVACY',
  disclaimer: 'DISCLAIMER',
};

const SEO_META = {
  DASHBOARD: {
    title: 'Karnataka Mandi — Live APMC Wholesale Market Prices (Coconut, Copra, Arecanut, Banana)',
    description:
      'Daily live APMC wholesale market rates across Karnataka for Coconut, Copra, Arecanut, Banana, and vegetables in English and Kannada.',
  },
  RATES: {
    title: 'Live APMC Mandi Rates in Karnataka Today | Karnataka Mandi',
    description:
      'Filter today’s Karnataka APMC auction rates by district, market, and crop with instant ₹/Quintal and ₹/Kg conversion.',
  },
  MARKETS: {
    title: 'Karnataka Wholesale Markets (APMC) Directory | Karnataka Mandi',
    description:
      'Complete directory of active APMC wholesale markets across Karnataka districts with traded commodities and auction dates.',
  },
  TRENDS: {
    title: '7-Day APMC Commodity Price Trends in Karnataka | Karnataka Mandi',
    description:
      'Track 7-day average modal rates, daily price ranges, and top-performing APMC yards for Coconut, Copra, Arecanut, and Banana.',
  },
  SCHEMES: {
    title: 'Karnataka & Central Govt Farm Subsidies & Schemes | Karnataka Mandi',
    description:
      'Eligibility, required FRUITS ID documents, and official portals for Krishi Bhagya, PMKSY drip irrigation, PM-KUSUM solar pumps, and 0% crop loans.',
  },
  GUIDES: {
    title: 'Karnataka Farmer Guides: APMC E-Tender, Copra Grading & FRUITS ID | Karnataka Mandi',
    description:
      'Educational guides in English and Kannada on APMC modal pricing, Tiptur copra grading, arecanut varieties, mandi deductions, and FRUITS ID.',
  },
  BOREWELL: {
    title: 'Borewell Drilling Cost Calculator Karnataka (2027) | Karnataka Mandi',
    description:
      'Estimate 2027 agricultural borewell drilling costs across all 31 Karnataka districts with progressive depth slabs, MS vs. PVC casing, pump/GST options, and Ganga Kalyana subsidy info.',
  },
  ASSISTANT: {
    title: 'Mandi Sahayaka AI Assistant — Karnataka Mandi',
    description:
      'Ask live Karnataka APMC mandi prices, trends, government farm subsidies, and takpatti checks in English and Kannada.',
  },
  BUY: {
    title: 'Buy Fresh Farm Produce Direct from DGS FarmVille | Karnataka Mandi',
    description:
      'Direct farm-to-buyer wholesale and retail orders for Coconut, Copra, Arecanut, and Banana from DGS FarmVille in Karnataka.',
  },
  FARMLAND: {
    title: 'Managed Farmland Near Gulur, Tumkur District | Karnataka Mandi',
    description:
      'Own natural, chemical-free managed farmland near Gulur, Tumkur District with complete cultivation and zero maintenance charges.',
  },
  ABOUT: {
    title: 'About Us | Karnataka Mandi (karnatakamandi.com)',
    description:
      'Learn about Karnataka Mandi’s mission to bring transparent APMC auction prices, scheme guides, and rural market intelligence to Karnataka farmers.',
  },
  CONTACT: {
    title: 'Contact Us | Karnataka Mandi',
    description:
      'Contact Karnataka Mandi for APMC rate corrections, scheme updates, DGS FarmVille orders, or Gulur Managed Farmland site visits.',
  },
  PRIVACY: {
    title: 'Privacy Policy | Karnataka Mandi',
    description:
      'Privacy Policy explaining data handling, Cloudflare security, Supabase infrastructure, and Google AdSense cookie disclosures on karnatakamandi.com.',
  },
  DISCLAIMER: {
    title: 'APMC Data & Government Schemes Disclaimer | Karnataka Mandi',
    description:
      'Official disclaimer regarding indicative data.gov.in / Agmarknet APMC auction prices and Karnataka government scheme summaries.',
  },
};

function resolvePageFromLocation() {
  if (typeof window === 'undefined') return 'DASHBOARD';
  const rawPath = window.location.pathname.replace(/\/+$/, '').toLowerCase() || '/';
  if (PATH_PAGE[rawPath]) return PATH_PAGE[rawPath];
  const rawHash = window.location.hash.replace('#', '').replace(/^\/+/, '').toLowerCase();
  if (LEGACY_HASH_PAGE[rawHash]) return LEGACY_HASH_PAGE[rawHash];
  return 'DASHBOARD';
}

export default function App() {
  const [activePage, setActivePage] = useState(resolvePageFromLocation);
  const [navOpen, setNavOpen] = useState(false);
  const [selectedChartCrop, setSelectedChartCrop] = useState('COCONUT');
  const [prices, setPrices] = useState([]);
  const [markets, setMarkets] = useState([]);
  const [marketsSearch, setMarketsSearch] = useState('');
  // Default: CARD on mobile (<=768px), LIST on desktop
  const [marketsView, setMarketsView] = useState(
    () => (typeof window !== 'undefined' && window.innerWidth <= 768) ? 'CARD' : 'LIST'
  );

  // Keep in sync when the window is resized across the mobile breakpoint
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)');
    const handler = (e) => setMarketsView(e.matches ? 'CARD' : 'LIST');
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const [loading, setLoading] = useState(true);
  const [unit, setUnit] = useState('QUINTAL'); // 'QUINTAL' | 'KG'
  const [lang, setLang] = useState('EN'); // 'EN' | 'KN'
  const [category, setCategory] = useState('ALL');
  const [district, setDistrict] = useState('ALL');
  const [search, setSearch] = useState('');

  // Trends page state
  const [trendCrop, setTrendCrop] = useState('Coconut');
  const [trendDistrict, setTrendDistrict] = useState('ALL');
  const [trendRows, setTrendRows] = useState([]);
  const [trendLoading, setTrendLoading] = useState(false);
  const [showCoconutGuide, setShowCoconutGuide] = useState(false);

  // Sync browser back/forward buttons and upgrade legacy #hash URLs to clean paths
  useEffect(() => {
    const initialPage = resolvePageFromLocation();
    const cleanPath = PAGE_PATH[initialPage] || '/';
    if (window.location.hash && LEGACY_HASH_PAGE[window.location.hash.replace('#', '').replace(/^\/+/, '').toLowerCase()]) {
      window.history.replaceState(null, '', cleanPath);
    }

    const handlePopState = () => {
      setActivePage(resolvePageFromLocation());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Update document title, meta description, and canonical URL per page for SEO
  useEffect(() => {
    const meta = SEO_META[activePage] || SEO_META.DASHBOARD;
    document.title = meta.title;

    let descTag = document.querySelector('meta[name="description"]');
    if (!descTag) {
      descTag = document.createElement('meta');
      descTag.setAttribute('name', 'description');
      document.head.appendChild(descTag);
    }
    descTag.setAttribute('content', meta.description);

    const canonicalUrl = `https://karnatakamandi.com${PAGE_PATH[activePage] || '/'}`;
    let canonicalTag = document.querySelector('link[rel="canonical"]');
    if (!canonicalTag) {
      canonicalTag = document.createElement('link');
      canonicalTag.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalTag);
    }
    canonicalTag.setAttribute('href', canonicalUrl);
  }, [activePage]);

  // navigate() — sets page state AND pushes clean HTML5 path URL
  const navigate = (page, extraFn) => {
    const targetPath = PAGE_PATH[page] || '/';
    if (window.location.pathname !== targetPath || window.location.hash) {
      window.history.pushState(null, '', targetPath);
    }
    setActivePage(page);
    extraFn?.();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Intercept normal left-clicks on crawlable <a href="/..."> links while allowing new-tab clicks
  const handleNavLinkClick = (e, page, extraFn) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    setNavOpen(false);
    navigate(page, extraFn);
  };

  useEffect(() => {
    async function loadData() {
      const [pricesRes, marketsRes] = await Promise.all([
        supabase
          .from('mandi_prices')
          .select('*')
          .order('price_date', { ascending: false })
          .limit(5000),
        supabase
          .from('wholesale_markets')
          .select('district, market, commodities, last_auction_date, market_type')
          .order('district', { ascending: true }),
      ]);

      if (!pricesRes.error && pricesRes.data) setPrices(pricesRes.data);
      if (!marketsRes.error && marketsRes.data) setMarkets(marketsRes.data);
      setLoading(false);
    }
    loadData();
  }, []);

  useEffect(() => {
    if (activePage !== 'TRENDS') return;

    let cancelled = false;
    async function loadTrendHistory() {
      setTrendLoading(true);
      let query = supabase
        .from('mandi_prices')
        .select('price_date, district, market, commodity, variety, min_price, modal_price, max_price')
        .order('price_date', { ascending: true })
        .limit(3000);

      if (trendCrop === 'Coconut') {
        query = query.ilike('commodity', '%Coconut%').not('commodity', 'ilike', '%Copra%');
      } else if (trendCrop === 'Copra') {
        query = query.ilike('commodity', '%Copra%');
      } else if (trendCrop === 'Arecanut') {
        query = query.or('commodity.ilike.%Areca%,commodity.ilike.%Betel%');
      } else if (trendCrop === 'Banana') {
        query = query.ilike('commodity', '%Banana%');
      } else {
        query = query.eq('commodity', trendCrop);
      }

      if (trendDistrict !== 'ALL') {
        query = query.eq('district', trendDistrict);
      }

      // Always last 7 days
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - 7);
      query = query.gte('price_date', cutoff.toISOString().slice(0, 10));

      const { data, error } = await query;
      if (!cancelled) {
        if (!error && data) {
          setTrendRows(data);
        } else {
          setTrendRows([]);
        }
        setTrendLoading(false);
      }
    }

    loadTrendHistory();
    return () => { cancelled = true; };
  }, [activePage, trendCrop, trendDistrict]);

  const districts = useMemo(() => {
    const unique = Array.from(new Set(prices.map((p) => p.district))).sort();
    return ['ALL', ...unique];
  }, [prices]);

  const latestDate = useMemo(() => {
    if (prices.length === 0) return '—';
    return prices[0].price_date;
  }, [prices]);

  const formatRate = (amount, unitMode = UNIT_QUINTAL) => {
    return formatPriceValue(amount, unit, unitMode);
  };

  const formatRowRate = (amount, row) => {
    return formatPriceValue(amount, unit, getRowUnitMode(row));
  };

  const formatCommodity = (name) => {
    if (lang === 'EN') return name;
    const match = KANNADA_CROPS[name.toLowerCase().trim()];
    return match || name;
  };

  const cropSummaries = useMemo(() => {
    return KEY_CROPS.map((cfg) => {
      const matching = prices.filter((row) => cfg.match(row.commodity.toLowerCase()));
      if (matching.length === 0) {
        return {
          ...cfg,
          hasData: false,
          unitMode: UNIT_QUINTAL,
          avgModal: null,
          minPrice: null,
          maxPrice: null,
          topRow: null,
          marketRows: [],
          secondaryRows: [],
          totalMarkets: 0,
          date: null,
        };
      }

      const cropDate = matching[0].price_date;
      const latestRows = matching
        .filter((r) => r.price_date === cropDate)
        .sort((a, b) => Number(b.modal_price) - Number(a.modal_price));

      // Never mix per-1,000-nuts quotes with per-quintal (100 kg) quotes in averages/ranges
      const { unitMode, primaryRows, secondaryRows } = pickDominantUnitRows(latestRows);

      const totalModal = primaryRows.reduce((sum, r) => sum + Number(r.modal_price), 0);
      const avgModal = Math.round(totalModal / primaryRows.length);
      const minPrice = Math.min(...primaryRows.map((r) => Number(r.min_price)));
      const maxPrice = Math.max(...primaryRows.map((r) => Number(r.max_price)));

      return {
        ...cfg,
        hasData: true,
        unitMode,
        avgModal,
        minPrice,
        maxPrice,
        topRow: primaryRows[0],
        marketRows: primaryRows,
        secondaryRows,
        totalMarkets: latestRows.length,
        date: cropDate,
      };
    });
  }, [prices]);

  const activeChartSummary = useMemo(() => {
    return cropSummaries.find((c) => c.id === selectedChartCrop) || cropSummaries[0];
  }, [cropSummaries, selectedChartCrop]);

  // Aggregate raw trend rows into one point per date for the chart (homogeneous unit only)
  const trendResult = useMemo(() => {
    if (trendRows.length === 0) {
      return { points: [], unitMode: UNIT_QUINTAL, excludedCount: 0 };
    }
    const { unitMode, primaryRows, secondaryRows } = pickDominantUnitRows(trendRows);
    const byDate = {};
    for (const r of primaryRows) {
      if (!byDate[r.price_date]) {
        byDate[r.price_date] = { sum: 0, count: 0, min: Infinity, max: -Infinity, topMarket: '', topModal: 0 };
      }
      const d = byDate[r.price_date];
      d.sum += Number(r.modal_price);
      d.count += 1;
      d.min = Math.min(d.min, Number(r.min_price));
      d.max = Math.max(d.max, Number(r.max_price));
      if (Number(r.modal_price) > d.topModal) {
        d.topModal = Number(r.modal_price);
        d.topMarket = r.market;
      }
    }
    const points = Object.entries(byDate)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, d]) => ({
        date,
        avgModal: Math.round(d.sum / d.count),
        minPrice: d.min === Infinity ? 0 : d.min,
        maxPrice: d.max === -Infinity ? 0 : d.max,
        topMarket: d.topMarket,
        count: d.count,
      }));
    return { points, unitMode, excludedCount: secondaryRows.length };
  }, [trendRows]);
  const trendData = trendResult.points;

  // Unique crop names from prices for the "other crops" dropdown
  const allCropNames = useMemo(() => {
    const fixed = ['Coconut', 'Copra', 'Arecanut', 'Banana'];
    const others = Array.from(new Set(prices.map((p) => p.commodity)))
      .filter((c) => !fixed.some((f) => c.toLowerCase().includes(f.toLowerCase())))
      .sort();
    return [...fixed, ...others];
  }, [prices]);

  const filtered = useMemo(() => {
    return prices.filter((row) => {
      // Live Rates shows only the latest auction date
      if (row.price_date !== latestDate) return false;

      const crop = row.commodity.toLowerCase();

      if (category === 'COCONUT' && !crop.includes('coconut') && !crop.includes('copra')) {
        return false;
      }
      if (category === 'ARECANUT' && !crop.includes('areca') && !crop.includes('betel')) {
        return false;
      }
      if (category === 'BANANA' && !crop.includes('banana')) {
        return false;
      }
      if (category === 'VEG' && !VEGETABLE_KEYWORDS.some((veg) => crop.includes(veg))) {
        return false;
      }

      if (district !== 'ALL' && row.district !== district) {
        return false;
      }

      if (search.trim() !== '') {
        const q = search.toLowerCase();
        const matchesText =
          crop.includes(q) ||
          row.market.toLowerCase().includes(q) ||
          row.district.toLowerCase().includes(q) ||
          row.variety.toLowerCase().includes(q);
        if (!matchesText) return false;
      }

      return true;
    });
  }, [prices, latestDate, category, district, search]);

  const handleHeaderSearch = (value) => {
    setSearch(value);
    if (value.trim() !== '' && activePage !== 'RATES') {
      if (window.location.pathname !== '/rates') {
        window.history.replaceState(null, '', '/rates');
      }
      setCategory('ALL');
      setActivePage('RATES');
    }
  };

  const navigateFromFooter = (page, cat = 'ALL') => {
    setSearch('');
    setDistrict('ALL');
    setCategory(cat);
    setMarketsSearch('');
    setNavOpen(false);
    navigate(page);
  };

  const openCropInRates = (cropCfg) => {
    setCategory('ALL');
    setDistrict('ALL');
    setSearch(cropCfg.searchQuery);
    navigate('RATES');
  };

  const shareOnWhatsApp = (row) => {
    const mode = getRowUnitMode(row);
    const unitLabel = getShortUnitLabel(unit, mode, 'EN');
    const perUnitHint =
      unit === 'QUINTAL' && mode === UNIT_1000_NUTS
        ? ` (${formatPriceValue(row.modal_price, 'KG', mode)} / nut)`
        : '';
    const text = [
      `*Karnataka Wholesale Market Rate (${row.price_date})*`,
      `Market: ${row.market} (${row.district})`,
      `Crop: ${row.commodity} (${row.variety})`,
      `Modal Rate: *${formatRate(row.modal_price, mode)} ${unitLabel}*${perUnitHint}`,
      `Range: ${formatRate(row.min_price, mode)} – ${formatRate(row.max_price, mode)} ${unitLabel}`,
    ].join('\n');

    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const shareDashboardSummary = () => {
    const lines = [`*Karnataka Key Commodity Rates (${latestDate})*`];
    cropSummaries.forEach((c) => {
      if (c.hasData) {
        const unitLabel = getShortUnitLabel(unit, c.unitMode, 'EN');
        const nutHint =
          unit === 'QUINTAL' && c.unitMode === UNIT_1000_NUTS
            ? ` [≈ ${formatPriceValue(c.avgModal, 'KG', c.unitMode)} / nut]`
            : '';
        lines.push(
          `• *${c.titleEn}*: ${formatRate(c.avgModal, c.unitMode)} ${unitLabel}${nutHint} (Top: ${c.topRow.market} ${formatRate(c.topRow.modal_price, c.unitMode)})`
        );
      }
    });
    window.open(`https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`, '_blank');
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Tier 1: Top Dark Utility Strip */}
      <div className="km-utility-bar">
        <div
          className="km-utility-inner"
          style={{
            maxWidth: 1180,
            margin: '0 auto',
            padding: '0.42rem 1.25rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 700, color: '#ffffff' }}>APMC Live</span>
            <span style={{ color: '#86efac', fontWeight: 600 }}>● {latestDate}</span>
            <span style={{ opacity: 0.75 }}>• {prices.length} market records</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button onClick={shareDashboardSummary} className="km-utility-btn">
              {lang === 'KN' ? 'WhatsApp ಸಾರಾಂಶ' : 'Share Summary'}
            </button>
            <button onClick={() => setLang(lang === 'EN' ? 'KN' : 'EN')} className="km-utility-btn">
              {lang === 'EN' ? 'ಕನ್ನಡ' : 'English'}
            </button>
            <button
              onClick={() => setUnit(unit === 'QUINTAL' ? 'KG' : 'QUINTAL')}
              className="km-utility-btn km-utility-btn-accent"
              title={
                lang === 'KN'
                  ? 'ತೆಂಗಿನಕಾಯಿ / ಎಳನೀರು ದರಗಳು ಸಾಮಾನ್ಯವಾಗಿ 1,000 ಕಾಯಿಗೆ ಇರುತ್ತವೆ (ಕ್ವಿಂಟಾಲ್ ಅಲ್ಲ)'
                  : 'Coconut & Tender Coconut in most Karnataka APMCs are quoted per 1,000 nuts (converted to ₹/nut)'
              }
            >
              {unit === 'QUINTAL' ? '₹ / Qtl (1,000 nuts*)' : '₹ / Kg (₹ / nut*)'} ⇄
            </button>
          </div>
        </div>
      </div>

      {/* Tier 2: Main Inline Navigation Header */}
      <header className="km-main-header">
        <div
          style={{
            maxWidth: 1180,
            margin: '0 auto',
            padding: '0.7rem 1.25rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          {/* Left: Brand Emblem + Inline Menu Items */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.75rem', flexWrap: 'wrap', flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
              <a
                href="/"
                onClick={(e) => handleNavLinkClick(e, 'DASHBOARD')}
                style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', cursor: 'pointer', textDecoration: 'none' }}
              >
                <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                  <rect x="2" y="14" width="10" height="10" rx="2" fill="#e9d8fd" />
                  <rect x="14" y="14" width="10" height="10" rx="2" fill="#f43f5e" />
                  <rect x="8" y="3" width="10" height="10" rx="2" fill="#c084fc" />
                </svg>
                <span style={{ fontWeight: 700, fontSize: '1.2rem', color: '#ffffff', letterSpacing: '-0.01em' }}>
                  {lang === 'KN' ? 'ಕರ್ನಾಟಕ ಮಂಡಿ' : 'Karnataka Wholesale Market'}
                </span>
              </a>

              {/* Hamburger button — only visible on mobile via CSS */}
              <button
                className="km-nav-toggle"
                onClick={() => setNavOpen((o) => !o)}
                aria-label="Toggle navigation"
              >
                {navOpen ? '✕ Close' : '☰ Menu'}
              </button>
            </div>

            {/* Crawlable Inline Navigation Links */}
            <nav className={`km-inline-nav${navOpen ? ' km-nav-open' : ''}`} aria-label="Primary Navigation">
              <a
                href="/"
                onClick={(e) => handleNavLinkClick(e, 'DASHBOARD')}
                className={`km-inline-link ${activePage === 'DASHBOARD' ? 'km-inline-link-active' : ''}`}
                style={{ textDecoration: 'none' }}
              >
                {lang === 'KN' ? 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್' : 'Dashboard'}
              </a>

              <a
                href="/rates"
                onClick={(e) => handleNavLinkClick(e, 'RATES', () => setCategory('ALL'))}
                className={`km-inline-link ${activePage === 'RATES' && category === 'ALL' ? 'km-inline-link-active' : ''}`}
                style={{ textDecoration: 'none' }}
              >
                {lang === 'KN' ? 'ಎಲ್ಲಾ ಮಾರುಕಟ್ಟೆ ದರಗಳು' : 'Live Rates'}
              </a>

              <a
                href="/markets"
                onClick={(e) => handleNavLinkClick(e, 'MARKETS', () => setMarketsSearch(''))}
                className={`km-inline-link ${activePage === 'MARKETS' ? 'km-inline-link-active' : ''}`}
                style={{ textDecoration: 'none' }}
              >
                {lang === 'KN' ? 'ಮಾರುಕಟ್ಟೆಗಳು' : 'Markets'}
              </a>

              <a
                href="/trends"
                onClick={(e) => handleNavLinkClick(e, 'TRENDS')}
                className={`km-inline-link ${activePage === 'TRENDS' ? 'km-inline-link-active' : ''}`}
                style={{ textDecoration: 'none' }}
              >
                {lang === 'KN' ? 'ಬೆಲೆ ಪ್ರವೃತ್ತಿ' : 'Trends'}
              </a>

              <a
                href="/schemes"
                onClick={(e) => handleNavLinkClick(e, 'SCHEMES')}
                className={`km-inline-link ${activePage === 'SCHEMES' ? 'km-inline-link-active' : ''}`}
                style={{ color: activePage === 'SCHEMES' ? '#ffffff' : '#fde68a', textDecoration: 'none' }}
              >
                {lang === 'KN' ? 'ಯೋಜನೆಗಳು' : 'Schemes'}
              </a>

              <a
                href="/guides"
                onClick={(e) => handleNavLinkClick(e, 'GUIDES')}
                className={`km-inline-link ${activePage === 'GUIDES' ? 'km-inline-link-active' : ''}`}
                style={{ textDecoration: 'none' }}
              >
                {lang === 'KN' ? 'ಮಾರ್ಗದರ್ಶಿ' : 'Guides'}
              </a>

              <a
                href="/borewell-calculator"
                onClick={(e) => handleNavLinkClick(e, 'BOREWELL')}
                className={`km-inline-link ${activePage === 'BOREWELL' ? 'km-inline-link-active' : ''}`}
                style={{ color: activePage === 'BOREWELL' ? '#ffffff' : '#bae6fd', textDecoration: 'none' }}
              >
                {lang === 'KN' ? 'ಬೋರ್‌ವೆಲ್' : 'Borewell'}
              </a>

              <a
                href="/assistant"
                onClick={(e) => handleNavLinkClick(e, 'ASSISTANT')}
                className={`km-inline-link ${activePage === 'ASSISTANT' ? 'km-inline-link-active' : ''}`}
                style={{ color: activePage === 'ASSISTANT' ? '#ffffff' : '#f5d0fe', textDecoration: 'none' }}
              >
                {lang === 'KN' ? 'AI ಸಹಾಯಕ' : 'AI Assistant'}
              </a>

              <a
                href="/buy"
                onClick={(e) => handleNavLinkClick(e, 'BUY')}
                className={`km-inline-link ${activePage === 'BUY' ? 'km-inline-link-active' : ''}`}
                style={{ color: activePage === 'BUY' ? '#ffffff' : '#86efac', textDecoration: 'none' }}
              >
                {lang === 'KN' ? 'ಖರೀದಿಸಿ' : 'Buy'}
              </a>

              <a
                href="/farmland"
                onClick={(e) => handleNavLinkClick(e, 'FARMLAND')}
                className={`km-inline-link ${activePage === 'FARMLAND' ? 'km-inline-link-active' : ''}`}
                style={{ color: activePage === 'FARMLAND' ? '#ffffff' : '#6ee7b7', textDecoration: 'none' }}
              >
                {lang === 'KN' ? 'ಕೃಷಿ ಭೂಮಿ' : 'Farmland'}
              </a>
            </nav>
          </div>

          {/* Right: Inline Header Search Box */}
          <div className="km-header-search-wrap">
            <input
              type="text"
              className="km-header-search"
              placeholder={lang === 'KN' ? 'ಹುಡುಕಿ (Search)...' : 'Search crop or APMC...'}
              value={search}
              onChange={(e) => handleHeaderSearch(e.target.value)}
            />
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#ffffff"
              strokeWidth="2.2"
              style={{ position: 'absolute', right: 10, pointerEvents: 'none', opacity: 0.9 }}
            >
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
            </svg>
          </div>
        </div>
      </header>

      {/* Tier 3: Cohesive Plum Hero Banner with Inline Breadcrumbs */}
      <section
        style={{
          background: 'linear-gradient(135deg, #42145f 0%, #561d7a 100%)',
          color: '#ffffff',
          padding: '1.35rem 1.25rem 4.25rem',
        }}
      >
        <div style={{ maxWidth: 1180, margin: '0 auto' }}>
          {/* Breadcrumbs */}
          <div style={{ fontSize: '0.84rem', color: '#e9d8fd', marginBottom: '0.85rem', fontWeight: 500 }}>
            <a
              href="/"
              onClick={(e) => handleNavLinkClick(e, 'DASHBOARD')}
              style={{ color: '#e9d8fd', cursor: 'pointer', textDecoration: 'underline', textUnderlineOffset: 3 }}
            >
              {lang === 'KN' ? 'ಮುಖಪುಟ' : 'Home'}
            </a>
            <span style={{ margin: '0 0.55rem', opacity: 0.75 }}>&gt;</span>
            <span style={{ color: '#ffffff', fontWeight: 600 }}>
              {activePage === 'DASHBOARD'
                ? lang === 'KN' ? 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್' : 'Dashboard'
                : activePage === 'MARKETS'
                ? lang === 'KN' ? 'ಮಾರುಕಟ್ಟೆಗಳು' : 'Markets'
                : activePage === 'TRENDS'
                ? lang === 'KN' ? 'ಬೆಲೆ ಪ್ರವೃತ್ತಿ' : 'Price Trends'
                : activePage === 'SCHEMES'
                ? lang === 'KN' ? 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು ಮತ್ತು ಸಹಾಯಧನ' : 'Govt Schemes & Subsidies'
                : activePage === 'GUIDES'
                ? lang === 'KN' ? 'ರೈತರ ಮಾರ್ಗದರ್ಶಿ' : 'Farmer Guides'
                : activePage === 'BOREWELL'
                ? lang === 'KN' ? 'ಬೋರ್‌ವೆಲ್ ವೆಚ್ಚ ಲೆಕ್ಕಾಚಾರ' : 'Borewell Calculator'
                : activePage === 'ASSISTANT'
                ? lang === 'KN' ? 'ಮಂಡಿ ಸಹಾಯಕ' : 'AI Assistant'
                : activePage === 'BUY'
                ? lang === 'KN' ? 'ಖರೀದಿಸಿ' : 'Buy'
                : activePage === 'FARMLAND'
                ? lang === 'KN' ? 'ಕೃಷಿ ಭೂಮಿ' : 'Farmland'
                : activePage === 'ABOUT'
                ? lang === 'KN' ? 'ನಮ್ಮ ಬಗ್ಗೆ' : 'About Us'
                : activePage === 'CONTACT'
                ? lang === 'KN' ? 'ಸಂಪರ್ಕಿಸಿ' : 'Contact Us'
                : activePage === 'PRIVACY'
                ? lang === 'KN' ? 'ಗೌಪ್ಯತಾ ನೀತಿ' : 'Privacy Policy'
                : activePage === 'DISCLAIMER'
                ? lang === 'KN' ? 'ಹಕ್ಕುತ್ಯಾಗ (Disclaimer)' : 'APMC Data Disclaimer'
                : lang === 'KN' ? 'ಮಾರುಕಟ್ಟೆ ದರಗಳು' : 'Live Mandi Rates'}
            </span>
          </div>

          {/* Hero Title & Subtitle */}
          <h1 className="km-hero-title" style={{ margin: 0, fontSize: '2.05rem', fontWeight: 700, letterSpacing: '-0.015em', lineHeight: 1.2 }}>
            {activePage === 'DASHBOARD'
              ? lang === 'KN' ? 'ಪ್ರಮುಖ ಬೆಳೆಗಳ ದರ ಅವಲೋಕನ' : 'Key Commodity Prices — Karnataka Wholesale Market'
              : activePage === 'MARKETS'
              ? lang === 'KN' ? 'ಕರ್ನಾಟಕ ಮಾರುಕಟ್ಟೆಗಳು' : 'Karnataka Wholesale Markets'
              : activePage === 'TRENDS'
              ? lang === 'KN' ? 'ಬೆಲೆ ಪ್ರವೃತ್ತಿ ವಿಶ್ಲೇಷಣೆ' : 'Price Trend Analysis'
              : activePage === 'SCHEMES'
              ? lang === 'KN' ? 'ಕರ್ನಾಟಕ ಮತ್ತು ಕೇಂದ್ರ ಸರ್ಕಾರದ ಕೃಷಿ ಸಹಾಯಧನ ಯೋಜನೆಗಳು' : 'Karnataka & Central Govt Farm Subsidies & Schemes'
              : activePage === 'GUIDES'
              ? lang === 'KN' ? 'ಕೃಷಿ ಮಾರುಕಟ್ಟೆ ಮತ್ತು ಸರ್ಕಾರಿ ಯೋಜನೆಗಳ ಮಾರ್ಗದರ್ಶಿ' : 'Karnataka Farmer Guides — APMC Pricing & Crop Insights'
              : activePage === 'BOREWELL'
              ? lang === 'KN' ? 'ಕರ್ನಾಟಕ ಕೃಷಿ ಬೋರ್‌ವೆಲ್ ವೆಚ್ಚ ಲೆಕ್ಕಾಚಾರ (2027)' : 'Karnataka Agricultural Borewell Cost Calculator (2027)'
              : activePage === 'ASSISTANT'
              ? lang === 'KN' ? 'ಮಂಡಿ ಸಹಾಯಕ — AI ಸಹಾಯಕ' : 'Mandi Sahayaka — AI Assistant'
              : activePage === 'BUY'
              ? lang === 'KN' ? 'ತಾಜಾ ಕೃಷಿ ಉತ್ಪನ್ನಗಳನ್ನು ಖರೀದಿಸಿ — DGS FarmVille' : 'Buy Fresh Farm Produce — DGS FarmVille'
              : activePage === 'FARMLAND'
              ? lang === 'KN' ? 'ಗೂಳೂರು, ತುಮಕೂರು ಜಿಲ್ಲೆಯ ಬಳಿ ನಿರ್ವಹಿತ ಕೃಷಿ ಭೂಮಿ (Managed Farmland)' : 'Managed Farmland Near Gulur, Tumkur District'
              : activePage === 'ABOUT'
              ? lang === 'KN' ? 'ನಮ್ಮ ಬಗ್ಗೆ — ಕರ್ನಾಟಕ ಮಂಡಿ' : 'About Us — Karnataka Wholesale Market'
              : activePage === 'CONTACT'
              ? lang === 'KN' ? 'ನಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸಿ — ಕರ್ನಾಟಕ ಮಂಡಿ' : 'Contact Us — Karnataka Wholesale Market'
              : activePage === 'PRIVACY'
              ? lang === 'KN' ? 'ಗೌಪ್ಯತಾ ನೀತಿ (Privacy Policy)' : 'Privacy Policy — Karnataka Wholesale Market'
              : activePage === 'DISCLAIMER'
              ? lang === 'KN' ? 'APMC ದತ್ತಾಂಶ ಮತ್ತು ಸರ್ಕಾರಿ ಯೋಜನೆಗಳ ಹಕ್ಕುತ್ಯಾಗ' : 'APMC Data & Government Schemes Disclaimer'
              : lang === 'KN' ? 'ಕರ್ನಾಟಕ ಮಾರುಕಟ್ಟೆ ದರಗಳು' : 'Karnataka Wholesale Market — Live Commodity Rates'}
          </h1>
          <p className="km-hero-subtitle" style={{ margin: '0.5rem 0 0', color: '#f3e8ff', fontSize: '1rem', maxWidth: 740, lineHeight: 1.5 }}>
            {activePage === 'DASHBOARD'
              ? lang === 'KN'
                ? `ತೆಂಗಿನಕಾಯಿ, ಕೊಬ್ಬರಿ, ಅಡಿಕೆ ಮತ್ತು ಬಾಳೆಹಣ್ಣು — ಕರ್ನಾಟಕ APMC ಮಾರುಕಟ್ಟೆಗಳ ಇತ್ತೀಚಿನ ಹರಾಜು ದರಗಳು (${latestDate})`
                : `Current daily prices of Coconut, Copra, Arecanut, Banana, and major vegetables from wholesale markets (mandis) across Karnataka. (${latestDate})`
              : activePage === 'MARKETS'
              ? lang === 'KN'
                ? 'ಕರ್ನಾಟಕದ ಸಕ್ರಿಯ APMC ಮಾರುಕಟ್ಟೆಗಳ ಪಟ್ಟಿ — ಜಿಲ್ಲೆ, ಬೆಳೆ ಮತ್ತು ಇತ್ತೀಚಿನ ಹರಾಜು ದಿನಾಂಕ'
                : `Directory of active APMC wholesale markets across Karnataka — ${markets.length} markets across ${new Set(markets.map(m => m.district)).size} districts.`
              : activePage === 'TRENDS'
              ? lang === 'KN'
                ? 'ದಿನಾಂಕದ ಮೂಲಕ ಸರಾಸರಿ ಮಾದರಿ ದರ, ಕನಿಷ್ಠ ಮತ್ತು ಗರಿಷ್ಠ ದರಗಳ ಪ್ರವೃತ್ತಿ ಟ್ರ್ಯಾಕ್ ಮಾಡಿ'
                : 'Track average modal rates, daily price ranges, and top-performing APMC markets over time for any commodity.'
              : activePage === 'SCHEMES'
              ? lang === 'KN'
                ? 'ಕೃಷಿ ಹೊಂಡ, ಹನಿ ನೀರಾವರಿ, ಸೋಲಾರ್ ಪಂಪ್, ಶೂನ್ಯ ಬಡ್ಡಿ ಬೆಳೆ ಸಾಲ ಮತ್ತು ಬೆಳೆ ವಿಮೆ ಯೋಜನೆಗಳ ಅರ್ಹತೆ ಮತ್ತು ದಾಖಲೆಗಳ ಮಾಹಿತಿ.'
                : 'Explore Karnataka State and Central Government agricultural subsidies for farm ponds, drip irrigation, solar pumps, zero-interest crop loans, and horticulture.'
              : activePage === 'GUIDES'
              ? lang === 'KN'
                ? 'APMC ಇ-ಟೆಂಡರ್ ದರ ವ್ಯವಸ್ಥೆ, ಕೊಬ್ಬರಿ ಮತ್ತು ಅಡಿಕೆ ಗ್ರೇಡಿಂಗ್, ಮಾರುಕಟ್ಟೆ ಶುಲ್ಕಗಳು ಮತ್ತು FRUITS ID ನೋಂದಣಿ ಕುರಿತು ಸಂಪೂರ್ಣ ಮಾಹಿತಿ.'
                : 'In-depth articles explaining Karnataka APMC e-tender auctions, copra & arecanut grading, mandi fee rules, and FRUITS Farmer ID registration.'
              : activePage === 'BOREWELL'
              ? lang === 'KN'
                ? 'ಕರ್ನಾಟಕದ 31 ಜಿಲ್ಲೆಗಳಿಗೆ ಹಂತವಾರು ಡ್ರಿಲ್ಲಿಂಗ್ ದರ, MS vs. PVC ಕೇಸಿಂಗ್, ಪಂಪ್/GST ಆಯ್ಕೆ ಮತ್ತು ಗಂಗಾ ಕಲ್ಯಾಣ ಸಹಾಯಧನ ವಿವರ.'
                : 'Estimate 6.5-inch farm borewell drilling costs across all 31 Karnataka districts with regional rock slabs, MS vs. PVC casing, pump/GST options, and Ganga Kalyana subsidy links.'
              : activePage === 'ASSISTANT'
              ? lang === 'KN'
                ? 'ಲೈವ್ ಕರ್ನಾಟಕ APMC ದರಗಳು, ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು ಅಥವಾ ತಕ್‌ಪಟ್ಟಿ ಸ್ಲಿಪ್ ಫೋಟೋ ಕುರಿತು ಕನ್ನಡ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಕೇಳಿ.'
                : 'Ask about live Karnataka APMC rates, subsidies, or upload a takpatti slip photo.'
              : activePage === 'BUY'
              ? lang === 'KN'
                ? 'DGS FarmVille ನಿಂದ ನೇರ ತೋಟ-ಖರೀದಿದಾರ ಸಗಟು ಮತ್ತು ಚಿಲ್ಲರೆ ಆರ್ಡರ್. WhatsApp ಅಥವಾ ಫೋನ್ ಮೂಲಕ ಸಂಪರ್ಕಿಸಿ.'
                : "Direct farm-to-buyer wholesale & retail orders from DGS FarmVille. Contact us via WhatsApp or phone for today's farm-gate availability."
              : activePage === 'FARMLAND'
              ? lang === 'KN'
                ? 'ಸ್ಥಿರ, ರಾಸಾಯನಿಕ ಮುಕ್ತ ಕೃಷಿ ಭೂಮಿ ಮಾಲೀಕತ್ವ — ಕೃಷಿ ಮತ್ತು ನಿರ್ವಹಣೆ ಸಂಪೂರ್ಣ ನಮ್ಮ ಜವಾಬ್ದಾರಿ.'
                : 'Own natural, chemical-free farmland with complete end-to-end cultivation and maintenance handled for you.'
              : activePage === 'ABOUT'
              ? lang === 'KN'
                ? 'ಕರ್ನಾಟಕದ ರೈತರು, ವ್ಯಾಪಾರಿಗಳು ಮತ್ತು ಖರೀದಿದಾರರಿಗಾಗಿ ದೈನಂದಿನ ಮಂಡಿ ದರಗಳು ಮತ್ತು ಕೃಷಿ ಮಾಹಿತಿ ವೇದಿಕೆ.'
                : 'Empowering Karnataka farmers, wholesale traders, and agri-buyers with daily APMC rates and rural market intelligence.'
              : activePage === 'CONTACT'
              ? lang === 'KN'
                ? 'ಮಾರುಕಟ್ಟೆ ದರಗಳ ಪ್ರತಿಕ್ರಿಯೆ, DGS FarmVille ಆರ್ಡರ್‌ಗಳು ಅಥವಾ ಗೂಳೂರು ಕೃಷಿ ಭೂಮಿ ಭೇಟಿಗಾಗಿ ಸಂಪರ್ಕಿಸಿ.'
                : 'Reach out for mandi rate corrections, DGS FarmVille produce orders, or Gulur Managed Farmland inquiries.'
              : activePage === 'PRIVACY'
              ? lang === 'KN'
                ? 'karnatakamandi.com ನಿಮ್ಮ ಮಾಹಿತಿಯನ್ನು ಹೇಗೆ ಸಂಗ್ರಹಿಸುತ್ತದೆ, ಬಳಸುತ್ತದೆ ಮತ್ತು ರಕ್ಷಿಸುತ್ತದೆ ಎಂಬುದರ ವಿವರ.'
                : 'How Karnataka Mandi collects, uses, and safeguards visitor data, cookies, and advertising preferences.'
              : activePage === 'DISCLAIMER'
              ? lang === 'KN'
                ? 'data.gov.in / Agmarknet ಮಾರುಕಟ್ಟೆ ದರಗಳು ಮತ್ತು ಸರ್ಕಾರಿ ಸಹಾಯಧನ ಮಾಹಿತಿಯ ಬಳಕೆಯ ನಿಯಮಗಳು.'
                : 'Important disclosures regarding indicative Agmarknet/data.gov.in mandi rates and government scheme summaries.'
              : lang === 'KN'
                ? 'ತೆಂಗಿನಕಾಯಿ, ಕೊಬ್ಬರಿ, ಅಡಿಕೆ, ಬಾಳೆಹಣ್ಣು ಮತ್ತು ತರಕಾರಿಗಳ ದೈನಂದಿನ APMC ದರಗಳು'
                : 'Current daily prices of various commodities from wholesale markets (mandis) across all Karnataka districts — minimum, modal, and maximum auction rates.'}
          </p>
        </div>
      </section>

      {/* ===================== VIEW 1: DASHBOARD ===================== */}
      {activePage === 'DASHBOARD' && (
        <main style={{ maxWidth: 1180, margin: '-2.85rem auto 0', padding: '0 1.25rem' }}>
          {loading ? (
            <div className="km-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
              Loading commodity dashboard...
            </div>
          ) : (
            <>
              {/* 4 Gradient KPI Cards Overlapping Hero */}
              <div className="km-kpi-grid">
                {cropSummaries.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => openCropInRates(item)}
                    className="km-kpi-card"
                    style={{ background: item.gradient }}
                    title="Click to view all market rows for this crop"
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: '0.5rem',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '0.98rem', fontWeight: 700, opacity: 0.98 }}>
                          {lang === 'KN' ? item.titleKn : item.titleEn}
                        </div>
                        <div style={{ fontSize: '0.76rem', opacity: 0.82 }}>
                          {lang === 'KN' ? item.titleEn : item.titleKn}
                        </div>
                      </div>

                      <div
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: '50%',
                          backgroundColor: item.badgeBg,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2">
                          <path d="M3 17l6-6 4 4 8-8" strokeLinecap="round" strokeLinejoin="round" />
                          <path d="M17 7h4v4" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                    </div>

                    <div className="km-price-value" style={{ marginTop: '1rem', fontSize: '1.85rem', fontWeight: 700, letterSpacing: '-0.02em' }}>
                      {item.hasData ? formatRate(item.avgModal, item.unitMode) : 'No Data'}
                      <span style={{ fontSize: '0.8rem', fontWeight: 500, marginLeft: '0.35rem', opacity: 0.9 }}>
                        {item.hasData ? getShortUnitLabel(unit, item.unitMode, lang) : ''}
                      </span>
                    </div>

                    <div style={{ marginTop: '0.55rem', fontSize: '0.8rem', opacity: 0.92 }}>
                      {item.hasData ? (
                        <>
                          {unit === 'QUINTAL' && item.unitMode === UNIT_1000_NUTS && (
                            <div style={{ fontWeight: 700, marginBottom: '0.18rem', color: '#fef08a' }}>
                              ≈ {formatPriceValue(item.avgModal, 'KG', item.unitMode)} {lang === 'KN' ? '/ ಕಾಯಿ' : '/ nut'}
                            </div>
                          )}
                          <div>
                            Range: {formatRate(item.minPrice, item.unitMode)} – {formatRate(item.maxPrice, item.unitMode)}
                          </div>
                          <div style={{ marginTop: '0.2rem', opacity: 0.85 }}>
                            {item.marketRows.length} APMC{item.marketRows.length > 1 ? 's' : ''}
                            {item.secondaryRows?.length > 0
                              ? lang === 'KN'
                                ? ` (+${item.secondaryRows.length} ${item.unitMode === UNIT_1000_NUTS ? 'ಕ್ವಿಂ.' : '1,000 ಕಾಯಿ'})`
                                : ` (+${item.secondaryRows.length} ${item.unitMode === UNIT_1000_NUTS ? '/ qtl' : '/ 1,000 nuts'})`
                              : ''}{' '}
                            • {item.date}
                          </div>
                        </>
                      ) : (
                        <div>No recent auction entries</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* 2-Column Analytical Section */}
              <div className="km-analytics-grid">
                {/* Left Panel: APMC Market Rate Comparison */}
                <div className="km-card">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '0.75rem',
                      marginBottom: '1rem',
                    }}
                  >
                    <div>
                      <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#1f2937' }}>
                        {lang === 'KN' ? 'APMC ಮಾರುಕಟ್ಟೆ ದರ ಹೋಲಿಕೆ' : 'APMC Market Rate Comparison'}
                      </h2>
                      <div style={{ fontSize: '0.82rem', color: '#6b7280', marginTop: '0.15rem' }}>
                        {lang === 'KN'
                          ? `ಮಾದರಿ ದರ (Modal) ಮತ್ತು ಗರಿಷ್ಠ ದರ (Max) — ${getFullUnitLabel(unit, activeChartSummary?.unitMode || UNIT_QUINTAL, lang)}`
                          : `Modal vs. Max rates across reporting markets (${getFullUnitLabel(unit, activeChartSummary?.unitMode || UNIT_QUINTAL, lang)})`}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                      {KEY_CROPS.map((c) => (
                        <button
                          key={c.id}
                          onClick={() => setSelectedChartCrop(c.id)}
                          className={`km-pill ${selectedChartCrop === c.id ? 'km-pill-active' : ''}`}
                          style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
                        >
                          {lang === 'KN' ? c.titleKn : c.titleEn}
                        </button>
                      ))}
                    </div>
                  </div>

                  {!activeChartSummary || !activeChartSummary.hasData ? (
                    <div style={{ padding: '2rem', textAlign: 'center', color: '#6b7280' }}>
                      No market records available for {activeChartSummary?.titleEn} on the latest sync.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', marginTop: '0.5rem' }}>
                      {activeChartSummary.marketRows.slice(0, 7).map((row) => {
                        const peak = activeChartSummary.maxPrice || 1;
                        const modalPct = Math.max(8, Math.round((Number(row.modal_price) / peak) * 100));
                        const maxPct = Math.max(modalPct, Math.round((Number(row.max_price) / peak) * 100));

                        return (
                          <div key={row.id}>
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                fontSize: '0.85rem',
                                marginBottom: '0.28rem',
                              }}
                            >
                              <div>
                                <strong style={{ color: '#111827' }}>{row.market}</strong>
                                <span style={{ color: '#6b7280', marginLeft: '0.4rem', fontSize: '0.78rem' }}>
                                  ({row.district} • {row.variety})
                                </span>
                              </div>
                              <div>
                                <strong style={{ color: '#42145f' }}>{formatRate(row.modal_price, activeChartSummary.unitMode)}</strong>
                                <span style={{ color: '#6b7280', fontSize: '0.78rem', marginLeft: '0.45rem' }}>
                                  Max: {formatRate(row.max_price, activeChartSummary.unitMode)}
                                </span>
                              </div>
                            </div>

                            <div
                              style={{
                                height: 10,
                                backgroundColor: '#f3f4f6',
                                borderRadius: 999,
                                position: 'relative',
                                overflow: 'hidden',
                              }}
                            >
                              <div
                                style={{
                                  width: `${maxPct}%`,
                                  height: '100%',
                                  backgroundColor: '#ddd6fe',
                                  borderRadius: 999,
                                  position: 'absolute',
                                  left: 0,
                                  top: 0,
                                }}
                              />
                              <div
                                style={{
                                  width: `${modalPct}%`,
                                  height: '100%',
                                  background: 'linear-gradient(90deg, #42145f 0%, #7e22ce 100%)',
                                  borderRadius: 999,
                                  position: 'relative',
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}

                      {activeChartSummary.secondaryRows?.length > 0 && (
                        <div
                          style={{
                            marginTop: '0.35rem',
                            padding: '0.65rem 0.85rem',
                            borderRadius: 6,
                            backgroundColor: '#f8fafc',
                            border: '1px solid #cbd5e1',
                            fontSize: '0.8rem',
                            color: '#334155',
                          }}
                        >
                          <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: '0.25rem' }}>
                            {activeChartSummary.unitMode === UNIT_1000_NUTS
                              ? lang === 'KN'
                                ? 'ತೂಕ ಆಧಾರಿತ (ಪ್ರತಿ ಕ್ವಿಂಟಾಲ್ / 100 ಕೆ.ಜಿ) ದರ ನೀಡುವ ಮಾರುಕಟ್ಟೆಗಳು:'
                                : 'Reported by weight (per Quintal / 100 kg) — listed separately:'
                              : lang === 'KN'
                              ? 'ಪ್ರತಿ 1,000 ಕಾಯಿಗೆ ದರ ನೀಡುವ ಮಾರುಕಟ್ಟೆಗಳು:'
                              : 'Reported per 1,000 nuts — listed separately:'}
                          </div>
                          {activeChartSummary.secondaryRows.map((sRow) => {
                            const sMode = getRowUnitMode(sRow);
                            return (
                              <div key={sRow.id} style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.15rem' }}>
                                <span>
                                  <strong>{sRow.market}</strong> ({sRow.district} • {sRow.variety})
                                </span>
                                <span>
                                  <strong style={{ color: '#0369a1' }}>
                                    {formatRate(sRow.modal_price, sMode)} {getShortUnitLabel(unit, sMode, lang)}
                                  </strong>
                                  {unit === 'QUINTAL' && (
                                    <span style={{ color: '#64748b', marginLeft: '0.35rem' }}>
                                      ({formatPriceValue(sRow.modal_price, 'KG', sMode)} {getShortUnitLabel('KG', sMode, lang)})
                                    </span>
                                  )}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Right Panel: Top Performing APMC per Commodity */}
                <div className="km-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
                      <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#1f2937' }}>
                        {lang === 'KN' ? 'ಗರಿಷ್ಠ ದರದ ಮಾರುಕಟ್ಟೆಗಳು' : 'Top Market by Crop'}
                      </h2>
                      <span
                        style={{
                          backgroundColor: '#f3e8ff',
                          color: '#5a287d',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          padding: '0.2rem 0.6rem',
                          borderRadius: 999,
                        }}
                      >
                        {lang === 'KN' ? 'ಇತ್ತೀಚಿನ ದರ' : 'Peak Modal'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      {cropSummaries.map((c) => (
                        <div
                          key={c.id}
                          style={{
                            padding: '0.75rem 0.9rem',
                            borderRadius: 8,
                            backgroundColor: '#faf7fc',
                            border: '1px solid #ede9fe',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '0.5rem',
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#42145f' }}>
                              {lang === 'KN' ? c.titleKn : c.titleEn}
                            </div>
                            <div style={{ fontSize: '0.78rem', color: '#4b5563', marginTop: '0.15rem' }}>
                              {c.hasData ? `${c.topRow.market} (${c.topRow.district})` : 'Awaiting auction data'}
                            </div>
                          </div>

                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontWeight: 700, fontSize: '0.98rem', color: '#111827' }}>
                              {c.hasData ? formatRate(c.topRow.modal_price, c.unitMode) : '—'}
                              {c.hasData && (
                                <span style={{ fontSize: '0.7rem', fontWeight: 600, color: '#6b7280', marginLeft: '0.28rem' }}>
                                  {getShortUnitLabel(unit, c.unitMode, lang)}
                                </span>
                              )}
                            </div>
                            {c.hasData && unit === 'QUINTAL' && c.unitMode === UNIT_1000_NUTS && (
                              <div style={{ fontSize: '0.72rem', color: '#0369a1', fontWeight: 600 }}>
                                ≈ {formatPriceValue(c.topRow.modal_price, 'KG', c.unitMode)} {lang === 'KN' ? '/ ಕಾಯಿ' : '/ nut'}
                              </div>
                            )}
                            {c.hasData && (
                              <button
                                onClick={() => shareOnWhatsApp(c.topRow)}
                                style={{
                                  marginTop: '0.25rem',
                                  background: 'none',
                                  border: 'none',
                                  color: '#16a34a',
                                  fontWeight: 700,
                                  fontSize: '0.75rem',
                                  cursor: 'pointer',
                                  padding: 0,
                                }}
                              >
                                Share ↗
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setSearch('');
                      setCategory('ALL');
                      navigate('RATES');
                    }}
                    className="km-primary-btn"
                    style={{ width: '100%', marginTop: '1.15rem', padding: '0.62rem' }}
                  >
                    {lang === 'KN' ? 'ಸಂಪೂರ್ಣ APMC ಪಟ್ಟಿ ತೆರೆಯಿರಿ' : 'Open Full APMC Price Table'}
                  </button>
                </div>
              </div>

              {/* Dashboard Subsidies & Guides Quick-Access Banner */}
              <div
                className="km-card"
                style={{
                  marginTop: '1.25rem',
                  borderLeft: '5px solid #42145f',
                  background: 'linear-gradient(135deg, #ffffff 0%, #faf7fc 100%)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.85rem',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1rem', color: '#42145f' }}>
                    {lang === 'KN'
                      ? '🏛️ ಕರ್ನಾಟಕ ಮತ್ತು ಕೇಂದ್ರ ಸರ್ಕಾರದ ಕೃಷಿ ಸಹಾಯಧನ ಯೋಜನೆಗಳು'
                      : '🏛️ Karnataka & Central Government Farm Subsidies'}
                  </div>
                  <div style={{ fontSize: '0.85rem', color: '#4b5563', marginTop: '0.2rem' }}>
                    {lang === 'KN'
                      ? 'ಕೃಷಿ ಹೊಂಡ (80%–90%), ಹನಿ ನೀರಾವರಿ (90%), PM-KUSUM ಸೋಲಾರ್ ಪಂಪ್, ಶೂನ್ಯ ಬಡ್ಡಿ ಬೆಳೆ ಸಾಲ ಮತ್ತು PM-KISAN ವಿವರ.'
                      : 'Check eligibility and FRUITS ID documents for Krishi Bhagya farm ponds, drip irrigation, PM-KUSUM solar pumps, and 0% crop loans.'}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
                  <button
                    onClick={() => navigate('SCHEMES')}
                    className="km-primary-btn"
                    style={{ whiteSpace: 'nowrap' }}
                  >
                    {lang === 'KN' ? 'ಸಹಾಯಧನ ಯೋಜನೆಗಳು →' : 'View Farm Subsidies →'}
                  </button>
                  <button
                    onClick={() => navigate('GUIDES')}
                    className="km-pill"
                    style={{ whiteSpace: 'nowrap', fontWeight: 600 }}
                  >
                    {lang === 'KN' ? 'ರೈತರ ಮಾರ್ಗದರ್ಶಿ →' : 'Read Farmer Guides →'}
                  </button>
                </div>
              </div>
            </>
          )}
        </main>
      )}

      {/* ===================== VIEW 2: FULL MANDI RATES TABLE ===================== */}
      {activePage === 'RATES' && (
        <main style={{ maxWidth: 1180, margin: '-2.85rem auto 0', padding: '0 1.25rem' }}>
          {/* Overlapping Filter & Snapshot Card */}
          <div
            className="km-hero-grid"
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 8,
              border: '1px solid #e5e7eb',
              boxShadow: '0 6px 20px rgba(17, 24, 39, 0.08)',
              padding: '1.4rem',
              display: 'grid',
              gridTemplateColumns: '2fr 1fr',
              gap: '1.4rem',
              marginBottom: '1.25rem',
            }}
          >
            <div>
              <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#42145f', marginBottom: '0.6rem' }}>
                {lang === 'KN' ? 'ಬೆಳೆ ವಿಭಾಗವನ್ನು ಆಯ್ಕೆಮಾಡಿ' : 'Filter by Commodity Category'}
              </div>

              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                {[
                  { id: 'ALL', label: lang === 'KN' ? 'ಎಲ್ಲಾ ಬೆಳೆಗಳು' : 'All Crops' },
                  { id: 'COCONUT', label: lang === 'KN' ? 'ತೆಂಗು & ಕೊಬ್ಬರಿ' : 'Coconut & Copra' },
                  { id: 'ARECANUT', label: lang === 'KN' ? 'ಅಡಿಕೆ' : 'Arecanut' },
                  { id: 'BANANA', label: lang === 'KN' ? 'ಬಾಳೆಹಣ್ಣು' : 'Banana' },
                  { id: 'VEG', label: lang === 'KN' ? 'ತರಕಾರಿಗಳು' : 'Vegetables' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setCategory(tab.id)}
                    className={`km-pill ${category === tab.id ? 'km-pill-active' : ''}`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  className="km-input"
                  placeholder={
                    lang === 'KN'
                      ? 'ಬೆಳೆ, ಮಾರುಕಟ್ಟೆ ಅಥವಾ ತಳಿ ಹುಡುಕಿ...'
                      : 'Search crop, market, or variety (e.g. Tiptur, Copra, Banana)...'
                  }
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{ flex: 2, minWidth: 210 }}
                />

                <select
                  className="km-input"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  style={{ flex: 1, minWidth: 175 }}
                >
                  {districts.map((dist) => (
                    <option key={dist} value={dist}>
                      {dist === 'ALL' ? (lang === 'KN' ? 'ಎಲ್ಲಾ ಜಿಲ್ಲೆಗಳು' : 'All Districts') : dist}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div
              style={{
                backgroundColor: 'var(--km-lavender-bg)',
                border: '1px solid var(--km-lavender-border)',
                borderRadius: 8,
                padding: '1rem 1.15rem',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '0.6rem',
              }}
            >
              <div>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#42145f', textTransform: 'uppercase' }}>
                  {lang === 'KN' ? 'ಮಾರುಕಟ್ಟೆ ಸಾರಾಂಶ' : 'Market Snapshot'}
                </div>
                <div style={{ marginTop: '0.4rem', fontSize: '0.9rem' }}>
                  {lang === 'KN' ? 'ಇತ್ತೀಚಿನ ಹರಾಜು ದಿನಾಂಕ:' : 'Latest Auction Date:'}{' '}
                  <strong style={{ color: '#42145f' }}>{latestDate}</strong>
                </div>
                <div style={{ marginTop: '0.25rem', fontSize: '0.9rem' }}>
                  {lang === 'KN' ? 'ತೋರಿಸುತ್ತಿರುವ ದರಗಳು:' : 'Showing Records:'}{' '}
                  <strong>{filtered.length}</strong> / {prices.length}
                </div>
              </div>

              <div
                style={{
                  fontSize: '0.8rem',
                  color: '#4b5563',
                  borderTop: '1px solid var(--km-lavender-border)',
                  paddingTop: '0.5rem',
                }}
              >
                {lang === 'KN' ? 'ದರದ ಮಾನದಂಡ:' : 'Rate Unit:'}{' '}
                <strong style={{ color: '#42145f' }}>
                  {unit === 'QUINTAL'
                    ? lang === 'KN'
                      ? '₹ / ಕ್ವಿಂಟಾಲ್ (ತೆಂಗು: 1,000 ಕಾಯಿಗೆ*)'
                      : '₹ / Quintal (Coconut: / 1,000 nuts*)'
                    : lang === 'KN'
                    ? '₹ / ಕೆ.ಜಿ (ತೆಂಗು: ₹ / ಕಾಯಿ*)'
                    : '₹ / Kg (Coconut: ₹ / nut*)'}
                </strong>
              </div>
            </div>
          </div>

          {/* Coconut / Tender Coconut Unit Mismatch Explanation Banner */}
          {(category === 'COCONUT' ||
            search.toLowerCase().includes('coconut') ||
            filtered.some((r) => getRowUnitMode(r) === UNIT_1000_NUTS)) && (
            <div
              style={{
                backgroundColor: '#eff6ff',
                border: '1px solid #93c5fd',
                borderLeft: '4px solid #1d4ed8',
                borderRadius: 8,
                padding: '0.85rem 1.05rem',
                marginBottom: '1rem',
                fontSize: '0.85rem',
                color: '#1e3a8a',
                lineHeight: 1.5,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 240 }}>
                  <strong>
                    {lang === 'KN'
                      ? 'ℹ️ ತೆಂಗಿನಕಾಯಿ / ಎಳನೀರು ದರ ಮಾನದಂಡದ ಗಮನಿಸಿ:'
                      : 'ℹ️ Why Coconut prices say ₹20,000–₹40,000:'}
                  </strong>{' '}
                  {lang === 'KN'
                    ? 'ಕರ್ನಾಟಕದ ಹೆಚ್ಚಿನ APMC ಮಂಡಿಗಳು (Agmarknet / Krishi Marata Vahini) "₹/ಕ್ವಿಂಟಾಲ್" ಕಾಲಂನಲ್ಲಿ 1,000 ಕಾಯಿಗಳ ಬೆಲೆಯನ್ನು ನಮೂದಿಸುತ್ತವೆ (ಉದಾ: ₹30,000 = ₹30/ಕಾಯಿ, ₹300/ಕೆ.ಜಿ ಅಲ್ಲ). ಶಿರಸಿ APMC ಯಂತಹ ಕೆಲವು ಮಂಡಿಗಳು ಮಾತ್ರ 100 ಕೆ.ಜಿ ತೂಕಕ್ಕೆ (ಉದಾ: ₹4,825 = ₹48.25/ಕೆ.ಜಿ) ನಮೂದಿಸುತ್ತವೆ. ಈ ವೆಬ್‌ಸೈಟ್ ಪ್ರತಿ ಮಾರುಕಟ್ಟೆಯ ಸರಿಯಾದ ಮಾನದಂಡವನ್ನು ಸ್ವಯಂಚಾಲಿತವಾಗಿ ತೋರಿಸುತ್ತದೆ.'
                    : 'On Agmarknet / Krishi Marata Vahini, most Karnataka APMCs enter Coconut & Tender Coconut rates per 1,000 nuts inside the "₹/Quintal" column (e.g., ₹30,000 = ₹30/nut, NOT ₹300/kg). A few yards like Sirsi APMC quote by weight per 100 kg (e.g., ₹4,825 = ₹48.25/kg). Copra is always per Quintal (100 kg). This website auto-detects and labels each market’s real unit.'}
                </div>
                <button
                  type="button"
                  onClick={() => setShowCoconutGuide((v) => !v)}
                  style={{
                    backgroundColor: '#ffffff',
                    color: '#1d4ed8',
                    border: '1px solid #93c5fd',
                    borderRadius: 999,
                    padding: '0.28rem 0.72rem',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {showCoconutGuide
                    ? lang === 'KN' ? 'ಮರೆಮಾಡಿ ▲' : 'Hide Guide ▲'
                    : lang === 'KN' ? 'ಪರಿವರ್ತನೆ ಕೋಷ್ಟಕ ▼' : 'Conversion Guide ▼'}
                </button>
              </div>

              {showCoconutGuide && (
                <div style={{ marginTop: '0.75rem', overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: '#ffffff', borderRadius: 6, overflow: 'hidden', fontSize: '0.8rem', color: '#1f2937' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#dbeafe', textAlign: 'left', color: '#1e3a8a' }}>
                        <th style={{ padding: '0.45rem 0.65rem' }}>{lang === 'KN' ? 'APMC ದರ' : 'If APMC Rate Says'}</th>
                        <th style={{ padding: '0.45rem 0.65rem' }}>{lang === 'KN' ? 'ನೈಜ ಮಾನದಂಡ' : 'Actual Unit Quoted'}</th>
                        <th style={{ padding: '0.45rem 0.65rem' }}>{lang === 'KN' ? 'ಪ್ರತಿ ಕಾಯಿಗೆ' : 'Real Price / Nut'}</th>
                        <th style={{ padding: '0.45rem 0.65rem' }}>{lang === 'KN' ? 'ಅಂದಾಜು / ಕೆ.ಜಿ (ಸಿಪ್ಪೆ ಸಹಿತ)' : 'Approx. / Kg (With Husk)'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr style={{ borderTop: '1px solid #e5e7eb' }}>
                        <td style={{ padding: '0.45rem 0.65rem', fontWeight: 700 }}>₹20,000 – ₹30,000</td>
                        <td style={{ padding: '0.45rem 0.65rem' }}>{lang === 'KN' ? '1,000 ಕಾಯಿಗೆ' : 'Per 1,000 nuts'}</td>
                        <td style={{ padding: '0.45rem 0.65rem', fontWeight: 700 }}>₹20 – ₹30 / nut</td>
                        <td style={{ padding: '0.45rem 0.65rem' }}>~₹22 – ₹35 / kg*</td>
                      </tr>
                      <tr style={{ borderTop: '1px solid #e5e7eb' }}>
                        <td style={{ padding: '0.45rem 0.65rem', fontWeight: 700 }}>₹2,500 – ₹4,100</td>
                        <td style={{ padding: '0.45rem 0.65rem' }}>{lang === 'KN' ? 'ಕ್ವಿಂಟಾಲ್ (100 ಕೆ.ಜಿ)' : 'Per Quintal (100 kg)'}</td>
                        <td style={{ padding: '0.45rem 0.65rem' }}>~₹20 – ₹32 / nut</td>
                        <td style={{ padding: '0.45rem 0.65rem', fontWeight: 700 }}>₹25 – ₹41 / kg</td>
                      </tr>
                    </tbody>
                  </table>
                  <div style={{ marginTop: '0.4rem', fontSize: '0.75rem', color: '#3b82f6' }}>
                    {lang === 'KN'
                      ? '*ಸಿಪ್ಪೆ ಸುಲಿದ/ಅರ್ಧ-ಸಿಪ್ಪೆ ತೆಂಗಿನಕಾಯಿ (500–600 ಗ್ರಾಂ) ಸುಮಾರು ₹45–₹55/ಕೆ.ಜಿ ಆಗಬಹುದು.'
                      : '*For semi-husked coconuts (~500–600 g each), ₹30/nut works out to roughly ₹45–₹55/kg.'}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Full Data Table */}
          {loading ? (
            <div className="km-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
              Loading Karnataka Wholesale Market prices...
            </div>
          ) : filtered.length === 0 ? (
            <div className="km-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
              No matching records found for this filter. Switch to <strong>All Crops</strong> or clear the search box.
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="km-card km-desktop-table" style={{ overflowX: 'auto', padding: 0 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.92rem' }}>
                  <thead>
                    <tr
                      style={{
                        backgroundColor: '#f9fafb',
                        textAlign: 'left',
                        borderBottom: '2px solid #e5e7eb',
                      }}
                    >
                      <th style={thStyle}>Date</th>
                      <th style={thStyle}>District / Market</th>
                      <th style={thStyle}>Commodity (Variety)</th>
                      <th style={thStyle}>Min</th>
                      <th style={thStyle}>Modal Rate</th>
                      <th style={thStyle}>Max</th>
                      <th style={thStyle}>Share</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((row) => {
                      const rowMode = getRowUnitMode(row);
                      const isCoconut = isCoconutCommodity(row.commodity);
                      const rowShortUnit = getShortUnitLabel(unit, rowMode, lang);
                      const perUnitRef =
                        unit === 'QUINTAL' && isCoconut
                          ? `${formatPriceValue(row.modal_price, 'KG', rowMode)} ${getShortUnitLabel('KG', rowMode, lang)}`
                          : null;
                      return (
                        <tr key={row.id} className="km-row">
                          <td style={tdStyle}>{row.price_date}</td>
                          <td style={tdStyle}>
                            <div style={{ fontWeight: 600, color: '#111827' }}>{row.market}</div>
                            <div style={{ fontSize: '0.8rem', color: '#6b7280' }}>{row.district}</div>
                          </td>
                          <td style={tdStyle}>
                            <div style={{ fontWeight: 600, color: '#111827' }}>
                              {formatCommodity(row.commodity)}
                            </div>
                            <div style={{ fontSize: '0.8rem', color: '#6b7280' }}>
                              {row.variety} • {row.grade}
                            </div>
                            {isCoconut && (
                              <span
                                style={{
                                  display: 'inline-block',
                                  marginTop: '0.28rem',
                                  fontSize: '0.7rem',
                                  fontWeight: 700,
                                  padding: '0.12rem 0.5rem',
                                  borderRadius: 999,
                                  backgroundColor: rowMode === UNIT_1000_NUTS ? '#fef3c7' : '#e0f2fe',
                                  color: rowMode === UNIT_1000_NUTS ? '#92400e' : '#075985',
                                  border: `1px solid ${rowMode === UNIT_1000_NUTS ? '#fcd34d' : '#7dd3fc'}`,
                                }}
                              >
                                {rowMode === UNIT_1000_NUTS
                                  ? lang === 'KN' ? 'APMC: 1,000 ಕಾಯಿಗೆ' : 'APMC: per 1,000 nuts'
                                  : lang === 'KN' ? 'APMC: 100 ಕೆ.ಜಿ (ಕ್ವಿಂಟಾಲ್)' : 'APMC: per 100 kg (qtl)'}
                              </span>
                            )}
                          </td>
                          <td style={tdStyle}>
                            <div>{formatRowRate(row.min_price, row)}</div>
                            <div style={{ fontSize: '0.72rem', color: '#6b7280' }}>{rowShortUnit}</div>
                          </td>
                          <td style={{ ...tdStyle, fontWeight: 700, color: '#42145f', fontSize: '1.02rem' }}>
                            <div>
                              {formatRowRate(row.modal_price, row)}
                              <span style={{ fontSize: '0.74rem', fontWeight: 600, color: '#6b7280', marginLeft: '0.3rem' }}>
                                {rowShortUnit}
                              </span>
                            </div>
                            {perUnitRef && (
                              <div style={{ fontSize: '0.74rem', fontWeight: 600, color: '#0369a1', marginTop: '0.12rem' }}>
                                ≈ {perUnitRef}
                              </div>
                            )}
                          </td>
                          <td style={tdStyle}>
                            <div>{formatRowRate(row.max_price, row)}</div>
                            <div style={{ fontSize: '0.72rem', color: '#6b7280' }}>{rowShortUnit}</div>
                          </td>
                          <td style={tdStyle}>
                            <button onClick={() => shareOnWhatsApp(row)} className="km-wa-btn">
                              WhatsApp
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile card list */}
              <div className="km-mobile-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {filtered.map((row) => {
                  const rowMode = getRowUnitMode(row);
                  const isCoconut = isCoconutCommodity(row.commodity);
                  const rowShortUnit = getShortUnitLabel(unit, rowMode, lang);
                  const perUnitRef =
                    unit === 'QUINTAL' && isCoconut
                      ? `${formatPriceValue(row.modal_price, 'KG', rowMode)} ${getShortUnitLabel('KG', rowMode, lang)}`
                      : null;
                  return (
                    <div
                      key={row.id}
                      style={{
                        backgroundColor: '#ffffff',
                        border: '1px solid #e5e7eb',
                        borderRadius: 8,
                        padding: '0.9rem 1rem',
                        boxShadow: '0 1px 4px rgba(17,24,39,0.05)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.5rem' }}>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#111827' }}>
                            {formatCommodity(row.commodity)}
                          </div>
                          <div style={{ fontSize: '0.78rem', color: '#6b7280', marginTop: '0.1rem' }}>
                            {row.variety} {row.grade ? `• ${row.grade}` : ''}
                          </div>
                          {isCoconut && (
                            <span
                              style={{
                                display: 'inline-block',
                                marginTop: '0.25rem',
                                fontSize: '0.68rem',
                                fontWeight: 700,
                                padding: '0.1rem 0.45rem',
                                borderRadius: 999,
                                backgroundColor: rowMode === UNIT_1000_NUTS ? '#fef3c7' : '#e0f2fe',
                                color: rowMode === UNIT_1000_NUTS ? '#92400e' : '#075985',
                                border: `1px solid ${rowMode === UNIT_1000_NUTS ? '#fcd34d' : '#7dd3fc'}`,
                              }}
                            >
                              {rowMode === UNIT_1000_NUTS
                                ? lang === 'KN' ? '1,000 ಕಾಯಿಗೆ' : 'Per 1,000 nuts'
                                : lang === 'KN' ? '100 ಕೆ.ಜಿ (ಕ್ವಿಂಟಾಲ್)' : 'Per 100 kg (qtl)'}
                            </span>
                          )}
                        </div>
                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: '1.1rem', color: '#42145f' }}>
                            {formatRowRate(row.modal_price, row)}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#6b7280' }}>
                            {rowShortUnit}
                          </div>
                          {perUnitRef && (
                            <div style={{ fontSize: '0.7rem', fontWeight: 600, color: '#0369a1' }}>
                              ≈ {perUnitRef}
                            </div>
                          )}
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.8rem', color: '#4b5563', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
                        <span>📍 {row.market}</span>
                        <span>🗺 {row.district}</span>
                        <span>📅 {row.price_date}</span>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ fontSize: '0.78rem', color: '#6b7280' }}>
                          Min {formatRowRate(row.min_price, row)} · Max {formatRowRate(row.max_price, row)}
                        </div>
                        <button onClick={() => shareOnWhatsApp(row)} className="km-wa-btn" style={{ fontSize: '0.75rem', padding: '0.3rem 0.7rem' }}>
                          Share
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </main>
      )}

      {/* ===================== VIEW 3: MARKETS DIRECTORY ===================== */}
      {activePage === 'MARKETS' && (
        <main style={{ maxWidth: 1180, margin: '-2.85rem auto 0', padding: '0 1.25rem' }}>
          {/* Toolbar: search + result count + view toggle */}
          <div
            className="km-card km-markets-toolbar"
            style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}
          >
            {/* Search input */}
            <div style={{ flex: 1, minWidth: 200, position: 'relative' }}>
              <input
                type="text"
                className="km-input"
                style={{ width: '100%', paddingRight: '2.4rem' }}
                placeholder={lang === 'KN' ? 'ಮಾರುಕಟ್ಟೆ ಅಥವಾ ಜಿಲ್ಲೆ ಹುಡುಕಿ...' : 'Search by market name or district...'}
                value={marketsSearch}
                onChange={(e) => setMarketsSearch(e.target.value)}
              />
              <svg
                width="16" height="16" viewBox="0 0 24 24" fill="none"
                stroke="#9ca3af" strokeWidth="2.2"
                style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
              >
                <circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" strokeLinecap="round" />
              </svg>
            </div>

            {/* Result count + toggle grouped for mobile */}
            <div className="km-markets-toolbar-right" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexShrink: 0 }}>
              {/* Result count */}
              <div style={{ fontSize: '0.85rem', color: '#6b7280', whiteSpace: 'nowrap' }}>
                {loading ? 'Loading…' : (() => {
                  const q = marketsSearch.toLowerCase().trim();
                  const count = q
                    ? markets.filter(m => m.market.toLowerCase().includes(q) || m.district.toLowerCase().includes(q)).length
                    : markets.length;
                  return `${count} market${count !== 1 ? 's' : ''}`;
                })()}
              </div>

              {/* Card / List toggle */}
              <div style={{
                display: 'flex', borderRadius: 6, border: '1.5px solid #e5e7eb',
                overflow: 'hidden', flexShrink: 0,
              }}>
                <button
                  onClick={() => setMarketsView('CARD')}
                  title="Card view"
                  style={{
                    padding: '0.38rem 0.7rem', border: 'none', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: '0.35rem',
                    fontSize: '0.82rem', fontWeight: 600,
                    backgroundColor: marketsView === 'CARD' ? '#42145f' : '#ffffff',
                    color: marketsView === 'CARD' ? '#ffffff' : '#6b7280',
                    transition: 'background-color 0.15s ease, color 0.15s ease',
                  }}
                >
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
                    <rect x="1" y="1" width="6" height="6" rx="1" />
                    <rect x="9" y="1" width="6" height="6" rx="1" />
                    <rect x="1" y="9" width="6" height="6" rx="1" />
                    <rect x="9" y="9" width="6" height="6" rx="1" />
                  </svg>
                  Cards
                </button>
                <button
                  onClick={() => setMarketsView('LIST')}
                  title="List view"
                  style={{
                    padding: '0.38rem 0.7rem', border: 'none', borderLeft: '1.5px solid #e5e7eb',
                    cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.35rem',
                    fontSize: '0.82rem', fontWeight: 600,
                    backgroundColor: marketsView === 'LIST' ? '#42145f' : '#ffffff',
                    color: marketsView === 'LIST' ? '#ffffff' : '#6b7280',
                    transition: 'background-color 0.15s ease, color 0.15s ease',
                  }}
                >
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
                    <rect x="1" y="2" width="14" height="2" rx="1" />
                    <rect x="1" y="7" width="14" height="2" rx="1" />
                    <rect x="1" y="12" width="14" height="2" rx="1" />
                  </svg>
                  List
                </button>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="km-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
              {lang === 'KN' ? 'ಮಾರುಕಟ್ಟೆ ಮಾಹಿತಿ ಲೋಡ್ ಆಗುತ್ತಿದೆ...' : 'Loading markets directory...'}
            </div>
          ) : (() => {
            const q = marketsSearch.toLowerCase().trim();
            const filteredMarkets = q
              ? markets.filter(m => m.market.toLowerCase().includes(q) || m.district.toLowerCase().includes(q))
              : markets;

            if (filteredMarkets.length === 0) {
              return (
                <div className="km-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
                  {lang === 'KN' ? 'ಯಾವುದೇ ಮಾರುಕಟ್ಟೆ ಕಂಡುಬಂದಿಲ್ಲ.' : 'No markets found for that search.'}
                </div>
              );
            }

            const viewPricesBtn = (m) => (
              <button
                onClick={() => {
                  setSearch(m.market);
                  setCategory('ALL');
                  setDistrict('ALL');
                  navigate('RATES');
                }}
                style={{
                  background: 'none', border: 'none',
                  color: '#42145f', fontWeight: 700, fontSize: '0.82rem',
                  cursor: 'pointer', padding: 0, whiteSpace: 'nowrap',
                }}
              >
                {lang === 'KN' ? 'ದರ ನೋಡಿ →' : 'View Prices →'}
              </button>
            );

            // Group by district for card view
            const byDistrict = filteredMarkets.reduce((acc, m) => {
              (acc[m.district] = acc[m.district] || []).push(m);
              return acc;
            }, {});

            const districtEntries = Object.entries(byDistrict).sort(([a], [b]) => a.localeCompare(b));

            /* ── CARD VIEW ── */
            if (marketsView === 'CARD') {
              return districtEntries.map(([distName, distMarkets]) => (
                <div key={distName} style={{ marginBottom: '1.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.75rem' }}>
                    <span style={{
                      fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.07em',
                      textTransform: 'uppercase', color: '#42145f',
                      backgroundColor: '#f3e8ff', padding: '0.2rem 0.65rem', borderRadius: 999,
                    }}>
                      {distName}
                    </span>
                    <span style={{ fontSize: '0.78rem', color: '#9ca3af' }}>
                      {distMarkets.length} market{distMarkets.length !== 1 ? 's' : ''}
                    </span>
                  </div>

                  <div className="km-markets-grid">
                    {distMarkets.map((m) => (
                      <div key={`${m.district}|${m.market}`} className="km-market-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '0.97rem', color: '#111827' }}>{m.market}</div>
                            <div style={{ fontSize: '0.78rem', color: '#6b7280', marginTop: '0.1rem' }}>
                              {m.market_type || 'Primary Wholesale Market (APMC)'}
                            </div>
                          </div>
                          {m.last_auction_date && (
                            <span style={{
                              fontSize: '0.7rem', fontWeight: 600, color: '#16a34a',
                              backgroundColor: '#dcfce7', padding: '0.18rem 0.55rem',
                              borderRadius: 999, whiteSpace: 'nowrap', flexShrink: 0,
                            }}>
                              {m.last_auction_date}
                            </span>
                          )}
                        </div>

                        {m.commodities && m.commodities.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', marginTop: '0.65rem' }}>
                            {m.commodities.slice(0, 5).map((c) => (
                              <span key={c} style={{
                                fontSize: '0.72rem', backgroundColor: '#f3f4f6',
                                color: '#374151', padding: '0.15rem 0.5rem',
                                borderRadius: 999, border: '1px solid #e5e7eb',
                              }}>{c}</span>
                            ))}
                            {m.commodities.length > 5 && (
                              <span style={{ fontSize: '0.72rem', color: '#6b7280', padding: '0.15rem 0.4rem' }}>
                                +{m.commodities.length - 5} more
                              </span>
                            )}
                          </div>
                        )}

                        <div style={{
                          marginTop: '0.9rem', paddingTop: '0.7rem',
                          borderTop: '1px solid #f1f5f9',
                          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        }}>
                          <span style={{ fontSize: '0.78rem', color: '#6b7280' }}>
                            {m.commodities ? `${m.commodities.length} commodit${m.commodities.length !== 1 ? 'ies' : 'y'}` : ''}
                          </span>
                          {viewPricesBtn(m)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ));
            }

            /* ── LIST VIEW ── */
            return (
              <div className="km-card" style={{ padding: 0, overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#f9fafb', borderBottom: '2px solid #e5e7eb', textAlign: 'left' }}>
                      <th style={thStyle} className="km-markets-list-num">#</th>
                      <th style={thStyle}>{lang === 'KN' ? 'ಮಾರುಕಟ್ಟೆ' : 'Market'}</th>
                      <th style={thStyle}>{lang === 'KN' ? 'ಜಿಲ್ಲೆ' : 'District'}</th>
                      <th style={thStyle} className="km-markets-list-commodities">{lang === 'KN' ? 'ಬೆಳೆಗಳು' : 'Commodities'}</th>
                      <th style={thStyle} className="km-markets-list-date">{lang === 'KN' ? 'ಇತ್ತೀಚಿನ ಹರಾಜು' : 'Last Auction'}</th>
                      <th style={thStyle}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMarkets.map((m, idx) => (
                      <tr key={`${m.district}|${m.market}`} className="km-row">
                        <td style={{ ...tdStyle, color: '#9ca3af', fontSize: '0.8rem', width: 40 }} className="km-markets-list-num">{idx + 1}</td>
                        <td style={tdStyle}>
                          <div style={{ fontWeight: 600, color: '#111827' }}>{m.market}</div>
                          <div style={{ fontSize: '0.76rem', color: '#6b7280', marginTop: '0.1rem' }}>
                            {m.market_type || 'APMC'}
                          </div>
                          {/* Show date inline on mobile when the date column is hidden */}
                          {m.last_auction_date && (
                            <div className="km-markets-date-inline" style={{ fontSize: '0.72rem', color: '#16a34a', fontWeight: 600, marginTop: '0.15rem' }}>
                              {m.last_auction_date}
                            </div>
                          )}
                        </td>
                        <td style={tdStyle}>
                          <span style={{
                            fontSize: '0.78rem', fontWeight: 600, color: '#42145f',
                            backgroundColor: '#f3e8ff', padding: '0.18rem 0.6rem', borderRadius: 999,
                          }}>
                            {m.district}
                          </span>
                        </td>
                        <td style={{ ...tdStyle, maxWidth: 260 }} className="km-markets-list-commodities">
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
                            {(m.commodities || []).slice(0, 4).map((c) => (
                              <span key={c} style={{
                                fontSize: '0.7rem', backgroundColor: '#f3f4f6',
                                color: '#374151', padding: '0.12rem 0.45rem',
                                borderRadius: 999, border: '1px solid #e5e7eb',
                              }}>{c}</span>
                            ))}
                            {(m.commodities || []).length > 4 && (
                              <span style={{ fontSize: '0.7rem', color: '#6b7280', padding: '0.12rem 0.3rem' }}>
                                +{m.commodities.length - 4} more
                              </span>
                            )}
                          </div>
                        </td>
                        <td style={tdStyle} className="km-markets-list-date">
                          {m.last_auction_date ? (
                            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#16a34a' }}>
                              {m.last_auction_date}
                            </span>
                          ) : (
                            <span style={{ fontSize: '0.8rem', color: '#9ca3af' }}>—</span>
                          )}
                        </td>
                        <td style={{ ...tdStyle, textAlign: 'right' }}>
                          {viewPricesBtn(m)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })()}
        </main>
      )}

      {/* ===================== VIEW 4: PRICE TRENDS ===================== */}
      {activePage === 'TRENDS' && (
        <main style={{ maxWidth: 1180, margin: '-2.85rem auto 0', padding: '0 1.25rem' }}>
          {/* Controls card */}
          <div className="km-card" style={{ marginBottom: '1.25rem' }}>
            <div className="km-trends-controls">
              {/* Crop selector */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', flex: '2 1 200px' }}>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#42145f', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  {lang === 'KN' ? 'ಬೆಳೆ ಆಯ್ಕೆ' : 'Commodity'}
                </label>
                <select
                  className="km-input"
                  value={trendCrop}
                  onChange={(e) => setTrendCrop(e.target.value)}
                >
                  {['Coconut', 'Copra', 'Arecanut', 'Banana'].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                  {allCropNames.filter(c => !['Coconut', 'Copra', 'Arecanut', 'Banana'].includes(c)).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              {/* District filter */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', flex: '2 1 180px' }}>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#42145f', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  {lang === 'KN' ? 'ಜಿಲ್ಲೆ' : 'District'}
                </label>
                <select
                  className="km-input"
                  value={trendDistrict}
                  onChange={(e) => setTrendDistrict(e.target.value)}
                >
                  {districts.map((d) => (
                    <option key={d} value={d}>
                      {d === 'ALL' ? (lang === 'KN' ? 'ಎಲ್ಲಾ ಜಿಲ್ಲೆಗಳು' : 'All Districts') : d}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Chart card */}
          <div className="km-card">
            {trendLoading ? (
              <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#6b7280' }}>
                {lang === 'KN' ? 'ದರ ಇತಿಹಾಸ ಲೋಡ್ ಆಗುತ್ತಿದೆ...' : `Loading price history for ${trendCrop}…`}
              </div>
            ) : (
              <>
                {/* Chart header */}
                <div className="km-trends-chart-header">
                  <div>
                    <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#1f2937' }}>
                      {lang === 'KN' ? `${trendCrop} — ಬೆಲೆ ಪ್ರವೃತ್ತಿ` : `${trendCrop} — Price Trend`}
                    </h2>
                    <div style={{ fontSize: '0.8rem', color: '#6b7280', marginTop: '0.1rem' }}>
                      {trendDistrict === 'ALL'
                        ? lang === 'KN' ? 'ಎಲ್ಲಾ ಕರ್ನಾಟಕ ಜಿಲ್ಲೆಗಳ ಸರಾಸರಿ' : 'Karnataka-wide average across all reporting APMCs'
                        : `${trendDistrict} ${lang === 'KN' ? 'ಜಿಲ್ಲೆ' : 'District'}`}
                      {' · '}
                      {getFullUnitLabel(unit, trendResult.unitMode, lang)}
                      {trendData.length > 0 && ` · ${lang === 'KN' ? 'ಕಳೆದ 7 ದಿನಗಳು' : 'Last 7 days'} (${trendData.length} ${lang === 'KN' ? 'ದಿನಗಳ ದತ್ತಾಂಶ' : 'auction dates'})`}
                    </div>
                    {trendResult.excludedCount > 0 && (
                      <div style={{ fontSize: '0.75rem', color: '#1d4ed8', marginTop: '0.2rem', fontWeight: 600 }}>
                        {trendResult.unitMode === UNIT_1000_NUTS
                          ? lang === 'KN'
                            ? `ಸೂಚನೆ: ${trendResult.excludedCount} ತೂಕ-ಆಧಾರಿತ (ಕ್ವಿಂಟಾಲ್) ದಾಖಲೆಗಳನ್ನು ಈ 1,000 ಕಾಯಿಗಳ ಸರಾಸರಿಯಿಂದ ಹೊರಗಿಡಲಾಗಿದೆ.`
                            : `Note: ${trendResult.excludedCount} weight-based (/ Quintal) record${trendResult.excludedCount > 1 ? 's were' : ' was'} excluded from this per-1,000-nuts average.`
                          : lang === 'KN'
                          ? `ಸೂಚನೆ: ${trendResult.excludedCount} 1,000 ಕಾಯಿ ದರದ ದಾಖಲೆಗಳನ್ನು ಈ ಕ್ವಿಂಟಾಲ್ ಸರಾಸರಿಯಿಂದ ಹೊರಗಿಡಲಾಗಿದೆ.`
                          : `Note: ${trendResult.excludedCount} per-1,000-nuts record${trendResult.excludedCount > 1 ? 's were' : ' was'} excluded from this per-Quintal average.`}
                      </div>
                    )}
                  </div>
                  {trendData.length > 1 && (() => {
                    const first = trendData[0].avgModal;
                    const last  = trendData[trendData.length - 1].avgModal;
                    const pct   = (((last - first) / first) * 100).toFixed(1);
                    const up    = last >= first;
                    return (
                      <span style={{
                        fontSize: '0.85rem', fontWeight: 700,
                        color: up ? '#16a34a' : '#dc2626',
                        backgroundColor: up ? '#dcfce7' : '#fee2e2',
                        padding: '0.25rem 0.75rem', borderRadius: 999,
                      }}>
                        {up ? '▲' : '▼'} {Math.abs(pct)}%
                        <span style={{ fontSize: '0.72rem', fontWeight: 500, marginLeft: '0.3rem' }}>
                          {lang === 'KN' ? 'ಅವಧಿಯಲ್ಲಿ' : 'over period'}
                        </span>
                      </span>
                    );
                  })()}
                </div>

                <PriceTrendChart
                  data={trendData}
                  unit={unit}
                  unitMode={trendResult.unitMode}
                  lang={lang}
                  cropLabel={trendCrop}
                />
              </>
            )}
          </div>

          {/* Quick-switch crop chips */}
          <div style={{ marginTop: '1.25rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: '0.8rem', color: '#6b7280', marginRight: '0.25rem' }}>
              {lang === 'KN' ? 'ಇನ್ನೊಂದು ಬೆಳೆ:' : 'Quick switch:'}
            </span>
            {['Coconut', 'Copra', 'Arecanut', 'Banana'].map((c) => (
              <button
                key={c}
                onClick={() => setTrendCrop(c)}
                className={`km-pill ${trendCrop === c ? 'km-pill-active' : ''}`}
                style={{ fontSize: '0.82rem', padding: '0.32rem 0.9rem' }}
              >
                {lang === 'KN' ? (KANNADA_CROPS[c.toLowerCase()]?.split(' ')[0] || c) : c}
              </button>
            ))}
          </div>

          {/* Contextual Subsidies Cross-Link */}
          <div
            className="km-card"
            style={{
              marginTop: '1.25rem',
              backgroundColor: '#faf7fc',
              border: '1px solid #dfd0ec',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem',
            }}
          >
            <div style={{ fontSize: '0.9rem', color: '#374151' }}>
              <strong style={{ color: '#42145f' }}>
                {lang === 'KN' ? 'ಕೃಷಿ ಸಹಾಯಧನ ಹುಡುಕುತ್ತಿದ್ದೀರಾ?' : 'Looking for Karnataka farm subsidies?'}
              </strong>{' '}
              {lang === 'KN'
                ? 'ಹನಿ ನೀರಾವರಿ (90%), ಕೃಷಿ ಹೊಂಡ, ಸೋಲಾರ್ ಪಂಪ್ ಮತ್ತು ಶೂನ್ಯ ಬಡ್ಡಿ ಬೆಳೆ ಸಾಲದ ವಿವರ ನೋಡಿ.'
                : 'Check drip irrigation (up to 90%), Krishi Honda farm ponds, solar pumps, and 0% crop loans.'}
            </div>
            <button
              onClick={() => navigate('SCHEMES')}
              className="km-primary-btn"
              style={{ fontSize: '0.84rem', padding: '0.45rem 0.9rem' }}
            >
              {lang === 'KN' ? 'ಯೋಜನೆಗಳನ್ನು ನೋಡಿ →' : 'Explore Govt Schemes →'}
            </button>
          </div>
        </main>
      )}

      {/* ===================== VIEW 5: GOVT SCHEMES & SUBSIDIES ===================== */}
      {activePage === 'SCHEMES' && (
        <main style={{ maxWidth: 1180, margin: '-2.85rem auto 0', padding: '0 1.25rem' }}>
          <SubsidiesHub lang={lang} />
        </main>
      )}

      {/* ===================== VIEW 6: FARMER GUIDES ===================== */}
      {activePage === 'GUIDES' && (
        <main style={{ maxWidth: 1180, margin: '-2.85rem auto 0', padding: '0 1.25rem' }}>
          <FarmerGuides lang={lang} onNavigate={navigate} />
        </main>
      )}

      {/* ===================== VIEW 6B: BOREWELL COST CALCULATOR ===================== */}
      {activePage === 'BOREWELL' && (
        <main style={{ maxWidth: 1180, margin: '-2.85rem auto 0', padding: '0 1.25rem' }}>
          <BorewellCalculator lang={lang} onNavigate={navigate} />
        </main>
      )}

      {/* ===================== VIEW 7: AI ASSISTANT ===================== */}
      {activePage === 'ASSISTANT' && (
        <main style={{ maxWidth: 1180, margin: '-2.85rem auto 0', padding: '0 1.25rem' }}>
          <MandiAssistant
            lang={lang}
            unit={unit}
            onNavigate={(page) => navigate(page)}
            onToggleLang={() => setLang((l) => (l === 'KN' ? 'EN' : 'KN'))}
            onToggleUnit={() => setUnit((u) => (u === 'KG' ? 'QUINTAL' : 'KG'))}
          />
        </main>
      )}

      {/* ===================== VIEW 8: BUY — DGS FARMVILLE ===================== */}
      {activePage === 'BUY' && (
        <main style={{ maxWidth: 1180, margin: '-2.85rem auto 0', padding: '0 1.25rem' }}>
          <BuyFarmProduce lang={lang} unit={unit} prices={prices} />
        </main>
      )}

      {/* ===================== VIEW 9: FARMLAND ===================== */}
      {activePage === 'FARMLAND' && (
        <main style={{ maxWidth: 1180, margin: '-2.85rem auto 0', padding: '0 1.25rem' }}>
          <BuyFarmland lang={lang} />
        </main>
      )}

      {/* ===================== VIEW 10: LEGAL & INFO PAGES ===================== */}
      {['ABOUT', 'CONTACT', 'PRIVACY', 'DISCLAIMER'].includes(activePage) && (
        <main style={{ maxWidth: 1180, margin: '-2.85rem auto 0', padding: '0 1.25rem' }}>
          <LegalPages page={activePage} lang={lang} onNavigate={navigate} />
        </main>
      )}

      {/* Site Footer */}
      <footer className="km-footer" style={{ marginTop: 'auto' }}>
        <div className="km-footer-grid">
          {/* Column 1: Brand & Sync Status */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.75rem' }}>
              <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                <rect x="2" y="14" width="10" height="10" rx="2" fill="#e9d8fd" />
                <rect x="14" y="14" width="10" height="10" rx="2" fill="#f43f5e" />
                <rect x="8" y="3" width="10" height="10" rx="2" fill="#c084fc" />
              </svg>
              <span style={{ fontWeight: 700, fontSize: '1.12rem', color: '#ffffff' }}>
                {lang === 'KN' ? 'ಕರ್ನಾಟಕ ಮಂಡಿ' : 'Karnataka Wholesale Market'}
              </span>
            </div>

            <p style={{ margin: '0 0 0.9rem', lineHeight: 1.6, color: '#e9d8fd' }}>
              {lang === 'KN'
                ? 'ಕರ್ನಾಟಕದ ಪ್ರಮುಖ APMC ಮಾರುಕಟ್ಟೆಗಳ ತೆಂಗಿನಕಾಯಿ, ಕೊಬ್ಬರಿ, ಅಡಿಕೆ, ಬಾಳೆಹಣ್ಣು ಮತ್ತು ತರಕಾರಿಗಳ ದೈನಂದಿನ ಹರಾಜು ದರಗಳ ಮಾಹಿತಿ ತಾಣ.'
                : 'Current daily prices of Coconut, Copra, Arecanut, Banana, and major vegetables from wholesale markets (mandis) across Karnataka.'}
            </p>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                padding: '0.35rem 0.75rem',
                borderRadius: 999,
                fontSize: '0.78rem',
                color: '#86efac',
                fontWeight: 600,
              }}
            >
              <span>●</span>
              <span>
                {lang === 'KN'
                  ? `ಇತ್ತೀಚಿನ ದತ್ತಾಂಶ: ${latestDate}`
                  : `Latest Synced Auction: ${latestDate}`}
              </span>
            </div>

            {/* Social Media Links */}
            <div style={{ marginTop: '1rem' }}>
              <div
                style={{
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  color: '#d8b4fe',
                  marginBottom: '0.1rem',
                }}
              >
                {lang === 'KN' ? 'ನಮ್ಮನ್ನು ಅನುಸರಿಸಿ' : 'Follow Us'}
              </div>
              <div className="km-social-row" style={{ marginTop: '0.45rem' }}>
                <a
                  href="https://www.youtube.com/@Superinfos6"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="km-social-link km-social-yt"
                  aria-label="YouTube - @Superinfos6"
                  title="YouTube (@Superinfos6)"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                  </svg>
                  <span>YouTube</span>
                </a>
                <a
                  href="https://www.instagram.com/superinfos6"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="km-social-link km-social-ig"
                  aria-label="Instagram - superinfos6"
                  title="Instagram (@superinfos6)"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                  </svg>
                  <span>Instagram</span>
                </a>
                <a
                  href="https://www.facebook.com/superinfos6"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="km-social-link km-social-fb"
                  aria-label="Facebook - superinfos6"
                  title="Facebook (superinfos6)"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M22.675 0h-21.35C.597 0 0 .597 0 1.325v21.351C0 23.403.597 24 1.325 24H12.82v-9.294H9.692v-3.622h3.128V8.413c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12V24h6.116c.73 0 1.323-.597 1.323-1.324V1.325C24 .597 23.403 0 22.675 0z" />
                  </svg>
                  <span>Facebook</span>
                </a>
              </div>
            </div>
          </div>

          {/* Column 2: Quick Navigation (Crawlable Links) */}
          <div>
            <h3 className="km-footer-heading">
              {lang === 'KN' ? 'ತ್ವರಿತ ಸಂಪರ್ಕಗಳು' : 'Quick Links'}
            </h3>
            <a
              href="/"
              onClick={(e) => { e.preventDefault(); navigateFromFooter('DASHBOARD'); }}
              className="km-footer-link"
              style={{ textDecoration: 'none' }}
            >
              {lang === 'KN' ? 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ (Dashboard)' : 'Dashboard Overview'}
            </a>
            <a
              href="/rates"
              onClick={(e) => { e.preventDefault(); navigateFromFooter('RATES', 'ALL'); }}
              className="km-footer-link"
              style={{ textDecoration: 'none' }}
            >
              {lang === 'KN' ? 'ಎಲ್ಲಾ ಮಾರುಕಟ್ಟೆ ದರಗಳು' : 'All Live Mandi Rates'}
            </a>
            <a
              href="/markets"
              onClick={(e) => { e.preventDefault(); navigateFromFooter('MARKETS'); }}
              className="km-footer-link"
              style={{ textDecoration: 'none' }}
            >
              {lang === 'KN' ? 'ಮಾರುಕಟ್ಟೆ ಡೈರೆಕ್ಟರಿ' : 'Markets Directory'}
            </a>
            <a
              href="/schemes"
              onClick={(e) => { e.preventDefault(); navigateFromFooter('SCHEMES'); }}
              className="km-footer-link"
              style={{ color: '#fde68a', fontWeight: 700, textDecoration: 'none' }}
            >
              {lang === 'KN' ? 'ಸರ್ಕಾರಿ ಕೃಷಿ ಸಹಾಯಧನ ಯೋಜನೆಗಳು 🏛️' : 'Govt Farm Subsidies & Schemes 🏛️'}
            </a>
            <a
              href="/guides"
              onClick={(e) => { e.preventDefault(); navigateFromFooter('GUIDES'); }}
              className="km-footer-link"
              style={{ textDecoration: 'none' }}
            >
              {lang === 'KN' ? 'ರೈತರ ಮಾರ್ಗದರ್ಶಿ (Farmer Guides) 📘' : 'Farmer Guides & Market Insights 📘'}
            </a>
            <a
              href="/borewell-calculator"
              onClick={(e) => { e.preventDefault(); navigateFromFooter('BOREWELL'); }}
              className="km-footer-link"
              style={{ color: '#bae6fd', fontWeight: 700, textDecoration: 'none' }}
            >
              {lang === 'KN' ? 'ಬೋರ್‌ವೆಲ್ ವೆಚ್ಚ ಲೆಕ್ಕಾಚಾರ (2027) 🛠️' : 'Borewell Cost Calculator (2027) 🛠️'}
            </a>
            <a
              href="/assistant"
              onClick={(e) => { e.preventDefault(); navigateFromFooter('ASSISTANT'); }}
              className="km-footer-link"
              style={{ color: '#f5d0fe', fontWeight: 700, textDecoration: 'none' }}
            >
              {lang === 'KN' ? 'ಮಂಡಿ ಸಹಾಯಕ (AI ಸಹಾಯಕ) 🌾' : 'Mandi Sahayaka (AI Assistant) 🌾'}
            </a>
            <a
              href="/buy"
              onClick={(e) => { e.preventDefault(); navigateFromFooter('BUY'); }}
              className="km-footer-link"
              style={{ color: '#86efac', fontWeight: 700, textDecoration: 'none' }}
            >
              {lang === 'KN' ? 'DGS FarmVille ನಿಂದ ಖರೀದಿಸಿ 🌾' : 'Buy from DGS FarmVille 🌾'}
            </a>
            <a
              href="/farmland"
              onClick={(e) => { e.preventDefault(); navigateFromFooter('FARMLAND'); }}
              className="km-footer-link"
              style={{ color: '#6ee7b7', fontWeight: 700, textDecoration: 'none' }}
            >
              {lang === 'KN' ? 'ನಿರ್ವಹಿತ ಕೃಷಿ ಭೂಮಿ (ಗೂಳೂರು, ತುಮಕೂರು) 🌱' : 'Managed Farmland (Gulur, Tumkur) 🌱'}
            </a>
          </div>

          {/* Column 3: Official data.gov.in Attribution & Disclaimer */}
          <div>
            <h3 className="km-footer-heading">
              {lang === 'KN' ? 'ದತ್ತಾಂಶ ಮೂಲ (Data Source)' : 'Official Data Source'}
            </h3>
            <div className="km-source-box">
              <div style={{ color: '#ffffff', fontWeight: 600, marginBottom: '0.35rem' }}>
                {lang === 'KN'
                  ? 'ಓಪನ್ ಗವರ್ನಮೆಂಟ್ ಡೇಟಾ (OGD) ಪ್ಲಾಟ್‌ಫಾರ್ಮ್ ಇಂಡಿಯಾ — data.gov.in'
                  : 'Open Government Data (OGD) Platform India — data.gov.in'}
              </div>
              <p style={{ margin: '0 0 0.6rem', fontSize: '0.83rem', color: '#e9d8fd' }}>
                {lang === 'KN'
                  ? 'ಈ ವೆಬ್‌ಸೈಟ್‌ನಲ್ಲಿರುವ ಮಾರುಕಟ್ಟೆ ದರಗಳನ್ನು ಭಾರತ ಸರ್ಕಾರದ ಕೃಷಿ ಮತ್ತು ರೈತರ ಕಲ್ಯಾಣ ಸಚಿವಾಲಯದ (Agmarknet / DMI) data.gov.in API ಮೂಲಕ ಪಡೆಯಲಾಗಿದೆ.'
                  : 'Market prices are sourced via the official data.gov.in API published by Agmarknet (Directorate of Marketing & Inspection, Ministry of Agriculture & Farmers Welfare, Govt. of India).'}
              </p>
              <a
                href="https://data.gov.in"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  color: '#c084fc',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  textDecoration: 'underline',
                  textUnderlineOffset: 3,
                }}
              >
                {lang === 'KN' ? 'data.gov.in ಪೋರ್ಟಲ್ ತೆರೆಯಿರಿ ↗' : 'Visit data.gov.in Portal ↗'}
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Legal Links, Copyright & Disclaimer Strip */}
        <div className="km-footer-bottom">
          <div
            style={{
              maxWidth: 1180,
              margin: '0 auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
            }}
          >
            {/* AdSense-Required Policy & Info Links */}
            <nav
              aria-label="Legal and Information Links"
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '1.15rem',
                paddingBottom: '0.65rem',
                borderBottom: '1px solid rgba(255, 255, 255, 0.12)',
                fontSize: '0.84rem',
              }}
            >
              {[
                { id: 'ABOUT', href: '/about', label: lang === 'KN' ? 'ನಮ್ಮ ಬಗ್ಗೆ (About Us)' : 'About Us' },
                { id: 'CONTACT', href: '/contact', label: lang === 'KN' ? 'ಸಂಪರ್ಕಿಸಿ (Contact Us)' : 'Contact Us' },
                { id: 'PRIVACY', href: '/privacy', label: lang === 'KN' ? 'ಗೌಪ್ಯತಾ ನೀತಿ (Privacy Policy)' : 'Privacy Policy' },
                { id: 'DISCLAIMER', href: '/disclaimer', label: lang === 'KN' ? 'ಹಕ್ಕುತ್ಯಾಗ (APMC Data Disclaimer)' : 'APMC Data Disclaimer' },
              ].map((item) => (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={(e) => handleNavLinkClick(e, item.id)}
                  style={{
                    color: activePage === item.id ? '#ffffff' : '#e9d8fd',
                    fontWeight: activePage === item.id ? 700 : 500,
                    textDecoration: 'underline',
                    textUnderlineOffset: 3,
                  }}
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.75rem',
              }}
            >
              <div>
                © {new Date().getFullYear()}{' '}
                {lang === 'KN' ? 'ಕರ್ನಾಟಕ ಮಂಡಿ (Karnataka Mandi)' : 'Karnataka Wholesale Market'}.{' '}
                {lang === 'KN'
                  ? 'ದತ್ತಾಂಶ ಕೃಪೆ: data.gov.in (OGD India).'
                  : 'Data courtesy of data.gov.in (OGD India).'}
              </div>
              <div style={{ opacity: 0.85 }}>
                {lang === 'KN'
                  ? 'ಸೂಚನೆ: ದರಗಳು ಪ್ರತಿ ಕ್ವಿಂಟಾಲ್‌ಗೆ (100 ಕೆ.ಜಿ) ಸೂಚ್ಯಂಕವಾಗಿವೆ (ತೆಂಗಿನಕಾಯಿ/ಎಳನೀರು ಹೆಚ್ಚಿನ ಮಂಡಿಗಳಲ್ಲಿ 1,000 ಕಾಯಿಗೆ); ವ್ಯಾಪಾರಕ್ಕೂ ಮುನ್ನ ಸ್ಥಳೀಯ APMC ದರವನ್ನು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.'
                  : 'Note: Indicative APMC auction figures per Quintal (100 kg); Coconut/Tender Coconut rates are often quoted per 1,000 nuts — verify at local mandi yards before trading.'}
              </div>
            </div>
          </div>
        </div>
      </footer>

      {/* Floating Ask Mandi AI Button (hidden while on /assistant) */}
      {activePage !== 'ASSISTANT' && (
        <button
          type="button"
          onClick={() => navigate('ASSISTANT')}
          aria-label="Open Mandi Sahayaka AI Assistant"
          style={{
            position: 'fixed',
            right: '1rem',
            bottom: '1rem',
            zIndex: 40,
            backgroundColor: '#42145f',
            color: '#ffffff',
            border: '2px solid #f3e8ff',
            borderRadius: 999,
            padding: '0.68rem 1rem',
            fontSize: '0.86rem',
            fontWeight: 700,
            boxShadow: '0 6px 18px rgba(40, 10, 59, 0.35)',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
          }}
        >
          <span aria-hidden="true">🌾</span>
          <span>{lang === 'KN' ? 'ಮಂಡಿ AI' : 'Ask Mandi AI'}</span>
        </button>
      )}
    </div>
  );
}

const thStyle = {
  padding: '0.85rem 1rem',
  whiteSpace: 'nowrap',
  color: '#42145f',
  fontWeight: 700,
  fontSize: '0.86rem',
};

const tdStyle = {
  padding: '0.85rem 1rem',
  verticalAlign: 'middle',
};