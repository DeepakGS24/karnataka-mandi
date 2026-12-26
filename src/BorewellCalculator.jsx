import { useMemo, useState } from 'react';
import {
  ALL_KARNATAKA_DISTRICTS,
  BOREWELL_ZONES,
  CASING_OPTIONS,
  DISTRICT_TO_ZONE,
  PUMP_HP_SPECS,
  calculateBorewellCost,
  clampCasing,
  clampDepth,
  formatINR,
  suggestPumpHp,
} from './utils/borewellModel';

const BOREWELL_FAQS = [
  {
    qEn: 'How is borewell drilling cost calculated in Karnataka?',
    qKn: 'ಕರ್ನಾಟಕದಲ್ಲಿ ಬೋರ್‌ವೆಲ್ ಕೊರೆಯುವ ವೆಚ್ಚವನ್ನು ಹೇಗೆ ಲೆಕ್ಕಹಾಕಲಾಗುತ್ತದೆ?',
    aEn: 'Contractors calculate agricultural 6.5-inch DTH drilling in progressive cumulative depth slabs (0–300 ft, 301–500 ft, 501–800 ft, 801–1,000 ft, and 1,000+ ft). As depth increases, heavier drill rods, higher diesel burn, and greater air-compressor load step up the per-foot rate by ₹15–₹35/ft per slab. Casing pipe length (MS or PVC) plus bundled rig mobilisation, collars, welding, water injection, and flushing charges are then added to arrive at the bare drilling total.',
    aKn: 'ಗುತ್ತಿಗೆದಾರರು 6.5-ಇಂಚು ಕೃಷಿ DTH ಬೋರ್‌ವೆಲ್ ದರವನ್ನು ಹಂತ-ಹಂತವಾಗಿ (0–300, 301–500, 501–800, 801–1,000 ಮತ್ತು 1,000+ ಅಡಿ) ಲೆಕ್ಕಹಾಕುತ್ತಾರೆ. ಆಳ ಹೆಚ್ಚಾದಂತೆ ಭಾರವಾದ ರಾಡ್, ಡೀಸೆಲ್ ಮತ್ತು ಕಂಪ್ರೆಸರ್ ಒತ್ತಡ ಹೆಚ್ಚುವುದರಿಂದ ಪ್ರತಿ ಅಡಿ ದರ ₹15–₹35 ರಷ್ಟು ಏರುತ್ತದೆ. ಇದಕ್ಕೆ ಕೇಸಿಂಗ್ ಪೈಪ್ (MS/PVC), ರಿಗ್ ಬಾಡಿಗೆ, ಕಾಲರ್, ವೆಲ್ಡಿಂಗ್, ನೀರು ಮತ್ತು ಫ್ಲಶಿಂಗ್ ವೆಚ್ಚಗಳನ್ನು ಸೇರಿಸಲಾಗುತ್ತದೆ.',
  },
  {
    qEn: 'How do I use ISRO Bhuvan (bhuvan.nrsc.gov.in/apps/gwis) before drilling?',
    qKn: 'ಬೋರ್‌ವೆಲ್ ಕೊರೆಯುವ ಮುನ್ನ ISRO ಭುವನ್ (bhuvan.nrsc.gov.in/apps/gwis) ಹೇಗೆ ಬಳಸುವುದು?',
    aEn: 'Open ISRO NRSC’s Bhuvan Ground Water Information System (GWIS), zoom in to your village/survey area, and switch on the geomorphology, lineament/fracture, and groundwater quality layers (potable, salinity, and fluoride indicators). Because Bhuvan maps are published at 1:50,000 scale (~100 m spatial accuracy), use them to screen promising zones first—then confirm the exact 6.5-inch drilling spot on-site with a qualified hydrogeologist or electrical resistivity (VES) survey.',
    aKn: 'ISRO NRSC ಯ ಭುವನ್ ಅಂತರ್ಜಲ ಮಾಹಿತಿ ವ್ಯವಸ್ಥೆ (GWIS) ತೆರೆದು ನಿಮ್ಮ ಗ್ರಾಮ/ಭೂಮಿಗೆ ಜೂಮ್ ಮಾಡಿ. ಭೂ-ರಚನೆ (rock formation), ಬಿರುಕು/ಲೈನಿಯಮೆಂಟ್ ರೇಖೆಗಳು ಮತ್ತು ನೀರಿನ ಗುಣಮಟ್ಟ (ಉಪ್ಪು/ಫ್ಲೋರೈಡ್/ಕುಡಿಯಲು ಯೋಗ್ಯ) ಪದರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ. ಭುವನ್ ನಕ್ಷೆಗಳು 1:50,000 ಪ್ರಮಾಣದಲ್ಲಿ (~100 ಮೀ ನಿಖರತೆ) ಇರುವುದರಿಂದ, ಇದನ್ನು ಪ್ರಾಥಮಿಕ ಪರಿಶೀಲನೆಗೆ ಬಳಸಿ; ನಿಖರವಾದ 6.5-ಇಂಚು ಪಾಯಿಂಟ್‌ಗೆ ಸ್ಥಳೀಯ ಭೂವಿಜ್ಞಾನಿ ಅಥವಾ ರೆಸಿಸ್ಟಿವಿಟಿ (VES) ಸಮೀಕ್ಷೆ ಮಾಡಿಸಿ.',
  },
  {
    qEn: 'When should I choose MS steel casing vs. PVC casing?',
    qKn: 'MS ಸ್ಟೀಲ್ ಕೇಸಿಂಗ್ ಮತ್ತು PVC ಕೇಸಿಂಗ್ — ಯಾವಾಗ ಯಾವುದನ್ನು ಆಯ್ಕೆಮಾಡಬೇಕು?',
    aEn: 'Heavy MS (Mild Steel) casing (~₹310/ft typical) is strongly recommended for deep hard-rock borewells in Tumakuru, Kolar, Chikkaballapura, Bengaluru Rural, and North Karnataka black-cotton/weathered-soil zones because it resists soil collapse and high rig pressure. 6" Heavy PVC casing (~₹140/ft) is a cost-effective choice only for shallower, stable formations (generally under 400–500 ft).',
    aKn: 'ತುಮಕೂರು, ಕೋಲಾರ, ಚಿಕ್ಕಬಳ್ಳಾಪುರ, ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ ಮತ್ತು ಉತ್ತರ ಕರ್ನಾಟಕದ ಕಪ್ಪು ಮಣ್ಣಿನ ಪ್ರದೇಶಗಳಲ್ಲಿ ಆಳವಾದ ಬೋರ್‌ವೆಲ್‌ಗಳಿಗೆ ಹೆವಿ MS ಸ್ಟೀಲ್ ಕೇಸಿಂಗ್ (~₹310/ಅಡಿ) ಉತ್ತಮ; ಇದು ಮಣ್ಣು ಕುಸಿಯದಂತೆ ತಡೆಯುತ್ತದೆ. 6" ಹೆವಿ PVC ಕೇಸಿಂಗ್ (~₹140/ಅಡಿ) ಕಡಿಮೆ ಆಳದ (400–500 ಅಡಿ ಒಳಗಿನ) ಸ್ಥಿರ ಭೂಮಿಗೆ ಮಾತ್ರ ಸೂಕ್ತ.',
  },
  {
    qEn: 'Is registration required before drilling a borewell in Karnataka?',
    qKn: 'ಕರ್ನಾಟಕದಲ್ಲಿ ಬೋರ್‌ವೆಲ್ ಕೊರೆಯುವ ಮೊದಲು ನೋಂದಣಿ ಅಥವಾ ಅನುಮತಿ ಅಗತ್ಯವಿದೆಯೇ?',
    aEn: 'Yes. Under the Karnataka Ground Water (Regulation & Control of Development and Management) Act, farmers in notified over-exploited taluks (including parts of Kolar, Chikkaballapura, Bengaluru Rural, Tumakuru, and Chitradurga) must seek prior permission or register the borewell with the Karnataka Ground Water Authority (KGWA) / local panchayat or taluk office, and engage only KGWA-registered drilling rigs.',
    aKn: 'ಹೌದು. ಕರ್ನಾಟಕ ಅಂತರ್ಜಲ ನಿಯಂತ್ರಣ ಕಾಯ್ದೆಯ ಪ್ರಕಾರ, ಅಧಿಸೂಚಿತ ತಾಲ್ಲೂಕುಗಳಲ್ಲಿ (ಕೋಲಾರ, ಚಿಕ್ಕಬಳ್ಳಾಪುರ, ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ, ತುಮಕೂರು, ಚಿತ್ರದುರ್ಗ ಮುಂತಾದ ಭಾಗಗಳು) ಬೋರ್‌ವೆಲ್ ಕೊರೆಯುವ ಮುನ್ನ ಅಂತರ್ಜಲ ಪ್ರಾಧಿಕಾರ (KGWA) / ಸ್ಥಳೀಯ ಪಂಚಾಯಿತಿ ಅಥವಾ ತಾಲ್ಲೂಕು ಕಚೇರಿಯಲ್ಲಿ ಅನುಮತಿ/ನೋಂದಣಿ ಪಡೆಯಬೇಕು ಮತ್ತು ನೋಂದಾಯಿತ ರಿಗ್ ಏಜೆನ್ಸಿಯನ್ನೇ ಬಳಸಬೇಕು.',
  },
  {
    qEn: 'Which Karnataka government schemes help fund irrigation borewells and pumps?',
    qKn: 'ನೀರಾವರಿ ಬೋರ್‌ವೆಲ್ ಮತ್ತು ಪಂಪ್‌ಗೆ ಸಹಾಯಧನ ನೀಡುವ ಕರ್ನಾಟಕ ಸರ್ಕಾರದ ಯೋಜನೆಗಳು ಯಾವುವು?',
    aEn: 'Ganga Kalyana supports eligible small and marginal SC/ST, backward-class, and minority farmers with ₹2 lakh to ₹4.5 lakh unit-cost assistance (with higher ceilings in Tumakuru, Kolar, Chikkaballapura, Ramanagara, and Bengaluru Rural). Once you have an un-electrified water source, PM-KUSUM Component-B provides ~80% combined Central + State subsidy on standalone 3–7.5 HP solar irrigation pumps. Keep your FRUITS Farmer ID (FID) ready before applying and verify annual deadlines at your taluk office or RSK.',
    aKn: 'ಗಂಗಾ ಕಲ್ಯಾಣ ಯೋಜನೆಯು ಅರ್ಹ SC/ST, ಹಿಂದುಳಿದ ವರ್ಗ ಮತ್ತು ಅಲ್ಪಸಂಖ್ಯಾತ ಸಣ್ಣ/ಅತಿ ಸಣ್ಣ ರೈತರಿಗೆ ₹2 ಲಕ್ಷದಿಂದ ₹4.5 ಲಕ್ಷದವರೆಗೆ ಸಹಾಯ ನೀಡುತ್ತದೆ (ತುಮಕೂರು, ಕೋಲಾರ, ಚಿಕ್ಕಬಳ್ಳಾಪುರ, ರಾಮನಗರ ಮತ್ತು ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರಕ್ಕೆ ಹೆಚ್ಚಿನ ಮಿತಿ). ವಿದ್ಯುತ್ ರಹಿತ ನೀರಿನ ಮೂಲಕ್ಕೆ PM-KUSUM ಯೋಜನೆಯಡಿ ಸೋಲಾರ್ ಪಂಪ್‌ಗೆ ~80% ಒಟ್ಟು ಸಹಾಯಧನ ಸಿಗುತ್ತದೆ. ಅರ್ಜಿ ಸಲ್ಲಿಸುವ ಮುನ್ನ FRUITS ರೈತ ID (FID) ಸಿದ್ಧವಿಟ್ಟುಕೊಳ್ಳಿ ಮತ್ತು ಪ್ರಸ್ತುತ ವರ್ಷದ ಮಾರ್ಗಸೂಚಿಗಾಗಿ RSK/ತಾಲ್ಲೂಕು ಕಚೇರಿಯನ್ನು ಸಂಪರ್ಕಿಸಿ.',
  },
];

export default function BorewellCalculator({ lang = 'EN', onNavigate }) {
  const isKn = lang === 'KN';
  const L = (en, kn) => (isKn ? kn : en);

  const [zoneId, setZoneId] = useState('SOUTH_HARD_ROCK');
  const [district, setDistrict] = useState('Tumakuru');
  const [depthFt, setDepthFt] = useState(700);
  const [casingFt, setCasingFt] = useState(60);
  const [casingType, setCasingType] = useState('MS');
  const [includePump, setIncludePump] = useState(false);
  const [pumpHpMode, setPumpHpMode] = useState('AUTO'); // 'AUTO' | '3' | '5' | '7.5' | '10'
  const [includeGst, setIncludeGst] = useState(false);

  const effectiveHp = pumpHpMode === 'AUTO' ? suggestPumpHp(depthFt) : Number(pumpHpMode);

  const estimate = useMemo(
    () =>
      calculateBorewellCost({
        zoneId,
        district,
        depthFt,
        casingFt,
        casingType,
        includePump,
        pumpHp: effectiveHp,
        includeGst,
      }),
    [zoneId, district, depthFt, casingFt, casingType, includePump, effectiveHp, includeGst]
  );

  const handleZoneChange = (nextZoneId) => {
    const z = BOREWELL_ZONES.find((item) => item.id === nextZoneId);
    if (!z) return;
    setZoneId(nextZoneId);
    if (!z.districts.includes(district)) {
      setDistrict('');
    }
    setDepthFt(z.defaultDepth);
    setCasingFt(z.defaultCasingFt);
  };

  const handleDistrictChange = (nextDistrict) => {
    setDistrict(nextDistrict);
    if (nextDistrict && DISTRICT_TO_ZONE[nextDistrict]) {
      const mappedZoneId = DISTRICT_TO_ZONE[nextDistrict];
      if (mappedZoneId !== zoneId) {
        const z = BOREWELL_ZONES.find((item) => item.id === mappedZoneId);
        setZoneId(mappedZoneId);
        if (z) {
          setCasingFt(z.defaultCasingFt);
        }
      }
    }
  };

  const handleShareWhatsApp = () => {
    const locLabel = estimate.district
      ? `${estimate.district} (${isKn ? estimate.zone.shortKn : estimate.zone.shortEn})`
      : isKn ? estimate.zone.shortKn : estimate.zone.shortEn;
    const casingLabel = isKn
      ? CASING_OPTIONS[estimate.casingType].shortKn
      : CASING_OPTIONS[estimate.casingType].shortEn;

    const lines = isKn
      ? [
          '*ಕರ್ನಾಟಕ ಕೃಷಿ ಬೋರ್‌ವೆಲ್ ಅಂದಾಜು ವೆಚ್ಚ (2027)*',
          `ಪ್ರದೇಶ: ${locLabel}`,
          `ಆಳ: ${estimate.depthFt} ಅಡಿ (6.5" DTH)`,
          `ಕೇಸಿಂಗ್: ${estimate.casingFt} ಅಡಿ ${casingLabel}`,
          `ಕೊರೆಯುವ ವೆಚ್ಚ: ${formatINR(estimate.drillingSubtotal.low)} – ${formatINR(estimate.drillingSubtotal.high)}`,
          `ಕೇಸಿಂಗ್ + ರಿಗ್ ವೆಚ್ಚ: ${formatINR(estimate.casing.typical + estimate.rigCharges.typical)} (ಸಾಮಾನ್ಯ)`,
          ...(estimate.pumpPackage
            ? [`ಪಂಪ್/ಪೈಪ್/ಕೇಬಲ್ (${estimate.pumpPackage.hp} HP): ~${formatINR(estimate.pumpPackage.subtotal.typical)}`]
            : []),
          ...(estimate.includeGst ? [`GST (18%): ~${formatINR(estimate.gst.typical)}`] : []),
          `*ಅಂದಾಜು ಒಟ್ಟು ವ್ಯಾಪ್ತಿ: ${formatINR(estimate.grandTotal.low)} – ${formatINR(estimate.grandTotal.high)}*`,
          `ಸಾಮಾನ್ಯ ಅಂದಾಜು: ${formatINR(estimate.grandTotal.typical)}`,
          'ಲೆಕ್ಕಾಚಾರ ಮಾಡಿ: https://karnatakamandi.com/borewell-calculator',
        ]
      : [
          '*Karnataka Agricultural Borewell Cost Estimate (2027)*',
          `Region: ${locLabel}`,
          `Target Depth: ${estimate.depthFt} ft (6.5" DTH)`,
          `Casing: ${estimate.casingFt} ft ${casingLabel}`,
          `Drilling (Slabs): ${formatINR(estimate.drillingSubtotal.low)} – ${formatINR(estimate.drillingSubtotal.high)}`,
          `Casing + Rig Charges (Typical): ${formatINR(estimate.casing.typical + estimate.rigCharges.typical)}`,
          ...(estimate.pumpPackage
            ? [`Pump, Pipes & Panel (${estimate.pumpPackage.hp} HP): ~${formatINR(estimate.pumpPackage.subtotal.typical)}`]
            : []),
          ...(estimate.includeGst ? [`GST (18%): ~${formatINR(estimate.gst.typical)}`] : []),
          `*Estimated Total Range: ${formatINR(estimate.grandTotal.low)} – ${formatINR(estimate.grandTotal.high)}*`,
          `Typical Estimate: ${formatINR(estimate.grandTotal.typical)}`,
          'Calculate yours: https://karnatakamandi.com/borewell-calculator',
        ];

    window.open(`https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`, '_blank');
  };

  return (
    <div className="km-borewell-wrap">
      {/* Step 1 — Pre-Drilling Groundwater & Rock Check Card (ISRO Bhuvan GWIS) */}
      <section
        className="km-card"
        aria-label={L('ISRO Bhuvan Pre-Drilling Check', 'ISRO ಭುವನ್ ಅಂತರ್ಜಲ ಪರಿಶೀಲನೆ')}
        style={{
          marginBottom: '1.25rem',
          background: 'linear-gradient(135deg, #f6f1fa 0%, #ffffff 100%)',
          border: '1px solid #dfd0ec',
          borderLeft: '5px solid #42145f',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '1rem',
          }}
        >
          <div style={{ flex: '1 1 460px' }}>
            <span
              style={{
                display: 'inline-block',
                backgroundColor: '#42145f',
                color: '#ffffff',
                fontSize: '0.72rem',
                fontWeight: 700,
                padding: '0.2rem 0.6rem',
                borderRadius: 999,
                letterSpacing: '0.03em',
                marginBottom: '0.45rem',
              }}
            >
              {L('RECOMMENDED BEFORE HIRING A RIG', 'ರಿಗ್ ಕರೆಸುವ ಮೊದಲು ಶಿಫಾರಸು ಮಾಡಲಾಗಿದೆ')}
            </span>

            <h2 style={{ margin: 0, fontSize: '1.14rem', fontWeight: 700, color: '#42145f', lineHeight: 1.35 }}>
              {L(
                "Step 1: Check Your Area's Rock & Fracture Zones on ISRO Bhuvan",
                'ಹಂತ 1: ISRO ಭುವನ್ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ನಿಮ್ಮ ಭಾಗದ ಬಂಡೆ ಮತ್ತು ಅಂತರ್ಜಲ ವಲಯ ಪರಿಶೀಲಿಸಿ'
              )}
            </h2>

            <p style={{ margin: '0.45rem 0 0', fontSize: '0.9rem', color: '#374151', lineHeight: 1.6 }}>
              {L(
                "Before hiring a drilling rig, open ISRO NRSC's official Bhuvan Ground Water Information System (GWIS) to inspect your area's local rock formations, fracture/lineament lines, and village water quality (potable, salinity, and fluoride indicators).",
                'ಡ್ರಿಲ್ಲಿಂಗ್ ರಿಗ್ ಕರೆಸುವ ಮೊದಲು ISRO NRSC ಯ ಅಧಿಕೃತ ಭುವನ್ ಅಂತರ್ಜಲ ಮಾಹಿತಿ ವ್ಯವಸ್ಥೆ (GWIS) ತೆರೆದು ನಿಮ್ಮ ಭಾಗದ ಬಂಡೆ ರಚನೆ, ಬಿರುಕು/ಲೈನಿಯಮೆಂಟ್ ರೇಖೆಗಳು ಮತ್ತು ಗ್ರಾಮದ ನೀರಿನ ಗುಣಮಟ್ಟ (ಕುಡಿಯಲು ಯೋಗ್ಯ, ಉಪ್ಪು ಮತ್ತು ಫ್ಲೋರೈಡ್ ಸೂಚಕಗಳು) ಪರಿಶೀಲಿಸಿ.'
              )}
            </p>
          </div>

          <a
            href="https://bhuvan.nrsc.gov.in/apps/gwis"
            target="_blank"
            rel="noopener noreferrer"
            className="km-primary-btn"
            style={{
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.68rem 1.25rem',
              fontSize: '0.9rem',
              whiteSpace: 'nowrap',
              alignSelf: 'center',
            }}
          >
            <span>{L('Open ISRO Bhuvan GWIS ↗', 'ISRO ಭುವನ್ GWIS ತೆರೆಯಿರಿ ↗')}</span>
          </a>
        </div>

        <div
          style={{
            marginTop: '0.85rem',
            padding: '0.6rem 0.85rem',
            borderRadius: 6,
            backgroundColor: '#fef3c7',
            border: '1px solid #fcd34d',
            fontSize: '0.8rem',
            color: '#92400e',
            lineHeight: 1.5,
          }}
        >
          <strong>{L('Spatial Accuracy Note:', 'ನಿಖರತೆಯ ಸೂಚನೆ:')}</strong>{' '}
          {L(
            'ISRO Bhuvan GWIS maps are compiled at 1:50,000 scale (~100 m spatial accuracy). Use Bhuvan to screen promising zones in your village first, then confirm the exact 6.5-inch drilling point on-site through a qualified local hydrogeologist or electrical resistivity (VES) survey.',
            'ISRO ಭುವನ್ GWIS ನಕ್ಷೆಗಳು 1:50,000 ಪ್ರಮಾಣದಲ್ಲಿ (~100 ಮೀ ನಿಖರತೆ) ಲಭ್ಯವಿವೆ. ಮೊದಲು ಭುವನ್ ಮೂಲಕ ನಿಮ್ಮ ಗ್ರಾಮದ ಉತ್ತಮ ವಲಯವನ್ನು ಗುರುತಿಸಿ, ನಂತರ ನಿಖರವಾದ 6.5-ಇಂಚು ಬೋರ್‌ವೆಲ್ ಪಾಯಿಂಟ್‌ನ್ನು ಸ್ಥಳೀಯ ಭೂವಿಜ್ಞಾನಿ ಅಥವಾ ರೆಸಿಸ್ಟಿವಿಟಿ (VES) ಸಮೀಕ್ಷೆಯ ಮೂಲಕ ಸ್ಥಳದಲ್ಲೇ ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.'
          )}
        </div>
      </section>

      {/* Main 2-Column Calculator Grid */}
      <div className="km-borewell-grid">
        {/* Left: Interactive Controls Card */}
        <section className="km-card" aria-label={L('Borewell Inputs', 'ಬೋರ್‌ವೆಲ್ ಮಾಹಿತಿ')}>
          <h2 style={{ margin: '0 0 0.25rem', fontSize: '1.12rem', fontWeight: 700, color: '#42145f' }}>
            {L('Step 2: Estimate Karnataka Borewell Cost', 'ಹಂತ 2: ಕರ್ನಾಟಕ ಬೋರ್‌ವೆಲ್ ಅಂದಾಜು ವೆಚ್ಚ ಲೆಕ್ಕಹಾಕಿ')}
          </h2>
          <p style={{ margin: '0 0 1.15rem', fontSize: '0.84rem', color: '#4b5563' }}>
            {L(
              'Based on indicative 2027 Karnataka 6.5-inch agricultural borewell drilling slabs.',
              '2027 ರ ಕರ್ನಾಟಕದ 6.5-ಇಂಚು ಕೃಷಿ ಬೋರ್‌ವೆಲ್ ಸೂಚ್ಯಂಕ ದರಗಳನ್ನು ಆಧರಿಸಿದೆ.'
            )}
          </p>

          {/* Geological Zone Quick Presets */}
          <div style={{ marginBottom: '1rem' }}>
            <label style={labelStyle}>
              {L('Geological Zone Preset', 'ಭೂಗರ್ಭ ವಲಯ ಆಯ್ಕೆ')}
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginTop: '0.35rem' }}>
              {BOREWELL_ZONES.map((z) => (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => handleZoneChange(z.id)}
                  className={`km-pill ${zoneId === z.id ? 'km-pill-active' : ''}`}
                  style={{ fontSize: '0.8rem', padding: '0.4rem 0.85rem' }}
                >
                  {isKn ? z.shortKn : z.shortEn}
                </button>
              ))}
            </div>
            <div
              style={{
                marginTop: '0.5rem',
                padding: '0.55rem 0.75rem',
                borderRadius: 6,
                backgroundColor: '#f6f1fa',
                border: '1px solid #dfd0ec',
                fontSize: '0.8rem',
                color: '#4b5563',
                lineHeight: 1.45,
              }}
            >
              <strong style={{ color: '#42145f' }}>
                {isKn ? estimate.zone.nameKn : estimate.zone.nameEn}:
              </strong>{' '}
              {isKn ? estimate.zone.geologyNoteKn : estimate.zone.geologyNoteEn}{' '}
              <span style={{ color: '#6b21a8', fontWeight: 600 }}>
                ({L('Typical depth', 'ಸಾಮಾನ್ಯ ಆಳ')}: {isKn ? estimate.zone.typicalDepthRangeKn : estimate.zone.typicalDepthRangeEn})
              </span>
            </div>
          </div>

          {/* District Dropdown (All 31 Karnataka Districts) */}
          <div style={{ marginBottom: '1.1rem' }}>
            <label htmlFor="km-bw-district" style={labelStyle}>
              {L('District (Auto-selects rock zone)', 'ಜಿಲ್ಲೆ (ವಲಯ ಸ್ವಯಂ ಆಯ್ಕೆಯಾಗುತ್ತದೆ)')}
            </label>
            <select
              id="km-bw-district"
              className="km-input"
              style={{ width: '100%', marginTop: '0.3rem' }}
              value={district}
              onChange={(e) => handleDistrictChange(e.target.value)}
            >
              <option value="">
                {L('— Choose Karnataka District (Optional) —', '— ಕರ್ನಾಟಕದ ಜಿಲ್ಲೆ ಆಯ್ಕೆಮಾಡಿ (ಐಚ್ಛಿಕ) —')}
              </option>
              {ALL_KARNATAKA_DISTRICTS.map(({ district: d }) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            {estimate.isHighSlabGangaKalyana && (
              <div style={{ marginTop: '0.35rem', fontSize: '0.78rem', color: '#065f46', fontWeight: 600 }}>
                {L(
                  `✓ ${estimate.district} qualifies for the higher Ganga Kalyana subsidy slab (up to ₹4.5 Lakh for eligible farmers).`,
                  `✓ ${estimate.district} ಜಿಲ್ಲೆಯು ಗಂಗಾ ಕಲ್ಯಾಣದ ಹೆಚ್ಚಿನ ಸಹಾಯಧನ ಮಿತಿಗೆ (ಅರ್ಹ ರೈತರಿಗೆ ₹4.5 ಲಕ್ಷದವರೆಗೆ) ಒಳಪಟ್ಟಿದೆ.`
                )}
              </div>
            )}
          </div>

          {/* Target Depth Slider + Number Input */}
          <div style={{ marginBottom: '1.15rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
              <label htmlFor="km-bw-depth" style={labelStyle}>
                {L('Target Drilling Depth (ft)', 'ಗುರಿ ಕೊರೆಯುವ ಆಳ (ಅಡಿ)')}
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <input
                  id="km-bw-depth-num"
                  type="number"
                  min={100}
                  max={1400}
                  step={10}
                  className="km-input km-bw-num-input"
                  value={depthFt}
                  onChange={(e) => setDepthFt(Number(e.target.value) || 0)}
                  onBlur={() => setDepthFt((v) => clampDepth(v))}
                />
                <span style={{ fontSize: '0.82rem', color: '#6b7280', fontWeight: 600 }}>{L('ft', 'ಅಡಿ')}</span>
              </div>
            </div>
            <input
              id="km-bw-depth"
              type="range"
              min={100}
              max={1400}
              step={10}
              value={clampDepth(depthFt)}
              onChange={(e) => setDepthFt(Number(e.target.value))}
              className="km-bw-slider"
            />
            <div className="km-bw-slider-ticks">
              <span>100 ft</span>
              <span>500 ft</span>
              <span>800 ft</span>
              <span>1,100 ft</span>
              <span>1,400 ft</span>
            </div>
          </div>

          {/* Casing Pipe Length Slider + Number Input */}
          <div style={{ marginBottom: '1.15rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
              <label htmlFor="km-bw-casing" style={labelStyle}>
                {L('Casing Pipe Length (ft)', 'ಕೇಸಿಂಗ್ ಪೈಪ್ ಉದ್ದ (ಅಡಿ)')}
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <input
                  id="km-bw-casing-num"
                  type="number"
                  min={20}
                  max={150}
                  step={5}
                  className="km-input km-bw-num-input"
                  value={casingFt}
                  onChange={(e) => setCasingFt(Number(e.target.value) || 0)}
                  onBlur={() => setCasingFt((v) => clampCasing(v))}
                />
                <span style={{ fontSize: '0.82rem', color: '#6b7280', fontWeight: 600 }}>{L('ft', 'ಅಡಿ')}</span>
              </div>
            </div>
            <input
              id="km-bw-casing"
              type="range"
              min={20}
              max={150}
              step={5}
              value={clampCasing(casingFt)}
              onChange={(e) => setCasingFt(Number(e.target.value))}
              className="km-bw-slider"
            />
            <div className="km-bw-slider-ticks">
              <span>20 ft</span>
              <span>50 ft</span>
              <span>80 ft</span>
              <span>120 ft</span>
              <span>150 ft</span>
            </div>
          </div>

          {/* Casing Material Toggle */}
          <div style={{ marginBottom: '1.15rem' }}>
            <label style={labelStyle}>
              {L('Casing Pipe Material', 'ಕೇಸಿಂಗ್ ಪೈಪ್ ವಿಧ')}
            </label>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.35rem' }}>
              {Object.values(CASING_OPTIONS).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCasingType(opt.id)}
                  className={`km-pill ${casingType === opt.id ? 'km-pill-active' : ''}`}
                >
                  {isKn ? opt.labelKn : opt.labelEn}
                </button>
              ))}
            </div>
            <div style={{ marginTop: '0.35rem', fontSize: '0.79rem', color: '#4b5563' }}>
              {isKn ? CASING_OPTIONS[casingType].noteKn : CASING_OPTIONS[casingType].noteEn}
            </div>
            {casingType === 'PVC' && estimate.depthFt > 500 && (
              <div
                style={{
                  marginTop: '0.45rem',
                  fontSize: '0.78rem',
                  color: '#92400e',
                  backgroundColor: '#fef3c7',
                  border: '1px solid #fcd34d',
                  borderRadius: 6,
                  padding: '0.45rem 0.65rem',
                }}
              >
                {L(
                  '⚠️ Above 500 ft in hard rock, Heavy MS Steel casing is generally safer than PVC against soil collapse.',
                  '⚠️ 500 ಅಡಿಗಿಂತ ಆಳದ ಗಟ್ಟಿ ಕಲ್ಲಿನ ಬೋರ್‌ವೆಲ್‌ಗಳಲ್ಲಿ ಮಣ್ಣು ಕುಸಿಯದಂತೆ ತಡೆಯಲು PVC ಗಿಂತ MS ಸ್ಟೀಲ್ ಕೇಸಿಂಗ್ ಸುರಕ್ಷಿತ.'
                )}
              </div>
            )}
          </div>

          {/* Optional Add-Ons */}
          <div
            style={{
              borderTop: '1px solid #e5e7eb',
              paddingTop: '1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
            }}
          >
            <label style={checkboxLabelStyle}>
              <input
                type="checkbox"
                checked={includePump}
                onChange={(e) => setIncludePump(e.target.checked)}
                style={{ width: 17, height: 17, accentColor: '#42145f', cursor: 'pointer', flexShrink: 0 }}
              />
              <span>
                <strong>
                  {L('Complete Working Borewell (Include Pump & Accessories)', 'ಸಂಪೂರ್ಣ ಬೋರ್‌ವೆಲ್ (ಪಂಪ್, ಪೈಪ್ ಮತ್ತು ಕೇಬಲ್ ಸೇರಿಸಿ)')}
                </strong>
                <span style={{ display: 'block', fontSize: '0.78rem', color: '#6b7280', fontWeight: 400 }}>
                  {L(
                    'Adds submersible pump (3–10 HP), HDPE/column pipes, flat cable, starter panel & lowering.',
                    'ಸಬ್‌ಮರ್ಸಿಬಲ್ ಪಂಪ್ (3–10 HP), HDPE/ಕಾಲಂ ಪೈಪ್, ಕೇಬಲ್, ಸ್ಟಾರ್ಟರ್ ಪ್ಯಾನೆಲ್ ಮತ್ತು ಅಳವಡಿಕೆ ವೆಚ್ಚ ಸೇರುತ್ತದೆ.'
                  )}
                </span>
              </span>
            </label>

            {includePump && (
              <div style={{ paddingLeft: '1.65rem' }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#42145f', marginBottom: '0.35rem' }}>
                  {L(
                    `Pump Capacity (Auto-suggested for ${estimate.depthFt} ft: ${suggestPumpHp(estimate.depthFt)} HP)`,
                    `ಪಂಪ್ ಸಾಮರ್ಥ್ಯ (${estimate.depthFt} ಅಡಿಗೆ ಸೂಚಿಸಿದ ಸಾಮರ್ಥ್ಯ: ${suggestPumpHp(estimate.depthFt)} HP)`
                  )}
                </div>
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => setPumpHpMode('AUTO')}
                    className={`km-pill ${pumpHpMode === 'AUTO' ? 'km-pill-active' : ''}`}
                    style={{ fontSize: '0.78rem', padding: '0.3rem 0.7rem' }}
                  >
                    {L(`Auto (${suggestPumpHp(estimate.depthFt)} HP)`, `ಸ್ವಯಂ (${suggestPumpHp(estimate.depthFt)} HP)`)}
                  </button>
                  {Object.keys(PUMP_HP_SPECS).map((hp) => (
                    <button
                      key={hp}
                      type="button"
                      onClick={() => setPumpHpMode(hp)}
                      className={`km-pill ${pumpHpMode === hp ? 'km-pill-active' : ''}`}
                      style={{ fontSize: '0.78rem', padding: '0.3rem 0.7rem' }}
                    >
                      {hp} HP
                    </button>
                  ))}
                </div>
              </div>
            )}

            <label style={checkboxLabelStyle}>
              <input
                type="checkbox"
                checked={includeGst}
                onChange={(e) => setIncludeGst(e.target.checked)}
                style={{ width: 17, height: 17, accentColor: '#42145f', cursor: 'pointer', flexShrink: 0 }}
              />
              <span>
                <strong>{L('Include 18% GST', '18% GST ಸೇರಿಸಿ')}</strong>
                <span style={{ display: 'block', fontSize: '0.78rem', color: '#6b7280', fontWeight: 400 }}>
                  {L(
                    'Add indicative 18% GST when taking formal contractor tax invoices.',
                    'ಅಧಿಕೃತ ತೆರಿಗೆ ಬಿಲ್ (Tax Invoice) ಪಡೆಯುವಾಗ 18% GST ಸೇರಿಸಿ.'
                  )}
                </span>
              </span>
            </label>
          </div>
        </section>

        {/* Right: Itemized Cost Breakdown Card */}
        <section className="km-card" aria-label={L('Cost Breakdown', 'ವೆಚ್ಚದ ವಿವರ')} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Headline Total Range Box */}
          <div
            style={{
              background: 'linear-gradient(135deg, #280a3b 0%, #42145f 65%, #6b21a8 100%)',
              color: '#ffffff',
              borderRadius: 10,
              padding: '1.25rem 1.35rem',
            }}
          >
            <div style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#e9d8fd' }}>
              {includePump
                ? L('Estimated Complete Working Borewell', 'ಸಂಪೂರ್ಣ ಬೋರ್‌ವೆಲ್ ಅಂದಾಜು ವೆಚ್ಚ')
                : L('Estimated Bare Drilling Cost', 'ಬೋರ್‌ವೆಲ್ ಕೊರೆಯುವ ಅಂದಾಜು ವೆಚ್ಚ')}
              {includeGst ? L(' (incl. 18% GST)', ' (18% GST ಸಹಿತ)') : L(' (excl. GST)', ' (GST ರಹಿತ)')}
            </div>

            <div style={{ marginTop: '0.35rem', fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.2 }}>
              {formatINR(estimate.grandTotal.low)} – {formatINR(estimate.grandTotal.high)}
            </div>

            <div
              style={{
                marginTop: '0.65rem',
                paddingTop: '0.65rem',
                borderTop: '1px solid rgba(255, 255, 255, 0.2)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.5rem',
                fontSize: '0.88rem',
              }}
            >
              <span>
                {L('Typical Mid-Range:', 'ಸಾಮಾನ್ಯ ಮಧ್ಯಮ ವೆಚ್ಚ:')}{' '}
                <strong style={{ color: '#fde047', fontSize: '1.05rem' }}>
                  {formatINR(estimate.grandTotal.typical)}
                </strong>
              </span>
              <span style={{ opacity: 0.9, fontSize: '0.82rem' }}>
                {estimate.depthFt} ft • {estimate.casingFt} ft {estimate.casingType}
                {estimate.pumpPackage ? ` • ${estimate.pumpPackage.hp} HP` : ''}
              </span>
            </div>
          </div>

          {/* Progressive Slab-by-Slab Drilling Table */}
          <div>
            <h3 style={{ margin: '0 0 0.5rem', fontSize: '0.96rem', fontWeight: 700, color: '#1f2937' }}>
              {L('Progressive Depth-Slab Drilling Breakdown', 'ಹಂತವಾರು ಕೊರೆಯುವ ವೆಚ್ಚದ ವಿವರ')}
            </h3>
            <div style={{ overflowX: 'auto', border: '1px solid #e5e7eb', borderRadius: 8 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f6f1fa', color: '#42145f', textAlign: 'left' }}>
                    <th style={thStyle}>{L('Depth Slab', 'ಆಳದ ಹಂತ')}</th>
                    <th style={{ ...thStyle, textAlign: 'right' }}>{L('Feet', 'ಅಡಿ')}</th>
                    <th style={{ ...thStyle, textAlign: 'right' }}>{L('Rate / ft', 'ದರ / ಅಡಿ')}</th>
                    <th style={{ ...thStyle, textAlign: 'right' }}>{L('Typical (Range)', 'ಸಾಮಾನ್ಯ (ವ್ಯಾಪ್ತಿ)')}</th>
                  </tr>
                </thead>
                <tbody>
                  {estimate.slabBreakdown.map((slab) => (
                    <tr key={slab.label} style={{ borderTop: '1px solid #f1f5f9' }}>
                      <td style={{ ...tdStyle, fontWeight: 600, color: '#111827' }}>{slab.label}</td>
                      <td style={{ ...tdStyle, textAlign: 'right' }}>{slab.feet}</td>
                      <td style={{ ...tdStyle, textAlign: 'right', color: '#4b5563' }}>
                        ₹{slab.rates.low}–₹{slab.rates.high}
                      </td>
                      <td style={{ ...tdStyle, textAlign: 'right' }}>
                        <strong style={{ color: '#42145f' }}>{formatINR(slab.typical)}</strong>
                        <div style={{ fontSize: '0.72rem', color: '#6b7280' }}>
                          {formatINR(slab.low)}–{formatINR(slab.high)}
                        </div>
                      </td>
                    </tr>
                  ))}
                  <tr style={{ borderTop: '2px solid #dfd0ec', backgroundColor: '#faf7fc' }}>
                    <td colSpan={3} style={{ ...tdStyle, fontWeight: 700, color: '#42145f' }}>
                      {L('Drilling Subtotal', 'ಕೊರೆಯುವ ಉಪ-ಮೊತ್ತ')}
                    </td>
                    <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 700, color: '#42145f' }}>
                      {formatINR(estimate.drillingSubtotal.typical)}
                      <div style={{ fontSize: '0.72rem', color: '#6b7280', fontWeight: 500 }}>
                        {formatINR(estimate.drillingSubtotal.low)}–{formatINR(estimate.drillingSubtotal.high)}
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Itemized Summary Lines */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.86rem' }}>
            <SummaryRow
              label={
                isKn
                  ? `ಕೇಸಿಂಗ್ ಪೈಪ್ (${estimate.casingFt} ಅಡಿ × ${CASING_OPTIONS[estimate.casingType].shortKn}, ₹${estimate.casing.rates.low}–₹${estimate.casing.rates.high}/ಅಡಿ)`
                  : `Casing Pipe (${estimate.casingFt} ft ${CASING_OPTIONS[estimate.casingType].shortEn}, ₹${estimate.casing.rates.low}–₹${estimate.casing.rates.high}/ft)`
              }
              typical={estimate.casing.typical}
              low={estimate.casing.low}
              high={estimate.casing.high}
            />
            <SummaryRow
              label={L(
                'Base Rig, Collars, Welding, Water Injection, Flushing & Labour',
                'ರಿಗ್ ಬಾಡಿಗೆ, ಕಾಲರ್/ವೆಲ್ಡಿಂಗ್, ಫ್ಲಶಿಂಗ್, ನೀರು ಮತ್ತು ಕೂಲಿ'
              )}
              typical={estimate.rigCharges.typical}
              low={estimate.rigCharges.low}
              high={estimate.rigCharges.high}
            />

            {estimate.pumpPackage && (
              <>
                <div style={{ borderTop: '1px dashed #cbd5e1', margin: '0.3rem 0', paddingTop: '0.45rem', fontSize: '0.78rem', fontWeight: 700, color: '#42145f', textTransform: 'uppercase' }}>
                  {L(`Complete Working Add-Ons (${estimate.pumpPackage.hp} HP)`, `ಪಂಪ್ ಮತ್ತು ಪರಿಕರಗಳು (${estimate.pumpPackage.hp} HP)`)}
                </div>
                <SummaryRow
                  label={L(`Submersible Pump & Motor (${estimate.pumpPackage.hp} HP)`, `ಸಬ್‌ಮರ್ಸಿಬಲ್ ಪಂಪ್ ಮತ್ತು ಮೋಟಾರ್ (${estimate.pumpPackage.hp} HP)`)}
                  typical={estimate.pumpPackage.motor.typical}
                  low={estimate.pumpPackage.motor.low}
                  high={estimate.pumpPackage.motor.high}
                />
                <SummaryRow
                  label={L(`HDPE / Column Pipes (${estimate.pumpPackage.pipes.feet} ft)`, `HDPE / ಕಾಲಂ ಪೈಪ್ (${estimate.pumpPackage.pipes.feet} ಅಡಿ)`)}
                  typical={estimate.pumpPackage.pipes.typical}
                  low={estimate.pumpPackage.pipes.low}
                  high={estimate.pumpPackage.pipes.high}
                />
                <SummaryRow
                  label={L(`Submersible Flat Cable (${estimate.pumpPackage.cable.feet} ft)`, `ಸಬ್‌ಮರ್ಸಿಬಲ್ ಕೇಬಲ್ (${estimate.pumpPackage.cable.feet} ಅಡಿ)`)}
                  typical={estimate.pumpPackage.cable.typical}
                  low={estimate.pumpPackage.cable.low}
                  high={estimate.pumpPackage.cable.high}
                />
                <SummaryRow
                  label={L('Starter Panel, Bore Cap & Lowering Labour', 'ಸ್ಟಾರ್ಟರ್ ಪ್ಯಾನೆಲ್, ಕ್ಯಾಪ್ ಮತ್ತು ಇಳಿಸುವ ಕೂಲಿ')}
                  typical={estimate.pumpPackage.panelAndInstall.typical}
                  low={estimate.pumpPackage.panelAndInstall.low}
                  high={estimate.pumpPackage.panelAndInstall.high}
                />
              </>
            )}

            {estimate.includeGst && (
              <SummaryRow
                label={L('GST (18%)', 'GST (18%)')}
                typical={estimate.gst.typical}
                low={estimate.gst.low}
                high={estimate.gst.high}
              />
            )}

            <div
              style={{
                borderTop: '2px solid #42145f',
                marginTop: '0.35rem',
                paddingTop: '0.6rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.5rem',
                flexWrap: 'wrap',
              }}
            >
              <strong style={{ fontSize: '0.96rem', color: '#111827' }}>
                {L('Total Estimated Cost', 'ಒಟ್ಟು ಅಂದಾಜು ವೆಚ್ಚ')}
              </strong>
              <div style={{ textAlign: 'right' }}>
                <strong style={{ fontSize: '1.12rem', color: '#42145f' }}>
                  {formatINR(estimate.grandTotal.low)} – {formatINR(estimate.grandTotal.high)}
                </strong>
                <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                  {L('Typical:', 'ಸಾಮಾನ್ಯ:')} {formatINR(estimate.grandTotal.typical)}
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', marginTop: 'auto', paddingTop: '0.35rem' }}>
            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="km-wa-btn"
              style={{ flex: '1 1 200px', padding: '0.62rem 1rem', fontSize: '0.88rem', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}
            >
              <span>💬</span>
              <span>{L('Share Estimate on WhatsApp', 'WhatsApp ನಲ್ಲಿ ಅಂದಾಜು ಹಂಚಿಕೊಳ್ಳಿ')}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.('SCHEMES')}
              className="km-primary-btn"
              style={{ flex: '1 1 180px', padding: '0.62rem 1rem', fontSize: '0.86rem' }}
            >
              {L('View Borewell Subsidies →', 'ಸಹಾಯಧನ ಯೋಜನೆಗಳು →')}
            </button>
          </div>

          <div style={{ fontSize: '0.75rem', color: '#6b7280', lineHeight: 1.45 }}>
            {L(
              'Note: Indicative 2027 estimates only. Actual quotes depend on soil hardness, rig access distance, diesel prices, and water-table depth. Always compare 2–3 written quotes from KGWA-registered drillers.',
              'ಸೂಚನೆ: ಇವು 2027 ರ ಸೂಚ್ಯಂಕ ಅಂದಾಜುಗಳಷ್ಟೇ. ನೈಜ ವೆಚ್ಚವು ಕಲ್ಲಿನ ಗಟ್ಟಿತನ, ರಿಗ್ ದೂರ, ಡೀಸೆಲ್ ಬೆಲೆ ಮತ್ತು ನೀರಿನ ಆಳವನ್ನು ಅವಲಂಬಿಸಿರುತ್ತದೆ. ಕೊರೆಯುವ ಮುನ್ನ 2–3 ನೋಂದಾಯಿತ ರಿಗ್ ಏಜೆನ್ಸಿಗಳ ದರಗಳನ್ನು ಹೋಲಿಸಿ.'
            )}
          </div>
        </section>
      </div>

      {/* Ganga Kalyana & PM-KUSUM Subsidy Cross-Link Banner */}
      <div
        className="km-card"
        style={{
          marginTop: '1.25rem',
          borderLeft: '5px solid #047857',
          background: 'linear-gradient(135deg, #ecfdf5 0%, #f6f1fa 100%)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div style={{ flex: '1 1 420px' }}>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#065f46', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.2rem' }}>
            {L('Government Subsidy Support', 'ಸರ್ಕಾರಿ ಸಹಾಯಧನ ಬೆಂಬಲ')}
          </div>
          <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700, color: '#064e3b' }}>
            {L(
              'Check Ganga Kalyana (₹2L–₹4.5L) & PM-KUSUM Solar Pump Subsidies',
              'ಗಂಗಾ ಕಲ್ಯಾಣ (₹2 ಲಕ್ಷ–₹4.5 ಲಕ್ಷ) ಮತ್ತು PM-KUSUM ಸೋಲಾರ್ ಪಂಪ್ ಸಹಾಯಧನ ನೋಡಿ'
            )}
          </h3>
          <p style={{ margin: '0.35rem 0 0', fontSize: '0.86rem', color: '#374151', lineHeight: 1.55 }}>
            {L(
              'Eligible small and marginal farmers in Karnataka can claim ₹2 lakh to ₹4.5 lakh unit-cost support under Ganga Kalyana (higher slabs apply in Tumakuru, Kolar, Chikkaballapura, Ramanagara, and Bengaluru Rural). Pair your borewell with PM-KUSUM (~80% combined subsidy) for standalone solar irrigation pumps. Keep your FRUITS Farmer ID (FID) linked with Aadhaar and Bhoomi RTC ready beforehand.',
              'ಕರ್ನಾಟಕದ ಅರ್ಹ ಸಣ್ಣ ಮತ್ತು ಅತಿ ಸಣ್ಣ ರೈತರು ಗಂಗಾ ಕಲ್ಯಾಣ ಯೋಜನೆಯಡಿ ₹2 ಲಕ್ಷದಿಂದ ₹4.5 ಲಕ್ಷದವರೆಗೆ ನೆರವು ಪಡೆಯಬಹುದು (ತುಮಕೂರು, ಕೋಲಾರ, ಚಿಕ್ಕಬಳ್ಳಾಪುರ, ರಾಮನಗರ ಮತ್ತು ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರಕ್ಕೆ ಹೆಚ್ಚಿನ ಮಿತಿ). ವಿದ್ಯುತ್ ರಹಿತ ಸೋಲಾರ್ ಪಂಪ್‌ಗಾಗಿ PM-KUSUM (~80% ಒಟ್ಟು ಸಹಾಯಧನ) ನೋಡಿ. ಅರ್ಜಿ ಸಲ್ಲಿಸುವ ಮುನ್ನ ಆಧಾರ್ ಮತ್ತು ಭೂಮಿ RTC ಲಿಂಕ್ ಆದ FRUITS ರೈತ ID (FID) ಸಿದ್ಧವಿಟ್ಟುಕೊಳ್ಳಿ.'
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate?.('SCHEMES')}
          className="km-primary-btn"
          style={{ backgroundColor: '#047857', whiteSpace: 'nowrap' }}
        >
          {L('Explore /schemes →', 'ಯೋಜನೆಗಳನ್ನು ನೋಡಿ →')}
        </button>
      </div>

      {/* Static Bilingual FAQ Section (SEO & Farmer Reference) */}
      <section className="km-card" style={{ marginTop: '1.25rem' }}>
        <h2 style={{ margin: '0 0 0.3rem', fontSize: '1.15rem', fontWeight: 700, color: '#42145f' }}>
          {L(
            'Frequently Asked Questions — Borewell Drilling in Karnataka',
            'ಸಾಮಾನ್ಯ ಪ್ರಶ್ನೆಗಳು — ಕರ್ನಾಟಕದಲ್ಲಿ ಬೋರ್‌ವೆಲ್ ಕೊರೆಯುವಿಕೆ'
          )}
        </h2>
        <p style={{ margin: '0 0 1rem', fontSize: '0.85rem', color: '#4b5563' }}>
          {L(
            'Essential guidelines on slab pricing, casing quality, KGWA rules, and government borewell subsidies.',
            'ಹಂತವಾರು ದರ, ಕೇಸಿಂಗ್ ಆಯ್ಕೆ, ಅಂತರ್ಜಲ ಪ್ರಾಧಿಕಾರದ ನಿಯಮಗಳು ಮತ್ತು ಸರ್ಕಾರಿ ಸಹಾಯಧನಗಳ ಕುರಿತು ಪ್ರಮುಖ ಮಾಹಿತಿ.'
          )}
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {BOREWELL_FAQS.map((item, idx) => (
            <article
              key={idx}
              style={{
                backgroundColor: '#faf7fc',
                border: '1px solid #ede9fe',
                borderRadius: 8,
                padding: '0.95rem 1.1rem',
              }}
            >
              <h3 style={{ margin: '0 0 0.35rem', fontSize: '0.96rem', fontWeight: 700, color: '#42145f' }}>
                {idx + 1}. {isKn ? item.qKn : item.qEn}
              </h3>
              <p style={{ margin: 0, fontSize: '0.89rem', color: '#374151', lineHeight: 1.6 }}>
                {isKn ? item.aKn : item.aEn}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

function SummaryRow({ label, typical, low, high }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
      <span style={{ color: '#374151', lineHeight: 1.4 }}>{label}</span>
      <span style={{ textAlign: 'right', flexShrink: 0 }}>
        <strong style={{ color: '#111827' }}>{formatINR(typical)}</strong>
        <span style={{ display: 'block', fontSize: '0.72rem', color: '#6b7280' }}>
          {formatINR(low)}–{formatINR(high)}
        </span>
      </span>
    </div>
  );
}

const labelStyle = {
  display: 'block',
  fontSize: '0.82rem',
  fontWeight: 700,
  color: '#42145f',
};

const checkboxLabelStyle = {
  display: 'flex',
  alignItems: 'flex-start',
  gap: '0.6rem',
  fontSize: '0.88rem',
  color: '#1f2937',
  cursor: 'pointer',
};

const thStyle = {
  padding: '0.52rem 0.65rem',
  fontWeight: 700,
  fontSize: '0.78rem',
  whiteSpace: 'nowrap',
};

const tdStyle = {
  padding: '0.52rem 0.65rem',
  verticalAlign: 'top',
};
