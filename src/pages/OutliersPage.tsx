import React, { useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { BoxPlotChart } from '../components/BoxPlotChart';
import { EmptyDatasetState } from '../components/EmptyDatasetState';
import type { DatasetAnalysis, DatasetState } from '../types/eda';
import { formatNum, formatPct } from '../utils/edaEngine';

interface OutliersPageProps {
  dataset: DatasetState | null;
  analysis: DatasetAnalysis | null;
  onTriggerUpload: () => void;
  onLoadSample: () => void;
}

export const OutliersPage: React.FC<OutliersPageProps> = ({
  dataset,
  analysis,
  onTriggerUpload,
  onLoadSample,
}) => {
  const [selectedCol, setSelectedCol] = useState<string>('');

  if (!dataset || !analysis) {
    return (
      <EmptyDatasetState
        title="No Dataset for Outlier Detection"
        description="Upload a CSV file or load a sample dataset to run IQR-based outlier detection and inspect flagged records."
        onTriggerUpload={onTriggerUpload}
        onLoadSample={onLoadSample}
      />
    );
  }

  const { outliers, numericalStats } = analysis;

  if (outliers.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Outlier Detection</h1>
          <p className="text-sm text-slate-600 mt-1">
            IQR-based anomaly screening (1.5 × IQR rule) for numerical features.
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
          No numerical columns were detected in this dataset. Outlier detection requires at least one numerical column.
        </div>
      </div>
    );
  }

  const defaultCol =
    outliers.find((o) => o.outlierCount > 0)?.column ?? outliers[0].column;
  const activeOutlier =
    outliers.find((o) => o.column === selectedCol) ??
    outliers.find((o) => o.column === defaultCol) ??
    outliers[0];
  const activeStats = numericalStats.find((s) => s.column === activeOutlier.column)!;

  const previewHeaders = dataset.headers.slice(0, 6);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Outlier Detection (IQR Method)
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Flags values below Q1 − 1.5 × IQR or above Q3 + 1.5 × IQR. Records are preserved for inspection and never deleted automatically.
          </p>
        </div>
      </div>

      {/* Summary Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            Numerical Columns IQR Bounds &amp; Outlier Counts
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                <th className="py-2.5 px-4 text-left">Column</th>
                <th className="py-2.5 px-3 text-right">Q1</th>
                <th className="py-2.5 px-3 text-right">Q3</th>
                <th className="py-2.5 px-3 text-right">IQR</th>
                <th className="py-2.5 px-3 text-right">Lower Bound</th>
                <th className="py-2.5 px-3 text-right">Upper Bound</th>
                <th className="py-2.5 px-3 text-right">Outliers</th>
                <th className="py-2.5 px-4 text-right">Outlier %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
              {outliers.map((o) => {
                const isSelected = o.column === activeOutlier.column;
                return (
                  <tr
                    key={o.column}
                    onClick={() => setSelectedCol(o.column)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50/70'
                    }`}
                  >
                    <td className="py-2.5 px-4 font-sans font-semibold text-slate-900">
                      {o.column}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-700">{formatNum(o.q1)}</td>
                    <td className="py-2.5 px-3 text-right text-slate-700">{formatNum(o.q3)}</td>
                    <td className="py-2.5 px-3 text-right text-slate-700">{formatNum(o.iqr)}</td>
                    <td className="py-2.5 px-3 text-right text-slate-600">
                      {formatNum(o.lowerBound)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-600">
                      {formatNum(o.upperBound)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold">
                      <span className={o.outlierCount > 0 ? 'text-red-600' : 'text-emerald-700'}>
                        {o.outlierCount}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-700">
                      {formatPct(o.outlierPct, 2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Box Plot & Record Inspector */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Outlier Record Inspector: {activeOutlier.column}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Valid fences: [{formatNum(activeOutlier.lowerBound)}, {formatNum(activeOutlier.upperBound)}] ·{' '}
              {activeOutlier.outlierCount} flagged record{activeOutlier.outlierCount === 1 ? '' : 's'}
            </p>
          </div>
          <select
            value={activeOutlier.column}
            onChange={(e) => setSelectedCol(e.target.value)}
            aria-label="Select column to inspect outliers"
            className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-800"
          >
            {outliers.map((o) => (
              <option key={o.column} value={o.column}>
                {o.column} ({o.outlierCount} outliers)
              </option>
            ))}
          </select>
        </div>

        <div className="pt-2 border-t border-slate-100">
          <BoxPlotChart stats={activeStats} outlierAnalysis={activeOutlier} />
        </div>

        <div className="pt-4 border-t border-slate-200">
          {activeOutlier.outliers.length === 0 ? (
            <div className="py-8 text-center text-sm text-emerald-700">
              No outlier records detected in "{activeOutlier.column}". All values fall within the 1.5 × IQR fences.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <div className="flex items-center gap-2 text-xs text-slate-600 mb-3">
                <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
                <span>
                  Showing {Math.min(100, activeOutlier.outliers.length)} of{' '}
                  {activeOutlier.outliers.length} outlier records for "{activeOutlier.column}"
                </span>
              </div>
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                    <th className="py-2 px-3 text-left">Row #</th>
                    <th className="py-2 px-3 text-right">{activeOutlier.column}</th>
                    <th className="py-2 px-3 text-left">Fence Violation</th>
                    {previewHeaders
                      .filter((h) => h !== activeOutlier.column)
                      .map((h) => (
                        <th key={h} className="py-2 px-3 text-left whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeOutlier.outliers.slice(0, 100).map((rec) => {
                    const isHigh =
                      activeOutlier.upperBound !== null &&
                      rec.value > activeOutlier.upperBound;
                    return (
                      <tr key={rec.rowIndex} className="hover:bg-slate-50/70">
                        <td className="py-2 px-3 font-mono tabular-nums text-slate-500">
                          {rec.rowIndex}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-red-600">
                          {formatNum(rec.value)}
                        </td>
                        <td className="py-2 px-3 text-slate-700 whitespace-nowrap">
                          {isHigh ? 'Above upper bound' : 'Below lower bound'}
                        </td>
                        {previewHeaders
                          .filter((h) => h !== activeOutlier.column)
                          .map((h) => {
                            const v = rec.row[h];
                            return (
                              <td
                                key={h}
                                className="py-2 px-3 text-slate-600 whitespace-nowrap max-w-[160px] truncate font-mono"
                              >
                                {v === null || v === undefined ? 'null' : String(v)}
                              </td>
                            );
                          })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
