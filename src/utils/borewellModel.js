// Shared 2027 Karnataka Agricultural Borewell Cost Model (6.5-inch DTH / Rotary)
// Pure zero-dependency ES module used by both src/BorewellCalculator.jsx and functions/api/chat.js.

export const BOREWELL_ZONES = [
  {
    id: 'SOUTH_HARD_ROCK',
    nameEn: 'South Interior Hard-Rock & Deep Aquifer Zone',
    nameKn: 'ದಕ್ಷಿಣ ಒಳನಾಡು ಗಟ್ಟಿ ಕಲ್ಲು ಮತ್ತು ಆಳವಾದ ಜಲ ವಲಯ',
    shortEn: 'South Interior (Hard-Rock)',
    shortKn: 'ದಕ್ಷಿಣ ಒಳನಾಡು (ಗಟ್ಟಿ ಕಲ್ಲು)',
    typicalDepthRangeEn: '500–1,200 ft',
    typicalDepthRangeKn: '500–1,200 ಅಡಿ',
    geologyNoteEn: 'Deep crystalline granite; higher compressor load and deeper water table.',
    geologyNoteKn: 'ಆಳವಾದ ಗ್ರಾನೈಟ್ ಕಲ್ಲು; ಹೆಚ್ಚಿನ ಕಂಪ್ರೆಸರ್ ಒತ್ತಡ ಮತ್ತು ಆಳವಾದ ಅಂತರ್ಜಲ.',
    defaultDepth: 800,
    defaultCasingFt: 60,
    districts: [
      'Bengaluru Rural',
      'Bengaluru Urban',
      'Tumakuru',
      'Kolar',
      'Chikkaballapura',
      'Ramanagara',
      'Chitradurga',
    ],
    slabs: [
      { from: 0, to: 300, low: 105, typical: 120, high: 135 },
      { from: 300, to: 500, low: 125, typical: 145, high: 165 },
      { from: 500, to: 800, low: 150, typical: 175, high: 200 },
      { from: 800, to: 1000, low: 180, typical: 210, high: 245 },
      { from: 1000, to: 1400, low: 215, typical: 250, high: 290 },
    ],
    rigCharges: { low: 18000, typical: 24000, high: 32000 },
  },
  {
    id: 'CENTRAL_MALNAD',
    nameEn: 'Central, Malnad & Coastal Zone',
    nameKn: 'ಮಧ್ಯ, ಮಲೆನಾಡು ಮತ್ತು ಕರಾವಳಿ ವಲಯ',
    shortEn: 'Central / Malnad / Coastal',
    shortKn: 'ಮಧ್ಯ / ಮಲೆನಾಡು / ಕರಾವಳಿ',
    typicalDepthRangeEn: '300–700 ft',
    typicalDepthRangeKn: '300–700 ಅಡಿ',
    geologyNoteEn: 'Mixed weathered soil, laterite, and fractured granite formations.',
    geologyNoteKn: 'ಮಿಶ್ರ ಹವಾಮಾನದ ಮಣ್ಣು, ಜಂಬಿಟ್ಟಿಗೆ ಮತ್ತು ಒಡೆದ ಗ್ರಾನೈಟ್ ಪದರಗಳು.',
    defaultDepth: 500,
    defaultCasingFt: 50,
    districts: [
      'Shivamogga',
      'Hassan',
      'Davanagere',
      'Mysuru',
      'Mandya',
      'Chikkamagaluru',
      'Chamarajanagar',
      'Kodagu',
      'Dakshina Kannada',
      'Udupi',
      'Uttara Kannada',
    ],
    slabs: [
      { from: 0, to: 300, low: 95, typical: 110, high: 125 },
      { from: 300, to: 500, low: 115, typical: 130, high: 150 },
      { from: 500, to: 800, low: 140, typical: 160, high: 185 },
      { from: 800, to: 1000, low: 170, typical: 195, high: 225 },
      { from: 1000, to: 1400, low: 200, typical: 230, high: 265 },
    ],
    rigCharges: { low: 15000, typical: 20000, high: 27000 },
  },
  {
    id: 'NORTH_DECCAN',
    nameEn: 'North Karnataka / Deccan Trap Zone',
    nameKn: 'ಉತ್ತರ ಕರ್ನಾಟಕ / ಡೆಕ್ಕನ್ ಟ್ರ್ಯಾಪ್ ವಲಯ',
    shortEn: 'North Karnataka (Deccan Trap)',
    shortKn: 'ಉತ್ತರ ಕರ್ನಾಟಕ (ಡೆಕ್ಕನ್ ಟ್ರ್ಯಾಪ್)',
    typicalDepthRangeEn: '300–650 ft',
    typicalDepthRangeKn: '300–650 ಅಡಿ',
    geologyNoteEn: 'Black cotton soil & basalt/weathered layers requiring deeper casing.',
    geologyNoteKn: 'ಕಪ್ಪು ಮಣ್ಣು ಮತ್ತು ಬಸಾಲ್ಟ್/ಮೆದು ಪದರಗಳು — ಹೆಚ್ಚಿನ ಕೇಸಿಂಗ್ ಅಗತ್ಯವಿದೆ.',
    defaultDepth: 450,
    defaultCasingFt: 80,
    districts: [
      'Belagavi',
      'Vijayapura',
      'Ballari',
      'Vijayanagara',
      'Bagalkot',
      'Kalaburagi',
      'Bidar',
      'Dharwad',
      'Gadag',
      'Haveri',
      'Koppal',
      'Raichur',
      'Yadgir',
    ],
    slabs: [
      { from: 0, to: 300, low: 90, typical: 105, high: 120 },
      { from: 300, to: 500, low: 110, typical: 125, high: 145 },
      { from: 500, to: 800, low: 135, typical: 155, high: 180 },
      { from: 800, to: 1000, low: 165, typical: 190, high: 220 },
      { from: 1000, to: 1400, low: 195, typical: 225, high: 260 },
    ],
    rigCharges: { low: 16000, typical: 22000, high: 30000 },
  },
];

export const HIGH_SLAB_GANGA_KALYANA_DISTRICTS = new Set([
  'Tumakuru',
  'Kolar',
  'Chikkaballapura',
  'Ramanagara',
  'Bengaluru Rural',
]);

export const CASING_OPTIONS = {
  MS: {
    id: 'MS',
    labelEn: 'Heavy MS Steel Casing',
    labelKn: 'ಹೆವಿ MS ಸ್ಟೀಲ್ ಕೇಸಿಂಗ್',
    shortEn: 'MS Steel',
    shortKn: 'MS ಸ್ಟೀಲ್',
    noteEn: 'Recommended for deep hard-rock borewells (~₹310/ft typical, ₹280–₹350/ft).',
    noteKn: 'ಆಳವಾದ ಗಟ್ಟಿ ಕಲ್ಲಿನ ಬೋರ್‌ವೆಲ್‌ಗಳಿಗೆ ಸೂಕ್ತ (~₹310/ಅಡಿ ಸಾಮಾನ್ಯ, ₹280–₹350/ಅಡಿ).',
    low: 280,
    typical: 310,
    high: 350,
  },
  PVC: {
    id: 'PVC',
    labelEn: '6" Heavy PVC Casing',
    labelKn: '6" ಹೆವಿ PVC ಕೇಸಿಂಗ್',
    shortEn: 'PVC Pipe',
    shortKn: 'PVC ಪೈಪ್',
    noteEn: 'Economical option for shallower soft formations (₹120–₹160/ft).',
    noteKn: 'ಕಡಿಮೆ ಆಳದ ಮೆದು ಮಣ್ಣಿನ ಪದರಗಳಿಗೆ ಮಿತವ್ಯಯಿ (₹120–₹160/ಅಡಿ).',
    low: 120,
    typical: 140,
    high: 160,
  },
};

export const PUMP_HP_SPECS = {
  3: {
    hp: 3,
    motor: { low: 22000, typical: 28000, high: 35000 },
    pipePerFt: { low: 55, typical: 70, high: 90 },
    cablePerFt: { low: 38, typical: 48, high: 60 },
    panelAndInstall: { low: 10000, typical: 14000, high: 19000 },
  },
  5: {
    hp: 5,
    motor: { low: 32000, typical: 40000, high: 50000 },
    pipePerFt: { low: 55, typical: 70, high: 90 },
    cablePerFt: { low: 38, typical: 48, high: 60 },
    panelAndInstall: { low: 10000, typical: 14000, high: 19000 },
  },
  7.5: {
    hp: 7.5,
    motor: { low: 45000, typical: 56000, high: 68000 },
    pipePerFt: { low: 70, typical: 90, high: 115 },
    cablePerFt: { low: 55, typical: 70, high: 88 },
    panelAndInstall: { low: 15000, typical: 20000, high: 26000 },
  },
  10: {
    hp: 10,
    motor: { low: 60000, typical: 74000, high: 90000 },
    pipePerFt: { low: 70, typical: 90, high: 115 },
    cablePerFt: { low: 55, typical: 70, high: 88 },
    panelAndInstall: { low: 15000, typical: 20000, high: 26000 },
  },
};

export const DISTRICT_TO_ZONE = Object.fromEntries(
  BOREWELL_ZONES.flatMap((z) => z.districts.map((d) => [d, z.id]))
);

export const ALL_KARNATAKA_DISTRICTS = BOREWELL_ZONES.flatMap((z) =>
  z.districts.map((d) => ({ district: d, zoneId: z.id }))
).sort((a, b) => a.district.localeCompare(b.district));

const DISTRICT_ALIASES = {
  tumkur: 'Tumakuru',
  bangalore: 'Bengaluru Rural',
  'bangalore rural': 'Bengaluru Rural',
  'bangalore urban': 'Bengaluru Urban',
  bengaluru: 'Bengaluru Rural',
  chickballapur: 'Chikkaballapura',
  chikkaballapur: 'Chikkaballapura',
  chickmagalur: 'Chikkamagaluru',
  shimoga: 'Shivamogga',
  mysore: 'Mysuru',
  bellary: 'Ballari',
  bijapur: 'Vijayapura',
  gulbarga: 'Kalaburagi',
  belgaum: 'Belagavi',
  mangalore: 'Dakshina Kannada',
  mangaluru: 'Dakshina Kannada',
  hubli: 'Dharwad',
  hubballi: 'Dharwad',
};

export function resolveDistrictAndZone(districtInput, zoneInput) {
  if (districtInput) {
    const clean = String(districtInput).trim().toLowerCase();
    const alias = DISTRICT_ALIASES[clean];
    const matched = alias
      ? BOREWELL_ZONES.find((z) => z.districts.includes(alias))
      : BOREWELL_ZONES.find((z) =>
          z.districts.some((d) => d.toLowerCase() === clean || d.toLowerCase().includes(clean))
        );
    if (matched) {
      const exactDistrict =
        alias || matched.districts.find((d) => d.toLowerCase() === clean || d.toLowerCase().includes(clean));
      return { zone: matched, district: exactDistrict };
    }
  }
  const byId = BOREWELL_ZONES.find((z) => z.id === zoneInput);
  return { zone: byId || BOREWELL_ZONES[0], district: '' };
}

export function suggestPumpHp(depthFt) {
  const d = Number(depthFt) || 0;
  if (d <= 350) return 3;
  if (d <= 600) return 5;
  if (d <= 900) return 7.5;
  return 10;
}

export function clampDepth(val) {
  const n = Math.round(Number(val) || 0);
  return Math.min(1400, Math.max(100, n));
}

export function clampCasing(val) {
  const n = Math.round(Number(val) || 0);
  return Math.min(150, Math.max(20, n));
}

export function formatINR(val) {
  const num = Math.round(Number(val) || 0);
  return `₹${num.toLocaleString('en-IN')}`;
}

export function calculateBorewellCost({
  zoneId = 'SOUTH_HARD_ROCK',
  district = '',
  depthFt = 800,
  casingFt = 60,
  casingType = 'MS',
  includePump = false,
  pumpHp = null,
  includeGst = false,
} = {}) {
  const { zone, district: resolvedDistrict } = resolveDistrictAndZone(district, zoneId);
  const safeDepth = clampDepth(depthFt);
  const safeCasing = Math.min(clampCasing(casingFt), safeDepth);
  const casingSpec = CASING_OPTIONS[casingType === 'PVC' ? 'PVC' : 'MS'];

  // 1. Progressive cumulative depth slabs
  const slabBreakdown = [];
  let drillLow = 0;
  let drillTyp = 0;
  let drillHigh = 0;

  for (const slab of zone.slabs) {
    if (safeDepth <= slab.from) break;
    const feet = Math.min(safeDepth, slab.to) - slab.from;
    const low = feet * slab.low;
    const typical = feet * slab.typical;
    const high = feet * slab.high;
    drillLow += low;
    drillTyp += typical;
    drillHigh += high;
    slabBreakdown.push({
      label: `${slab.from === 0 ? 0 : slab.from + 1}–${Math.min(safeDepth, slab.to)} ft`,
      feet,
      rates: { low: slab.low, typical: slab.typical, high: slab.high },
      low,
      typical,
      high,
    });
  }

  // 2. Casing pipe cost
  const casing = {
    type: casingSpec.id,
    feet: safeCasing,
    rates: { low: casingSpec.low, typical: casingSpec.typical, high: casingSpec.high },
    low: safeCasing * casingSpec.low,
    typical: safeCasing * casingSpec.typical,
    high: safeCasing * casingSpec.high,
  };

  // 3. Base rig, mobilisation, flushing, welding & labour
  const rigCharges = { ...zone.rigCharges };

  const bareSubtotal = {
    low: drillLow + casing.low + rigCharges.low,
    typical: drillTyp + casing.typical + rigCharges.typical,
    high: drillHigh + casing.high + rigCharges.high,
  };

  // 4. Optional complete working borewell package (pump, pipes, cable, panel & lowering)
  const effectiveHp = PUMP_HP_SPECS[pumpHp] ? pumpHp : suggestPumpHp(safeDepth);
  let pumpPackage = null;
  if (includePump) {
    const spec = PUMP_HP_SPECS[effectiveHp];
    const pipeFt = Math.max(40, safeDepth - 20);
    const cableFt = safeDepth + 30;
    const motor = { ...spec.motor };
    const pipes = {
      feet: pipeFt,
      low: pipeFt * spec.pipePerFt.low,
      typical: pipeFt * spec.pipePerFt.typical,
      high: pipeFt * spec.pipePerFt.high,
    };
    const cable = {
      feet: cableFt,
      low: cableFt * spec.cablePerFt.low,
      typical: cableFt * spec.cablePerFt.typical,
      high: cableFt * spec.cablePerFt.high,
    };
    const panelAndInstall = { ...spec.panelAndInstall };
    pumpPackage = {
      hp: effectiveHp,
      motor,
      pipes,
      cable,
      panelAndInstall,
      subtotal: {
        low: motor.low + pipes.low + cable.low + panelAndInstall.low,
        typical: motor.typical + pipes.typical + cable.typical + panelAndInstall.typical,
        high: motor.high + pipes.high + cable.high + panelAndInstall.high,
      },
    };
  }

  const preGstTotal = {
    low: bareSubtotal.low + (pumpPackage ? pumpPackage.subtotal.low : 0),
    typical: bareSubtotal.typical + (pumpPackage ? pumpPackage.subtotal.typical : 0),
    high: bareSubtotal.high + (pumpPackage ? pumpPackage.subtotal.high : 0),
  };

  // 5. Optional 18% GST
  const gst = includeGst
    ? {
        ratePct: 18,
        low: Math.round(preGstTotal.low * 0.18),
        typical: Math.round(preGstTotal.typical * 0.18),
        high: Math.round(preGstTotal.high * 0.18),
      }
    : { ratePct: 0, low: 0, typical: 0, high: 0 };

  const grandTotal = {
    low: preGstTotal.low + gst.low,
    typical: preGstTotal.typical + gst.typical,
    high: preGstTotal.high + gst.high,
  };

  return {
    zone,
    district: resolvedDistrict,
    depthFt: safeDepth,
    casingFt: safeCasing,
    casingType: casingSpec.id,
    includePump,
    pumpHp: effectiveHp,
    includeGst,
    slabBreakdown,
    drillingSubtotal: { low: drillLow, typical: drillTyp, high: drillHigh },
    casing,
    rigCharges,
    bareSubtotal,
    pumpPackage,
    preGstTotal,
    gst,
    grandTotal,
    isHighSlabGangaKalyana: HIGH_SLAB_GANGA_KALYANA_DISTRICTS.has(resolvedDistrict),
  };
}
