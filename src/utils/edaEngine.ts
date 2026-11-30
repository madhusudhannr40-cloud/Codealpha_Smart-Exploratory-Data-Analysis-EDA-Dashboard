import type {
  CategoricalStats,
  CategoryFrequencyItem,
  ColumnOutlierAnalysis,
  ColumnProfile,
  ColumnType,
  CorrelationPair,
  CorrelationResult,
  DataRow,
  DatasetAnalysis,
  DatasetSnapshot,
  NumericalStats,
  OutlierRecord,
} from '../types/eda';

export function formatNum(value: number | null | undefined, decimals = 2): string {
  if (value === null || value === undefined || Number.isNaN(value) || !Number.isFinite(value)) {
    return '—';
  }
  if (Math.abs(value) >= 1000 && Number.isInteger(value)) {
    return value.toLocaleString('en-US');
  }
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });
}

export function formatPct(value: number | null | undefined, decimals = 1): string {
  if (value === null || value === undefined || Number.isNaN(value) || !Number.isFinite(value)) {
    return '—';
  }
  return `${value.toFixed(decimals)}%`;
}

function computeQuantile(sorted: number[], p: number): number | null {
  const n = sorted.length;
  if (n === 0) return null;
  if (n === 1) return sorted[0];
  const pos = p * (n - 1);
  const lower = Math.floor(pos);
  const upper = Math.ceil(pos);
  const weight = pos - lower;
  if (lower === upper) return sorted[lower];
  return sorted[lower] + weight * (sorted[upper] - sorted[lower]);
}

function inferColumnType(rows: DataRow[], col: string): ColumnType {
  let nonNull = 0;
  let numericCount = 0;
  const limit = Math.min(rows.length, 3000);

  for (let i = 0; i < limit; i++) {
    const val = rows[i][col];
    if (val !== null && val !== undefined && val !== '') {
      nonNull++;
      if (typeof val === 'number' && Number.isFinite(val)) {
        numericCount++;
      }
    }
  }

  if (nonNull === 0) return 'categorical';
  return numericCount / nonNull >= 0.85 ? 'numerical' : 'categorical';
}

export function findDuplicateRowIndices(headers: string[], rows: DataRow[]): number[] {
  const seen = new Set<string>();
  const duplicateIndices: number[] = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const key = headers
      .map((h) => {
        const v = row[h];
        return v === null || v === undefined ? '\u0000NULL' : String(v);
      })
      .join('\u0001');

    if (seen.has(key)) {
      duplicateIndices.push(i);
    } else {
      seen.add(key);
    }
  }

  return duplicateIndices;
}

export function computeNumericalStats(rows: DataRow[], column: string): NumericalStats {
  const values: number[] = [];
  const uniqueSet = new Set<number>();
  const freq = new Map<number, number>();
  let missingCount = 0;

  for (let i = 0; i < rows.length; i++) {
    const raw = rows[i][column];
    if (typeof raw === 'number' && Number.isFinite(raw)) {
      values.push(raw);
      uniqueSet.add(raw);
      freq.set(raw, (freq.get(raw) ?? 0) + 1);
    } else {
      missingCount++;
    }
  }

  const totalRows = rows.length;
  const count = values.length;
  const missingPct = totalRows > 0 ? (missingCount / totalRows) * 100 : 0;

  if (count === 0) {
    return {
      column,
      count: 0,
      missingCount,
      missingPct,
      uniqueCount: 0,
      mean: null,
      median: null,
      mode: null,
      modeFrequency: 0,
      min: null,
      max: null,
      stdDev: null,
      variance: null,
      q1: null,
      q2: null,
      q3: null,
      iqr: null,
    };
  }

  const sorted = [...values].sort((a, b) => a - b);
  let sum = 0;
  for (let i = 0; i < count; i++) sum += values[i];
  const mean = sum / count;

  let variance = 0;
  if (count > 1) {
    let sqDiffSum = 0;
    for (let i = 0; i < count; i++) {
      const diff = values[i] - mean;
      sqDiffSum += diff * diff;
    }
    variance = sqDiffSum / (count - 1);
  }
  const stdDev = Math.sqrt(variance);

  let mode: number | null = null;
  let modeFrequency = 0;
  for (const [val, cnt] of freq.entries()) {
    if (cnt > modeFrequency) {
      modeFrequency = cnt;
      mode = val;
    }
  }

  const q1 = computeQuantile(sorted, 0.25);
  const q2 = computeQuantile(sorted, 0.5);
  const q3 = computeQuantile(sorted, 0.75);
  const iqr = q1 !== null && q3 !== null ? q3 - q1 : null;

  return {
    column,
    count,
    missingCount,
    missingPct,
    uniqueCount: uniqueSet.size,
    mean,
    median: q2,
    mode,
    modeFrequency,
    min: sorted[0],
    max: sorted[count - 1],
    stdDev,
    variance,
    q1,
    q2,
    q3,
    iqr,
  };
}

export function computeCategoricalStats(rows: DataRow[], column: string): CategoricalStats {
  const freq = new Map<string, number>();
  let count = 0;
  let missingCount = 0;

  for (let i = 0; i < rows.length; i++) {
    const raw = rows[i][column];
    if (raw === null || raw === undefined || String(raw).trim() === '') {
      missingCount++;
    } else {
      const key = String(raw);
      count++;
      freq.set(key, (freq.get(key) ?? 0) + 1);
    }
  }

  const totalRows = rows.length;
  const missingPct = totalRows > 0 ? (missingCount / totalRows) * 100 : 0;

  const frequencies: CategoryFrequencyItem[] = Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([value, cnt]) => ({
      value,
      count: cnt,
      percentage: count > 0 ? (cnt / count) * 100 : 0,
    }));

  const top = frequencies[0];

  return {
    column,
    count,
    missingCount,
    missingPct,
    uniqueCount: freq.size,
    mode: top ? top.value : null,
    modeFrequency: top ? top.count : 0,
    modePct: top ? top.percentage : 0,
    frequencies,
  };
}

export function computeColumnOutliers(
  rows: DataRow[],
  stats: NumericalStats
): ColumnOutlierAnalysis {
  const { column, q1, q3, iqr, count } = stats;

  if (q1 === null || q3 === null || iqr === null || count === 0) {
    return {
      column,
      q1,
      q3,
      iqr,
      lowerBound: null,
      upperBound: null,
      outlierCount: 0,
      outlierPct: 0,
      totalValid: count,
      outliers: [],
      minNonOutlier: null,
      maxNonOutlier: null,
    };
  }

  const lowerBound = q1 - 1.5 * iqr;
  const upperBound = q3 + 1.5 * iqr;
  const outliers: OutlierRecord[] = [];
  let minNonOutlier: number | null = null;
  let maxNonOutlier: number | null = null;

  for (let i = 0; i < rows.length; i++) {
    const raw = rows[i][column];
    if (typeof raw === 'number' && Number.isFinite(raw)) {
      if (raw < lowerBound || raw > upperBound) {
        outliers.push({
          rowIndex: i + 1,
          value: raw,
          row: rows[i],
        });
      } else {
        if (minNonOutlier === null || raw < minNonOutlier) minNonOutlier = raw;
        if (maxNonOutlier === null || raw > maxNonOutlier) maxNonOutlier = raw;
      }
    }
  }

  return {
    column,
    q1,
    q3,
    iqr,
    lowerBound,
    upperBound,
    outlierCount: outliers.length,
    outlierPct: count > 0 ? (outliers.length / count) * 100 : 0,
    totalValid: count,
    outliers,
    minNonOutlier,
    maxNonOutlier,
  };
}

export function computePearsonCorrelation(
  rows: DataRow[],
  numericalColumns: string[]
): CorrelationResult {
  const nCols = numericalColumns.length;
  if (nCols === 0) {
    return { columns: [], matrix: [], strongestPairs: [] };
  }

  const matrix: (number | null)[][] = Array.from({ length: nCols }, () =>
    Array<number | null>(nCols).fill(null)
  );
  const strongestPairs: CorrelationPair[] = [];

  for (let i = 0; i < nCols; i++) {
    matrix[i][i] = 1;
    for (let j = i + 1; j < nCols; j++) {
      const colA = numericalColumns[i];
      const colB = numericalColumns[j];

      const xs: number[] = [];
      const ys: number[] = [];

      for (let r = 0; r < rows.length; r++) {
        const vx = rows[r][colA];
        const vy = rows[r][colB];
        if (
          typeof vx === 'number' &&
          Number.isFinite(vx) &&
          typeof vy === 'number' &&
          Number.isFinite(vy)
        ) {
          xs.push(vx);
          ys.push(vy);
        }
      }

      const len = xs.length;
      if (len < 2) {
        matrix[i][j] = null;
        matrix[j][i] = null;
        continue;
      }

      let sumX = 0;
      let sumY = 0;
      for (let k = 0; k < len; k++) {
        sumX += xs[k];
        sumY += ys[k];
      }
      const meanX = sumX / len;
      const meanY = sumY / len;

      let num = 0;
      let denX = 0;
      let denY = 0;
      for (let k = 0; k < len; k++) {
        const dx = xs[k] - meanX;
        const dy = ys[k] - meanY;
        num += dx * dy;
        denX += dx * dx;
        denY += dy * dy;
      }

      const denom = Math.sqrt(denX * denY);
      if (denom === 0) {
        matrix[i][j] = null;
        matrix[j][i] = null;
      } else {
        const rVal = Math.max(-1, Math.min(1, num / denom));
        matrix[i][j] = rVal;
        matrix[j][i] = rVal;
        strongestPairs.push({
          colA,
          colB,
          r: rVal,
          absR: Math.abs(rVal),
          sampleSize: len,
        });
      }
    }
  }

  strongestPairs.sort((a, b) => b.absR - a.absR);

  return {
    columns: numericalColumns,
    matrix,
    strongestPairs,
  };
}

export function analyzeDataset(headers: string[], rows: DataRow[]): DatasetAnalysis {
  const totalRows = rows.length;
  const totalColumns = headers.length;
  const totalCells = totalRows * totalColumns;

  const columns: ColumnProfile[] = [];
  const numericalColumns: string[] = [];
  const categoricalColumns: string[] = [];

  let totalMissing = 0;

  for (const col of headers) {
    const type = inferColumnType(rows, col);
    if (type === 'numerical') numericalColumns.push(col);
    else categoricalColumns.push(col);

    let missingCount = 0;
    const uniqueValues = new Set<string>();
    const sampleValues: (string | number | null)[] = [];

    for (let i = 0; i < totalRows; i++) {
      const val = rows[i][col];
      if (val === null || val === undefined || val === '') {
        missingCount++;
      } else {
        uniqueValues.add(String(val));
        if (sampleValues.length < 4 && !sampleValues.includes(val)) {
          sampleValues.push(val);
        }
      }
    }

    totalMissing += missingCount;
    columns.push({
      name: col,
      type,
      nonNullCount: totalRows - missingCount,
      missingCount,
      missingPct: totalRows > 0 ? (missingCount / totalRows) * 100 : 0,
      uniqueCount: uniqueValues.size,
      sampleValues,
    });
  }

  const duplicateIndices = findDuplicateRowIndices(headers, rows);
  const numericalStats = numericalColumns.map((col) => computeNumericalStats(rows, col));
  const categoricalStats = categoricalColumns.map((col) => computeCategoricalStats(rows, col));
  const outliers = numericalStats.map((st) => computeColumnOutliers(rows, st));
  const correlation = computePearsonCorrelation(rows, numericalColumns);

  const snapshot: DatasetSnapshot = {
    totalRows,
    totalColumns,
    totalCells,
    missingValues: totalMissing,
    missingPct: totalCells > 0 ? (totalMissing / totalCells) * 100 : 0,
    duplicateRows: duplicateIndices.length,
    numericalCount: numericalColumns.length,
    categoricalCount: categoricalColumns.length,
  };

  const findings: string[] = [];
  findings.push(
    `The dataset contains ${totalRows.toLocaleString('en-US')} records across ${totalColumns} columns (${numericalColumns.length} numerical, ${categoricalColumns.length} categorical).`
  );

  if (totalMissing > 0) {
    const worstCol = [...columns].sort((a, b) => b.missingCount - a.missingCount)[0];
    findings.push(
      `Data completeness: ${totalMissing.toLocaleString('en-US')} missing values (${snapshot.missingPct.toFixed(2)}% of all cells). Highest missingness occurs in "${worstCol.name}" (${worstCol.missingCount} missing, ${worstCol.missingPct.toFixed(1)}%).`
    );
  } else {
    findings.push('Data completeness: Zero missing values detected across all columns.');
  }

  if (duplicateIndices.length > 0) {
    findings.push(
      `Duplicate check: ${duplicateIndices.length.toLocaleString('en-US')} exact duplicate record${duplicateIndices.length === 1 ? '' : 's'} detected.`
    );
  } else {
    findings.push('Duplicate check: All records are unique (0 exact duplicates).');
  }

  const outlierCols = outliers.filter((o) => o.outlierCount > 0).sort((a, b) => b.outlierCount - a.outlierCount);
  if (outlierCols.length > 0) {
    const topOutlier = outlierCols[0];
    const totalOutliers = outlierCols.reduce((acc, o) => acc + o.outlierCount, 0);
    findings.push(
      `Outlier analysis (IQR method): ${totalOutliers.toLocaleString('en-US')} outlier values flagged across ${outlierCols.length} numerical column${outlierCols.length === 1 ? '' : 's'}. "${topOutlier.column}" has the highest count (${topOutlier.outlierCount} outliers, ${topOutlier.outlierPct.toFixed(1)}%).`
    );
  } else if (numericalColumns.length > 0) {
    findings.push('Outlier analysis (IQR method): No values fall outside 1.5 x IQR fences.');
  }

  if (correlation.strongestPairs.length > 0) {
    const topPair = correlation.strongestPairs[0];
    const strength =
      topPair.absR >= 0.7 ? 'strong' : topPair.absR >= 0.4 ? 'moderate' : 'weak';
    const direction = topPair.r >= 0 ? 'positive' : 'negative';
    findings.push(
      `Correlation analysis: Strongest relationship is a ${strength} ${direction} correlation between "${topPair.colA}" and "${topPair.colB}" (r = ${topPair.r.toFixed(3)}, n = ${topPair.sampleSize}).`
    );
  }

  return {
    snapshot,
    columns,
    numericalColumns,
    categoricalColumns,
    duplicateIndices,
    numericalStats,
    categoricalStats,
    outliers,
    correlation,
    findings,
  };
}

// Chart data builders with safety guardrails
export interface HistogramBin {
  label: string;
  rangeStart: number;
  rangeEnd: number;
  count: number;
}

export function buildHistogramData(rows: DataRow[], column: string, requestedBins = 12): HistogramBin[] {
  const values: number[] = [];
  for (let i = 0; i < rows.length; i++) {
    const v = rows[i][column];
    if (typeof v === 'number' && Number.isFinite(v)) {
      values.push(v);
    }
  }
  if (values.length === 0) return [];

  let min = values[0];
  let max = values[0];
  for (let i = 1; i < values.length; i++) {
    if (values[i] < min) min = values[i];
    if (values[i] > max) max = values[i];
  }

  if (min === max) {
    return [
      {
        label: formatNum(min, 2),
        rangeStart: min,
        rangeEnd: max,
        count: values.length,
      },
    ];
  }

  const binCount = Math.max(4, Math.min(requestedBins, Math.ceil(Math.sqrt(values.length)) + 2, 24));
  const width = (max - min) / binCount;
  const bins: HistogramBin[] = Array.from({ length: binCount }, (_, idx) => {
    const start = min + idx * width;
    const end = idx === binCount - 1 ? max : min + (idx + 1) * width;
    return {
      label: `${formatNum(start, 1)}–${formatNum(end, 1)}`,
      rangeStart: start,
      rangeEnd: end,
      count: 0,
    };
  });

  for (let i = 0; i < values.length; i++) {
    const idx = Math.min(binCount - 1, Math.floor((values[i] - min) / width));
    bins[idx].count += 1;
  }

  return bins;
}

export interface CategoryChartPoint {
  name: string;
  count: number;
  value: number;
  percentage: number;
}

export function buildCategoricalChartData(
  rows: DataRow[],
  categoryCol: string,
  metricCol?: string,
  agg: 'count' | 'mean' | 'sum' = 'count',
  maxCategories = 12
): CategoryChartPoint[] {
  const groups = new Map<string, { count: number; sum: number; validMetricCount: number }>();
  let totalRowsValid = 0;

  for (let i = 0; i < rows.length; i++) {
    const rawCat = rows[i][categoryCol];
    if (rawCat === null || rawCat === undefined || String(rawCat).trim() === '') continue;
    const cat = String(rawCat);
    totalRowsValid++;

    const entry = groups.get(cat) ?? { count: 0, sum: 0, validMetricCount: 0 };
    entry.count += 1;

    if (metricCol && agg !== 'count') {
      const mVal = rows[i][metricCol];
      if (typeof mVal === 'number' && Number.isFinite(mVal)) {
        entry.sum += mVal;
        entry.validMetricCount += 1;
      }
    }
    groups.set(cat, entry);
  }

  const items: CategoryChartPoint[] = Array.from(groups.entries()).map(([name, g]) => {
    let value = g.count;
    if (agg === 'sum' && metricCol) value = g.sum;
    if (agg === 'mean' && metricCol) {
      value = g.validMetricCount > 0 ? g.sum / g.validMetricCount : 0;
    }
    return {
      name,
      count: g.count,
      value: Number(value.toFixed(2)),
      percentage: totalRowsValid > 0 ? Number(((g.count / totalRowsValid) * 100).toFixed(1)) : 0,
    };
  });

  items.sort((a, b) => b.value - a.value);

  if (items.length <= maxCategories) return items;

  const top = items.slice(0, maxCategories - 1);
  if (agg === 'count' || agg === 'sum') {
    const rest = items.slice(maxCategories - 1);
    const otherCount = rest.reduce((s, r) => s + r.count, 0);
    const otherValue = rest.reduce((s, r) => s + r.value, 0);
    top.push({
      name: `Other (${rest.length})`,
      count: otherCount,
      value: Number(otherValue.toFixed(2)),
      percentage: totalRowsValid > 0 ? Number(((otherCount / totalRowsValid) * 100).toFixed(1)) : 0,
    });
  }
  return top;
}

export interface LineChartPoint {
  index: number;
  label: string;
  value: number;
}

export function buildLineChartData(
  rows: DataRow[],
  yCol: string,
  xCol?: string,
  maxPoints = 350
): { points: LineChartPoint[]; downsampled: boolean } {
  const rawPoints: LineChartPoint[] = [];

  for (let i = 0; i < rows.length; i++) {
    const y = rows[i][yCol];
    if (typeof y === 'number' && Number.isFinite(y)) {
      const xRaw = xCol ? rows[i][xCol] : null;
      const label =
        xCol && xRaw !== null && xRaw !== undefined && xRaw !== ''
          ? String(xRaw)
          : `Row ${i + 1}`;
      rawPoints.push({ index: i + 1, label, value: y });
    }
  }

  if (xCol) {
    // Sort numerically if xCol values are numbers
    const allNum = rawPoints.every((p) => !Number.isNaN(Number(p.label)));
    if (allNum) {
      rawPoints.sort((a, b) => Number(a.label) - Number(b.label));
    }
  }

  if (rawPoints.length <= maxPoints) {
    return { points: rawPoints, downsampled: false };
  }

  const step = Math.ceil(rawPoints.length / maxPoints);
  const sampled: LineChartPoint[] = [];
  for (let i = 0; i < rawPoints.length; i += step) {
    sampled.push(rawPoints[i]);
  }
  return { points: sampled, downsampled: true };
}

export interface ScatterPoint {
  x: number;
  y: number;
  rowIndex: number;
}

export function buildScatterData(
  rows: DataRow[],
  xCol: string,
  yCol: string,
  maxPoints = 800
): { points: ScatterPoint[]; totalPairs: number; downsampled: boolean } {
  const allPoints: ScatterPoint[] = [];
  for (let i = 0; i < rows.length; i++) {
    const x = rows[i][xCol];
    const y = rows[i][yCol];
    if (
      typeof x === 'number' &&
      Number.isFinite(x) &&
      typeof y === 'number' &&
      Number.isFinite(y)
    ) {
      allPoints.push({ x, y, rowIndex: i + 1 });
    }
  }

  if (allPoints.length <= maxPoints) {
    return { points: allPoints, totalPairs: allPoints.length, downsampled: false };
  }

  const step = Math.ceil(allPoints.length / maxPoints);
  const sampled: ScatterPoint[] = [];
  for (let i = 0; i < allPoints.length; i += step) {
    sampled.push(allPoints[i]);
  }
  return { points: sampled, totalPairs: allPoints.length, downsampled: true };
}
