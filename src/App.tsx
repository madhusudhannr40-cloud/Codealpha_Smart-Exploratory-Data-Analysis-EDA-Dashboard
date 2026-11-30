import React, { useMemo, useRef, useState } from 'react';
import {
  AlertOctagon,
  BarChart3,
  FileText,
  Grid3X3,
  LayoutDashboard,
  LineChart as LineChartIcon,
  Menu,
  SlidersHorizontal,
  Table2,
  Upload,
  X,
} from 'lucide-react';
import { CleaningPage } from './pages/CleaningPage';
import { CorrelationPage } from './pages/CorrelationPage';
import { DashboardPage } from './pages/DashboardPage';
import { OutliersPage } from './pages/OutliersPage';
import { OverviewPage } from './pages/OverviewPage';
import { ReportsPage } from './pages/ReportsPage';
import { StatisticsPage } from './pages/StatisticsPage';
import { VisualizationsPage } from './pages/VisualizationsPage';
import type {
  CleaningLogEntry,
  DataRow,
  DatasetState,
  NavPage,
} from './types/eda';
import { parseCsvFile, parseCsvString, rowsToCsvString } from './utils/csvParser';
import {
  analyzeDataset,
  computeCategoricalStats,
  computeNumericalStats,
  findDuplicateRowIndices,
} from './utils/edaEngine';
import { triggerFileDownload } from './utils/reportGenerator';
import { SAMPLE_DATASETS, type SampleDatasetDescriptor } from './utils/sampleDatasets';

const NAV_ITEMS: { id: NavPage; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'overview', label: 'Dataset Overview', icon: Table2 },
  { id: 'cleaning', label: 'Data Cleaning', icon: SlidersHorizontal },
  { id: 'statistics', label: 'Statistical Analysis', icon: BarChart3 },
  { id: 'visualizations', label: 'Visualizations', icon: LineChartIcon },
  { id: 'outliers', label: 'Outliers', icon: AlertOctagon },
  { id: 'correlation', label: 'Correlation', icon: Grid3X3 },
  { id: 'reports', label: 'Reports', icon: FileText },
];

export default function App() {
  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dataset, setDataset] = useState<DatasetState | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadWarnings, setUploadWarnings] = useState<string[]>([]);

  const globalFileInputRef = useRef<HTMLInputElement | null>(null);

  const analysis = useMemo(() => {
    if (!dataset) return null;
    return analyzeDataset(dataset.headers, dataset.rows);
  }, [dataset]);

  const initializeDataset = (
    name: string,
    fileSizeBytes: number | null,
    headers: string[],
    rows: DataRow[],
    warnings: string[]
  ) => {
    const initialAnalysis = analyzeDataset(headers, rows);
    setDataset({
      name,
      fileSizeBytes,
      loadedAt: new Date().toISOString(),
      headers,
      rows,
      originalHeaders: headers,
      originalRows: rows.map((r) => ({ ...r })),
      beforeCleaningSnapshot: initialAnalysis.snapshot,
      cleaningLog: [],
    });
    setUploadError(null);
    setUploadWarnings(warnings);
  };

  const handleFileSelected = async (file: File) => {
    setIsLoading(true);
    setUploadError(null);
    setUploadWarnings([]);
    try {
      const parsed = await parseCsvFile(file);
      initializeDataset(file.name, file.size, parsed.headers, parsed.rows, parsed.warnings);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Unable to parse the selected CSV file.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoadSample = (sample: SampleDatasetDescriptor = SAMPLE_DATASETS[0]) => {
    setIsLoading(true);
    setUploadError(null);
    setUploadWarnings([]);
    try {
      const parsed = parseCsvString(sample.csvContent);
      initializeDataset(
        sample.fileName,
        new Blob([sample.csvContent]).size,
        parsed.headers,
        parsed.rows,
        parsed.warnings
      );
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Unable to load the sample dataset.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const triggerGlobalUpload = () => {
    globalFileInputRef.current?.click();
  };

  const appendLog = (
    prev: DatasetState,
    action: string,
    details: string,
    nextHeaders: string[],
    nextRows: DataRow[]
  ): DatasetState => {
    const entry: CleaningLogEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toLocaleTimeString(),
      action,
      details,
      rowsBefore: prev.rows.length,
      rowsAfter: nextRows.length,
      colsBefore: prev.headers.length,
      colsAfter: nextHeaders.length,
    };
    return {
      ...prev,
      headers: nextHeaders,
      rows: nextRows,
      cleaningLog: [...prev.cleaningLog, entry],
    };
  };

  const handleRemoveDuplicates = () => {
    setDataset((prev) => {
      if (!prev) return prev;
      const dupIndices = new Set(findDuplicateRowIndices(prev.headers, prev.rows));
      if (dupIndices.size === 0) return prev;
      const nextRows = prev.rows.filter((_, idx) => !dupIndices.has(idx));
      return appendLog(
        prev,
        'Remove Duplicates',
        `Removed ${dupIndices.size} exact duplicate row(s)`,
        prev.headers,
        nextRows
      );
    });
  };

  const handleRemoveMissingRows = (columnScope: string) => {
    setDataset((prev) => {
      if (!prev) return prev;
      const targetCols = columnScope === '__all__' ? prev.headers : [columnScope];
      const nextRows = prev.rows.filter((row) =>
        targetCols.every((col) => {
          const v = row[col];
          return v !== null && v !== undefined && v !== '';
        })
      );
      const removed = prev.rows.length - nextRows.length;
      if (removed === 0) return prev;
      return appendLog(
        prev,
        'Drop Missing Rows',
        columnScope === '__all__'
          ? `Removed ${removed} row(s) with missing values`
          : `Removed ${removed} row(s) missing "${columnScope}"`,
        prev.headers,
        nextRows
      );
    });
  };

  const handleImputeNumerical = (columnScope: string, strategy: 'mean' | 'median') => {
    setDataset((prev) => {
      if (!prev) return prev;
      const currentAnalysis = analyzeDataset(prev.headers, prev.rows);
      const targetCols =
        columnScope === '__all__'
          ? currentAnalysis.numericalColumns
          : [columnScope].filter((c) => currentAnalysis.numericalColumns.includes(c));

      const fillValues = new Map<string, number>();
      for (const col of targetCols) {
        const stats = computeNumericalStats(prev.rows, col);
        if (stats.missingCount > 0) {
          const fillVal = strategy === 'mean' ? stats.mean : stats.median;
          if (fillVal !== null && Number.isFinite(fillVal)) {
            fillValues.set(col, Number(fillVal.toFixed(4)));
          }
        }
      }

      if (fillValues.size === 0) return prev;

      let cellsFilled = 0;
      const nextRows = prev.rows.map((row) => {
        const copy = { ...row };
        for (const [col, fillVal] of fillValues.entries()) {
          if (copy[col] === null || copy[col] === undefined || copy[col] === '') {
            copy[col] = fillVal;
            cellsFilled++;
          }
        }
        return copy;
      });

      return appendLog(
        prev,
        `Impute Numerical (${strategy === 'mean' ? 'Mean' : 'Median'})`,
        `Filled ${cellsFilled} missing cell(s) across ${fillValues.size} column(s)`,
        prev.headers,
        nextRows
      );
    });
  };

  const handleImputeCategorical = (columnScope: string) => {
    setDataset((prev) => {
      if (!prev) return prev;
      const currentAnalysis = analyzeDataset(prev.headers, prev.rows);
      const targetCols =
        columnScope === '__all__'
          ? currentAnalysis.categoricalColumns
          : [columnScope].filter((c) => currentAnalysis.categoricalColumns.includes(c));

      const fillValues = new Map<string, string>();
      for (const col of targetCols) {
        const stats = computeCategoricalStats(prev.rows, col);
        if (stats.missingCount > 0 && stats.mode !== null) {
          fillValues.set(col, stats.mode);
        }
      }

      if (fillValues.size === 0) return prev;

      let cellsFilled = 0;
      const nextRows = prev.rows.map((row) => {
        const copy = { ...row };
        for (const [col, modeVal] of fillValues.entries()) {
          if (copy[col] === null || copy[col] === undefined || copy[col] === '') {
            copy[col] = modeVal;
            cellsFilled++;
          }
        }
        return copy;
      });

      return appendLog(
        prev,
        'Impute Categorical (Mode)',
        `Filled ${cellsFilled} missing cell(s) across ${fillValues.size} column(s)`,
        prev.headers,
        nextRows
      );
    });
  };

  const handleRemoveColumn = (columnName: string) => {
    setDataset((prev) => {
      if (!prev || prev.headers.length <= 1 || !prev.headers.includes(columnName)) {
        return prev;
      }
      const nextHeaders = prev.headers.filter((h) => h !== columnName);
      const nextRows = prev.rows.map((row) => {
        const copy: DataRow = {};
        for (const h of nextHeaders) {
          copy[h] = row[h];
        }
        return copy;
      });
      return appendLog(
        prev,
        'Remove Column',
        `Dropped column "${columnName}"`,
        nextHeaders,
        nextRows
      );
    });
  };

  const handleResetOriginal = () => {
    setDataset((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        headers: [...prev.originalHeaders],
        rows: prev.originalRows.map((r) => ({ ...r })),
        cleaningLog: [],
      };
    });
  };

  const handleDownloadCleanedCsv = () => {
    if (!dataset) return;
    try {
      const csv = rowsToCsvString(dataset.headers, dataset.rows);
      const baseName = dataset.name.replace(/\.csv$/i, '').replace(/[^a-z0-9_-]+/gi, '_');
      triggerFileDownload(csv, `${baseName}_cleaned.csv`, 'text/csv;charset=utf-8');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to export cleaned CSV.');
    }
  };

  const activeNavMeta = NAV_ITEMS.find((n) => n.id === activePage) ?? NAV_ITEMS[0];

  const handleNavClick = (id: NavPage) => {
    setActivePage(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      <input
        ref={globalFileInputRef}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        aria-label="Upload CSV dataset"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFileSelected(file);
          e.target.value = '';
        }}
      />

      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-30 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={() => handleNavClick('dashboard')}
            className="text-left font-display font-bold text-base tracking-tight text-slate-900 whitespace-nowrap cursor-pointer"
          >
            Smart EDA Dashboard
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-md cursor-pointer"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-600' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 text-xs text-slate-500 space-y-1">
          {dataset && analysis ? (
            <>
              <div className="font-medium text-slate-800 truncate" title={dataset.name}>
                {dataset.name}
              </div>
              <div className="font-mono tabular-nums">
                {analysis.snapshot.totalRows.toLocaleString('en-US')} rows · {analysis.snapshot.totalColumns} cols
              </div>
            </>
          ) : (
            <div>No dataset loaded</div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">
                Workspace
              </span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 truncate">
                {activeNavMeta.label}
              </span>
              {dataset && (
                <>
                  <span className="text-slate-300 hidden md:inline">·</span>
                  <span className="text-xs text-slate-500 truncate hidden md:inline max-w-[240px]">
                    {dataset.name}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleLoadSample(SAMPLE_DATASETS[0])}
              disabled={isLoading}
              className="hidden sm:inline-flex items-center px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Load Sample
            </button>
            <button
              type="button"
              onClick={triggerGlobalUpload}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload CSV
            </button>
          </div>
        </header>

        {/* Page Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          {activePage === 'dashboard' && (
            <DashboardPage
              dataset={dataset}
              analysis={analysis}
              isLoading={isLoading}
              error={uploadError}
              warnings={uploadWarnings}
              onFileSelected={handleFileSelected}
              onLoadSample={handleLoadSample}
              onNavigate={setActivePage}
            />
          )}

          {activePage === 'overview' && (
            <OverviewPage
              dataset={dataset}
              analysis={analysis}
              onTriggerUpload={triggerGlobalUpload}
              onLoadSample={() => handleLoadSample(SAMPLE_DATASETS[0])}
            />
          )}

          {activePage === 'cleaning' && (
            <CleaningPage
              dataset={dataset}
              analysis={analysis}
              onTriggerUpload={triggerGlobalUpload}
              onLoadSample={() => handleLoadSample(SAMPLE_DATASETS[0])}
              onRemoveDuplicates={handleRemoveDuplicates}
              onRemoveMissingRows={handleRemoveMissingRows}
              onImputeNumerical={handleImputeNumerical}
              onImputeCategorical={handleImputeCategorical}
              onRemoveColumn={handleRemoveColumn}
              onResetOriginal={handleResetOriginal}
              onDownloadCleanedCsv={handleDownloadCleanedCsv}
            />
          )}

          {activePage === 'statistics' && (
            <StatisticsPage
              dataset={dataset}
              analysis={analysis}
              onTriggerUpload={triggerGlobalUpload}
              onLoadSample={() => handleLoadSample(SAMPLE_DATASETS[0])}
            />
          )}

          {activePage === 'visualizations' && (
            <VisualizationsPage
              dataset={dataset}
              analysis={analysis}
              onTriggerUpload={triggerGlobalUpload}
              onLoadSample={() => handleLoadSample(SAMPLE_DATASETS[0])}
            />
          )}

          {activePage === 'outliers' && (
            <OutliersPage
              dataset={dataset}
              analysis={analysis}
              onTriggerUpload={triggerGlobalUpload}
              onLoadSample={() => handleLoadSample(SAMPLE_DATASETS[0])}
            />
          )}

          {activePage === 'correlation' && (
            <CorrelationPage
              dataset={dataset}
              analysis={analysis}
              onTriggerUpload={triggerGlobalUpload}
              onLoadSample={() => handleLoadSample(SAMPLE_DATASETS[0])}
            />
          )}

          {activePage === 'reports' && (
            <ReportsPage
              dataset={dataset}
              analysis={analysis}
              onTriggerUpload={triggerGlobalUpload}
              onLoadSample={() => handleLoadSample(SAMPLE_DATASETS[0])}
            />
          )}
        </main>
      </div>
    </div>
  );
}
