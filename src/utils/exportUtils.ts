function formatValue(value: unknown): string {
  if (value === undefined || value === null) return '';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportAsJSON(formValues: Record<string, unknown>, filename: string): void {
  const json = JSON.stringify(formValues, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  downloadBlob(blob, filename.replace(/\.[^.]+$/, '') + '_answers.json');
}

function escapeCSV(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function exportAsCSV(formValues: Record<string, unknown>, filename: string): void {
  const entries = Object.entries(formValues).filter(
    ([key]) => !key.startsWith('__'),
  );

  if (entries.length === 0) return;

  const headers = entries.map(([key]) => escapeCSV(key)).join(',');
  const values = entries.map(([, val]) => escapeCSV(formatValue(val))).join(',');
  const csv = `${headers}\n${values}\n`;

  const blob = new Blob([csv], { type: 'text/csv' });
  downloadBlob(blob, filename.replace(/\.[^.]+$/, '') + '_answers.csv');
}
