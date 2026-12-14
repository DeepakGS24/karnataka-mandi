import { useEffect, useMemo, useState } from 'react';
import { supabase } from './supabaseClient';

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

export default function App() {
  const [activePage, setActivePage] = useState('DASHBOARD'); // 'DASHBOARD' | 'RATES'
  const [selectedChartCrop, setSelectedChartCrop] = useState('COCONUT');
  const [prices, setPrices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [unit, setUnit] = useState('QUINTAL'); // 'QUINTAL' | 'KG'
  const [lang, setLang] = useState('EN'); // 'EN' | 'KN'
  const [category, setCategory] = useState('ALL');
  const [district, setDistrict] = useState('ALL');
  const [search, setSearch] = useState('');

  useEffect(() => {
    async function loadPrices() {
      const { data, error } = await supabase
        .from('mandi_prices')
        .select('*')
        .order('price_date', { ascending: false })
        .limit(1000);

      if (!error && data) {
        setPrices(data);
      }
      setLoading(false);
    }
    loadPrices();
  }, []);

  const districts = useMemo(() => {
    const unique = Array.from(new Set(prices.map((p) => p.district))).sort();
    return ['ALL', ...unique];
  }, [prices]);

  const latestDate = useMemo(() => {
    if (prices.length === 0) return '—';
    return prices[0].price_date;
  }, [prices]);

  const formatRate = (amount) => {
    if (amount === null || amount === undefined || Number.isNaN(Number(amount))) return '—';
    const val = unit === 'KG' ? Number(amount) / 100 : Number(amount);
    return `₹${val.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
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
          avgModal: null,
          minPrice: null,
          maxPrice: null,
          topRow: null,
          marketRows: [],
          date: null,
        };
      }

      const cropDate = matching[0].price_date;
      const latestRows = matching
        .filter((r) => r.price_date === cropDate)
        .sort((a, b) => Number(b.modal_price) - Number(a.modal_price));

      const totalModal = latestRows.reduce((sum, r) => sum + Number(r.modal_price), 0);
      const avgModal = Math.round(totalModal / latestRows.length);
      const minPrice = Math.min(...latestRows.map((r) => Number(r.min_price)));
      const maxPrice = Math.max(...latestRows.map((r) => Number(r.max_price)));

      return {
        ...cfg,
        hasData: true,
        avgModal,
        minPrice,
        maxPrice,
        topRow: latestRows[0],
        marketRows: latestRows,
        date: cropDate,
      };
    });
  }, [prices]);

  const activeChartSummary = useMemo(() => {
    return cropSummaries.find((c) => c.id === selectedChartCrop) || cropSummaries[0];
  }, [cropSummaries, selectedChartCrop]);

  const filtered = useMemo(() => {
    return prices.filter((row) => {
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
  }, [prices, category, district, search]);

  const handleHeaderSearch = (value) => {
    setSearch(value);
    if (value.trim() !== '' && activePage !== 'RATES') {
      setCategory('ALL');
      setActivePage('RATES');
    }
  };

  const openCategoryTab = (catId) => {
    setSearch('');
    setDistrict('ALL');
    setCategory(catId);
    setActivePage('RATES');
  };

  const navigateFromFooter = (page, cat = 'ALL') => {
    setSearch('');
    setDistrict('ALL');
    setCategory(cat);
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCropInRates = (cropCfg) => {
    setCategory('ALL');
    setDistrict('ALL');
    setSearch(cropCfg.searchQuery);
    setActivePage('RATES');
  };

  const shareOnWhatsApp = (row) => {
    const unitLabel = unit === 'KG' ? '/ kg' : '/ quintal';
    const text = [
      `*Karnataka Mandi Rate (${row.price_date})*`,
      `Market: ${row.market} (${row.district})`,
      `Crop: ${row.commodity} (${row.variety})`,
      `Modal Rate: *${formatRate(row.modal_price)} ${unitLabel}*`,
      `Range: ${formatRate(row.min_price)} – ${formatRate(row.max_price)}`,
    ].join('\n');

    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const shareDashboardSummary = () => {
    const unitLabel = unit === 'KG' ? '/ kg' : '/ quintal';
    const lines = [`*Karnataka Key Commodity Rates (${latestDate})*`];
    cropSummaries.forEach((c) => {
      if (c.hasData) {
        lines.push(
          `• *${c.titleEn}*: ${formatRate(c.avgModal)} ${unitLabel} (Top: ${c.topRow.market} ${formatRate(c.topRow.modal_price)})`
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
            >
              {unit === 'QUINTAL' ? '₹ / Quintal (100 kg)' : '₹ / Kg'} ⇄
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
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
          }}
        >
          {/* Left: Brand Emblem + Inline Menu Items */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.75rem', flexWrap: 'wrap' }}>
            <div
              onClick={() => setActivePage('DASHBOARD')}
              style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', cursor: 'pointer' }}
            >
              <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                <rect x="2" y="14" width="10" height="10" rx="2" fill="#e9d8fd" />
                <rect x="14" y="14" width="10" height="10" rx="2" fill="#f43f5e" />
                <rect x="8" y="3" width="10" height="10" rx="2" fill="#c084fc" />
              </svg>
              <span style={{ fontWeight: 700, fontSize: '1.2rem', color: '#ffffff', letterSpacing: '-0.01em' }}>
                {lang === 'KN' ? 'ಕರ್ನಾಟಕ ಮಂಡಿ' : 'Karnataka Mandi'}
              </span>
            </div>

            {/* Inline Navigation Links */}
            <nav className="km-inline-nav" aria-label="Primary Navigation">
              <button
                onClick={() => setActivePage('DASHBOARD')}
                className={`km-inline-link ${activePage === 'DASHBOARD' ? 'km-inline-link-active' : ''}`}
              >
                {lang === 'KN' ? 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್' : 'Dashboard'}
              </button>

              <button
                onClick={() => {
                  setCategory('ALL');
                  setActivePage('RATES');
                }}
                className={`km-inline-link ${activePage === 'RATES' && category === 'ALL' ? 'km-inline-link-active' : ''
                  }`}
              >
                {lang === 'KN' ? 'ಎಲ್ಲಾ ಮಾರುಕಟ್ಟೆ ದರಗಳು' : 'Live Mandi Rates'}
              </button>

              <button
                onClick={() => openCategoryTab('COCONUT')}
                className={`km-inline-link ${activePage === 'RATES' && category === 'COCONUT' ? 'km-inline-link-active' : ''
                  }`}
              >
                {lang === 'KN' ? 'ತೆಂಗು & ಕೊಬ್ಬರಿ' : 'Coconut & Copra'}
              </button>

              <button
                onClick={() => openCategoryTab('ARECANUT')}
                className={`km-inline-link ${activePage === 'RATES' && category === 'ARECANUT' ? 'km-inline-link-active' : ''
                  }`}
              >
                {lang === 'KN' ? 'ಅಡಿಕೆ' : 'Arecanut'}
              </button>

              <button
                onClick={() => openCategoryTab('BANANA')}
                className={`km-inline-link ${activePage === 'RATES' && category === 'BANANA' ? 'km-inline-link-active' : ''
                  }`}
              >
                {lang === 'KN' ? 'ಬಾಳೆಹಣ್ಣು' : 'Banana'}
              </button>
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
            <span
              onClick={() => setActivePage('DASHBOARD')}
              style={{ cursor: 'pointer', textDecoration: 'underline', textUnderlineOffset: 3 }}
            >
              {lang === 'KN' ? 'ಮುಖಪುಟ' : 'Home'}
            </span>
            <span style={{ margin: '0 0.55rem', opacity: 0.75 }}>&gt;</span>
            <span style={{ color: '#ffffff', fontWeight: 600 }}>
              {activePage === 'DASHBOARD'
                ? lang === 'KN'
                  ? 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್'
                  : 'Dashboard'
                : lang === 'KN'
                  ? 'ಮಾರುಕಟ್ಟೆ ದರಗಳು'
                  : 'Live Mandi Rates'}
            </span>
          </div>

          {/* Hero Title & Subtitle */}
          <h1 style={{ margin: 0, fontSize: '2.05rem', fontWeight: 700, letterSpacing: '-0.015em', lineHeight: 1.2 }}>
            {activePage === 'DASHBOARD'
              ? lang === 'KN'
                ? 'ಪ್ರಮುಖ ಬೆಳೆಗಳ ದರ ಅವಲೋಕನ'
                : 'Key Commodity Price Overview'
              : lang === 'KN'
                ? 'ಕರ್ನಾಟಕ ಮಾರುಕಟ್ಟೆ ದರಗಳು'
                : 'Karnataka Live Mandi Rates'}
          </h1>
          <p style={{ margin: '0.5rem 0 0', color: '#f3e8ff', fontSize: '1rem', maxWidth: 740, lineHeight: 1.5 }}>
            {activePage === 'DASHBOARD'
              ? lang === 'KN'
                ? `ತೆಂಗಿನಕಾಯಿ, ಕೊಬ್ಬರಿ, ಅಡಿಕೆ ಮತ್ತು ಬಾಳೆಹಣ್ಣು — ಕರ್ನಾಟಕ APMC ಮಾರುಕಟ್ಟೆಗಳ ಇತ್ತೀಚಿನ ಹರಾಜು ದರಗಳು (${latestDate})`
                : `Track daily modal rates, price ranges, and top-paying APMC markets across Karnataka for Coconut, Copra, Arecanut, and Banana.`
              : lang === 'KN'
                ? 'ತೆಂಗಿನಕಾಯಿ, ಕೊಬ್ಬರಿ, ಅಡಿಕೆ, ಬಾಳೆಹಣ್ಣು ಮತ್ತು ತರಕಾರಿಗಳ ದೈನಂದಿನ APMC ದರಗಳು'
                : 'Search and compare daily minimum, modal, and maximum APMC auction rates across all Karnataka districts.'}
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

                    <div style={{ marginTop: '1rem', fontSize: '1.85rem', fontWeight: 700, letterSpacing: '-0.02em' }}>
                      {item.hasData ? formatRate(item.avgModal) : 'No Data'}
                      <span style={{ fontSize: '0.82rem', fontWeight: 500, marginLeft: '0.35rem', opacity: 0.88 }}>
                        {item.hasData ? (unit === 'KG' ? '/ kg' : '/ qtl') : ''}
                      </span>
                    </div>

                    <div style={{ marginTop: '0.55rem', fontSize: '0.8rem', opacity: 0.92 }}>
                      {item.hasData ? (
                        <>
                          <div>
                            Range: {formatRate(item.minPrice)} – {formatRate(item.maxPrice)}
                          </div>
                          <div style={{ marginTop: '0.2rem', opacity: 0.85 }}>
                            {item.marketRows.length} APMC{item.marketRows.length > 1 ? 's' : ''} • {item.date}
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
                          ? 'ಮಾದರಿ ದರ (Modal) ಮತ್ತು ಗರಿಷ್ಠ ದರ (Max)'
                          : `Modal vs. Max rates across reporting markets (${unit === 'KG' ? '₹ / Kg' : '₹ / Quintal'})`}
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
                                <strong style={{ color: '#42145f' }}>{formatRate(row.modal_price)}</strong>
                                <span style={{ color: '#6b7280', fontSize: '0.78rem', marginLeft: '0.45rem' }}>
                                  Max: {formatRate(row.max_price)}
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
                              {c.hasData ? formatRate(c.topRow.modal_price) : '—'}
                            </div>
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
                      setActivePage('RATES');
                    }}
                    className="km-primary-btn"
                    style={{ width: '100%', marginTop: '1.15rem', padding: '0.62rem' }}
                  >
                    {lang === 'KN' ? 'ಸಂಪೂರ್ಣ APMC ಪಟ್ಟಿ ತೆರೆಯಿರಿ' : 'Open Full APMC Price Table'}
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
                  {unit === 'QUINTAL' ? '₹ per Quintal (100 kg)' : '₹ per Kg'}
                </strong>
              </div>
            </div>
          </div>

          {/* Full Data Table */}
          {loading ? (
            <div className="km-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
              Loading Karnataka mandi prices...
            </div>
          ) : filtered.length === 0 ? (
            <div className="km-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
              No matching records found for this filter. Switch to <strong>All Crops</strong> or clear the search box.
            </div>
          ) : (
            <div className="km-card" style={{ overflowX: 'auto', padding: 0 }}>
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
                  {filtered.map((row) => (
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
                      </td>
                      <td style={tdStyle}>{formatRate(row.min_price)}</td>
                      <td style={{ ...tdStyle, fontWeight: 700, color: '#42145f', fontSize: '1.02rem' }}>
                        {formatRate(row.modal_price)}
                      </td>
                      <td style={tdStyle}>{formatRate(row.max_price)}</td>
                      <td style={tdStyle}>
                        <button onClick={() => shareOnWhatsApp(row)} className="km-wa-btn">
                          WhatsApp
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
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
                {lang === 'KN' ? 'ಕರ್ನಾಟಕ ಮಂಡಿ' : 'Karnataka Mandi'}
              </span>
            </div>

            <p style={{ margin: '0 0 0.9rem', lineHeight: 1.6, color: '#e9d8fd' }}>
              {lang === 'KN'
                ? 'ಕರ್ನಾಟಕದ ಪ್ರಮುಖ APMC ಮಾರುಕಟ್ಟೆಗಳ ತೆಂಗಿನಕಾಯಿ, ಕೊಬ್ಬರಿ, ಅಡಿಕೆ, ಬಾಳೆಹಣ್ಣು ಮತ್ತು ತರಕಾರಿಗಳ ದೈನಂದಿನ ಹರಾಜು ದರಗಳ ಮಾಹಿತಿ ತಾಣ.'
                : 'Daily APMC agricultural market price tracker for Karnataka—covering Coconut, Copra, Arecanut, Banana, and major vegetables.'}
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
          </div>

          {/* Column 2: Quick Navigation */}
          <div>
            <h3 className="km-footer-heading">
              {lang === 'KN' ? 'ತ್ವರಿತ ಸಂಪರ್ಕಗಳು' : 'Quick Links'}
            </h3>
            <button onClick={() => navigateFromFooter('DASHBOARD')} className="km-footer-link">
              {lang === 'KN' ? 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ (Dashboard)' : 'Dashboard Overview'}
            </button>
            <button onClick={() => navigateFromFooter('RATES', 'ALL')} className="km-footer-link">
              {lang === 'KN' ? 'ಎಲ್ಲಾ ಮಾರುಕಟ್ಟೆ ದರಗಳು' : 'All Live Mandi Rates'}
            </button>
            <button onClick={() => navigateFromFooter('RATES', 'COCONUT')} className="km-footer-link">
              {lang === 'KN' ? 'ತೆಂಗು & ಕೊಬ್ಬರಿ ದರಗಳು' : 'Coconut & Copra Rates'}
            </button>
            <button onClick={() => navigateFromFooter('RATES', 'ARECANUT')} className="km-footer-link">
              {lang === 'KN' ? 'ಅಡಿಕೆ ದರಗಳು' : 'Arecanut Rates'}
            </button>
            <button onClick={() => navigateFromFooter('RATES', 'BANANA')} className="km-footer-link">
              {lang === 'KN' ? 'ಬಾಳೆಹಣ್ಣು ದರಗಳು' : 'Banana Rates'}
            </button>
            <button onClick={() => navigateFromFooter('RATES', 'VEG')} className="km-footer-link">
              {lang === 'KN' ? 'ತರಕಾರಿ ದರಗಳು' : 'Vegetable Rates'}
            </button>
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

        {/* Bottom Copyright & Disclaimer Strip */}
        <div className="km-footer-bottom">
          <div
            style={{
              maxWidth: 1180,
              margin: '0 auto',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem',
            }}
          >
            <div>
              © {new Date().getFullYear()}{' '}
              {lang === 'KN' ? 'ಕರ್ನಾಟಕ ಮಂಡಿ (Karnataka Mandi)' : 'Karnataka Mandi'}.{' '}
              {lang === 'KN'
                ? 'ದತ್ತಾಂಶ ಕೃಪೆ: data.gov.in (OGD India).'
                : 'Data courtesy of data.gov.in (OGD India).'}
            </div>
            <div style={{ opacity: 0.85 }}>
              {lang === 'KN'
                ? 'ಸೂಚನೆ: ದರಗಳು ಪ್ರತಿ ಕ್ವಿಂಟಾಲ್‌ಗೆ (100 ಕೆ.ಜಿ) ಸೂಚ್ಯಂಕವಾಗಿವೆ; ವ್ಯಾಪಾರಕ್ಕೂ ಮುನ್ನ ಸ್ಥಳೀಯ APMC ದರವನ್ನು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.'
                : 'Note: Rates are indicative APMC auction figures per Quintal (100 kg); verify at local mandi yards before trading.'}
            </div>
          </div>
        </div>
      </footer>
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