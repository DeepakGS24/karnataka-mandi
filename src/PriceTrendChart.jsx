import { useEffect, useState } from 'react';
import {
  UNIT_QUINTAL,
  convertPriceForDisplay,
  formatPriceValue,
  getShortUnitLabel,
} from './utils/priceUnits';

function getNiceTicks(minVal, maxVal, tickCount = 5) {
  if (minVal === maxVal) {
    const pad = Math.max(10, Math.round(minVal * 0.1));
    minVal = Math.max(0, minVal - pad);
    maxVal = maxVal + pad;
  }
  const rawStep = (maxVal - minVal) / (tickCount - 1);
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const residual = rawStep / magnitude;
  let niceStep;
  if (residual <= 1.5) niceStep = 1 * magnitude;
  else if (residual <= 3) niceStep = 2 * magnitude;
  else if (residual <= 7) niceStep = 5 * magnitude;
  else niceStep = 10 * magnitude;

  const niceMin = Math.max(0, Math.floor(minVal / niceStep) * niceStep);
  const niceMax = Math.ceil(maxVal / niceStep) * niceStep;

  const ticks = [];
  for (let v = niceMin; v <= niceMax + niceStep * 0.1; v += niceStep) {
    ticks.push(Math.round(v * 100) / 100);
  }
  return { ticks, min: ticks[0], max: ticks[ticks.length - 1] };
}

export default function PriceTrendChart({
  data,
  unit,
  unitMode = UNIT_QUINTAL,
  lang,
  cropLabel,
}) {
  const [activeIdx, setActiveIdx] = useState(data.length - 1);

  useEffect(() => {
    setActiveIdx(data.length - 1);
  }, [data]);

  if (!data || data.length === 0) {
    return (
      <div style={{ padding: '2.5rem 1rem', textAlign: 'center', color: '#6b7280' }}>
        {lang === 'KN'
          ? 'ಆಯ್ಕೆಮಾಡಿದ ಬೆಳೆ ಅಥವಾ ಜಿಲ್ಲೆಗೆ ಯಾವುದೇ ದರ ಇತಿಹಾಸ ಲಭ್ಯವಿಲ್ಲ.'
          : 'No historical price records found for this crop and district selection.'}
      </div>
    );
  }

  const convert = (val) => convertPriceForDisplay(val, unit, unitMode) ?? 0;
  const formatRs = (val) => formatPriceValue(val, unit, unitMode);
  const shortUnit = getShortUnitLabel(unit, unitMode, lang);

  const convertedSeries = data.map((d) => ({
    ...d,
    modalVal: convert(d.avgModal),
    minVal: convert(d.minPrice),
    maxVal: convert(d.maxPrice),
  }));

  const rawMin = Math.min(...convertedSeries.map((d) => d.minVal));
  const rawMax = Math.max(...convertedSeries.map((d) => d.maxVal));
  const { ticks, min: yMin, max: yMax } = getNiceTicks(rawMin, rawMax, 5);
  const ySpan = Math.max(0.01, yMax - yMin);

  // SVG coordinate space
  const width = 860;
  const height = 310;
  const padLeft = 74;
  const padRight = 28;
  const padTop = 22;
  const padBottom = 44;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const getX = (idx) => {
    if (convertedSeries.length === 1) return padLeft + plotW / 2;
    return padLeft + (idx / (convertedSeries.length - 1)) * plotW;
  };

  const getY = (val) => padTop + plotH - ((val - yMin) / ySpan) * plotH;

  const modalPoints = convertedSeries.map((d, i) => `${getX(i)},${getY(d.modalVal)}`).join(' ');
  const maxPoints = convertedSeries.map((d, i) => `${getX(i)},${getY(d.maxVal)}`).join(' ');
  const minPoints = convertedSeries.map((d, i) => `${getX(i)},${getY(d.minVal)}`).join(' ');

  // Area polygon under modal line
  const firstX = getX(0);
  const lastX = getX(convertedSeries.length - 1);
  const baseY = padTop + plotH;
  const modalAreaPoints = `${firstX},${baseY} ${modalPoints} ${lastX},${baseY}`;

  // Shaded Min-Max band polygon
  const topBand = convertedSeries.map((d, i) => `${getX(i)},${getY(d.maxVal)}`).join(' ');
  const bottomBand = [...convertedSeries]
    .reverse()
    .map((d, revI) => {
      const origI = convertedSeries.length - 1 - revI;
      return `${getX(origI)},${getY(d.minVal)}`;
    })
    .join(' ');
  const rangeBandPoints = `${topBand} ${bottomBand}`;

  const safeIdx = Math.min(Math.max(0, activeIdx), convertedSeries.length - 1);
  const activePoint = convertedSeries[safeIdx];

  // Limit X-axis labels so dates never overlap
  const maxLabels = 7;
  const labelStep = Math.max(1, Math.ceil(convertedSeries.length / maxLabels));

  return (
    <div>
      {/* Interactive Selected-Date Readout Bar */}
      <div
        className="km-trend-readout"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
          backgroundColor: '#faf7fc',
          border: '1px solid #ede9fe',
          borderRadius: 8,
          padding: '0.75rem 1rem',
          marginBottom: '1rem',
        }}
      >
        <div>
          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' }}>
            {cropLabel} • {activePoint.date}
          </span>
          <div style={{ fontSize: '0.82rem', color: '#4b5563', marginTop: '0.15rem' }}>
            {lang === 'KN'
              ? `ಗರಿಷ್ಠ ಮಾರುಕಟ್ಟೆ: ${activePoint.topMarket} (${activePoint.count} APMCಗಳು)`
              : `Top Market: ${activePoint.topMarket} (${activePoint.count} APMC${activePoint.count > 1 ? 's' : ''})`}
          </div>
        </div>

        <div className="km-trend-readout-values" style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: '0.74rem', color: '#6b7280' }}>
              {lang === 'KN' ? 'ಕನಿಷ್ಠ (Min)' : 'Min Rate'}
            </div>
            <div style={{ fontWeight: 700, color: '#374151', fontSize: '0.98rem' }}>
              {formatRs(activePoint.minPrice)}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.74rem', color: '#42145f', fontWeight: 700 }}>
              {lang === 'KN' ? 'ಮಾದರಿ ದರ (Modal)' : 'Avg Modal Rate'}
            </div>
            <div style={{ fontWeight: 800, color: '#42145f', fontSize: '1.12rem' }}>
              {formatRs(activePoint.avgModal)}
              <span style={{ fontSize: '0.75rem', fontWeight: 500, marginLeft: '0.25rem' }}>
                {shortUnit}
              </span>
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.74rem', color: '#6b7280' }}>
              {lang === 'KN' ? 'ಗರಿಷ್ಠ (Max)' : 'Max Rate'}
            </div>
            <div style={{ fontWeight: 700, color: '#047857', fontSize: '0.98rem' }}>
              {formatRs(activePoint.maxPrice)}
            </div>
          </div>
        </div>
      </div>

      {/* Responsive SVG Graph */}
      <div style={{ width: '100%', overflowX: 'auto' }}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ width: '100%', minWidth: 300, height: 'auto', display: 'block' }}
          role="img"
          aria-label={`${cropLabel} price trend chart`}
        >
          <defs>
            <linearGradient id="kmModalFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6b21a8" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#6b21a8" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid Lines & Y-Axis Labels */}
          {ticks.map((tickVal) => {
            const y = getY(tickVal);
            return (
              <g key={tickVal}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#e5e7eb"
                  strokeDasharray="4 4"
                />
                <text
                  x={padLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11.5"
                  fill="#6b7280"
                  fontWeight="600"
                >
                  ₹{tickVal.toLocaleString('en-IN')}
                </text>
              </g>
            );
          })}

          {/* Shaded Min-Max Range Band (when 2+ days exist) */}
          {convertedSeries.length > 1 && (
            <>
              <polygon points={rangeBandPoints} fill="#ede9fe" opacity="0.55" />
              <polygon points={modalAreaPoints} fill="url(#kmModalFill)" />
              <polyline
                fill="none"
                stroke="#10b981"
                strokeWidth="1.6"
                strokeDasharray="5 4"
                points={maxPoints}
              />
              <polyline
                fill="none"
                stroke="#9ca3af"
                strokeWidth="1.5"
                strokeDasharray="4 4"
                points={minPoints}
              />
              <polyline
                fill="none"
                stroke="#42145f"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={modalPoints}
              />
            </>
          )}

          {/* Active Vertical Crosshair */}
          <line
            x1={getX(safeIdx)}
            y1={padTop}
            x2={getX(safeIdx)}
            y2={padTop + plotH}
            stroke="#a855f7"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />

          {/* Interactive Data Points & Invisible Hover Columns */}
          {convertedSeries.map((d, i) => {
            const cx = getX(i);
            const cyModal = getY(d.modalVal);
            const cyMax = getY(d.maxVal);
            const isSelected = i === safeIdx;
            const colWidth =
              convertedSeries.length === 1 ? plotW : plotW / convertedSeries.length;

            return (
              <g key={d.date}>
                {/* Max dot */}
                <circle cx={cx} cy={cyMax} r={isSelected ? 4.5 : 3} fill="#10b981" />
                {/* Modal dot */}
                <circle
                  cx={cx}
                  cy={cyModal}
                  r={isSelected ? 6.5 : 4.2}
                  fill={isSelected ? '#42145f' : '#ffffff'}
                  stroke="#42145f"
                  strokeWidth="2.5"
                />

                {/* X-Axis Date Label */}
                {(i % labelStep === 0 || i === convertedSeries.length - 1) && (
                  <text
                    x={cx}
                    y={height - 14}
                    textAnchor="middle"
                    fontSize="11.5"
                    fill={isSelected ? '#42145f' : '#4b5563'}
                    fontWeight={isSelected ? '700' : '500'}
                  >
                    {d.date.slice(5)}
                  </text>
                )}

                {/* Wide Hit Target for Mouse Hover & Mobile Tap */}
                <rect
                  x={cx - colWidth / 2}
                  y={padTop}
                  width={colWidth}
                  height={plotH + padBottom}
                  fill="transparent"
                  style={{ cursor: 'pointer' }}
                  onMouseEnter={() => setActiveIdx(i)}
                  onClick={() => setActiveIdx(i)}
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Legend + Single-Day Helper Note */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
          marginTop: '0.65rem',
          paddingTop: '0.65rem',
          borderTop: '1px solid #f3f4f6',
          fontSize: '0.8rem',
          color: '#4b5563',
        }}
      >
        <div style={{ display: 'flex', gap: '1.1rem', flexWrap: 'wrap' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <span style={{ width: 12, height: 3, backgroundColor: '#42145f', display: 'inline-block' }} />
            <strong>{lang === 'KN' ? 'ಮಾದರಿ ದರ (Modal)' : 'Avg Modal Rate'}</strong>
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <span style={{ width: 12, height: 2, borderTop: '2px dashed #10b981', display: 'inline-block' }} />
            {lang === 'KN' ? 'ಗರಿಷ್ಠ ದರ (Max)' : 'Max Rate'}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <span style={{ width: 12, height: 10, backgroundColor: '#ede9fe', display: 'inline-block', borderRadius: 2 }} />
            {lang === 'KN' ? 'ಕನಿಷ್ಠ–ಗರಿಷ್ಠ ವ್ಯಾಪ್ತಿ' : 'Min–Max Range'}
          </span>
        </div>

        {convertedSeries.length === 1 && (
          <span style={{ color: '#6b21a8', fontWeight: 600 }}>
            {lang === 'KN'
              ? '1 ದಿನದ ದತ್ತಾಂಶವಿದೆ — ಪ್ರತಿ ಸಂಜೆ 6:30 ಸಿಂಕ್ ನಂತರ ಬಹು-ದಿನದ ಗ್ರಾಫ್ ಬೆಳೆಯುತ್ತದೆ.'
              : '1 auction date recorded so far — each daily 6:30 PM sync plots the next point on the curve.'}
          </span>
        )}
      </div>
    </div>
  );
}