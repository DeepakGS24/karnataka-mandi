import { useState } from 'react';

const PHONE         = '9108639241';
const PHONE_DISPLAY = '+91 91086 39241';
const WA_BASE       = `https://wa.me/91${PHONE}`;
const MAPS_URL      = 'https://maps.app.goo.gl/aA88Ccf1oJ57uyEA6?g_st=ac';

/* ── Plantation catalogue ── */
const PLANTATIONS = [
  {
    id: 'sandalwood',
    emoji: '🌳',
    accent: '#92400e',
    bg: '#fef3c7',
    en: 'Sandalwood',
    kn: 'ಶ್ರೀಗಂಧ',
    noteEn: 'High-value heartwood timber. Regulated cultivation with government permits; long-term wealth asset appreciating over 15–25 years.',
    noteKn: 'ಅಧಿಕ ಮೌಲ್ಯದ ಮರ. ಸರ್ಕಾರಿ ಪರವಾನಗಿಯೊಂದಿಗೆ ನಿಯಂತ್ರಿತ ಕೃಷಿ; 15–25 ವರ್ಷಗಳಲ್ಲಿ ಬೆಳೆಯುವ ದೀರ್ಘಕಾಲೀನ ಸಂಪತ್ತು.',
  },
  {
    id: 'redsandal',
    emoji: '🪵',
    accent: '#991b1b',
    bg: '#fee2e2',
    en: 'Red Sandalwood',
    kn: 'ಕೆಂಪು ಶ್ರೀಗಂಧ',
    noteEn: 'Prized decorative and medicinal timber. Protected species grown under strict compliance — exceptional long-term investment.',
    noteKn: 'ಅಲಂಕಾರಿಕ ಮತ್ತು ಔಷಧೀಯ ಮರ. ಕಟ್ಟುನಿಟ್ಟಿನ ಅನುಸರಣೆಯಡಿ ಬೆಳೆಸಲಾಗುತ್ತದೆ — ಅತ್ಯುತ್ತಮ ದೀರ್ಘಕಾಲೀನ ಹೂಡಿಕೆ.',
  },
  {
    id: 'coconut',
    emoji: '🥥',
    accent: '#1d4ed8',
    bg: '#eff6ff',
    en: 'Coconut',
    kn: 'ತೆಂಗಿನಕಾಯಿ',
    noteEn: 'Steady annual income from copra, oil, and fresh coconuts. Begins bearing in 5–7 years; productive for 60+ years.',
    noteKn: '5–7 ವರ್ಷಗಳಲ್ಲಿ ಫಲ ಬೆಳೆಯುತ್ತದೆ; 60+ ವರ್ಷ ಫಲ ನೀಡುತ್ತದೆ. ಕೊಬ್ರಿ, ಎಣ್ಣೆ ಮತ್ತು ತಾಜಾ ಕಾಯಿಯಿಂದ ವಾರ್ಷಿಕ ಆದಾಯ.',
  },
  {
    id: 'custom',
    emoji: '🌿',
    accent: '#047857',
    bg: '#ecfdf5',
    en: 'Custom Cultivation',
    kn: 'ಆಯ್ಕೆಯ ಬೆಳೆ',
    noteEn: 'Arecanut, banana, teak, silver oak, fruit orchards, and more — cultivation planned to your requirement and soil suitability.',
    noteKn: 'ಅಡಿಕೆ, ಬಾಳೆ, ತೇಗ, ಸಿಲ್ವರ್ ಓಕ್, ಹಣ್ಣಿನ ತೋಟ ಮತ್ತು ಹೆಚ್ಚಿನವು — ನಿಮ್ಮ ಅವಶ್ಯಕತೆ ಮತ್ತು ಮಣ್ಣಿಗೆ ತಕ್ಕಂತೆ ಯೋಜಿಸಲಾಗುತ್ತದೆ.',
  },
];

/* ── Infrastructure highlights ── */
const INFRA = [
  {
    id: 'borewell',
    emoji: '💧',
    accent: '#1d4ed8',
    en: 'Solar-Powered Borewell',
    kn: 'ಸೌರ ಚಾಲಿತ ಕೊಳವೆ ಬಾವಿ',
    noteEn: 'Dedicated borewell with solar pump ensures year-round irrigation — zero electricity cost for water supply.',
    noteKn: 'ಸೌರ ಪಂಪ್‌ನೊಂದಿಗೆ ಸಮರ್ಪಿತ ಕೊಳವೆ ಬಾವಿ — ನೀರಿಗೆ ವಿದ್ಯುತ್ ವೆಚ್ಚ ಶೂನ್ಯ, ವರ್ಷಪೂರ್ತಿ ನೀರಾವರಿ ಖಚಿತ.',
  },
  {
    id: 'solar',
    emoji: '☀️',
    accent: '#b45309',
    en: 'Solar Power System',
    kn: 'ಸೌರ ವಿದ್ಯುತ್ ವ್ಯವಸ್ಥೆ',
    noteEn: 'On-farm solar panels power irrigation, lighting, and monitoring — sustainable energy with minimal running costs.',
    noteKn: 'ತೋಟದ ಸೌರ ಫಲಕಗಳು ನೀರಾವರಿ, ದೀಪ ಮತ್ತು ಮಾನಿಟರಿಂಗ್ ನಡೆಸುತ್ತವೆ — ಕಡಿಮೆ ನಿರ್ವಹಣಾ ವೆಚ್ಚ.',
  },
  {
    id: 'electricity',
    emoji: '⚡',
    accent: '#6b21a8',
    en: 'Grid Electricity Connection',
    kn: 'ಗ್ರಿಡ್ ವಿದ್ಯುತ್ ಸಂಪರ್ಕ',
    noteEn: 'EB grid connection available for backup power, additional pumping needs, and farm infrastructure.',
    noteKn: 'ಬ್ಯಾಕಪ್ ವಿದ್ಯುತ್, ಹೆಚ್ಚುವರಿ ಪಂಪಿಂಗ್ ಮತ್ತು ತೋಟದ ಮೂಲಸೌಕರ್ಯಕ್ಕಾಗಿ EB ಗ್ರಿಡ್ ಸಂಪರ್ಕ ಲಭ್ಯ.',
  },
  {
    id: 'water',
    emoji: '🚿',
    accent: '#0369a1',
    en: 'Full Irrigation Network',
    kn: 'ಸಂಪೂರ್ಣ ನೀರಾವರಿ ಜಾಲ',
    noteEn: 'Drip and sprinkler irrigation network laid across the plot — efficient water use for every crop row.',
    noteKn: 'ಪ್ಲಾಟ್‌ನಾದ್ಯಂತ ಡ್ರಿಪ್ ಮತ್ತು ಸ್ಪ್ರಿಂಕ್ಲರ್ ನೀರಾವರಿ ಜಾಲ — ಪ್ರತಿ ಬೆಳೆ ಸಾಲಿಗೂ ಸಮರ್ಥ ನೀರಿನ ಬಳಕೆ.',
  },
];

/* ── Why-buy pillars ── */
const PILLARS = [
  {
    id: 'managed',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#42145f" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <polyline points="9 22 9 12 15 12 15 22" />
      </svg>
    ),
    accent: '#42145f',
    en: 'Fully Managed',
    kn: 'ಸಂಪೂರ್ಣ ನಿರ್ವಹಣೆ',
    noteEn: 'Own farmland without the hassle; we handle everything from cultivation to upkeep.',
    noteKn: 'ಕೃಷಿಯಿಂದ ನಿರ್ವಹಣೆಯವರೆಗೆ ಎಲ್ಲವನ್ನೂ ನಾವು ನೋಡಿಕೊಳ್ಳುತ್ತೇವೆ — ನಿಮಗೆ ಯಾವ ತೊಂದರೆಯೂ ಇಲ್ಲ.',
  },
  {
    id: 'zero-cost',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#047857" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
      </svg>
    ),
    accent: '#047857',
    en: 'Zero Maintenance Charges',
    kn: 'ನಿರ್ವಹಣಾ ಶುಲ್ಕ ಇಲ್ಲ',
    noteEn: 'Enjoy farm ownership with no hidden costs — transparent, straightforward model.',
    noteKn: 'ಯಾವ ಗುಪ್ತ ಶುಲ್ಕವೂ ಇಲ್ಲದೆ ತೋಟದ ಮಾಲೀಕತ್ವ ಆನಂದಿಸಿ — ಪಾರದರ್ಶಕ ಮಾದರಿ.',
  },
  {
    id: 'sustainable',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#166534" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2a10 10 0 0 1 10 10c0 5.52-4.48 10-10 10S2 17.52 2 12" />
        <path d="M12 6v6l4 2" />
      </svg>
    ),
    accent: '#166534',
    en: 'Sustainable Farming',
    kn: 'ಸುಸ್ಥಿರ ಕೃಷಿ',
    noteEn: '100% natural, chemical-free cultivation — good for the land and for future generations.',
    noteKn: '100% ನೈಸರ್ಗಿಕ, ರಾಸಾಯನಿಕ ಮುಕ್ತ ಕೃಷಿ — ಭೂಮಿ ಮತ್ತು ಭವಿಷ್ಯದ ಪೀಳಿಗೆಗೆ ಒಳ್ಳೆಯದು.',
  },
  {
    id: 'transparent',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#b45309" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    ),
    accent: '#b45309',
    en: 'Transparent & Value-Driven',
    kn: 'ಪಾರದರ್ಶಕ ಮತ್ತು ಮೌಲ್ಯ ಆಧಾರಿತ',
    noteEn: 'Reliable ownership model with regular updates, clear processes, and long-term appreciation.',
    noteKn: 'ನಿಯಮಿತ ಅಪ್‌ಡೇಟ್ ಮತ್ತು ಸ್ಪಷ್ಟ ಪ್ರಕ್ರಿಯೆಗಳೊಂದಿಗೆ ವಿಶ್ವಾಸಾರ್ಹ ಮಾಲೀಕತ್ವ ಮಾದರಿ.',
  },
];

const VISIT_OPTIONS_EN = ['This Weekend', 'Next Weekend', 'Any Weekday', 'Just Requesting Details/Brochure'];
const VISIT_OPTIONS_KN = ['ಈ ವಾರಾಂತ್ಯ', 'ಮುಂದಿನ ವಾರಾಂತ್ಯ', 'ಯಾವುದೇ ವಾರದ ದಿನ', 'ವಿವರ / ಬ್ರೋಷರ್ ಮಾತ್ರ ಬೇಕು'];

export default function BuyFarmland({ lang }) {
  const [name, setName]         = useState('');
  const [visitDay, setVisitDay] = useState('');
  const [notes, setNotes]       = useState('');

  const L = (en, kn) => (lang === 'KN' ? kn : en);

  const waInquiryLink = () => {
    const msg = 'Hi, I am interested in learning more about the Managed Farmland near Gulur, Tumkur District. Please share plot details and pricing.';
    return `${WA_BASE}?text=${encodeURIComponent(msg)}`;
  };

  const sendInquiry = () => {
    const lines = [
      'Hi, I would like to inquire about the Managed Farmland near Gulur, Tumkur District.',
      name     ? `Name: ${name}`              : '',
      visitDay ? `Preferred Visit: ${visitDay}` : '',
      notes    ? `Notes / Questions: ${notes}` : '',
      'Please share plot details and pricing. Thank you!',
    ].filter(Boolean);
    window.open(`${WA_BASE}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank');
  };

  const visitOptions = lang === 'KN' ? VISIT_OPTIONS_KN : VISIT_OPTIONS_EN;

  const divider = (label) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', margin: '1.75rem 0 1rem' }}>
      <div style={{ flex: 1, height: 1, backgroundColor: '#e5e7eb' }} />
      <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.07em', whiteSpace: 'nowrap' }}>
        {label}
      </span>
      <div style={{ flex: 1, height: 1, backgroundColor: '#e5e7eb' }} />
    </div>
  );

  return (
    <div style={{ paddingBottom: '2rem' }}>

      {/* ══ A. SALE OVERVIEW BANNER ══ */}
      <div
        className="km-card"
        style={{ marginBottom: '1.5rem', background: 'linear-gradient(135deg, #064e3b 0%, #042f1e 100%)', color: '#ffffff', border: 'none' }}
      >
        <div className="km-page-banner-inner">
          <div className="km-page-banner-text">
            <div className="km-farmland-title-row">
              <span style={{ fontSize: '1.6rem' }}>🌱</span>
              <span style={{ fontSize: '1.2rem', fontWeight: 800 }}>
                {L('Farmland & Managed Farmland — For Sale', 'ಕೃಷಿ ಭೂಮಿ ಮತ್ತು ನಿರ್ವಹಿತ ಕೃಷಿ ಭೂಮಿ — ಮಾರಾಟಕ್ಕೆ')}
              </span>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, backgroundColor: 'rgba(255,255,255,0.15)', padding: '0.2rem 0.65rem', borderRadius: 999 }}>
                📍 {L('Near Gulur, Tumkur Dist., Karnataka', 'ಗೂಳೂರು ಬಳಿ, ತುಮಕೂರು ಜಿಲ್ಲೆ, ಕರ್ನಾಟಕ')}
              </span>
            </div>

            <p style={{ margin: '0 0 0.75rem', fontSize: '0.93rem', color: '#d1fae5', lineHeight: 1.65 }}>
              {L(
                'Own your piece of productive Karnataka farmland near Gulur, Tumkur District. Available as plain agricultural land or as a fully managed plantation — choose the crops you want (Sandalwood, Red Sandalwood, Coconut, or any other cultivation) and we handle everything. The land comes with a solar-powered borewell, a full drip-irrigation network, and grid electricity — ready to cultivate from day one.',
                'ತುಮಕೂರು ಜಿಲ್ಲೆ, ಗೂಳೂರು ಬಳಿ ಫಲವತ್ತಾದ ಕರ್ನಾಟಕ ಕೃಷಿ ಭೂಮಿಯ ಮಾಲೀಕರಾಗಿ. ಸಾದಾ ಕೃಷಿ ಭೂಮಿ ಅಥವಾ ಸಂಪೂರ್ಣ ನಿರ್ವಹಿತ ತೋಟ — ನಿಮ್ಮ ಆಯ್ಕೆ. ಶ್ರೀಗಂಧ, ಕೆಂಪು ಶ್ರೀಗಂಧ, ತೆಂಗು ಅಥವಾ ಬೇರಾವ ಬೆಳೆ ಆಯ್ಕೆ ಮಾಡಿ — ನಾವು ನೋಡಿಕೊಳ್ಳುತ್ತೇವೆ. ಸೌರ ಕೊಳವೆ ಬಾವಿ, ಡ್ರಿಪ್ ಇರಿಗೇಶನ್ ಮತ್ತು EB ಸಂಪರ್ಕದೊಂದಿಗೆ ಮೊದಲ ದಿನದಿಂದಲೇ ಕೃಷಿಗೆ ಸಿದ್ಧ.',
              )}
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
              {[
                L('🌳 Sandalwood plantation', '🌳 ಶ್ರೀಗಂಧ ತೋಟ'),
                L('🪵 Red Sandalwood', '🪵 ಕೆಂಪು ಶ್ರೀಗಂಧ'),
                L('🥥 Coconut', '🥥 ತೆಂಗಿನಕಾಯಿ'),
                L('💧 Solar borewell', '💧 ಸೌರ ಕೊಳವೆ ಬಾವಿ'),
                L('☀️ Solar power', '☀️ ಸೌರ ವಿದ್ಯುತ್'),
                L('⚡ EB connection', '⚡ EB ಸಂಪರ್ಕ'),
              ].map((tag) => (
                <span key={tag} style={{ fontSize: '0.76rem', fontWeight: 600, backgroundColor: 'rgba(255,255,255,0.12)', padding: '0.18rem 0.6rem', borderRadius: 999, color: '#d1fae5' }}>
                  {tag}
                </span>
              ))}
            </div>

            <div style={{ fontSize: '1rem', fontWeight: 700, color: '#6ee7b7' }}>📞 {PHONE_DISPLAY}</div>
          </div>

          <div className="km-page-banner-actions">
            <a href={`tel:+91${PHONE}`} className="km-primary-btn" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', backgroundColor: '#ffffff', color: '#064e3b' }}>
              📞 {L('Call Now', 'ಕರೆ ಮಾಡಿ')}
            </a>
            <a href={waInquiryLink()} target="_blank" rel="noopener noreferrer" className="km-wa-btn" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 1.15rem', borderRadius: 999, fontSize: '0.86rem', fontWeight: 600 }}>
              💬 {L('WhatsApp Inquiry', 'WhatsApp ವಿಚಾರಣೆ')}
            </a>
          </div>
        </div>
      </div>

      {/* ══ B. PLANTATION CATALOGUE ══ */}
      {divider(L('Plantation Options Available', 'ಲಭ್ಯವಿರುವ ತೋಟದ ಆಯ್ಕೆಗಳು'))}

      <div className="km-farmland-pillars">
        {PLANTATIONS.map((p) => (
          <div key={p.id} className="km-card" style={{ borderTop: `3px solid ${p.accent}`, display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            <div style={{ width: 48, height: 48, borderRadius: 10, backgroundColor: p.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.6rem', flexShrink: 0 }}>
              {p.emoji}
            </div>
            <div style={{ fontWeight: 800, fontSize: '0.97rem', color: '#111827' }}>{L(p.en, p.kn)}</div>
            <p style={{ margin: 0, fontSize: '0.84rem', color: '#4b5563', lineHeight: 1.55 }}>{L(p.noteEn, p.noteKn)}</p>
            <a
              href={`${WA_BASE}?text=${encodeURIComponent(`Hi, I am interested in the ${p.en} (${p.kn}) plantation option on the managed farmland near Gulur, Tumkur District. Please share details and pricing.`)}`}
              target="_blank" rel="noopener noreferrer"
              className="km-wa-btn"
              style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.76rem', padding: '0.28rem 0.65rem', borderRadius: 999, fontWeight: 700, marginTop: 'auto' }}
            >
              💬 {L('Enquire', 'ವಿಚಾರಿಸಿ')}
            </a>
          </div>
        ))}
      </div>

      {/* ══ C. INFRASTRUCTURE ══ */}
      {divider(L('Water & Power Infrastructure', 'ನೀರು ಮತ್ತು ವಿದ್ಯುತ್ ಮೂಲಸೌಕರ್ಯ'))}

      <div className="km-farmland-pillars">
        {INFRA.map((item) => (
          <div key={item.id} className="km-card" style={{ borderLeft: `4px solid ${item.accent}`, display: 'flex', alignItems: 'flex-start', gap: '0.85rem' }}>
            <div style={{ fontSize: '1.75rem', lineHeight: 1, flexShrink: 0, marginTop: '0.1rem' }}>{item.emoji}</div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#111827', marginBottom: '0.3rem' }}>{L(item.en, item.kn)}</div>
              <p style={{ margin: 0, fontSize: '0.83rem', color: '#4b5563', lineHeight: 1.5 }}>{L(item.noteEn, item.noteKn)}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ══ D. WHY BUY ══ */}
      {divider(L('Why Choose Managed Farmland?', 'ನಿರ್ವಹಿತ ಕೃಷಿ ಭೂಮಿ ಏಕೆ ಆಯ್ಕೆ ಮಾಡಬೇಕು?'))}

      <div className="km-farmland-pillars">
        {PILLARS.map((p) => (
          <div key={p.id} className="km-card" style={{ borderTop: `3px solid ${p.accent}`, display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            <div style={{ width: 48, height: 48, borderRadius: 10, backgroundColor: '#f9fafb', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              {p.icon}
            </div>
            <div style={{ fontWeight: 800, fontSize: '0.97rem', color: '#111827' }}>{L(p.en, p.kn)}</div>
            <p style={{ margin: 0, fontSize: '0.84rem', color: '#4b5563', lineHeight: 1.55 }}>{L(p.noteEn, p.noteKn)}</p>
          </div>
        ))}
      </div>

      {/* ══ E. LOCATION + INQUIRY ══ */}
      {divider(L('Location & Schedule a Visit', 'ಸ್ಥಳ ಮತ್ತು ಭೇಟಿ ನಿಗದಿ'))}

      <div className="km-farmland-media-grid">

        {/* Left — Location */}
        <div className="km-card" style={{ padding: '1.1rem', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ margin: '0 0 0.75rem', fontSize: '0.98rem', fontWeight: 700, color: '#064e3b' }}>
            📍 {L('Farmland Location', 'ಕೃಷಿ ಭೂಮಿ ಸ್ಥಳ')}
          </h3>

          <div style={{ flex: 1, borderRadius: 8, background: 'linear-gradient(145deg, #d1fae5 0%, #ecfdf5 55%, #e9d8fd 100%)', border: '1.5px solid #a7f3d0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '2rem 1.5rem', textAlign: 'center', gap: '0.6rem', marginBottom: '1rem' }}>
            <span style={{ fontSize: '3rem' }}>🌾</span>
            <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#064e3b' }}>{L('Near Gulur, Tumkur District', 'ಗೂಳೂರು ಬಳಿ, ತುಮಕೂರು ಜಿಲ್ಲೆ')}</div>
            <div style={{ fontSize: '0.82rem', color: '#374151', lineHeight: 1.55 }}>
              {L(
                'Well-connected location — ideal for weekend farm visits and long-term agricultural land appreciation.',
                'ಉತ್ತಮ ಸಂಪರ್ಕ ಹೊಂದಿದ ಸ್ಥಳ — ವಾರಾಂತ್ಯದ ತೋಟ ಭೇಟಿ ಮತ್ತು ದೀರ್ಘಕಾಲೀನ ಕೃಷಿ ಭೂ ಮೌಲ್ಯ ಹೆಚ್ಚಳಕ್ಕೆ ಸೂಕ್ತ.',
              )}
            </div>
            <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#16a34a', marginTop: '0.25rem' }}>📞 {PHONE_DISPLAY}</div>
          </div>

          <a href={MAPS_URL} target="_blank" rel="noopener noreferrer" className="km-primary-btn" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', textAlign: 'center', backgroundColor: '#064e3b' }}>
            🗺️ {L('Open Location in Google Maps ↗', 'Google Maps ನಲ್ಲಿ ಸ್ಥಳ ತೆರೆಯಿರಿ ↗')}
          </a>
        </div>

        {/* Right — Inquiry form */}
        <div className="km-card" style={{ padding: '1.1rem', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ margin: '0 0 0.1rem', fontSize: '0.98rem', fontWeight: 700, color: '#064e3b' }}>
            📅 {L('Schedule a Farm Visit / Request Details', 'ತೋಟ ಭೇಟಿ ನಿಗದಿ ಮಾಡಿ / ವಿವರ ಕೇಳಿ')}
          </h3>
          <p style={{ margin: '0 0 1rem', fontSize: '0.82rem', color: '#6b7280' }}>
            {L("Fill in your details — we'll open WhatsApp with your message pre-filled.", 'ನಿಮ್ಮ ವಿವರ ನಮೂದಿಸಿ — WhatsApp ಸಂದೇಶ ತಯಾರಾಗಿರುತ್ತದೆ.')}
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', flex: 1 }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#374151', marginBottom: '0.3rem' }}>
                {L('Your Name', 'ನಿಮ್ಮ ಹೆಸರು')}
              </label>
              <input className="km-input" style={{ width: '100%' }} placeholder={L('e.g. Deependra', 'ಉದಾ: ದೀಪೇಂದ್ರ')} value={name} onChange={(e) => setName(e.target.value)} />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#374151', marginBottom: '0.3rem' }}>
                {L('Preferred Visit Day', 'ಆದ್ಯತೆಯ ಭೇಟಿ ದಿನ')}
              </label>
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                {visitOptions.map((opt, i) => (
                  <button key={i} onClick={() => setVisitDay(visitDay === opt ? '' : opt)} className={`km-pill ${visitDay === opt ? 'km-pill-active' : ''}`} style={{ fontSize: '0.78rem', padding: '0.32rem 0.75rem' }}>
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#374151', marginBottom: '0.3rem' }}>
                {L('Plantation Preference / Questions (optional)', 'ತೋಟ ಆಯ್ಕೆ / ಪ್ರಶ್ನೆ (ಐಚ್ಛಿಕ)')}
              </label>
              <textarea className="km-input" rows={3} style={{ width: '100%', resize: 'vertical', fontFamily: 'inherit' }} placeholder={L('e.g. Interested in Sandalwood + Coconut mix, 1 acre plot…', 'ಉದಾ: ಶ್ರೀಗಂಧ + ತೆಂಗು ಮಿಶ್ರ, 1 ಎಕರೆ ಪ್ಲಾಟ್…')} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
          </div>

          <div className="km-farmland-form-actions" style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', marginTop: '1rem', paddingTop: '0.9rem', borderTop: '1px solid #f1f5f9' }}>
            <button onClick={sendInquiry} className="km-wa-btn" style={{ flex: '1 1 auto', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', fontSize: '0.86rem', padding: '0.55rem 1rem', borderRadius: 999 }}>
              💬 {L('Send Inquiry on WhatsApp', 'WhatsApp ಮೇಲೆ ವಿಚಾರಣೆ ಕಳಿಸಿ')}
            </button>
            <a href={`tel:+91${PHONE}`} style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.84rem', fontWeight: 700, color: '#064e3b', padding: '0.55rem 0.9rem', borderRadius: 999, border: '1.5px solid #a7f3d0', backgroundColor: '#f0fdf4', whiteSpace: 'nowrap' }}>
              📞 {PHONE_DISPLAY}
            </a>
          </div>
        </div>

      </div>
    </div>
  );
}
