import type { QuestionProps } from './types';

export function CalculateQuestion({ question, value }: QuestionProps) {
  return (
    <div className="rounded-md border border-dashed border-gray-300 bg-gray-50 p-3">
      <div className="flex items-center gap-2">
        <span className="rounded bg-purple-100 px-1.5 py-0.5 text-xs font-medium text-purple-700">
          calculate
        </span>
        <span className="text-sm font-medium text-gray-700">{question.name}</span>
      </div>
      {question.calculation && (
        <p className="mt-1 font-mono text-xs text-gray-500">
          = {question.calculation}
        </p>
      )}
      <p className="mt-1 text-sm text-gray-900">
        Value: <span className="font-mono">{String(value ?? 'undefined')}</span>
      </p>
    </div>
  );
}
