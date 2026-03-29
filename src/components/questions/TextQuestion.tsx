import type { QuestionProps } from './types';

const INPUT_TYPES: Record<string, string> = {
  integer: 'number',
  decimal: 'number',
  phone_number: 'tel',
  barcode: 'text',
  text: 'text',
};

export function TextQuestion({ question, value, onChange, error }: QuestionProps) {
  const inputType = INPUT_TYPES[question.type] ?? 'text';
  const step = question.type === 'decimal' ? 'any' : undefined;

  return (
    <div>
      <input
        type={inputType}
        step={step}
        value={typeof value === 'string' || typeof value === 'number' ? value : ''}
        onChange={(e) => {
          const raw = e.target.value;
          if (question.type === 'integer') {
            onChange(raw === '' ? '' : parseInt(raw, 10));
          } else if (question.type === 'decimal') {
            onChange(raw === '' ? '' : parseFloat(raw));
          } else {
            onChange(raw);
          }
        }}
        placeholder={question.hint ?? ''}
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
