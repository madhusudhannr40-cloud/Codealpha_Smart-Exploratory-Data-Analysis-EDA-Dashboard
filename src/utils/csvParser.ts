import Papa from 'papaparse';
import type { CellValue, DataRow } from '../types/eda';

const MISSING_TOKENS = new Set(['', 'na', 'n/a', 'null', 'nan', 'none', 'undefined', '-']);

export interface ParsedCsvResult {
  headers: string[];
  rows: DataRow[];
  warnings: string[];
}

export function isMissingCell(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === 'number') return Number.isNaN(value) || !Number.isFinite(value);
  if (typeof value === 'string') {
    return MISSING_TOKENS.has(value.trim().toLowerCase());
  }
  return false;
}

export function tryParseNumber(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || MISSING_TOKENS.has(trimmed.toLowerCase())) return null;

  // Support standard numbers and comma-separated numbers like "12,450.50"
  const cleaned = trimmed.replace(/,/g, '');
  if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(cleaned)) {
    return null;
  }
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function normalizeHeaders(rawHeaders: string[]): string[] {
  const seen = new Map<string, number>();
  return rawHeaders.map((h, idx) => {
    const base = (h ?? '').trim() || `column_${idx + 1}`;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}_${count + 1}`;
  });
}

function finalizeRows(
  rawFields: string[],
  rawData: Record<string, unknown>[]
): ParsedCsvResult {
  const warnings: string[] = [];

  if (!rawFields || rawFields.length === 0) {
    throw new Error('The CSV file does not contain any column headers.');
  }

  // Filter out completely empty trailing rows
  const nonEmptyRaw = rawData.filter((row) =>
    Object.values(row).some((val) => val !== null && val !== undefined && String(val).trim() !== '')
  );

  if (nonEmptyRaw.length === 0) {
    throw new Error('The CSV file contains headers but no data rows.');
  }

  const headers = normalizeHeaders(rawFields);
  const fieldMapping = rawFields.map((orig, idx) => ({
    orig,
    normalized: headers[idx],
  }));

  if (headers.some((h, idx) => h !== (rawFields[idx] ?? '').trim())) {
    warnings.push('Blank or duplicate column headers were automatically normalized.');
  }

  // Determine which columns are numerical (>= 85% of non-missing values parse cleanly as numbers)
  const numericVotes = new Map<string, { valid: number; total: number }>();
  for (const { normalized } of fieldMapping) {
    numericVotes.set(normalized, { valid: 0, total: 0 });
  }

  const sampleLimit = Math.min(nonEmptyRaw.length, 2000);
  for (let i = 0; i < sampleLimit; i++) {
    const rawRow = nonEmptyRaw[i];
    for (const { orig, normalized } of fieldMapping) {
      const val = rawRow[orig];
      if (!isMissingCell(val)) {
        const entry = numericVotes.get(normalized)!;
        entry.total += 1;
        if (tryParseNumber(val) !== null) {
          entry.valid += 1;
        }
      }
    }
  }

  const isNumericCol = new Set<string>();
  for (const [col, stats] of numericVotes.entries()) {
    if (stats.total > 0 && stats.valid / stats.total >= 0.85) {
      isNumericCol.add(col);
    }
  }

  const rows: DataRow[] = nonEmptyRaw.map((rawRow) => {
    const row: DataRow = {};
    for (const { orig, normalized } of fieldMapping) {
      const val = rawRow[orig];
      if (isMissingCell(val)) {
        row[normalized] = null;
      } else if (isNumericCol.has(normalized)) {
        const parsed = tryParseNumber(val);
        row[normalized] = parsed !== null ? parsed : null;
      } else {
        row[normalized] = String(val).trim();
      }
    }
    return row;
  });

  return { headers, rows, warnings };
}

export function parseCsvString(csvText: string): ParsedCsvResult {
  if (!csvText || !csvText.trim()) {
    throw new Error('The provided CSV data is empty.');
  }

  const parsed = Papa.parse<Record<string, unknown>>(csvText, {
    header: true,
    skipEmptyLines: 'greedy',
    dynamicTyping: false,
  });

  if (parsed.errors && parsed.errors.length > 0) {
    const fatal = parsed.errors.find((e) => e.type === 'Quotes' || e.type === 'Delimiter');
    if (fatal && (!parsed.data || parsed.data.length === 0)) {
      throw new Error(`Invalid CSV format: ${fatal.message}`);
    }
  }

  const fields = parsed.meta?.fields ?? [];
  return finalizeRows(fields, parsed.data ?? []);
}

export function parseCsvFile(file: File): Promise<ParsedCsvResult> {
  return new Promise((resolve, reject) => {
    const lowerName = file.name.toLowerCase();
    if (!lowerName.endsWith('.csv') && file.type && !file.type.includes('csv') && !file.type.includes('text')) {
      reject(new Error(`Unsupported file type "${file.name}". Please upload a valid .csv file.`));
      return;
    }

    if (file.size === 0) {
      reject(new Error(`The file "${file.name}" is empty (0 bytes).`));
      return;
    }

    // 50 MB guardrail to keep browser responsive
    if (file.size > 50 * 1024 * 1024) {
      reject(new Error('File size exceeds the 50 MB browser processing limit.'));
      return;
    }

    Papa.parse<Record<string, unknown>>(file, {
      header: true,
      skipEmptyLines: 'greedy',
      dynamicTyping: false,
      worker: file.size > 2 * 1024 * 1024, // offload large files to PapaParse web worker
      complete: (results) => {
        try {
          if (results.errors && results.errors.length > 0) {
            const fatal = results.errors.find(
              (e) => e.type === 'Quotes' || e.type === 'Delimiter'
            );
            if (fatal && (!results.data || results.data.length === 0)) {
              reject(new Error(`Invalid CSV syntax: ${fatal.message}`));
              return;
            }
          }
          const fields = results.meta?.fields ?? [];
          const finalized = finalizeRows(fields, results.data ?? []);
          resolve(finalized);
        } catch (err) {
          reject(err instanceof Error ? err : new Error('Failed to parse CSV file.'));
        }
      },
      error: (error) => {
        reject(new Error(`CSV parsing failed: ${error.message}`));
      },
    });
  });
}

export function rowsToCsvString(headers: string[], rows: DataRow[]): string {
  const data = rows.map((row) =>
    headers.map((h) => {
      const v: CellValue = row[h];
      return v === null || v === undefined ? '' : v;
    })
  );
  return Papa.unparse({
    fields: headers,
    data,
  });
}
