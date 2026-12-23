export const UNIT_QUINTAL = 'QUINTAL';
export const UNIT_1000_NUTS = '1000_NUTS';

// Karnataka APMC / Agmarknet portals default to "₹/Quintal" (100 kg) for almost all crops,
// but most Karnataka mandis enter Coconut & Tender Coconut prices per 1,000 nuts
// (typically ₹10,000–₹60,000) instead of per 100 kg (typically ₹2,000–₹8,500).
// Copra is genuinely traded by weight per Quintal (100 kg).
export const COCONUT_PER_1000_NUTS_THRESHOLD = 10000;

export function isCoconutCommodity(commodity) {
  const name = String(commodity || '').toLowerCase();
  return name.includes('coconut') && !name.includes('copra');
}

export function getRowUnitMode(row) {
  if (!row) return UNIT_QUINTAL;
  if (row.unit === UNIT_1000_NUTS) return UNIT_1000_NUTS;
  if (isCoconutCommodity(row.commodity)) {
    const refPrice = Number(row.modal_price || row.max_price || row.min_price || 0);
    if (Number.isFinite(refPrice) && refPrice >= COCONUT_PER_1000_NUTS_THRESHOLD) {
      return UNIT_1000_NUTS;
    }
  }
  return UNIT_QUINTAL;
}

export function isPerThousandNuts(row) {
  return getRowUnitMode(row) === UNIT_1000_NUTS;
}

export function convertPriceForDisplay(amount, displayUnit, unitMode = UNIT_QUINTAL) {
  if (amount === null || amount === undefined) return null;
  const num = Number(amount);
  if (!Number.isFinite(num)) return null;
  if (displayUnit === 'KG') {
    return unitMode === UNIT_1000_NUTS ? num / 1000 : num / 100;
  }
  return num;
}

export function formatPriceValue(amount, displayUnit, unitMode = UNIT_QUINTAL) {
  const val = convertPriceForDisplay(amount, displayUnit, unitMode);
  if (val === null) return '—';
  return `₹${val.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export function getShortUnitLabel(displayUnit, unitMode = UNIT_QUINTAL, lang = 'EN') {
  if (unitMode === UNIT_1000_NUTS) {
    if (displayUnit === 'KG') return lang === 'KN' ? '/ ಕಾಯಿ' : '/ nut';
    return lang === 'KN' ? '/ 1,000 ಕಾಯಿ' : '/ 1,000 nuts';
  }
  if (displayUnit === 'KG') return lang === 'KN' ? '/ ಕೆ.ಜಿ' : '/ kg';
  return lang === 'KN' ? '/ ಕ್ವಿಂ.' : '/ qtl';
}

export function getFullUnitLabel(displayUnit, unitMode = UNIT_QUINTAL, lang = 'EN') {
  if (unitMode === UNIT_1000_NUTS) {
    if (displayUnit === 'KG') return lang === 'KN' ? 'ಪ್ರತಿ ಕಾಯಿಗೆ' : 'per nut';
    return lang === 'KN' ? '1,000 ಕಾಯಿಗೆ' : 'per 1,000 nuts';
  }
  if (displayUnit === 'KG') return lang === 'KN' ? 'ಪ್ರತಿ ಕೆ.ಜಿ ಗೆ' : 'per kg';
  return lang === 'KN' ? 'ಪ್ರತಿ ಕ್ವಿಂಟಾಲ್‌ಗೆ (100 ಕೆ.ಜಿ)' : 'per Quintal (100 kg)';
}

// Separate per-1,000-nuts rows from weight-based per-quintal rows so
// incompatible units are never averaged or plotted together.
export function pickDominantUnitRows(rows) {
  if (!Array.isArray(rows) || rows.length === 0) {
    return { unitMode: UNIT_QUINTAL, primaryRows: [], secondaryRows: [] };
  }
  const nutRows = [];
  const quintalRows = [];
  for (const r of rows) {
    if (getRowUnitMode(r) === UNIT_1000_NUTS) nutRows.push(r);
    else quintalRows.push(r);
  }
  if (nutRows.length >= quintalRows.length && nutRows.length > 0) {
    return { unitMode: UNIT_1000_NUTS, primaryRows: nutRows, secondaryRows: quintalRows };
  }
  return { unitMode: UNIT_QUINTAL, primaryRows: quintalRows, secondaryRows: nutRows };
}
