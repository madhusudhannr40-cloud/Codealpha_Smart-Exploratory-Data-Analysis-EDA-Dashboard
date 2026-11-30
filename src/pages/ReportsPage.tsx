import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Download, FileCode2, FileText } from 'lucide-react';
import { EmptyDatasetState } from '../components/EmptyDatasetState';
import type { DatasetAnalysis, DatasetState } from '../types/eda';
import { formatNum, formatPct } from '../utils/edaEngine';
import {
  generateHtmlReport,
  generateTextReport,
  triggerFileDownload,
} from '../utils/reportGenerator';

interface ReportsPageProps {
  dataset: DatasetState | null;
  analysis: DatasetAnalysis | null;
  onTriggerUpload: () => void;
  onLoadSample: () => void;
}

export const ReportsPage: React.FC<ReportsPageProps> = ({
  dataset,
  analysis,
  onTriggerUpload,
  onLoadSample,
}) => {
  const [downloadStatus, setDownloadStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  if (!dataset || !analysis) {
    return (
      <EmptyDatasetState
        title="No Dataset for Report Generation"
        description="Upload a CSV file or load a sample dataset to compile and download complete HTML and TXT exploratory data analysis reports."
        onTriggerUpload={onTriggerUpload}
        onLoadSample={onLoadSample}
      />
    );
  }

  const baseName = dataset.name.replace(/\.csv$/i, '').replace(/[^a-z0-9_-]+/gi, '_');

  const handleDownloadHtml = () => {
    try {
      const html = generateHtmlReport(dataset, analysis);
      triggerFileDownload(html, `${baseName}_eda_report.html`, 'text/html;charset=utf-8');
      setDownloadStatus({
        type: 'success',
        message: `Downloaded ${baseName}_eda_report.html`,
      });
    } catch (err) {
      setDownloadStatus({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to generate HTML report.',
      });
    }
  };

  const handleDownloadTxt = () => {
    try {
      const txt = generateTextReport(dataset, analysis);
      triggerFileDownload(txt, `${baseName}_eda_report.txt`, 'text/plain;charset=utf-8');
      setDownloadStatus({
        type: 'success',
        message: `Downloaded ${baseName}_eda_report.txt`,
      });
    } catch (err) {
      setDownloadStatus({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to generate TXT report.',
      });
    }
  };

  const { snapshot, findings, numericalStats, outliers, correlation } = analysis;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">EDA Reports</h1>
          <p className="text-sm text-slate-600 mt-1">
            Export a complete exploratory data analysis report with quality metrics, descriptive statistics, outliers, correlations, and charts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleDownloadHtml}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileCode2 className="w-4 h-4" />
            Download HTML Report
          </button>
          <button
            type="button"
            onClick={handleDownloadTxt}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            Download TXT Report
          </button>
        </div>
      </div>

      {downloadStatus && (
        <div
          className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border text-sm ${
            downloadStatus.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {downloadStatus.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            )}
            <span>{downloadStatus.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setDownloadStatus(null)}
            className="text-xs font-medium hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Report Preview Document */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 md:p-8 space-y-6">
        <div className="pb-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-slate-500">Report Preview</div>
            <h2 className="text-xl font-bold text-slate-900 mt-0.5">{dataset.name}</h2>
          </div>
          <div className="text-xs text-slate-500 tabular-nums">
            {snapshot.totalRows.toLocaleString('en-US')} rows · {snapshot.totalColumns} columns ·{' '}
            {snapshot.missingValues.toLocaleString('en-US')} missing ({snapshot.missingPct.toFixed(1)}%)
          </div>
        </div>

        {/* Findings */}
        <div>
          <h3 className="text-sm font-semibold text-slate-900 mb-2">Summary of Findings</h3>
          <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5">
            {findings.map((f, idx) => (
              <li key={idx}>{f}</li>
            ))}
          </ul>
        </div>

        {/* Data Quality & Cleaning Summary */}
        <div className="pt-4 border-t border-slate-100">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Data Quality Summary</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
            <div>
              <div className="text-xs text-slate-500">Records</div>
              <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                {snapshot.totalRows.toLocaleString('en-US')}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Missing Cells</div>
              <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                {snapshot.missingValues.toLocaleString('en-US')} ({snapshot.missingPct.toFixed(2)}%)
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Duplicate Rows</div>
              <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                {snapshot.duplicateRows.toLocaleString('en-US')}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Cleaning Operations</div>
              <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                {dataset.cleaningLog.length}
              </div>
            </div>
          </div>
        </div>

        {/* Compact Statistical Summary */}
        {numericalStats.length > 0 && (
          <div className="pt-4 border-t border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              Key Numerical Metrics &amp; Outliers
            </h3>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-2 px-3 text-left">Column</th>
                    <th className="py-2 px-3 text-right">Mean</th>
                    <th className="py-2 px-3 text-right">Median</th>
                    <th className="py-2 px-3 text-right">Std Dev</th>
                    <th className="py-2 px-3 text-right">IQR</th>
                    <th className="py-2 px-3 text-right">Outliers</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                  {numericalStats.map((s) => {
                    const out = outliers.find((o) => o.column === s.column);
                    return (
                      <tr key={s.column}>
                        <td className="py-2 px-3 font-sans font-medium text-slate-900">
                          {s.column}
                        </td>
                        <td className="py-2 px-3 text-right text-slate-700">{formatNum(s.mean)}</td>
                        <td className="py-2 px-3 text-right text-slate-700">{formatNum(s.median)}</td>
                        <td className="py-2 px-3 text-right text-slate-700">{formatNum(s.stdDev)}</td>
                        <td className="py-2 px-3 text-right text-slate-700">{formatNum(s.iqr)}</td>
                        <td className="py-2 px-3 text-right text-slate-700">
                          {out ? `${out.outlierCount} (${formatPct(out.outlierPct, 1)})` : '0'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Top Correlations */}
        {correlation.strongestPairs.length > 0 && (
          <div className="pt-4 border-t border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900 mb-2">
              Strongest Variable Correlations
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {correlation.strongestPairs.slice(0, 6).map((p) => (
                <div
                  key={`${p.colA}-${p.colB}`}
                  className="flex items-center justify-between py-2 px-3 bg-slate-50 border border-slate-200 rounded-lg"
                >
                  <span className="font-medium text-slate-800 truncate mr-2">
                    {p.colA} ↔ {p.colB}
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900 shrink-0">
                    r = {p.r.toFixed(3)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <span>Includes embedded SVG charts and full frequency tables in the HTML export.</span>
          <button
            type="button"
            onClick={handleDownloadHtml}
            className="inline-flex items-center gap-1.5 font-medium text-blue-600 hover:text-blue-700 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download Full HTML Report
          </button>
        </div>
      </div>
    </div>
  );
};
