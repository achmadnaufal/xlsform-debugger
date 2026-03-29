import type { QuestionProps } from './types';

function parseParameters(params: string | undefined): Record<string, string> {
  if (!params) return {};
  const result: Record<string, string> = {};
  for (const pair of params.split(/\s+/)) {
    const [key, val] = pair.split('=');
    if (key && val) {
      result[key] = val;
    }
  }
  return result;
}

export function RangeQuestion({ question, value, onChange, error }: QuestionProps) {
  const params = parseParameters(question.parameters);
  const min = Number(params.start ?? 0);
  const max = Number(params.end ?? 100);
  const step = Number(params.step ?? 1);
  const current = typeof value === 'number' ? value : min;

  return (
    <div>
      <div className="flex items-center gap-4">
        <span className="text-xs text-gray-500">{min}</span>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={current}
          onChange={(e) => onChange(Number(e.target.value))}
          className={`h-2 flex-1 cursor-pointer appearance-none rounded-lg bg-gray-200 accent-blue-500 ${
            error ? 'accent-red-500' : ''
          }`}
        />
        <span className="text-xs text-gray-500">{max}</span>
      </div>
      <p className="mt-1 text-center text-sm font-medium">{current}</p>
      {question.hint && (
        <p className="mt-1 text-xs text-gray-500">{question.hint}</p>
      )}
    </div>
  );
}
