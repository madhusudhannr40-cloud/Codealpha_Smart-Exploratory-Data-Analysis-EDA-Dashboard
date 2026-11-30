import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  CopyCheck,
  FileText,
  Hash,
  Layers,
  Rows3,
  Columns3,
  Type,
} from 'lucide-react';
import { DatasetUploader } from '../components/DatasetUploader';
import type { DatasetAnalysis, DatasetState, NavPage } from '../types/eda';
import type { SampleDatasetDescriptor } from '../utils/sampleDatasets';

interface DashboardPageProps {
  dataset: DatasetState | null;
  analysis: DatasetAnalysis | null;
  isLoading: boolean;
  error: string | null;
  warnings: string[];
  onFileSelected: (file: File) => void;
  onLoadSample: (sample: SampleDatasetDescriptor) => void;
  onNavigate: (page: NavPage) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  dataset,
  analysis,
  isLoading,
  error,
  warnings,
  onFileSelected,
  onLoadSample,
  onNavigate,
}) => {
  if (!dataset || !analysis) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Exploratory Data Analysis Workspace
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Upload a CSV dataset or load a sample file to profile distributions, clean anomalies, detect outliers, and generate reports.
          </p>
        </div>

        <DatasetUploader
          onFileSelected={onFileSelected}
          onLoadSample={onLoadSample}
          isLoading={isLoading}
          error={error}
          warnings={warnings}
        />
      </div>
    );
  }

  const { snapshot, columns, findings } = analysis;

  const missingChartData = columns
    .filter((c) => c.missingCount > 0)
    .sort((a, b) => b.missingCount - a.missingCount)
    .slice(0, 8)
    .map((c) => ({
      name: c.name.length > 16 ? `${c.name.slice(0, 15)}…` : c.name,
      fullName: c.name,
      missing: c.missingCount,
      pct: Number(c.missingPct.toFixed(1)),
    }));

  const kpiCards = [
    {
      label: 'Total Rows',
      value: snapshot.totalRows.toLocaleString('en-US'),
      sub: 'Records loaded',
      icon: Rows3,
      tone: 'text-slate-700',
    },
    {
      label: 'Total Columns',
      value: String(snapshot.totalColumns),
      sub: `${snapshot.totalCells.toLocaleString('en-US')} total cells`,
      icon: Columns3,
      tone: 'text-slate-700',
    },
    {
      label: 'Missing Values',
      value: snapshot.missingValues.toLocaleString('en-US'),
      sub: `${snapshot.missingPct.toFixed(2)}% of cells`,
      icon: AlertTriangle,
      tone: snapshot.missingValues > 0 ? 'text-amber-600' : 'text-emerald-600',
    },
    {
      label: 'Duplicate Records',
      value: snapshot.duplicateRows.toLocaleString('en-US'),
      sub: snapshot.duplicateRows > 0 ? 'Exact row matches' : 'No duplicates',
      icon: CopyCheck,
      tone: snapshot.duplicateRows > 0 ? 'text-amber-600' : 'text-emerald-600',
    },
    {
      label: 'Numerical Columns',
      value: String(snapshot.numericalCount),
      sub: 'Continuous / discrete',
      icon: Hash,
      tone: 'text-blue-600',
    },
    {
      label: 'Categorical Columns',
      value: String(snapshot.categoricalCount),
      sub: 'Text / nominal fields',
      icon: Type,
      tone: 'text-slate-700',
    },
  ];

  const totalOutliers = analysis.outliers.reduce((sum, o) => sum + o.outlierCount, 0);

  return (
    <div className="space-y-6">
      <DatasetUploader
        compact
        onFileSelected={onFileSelected}
        onLoadSample={onLoadSample}
        isLoading={isLoading}
        error={error}
        warnings={warnings}
        activeDatasetName={dataset.name}
        activeFileSizeBytes={dataset.fileSizeBytes}
      />

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
                <span className="truncate">{card.label}</span>
                <Icon className={`w-4 h-4 shrink-0 ${card.tone}`} />
              </div>
              <div className="mt-3">
                <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                  {card.value}
                </div>
                <div className="text-xs text-slate-500 mt-1 tabular-nums">{card.sub}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Middle Section: Findings & Missingness */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Missing Values by Column
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Columns with null, blank, or NA entries
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('cleaning')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Data Cleaning
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {missingChartData.length === 0 ? (
            <div className="h-60 flex flex-col items-center justify-center text-center border-t border-slate-100">
              <p className="text-sm font-medium text-emerald-700">
                100% Complete Dataset
              </p>
              <p className="text-xs text-slate-500 mt-1">
                No missing values were found in any of the {snapshot.totalColumns} columns.
              </p>
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={missingChartData}
                  layout="vertical"
                  margin={{ top: 4, right: 24, left: 8, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={120}
                    tick={{ fontSize: 11, fill: '#334155' }}
                  />
                  <Tooltip
                    formatter={(value: unknown, _name: unknown, item: { payload?: { pct?: number; fullName?: string } }) => [
                      `${value} missing (${item?.payload?.pct ?? 0}%)`,
                      item?.payload?.fullName ?? 'Column',
                    ]}
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#e2e8f0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="missing" fill="#d97706" radius={[0, 4, 4, 0]} barSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 mb-1">
              Automated Profile Summary
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Computed directly from the active dataset
            </p>
            <ul className="space-y-3 text-sm text-slate-700">
              {findings.map((finding, idx) => (
                <li
                  key={idx}
                  className="pb-3 border-b border-slate-100 last:border-b-0 last:pb-0 leading-relaxed"
                >
                  {finding}
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-4 mt-4 border-t border-slate-100 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              Export EDA Report
            </button>
            <button
              type="button"
              onClick={() => onNavigate('visualizations')}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              Explore Charts
            </button>
          </div>
        </div>
      </div>

      {/* Workflow Quick Links */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('overview')}
          className="text-left bg-white border border-slate-200 hover:border-blue-300 rounded-xl p-4 transition-colors cursor-pointer"
        >
          <div className="text-sm font-semibold text-slate-900">Dataset Overview</div>
          <div className="text-xs text-slate-600 mt-1">
            Inspect schema, search rows, sort columns, and paginate all {snapshot.totalRows.toLocaleString('en-US')} records.
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('statistics')}
          className="text-left bg-white border border-slate-200 hover:border-blue-300 rounded-xl p-4 transition-colors cursor-pointer"
        >
          <div className="text-sm font-semibold text-slate-900">Statistical Analysis</div>
          <div className="text-xs text-slate-600 mt-1">
            Mean, median, mode, std dev, variance, quartiles, and category frequency distributions.
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('outliers')}
          className="text-left bg-white border border-slate-200 hover:border-blue-300 rounded-xl p-4 transition-colors cursor-pointer"
        >
          <div className="text-sm font-semibold text-slate-900">Outlier Detection</div>
          <div className="text-xs text-slate-600 mt-1 tabular-nums">
            {totalOutliers.toLocaleString('en-US')} IQR outliers identified across {snapshot.numericalCount} numerical columns.
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('correlation')}
          className="text-left bg-white border border-slate-200 hover:border-blue-300 rounded-xl p-4 transition-colors cursor-pointer"
        >
          <div className="text-sm font-semibold text-slate-900">Correlation Analysis</div>
          <div className="text-xs text-slate-600 mt-1">
            Pearson correlation matrix, interactive heatmap, and ranked variable pairs.
          </div>
        </button>
      </div>
    </div>
  );
};
