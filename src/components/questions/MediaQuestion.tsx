import { useState } from 'react';
import type { QuestionProps } from './types';

const ACCEPT_MAP: Record<string, string> = {
  image: 'image/*',
  audio: 'audio/*',
  video: 'video/*',
  file: '*/*',
};

export function MediaQuestion({ question, onChange, error }: QuestionProps) {
  const [filename, setFilename] = useState<string | null>(null);
  const accept = ACCEPT_MAP[question.type] ?? '*/*';

  return (
    <div>
      <label
        className={`flex cursor-pointer items-center gap-2 rounded-md border px-4 py-2 text-sm hover:bg-gray-50 ${
          error ? 'border-red-500' : 'border-gray-300'
        }`}
      >
        <svg className="h-4 w-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
        </svg>
        <span>{filename ?? `Choose ${question.type}…`}</span>
        <input
          type="file"
          accept={accept}
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              setFilename(file.name);
              onChange(file);
            }
          }}
        />
      </label>
      {filename && (
        <p className="mt-1 text-xs text-gray-600">Selected: {filename}</p>
      )}
      {question.hint && (
        <p className="mt-1 text-xs text-gray-500">{question.hint}</p>
      )}
    </div>
  );
}
