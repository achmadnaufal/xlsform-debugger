import { useState, useMemo } from 'react';
import type { ParsedForm, RawSheetData } from '../types/xlsform';

interface XLSFormSourceProps {
  readonly parsedForm: ParsedForm;
  readonly selectedQuestion: string | null;
}

type SheetName = 'survey' | 'choices' | 'settings';

const SHEET_TABS: readonly { readonly key: SheetName; readonly label: string }[] = [
  { key: 'survey', label: 'Survey' },
  { key: 'choices', label: 'Choices' },
  { key: 'settings', label: 'Settings' },
];

function buildFallbackSheetData(parsedForm: ParsedForm, sheet: SheetName): RawSheetData {
  if (sheet === 'survey') {
    const headers = ['type', 'name', 'label', 'hint', 'required', 'relevant', 'constraint', 'calculation', 'appearance', 'choice_filter', 'default'];
    const rows = parsedForm.questions.map((q) => {
      const row: Record<string, string> = {};
      for (const h of headers) {
        const val = q[h as keyof typeof q];
        if (val !== undefined && val !== null) row[h] = String(val);
        else row[h] = '';
      }
      return row;
    });
    return { headers, rows };
  }

  if (sheet === 'choices') {
    const headers = ['list_name', 'name', 'label'];
    const rows: Record<string, string>[] = [];
    for (const [listName, choices] of Object.entries(parsedForm.choices)) {
      for (const c of choices) {
        rows.push({ list_name: listName, name: c.name, label: c.label });
      }
    }
    return { headers, rows };
  }

  // settings
  const settings = parsedForm.settings;
  const headers = Object.keys(settings);
  const row: Record<string, string> = {};
  for (const [k, v] of Object.entries(settings)) {
    row[k] = String(v);
  }
  return { headers, rows: [row] };
}

export default function XLSFormSource({
  parsedForm,
  selectedQuestion,
}: XLSFormSourceProps) {
  const [activeSheet, setActiveSheet] = useState<SheetName>('survey');

  const sheetData: RawSheetData = useMemo(() => {
    if (parsedForm.rawSheets) {
      return parsedForm.rawSheets[activeSheet];
    }
    return buildFallbackSheetData(parsedForm, activeSheet);
  }, [parsedForm, activeSheet]);

  const selectedRowIndex = useMemo(() => {
    if (!selectedQuestion || activeSheet !== 'survey') return -1;
    return sheetData.rows.findIndex((row) => row['name'] === selectedQuestion);
  }, [selectedQuestion, activeSheet, sheetData.rows]);

  return (
    <div className="flex flex-col h-full">
      {/* Sheet selector tabs */}
      <div className="flex border-b border-gray-700 px-2">
        {SHEET_TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveSheet(tab.key)}
            className={`px-3 py-2 text-xs font-medium transition-colors ${
              activeSheet === tab.key
                ? 'text-blue-400 border-b-2 border-blue-400'
                : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Sheet table */}
      <div className="overflow-auto flex-1">
        <table className="w-full text-xs border-collapse">
          <thead className="sticky top-0 bg-gray-900 z-10">
            <tr>
              <th className="text-left py-2 px-2 text-gray-500 font-medium border-b border-gray-700 w-8">
                #
              </th>
              {sheetData.headers.map((header) => (
                <th
                  key={header}
                  className="text-left py-2 px-2 text-gray-400 font-medium border-b border-gray-700 whitespace-nowrap"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sheetData.rows.map((row, rowIdx) => {
              const isSelected = rowIdx === selectedRowIndex;
              return (
                <tr
                  key={rowIdx}
                  className={`border-b border-gray-800/50 ${
                    isSelected
                      ? 'bg-blue-900/30 ring-1 ring-blue-500/30'
                      : 'hover:bg-gray-800/30'
                  }`}
                >
                  <td className="py-1 px-2 text-gray-600 font-mono">
                    {rowIdx + 1}
                  </td>
                  {sheetData.headers.map((header) => (
                    <td
                      key={header}
                      className="py-1 px-2 font-mono text-gray-300 whitespace-nowrap max-w-64 truncate"
                      title={row[header] || ''}
                    >
                      {row[header] || ''}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>

        {sheetData.rows.length === 0 && (
          <div className="text-center text-gray-500 text-sm py-8">
            No data in this sheet
          </div>
        )}
      </div>
    </div>
  );
}
