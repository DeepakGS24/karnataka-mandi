import { useEffect, useMemo, useState } from 'react';
import { supabase } from './supabaseClient';

const KANNADA_CROPS = {
  coconut: 'ತೆಂಗಿನಕಾಯಿ (Coconut)',
  'tender coconut': 'ಎಳನೀರು (Tender Coconut)',
  copra: 'ಕೊಬ್ಬರಿ (Copra)',
  arecanut: 'ಅಡಿಕೆ (Arecanut)',
  'areca nut': 'ಅಡಿಕೆ (Areca Nut)',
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
  banana: 'ಬಾಳೆಹಣ್ಣು (Banana)',
};

const VEGETABLE_KEYWORDS = [
  'tomato', 'onion', 'potato', 'beans', 'cabbage', 'carrot', 'brinjal',
  'chilli', 'capsicum', 'ladies finger', 'cucumber', 'gourd', 'radish',
  'beetroot', 'cauliflower', 'drumstick', 'garlic', 'ginger', 'coriander',
];

export default function App() {
  const [prices, setPrices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [unit, setUnit] = useState('QUINTAL'); // 'QUINTAL' | 'KG'
  const [lang, setLang] = useState('EN'); // 'EN' | 'KN'
  const [category, setCategory] = useState('ALL'); // 'ALL' | 'COCONUT' | 'ARECANUT' | 'VEG'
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
    if (prices.length === 0) return null;
    return prices[0].price_date;
  }, [prices]);

  const formatRate = (amount) => {
    const val = unit === 'KG' ? Number(amount) / 100 : Number(amount);
    return `₹${val.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
  };

  const formatCommodity = (name) => {
    if (lang === 'EN') return name;
    const match = KANNADA_CROPS[name.toLowerCase().trim()];
    return match || name;
  };

  const filtered = useMemo(() => {
    return prices.filter((row) => {
      const crop = row.commodity.toLowerCase();

      if (category === 'COCONUT' && !crop.includes('coconut') && !crop.includes('copra')) {
        return false;
      }
      if (category === 'ARECANUT' && !crop.includes('areca') && !crop.includes('betel')) {
        return false;
      }
      if (
        category === 'VEG' &&
        !VEGETABLE_KEYWORDS.some((veg) => crop.includes(veg))
      ) {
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

  return (
    <div style={{ maxWidth: 1120, margin: '0 auto', padding: '1.25rem' }}>
      {/* Header */}
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '1.25rem',
          paddingBottom: '1rem',
          borderBottom: '1px solid #e2e8f0',
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: '1.65rem', color: '#065f46' }}>
            {lang === 'KN' ? 'ಕರ್ನಾಟಕ ಮಾರುಕಟ್ಟೆ ದರಗಳು' : 'Karnataka Live Mandi Rates'}
          </h1>
          <p style={{ margin: '0.25rem 0 0', color: '#475569', fontSize: '0.95rem' }}>
            {lang === 'KN'
              ? 'ತೆಂಗಿನಕಾಯಿ, ಕೊಬ್ಬರಿ, ಅಡಿಕೆ ಮತ್ತು ತರಕಾರಿ ದರಗಳು'
              : 'Coconut, Copra, Arecanut & Major Vegetables'}
            {latestDate && (
              <span
                style={{
                  marginLeft: '0.75rem',
                  background: '#dcfce7',
                  color: '#166534',
                  padding: '0.15rem 0.5rem',
                  borderRadius: 6,
                  fontSize: '0.8rem',
                  fontWeight: 600,
                }}
              >
                Latest Auction: {latestDate}
              </span>
            )}
          </p>
        </div>

        {/* Unit & Language Controls */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            onClick={() => setLang(lang === 'EN' ? 'KN' : 'EN')}
            style={pillStyle(false)}
          >
            {lang === 'EN' ? 'ಕನ್ನಡ' : 'English'}
          </button>
          <button
            onClick={() => setUnit(unit === 'QUINTAL' ? 'KG' : 'QUINTAL')}
            style={{
              ...pillStyle(true),
              background: '#065f46',
              color: '#ffffff',
              borderColor: '#065f46',
            }}
          >
            {unit === 'QUINTAL' ? '₹ / Quintal (100 kg)' : '₹ / Kg'} ⇄
          </button>
        </div>
      </header>

      {/* Category Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        {[
          { id: 'ALL', label: lang === 'KN' ? 'ಎಲ್ಲಾ ಬೆಳೆಗಳು' : 'All Crops' },
          { id: 'COCONUT', label: lang === 'KN' ? 'ತೆಂಗು & ಕೊಬ್ಬರಿ' : 'Coconut & Copra' },
          { id: 'ARECANUT', label: lang === 'KN' ? 'ಅಡಿಕೆ' : 'Arecanut' },
          { id: 'VEG', label: lang === 'KN' ? 'ತರಕಾರಿಗಳು' : 'Vegetables' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setCategory(tab.id)}
            style={pillStyle(category === tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search & District Filter */}
      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
        <input
          type="text"
          placeholder={
            lang === 'KN'
              ? 'ಬೆಳೆ ಅಥವಾ ಮಾರುಕಟ್ಟೆ ಹುಡುಕಿ...'
              : 'Search crop, market, or variety (e.g. Tiptur, Copra, Tomato)...'
          }
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            flex: 2,
            minWidth: 220,
            padding: '0.6rem 0.85rem',
            borderRadius: 8,
            border: '1px solid #cbd5e1',
            fontSize: '0.95rem',
          }}
        />

        <select
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          style={{
            flex: 1,
            minWidth: 180,
            padding: '0.6rem 0.85rem',
            borderRadius: 8,
            border: '1px solid #cbd5e1',
            fontSize: '0.95rem',
            background: '#ffffff',
          }}
        >
          {districts.map((dist) => (
            <option key={dist} value={dist}>
              {dist === 'ALL' ? (lang === 'KN' ? 'ಎಲ್ಲಾ ಜಿಲ್ಲೆಗಳು' : 'All Districts') : dist}
            </option>
          ))}
        </select>
      </div>

      {/* Status Line */}
      <div style={{ marginBottom: '0.75rem', fontSize: '0.88rem', color: '#475569' }}>
        Showing <strong>{filtered.length}</strong> of {prices.length} records (
        {unit === 'QUINTAL' ? '₹ per Quintal' : '₹ per Kg'})
      </div>

      {/* Data Table */}
      {loading ? (
        <p>Loading Karnataka mandi prices...</p>
      ) : filtered.length === 0 ? (
        <div
          style={{
            padding: '2rem',
            textAlign: 'center',
            background: '#ffffff',
            borderRadius: 10,
            border: '1px solid #e2e8f0',
          }}
        >
          No matching records found for this filter. Try switching to <strong>All Crops</strong> or clearing the search box.
        </div>
      ) : (
        <div
          style={{
            overflowX: 'auto',
            background: '#ffffff',
            borderRadius: 10,
            border: '1px solid #e2e8f0',
            boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
          }}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.92rem' }}>
            <thead>
              <tr style={{ background: '#f1f5f9', textAlign: 'left', borderBottom: '2px solid #e2e8f0' }}>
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
                <tr key={row.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={tdStyle}>{row.price_date}</td>
                  <td style={tdStyle}>
                    <div style={{ fontWeight: 600 }}>{row.market}</div>
                    <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{row.district}</div>
                  </td>
                  <td style={tdStyle}>
                    <div style={{ fontWeight: 600, color: '#0f172a' }}>
                      {formatCommodity(row.commodity)}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                      {row.variety} • {row.grade}
                    </div>
                  </td>
                  <td style={tdStyle}>{formatRate(row.min_price)}</td>
                  <td style={{ ...tdStyle, fontWeight: 700, color: '#065f46', fontSize: '1rem' }}>
                    {formatRate(row.modal_price)}
                  </td>
                  <td style={tdStyle}>{formatRate(row.max_price)}</td>
                  <td style={tdStyle}>
                    <button
                      onClick={() => shareOnWhatsApp(row)}
                      style={{
                        background: '#22c55e',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: 6,
                        padding: '0.35rem 0.65rem',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      WhatsApp
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const pillStyle = (active) => ({
  padding: '0.45rem 0.9rem',
  borderRadius: 999,
  border: active ? '1px solid #059669' : '1px solid #cbd5e1',
  background: active ? '#ecfdf5' : '#ffffff',
  color: active ? '#065f46' : '#334155',
  fontWeight: 600,
  fontSize: '0.88rem',
  cursor: 'pointer',
});

const thStyle = { padding: '0.75rem 0.9rem', whiteSpace: 'nowrap', color: '#334155' };
const tdStyle = { padding: '0.75rem 0.9rem', verticalAlign: 'middle' };