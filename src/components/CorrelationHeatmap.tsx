import React, { useState } from 'react';
import type { CorrelationResult } from '../types/eda';

interface CorrelationHeatmapProps {
  correlation: CorrelationResult;
}

function getCellStyle(val: number | null): { bg: string; text: string } {
  if (val === null) {
    return { bg: 'rgb(241, 245, 249)', text: '#94a3b8' };
  }
  const abs = Math.abs(val);
  if (val >= 0) {
    // White -> Blue (#2563EB)
    const r = Math.round(248 - abs * (248 - 37));
    const g = Math.round(250 - abs * (250 - 99));
    const b = Math.round(252 - abs * (252 - 235));
    return {
      bg: `rgb(${r}, ${g}, ${b})`,
      text: abs > 0.55 ? '#ffffff' : '#0f172a',
    };
  } else {
    // White -> Crimson (#DC2626)
    const r = Math.round(248 - abs * (248 - 220));
    const g = Math.round(250 - abs * (250 - 38));
    const b = Math.round(252 - abs * (252 - 38));
    return {
      bg: `rgb(${r}, ${g}, ${b})`,
      text: abs > 0.55 ? '#ffffff' : '#0f172a',
    };
  }
}

export const CorrelationHeatmap: React.FC<CorrelationHeatmapProps> = ({ correlation }) => {
  const [hovered, setHovered] = useState<{
    colA: string;
    colB: string;
    r: number | null;
  } | null>(null);

  const { columns, matrix } = correlation;

  if (columns.length < 2) {
    return (
      <div className="py-12 text-center text-sm text-slate-500">
        Correlation heatmap requires at least 2 numerical columns. This dataset currently has {columns.length}.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex items-center gap-3">
          <span>-1.0 (Negative)</span>
          <div
            className="w-36 h-2.5 rounded border border-slate-200"
            style={{
              background:
                'linear-gradient(90deg, #dc2626 0%, #f8fafc 50%, #2563eb 100%)',
            }}
          />
          <span>+1.0 (Positive)</span>
        </div>
        <div className="font-mono tabular-nums text-slate-800 min-h-[18px]">
          {hovered
            ? `${hovered.colA} vs. ${hovered.colB}: r = ${
                hovered.r !== null ? hovered.r.toFixed(3) : 'N/A'
              }`
            : 'Hover any matrix cell to inspect correlation coefficient'}
        </div>
      </div>

      <div className="overflow-x-auto border border-slate-200 rounded-lg">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr>
              <th className="bg-slate-50 border-b border-r border-slate-200 p-2.5 text-left font-semibold text-slate-700 sticky left-0 z-10 min-w-[140px]">
                Variable
              </th>
              {columns.map((col) => (
                <th
                  key={col}
                  className="bg-slate-50 border-b border-slate-200 p-2.5 text-center font-semibold text-slate-700 min-w-[96px] max-w-[140px] truncate"
                  title={col}
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {columns.map((rowCol, i) => (
              <tr key={rowCol}>
                <td
                  className="bg-slate-50 border-b border-r border-slate-200 p-2.5 font-semibold text-slate-800 sticky left-0 z-10 truncate max-w-[180px]"
                  title={rowCol}
                >
                  {rowCol}
                </td>
                {matrix[i].map((val, j) => {
                  const style = getCellStyle(val);
                  return (
                    <td
                      key={`${i}-${j}`}
                      onMouseEnter={() =>
                        setHovered({ colA: rowCol, colB: columns[j], r: val })
                      }
                      onMouseLeave={() => setHovered(null)}
                      style={{ backgroundColor: style.bg, color: style.text }}
                      className="border-b border-slate-200/70 p-2.5 text-center font-mono tabular-nums transition-opacity hover:opacity-90 cursor-default"
                    >
                      {val !== null ? val.toFixed(2) : 'N/A'}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
