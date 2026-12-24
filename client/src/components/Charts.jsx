import { useState } from 'react';
import { formatCurrency, formatMonthLabel } from '../utils/format.js';

/**
 * Clean responsive SVG grouped bar chart comparing monthly income vs. expenses.
 */
export function MonthlyTrendChart({ data = [], currency = 'USD' }) {
  const [hoveredIndex, setHoveredIndex] = useState(null);

  if (!data.length) {
    return (
      <div style={{ padding: '48px 0', textAlign: 'center', color: 'var(--text-muted)' }}>
        No monthly trend data yet.
      </div>
    );
  }

  const maxVal = Math.max(
    100,
    ...data.flatMap((d) => [Number(d.income) || 0, Number(d.expenses) || 0])
  );

  // Round max up to a neat number for grid lines
  const step = Math.pow(10, Math.floor(Math.log10(maxVal))) / 2 || 50;
  const chartMax = Math.ceil(maxVal / step) * step;

  const width = 620;
  const height = 240;
  const pad = { top: 18, right: 16, bottom: 34, left: 58 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const groupW = plotW / data.length;
  const barW = Math.min(24, groupW * 0.28);
  const gap = 5;

  const hovered = hoveredIndex !== null ? data[hoveredIndex] : null;

  return (
    <div style={{ position: 'relative' }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: '100%', height: 'auto', display: 'block' }}
        role="img"
        aria-label="6-month income versus expense trend chart"
      >
        {ticks.map((t) => {
          const val = chartMax * t;
          const y = pad.top + plotH - t * plotH;
          return (
            <g key={t}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={y}
                y2={y}
                stroke="var(--border)"
                strokeDasharray={t === 0 ? undefined : '4 4'}
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill="var(--text-muted)"
              >
                {formatCurrency(val, currency, { compact: true })}
              </text>
            </g>
          );
        })}

        {data.map((d, idx) => {
          const centerX = pad.left + idx * groupW + groupW / 2;
          const incH = Math.max(0, ((Number(d.income) || 0) / chartMax) * plotH);
          const expH = Math.max(0, ((Number(d.expenses) || 0) / chartMax) * plotH);
          const isHovered = hoveredIndex === idx;

          return (
            <g
              key={d.month}
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
              style={{ cursor: 'pointer' }}
            >
              {isHovered ? (
                <rect
                  x={pad.left + idx * groupW + 4}
                  y={pad.top}
                  width={groupW - 8}
                  height={plotH}
                  rx="8"
                  fill="var(--surface-hover)"
                  opacity="0.7"
                />
              ) : null}

              <rect
                x={centerX - barW - gap / 2}
                y={pad.top + plotH - incH}
                width={barW}
                height={Math.max(incH, 0)}
                rx="5"
                fill="var(--income)"
              />
              <rect
                x={centerX + gap / 2}
                y={pad.top + plotH - expH}
                width={barW}
                height={Math.max(expH, 0)}
                rx="5"
                fill="var(--expense)"
              />

              <text
                x={centerX}
                y={height - 10}
                textAnchor="middle"
                fontSize="11.5"
                fontWeight={isHovered ? '700' : '500'}
                fill={isHovered ? 'var(--text)' : 'var(--text-muted)'}
              >
                {formatMonthLabel(d.month, { short: true })}
              </text>
            </g>
          );
        })}
      </svg>

      {hovered ? (
        <div
          style={{
            marginTop: 10,
            padding: '8px 12px',
            borderRadius: 10,
            background: 'var(--surface-muted)',
            border: '1px solid var(--border)',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: 12,
            fontSize: 12.5,
          }}
        >
          <strong>{formatMonthLabel(hovered.month)}</strong>
          <div style={{ display: 'flex', gap: 14 }} className="tabular">
            <span style={{ color: 'var(--income)', fontWeight: 600 }}>
              In: {formatCurrency(hovered.income, currency)}
            </span>
            <span style={{ color: 'var(--expense)', fontWeight: 600 }}>
              Out: {formatCurrency(hovered.expenses, currency)}
            </span>
            <span style={{ fontWeight: 700 }}>
              Net: {formatCurrency(hovered.net, currency)}
            </span>
          </div>
        </div>
      ) : (
        <div
          style={{
            marginTop: 10,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: 12,
            color: 'var(--text-muted)',
          }}
        >
          <span>Hover a month bar for exact figures</span>
          <div className="chart-legend">
            <span className="legend-item">
              <span className="dot" style={{ background: 'var(--income)' }} />
              Income
            </span>
            <span className="legend-item">
              <span className="dot" style={{ background: 'var(--expense)' }} />
              Expenses
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Clean responsive SVG donut chart for category expense breakdown.
 */
export function CategoryDonutChart({ items = [], currency = 'USD' }) {
  const total = items.reduce((sum, i) => sum + (Number(i.total) || 0), 0);

  if (!items.length || total <= 0) {
    return (
      <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--text-muted)' }}>
        No expenses recorded for this month yet.
      </div>
    );
  }

  const radius = 58;
  const strokeWidth = 22;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="donut-layout">
      <svg
        width="160"
        height="160"
        viewBox="0 0 160 160"
        role="img"
        aria-label="Expense breakdown by category"
      >
        <circle
          cx="80"
          cy="80"
          r={radius}
          fill="none"
          stroke="var(--surface-hover)"
          strokeWidth={strokeWidth}
        />
        {items.map((item) => {
          const share = item.total / total;
          const dash = Math.max(0, share * circumference - 1.5);
          const currentOffset = offset;
          offset += share * circumference;

          return (
            <circle
              key={item.categoryId || item.name}
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke={item.color || '#64748b'}
              strokeWidth={strokeWidth}
              strokeDasharray={`${dash} ${circumference}`}
              strokeDashoffset={-currentOffset}
              transform="rotate(-90 80 80)"
            >
              <title>
                {item.name}: {formatCurrency(item.total, currency)} ({item.percentage}%)
              </title>
            </circle>
          );
        })}
        <text
          x="80"
          y="75"
          textAnchor="middle"
          fontSize="11"
          fill="var(--text-muted)"
          fontWeight="600"
        >
          TOTAL SPENT
        </text>
        <text
          x="80"
          y="94"
          textAnchor="middle"
          fontSize="16"
          fill="var(--text)"
          fontWeight="800"
          className="tabular"
        >
          {formatCurrency(total, currency, { compact: total >= 10000 })}
        </text>
      </svg>

      <div className="breakdown-list">
        {items.slice(0, 6).map((item) => (
          <div key={item.categoryId || item.name} className="breakdown-row">
            <div className="breakdown-label">
              <span className="dot" style={{ background: item.color }} />
              <span title={item.name}>{item.name}</span>
            </div>
            <div className="tabular" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <span style={{ fontWeight: 600 }}>
                {formatCurrency(item.total, currency, { compact: item.total >= 100000 })}
              </span>
              <span style={{ fontSize: 11.5, color: 'var(--text-muted)', minWidth: 38, textAlign: 'right' }}>
                {item.percentage}%
              </span>
            </div>
          </div>
        ))}
        {items.length > 6 ? (
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            +{items.length - 6} more categories
          </div>
        ) : null}
      </div>
    </div>
  );
}
