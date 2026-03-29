import type { QuestionProps } from './types';

const INPUT_TYPES: Record<string, string> = {
  date: 'date',
  time: 'time',
  datetime: 'datetime-local',
};

export function DateQuestion({ question, value, onChange, error }: QuestionProps) {
  const inputType = INPUT_TYPES[question.type] ?? 'date';

  return (
    <div>
      <input
        type={inputType}
        value={typeof value === 'string' ? value : ''}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
          error ? 'border-red-500' : 'border-gray-300'
        }`}
      />
      {question.hint && (
        <p className="mt-1 text-xs text-gray-500">{question.hint}</p>
      )}
    </div>
  );
}
