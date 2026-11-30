import type { DatasetAnalysis, DatasetState } from '../types/eda';
import { buildHistogramData, formatNum, formatPct } from './edaEngine';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildMissingValuesSvg(analysis: DatasetAnalysis): string {
  const colsWithMissing = analysis.columns
    .filter((c) => c.missingCount > 0)
    .sort((a, b) => b.missingCount - a.missingCount)
    .slice(0, 10);

  if (colsWithMissing.length === 0) {
    return '<p style="color:#475569;font-size:13px;">No missing values present across any columns.</p>';
  }

  const maxMissing = Math.max(...colsWithMissing.map((c) => c.missingCount), 1);
  const rowH = 28;
  const height = colsWithMissing.length * rowH + 24;
  const width = 620;
  const labelW = 180;
  const barAreaW = 340;

  const bars = colsWithMissing
    .map((c, idx) => {
      const y = idx * rowH + 12;
      const w = Math.max(4, (c.missingCount / maxMissing) * barAreaW);
      return `
        <text x="0" y="${y + 14}" font-size="12" fill="#334155" font-family="sans-serif">${escapeHtml(c.name.slice(0, 24))}</text>
        <rect x="${labelW}" y="${y + 2}" width="${w.toFixed(1)}" height="16" rx="3" fill="#d97706" />
        <text x="${labelW + w + 8}" y="${y + 14}" font-size="11" fill="#475569" font-family="monospace">${c.missingCount} (${c.missingPct.toFixed(1)}%)</text>
      `;
    })
    .join('');

  return `<svg viewBox="0 0 ${width} ${height}" width="100%" style="max-width:${width}px;height:auto;">${bars}</svg>`;
}

function buildMiniHistogramSvg(dataset: DatasetState, col: string): string {
  const bins = buildHistogramData(dataset.rows, col, 10);
  if (bins.length === 0) return '';
  const maxCount = Math.max(...bins.map((b) => b.count), 1);
  const width = 280;
  const height = 90;
  const barW = (width - 16) / bins.length;

  const rects = bins
    .map((b, idx) => {
      const h = (b.count / maxCount) * 64;
      const x = 8 + idx * barW;
      const y = 72 - h;
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(2, barW - 2).toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="#2563eb" />`;
    })
    .join('');

  return `<svg viewBox="0 0 ${width} ${height}" width="100%" style="max-width:280px;height:auto;">
    <line x1="8" y1="73" x2="${width - 8}" y2="73" stroke="#cbd5e1" stroke-width="1" />
    ${rects}
    <text x="8" y="86" font-size="10" fill="#64748b" font-family="monospace">${escapeHtml(formatNum(bins[0].rangeStart, 1))}</text>
    <text x="${width - 8}" y="86" font-size="10" fill="#64748b" font-family="monospace" text-anchor="end">${escapeHtml(formatNum(bins[bins.length - 1].rangeEnd, 1))}</text>
  </svg>`;
}

export function generateHtmlReport(dataset: DatasetState, analysis: DatasetAnalysis): string {
  const { snapshot, numericalStats, categoricalStats, outliers, correlation, findings } = analysis;
  const before = dataset.beforeCleaningSnapshot;

  const cleaningComparisonHtml =
    before && dataset.cleaningLog.length > 0
      ? `
      <h2>Data Quality: Before vs. After Cleaning</h2>
      <table>
        <thead>
          <tr><th>Metric</th><th>Original Dataset</th><th>Current Dataset</th><th>Change</th></tr>
        </thead>
        <tbody>
          <tr><td>Rows</td><td>${before.totalRows.toLocaleString('en-US')}</td><td>${snapshot.totalRows.toLocaleString('en-US')}</td><td>${(snapshot.totalRows - before.totalRows).toLocaleString('en-US')}</td></tr>
          <tr><td>Columns</td><td>${before.totalColumns}</td><td>${snapshot.totalColumns}</td><td>${snapshot.totalColumns - before.totalColumns}</td></tr>
          <tr><td>Missing Values</td><td>${before.missingValues.toLocaleString('en-US')} (${before.missingPct.toFixed(2)}%)</td><td>${snapshot.missingValues.toLocaleString('en-US')} (${snapshot.missingPct.toFixed(2)}%)</td><td>${(snapshot.missingValues - before.missingValues).toLocaleString('en-US')}</td></tr>
          <tr><td>Duplicate Records</td><td>${before.duplicateRows.toLocaleString('en-US')}</td><td>${snapshot.duplicateRows.toLocaleString('en-US')}</td><td>${(snapshot.duplicateRows - before.duplicateRows).toLocaleString('en-US')}</td></tr>
        </tbody>
      </table>
      <h3>Applied Cleaning Operations</h3>
      <ul>${dataset.cleaningLog.map((l) => `<li><strong>${escapeHtml(l.action)}</strong>: ${escapeHtml(l.details)} (${l.rowsBefore} → ${l.rowsAfter} rows)</li>`).join('')}</ul>
    `
      : '';

  const numRowsHtml = numericalStats
    .map(
      (s) => `
      <tr>
        <td><strong>${escapeHtml(s.column)}</strong></td>
        <td>${s.count}</td>
        <td>${s.missingCount} (${s.missingPct.toFixed(1)}%)</td>
        <td>${formatNum(s.mean)}</td>
        <td>${formatNum(s.median)}</td>
        <td>${formatNum(s.stdDev)}</td>
        <td>${formatNum(s.min)}</td>
        <td>${formatNum(s.q1)}</td>
        <td>${formatNum(s.q3)}</td>
        <td>${formatNum(s.max)}</td>
      </tr>`
    )
    .join('');

  const catRowsHtml = categoricalStats
    .map(
      (c) => `
      <tr>
        <td><strong>${escapeHtml(c.column)}</strong></td>
        <td>${c.count}</td>
        <td>${c.missingCount} (${c.missingPct.toFixed(1)}%)</td>
        <td>${c.uniqueCount}</td>
        <td>${c.mode ? escapeHtml(c.mode) : '—'}</td>
        <td>${c.modeFrequency} (${c.modePct.toFixed(1)}%)</td>
      </tr>`
    )
    .join('');

  const outlierRowsHtml = outliers
    .map(
      (o) => `
      <tr>
        <td><strong>${escapeHtml(o.column)}</strong></td>
        <td>${formatNum(o.q1)}</td>
        <td>${formatNum(o.q3)}</td>
        <td>${formatNum(o.iqr)}</td>
        <td>${formatNum(o.lowerBound)}</td>
        <td>${formatNum(o.upperBound)}</td>
        <td>${o.outlierCount}</td>
        <td>${formatPct(o.outlierPct, 2)}</td>
      </tr>`
    )
    .join('');

  const corrHtml =
    correlation.columns.length >= 2
      ? `
      <table>
        <thead>
          <tr><th>Column</th>${correlation.columns.map((c) => `<th>${escapeHtml(c)}</th>`).join('')}</tr>
        </thead>
        <tbody>
          ${correlation.columns
            .map(
              (rowCol, i) => `
            <tr>
              <td><strong>${escapeHtml(rowCol)}</strong></td>
              ${correlation.matrix[i]
                .map((val) => {
                  if (val === null) return '<td>—</td>';
                  const intensity = Math.abs(val);
                  const bg =
                    val > 0
                      ? `rgba(37, 99, 235, ${(intensity * 0.25).toFixed(2)})`
                      : `rgba(220, 38, 38, ${(intensity * 0.25).toFixed(2)})`;
                  return `<td style="background:${bg};font-family:monospace;">${val.toFixed(3)}</td>`;
                })
                .join('')}
            </tr>`
            )
            .join('')}
        </tbody>
      </table>`
      : '<p>Fewer than two numerical columns available for Pearson correlation.</p>';

  const miniHistograms = numericalStats
    .slice(0, 6)
    .map(
      (s) => `
      <div style="border:1px solid #e2e8f0;border-radius:8px;padding:12px;background:#ffffff;">
        <div style="font-weight:600;font-size:13px;margin-bottom:6px;color:#0f172a;">${escapeHtml(s.column)}</div>
        ${buildMiniHistogramSvg(dataset, s.column)}
      </div>`
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>EDA Report - ${escapeHtml(dataset.name)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; background: #f8fafc; margin: 0; padding: 32px; line-height: 1.5; }
    .container { max-width: 1100px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 36px; }
    h1 { font-size: 26px; margin: 0 0 6px 0; color: #0f172a; }
    h2 { font-size: 18px; margin: 28px 0 12px 0; padding-bottom: 6px; border-bottom: 1px solid #e2e8f0; color: #0f172a; }
    h3 { font-size: 15px; margin: 18px 0 8px 0; color: #334155; }
    .meta { color: #64748b; font-size: 13px; margin-bottom: 24px; }
    .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; margin-bottom: 24px; }
    .kpi { border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; background: #f8fafc; }
    .kpi-label { font-size: 12px; color: #64748b; margin-bottom: 4px; }
    .kpi-value { font-size: 22px; font-weight: 700; font-family: monospace; color: #0f172a; }
    table { width: 100%; border-collapse: collapse; margin: 12px 0 20px 0; font-size: 12px; }
    th, td { border: 1px solid #e2e8f0; padding: 8px 10px; text-align: left; }
    th { background: #f1f5f9; font-weight: 600; color: #334155; }
    .chart-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 14px; margin: 12px 0; }
    ul { padding-left: 20px; color: #334155; font-size: 14px; }
    li { margin-bottom: 6px; }
  </style>
</head>
<body>
  <div class="container">
    <h1>Exploratory Data Analysis Report</h1>
    <div class="meta">Dataset: <strong>${escapeHtml(dataset.name)}</strong> &middot; Generated: ${new Date().toLocaleString()}</div>

    <div class="kpi-grid">
      <div class="kpi"><div class="kpi-label">Total Rows</div><div class="kpi-value">${snapshot.totalRows.toLocaleString('en-US')}</div></div>
      <div class="kpi"><div class="kpi-label">Total Columns</div><div class="kpi-value">${snapshot.totalColumns}</div></div>
      <div class="kpi"><div class="kpi-label">Missing Values</div><div class="kpi-value">${snapshot.missingValues.toLocaleString('en-US')} (${snapshot.missingPct.toFixed(1)}%)</div></div>
      <div class="kpi"><div class="kpi-label">Duplicate Records</div><div class="kpi-value">${snapshot.duplicateRows.toLocaleString('en-US')}</div></div>
      <div class="kpi"><div class="kpi-label">Numerical Columns</div><div class="kpi-value">${snapshot.numericalCount}</div></div>
      <div class="kpi"><div class="kpi-label">Categorical Columns</div><div class="kpi-value">${snapshot.categoricalCount}</div></div>
    </div>

    <h2>Summary of Findings</h2>
    <ul>${findings.map((f) => `<li>${escapeHtml(f)}</li>`).join('')}</ul>

    ${cleaningComparisonHtml}

    <h2>Missing Values Profile</h2>
    ${buildMissingValuesSvg(analysis)}

    <h2>Numerical Descriptive Statistics</h2>
    ${
      numericalStats.length > 0
        ? `<table><thead><tr><th>Column</th><th>Count</th><th>Missing</th><th>Mean</th><th>Median</th><th>Std Dev</th><th>Min</th><th>Q1</th><th>Q3</th><th>Max</th></tr></thead><tbody>${numRowsHtml}</tbody></table>`
        : '<p>No numerical columns found in this dataset.</p>'
    }

    ${
      miniHistograms
        ? `<h2>Distribution Snapshots</h2><div class="chart-grid">${miniHistograms}</div>`
        : ''
    }

    <h2>Categorical Summary</h2>
    ${
      categoricalStats.length > 0
        ? `<table><thead><tr><th>Column</th><th>Count</th><th>Missing</th><th>Unique</th><th>Mode</th><th>Mode Frequency</th></tr></thead><tbody>${catRowsHtml}</tbody></table>`
        : '<p>No categorical columns found in this dataset.</p>'
    }

    <h2>Outlier Analysis (IQR Method)</h2>
    ${
      outliers.length > 0
        ? `<table><thead><tr><th>Column</th><th>Q1</th><th>Q3</th><th>IQR</th><th>Lower Bound</th><th>Upper Bound</th><th>Outliers</th><th>Outlier %</th></tr></thead><tbody>${outlierRowsHtml}</tbody></table>`
        : '<p>No numerical columns available for outlier detection.</p>'
    }

    <h2>Pearson Correlation Matrix</h2>
    ${corrHtml}
  </div>
</body>
</html>`;
}

export function generateTextReport(dataset: DatasetState, analysis: DatasetAnalysis): string {
  const { snapshot, numericalStats, categoricalStats, outliers, correlation, findings } = analysis;
  const lines: string[] = [];

  lines.push('========================================================================');
  lines.push('SMART EXPLORATORY DATA ANALYSIS (EDA) REPORT');
  lines.push('========================================================================');
  lines.push(`Dataset:    ${dataset.name}`);
  lines.push(`Generated:  ${new Date().toLocaleString()}`);
  lines.push('');

  lines.push('1. DATASET OVERVIEW');
  lines.push('------------------------------------------------------------------------');
  lines.push(`Total Rows:          ${snapshot.totalRows.toLocaleString('en-US')}`);
  lines.push(`Total Columns:       ${snapshot.totalColumns}`);
  lines.push(`Missing Values:      ${snapshot.missingValues.toLocaleString('en-US')} (${snapshot.missingPct.toFixed(2)}%)`);
  lines.push(`Duplicate Records:   ${snapshot.duplicateRows.toLocaleString('en-US')}`);
  lines.push(`Numerical Columns:   ${snapshot.numericalCount}`);
  lines.push(`Categorical Columns: ${snapshot.categoricalCount}`);
  lines.push('');

  lines.push('2. SUMMARY OF FINDINGS');
  lines.push('------------------------------------------------------------------------');
  findings.forEach((f, idx) => lines.push(`  ${idx + 1}. ${f}`));
  lines.push('');

  if (dataset.beforeCleaningSnapshot && dataset.cleaningLog.length > 0) {
    const b = dataset.beforeCleaningSnapshot;
    lines.push('3. DATA CLEANING SUMMARY (BEFORE VS AFTER)');
    lines.push('------------------------------------------------------------------------');
    lines.push(`Rows:       ${b.totalRows} -> ${snapshot.totalRows}`);
    lines.push(`Columns:    ${b.totalColumns} -> ${snapshot.totalColumns}`);
    lines.push(`Missing:    ${b.missingValues} (${b.missingPct.toFixed(2)}%) -> ${snapshot.missingValues} (${snapshot.missingPct.toFixed(2)}%)`);
    lines.push(`Duplicates: ${b.duplicateRows} -> ${snapshot.duplicateRows}`);
    lines.push('Actions Applied:');
    dataset.cleaningLog.forEach((l) => lines.push(`  - [${l.action}] ${l.details}`));
    lines.push('');
  }

  lines.push('4. MISSING VALUES BY COLUMN');
  lines.push('------------------------------------------------------------------------');
  analysis.columns.forEach((c) => {
    lines.push(`  - ${c.name.padEnd(26)} Type: ${c.type.padEnd(12)} Missing: ${String(c.missingCount).padEnd(6)} (${c.missingPct.toFixed(1)}%)`);
  });
  lines.push('');

  lines.push('5. NUMERICAL DESCRIPTIVE STATISTICS');
  lines.push('------------------------------------------------------------------------');
  if (numericalStats.length === 0) {
    lines.push('  No numerical columns detected.');
  } else {
    numericalStats.forEach((s) => {
      lines.push(`  Column: ${s.column}`);
      lines.push(`    Count: ${s.count} | Missing: ${s.missingCount} (${s.missingPct.toFixed(1)}%) | Unique: ${s.uniqueCount}`);
      lines.push(`    Mean: ${formatNum(s.mean)} | Median: ${formatNum(s.median)} | Mode: ${formatNum(s.mode)} | StdDev: ${formatNum(s.stdDev)} | Var: ${formatNum(s.variance)}`);
      lines.push(`    Min: ${formatNum(s.min)} | Q1: ${formatNum(s.q1)} | Q3: ${formatNum(s.q3)} | Max: ${formatNum(s.max)} | IQR: ${formatNum(s.iqr)}`);
    });
  }
  lines.push('');

  lines.push('6. CATEGORICAL SUMMARY');
  lines.push('------------------------------------------------------------------------');
  if (categoricalStats.length === 0) {
    lines.push('  No categorical columns detected.');
  } else {
    categoricalStats.forEach((c) => {
      lines.push(`  Column: ${c.column}`);
      lines.push(`    Count: ${c.count} | Missing: ${c.missingCount} (${c.missingPct.toFixed(1)}%) | Unique: ${c.uniqueCount} | Mode: ${c.mode ?? '—'} (${c.modeFrequency})`);
    });
  }
  lines.push('');

  lines.push('7. OUTLIER ANALYSIS (1.5 x IQR)');
  lines.push('------------------------------------------------------------------------');
  if (outliers.length === 0) {
    lines.push('  No numerical columns available for outlier detection.');
  } else {
    outliers.forEach((o) => {
      lines.push(
        `  - ${o.column.padEnd(24)} Q1=${formatNum(o.q1)} Q3=${formatNum(o.q3)} IQR=${formatNum(o.iqr)} Bounds=[${formatNum(o.lowerBound)}, ${formatNum(o.upperBound)}] Outliers=${o.outlierCount} (${formatPct(o.outlierPct, 2)})`
      );
    });
  }
  lines.push('');

  lines.push('8. CORRELATION ANALYSIS (PEARSON)');
  lines.push('------------------------------------------------------------------------');
  if (correlation.columns.length < 2) {
    lines.push('  Fewer than two numerical columns available.');
  } else if (correlation.strongestPairs.length === 0) {
    lines.push('  No valid correlation pairs found (insufficient variance or paired observations).');
  } else {
    correlation.strongestPairs.slice(0, 15).forEach((p) => {
      lines.push(`  - ${p.colA} <-> ${p.colB}: r = ${p.r.toFixed(4)} (n = ${p.sampleSize})`);
    });
  }
  lines.push('');
  lines.push('========================================================================');

  return lines.join('\n');
}

export function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  try {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }, 250);
  } catch (err) {
    throw new Error(
      err instanceof Error ? `Download failed: ${err.message}` : 'Browser blocked the file download.'
    );
  }
}
