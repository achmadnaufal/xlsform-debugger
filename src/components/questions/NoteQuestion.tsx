import type { QuestionProps } from './types';

export function NoteQuestion({ question }: QuestionProps) {
  return (
    <div className="rounded-md bg-blue-50 p-4 text-sm text-blue-900">
      {question.label}
      {question.hint && (
        <p className="mt-1 text-xs text-blue-700">{question.hint}</p>
      )}
    </div>
  );
}
