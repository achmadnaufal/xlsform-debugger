import type { QuestionProps } from './types';
import type { XLSFormChoice } from '../../types/xlsform';

function getListName(question: { readonly type: string }): string {
  const parts = question.type.split(' ');
  return parts.length > 1 ? parts[1] : '';
}

export function SelectQuestion({ question, value, onChange, error, parsedForm }: QuestionProps) {
  const listName = getListName(question);
  const choices: readonly XLSFormChoice[] = parsedForm.choices[listName] ?? [];
  const isMultiple = question.type.startsWith('select_multiple');
  const isMinimal = question.appearance === 'minimal';

  if (isMinimal) {
    return (
      <div>
        <MinimalSelect
          choices={choices}
          value={value}
          onChange={onChange}
          isMultiple={isMultiple}
          error={error}
        />
        {question.hint && (
          <p className="mt-1 text-xs text-gray-500">{question.hint}</p>
        )}
      </div>
    );
  }

  if (isMultiple) {
    return (
      <div>
        <CheckboxGroup choices={choices} value={value} onChange={onChange} error={error} />
        {question.hint && (
          <p className="mt-1 text-xs text-gray-500">{question.hint}</p>
        )}
      </div>
    );
  }

  return (
    <div>
      <RadioGroup choices={choices} value={value} onChange={onChange} error={error} />
      {question.hint && (
        <p className="mt-1 text-xs text-gray-500">{question.hint}</p>
      )}
    </div>
  );
}

function MinimalSelect({
  choices,
  value,
  onChange,
  isMultiple,
  error,
}: {
  readonly choices: readonly XLSFormChoice[];
  readonly value: unknown;
  readonly onChange: (value: unknown) => void;
  readonly isMultiple: boolean;
  readonly error?: string;
}) {
  const selectedValues = isMultiple
    ? (Array.isArray(value) ? value as readonly string[] : [])
    : [];
  const selectedSingle = typeof value === 'string' ? value : '';

  if (isMultiple) {
    return (
      <select
        multiple
        value={[...selectedValues]}
        onChange={(e) => {
          const selected = Array.from(e.target.selectedOptions, (opt) => opt.value);
          onChange(selected);
        }}
        className={`w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
          error ? 'border-red-500' : 'border-gray-300'
        }`}
      >
        {choices.map((choice) => (
          <option key={choice.name} value={choice.name}>
            {choice.label}
          </option>
        ))}
      </select>
    );
  }

  return (
    <select
      value={selectedSingle}
      onChange={(e) => onChange(e.target.value)}
      className={`w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
        error ? 'border-red-500' : 'border-gray-300'
      }`}
    >
      <option value="">— Select —</option>
      {choices.map((choice) => (
        <option key={choice.name} value={choice.name}>
          {choice.label}
        </option>
      ))}
    </select>
  );
}

function RadioGroup({
  choices,
  value,
  onChange,
  error,
}: {
  readonly choices: readonly XLSFormChoice[];
  readonly value: unknown;
  readonly onChange: (value: unknown) => void;
  readonly error?: string;
}) {
  const selected = typeof value === 'string' ? value : '';

  return (
    <div className={`space-y-2 rounded-md border p-3 ${error ? 'border-red-500' : 'border-gray-200'}`}>
      {choices.map((choice) => (
        <label
          key={choice.name}
          className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-1.5 hover:bg-gray-50"
        >
          <span
            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
              selected === choice.name
                ? 'border-blue-500 bg-blue-500'
                : 'border-gray-400'
            }`}
          >
            {selected === choice.name && (
              <span className="h-2 w-2 rounded-full bg-white" />
            )}
          </span>
          <input
            type="radio"
            className="sr-only"
            checked={selected === choice.name}
            onChange={() => onChange(choice.name)}
          />
          <span className="text-sm">{choice.label}</span>
        </label>
      ))}
    </div>
  );
}

function CheckboxGroup({
  choices,
  value,
  onChange,
  error,
}: {
  readonly choices: readonly XLSFormChoice[];
  readonly value: unknown;
  readonly onChange: (value: unknown) => void;
  readonly error?: string;
}) {
  const selected: readonly string[] = Array.isArray(value) ? value : [];

  const toggleChoice = (choiceName: string) => {
    if (selected.includes(choiceName)) {
      onChange(selected.filter((v) => v !== choiceName));
    } else {
      onChange([...selected, choiceName]);
    }
  };

  return (
    <div className={`space-y-2 rounded-md border p-3 ${error ? 'border-red-500' : 'border-gray-200'}`}>
      {choices.map((choice) => {
        const isChecked = selected.includes(choice.name);
        return (
          <label
            key={choice.name}
            className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-1.5 hover:bg-gray-50"
          >
            <span
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 ${
                isChecked
                  ? 'border-blue-500 bg-blue-500'
                  : 'border-gray-400'
              }`}
            >
              {isChecked && (
                <svg className="h-3 w-3 text-white" viewBox="0 0 12 12" fill="none">
                  <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </span>
            <input
              type="checkbox"
              className="sr-only"
              checked={isChecked}
              onChange={() => toggleChoice(choice.name)}
            />
            <span className="text-sm">{choice.label}</span>
          </label>
        );
      })}
    </div>
  );
}
