import React, { useState } from 'react';
import type { ColumnOutlierAnalysis, NumericalStats } from '../types/eda';
import { formatNum } from '../utils/edaEngine';

interface BoxPlotChartProps {
  stats: NumericalStats;
  outlierAnalysis: ColumnOutlierAnalysis;
}

export const BoxPlotChart: React.FC<BoxPlotChartProps> = ({ stats, outlierAnalysis }) => {
  const [hoverInfo, setHoverInfo] = useState<string | null>(null);

  if (
    stats.count === 0 ||
    stats.min === null ||
    stats.max === null ||
    stats.q1 === null ||
    stats.median === null ||
    stats.q3 === null
  ) {
    return (
      <div className="h-64 flex items-center justify-center text-sm text-slate-500">
        No valid numeric values available for box plot rendering.
      </div>
    );
  }

  const minVal = stats.min;
  const maxVal = stats.max;
  const q1 = stats.q1;
  const median = stats.median;
  const q3 = stats.q3;
  const mean = stats.mean ?? median;

  const lowerWhisker = outlierAnalysis.minNonOutlier ?? q1;
  const upperWhisker = outlierAnalysis.maxNonOutlier ?? q3;

  const span = maxVal - minVal;
  const padding = span === 0 ? Math.abs(minVal) * 0.1 || 1 : span * 0.08;
  const domainMin = minVal - padding;
  const domainMax = maxVal + padding;
  const domainSpan = domainMax - domainMin || 1;

  const width = 760;
  const height = 240;
  const leftMargin = 56;
  const rightMargin = 40;
  const plotW = width - leftMargin - rightMargin;
  const centerY = 104;
  const boxH = 58;

  const toX = (val: number) => leftMargin + ((val - domainMin) / domainSpan) * plotW;

  const xLowerWhisker = toX(lowerWhisker);
  const xUpperWhisker = toX(upperWhisker);
  const xQ1 = toX(q1);
  const xMedian = toX(median);
  const xQ3 = toX(q3);
  const xMean = toX(mean);

  // Deduplicate outlier dots visually while keeping exact count
  const renderedOutliers = outlierAnalysis.outliers.slice(0, 120);

  // Build 5 axis ticks
  const ticks = Array.from({ length: 5 }, (_, idx) => {
    const val = domainMin + (idx / 4) * domainSpan;
    return { val, x: toX(val) };
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <div>
          Box &amp; Whisker distribution for <span className="font-semibold text-slate-900">{stats.column}</span>
          {' · '}n = <span className="font-mono tabular-nums">{stats.count}</span>
        </div>
        <div className="font-mono tabular-nums text-slate-700 min-h-[18px]">
          {hoverInfo ?? `Q1: ${formatNum(q1)} · Median: ${formatNum(median)} · Q3: ${formatNum(q3)} · Mean: ${formatNum(mean)}`}
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[520px] h-auto select-none"
          role="img"
          aria-label={`Box plot for ${stats.column}`}
        >
          {/* Grid lines */}
          {ticks.map((t, idx) => (
            <g key={idx}>
              <line
                x1={t.x}
                y1={28}
                x2={t.x}
                y2={176}
                stroke="#e2e8f0"
                strokeDasharray="3 3"
              />
              <text
                x={t.x}
                y={198}
                textAnchor="middle"
                fontSize="11"
                fill="#64748b"
                fontFamily="JetBrains Mono, monospace"
              >
                {formatNum(t.val, 1)}
              </text>
            </g>
          ))}

          {/* Axis line */}
          <line x1={leftMargin} y1={176} x2={width - rightMargin} y2={176} stroke="#cbd5e1" />

          {/* Whiskers */}
          <line
            x1={xLowerWhisker}
            y1={centerY}
            x2={xQ1}
            y2={centerY}
            stroke="#475569"
            strokeWidth={2}
          />
          <line
            x1={xQ3}
            y1={centerY}
            x2={xUpperWhisker}
            y2={centerY}
            stroke="#475569"
            strokeWidth={2}
          />
          <line
            x1={xLowerWhisker}
            y1={centerY - 16}
            x2={xLowerWhisker}
            y2={centerY + 16}
            stroke="#475569"
            strokeWidth={2}
            onMouseEnter={() => setHoverInfo(`Lower Whisker: ${formatNum(lowerWhisker)}`)}
            onMouseLeave={() => setHoverInfo(null)}
          />
          <line
            x1={xUpperWhisker}
            y1={centerY - 16}
            x2={xUpperWhisker}
            y2={centerY + 16}
            stroke="#475569"
            strokeWidth={2}
            onMouseEnter={() => setHoverInfo(`Upper Whisker: ${formatNum(upperWhisker)}`)}
            onMouseLeave={() => setHoverInfo(null)}
          />

          {/* IQR Box */}
          <rect
            x={xQ1}
            y={centerY - boxH / 2}
            width={Math.max(2, xQ3 - xQ1)}
            height={boxH}
            rx={4}
            fill="#dbeafe"
            stroke="#2563eb"
            strokeWidth={2}
            onMouseEnter={() =>
              setHoverInfo(`IQR: ${formatNum(stats.iqr)} (Q1 ${formatNum(q1)} to Q3 ${formatNum(q3)})`)
            }
            onMouseLeave={() => setHoverInfo(null)}
          />

          {/* Median Line */}
          <line
            x1={xMedian}
            y1={centerY - boxH / 2}
            x2={xMedian}
            y2={centerY + boxH / 2}
            stroke="#1e3a8a"
            strokeWidth={3}
            onMouseEnter={() => setHoverInfo(`Median (Q2): ${formatNum(median)}`)}
            onMouseLeave={() => setHoverInfo(null)}
          />

          {/* Mean Diamond */}
          <polygon
            points={`${xMean},${centerY - 6} ${xMean + 6},${centerY} ${xMean},${centerY + 6} ${xMean - 6},${centerY}`}
            fill="#d97706"
            stroke="#ffffff"
            strokeWidth={1.5}
            onMouseEnter={() => setHoverInfo(`Mean: ${formatNum(mean)}`)}
            onMouseLeave={() => setHoverInfo(null)}
          />

          {/* Outliers */}
          {renderedOutliers.map((o, idx) => {
            const ox = toX(o.value);
            return (
              <circle
                key={`${o.rowIndex}-${idx}`}
                cx={ox}
                cy={centerY + ((idx % 3) - 1) * 5}
                r={4.5}
                fill="#dc2626"
                fillOpacity={0.8}
                stroke="#ffffff"
                strokeWidth={1}
                onMouseEnter={() =>
                  setHoverInfo(`Outlier Row #${o.rowIndex}: ${formatNum(o.value)}`)
                }
                onMouseLeave={() => setHoverInfo(null)}
              />
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap items-center gap-5 text-xs text-slate-600 pt-1">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-xs bg-blue-100 border border-blue-600 inline-block" />
          IQR Box (Q1–Q3)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-blue-900 inline-block" />
          Median
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rotate-45 bg-amber-600 inline-block" />
          Mean
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-red-600 inline-block" />
          Outliers ({outlierAnalysis.outlierCount})
        </span>
      </div>
    </div>
  );
};
