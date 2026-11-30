export type NavPage =
  | 'dashboard'
  | 'overview'
  | 'cleaning'
  | 'statistics'
  | 'visualizations'
  | 'outliers'
  | 'correlation'
  | 'reports';

export type ColumnType = 'numerical' | 'categorical';

export type CellValue = string | number | null;

export type DataRow = Record<string, CellValue>;

export interface ColumnProfile {
  name: string;
  type: ColumnType;
  nonNullCount: number;
  missingCount: number;
  missingPct: number;
  uniqueCount: number;
  sampleValues: CellValue[];
}

export interface NumericalStats {
  column: string;
  count: number;
  missingCount: number;
  missingPct: number;
  uniqueCount: number;
  mean: number | null;
  median: number | null;
  mode: number | null;
  modeFrequency: number;
  min: number | null;
  max: number | null;
  stdDev: number | null;
  variance: number | null;
  q1: number | null;
  q2: number | null;
  q3: number | null;
  iqr: number | null;
}

export interface CategoryFrequencyItem {
  value: string;
  count: number;
  percentage: number;
}

export interface CategoricalStats {
  column: string;
  count: number;
  missingCount: number;
  missingPct: number;
  uniqueCount: number;
  mode: string | null;
  modeFrequency: number;
  modePct: number;
  frequencies: CategoryFrequencyItem[];
}

export interface OutlierRecord {
  rowIndex: number;
  value: number;
  row: DataRow;
}

export interface ColumnOutlierAnalysis {
  column: string;
  q1: number | null;
  q3: number | null;
  iqr: number | null;
  lowerBound: number | null;
  upperBound: number | null;
  outlierCount: number;
  outlierPct: number;
  totalValid: number;
  outliers: OutlierRecord[];
  minNonOutlier: number | null;
  maxNonOutlier: number | null;
}

export interface CorrelationPair {
  colA: string;
  colB: string;
  r: number;
  absR: number;
  sampleSize: number;
}

export interface CorrelationResult {
  columns: string[];
  matrix: (number | null)[][];
  strongestPairs: CorrelationPair[];
}

export interface DatasetSnapshot {
  totalRows: number;
  totalColumns: number;
  totalCells: number;
  missingValues: number;
  missingPct: number;
  duplicateRows: number;
  numericalCount: number;
  categoricalCount: number;
}

export interface CleaningLogEntry {
  id: string;
  timestamp: string;
  action: string;
  details: string;
  rowsBefore: number;
  rowsAfter: number;
  colsBefore: number;
  colsAfter: number;
}

export interface DatasetAnalysis {
  snapshot: DatasetSnapshot;
  columns: ColumnProfile[];
  numericalColumns: string[];
  categoricalColumns: string[];
  duplicateIndices: number[];
  numericalStats: NumericalStats[];
  categoricalStats: CategoricalStats[];
  outliers: ColumnOutlierAnalysis[];
  correlation: CorrelationResult;
  findings: string[];
}

export interface DatasetState {
  name: string;
  fileSizeBytes: number | null;
  loadedAt: string;
  headers: string[];
  rows: DataRow[];
  originalHeaders: string[];
  originalRows: DataRow[];
  beforeCleaningSnapshot: DatasetSnapshot | null;
  cleaningLog: CleaningLogEntry[];
}

export type ChartKind =
  | 'histogram'
  | 'bar'
  | 'line'
  | 'scatter'
  | 'pie'
  | 'boxplot'
  | 'heatmap';
