import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { BoxPlotChart } from '../components/BoxPlotChart';
import { CorrelationHeatmap } from '../components/CorrelationHeatmap';
import { EmptyDatasetState } from '../components/EmptyDatasetState';
import type { ChartKind, DatasetAnalysis, DatasetState } from '../types/eda';
import {
  buildCategoricalChartData,
  buildHistogramData,
  buildLineChartData,
  buildScatterData,
  formatNum,
} from '../utils/edaEngine';

interface VisualizationsPageProps {
  dataset: DatasetState | null;
  analysis: DatasetAnalysis | null;
  onTriggerUpload: () => void;
  onLoadSample: () => void;
}

const CHART_TABS: { id: ChartKind; label: string }[] = [
  { id: 'histogram', label: 'Histogram' },
  { id: 'bar', label: 'Bar Chart' },
  { id: 'line', label: 'Line Chart' },
  { id: 'scatter', label: 'Scatter Plot' },
  { id: 'pie', label: 'Pie Chart' },
  { id: 'boxplot', label: 'Box Plot' },
  { id: 'heatmap', label: 'Correlation Heatmap' },
];

const CHART_COLORS = [
  '#2563eb',
  '#0d9488',
  '#d97706',
  '#4f46e5',
  '#dc2626',
  '#0891b2',
  '#65a30d',
  '#9333ea',
];

export const VisualizationsPage: React.FC<VisualizationsPageProps> = ({
  dataset,
  analysis,
  onTriggerUpload,
  onLoadSample,
}) => {
  const [chartType, setChartType] = useState<ChartKind>('histogram');
  const [numColA, setNumColA] = useState('');
  const [numColB, setNumColB] = useState('');
  const [catCol, setCatCol] = useState('');
  const [barMetricCol, setBarMetricCol] = useState('__count__');
  const [barAgg, setBarAgg] = useState<'count' | 'mean' | 'sum'>('count');
  const [lineXCol, setLineXCol] = useState('__index__');
  const [histBins, setHistBins] = useState(12);

  useEffect(() => {
    if (!analysis) return;
    const nums = analysis.numericalColumns;
    const cats = analysis.categoricalColumns;

    if (nums.length > 0 && !nums.includes(numColA)) {
      setNumColA(nums[0]);
    }
    if (nums.length > 1 && !nums.includes(numColB)) {
      setNumColB(nums[1]);
    } else if (nums.length === 1 && !nums.includes(numColB)) {
      setNumColB(nums[0]);
    }
    if (cats.length > 0 && !cats.includes(catCol)) {
      setCatCol(cats[0]);
    }
  }, [analysis, numColA, numColB, catCol]);

  const histogramData = useMemo(() => {
    if (!dataset || !numColA) return [];
    return buildHistogramData(dataset.rows, numColA, histBins);
  }, [dataset, numColA, histBins]);

  const barData = useMemo(() => {
    if (!dataset || !catCol) return [];
    const metric = barMetricCol === '__count__' ? undefined : barMetricCol;
    const effectiveAgg = metric ? barAgg : 'count';
    return buildCategoricalChartData(dataset.rows, catCol, metric, effectiveAgg, 14);
  }, [dataset, catCol, barMetricCol, barAgg]);

  const pieData = useMemo(() => {
    if (!dataset || !catCol) return [];
    return buildCategoricalChartData(dataset.rows, catCol, undefined, 'count', 8);
  }, [dataset, catCol]);

  const lineResult = useMemo(() => {
    if (!dataset || !numColA) return { points: [], downsampled: false };
    return buildLineChartData(
      dataset.rows,
      numColA,
      lineXCol === '__index__' ? undefined : lineXCol
    );
  }, [dataset, numColA, lineXCol]);

  const scatterResult = useMemo(() => {
    if (!dataset || !numColA || !numColB) {
      return { points: [], totalPairs: 0, downsampled: false };
    }
    return buildScatterData(dataset.rows, numColA, numColB);
  }, [dataset, numColA, numColB]);

  if (!dataset || !analysis) {
    return (
      <EmptyDatasetState
        title="No Dataset for Visualizations"
        description="Upload a CSV file or load a sample dataset to build interactive histograms, bar charts, line charts, scatter plots, pie charts, box plots, and heatmaps."
        onTriggerUpload={onTriggerUpload}
        onLoadSample={onLoadSample}
      />
    );
  }

  const { numericalColumns, categoricalColumns, numericalStats, outliers, correlation } = analysis;
  const activeBoxStats = numericalStats.find((s) => s.column === numColA) ?? null;
  const activeBoxOutliers = outliers.find((o) => o.column === numColA) ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Visualizations</h1>
        <p className="text-sm text-slate-600 mt-1">
          Select a chart type and configure columns to explore distributions, trends, and relationships.
        </p>
      </div>

      {/* Chart Type Selector */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-100 border border-slate-200 rounded-xl w-fit max-w-full overflow-x-auto">
        {CHART_TABS.map((tab) => {
          const active = chartType === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setChartType(tab.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Controls Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4">
        {(chartType === 'histogram' || chartType === 'boxplot') && (
          <div className="flex flex-wrap items-end gap-4">
            <div className="min-w-[220px]">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Numerical Column
              </label>
              <select
                value={numColA}
                onChange={(e) => setNumColA(e.target.value)}
                disabled={numericalColumns.length === 0}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-800"
              >
                {numericalColumns.length === 0 ? (
                  <option value="">No numerical columns</option>
                ) : (
                  numericalColumns.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))
                )}
              </select>
            </div>

            {chartType === 'histogram' && (
              <div className="min-w-[160px]">
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Target Bins
                </label>
                <select
                  value={histBins}
                  onChange={(e) => setHistBins(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-800"
                >
                  <option value={8}>8 bins</option>
                  <option value={12}>12 bins</option>
                  <option value={16}>16 bins</option>
                  <option value={20}>20 bins</option>
                </select>
              </div>
            )}
          </div>
        )}

        {(chartType === 'bar' || chartType === 'pie') && (
          <div className="flex flex-wrap items-end gap-4">
            <div className="min-w-[220px]">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Category Column
              </label>
              <select
                value={catCol}
                onChange={(e) => setCatCol(e.target.value)}
                disabled={categoricalColumns.length === 0}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-800"
              >
                {categoricalColumns.length === 0 ? (
                  <option value="">No categorical columns</option>
                ) : (
                  categoricalColumns.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))
                )}
              </select>
            </div>

            {chartType === 'bar' && numericalColumns.length > 0 && (
              <>
                <div className="min-w-[200px]">
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Value Metric
                  </label>
                  <select
                    value={barMetricCol}
                    onChange={(e) => {
                      const val = e.target.value;
                      setBarMetricCol(val);
                      if (val !== '__count__' && barAgg === 'count') {
                        setBarAgg('mean');
                      }
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-800"
                  >
                    <option value="__count__">Record Count</option>
                    {numericalColumns.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                {barMetricCol !== '__count__' && (
                  <div className="min-w-[140px]">
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Aggregation
                    </label>
                    <select
                      value={barAgg}
                      onChange={(e) => setBarAgg(e.target.value as 'mean' | 'sum')}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-800"
                    >
                      <option value="mean">Mean</option>
                      <option value="sum">Sum</option>
                    </select>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {chartType === 'line' && (
          <div className="flex flex-wrap items-end gap-4">
            <div className="min-w-[220px]">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Y-Axis (Numerical)
              </label>
              <select
                value={numColA}
                onChange={(e) => setNumColA(e.target.value)}
                disabled={numericalColumns.length === 0}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-800"
              >
                {numericalColumns.length === 0 ? (
                  <option value="">No numerical columns</option>
                ) : (
                  numericalColumns.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))
                )}
              </select>
            </div>
            <div className="min-w-[220px]">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                X-Axis Order / Label
              </label>
              <select
                value={lineXCol}
                onChange={(e) => setLineXCol(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-800"
              >
                <option value="__index__">Row Sequence (1..N)</option>
                {dataset.headers.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {chartType === 'scatter' && (
          <div className="flex flex-wrap items-end gap-4">
            <div className="min-w-[220px]">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                X-Axis (Numerical)
              </label>
              <select
                value={numColA}
                onChange={(e) => setNumColA(e.target.value)}
                disabled={numericalColumns.length < 2}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-800"
              >
                {numericalColumns.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="min-w-[220px]">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Y-Axis (Numerical)
              </label>
              <select
                value={numColB}
                onChange={(e) => setNumColB(e.target.value)}
                disabled={numericalColumns.length < 2}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-800"
              >
                {numericalColumns.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {chartType === 'heatmap' && (
          <div className="text-xs text-slate-600">
            Displaying pairwise Pearson correlation across all {numericalColumns.length} numerical columns.
          </div>
        )}
      </div>

      {/* Chart Canvas */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        {chartType === 'histogram' && (
          <>
            {numericalColumns.length === 0 || histogramData.length === 0 ? (
              <div className="h-80 flex items-center justify-center text-sm text-slate-500">
                Histogram requires a numerical column with valid non-missing values.
              </div>
            ) : (
              <div>
                <div className="mb-4">
                  <h2 className="text-base font-semibold text-slate-900">
                    Frequency Distribution: {numColA}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Binned value counts across {histogramData.length} intervals
                  </p>
                </div>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={histogramData} margin={{ top: 10, right: 20, left: 0, bottom: 32 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 11, fill: '#475569' }}
                        angle={-25}
                        textAnchor="end"
                        height={60}
                      />
                      <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                      <Tooltip
                        formatter={(value: unknown) => [`${value} records`, 'Count']}
                        contentStyle={{
                          backgroundColor: '#ffffff',
                          borderColor: '#e2e8f0',
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="count" fill="#2563eb" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </>
        )}

        {chartType === 'bar' && (
          <>
            {categoricalColumns.length === 0 || barData.length === 0 ? (
              <div className="h-80 flex items-center justify-center text-sm text-slate-500">
                Bar chart requires a categorical column with non-missing values.
              </div>
            ) : (
              <div>
                <div className="mb-4">
                  <h2 className="text-base font-semibold text-slate-900">
                    {barMetricCol === '__count__'
                      ? `Category Counts: ${catCol}`
                      : `${barAgg === 'mean' ? 'Mean' : 'Total'} ${barMetricCol} by ${catCol}`}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Top {barData.length} categories sorted by value
                  </p>
                </div>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={barData} margin={{ top: 10, right: 20, left: 8, bottom: 28 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 11, fill: '#334155' }}
                        angle={-20}
                        textAnchor="end"
                        height={55}
                      />
                      <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                      <Tooltip
                        formatter={(value: unknown) => [
                          formatNum(Number(value)),
                          barMetricCol === '__count__' ? 'Count' : `${barAgg} (${barMetricCol})`,
                        ]}
                        contentStyle={{
                          backgroundColor: '#ffffff',
                          borderColor: '#e2e8f0',
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="value" fill="#0d9488" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </>
        )}

        {chartType === 'line' && (
          <>
            {numericalColumns.length === 0 || lineResult.points.length === 0 ? (
              <div className="h-80 flex items-center justify-center text-sm text-slate-500">
                Line chart requires a numerical column with valid values.
              </div>
            ) : (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Series Trend: {numColA}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Ordered by {lineXCol === '__index__' ? 'Row Sequence' : lineXCol}
                      {lineResult.downsampled ? ' · Downsampled for responsive rendering' : ''}
                    </p>
                  </div>
                </div>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={lineResult.points} margin={{ top: 10, right: 24, left: 4, bottom: 16 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 11, fill: '#64748b' }}
                        minTickGap={24}
                      />
                      <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                      <Tooltip
                        formatter={(value: unknown) => [formatNum(Number(value)), numColA]}
                        contentStyle={{
                          backgroundColor: '#ffffff',
                          borderColor: '#e2e8f0',
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="value"
                        stroke="#2563eb"
                        strokeWidth={2}
                        dot={lineResult.points.length <= 60 ? { r: 2.5 } : false}
                        activeDot={{ r: 5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </>
        )}

        {chartType === 'scatter' && (
          <>
            {numericalColumns.length < 2 || scatterResult.points.length === 0 ? (
              <div className="h-80 flex items-center justify-center text-sm text-slate-500">
                Scatter plot requires at least two numerical columns with valid paired values.
              </div>
            ) : (
              <div>
                <div className="mb-4">
                  <h2 className="text-base font-semibold text-slate-900">
                    Scatter Plot: {numColA} vs. {numColB}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    {scatterResult.totalPairs.toLocaleString('en-US')} paired observations
                    {scatterResult.downsampled
                      ? ` (showing ${scatterResult.points.length} sampled points)`
                      : ''}
                  </p>
                </div>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 10, right: 24, left: 4, bottom: 16 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis
                        type="number"
                        dataKey="x"
                        name={numColA}
                        tick={{ fontSize: 11, fill: '#64748b' }}
                      />
                      <YAxis
                        type="number"
                        dataKey="y"
                        name={numColB}
                        tick={{ fontSize: 11, fill: '#64748b' }}
                      />
                      <ZAxis range={[40, 40]} />
                      <Tooltip
                        cursor={{ strokeDasharray: '3 3' }}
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
                        name={`${numColA} vs ${numColB}`}
                        data={scatterResult.points}
                        fill="#2563eb"
                        fillOpacity={0.7}
                      />
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </>
        )}

        {chartType === 'pie' && (
          <>
            {categoricalColumns.length === 0 || pieData.length === 0 ? (
              <div className="h-80 flex items-center justify-center text-sm text-slate-500">
                Pie chart requires a categorical column with non-missing values.
              </div>
            ) : (
              <div>
                <div className="mb-4">
                  <h2 className="text-base font-semibold text-slate-900">
                    Proportion Share: {catCol}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Showing top {pieData.length} category shares
                  </p>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  <div className="lg:col-span-7 h-80 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieData}
                          dataKey="count"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={115}
                          innerRadius={52}
                          paddingAngle={2}
                        >
                          {pieData.map((entry, idx) => (
                            <Cell
                              key={entry.name}
                              fill={CHART_COLORS[idx % CHART_COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value: unknown, _name: unknown, props: { payload?: { percentage?: number } }) => [
                            `${value} (${props?.payload?.percentage ?? 0}%)`,
                            'Records',
                          ]}
                          contentStyle={{
                            backgroundColor: '#ffffff',
                            borderColor: '#e2e8f0',
                            borderRadius: '8px',
                            fontSize: '12px',
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="lg:col-span-5 space-y-2.5">
                    {pieData.map((item, idx) => (
                      <div
                        key={item.name}
                        className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 last:border-b-0"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-3 h-3 rounded-xs shrink-0"
                            style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                          />
                          <span className="font-medium text-slate-800 truncate">{item.name}</span>
                        </div>
                        <span className="font-mono tabular-nums text-slate-600 shrink-0 ml-2">
                          {item.count} ({item.percentage}%)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {chartType === 'boxplot' && (
          <>
            {numericalColumns.length === 0 || !activeBoxStats || !activeBoxOutliers ? (
              <div className="h-64 flex items-center justify-center text-sm text-slate-500">
                Box plot requires a numerical column with valid values.
              </div>
            ) : (
              <BoxPlotChart stats={activeBoxStats} outlierAnalysis={activeBoxOutliers} />
            )}
          </>
        )}

        {chartType === 'heatmap' && <CorrelationHeatmap correlation={correlation} />}
      </div>
    </div>
  );
};
