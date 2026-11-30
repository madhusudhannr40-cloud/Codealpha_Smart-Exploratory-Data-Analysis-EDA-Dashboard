import React, { useRef, useState } from 'react';
import { AlertCircle, FileSpreadsheet, Loader2, Upload } from 'lucide-react';
import { SAMPLE_DATASETS, type SampleDatasetDescriptor } from '../utils/sampleDatasets';

interface DatasetUploaderProps {
  onFileSelected: (file: File) => void;
  onLoadSample: (sample: SampleDatasetDescriptor) => void;
  isLoading: boolean;
  error: string | null;
  warnings: string[];
  compact?: boolean;
  activeDatasetName?: string | null;
  activeFileSizeBytes?: number | null;
}

function formatBytes(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return 'In-memory CSV';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const DatasetUploader: React.FC<DatasetUploaderProps> = ({
  onFileSelected,
  onLoadSample,
  isLoading,
  error,
  warnings,
  compact = false,
  activeDatasetName,
  activeFileSizeBytes,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelected(file);
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        onChange={handleInputChange}
        className="hidden"
        aria-label="Upload CSV file"
      />

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`bg-white border rounded-xl transition-colors ${
          isDragging
            ? 'border-blue-500 bg-blue-50/40'
            : 'border-slate-200'
        } ${compact ? 'p-5' : 'p-8'}`}
      >
        <div
          className={`flex ${
            compact
              ? 'flex-col lg:flex-row lg:items-center lg:justify-between gap-5'
              : 'flex-col items-center text-center'
          }`}
        >
          <div className={`flex items-center gap-4 ${compact ? '' : 'flex-col'}`}>
            <div className="w-11 h-11 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : compact && activeDatasetName ? (
                <FileSpreadsheet className="w-5 h-5" />
              ) : (
                <Upload className="w-5 h-5" />
              )}
            </div>
            <div>
              {compact && activeDatasetName ? (
                <>
                  <div className="text-xs font-medium text-slate-500 mb-0.5">
                    Active Dataset
                  </div>
                  <h2 className="text-base font-semibold text-slate-900">
                    {activeDatasetName}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    {formatBytes(activeFileSizeBytes)} · Drag and drop a new CSV here to replace
                  </p>
                </>
              ) : (
                <>
                  <h2 className="text-lg font-semibold text-slate-900">
                    Upload a CSV Dataset to Begin Analysis
                  </h2>
                  <p className="text-sm text-slate-600 mt-1 max-w-lg">
                    Drag and drop any CSV file (up to 50 MB) or load a built-in sample dataset with missing values, duplicates, and outliers.
                  </p>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={isLoading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              {compact ? 'Upload New CSV' : 'Browse CSV File'}
            </button>

            <button
              type="button"
              disabled={isLoading}
              onClick={() => onLoadSample(SAMPLE_DATASETS[0])}
              className="inline-flex items-center gap-2 px-4 py-2 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-800 border border-slate-300 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Load Sample Dataset
            </button>

            {!compact && (
              <button
                type="button"
                disabled={isLoading}
                onClick={() => onLoadSample(SAMPLE_DATASETS[1])}
                className="inline-flex items-center gap-2 px-4 py-2 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-700 border border-slate-200 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Load Retail Sample
              </button>
            )}
          </div>
        </div>

        {!compact && (
          <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
            {SAMPLE_DATASETS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                disabled={isLoading}
                onClick={() => onLoadSample(sample)}
                className="text-left p-4 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-slate-50/70 transition-colors cursor-pointer"
              >
                <div className="text-sm font-semibold text-slate-900">{sample.name}</div>
                <div className="text-xs text-slate-600 mt-1">{sample.description}</div>
                <div className="text-xs text-blue-600 font-medium mt-2">
                  Click to load {sample.fileName}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800"
        >
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold">CSV Upload Error</div>
            <div className="mt-0.5 text-red-700">{error}</div>
          </div>
        </div>
      )}

      {warnings.length > 0 && !error && (
        <div className="flex items-start gap-3 p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            {warnings.map((w, idx) => (
              <div key={idx}>{w}</div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
