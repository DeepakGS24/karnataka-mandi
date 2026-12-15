const PHONE = '9980232297';
const PHONE_DISPLAY = '+91 99802 32297';
const WA_BASE = `https://wa.me/91${PHONE}`;
const MAPS_URL = 'https://maps.app.goo.gl/o8RsQfbGoYzYhyjd8?g_st=ac';
const YT_EMBED = 'https://www.youtube.com/embed/o7St7bhyY68';
const YT_LINK = 'https://youtu.be/o7St7bhyY68?si=yagRtGKpRVhlwBjo';

const PRODUCTS = [
  {
    id: 'coconut',
    en: 'Coconut',
    kn: 'ತೆಂಗಿನಕಾಯಿ',
    noteEn: 'Mature farm-harvested coconuts for wholesale & retail buyers.',
    noteKn: 'ಸಗಟು ಮತ್ತು ಚಿಲ್ಲರೆ ಖರೀದಿದಾರರಿಗೆ ಮಾಗಿದ ತೆಂಗಿನಕಾಯಿ.',
    emoji: '🥥',
    matchKw: (c) => c.includes('coconut') && !c.includes('copra') && !c.includes('tender'),
  },
  {
    id: 'tender-coconut',
    en: 'Tender Coconut',
    kn: 'ಎಳನೀರು',
    noteEn: 'Fresh, sweet tender coconuts harvested to order.',
    noteKn: 'ಆರ್ಡರ್‌ಗೆ ತಕ್ಕಂತೆ ತಾಜಾ, ಸಿಹಿ ಎಳನೀರು.',
    emoji: '🌴',
    matchKw: (c) => c.includes('tender'),
  },
  {
    id: 'copra',
    en: 'Copra',
    kn: 'ಕೊಬ್ಬರಿ',
    noteEn: 'Sun-dried quality copra ready for oil mills and traders.',
    noteKn: 'ಎಣ್ಣೆ ಗಿರಣಿ ಮತ್ತು ವ್ಯಾಪಾರಿಗಳಿಗೆ ಸಿದ್ಧ ಒಣಗಿದ ಕೊಬ್ಬರಿ.',
    emoji: '🫙',
    matchKw: (c) => c.includes('copra'),
  },
  {
    id: 'arecanut',
    en: 'Arecanut',
    kn: 'ಅಡಿಕೆ',
    noteEn: 'Farm-grown arecanut lots available for bulk / trade inquiry.',
    noteKn: 'ಸಗಟು ಮತ್ತು ವ್ಯಾಪಾರ ವಿಚಾರಣೆಗಾಗಿ ತೋಟದ ಅಡಿಕೆ.',
    emoji: '🌿',
    matchKw: (c) => c.includes('areca') || c.includes('betel'),
  },
  {
    id: 'banana',
    en: 'Banana',
    kn: 'ಬಾಳೆಹಣ್ಣು',
    noteEn: 'Fresh farm-harvested banana bunches.',
    noteKn: 'ತಾಜಾ ತೋಟದ ಬಾಳೆಹಣ್ಣಿನ ಗೊನೆಗಳು.',
    emoji: '🍌',
    matchKw: (c) => c.includes('banana'),
  },
  {
    id: 'green-chilli',
    en: 'Green Chilli',
    kn: 'ಹಸಿರು ಮೆಣಸಿನಕಾಯಿ',
    noteEn: 'Freshly picked green chillies for local markets and bulk buyers.',
    noteKn: 'ಸ್ಥಳೀಯ ಮಾರುಕಟ್ಟೆ ಮತ್ತು ಸಗಟು ಖರೀದಿದಾರರಿಗಾಗಿ ತಾಜಾ ಹಸಿರು ಮೆಣಸಿನಕಾಯಿ.',
    emoji: '🌶️',
    matchKw: (c) => c.includes('chilli') || c.includes('chili'),
  },
];

export default function BuyFarmProduce({ lang }) {
  /* ── helpers ── */
  const waOrderLink = (product) => {
    const msg = `Hi DGS FarmVille, I would like to enquire about purchasing ${product.en} (${product.kn}). Please share availability and price.`;
    return `${WA_BASE}?text=${encodeURIComponent(msg)}`;
  };

  const waInquiryLink = () => {
    const msg = `Hi DGS FarmVille, I am interested in buying fresh farm produce. Please share today's availability and prices. Thank you!`;
    return `${WA_BASE}?text=${encodeURIComponent(msg)}`;
  };

  const L = (en, kn) => (lang === 'KN' ? kn : en);

  /* ── render ── */
  return (
    <div style={{ paddingBottom: '2rem' }}>

      {/* ── A. Contact Banner ── */}
      <div
        className="km-card"
        style={{
          marginBottom: '1.5rem',
          background: 'linear-gradient(135deg, #42145f 0%, #280a3b 100%)',
          color: '#ffffff',
          border: 'none',
        }}
      >
        <div className="km-page-banner-inner">
          <div className="km-page-banner-text">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.4rem' }}>
              <span style={{ fontSize: '1.6rem' }}>🌾</span>
              <span style={{ fontSize: '1.25rem', fontWeight: 800, letterSpacing: '-0.01em' }}>
                DGS FarmVille
              </span>
            </div>
            <div style={{ fontSize: '0.95rem', color: '#f3e8ff', lineHeight: 1.55 }}>
              {L(
                'Grower & direct supplier of Coconut, Copra, Arecanut, Banana, and more. Order farm-fresh produce wholesale or retail — no middlemen.',
                'ತೆಂಗಿನಕಾಯಿ, ಕೊಬ್ಬರಿ, ಅಡಿಕೆ, ಬಾಳೆಹಣ್ಣು ಮತ್ತು ಇನ್ನಷ್ಟು ಬೆಳೆಗಳ ಬೆಳೆಗಾರ ಮತ್ತು ನೇರ ಪೂರೈಕೆದಾರ. ಮಧ್ಯವರ್ತಿಗಳಿಲ್ಲದೆ ತಾಜಾ ಉತ್ಪನ್ನ ಆರ್ಡರ್ ಮಾಡಿ.',
              )}
            </div>
            <div style={{ marginTop: '0.65rem', fontSize: '1.05rem', fontWeight: 700, color: '#d8b4fe' }}>
              📞 {PHONE_DISPLAY}
            </div>
          </div>

          <div className="km-page-banner-actions">
            <a
              href={`tel:+91${PHONE}`}
              className="km-primary-btn"
              style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', backgroundColor: '#ffffff', color: '#42145f' }}
            >
              📞 {L('Call Now', 'ಕರೆ ಮಾಡಿ')}
            </a>
            <a
              href={waInquiryLink()}
              target="_blank"
              rel="noopener noreferrer"
              className="km-wa-btn"
              style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 1.15rem', borderRadius: 999, fontSize: '0.86rem', fontWeight: 600 }}
            >
              💬 {L('WhatsApp Inquiry', 'WhatsApp ವಿಚಾರಣೆ')}
            </a>
          </div>
        </div>
      </div>

      {/* ── B. Product Catalog Grid ── */}
      <h2 style={{ margin: '0 0 1rem', fontSize: '1.05rem', fontWeight: 700, color: '#1f2937' }}>
        {L('Available Farm Produce', 'ಲಭ್ಯವಿರುವ ತೋಟದ ಉತ್ಪನ್ನಗಳು')}
      </h2>

      <div className="km-buy-grid">
        {PRODUCTS.map((product) => {
          return (
            <div key={product.id} className="km-card km-buy-product-card">
              {/* Card header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.65rem' }}>
                <span style={{ fontSize: '2rem', lineHeight: 1 }}>{product.emoji}</span>
              </div>

              <div style={{ fontWeight: 800, fontSize: '1rem', color: '#111827' }}>
                {L(product.en, product.kn)}
              </div>
              <div style={{ fontSize: '0.78rem', color: '#6b7280', marginTop: '0.1rem', marginBottom: '0.65rem' }}>
                {lang === 'KN' ? product.kn : product.en} &nbsp;·&nbsp; {lang === 'KN' ? product.en : product.kn}
              </div>

              <p style={{ margin: '0 0 1rem', fontSize: '0.84rem', color: '#374151', lineHeight: 1.5 }}>
                {L(product.noteEn, product.noteKn)}
              </p>

              {/* Actions */}
              <div className="km-buy-card-actions" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: 'auto', paddingTop: '0.75rem', borderTop: '1px solid #f1f5f9' }}>
                <a
                  href={waOrderLink(product)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="km-wa-btn"
                  style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.78rem', padding: '0.32rem 0.75rem', borderRadius: 999, fontWeight: 700 }}
                >
                  💬 {L('Order on WhatsApp', 'WhatsApp ಮೇಲೆ ಆರ್ಡರ್')}
                </a>
                <a
                  href={`tel:+91${PHONE}`}
                  style={{
                    textDecoration: 'none', display: 'inline-flex', alignItems: 'center',
                    gap: '0.3rem', fontSize: '0.78rem', fontWeight: 700, color: '#42145f',
                    padding: '0.32rem 0.65rem', borderRadius: 999,
                    border: '1.5px solid #ddd6fe', backgroundColor: '#f5f3ff',
                  }}
                >
                  📞 {PHONE_DISPLAY}
                </a>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── C. Video + Map ── */}
      <div className="km-buy-media-grid" style={{ marginTop: '1.5rem' }}>

        {/* Left — YouTube video */}
        <div className="km-card" style={{ padding: '1.1rem' }}>
          <h3 style={{ margin: '0 0 0.75rem', fontSize: '0.98rem', fontWeight: 700, color: '#42145f' }}>
            🎬 {L('DGS FarmVille — Farm Video', 'DGS FarmVille — ತೋಟದ ವಿಡಿಯೋ')}
          </h3>
          <div style={{ position: 'relative', paddingBottom: '56.25%', height: 0, borderRadius: 8, overflow: 'hidden', backgroundColor: '#000' }}>
            <iframe
              src={YT_EMBED}
              title="DGS FarmVille"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 0 }}
            />
          </div>
          <a
            href={YT_LINK}
            target="_blank"
            rel="noopener noreferrer"
            style={{ display: 'inline-block', marginTop: '0.65rem', fontSize: '0.8rem', color: '#6b21a8', fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: 3 }}
          >
            {L('Watch on YouTube ↗', 'YouTube ನಲ್ಲಿ ವೀಕ್ಷಿಸಿ ↗')}
          </a>
        </div>

        {/* Right — Farm location card */}
        <div className="km-card" style={{ padding: '1.1rem', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ margin: '0 0 0.75rem', fontSize: '0.98rem', fontWeight: 700, color: '#42145f' }}>
            📍 {L('Where It Is Grown', 'ಎಲ್ಲಿ ಬೆಳೆಯುತ್ತಾರೆ')}
          </h3>

          {/* Stylised map preview card */}
          <div style={{
            flex: 1, borderRadius: 8, overflow: 'hidden',
            background: 'linear-gradient(145deg, #e9d8fd 0%, #f3e8ff 60%, #dcfce7 100%)',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            padding: '2rem 1.5rem', textAlign: 'center', gap: '0.65rem',
            border: '1.5px solid #ddd6fe', marginBottom: '1rem',
          }}>
            <span style={{ fontSize: '3rem' }}>🌾</span>
            <div style={{ fontWeight: 800, fontSize: '1.1rem', color: '#42145f' }}>DGS FarmVille</div>
            <div style={{ fontSize: '0.84rem', color: '#5a287d', lineHeight: 1.5 }}>
              {L('Chikkaballi, Mandya, Karnataka, India', 'ಚಿಕ್ಕಬಳ್ಳಿ, ಮಂಡ್ಯ, ಕರ್ನಾಟಕ, ಭಾರತ')}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#374151', marginTop: '0.25rem' }}>
              {L('Farm visits & pickup by appointment', 'ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಮೂಲಕ ತೋಟ ಭೇಟಿ ಮತ್ತು ಪಿಕಪ್')}
            </div>
            <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#16a34a' }}>
              📞 {PHONE_DISPLAY}
            </div>
          </div>

          <a
            href={MAPS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="km-primary-btn"
            style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', textAlign: 'center' }}
          >
            🗺️ {L('Open DGS FarmVille in Google Maps ↗', 'Google Maps ನಲ್ಲಿ DGS FarmVille ತೆರೆಯಿರಿ ↗')}
          </a>
        </div>

      </div>
    </div>
  );
}
