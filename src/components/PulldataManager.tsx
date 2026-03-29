import { useMemo, useCallback, useSyncExternalStore } from 'react';
import type { ParsedForm } from '../types/xlsform';
import {
  extractPulldataRefs,
  getUniqueFilenames,
  loadCSV,
  getFileInfo,
  subscribe,
  getStore,
} from '../utils/pulldataManager';
import type { PulldataFileInfo, PulldataReference } from '../utils/pulldataManager';

interface PulldataManagerProps {
  readonly parsedForm: ParsedForm;
}

function FileRow({
  filename,
  references,
  fileInfo,
  onUpload,
}: {
  readonly filename: string;
  readonly references: readonly PulldataReference[];
  readonly fileInfo: PulldataFileInfo | null;
  readonly onUpload: (filename: string, text: string) => void;
}) {
  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          onUpload(filename, reader.result);
        }
      };
      reader.readAsText(file);
      // Reset input so the same file can be re-uploaded
      e.target.value = '';
    },
    [filename, onUpload],
  );

  return (
    <div className="bg-gray-800 rounded p-3 space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center text-xs font-medium px-1.5 py-0.5 rounded ${
              fileInfo
                ? 'bg-green-900/40 text-green-300'
                : 'bg-yellow-900/40 text-yellow-300'
            }`}
          >
            {fileInfo ? '✅' : '⚠️'}
          </span>
          <span className="font-mono text-sm text-gray-100">{filename}</span>
        </div>
        <label className="cursor-pointer inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-blue-600 text-white hover:bg-blue-500 transition-colors">
          {fileInfo ? 'Replace' : 'Upload'}
          <input
            type="file"
            accept=".csv"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>
      </div>

      {fileInfo && (
        <div className="text-xs text-gray-400 space-y-1">
          <div>{fileInfo.rowCount} rows loaded</div>
          <div>
            Columns: {fileInfo.columns.join(', ')}
          </div>
        </div>
      )}

      <div className="text-xs text-gray-500">
        Referenced by:{' '}
        {references.map((ref, i) => (
          <span key={`${ref.questionName}-${ref.field}-${i}`}>
            {i > 0 && ', '}
            <span className="text-gray-300">{ref.questionName}</span>
            <span className="text-gray-500"> ({ref.field})</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export default function PulldataManager({ parsedForm }: PulldataManagerProps) {
  // Subscribe to store changes for reactivity
  const storeSnapshot = useSyncExternalStore(subscribe, getStore);

  const pulldataRefs = useMemo(
    () => extractPulldataRefs(parsedForm.questions),
    [parsedForm.questions],
  );

  const uniqueFilenames = useMemo(
    () => getUniqueFilenames(pulldataRefs),
    [pulldataRefs],
  );

  const handleUpload = useCallback((filename: string, text: string) => {
    loadCSV(filename, text);
  }, []);

  if (pulldataRefs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-500 text-sm gap-2 py-12">
        <span className="text-2xl">📂</span>
        <span>No pulldata() references found in this form</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-gray-700 text-xs text-gray-400">
        {uniqueFilenames.length} external data file{uniqueFilenames.length !== 1 ? 's' : ''} referenced
      </div>

      <div className="overflow-y-auto flex-1 p-3 space-y-3">
        {uniqueFilenames.map((filename) => {
          const refs = pulldataRefs.filter((r) => r.filename === filename);
          // Access storeSnapshot to ensure reactivity on load
          const fileInfo = filename in storeSnapshot ? getFileInfo(filename) : null;
          return (
            <FileRow
              key={filename}
              filename={filename}
              references={refs}
              fileInfo={fileInfo}
              onUpload={handleUpload}
            />
          );
        })}
      </div>
    </div>
  );
}
