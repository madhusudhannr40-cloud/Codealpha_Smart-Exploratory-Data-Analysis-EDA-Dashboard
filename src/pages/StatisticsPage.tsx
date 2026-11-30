import React, { useState } from 'react';
import { EmptyDatasetState } from '../components/EmptyDatasetState';
import type { DatasetAnalysis, DatasetState } from '../types/eda';
import { formatNum } from '../utils/edaEngine';

interface StatisticsPageProps {
  dataset: DatasetState | null;
  analysis: DatasetAnalysis | null;
  onTriggerUpload: () => void;
  onLoadSample: () => void;
}

export const StatisticsPage: React.FC<StatisticsPageProps> = ({
  dataset,
  analysis,
  onTriggerUpload,
  onLoadSample,
}) => {
  const [selectedCatCol, setSelectedCatCol] = useState<string>('');

  if (!dataset || !analysis) {
    return (
      <EmptyDatasetState
        title="No Dataset for Statistical Analysis"
        description="Upload a CSV file or load a sample dataset to calculate descriptive statistics, quartiles, variance, and category frequencies."
        onTriggerUpload={onTriggerUpload}
        onLoadSample={onLoadSample}
      />
    );
  }

  const { numericalStats, categoricalStats } = analysis;
  const activeCatStat =
    categoricalStats.find((c) => c.column === selectedCatCol) ?? categoricalStats[0] ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Statistical Analysis</h1>
        <p className="text-sm text-slate-600 mt-1">
          Comprehensive univariate metrics across {numericalStats.length} numerical and{' '}
          {categoricalStats.length} categorical columns.
        </p>
      </div>

      {/* Numerical Descriptive Statistics */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            Numerical Descriptive Statistics
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Mean, median, mode, dispersion (variance &amp; sample standard deviation), and quartiles
          </p>
        </div>

        {numericalStats.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No numerical columns were detected in this dataset.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                  <th className="py-2.5 px-4 text-left sticky left-0 bg-slate-50 z-10">Column</th>
                  <th className="py-2.5 px-3 text-right">Count</th>
                  <th className="py-2.5 px-3 text-right">Unique</th>
                  <th className="py-2.5 px-3 text-right">Mean</th>
                  <th className="py-2.5 px-3 text-right">Median</th>
                  <th className="py-2.5 px-3 text-right">Mode</th>
                  <th className="py-2.5 px-3 text-right">Std Dev</th>
                  <th className="py-2.5 px-3 text-right">Variance</th>
                  <th className="py-2.5 px-3 text-right">Min</th>
                  <th className="py-2.5 px-3 text-right">Q1 (25%)</th>
                  <th className="py-2.5 px-3 text-right">Q3 (75%)</th>
                  <th className="py-2.5 px-3 text-right">Max</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                {numericalStats.map((s) => (
                  <tr key={s.column} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-sans font-semibold text-slate-900 sticky left-0 bg-white">
                      {s.column}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-700">{s.count}</td>
                    <td className="py-2.5 px-3 text-right text-slate-700">{s.uniqueCount}</td>
                    <td className="py-2.5 px-3 text-right text-slate-900 font-medium">
                      {formatNum(s.mean)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-900">{formatNum(s.median)}</td>
                    <td className="py-2.5 px-3 text-right text-slate-700">
                      {s.mode !== null ? `${formatNum(s.mode)} (${s.modeFrequency}x)` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-700">{formatNum(s.stdDev)}</td>
                    <td className="py-2.5 px-3 text-right text-slate-600">{formatNum(s.variance)}</td>
                    <td className="py-2.5 px-3 text-right text-slate-700">{formatNum(s.min)}</td>
                    <td className="py-2.5 px-3 text-right text-slate-700">{formatNum(s.q1)}</td>
                    <td className="py-2.5 px-3 text-right text-slate-700">{formatNum(s.q3)}</td>
                    <td className="py-2.5 px-3 text-right text-slate-700">{formatNum(s.max)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Categorical Summary & Frequency Explorer */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Categorical Frequency Analysis
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Unique value counts, modal categories, and full value frequency tables
            </p>
          </div>

          {categoricalStats.length > 0 && activeCatStat && (
            <select
              value={activeCatStat.column}
              onChange={(e) => setSelectedCatCol(e.target.value)}
              aria-label="Select categorical column for frequency breakdown"
              className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-800"
            >
              {categoricalStats.map((c) => (
                <option key={c.column} value={c.column}>
                  Inspect: {c.column} ({c.uniqueCount} unique)
                </option>
              ))}
            </select>
          )}
        </div>

        {categoricalStats.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No categorical columns were detected in this dataset.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
            {/* Summary Table */}
            <div className="lg:col-span-6 overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                    <th className="py-2.5 px-4 text-left">Column</th>
                    <th className="py-2.5 px-3 text-right">Count</th>
                    <th className="py-2.5 px-3 text-right">Missing</th>
                    <th className="py-2.5 px-3 text-right">Unique</th>
                    <th className="py-2.5 px-4 text-left">Mode (Top Value)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {categoricalStats.map((c) => {
                    const isSelected = activeCatStat?.column === c.column;
                    return (
                      <tr
                        key={c.column}
                        onClick={() => setSelectedCatCol(c.column)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50/70'
                        }`}
                      >
                        <td className="py-2.5 px-4 font-semibold text-slate-900">{c.column}</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                          {c.count}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                          {c.missingCount}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                          {c.uniqueCount}
                        </td>
                        <td className="py-2.5 px-4 text-slate-700 truncate max-w-[180px]">
                          {c.mode ? `${c.mode} (${c.modePct.toFixed(1)}%)` : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Category Frequency Detail */}
            <div className="lg:col-span-6 p-5">
              {activeCatStat && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Category Frequencies: {activeCatStat.column}
                    </h3>
                    <span className="text-xs text-slate-500 tabular-nums">
                      Top {Math.min(25, activeCatStat.frequencies.length)} of{' '}
                      {activeCatStat.frequencies.length} values
                    </span>
                  </div>

                  {activeCatStat.frequencies.length === 0 ? (
                    <p className="text-sm text-slate-500 py-6 text-center">
                      All values in this column are missing.
                    </p>
                  ) : (
                    <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                      {activeCatStat.frequencies.slice(0, 25).map((item) => (
                        <div key={item.value} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-slate-800 truncate max-w-[260px]">
                              {item.value}
                            </span>
                            <span className="font-mono tabular-nums text-slate-600">
                              {item.count} ({item.percentage.toFixed(1)}%)
                            </span>
                          </div>
                          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-600 rounded-full"
                              style={{ width: `${Math.max(2, item.percentage)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
