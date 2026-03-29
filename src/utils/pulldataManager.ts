import type { XLSFormQuestion } from '../types/xlsform';

export interface PulldataStore {
  readonly [filename: string]: readonly Record<string, string>[];
}

export interface PulldataFileInfo {
  readonly filename: string;
  readonly rowCount: number;
  readonly columns: readonly string[];
}

export interface PulldataReference {
  readonly filename: string;
  readonly questionName: string;
  readonly field: string;
  readonly expression: string;
}

let store: PulldataStore = {};
let listeners: Array<() => void> = [];

function notifyListeners(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function subscribe(listener: () => void): () => void {
  listeners = [...listeners, listener];
  return () => {
    listeners = listeners.filter((l) => l !== listener);
  };
}

export function getStore(): PulldataStore {
  return store;
}

export function parseCSV(csvText: string): readonly Record<string, string>[] {
  const lines = csvText.split(/\r?\n/).filter((line) => line.trim() !== '');
  if (lines.length < 2) return [];

  const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
  const rows: Record<string, string>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map((v) => v.trim().replace(/^"|"$/g, ''));
    const row: Record<string, string> = {};
    for (let j = 0; j < headers.length; j++) {
      row[headers[j]] = values[j] ?? '';
    }
    rows.push(row);
  }

  return rows;
}

export function loadCSV(filename: string, csvText: string): PulldataFileInfo {
  const rows = parseCSV(csvText);
  const columns = rows.length > 0 ? Object.keys(rows[0]) : [];

  store = { ...store, [filename]: rows };
  notifyListeners();

  return { filename, rowCount: rows.length, columns };
}

export function unloadCSV(filename: string): void {
  const { [filename]: _, ...rest } = store;
  store = rest;
  notifyListeners();
}

export function isLoaded(filename: string): boolean {
  return filename in store;
}

export function getFileInfo(filename: string): PulldataFileInfo | null {
  const rows = store[filename];
  if (!rows) return null;
  const columns = rows.length > 0 ? Object.keys(rows[0]) : [];
  return { filename, rowCount: rows.length, columns };
}

export function pulldata(
  filename: string,
  returnCol: string,
  matchCol: string,
  matchValue: string,
): string {
  const rows = store[filename];
  if (!rows) return '';

  const matchRow = rows.find((row) => row[matchCol] === matchValue);
  if (!matchRow) return '';

  return matchRow[returnCol] ?? '';
}

const EXPRESSION_FIELDS = ['relevant', 'constraint', 'calculation', 'choice_filter'] as const;

const PULLDATA_REGEX = /pulldata\s*\(\s*'([^']+)'/g;

export function extractPulldataRefs(
  questions: readonly XLSFormQuestion[],
): readonly PulldataReference[] {
  const refs: PulldataReference[] = [];

  for (const question of questions) {
    for (const field of EXPRESSION_FIELDS) {
      const expr = question[field];
      if (!expr) continue;

      const regex = new RegExp(PULLDATA_REGEX.source, 'g');
      let match: RegExpExecArray | null;
      while ((match = regex.exec(expr)) !== null) {
        refs.push({
          filename: match[1],
          questionName: question.name,
          field,
          expression: expr,
        });
      }
    }
  }

  return refs;
}

export function getUniqueFilenames(
  refs: readonly PulldataReference[],
): readonly string[] {
  return [...new Set(refs.map((r) => r.filename))];
}
