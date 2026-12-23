export default function LegalPages({ page, lang, onNavigate }) {
  const tabs = [
    { id: 'ABOUT', href: '/about', labelEn: 'About Us', labelKn: 'ನಮ್ಮ ಬಗ್ಗೆ' },
    { id: 'CONTACT', href: '/contact', labelEn: 'Contact Us', labelKn: 'ಸಂಪರ್ಕಿಸಿ' },
    { id: 'PRIVACY', href: '/privacy', labelEn: 'Privacy Policy', labelKn: 'ಗೌಪ್ಯತಾ ನೀತಿ' },
    { id: 'DISCLAIMER', href: '/disclaimer', labelEn: 'APMC Data Disclaimer', labelKn: 'ಹಕ್ಕುತ್ಯಾಗ (Disclaimer)' },
  ];

  const handleNav = (e, targetPage) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(targetPage);
  };

  return (
    <div style={{ paddingBottom: '2.5rem' }}>
      {/* Top Sub-Navigation Pills for Legal & Info Pages */}
      <div
        className="km-card"
        style={{
          marginBottom: '1.25rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
        }}
      >
        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
          {tabs.map((tab) => (
            <a
              key={tab.id}
              href={tab.href}
              onClick={(e) => handleNav(e, tab.id)}
              className={`km-pill ${page === tab.id ? 'km-pill-active' : ''}`}
              style={{ textDecoration: 'none' }}
            >
              {lang === 'KN' ? tab.labelKn : tab.labelEn}
            </a>
          ))}
        </div>

        <a
          href="/"
          onClick={(e) => handleNav(e, 'DASHBOARD')}
          style={{
            color: '#42145f',
            fontWeight: 700,
            fontSize: '0.84rem',
            textDecoration: 'none',
          }}
        >
          {lang === 'KN' ? '← ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ಗೆ ಹಿಂತಿರುಗಿ' : '← Back to Dashboard'}
        </a>
      </div>

      {/* ===================== 1. ABOUT US ===================== */}
      {page === 'ABOUT' && (
        <article className="km-card" style={articleCardStyle}>
          <h2 style={h2Style}>About Karnataka Mandi (karnatakamandi.com)</h2>
          <p style={pStyle}>
            <strong>Karnataka Mandi</strong> (ಕರ್ನಾಟಕ ಮಂಡಿ) is a bilingual agricultural market intelligence and rural
            resource platform created to help farmers, wholesale traders, Farmer Producer Organizations (FPOs), and
            agri-buyers across Karnataka make informed daily decisions.
          </p>
          <p style={pStyle}>
            Agricultural markets move quickly, yet reliable, easy-to-read commodity rates and government subsidy
            checklists are often scattered across complex portals or available only in English. We bring daily APMC
            auction prices, historical price trends, Karnataka and Central farm scheme guides, and direct farm-to-buyer
            connections together in one fast, mobile-friendly platform available in both <strong>English</strong> and{' '}
            <strong>Kannada (ಕನ್ನಡ)</strong>.
          </p>

          <h3 style={h3Style}>What We Offer</h3>
          <ul style={ulStyle}>
            <li style={liStyle}>
              <strong>Daily Live APMC Mandi Rates:</strong> Track minimum, modal, and maximum wholesale auction rates
              across Karnataka districts for key plantation and horticultural crops—including Coconut, Copra, Arecanut,
              Banana, and major vegetables—with instant conversion between <strong>₹ per Quintal (100 kg)</strong> and{' '}
              <strong>₹ per Kg</strong>.
            </li>
            <li style={liStyle}>
              <strong>Karnataka Wholesale Markets Directory:</strong> Browse active APMC market yards by district, view
              traded commodities, and check the latest reported auction dates.
            </li>
            <li style={liStyle}>
              <strong>7-Day Price Trend Analysis:</strong> Visualize short-term price movements, daily averages, and
              top-performing markets to time harvesting and selling decisions effectively.
            </li>
            <li style={liStyle}>
              <strong>Government Farm Subsidies &amp; Schemes Hub:</strong> Simplified bilingual guides to Karnataka State and
              Central Government agricultural schemes—covering <em>Krishi Bhagya</em> farm ponds, PMKSY micro-irrigation,
              PM-KUSUM solar pumps, zero-interest crop loans, PM-KISAN, and crop insurance—complete with FRUITS ID
              prerequisites and official portal links.
            </li>
            <li style={liStyle}>
              <strong>Direct Farm Produce &amp; Managed Farmland:</strong> Connect directly with <strong>DGS FarmVille</strong>{' '}
              for farm-gate produce orders and explore <strong>Managed Farmland</strong> opportunities near Gulur, Tumkur
              District.
            </li>
          </ul>

          <h3 style={h3Style}>Our Data &amp; Independence</h3>
          <p style={pStyle}>
            Daily commodity rates displayed on <code>karnatakamandi.com</code> are sourced from publicly available
            datasets published on the <strong>Open Government Data (OGD) Platform India (data.gov.in)</strong> via
            Agmarknet (Directorate of Marketing &amp; Inspection, Ministry of Agriculture &amp; Farmers Welfare, Government of
            India). Karnataka Mandi is an independent private initiative operated to improve rural access to public
            market data and is not affiliated with any government ministry or APMC board.
          </p>
        </article>
      )}

      {/* ===================== 2. CONTACT US ===================== */}
      {page === 'CONTACT' && (
        <article className="km-card" style={articleCardStyle}>
          <h2 style={h2Style}>Contact Us</h2>
          <p style={pStyle}>
            Have a question about daily APMC rates, want to report a data discrepancy, or need details on farm produce
            and managed farmland? Reach out to our team through any of the channels below.
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '1rem',
              margin: '1.25rem 0',
            }}
          >
            <div style={infoBoxStyle}>
              <div style={infoLabelStyle}>Phone &amp; WhatsApp</div>
              <div style={{ fontSize: '1.08rem', fontWeight: 700, color: '#111827', margin: '0.25rem 0' }}>
                +91 91086 39241
              </div>
              <div style={{ fontSize: '0.84rem', color: '#4b5563', marginBottom: '0.75rem' }}>
                DGS FarmVille Produce Orders &amp; Managed Farmland Site Visits (Mon–Sat, 9:00 AM – 6:00 PM IST)
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <a href="tel:+919108639241" className="km-primary-btn" style={{ textDecoration: 'none', fontSize: '0.82rem' }}>
                  Call Now
                </a>
                <a
                  href="https://wa.me/919108639241?text=Hi%20Karnataka%20Mandi%2C%20I%20would%20like%20to%20get%20in%20touch."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="km-wa-btn"
                  style={{ textDecoration: 'none', fontSize: '0.82rem' }}
                >
                  WhatsApp
                </a>
              </div>
            </div>

            <div style={infoBoxStyle}>
              <div style={infoLabelStyle}>Email &amp; Editorial Support</div>
              <div style={{ fontSize: '1.02rem', fontWeight: 700, color: '#42145f', margin: '0.25rem 0' }}>
                contact@karnatakamandi.com
              </div>
              <div style={{ fontSize: '0.84rem', color: '#4b5563', marginBottom: '0.75rem' }}>
                APMC rate corrections, government scheme updates, privacy requests, and advertising inquiries.
              </div>
              <a
                href="mailto:contact@karnatakamandi.com"
                className="km-pill"
                style={{ textDecoration: 'none', display: 'inline-block', fontWeight: 600 }}
              >
                Send Email ↗
              </a>
            </div>

            <div style={infoBoxStyle}>
              <div style={infoLabelStyle}>Operating Region</div>
              <div style={{ fontSize: '1.02rem', fontWeight: 700, color: '#111827', margin: '0.25rem 0' }}>
                Karnataka, India
              </div>
              <div style={{ fontSize: '0.84rem', color: '#4b5563' }}>
                Statewide APMC price coverage • Managed Farmland project located near Gulur, Tumkur District, Karnataka.
              </div>
            </div>

            <div style={infoBoxStyle}>
              <div style={infoLabelStyle}>Follow Daily Updates</div>
              <div style={{ fontSize: '0.84rem', color: '#4b5563', margin: '0.3rem 0 0.75rem' }}>
                Daily APMC rates &amp; market updates on YouTube, Instagram, and Facebook.
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                <a
                  href="https://www.youtube.com/@Superinfos6"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="km-social-link km-social-link-light km-social-yt"
                  aria-label="YouTube - @Superinfos6"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                  </svg>
                  <span>YouTube</span>
                </a>
                <a
                  href="https://www.instagram.com/superinfos6"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="km-social-link km-social-link-light km-social-ig"
                  aria-label="Instagram - superinfos6"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
                  className="km-social-link km-social-link-light km-social-fb"
                  aria-label="Facebook - superinfos6"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M22.675 0h-21.35C.597 0 0 .597 0 1.325v21.351C0 23.403.597 24 1.325 24H12.82v-9.294H9.692v-3.622h3.128V8.413c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12V24h6.116c.73 0 1.323-.597 1.323-1.324V1.325C24 .597 23.403 0 22.675 0z" />
                  </svg>
                  <span>Facebook</span>
                </a>
              </div>
            </div>
          </div>

          <h3 style={h3Style}>How We Can Help</h3>
          <ul style={ulStyle}>
            <li style={liStyle}>
              <strong>Mandi Price &amp; Scheme Feedback:</strong> If you notice an outdated auction entry, a broken
              government portal link, or a Karnataka scheme circular you would like us to cover, email us with the
              market or scheme name.
            </li>
            <li style={liStyle}>
              <strong>DGS FarmVille Wholesale &amp; Retail Orders:</strong> Message us on WhatsApp at{' '}
              <strong>+91 91086 39241</strong> with your required crop, quantity, and delivery location for current
              farm-gate availability.
            </li>
            <li style={liStyle}>
              <strong>Managed Farmland Site Visits (Gulur, Tumkur):</strong> Call or WhatsApp{' '}
              <strong>+91 91086 39241</strong> to schedule a weekend or weekday farm visit or request plot documentation
              details.
            </li>
          </ul>
        </article>
      )}

      {/* ===================== 3. PRIVACY POLICY ===================== */}
      {page === 'PRIVACY' && (
        <article className="km-card" style={articleCardStyle}>
          <div style={{ fontSize: '0.82rem', color: '#6b7280', fontWeight: 600, marginBottom: '0.35rem' }}>
            Last Updated: December 17, 2026
          </div>
          <h2 style={h2Style}>Privacy Policy</h2>
          <p style={pStyle}>
            This Privacy Policy explains how <strong>Karnataka Mandi</strong> (<code>https://karnatakamandi.com</code>,
            referred to as &ldquo;we,&rdquo; &ldquo;our,&rdquo; or &ldquo;us&rdquo;) collects, uses, and safeguards
            information when you visit our website. By accessing or using <code>karnatakamandi.com</code>, you agree to
            the practices described in this policy.
          </p>

          <h3 style={h3Style}>1. Information We Collect</h3>
          <ul style={ulStyle}>
            <li style={liStyle}>
              <strong>Information You Voluntarily Provide:</strong> You can browse live APMC prices, market
              directories, price trends, and government scheme guides without creating an account or submitting personal
              details. If you choose to contact us via WhatsApp, phone (<code>+91 91086 39241</code>), or email
              regarding <strong>DGS FarmVille</strong> produce orders or <strong>Managed Farmland</strong> inquiries,
              we receive the name, phone number, and message details you voluntarily share to respond to your request.
            </li>
            <li style={liStyle}>
              <strong>Automatically Collected Technical Data:</strong> When you visit <code>karnatakamandi.com</code>,
              our hosting provider (<strong>Cloudflare</strong>) and standard web servers automatically process basic
              technical data—such as your IP address, browser type, device type, operating system, referring URL, and
              pages visited—to deliver content securely, prevent abuse, and measure overall site performance.
            </li>
          </ul>

          <h3 style={h3Style}>2. Cookies and Advertising (Google AdSense)</h3>
          <p style={pStyle}>
            We use cookies and similar technologies to improve site functionality, analyze traffic, and display
            advertisements through <strong>Google AdSense</strong>.
          </p>
          <ul style={ulStyle}>
            <li style={liStyle}>
              <strong>Third-Party Vendors &amp; Google Cookies:</strong> Third-party vendors, including{' '}
              <strong>Google</strong>, use cookies to serve ads based on a user&apos;s prior visits to{' '}
              <code>karnatakamandi.com</code> or other websites on the Internet.
            </li>
            <li style={liStyle}>
              <strong>Advertising Cookies:</strong> Google&apos;s use of advertising cookies enables Google and its
              partners to serve personalized or non-personalized ads to visitors based on their visit to{' '}
              <code>karnatakamandi.com</code> and/or other sites across the web.
            </li>
            <li style={liStyle}>
              <strong>How to Opt Out of Personalized Advertising:</strong> You may opt out of personalized advertising
              by visiting Google&apos;s My Ad Center at{' '}
              <a href="https://myadcenter.google.com" target="_blank" rel="noopener noreferrer" style={linkStyle}>
                myadcenter.google.com
              </a>{' '}
              or{' '}
              <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer" style={linkStyle}>
                adssettings.google.com
              </a>
              . You may also opt out of third-party vendors&apos; use of cookies for personalized advertising by
              visiting{' '}
              <a href="https://www.aboutads.info/choices" target="_blank" rel="noopener noreferrer" style={linkStyle}>
                aboutads.info/choices
              </a>
              .
            </li>
            <li style={liStyle}>
              <strong>Browser Cookie Controls:</strong> You can disable or clear cookies at any time through your web
              browser settings. Disabling cookies will not prevent you from viewing daily mandi prices or scheme
              information on our website.
            </li>
          </ul>

          <h3 style={h3Style}>3. Third-Party Infrastructure &amp; External Links</h3>
          <ul style={ulStyle}>
            <li style={liStyle}>
              <strong>Cloudflare (Hosting, CDN &amp; Security):</strong> Serves static website files, provides DDoS
              protection, and collects privacy-preserving aggregate traffic metrics.
            </li>
            <li style={liStyle}>
              <strong>Supabase (Database Services):</strong> Hosts our structured APMC mandi price records, wholesale
              market directories, and government scheme listings fetched by your browser.
            </li>
            <li style={liStyle}>
              <strong>External Government &amp; Messaging Links:</strong> Our website links to official government portals
              (such as <code>data.gov.in</code>, <code>fruits.karnataka.gov.in</code>,{' '}
              <code>raitamitra.karnataka.gov.in</code>, and <code>pmkisan.gov.in</code>), Google Maps, and WhatsApp (
              <code>wa.me</code>). Once you leave <code>karnatakamandi.com</code>, those third-party websites and apps
              are governed by their own privacy policies.
            </li>
          </ul>

          <h3 style={h3Style}>4. How We Use Information</h3>
          <p style={pStyle}>
            We use collected information strictly to display live mandi rates, historical charts, and agricultural
            scheme information; respond to buyer or farmland site-visit inquiries initiated by you; monitor website
            speed and security against automated attacks; and comply with applicable Indian laws, including the{' '}
            <strong>Digital Personal Data Protection Act (DPDP Act), 2023</strong>, as well as international
            advertising transparency standards.
          </p>

          <h3 style={h3Style}>5. Data Retention &amp; Your Privacy Rights</h3>
          <p style={pStyle}>
            We do not sell, rent, or trade your personal contact information to third parties. Inquiry details shared
            via WhatsApp or email are retained only as long as necessary to fulfill your request or maintain business
            records. Depending on your jurisdiction, you may request access to, correction of, or deletion of personal
            information you have sent us by contacting <code>contact@karnatakamandi.com</code> or calling{' '}
            <code>+91 91086 39241</code>.
          </p>

          <h3 style={h3Style}>6. Children&apos;s Privacy</h3>
          <p style={pStyle}>
            <code>karnatakamandi.com</code> is intended for general audiences, farmers, and agricultural businesses, and
            is not directed to children under the age of 13 (or under 18 without parental consent under Indian law). We
            do not knowingly collect personal data from children.
          </p>

          <h3 style={h3Style}>7. Updates to This Policy</h3>
          <p style={pStyle}>
            We may update this Privacy Policy from time to time to reflect new website features, advertising partners, or
            legal requirements. Any changes will be posted on this page with an updated revision date.
          </p>
        </article>
      )}

      {/* ===================== 4. APMC DATA DISCLAIMER ===================== */}
      {page === 'DISCLAIMER' && (
        <article className="km-card" style={articleCardStyle}>
          <div style={{ fontSize: '0.82rem', color: '#6b7280', fontWeight: 600, marginBottom: '0.35rem' }}>
            Effective Date: December 17, 2026
          </div>
          <h2 style={h2Style}>APMC Data &amp; Government Schemes Disclaimer</h2>

          <h3 style={h3Style}>1. No Government Affiliation</h3>
          <p style={pStyle}>
            <strong>Karnataka Mandi (karnatakamandi.com)</strong> is an independent, privately operated informational
            platform. We are <strong>not</strong> affiliated with, endorsed by, or officially connected to the Government
            of India, the Ministry of Agriculture &amp; Farmers Welfare, the Open Government Data (OGD) Platform India (
            <code>data.gov.in</code>), the Karnataka State Agricultural Marketing Board, or any individual Agricultural
            Produce Market Committee (APMC).
          </p>

          <h3 style={h3Style}>2. Indicative Nature of APMC Mandi Prices</h3>
          <ul style={ulStyle}>
            <li style={liStyle}>
              <strong>Data Source:</strong> Daily commodity prices (Minimum, Modal, and Maximum rates) are retrieved
              from public APIs published by <strong>Agmarknet / Directorate of Marketing &amp; Inspection (DMI)</strong> on{' '}
              <code>data.gov.in</code>.
            </li>
            <li style={liStyle}>
              <strong>Timing &amp; Accuracy:</strong> Market rates are published for informational and educational
              reference only. Auction entries may be delayed, revised by reporting market yards, or omitted on
              non-trading days and holidays.
            </li>
            <li style={liStyle}>
              <strong>Unit Conversions &amp; Coconut Exception:</strong> Most official Agmarknet rates are reported
              per <strong>Quintal (100 kg)</strong>, and switching our toggle to <strong>₹ / Kg</strong> divides those
              figures by 100. However, many Karnataka APMC yards enter <strong>Coconut</strong> and{' '}
              <strong>Tender Coconut</strong> prices per <strong>1,000 nuts</strong> inside the same column (for
              example, ₹30,000 means ₹30 per nut, not ₹300 per kg), while weight-based markets (such as Sirsi APMC)
              report per 100 kg (for example, ₹4,825 = ₹48.25/kg). Karnataka Mandi automatically detects and labels
              per-1,000-nuts entries and divides them by 1,000 to show <strong>₹ / nut</strong>. Copra is always
              reported by weight per Quintal (100 kg). Conversions do not account for retail packaging, moisture
              deductions, grading variations, hamali, commission, or transport charges.
            </li>
            <li style={liStyle}>
              <strong>Verify Before Trading:</strong> Farmers, traders, and buyers must verify live prevailing rates,
              quality grades, and weighment terms directly at the respective local APMC yard before entering into any
              financial transaction.
            </li>
          </ul>

          <h3 style={h3Style}>3. Government Subsidies &amp; Schemes Information</h3>
          <p style={pStyle}>
            Summaries of Karnataka State and Central Government schemes on <code>karnatakamandi.com/schemes</code> are
            compiled from public department portals (<code>raitamitra.karnataka.gov.in</code>,{' '}
            <code>horticulturedir.karnataka.gov.in</code>, <code>fruits.karnataka.gov.in</code>,{' '}
            <code>pmkisan.gov.in</code>, etc.) for convenience. Subsidy percentages, unit cost ceilings,
            caste/category allocations, and application windows are subject to change based on annual budget circulars
            and district-level fund availability. Always confirm current guidelines at your taluk{' '}
            <strong>Raitha Samparka Kendra (RSK)</strong>, Horticulture Office, or Cooperative Bank before incurring
            expenses.
          </p>

          <h3 style={h3Style}>4. Commercial Offerings &amp; External Links</h3>
          <p style={pStyle}>
            Listings or inquiry forms for <strong>DGS FarmVille</strong> agricultural produce and{' '}
            <strong>Managed Farmland</strong> near Gulur, Tumkur District are commercial offerings subject to site
            inspection, plot availability, and separate written agreements. External links to third-party portals and
            maps are provided for user convenience without warranty of uninterrupted availability.
          </p>

          <h3 style={h3Style}>5. Limitation of Liability</h3>
          <p style={pStyle}>
            While we strive to keep data accurate and up to date, <strong>Karnataka Mandi</strong> makes no
            representations or warranties of any kind, express or implied, regarding the completeness, accuracy,
            reliability, or suitability of the prices, charts, or scheme summaries on this website. Any reliance you
            place on such information is strictly at your own risk, and we shall not be liable for any trading loss,
            financial loss, or consequential damages arising from the use of <code>karnatakamandi.com</code>.
          </p>
        </article>
      )}
    </div>
  );
}

const articleCardStyle = {
  padding: '1.75rem',
  lineHeight: 1.65,
  color: '#374151',
};

const h2Style = {
  margin: '0 0 0.85rem',
  fontSize: '1.45rem',
  fontWeight: 700,
  color: '#111827',
};

const h3Style = {
  margin: '1.35rem 0 0.45rem',
  fontSize: '1.05rem',
  fontWeight: 700,
  color: '#42145f',
};

const pStyle = {
  margin: '0 0 0.85rem',
  fontSize: '0.94rem',
};

const ulStyle = {
  margin: '0 0 0.9rem',
  paddingLeft: '1.25rem',
  fontSize: '0.93rem',
};

const liStyle = {
  marginBottom: '0.45rem',
};

const infoBoxStyle = {
  backgroundColor: '#faf7fc',
  border: '1px solid #dfd0ec',
  borderRadius: 8,
  padding: '1rem 1.15rem',
};

const infoLabelStyle = {
  fontSize: '0.75rem',
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
  color: '#42145f',
};

const linkStyle = {
  color: '#42145f',
  fontWeight: 600,
  textDecoration: 'underline',
};