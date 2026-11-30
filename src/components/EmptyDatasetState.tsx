import React from 'react';
import { Database, Upload } from 'lucide-react';

interface EmptyDatasetStateProps {
  title: string;
  description: string;
  onTriggerUpload: () => void;
  onLoadSample: () => void;
}

export const EmptyDatasetState: React.FC<EmptyDatasetStateProps> = ({
  title,
  description,
  onTriggerUpload,
  onLoadSample,
}) => {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-2xl mx-auto my-8">
      <div className="w-12 h-12 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center mx-auto mb-4">
        <Database className="w-6 h-6" />
      </div>
      <h2 className="text-xl font-semibold text-slate-900 mb-2">{title}</h2>
      <p className="text-sm text-slate-600 max-w-md mx-auto mb-6 leading-relaxed">
        {description}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onTriggerUpload}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Upload className="w-4 h-4" />
          Upload CSV File
        </button>
        <button
          type="button"
          onClick={onLoadSample}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Load Sample Dataset
        </button>
      </div>
    </div>
  );
};
