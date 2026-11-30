import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  RotateCcw,
  Trash2,
  Wand2,
} from 'lucide-react';
import { EmptyDatasetState } from '../components/EmptyDatasetState';
import type { DatasetAnalysis, DatasetState } from '../types/eda';
import { formatNum } from '../utils/edaEngine';

interface CleaningPageProps {
  dataset: DatasetState | null;
  analysis: DatasetAnalysis | null;
  onTriggerUpload: () => void;
  onLoadSample: () => void;
  onRemoveDuplicates: () => void;
  onRemoveMissingRows: (columnScope: string) => void;
  onImputeNumerical: (columnScope: string, strategy: 'mean' | 'median') => void;
  onImputeCategorical: (columnScope: string) => void;
  onRemoveColumn: (columnName: string) => void;
  onResetOriginal: () => void;
  onDownloadCleanedCsv: () => void;
}

export const CleaningPage: React.FC<CleaningPageProps> = ({
  dataset,
  analysis,
  onTriggerUpload,
  onLoadSample,
  onRemoveDuplicates,
  onRemoveMissingRows,
  onImputeNumerical,
  onImputeCategorical,
  onRemoveColumn,
  onResetOriginal,
  onDownloadCleanedCsv,
}) => {
  const [missingDropScope, setMissingDropScope] = useState('__all__');
  const [numImputeCol, setNumImputeCol] = useState('__all__');
  const [numStrategy, setNumStrategy] = useState<'mean' | 'median'>('mean');
  const [catImputeCol, setCatImputeCol] = useState('__all__');
  const [colToDrop, setColToDrop] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!dataset || !analysis) {
    return (
      <EmptyDatasetState
        title="No Dataset to Clean"
        description="Upload a CSV file or load a sample dataset to inspect missing values, remove duplicates, impute values, and download cleaned CSVs."
        onTriggerUpload={onTriggerUpload}
        onLoadSample={onLoadSample}
      />
    );
  }

  const { snapshot, columns, numericalStats, categoricalStats } = analysis;
  const before = dataset.beforeCleaningSnapshot ?? snapshot;
  const hasChanges = dataset.cleaningLog.length > 0;

  const numColsWithMissing = numericalStats.filter((s) => s.missingCount > 0);
  const catColsWithMissing = categoricalStats.filter((c) => c.missingCount > 0);
  const selectedDropCol = colToDrop || dataset.headers[0] || '';

  const showFeedback = (msg: string) => {
    setFeedback(msg);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Data Cleaning</h1>
          <p className="text-sm text-slate-600 mt-1">
            Apply non-destructive transformations, inspect before/after quality metrics, and export cleaned CSV data.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {hasChanges && (
            <button
              type="button"
              onClick={() => {
                onResetOriginal();
                showFeedback('Dataset restored to original uploaded state.');
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reset to Original
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onDownloadCleanedCsv();
              showFeedback('Cleaned CSV download started.');
            }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download Cleaned CSV
          </button>
        </div>
      </div>

      {feedback && (
        <div className="flex items-center justify-between gap-3 p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{feedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-medium text-emerald-700 hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Before vs After Comparison */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Before vs. After Cleaning Statistics
          </h2>
          <span className="text-xs text-slate-500 tabular-nums">
            {dataset.cleaningLog.length} operation{dataset.cleaningLog.length === 1 ? '' : 's'} applied
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-5 text-left">Quality Metric</th>
                <th className="py-2.5 px-5 text-right">Before Cleaning</th>
                <th className="py-2.5 px-5 text-right">After Cleaning (Current)</th>
                <th className="py-2.5 px-5 text-right">Delta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums font-mono">
              <tr>
                <td className="py-2.5 px-5 font-sans font-medium text-slate-800">Total Rows</td>
                <td className="py-2.5 px-5 text-right text-slate-600">
                  {before.totalRows.toLocaleString('en-US')}
                </td>
                <td className="py-2.5 px-5 text-right font-semibold text-slate-900">
                  {snapshot.totalRows.toLocaleString('en-US')}
                </td>
                <td className="py-2.5 px-5 text-right text-slate-600">
                  {snapshot.totalRows - before.totalRows === 0
                    ? '0'
                    : (snapshot.totalRows - before.totalRows).toLocaleString('en-US')}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-5 font-sans font-medium text-slate-800">Total Columns</td>
                <td className="py-2.5 px-5 text-right text-slate-600">{before.totalColumns}</td>
                <td className="py-2.5 px-5 text-right font-semibold text-slate-900">
                  {snapshot.totalColumns}
                </td>
                <td className="py-2.5 px-5 text-right text-slate-600">
                  {snapshot.totalColumns - before.totalColumns}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-5 font-sans font-medium text-slate-800">Missing Values</td>
                <td className="py-2.5 px-5 text-right text-slate-600">
                  {before.missingValues.toLocaleString('en-US')} ({before.missingPct.toFixed(2)}%)
                </td>
                <td className="py-2.5 px-5 text-right font-semibold text-slate-900">
                  {snapshot.missingValues.toLocaleString('en-US')} ({snapshot.missingPct.toFixed(2)}%)
                </td>
                <td className="py-2.5 px-5 text-right text-emerald-700 font-medium">
                  {snapshot.missingValues - before.missingValues}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-5 font-sans font-medium text-slate-800">Duplicate Records</td>
                <td className="py-2.5 px-5 text-right text-slate-600">
                  {before.duplicateRows.toLocaleString('en-US')}
                </td>
                <td className="py-2.5 px-5 text-right font-semibold text-slate-900">
                  {snapshot.duplicateRows.toLocaleString('en-US')}
                </td>
                <td className="py-2.5 px-5 text-right text-emerald-700 font-medium">
                  {snapshot.duplicateRows - before.duplicateRows}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Cleaning Action Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Duplicate Removal */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Duplicate Row Removal</h3>
            <p className="text-xs text-slate-600 mt-1">
              Detects exact row matches across all columns and retains the first occurrence.
            </p>
            <div className="mt-3 text-sm text-slate-700 tabular-nums">
              Detected duplicates:{' '}
              <span className="font-mono font-semibold text-slate-900">
                {snapshot.duplicateRows.toLocaleString('en-US')}
              </span>
            </div>
          </div>
          <div>
            <button
              type="button"
              disabled={snapshot.duplicateRows === 0}
              onClick={() => {
                onRemoveDuplicates();
                showFeedback(`Removed ${snapshot.duplicateRows} duplicate row(s).`);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-500 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <Trash2 className="w-4 h-4" />
              Remove Duplicate Rows
            </button>
          </div>
        </div>

        {/* Missing Row Removal */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Remove Rows with Missing Values</h3>
            <p className="text-xs text-slate-600 mt-1">
              Drop incomplete records across the entire dataset or scoped to a single column.
            </p>
            <div className="mt-3">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Scope
              </label>
              <select
                value={missingDropScope}
                onChange={(e) => setMissingDropScope(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-800"
              >
                <option value="__all__">
                  Any column with missing value ({snapshot.missingValues} cells)
                </option>
                {columns
                  .filter((c) => c.missingCount > 0)
                  .map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name} ({c.missingCount} missing rows)
                    </option>
                  ))}
              </select>
            </div>
          </div>
          <div>
            <button
              type="button"
              disabled={snapshot.missingValues === 0}
              onClick={() => {
                onRemoveMissingRows(missingDropScope);
                showFeedback(
                  missingDropScope === '__all__'
                    ? 'Removed all rows containing missing values.'
                    : `Removed rows missing "${missingDropScope}".`
                );
              }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-500 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <Trash2 className="w-4 h-4" />
              Drop Incomplete Rows
            </button>
          </div>
        </div>

        {/* Numerical Imputation */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Numerical Missing Value Imputation
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                Replace missing numeric entries using the column Mean or Median.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Target Column
                </label>
                <select
                  value={numImputeCol}
                  onChange={(e) => setNumImputeCol(e.target.value)}
                  disabled={numColsWithMissing.length === 0}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-800 disabled:bg-slate-100"
                >
                  <option value="__all__">
                    All numerical with missing ({numColsWithMissing.length})
                  </option>
                  {numColsWithMissing.map((s) => (
                    <option key={s.column} value={s.column}>
                      {s.column} ({s.missingCount} missing · {numStrategy === 'mean' ? `μ=${formatNum(s.mean)}` : `med=${formatNum(s.median)}`})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Imputation Strategy
                </label>
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setNumStrategy('mean')}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      numStrategy === 'mean'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Mean
                  </button>
                  <button
                    type="button"
                    onClick={() => setNumStrategy('median')}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      numStrategy === 'median'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Median
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div>
            <button
              type="button"
              disabled={numColsWithMissing.length === 0}
              onClick={() => {
                onImputeNumerical(numImputeCol, numStrategy);
                showFeedback(
                  `Imputed missing numerical values using ${numStrategy} (${
                    numImputeCol === '__all__' ? 'all numerical columns' : numImputeCol
                  }).`
                );
                setNumImputeCol('__all__');
              }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-500 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <Wand2 className="w-4 h-4" />
              Fill Numerical Missing ({numStrategy === 'mean' ? 'Mean' : 'Median'})
            </button>
          </div>
        </div>

        {/* Categorical Imputation & Column Removal */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          <div className="space-y-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Categorical Imputation (Mode)
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                Replace missing categorical values with the most frequent category (mode).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={catImputeCol}
                onChange={(e) => setCatImputeCol(e.target.value)}
                disabled={catColsWithMissing.length === 0}
                className="flex-1 min-w-[200px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-800 disabled:bg-slate-100"
              >
                <option value="__all__">
                  All categorical with missing ({catColsWithMissing.length})
                </option>
                {catColsWithMissing.map((c) => (
                  <option key={c.column} value={c.column}>
                    {c.column} ({c.missingCount} missing · mode: {c.mode ?? 'N/A'})
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={catColsWithMissing.length === 0}
                onClick={() => {
                  onImputeCategorical(catImputeCol);
                  showFeedback(
                    `Imputed missing categorical values with mode (${
                      catImputeCol === '__all__' ? 'all categorical columns' : catImputeCol
                    }).`
                  );
                  setCatImputeCol('__all__');
                }}
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-500 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
              >
                <Wand2 className="w-4 h-4" />
                Fill with Mode
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Remove Column</h3>
              <p className="text-xs text-slate-600 mt-1">
                Permanently drop an unneeded or high-missingness column from the working dataset.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={selectedDropCol}
                onChange={(e) => setColToDrop(e.target.value)}
                disabled={dataset.headers.length <= 1}
                className="flex-1 min-w-[200px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-800"
              >
                {dataset.headers.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={dataset.headers.length <= 1 || !selectedDropCol}
                onClick={() => {
                  onRemoveColumn(selectedDropCol);
                  showFeedback(`Dropped column "${selectedDropCol}".`);
                  setColToDrop('');
                }}
                className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-slate-200 disabled:text-slate-500 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
              >
                <Trash2 className="w-4 h-4" />
                Remove Column
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Missing Values Breakdown Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">Missing Value Breakdown by Column</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-5 text-left">Column</th>
                <th className="py-2.5 px-5 text-left">Type</th>
                <th className="py-2.5 px-5 text-right">Valid Count</th>
                <th className="py-2.5 px-5 text-right">Missing Count</th>
                <th className="py-2.5 px-5 text-right">Missing %</th>
                <th className="py-2.5 px-5 text-left">Completeness</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {columns.map((col) => {
                const completeness = 100 - col.missingPct;
                return (
                  <tr key={col.name} className="hover:bg-slate-50/60">
                    <td className="py-2.5 px-5 font-medium text-slate-900">{col.name}</td>
                    <td className="py-2.5 px-5 text-xs text-slate-600 capitalize">{col.type}</td>
                    <td className="py-2.5 px-5 text-right font-mono tabular-nums text-slate-700">
                      {col.nonNullCount.toLocaleString('en-US')}
                    </td>
                    <td className="py-2.5 px-5 text-right font-mono tabular-nums text-slate-900">
                      {col.missingCount.toLocaleString('en-US')}
                    </td>
                    <td className="py-2.5 px-5 text-right font-mono tabular-nums text-slate-700">
                      {col.missingPct.toFixed(2)}%
                    </td>
                    <td className="py-2.5 px-5 w-48">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              completeness === 100
                                ? 'bg-emerald-500'
                                : completeness >= 90
                                ? 'bg-blue-600'
                                : 'bg-amber-500'
                            }`}
                            style={{ width: `${completeness}%` }}
                          />
                        </div>
                        <span className="text-xs font-mono tabular-nums text-slate-600 w-12 text-right">
                          {completeness.toFixed(0)}%
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Cleaning Log */}
      {dataset.cleaningLog.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-base font-semibold text-slate-900 mb-3">Applied Cleaning History</h2>
          <div className="divide-y divide-slate-100 text-sm">
            {dataset.cleaningLog.map((entry) => (
              <div key={entry.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-semibold text-slate-900">{entry.action}</span>
                  <span className="text-slate-400 mx-2">·</span>
                  <span className="text-slate-600">{entry.details}</span>
                </div>
                <div className="text-xs font-mono tabular-nums text-slate-500">
                  {entry.rowsBefore} → {entry.rowsAfter} rows · {entry.colsBefore} → {entry.colsAfter} cols
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
