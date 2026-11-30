import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { CorrelationHeatmap } from '../components/CorrelationHeatmap';
import { EmptyDatasetState } from '../components/EmptyDatasetState';
import type { DatasetAnalysis, DatasetState } from '../types/eda';
import { buildScatterData, formatNum } from '../utils/edaEngine';

interface CorrelationPageProps {
  dataset: DatasetState | null;
  analysis: DatasetAnalysis | null;
  onTriggerUpload: () => void;
  onLoadSample: () => void;
}

export const CorrelationPage: React.FC<CorrelationPageProps> = ({
  dataset,
  analysis,
  onTriggerUpload,
  onLoadSample,
}) => {
  const [selectedPairIdx, setSelectedPairIdx] = useState(0);

  const correlation = analysis?.correlation ?? null;
  const activePair =
    correlation && correlation.strongestPairs.length > 0
      ? correlation.strongestPairs[Math.min(selectedPairIdx, correlation.strongestPairs.length - 1)]
      : null;

  const pairScatter = useMemo(() => {
    if (!dataset || !activePair) return null;
    return buildScatterData(dataset.rows, activePair.colA, activePair.colB, 600);
  }, [dataset, activePair]);

  if (!dataset || !analysis) {
    return (
      <EmptyDatasetState
        title="No Dataset for Correlation Analysis"
        description="Upload a CSV file or load a sample dataset to calculate pairwise Pearson correlation coefficients and visualize relationships."
        onTriggerUpload={onTriggerUpload}
        onLoadSample={onLoadSample}
      />
    );
  }

  if (analysis.numericalColumns.length < 2) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Correlation Analysis
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Pairwise Pearson correlation matrix and heatmap for numerical attributes.
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-2xl mx-auto">
          <h2 className="text-base font-semibold text-slate-900 mb-1">
            Insufficient Numerical Columns
          </h2>
          <p className="text-sm text-slate-600">
            Pearson correlation requires at least 2 numerical columns. This dataset currently has{' '}
            {analysis.numericalColumns.length} numerical column
            {analysis.numericalColumns.length === 1 ? '' : 's'}.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Correlation Analysis</h1>
        <p className="text-sm text-slate-600 mt-1">
          Pearson correlation coefficients (r) computed across pairwise complete observations for{' '}
          {analysis.numericalColumns.length} numerical columns.
        </p>
      </div>

      {/* Correlation Heatmap Matrix */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-base font-semibold text-slate-900 mb-4">
          Pearson Correlation Matrix &amp; Heatmap
        </h2>
        <CorrelationHeatmap correlation={analysis.correlation} />
      </div>

      {/* Strongest Pairs + Interactive Scatter */}
      {analysis.correlation.strongestPairs.length > 0 && activePair && pairScatter && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">
                Ranked Variable Pairs
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Click any pair to inspect its scatter distribution
              </p>
            </div>
            <div className="overflow-x-auto max-h-96 overflow-y-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                    <th className="py-2.5 px-4 text-left">Variable A</th>
                    <th className="py-2.5 px-4 text-left">Variable B</th>
                    <th className="py-2.5 px-3 text-right">Pearson r</th>
                    <th className="py-2.5 px-3 text-left">Strength</th>
                    <th className="py-2.5 px-4 text-right">Paired n</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {analysis.correlation.strongestPairs.map((pair, idx) => {
                    const isSelected = idx === selectedPairIdx;
                    const strength =
                      pair.absR >= 0.7
                        ? 'Strong'
                        : pair.absR >= 0.4
                        ? 'Moderate'
                        : pair.absR >= 0.2
                        ? 'Weak'
                        : 'Negligible';
                    return (
                      <tr
                        key={`${pair.colA}-${pair.colB}`}
                        onClick={() => setSelectedPairIdx(idx)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50/70'
                        }`}
                      >
                        <td className="py-2.5 px-4 font-medium text-slate-900">{pair.colA}</td>
                        <td className="py-2.5 px-4 font-medium text-slate-900">{pair.colB}</td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono tabular-nums font-semibold ${
                            pair.r >= 0 ? 'text-blue-700' : 'text-red-600'
                          }`}
                        >
                          {pair.r.toFixed(3)}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">
                          {strength} ({pair.r >= 0 ? '+' : '−'})
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600">
                          {pair.sampleSize}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5">
            <div className="mb-3">
              <h2 className="text-base font-semibold text-slate-900">
                Pair Scatter: {activePair.colA} vs. {activePair.colB}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                r = {activePair.r.toFixed(4)} · n = {activePair.sampleSize}
              </p>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 10, right: 16, left: 0, bottom: 12 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    type="number"
                    dataKey="x"
                    name={activePair.colA}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                  />
                  <YAxis
                    type="number"
                    dataKey="y"
                    name={activePair.colB}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                  />
                  <ZAxis range={[36, 36]} />
                  <Tooltip
                    formatter={(value: unknown, name: unknown) => [
                      formatNum(Number(value)),
                      String(name),
                    ]}
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#e2e8f0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Scatter
                    data={pairScatter.points}
                    fill={activePair.r >= 0 ? '#2563eb' : '#dc2626'}
                    fillOpacity={0.7}
                  />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
