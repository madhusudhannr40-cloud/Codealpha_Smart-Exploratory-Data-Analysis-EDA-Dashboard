import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
} from 'lucide-react';
import { EmptyDatasetState } from '../components/EmptyDatasetState';
import type { DatasetAnalysis, DatasetState } from '../types/eda';

interface OverviewPageProps {
  dataset: DatasetState | null;
  analysis: DatasetAnalysis | null;
  onTriggerUpload: () => void;
  onLoadSample: () => void;
}

export const OverviewPage: React.FC<OverviewPageProps> = ({
  dataset,
  analysis,
  onTriggerUpload,
  onLoadSample,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const filteredAndSortedRows = useMemo(() => {
    if (!dataset) return [];
    const q = searchQuery.trim().toLowerCase();

    let result = dataset.rows.map((row, idx) => ({ row, originalIndex: idx + 1 }));

    if (q) {
      result = result.filter(({ row }) =>
        dataset.headers.some((h) => {
          const val = row[h];
          return val !== null && val !== undefined && String(val).toLowerCase().includes(q);
        })
      );
    }

    if (sortCol) {
      result = [...result].sort((a, b) => {
        const va = a.row[sortCol];
        const vb = b.row[sortCol];
        if (va === null || va === undefined) return 1;
        if (vb === null || vb === undefined) return -1;

        let cmp = 0;
        if (typeof va === 'number' && typeof vb === 'number') {
          cmp = va - vb;
        } else {
          cmp = String(va).localeCompare(String(vb), undefined, { numeric: true });
        }
        return sortDir === 'asc' ? cmp : -cmp;
      });
    }

    return result;
  }, [dataset, searchQuery, sortCol, sortDir]);

  if (!dataset || !analysis) {
    return (
      <EmptyDatasetState
        title="No Dataset Loaded"
        description="Upload a CSV file or load a sample dataset to inspect column schemas, data types, and paginated records."
        onTriggerUpload={onTriggerUpload}
        onLoadSample={onLoadSample}
      />
    );
  }

  const totalMatches = filteredAndSortedRows.length;
  const totalPages = Math.max(1, Math.ceil(totalMatches / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const pageRows = filteredAndSortedRows.slice(startIdx, startIdx + pageSize);

  const handleSort = (col: string) => {
    if (sortCol === col) {
      if (sortDir === 'asc') {
        setSortDir('desc');
      } else {
        setSortCol(null);
      }
    } else {
      setSortCol(col);
      setSortDir('asc');
    }
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Dataset Overview</h1>
        <p className="text-sm text-slate-600 mt-1 tabular-nums">
          {dataset.name} · {analysis.snapshot.totalRows.toLocaleString('en-US')} rows ·{' '}
          {analysis.snapshot.totalColumns} columns ({analysis.numericalColumns.length} numerical,{' '}
          {analysis.categoricalColumns.length} categorical)
        </p>
      </div>

      {/* Column Schema Summary */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Column Schema &amp; Data Types</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Numerical: {analysis.numericalColumns.length > 0 ? analysis.numericalColumns.join(', ') : 'None'} ·{' '}
              Categorical: {analysis.categoricalColumns.length > 0 ? analysis.categoricalColumns.join(', ') : 'None'}
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4 text-left">#</th>
                <th className="py-2.5 px-4 text-left">Column Name</th>
                <th className="py-2.5 px-4 text-left">Inferred Type</th>
                <th className="py-2.5 px-4 text-right">Non-Null</th>
                <th className="py-2.5 px-4 text-right">Missing</th>
                <th className="py-2.5 px-4 text-right">Unique</th>
                <th className="py-2.5 px-4 text-left">Sample Values</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {analysis.columns.map((col, idx) => (
                <tr key={col.name} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 text-xs text-slate-400 font-mono tabular-nums">
                    {idx + 1}
                  </td>
                  <td className="py-2.5 px-4 font-medium text-slate-900">{col.name}</td>
                  <td className="py-2.5 px-4 text-xs">
                    <span
                      className={
                        col.type === 'numerical'
                          ? 'text-blue-700 font-medium'
                          : 'text-slate-700 font-medium'
                      }
                    >
                      {col.type === 'numerical' ? 'Numerical' : 'Categorical'}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                    {col.nonNullCount.toLocaleString('en-US')}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                    <span className={col.missingCount > 0 ? 'text-amber-700 font-medium' : 'text-slate-500'}>
                      {col.missingCount.toLocaleString('en-US')} ({col.missingPct.toFixed(1)}%)
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                    {col.uniqueCount.toLocaleString('en-US')}
                  </td>
                  <td className="py-2.5 px-4 text-xs text-slate-500 max-w-xs truncate font-mono">
                    {col.sampleValues.length > 0
                      ? col.sampleValues.map((v) => String(v)).join(', ')
                      : 'All values missing'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Interactive Data Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Data Explorer</h2>
            <p className="text-xs text-slate-500 tabular-nums mt-0.5">
              Showing {totalMatches === 0 ? 0 : startIdx + 1}–{Math.min(startIdx + pageSize, totalMatches)} of{' '}
              {totalMatches.toLocaleString('en-US')} matching records
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search across all columns..."
                aria-label="Search dataset rows"
                className="pl-9 pr-8 py-1.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 w-64"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setPage(1);
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              aria-label="Rows per page"
              className="px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            >
              <option value={15}>15 rows / page</option>
              <option value={25}>25 rows / page</option>
              <option value={50}>50 rows / page</option>
              <option value={100}>100 rows / page</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                <th className="py-2.5 px-3 text-left font-semibold text-slate-500 border-r border-slate-200 w-14">
                  Row
                </th>
                {dataset.headers.map((header) => {
                  const isSorted = sortCol === header;
                  return (
                    <th key={header} className="py-2 px-3 text-left font-semibold whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleSort(header)}
                        className="inline-flex items-center gap-1.5 hover:text-blue-600 transition-colors cursor-pointer"
                      >
                        <span>{header}</span>
                        {isSorted ? (
                          sortDir === 'asc' ? (
                            <ArrowUp className="w-3.5 h-3.5 text-blue-600" />
                          ) : (
                            <ArrowDown className="w-3.5 h-3.5 text-blue-600" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                        )}
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={dataset.headers.length + 1}
                    className="py-10 text-center text-sm text-slate-500"
                  >
                    No rows match your search filter "{searchQuery}".
                  </td>
                </tr>
              ) : (
                pageRows.map(({ row, originalIndex }) => (
                  <tr key={originalIndex} className="hover:bg-slate-50/80">
                    <td className="py-2 px-3 font-mono tabular-nums text-slate-400 border-r border-slate-100">
                      {originalIndex}
                    </td>
                    {dataset.headers.map((header) => {
                      const val = row[header];
                      const isMissing = val === null || val === undefined || val === '';
                      const isNum = typeof val === 'number';
                      return (
                        <td
                          key={header}
                          className={`py-2 px-3 whitespace-nowrap max-w-[220px] truncate ${
                            isMissing
                              ? 'text-amber-600 italic'
                              : isNum
                              ? 'font-mono tabular-nums text-slate-900'
                              : 'text-slate-700'
                          }`}
                          title={isMissing ? 'Missing' : String(val)}
                        >
                          {isMissing ? 'null' : String(val)}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/60 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <div className="tabular-nums">
            Page <span className="font-semibold text-slate-900">{safePage}</span> of{' '}
            <span className="font-semibold text-slate-900">{totalPages}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage(1)}
              className="px-2.5 py-1.5 border border-slate-300 rounded-md bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              First
            </button>
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-300 rounded-md bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-300 rounded-md bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage(totalPages)}
              className="px-2.5 py-1.5 border border-slate-300 rounded-md bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              Last
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
