import { useState, useCallback } from 'react';
import type { ParsedForm, XLSFormQuestion, GroupStructure } from '../types/xlsform';
import {
  TextQuestion,
  SelectQuestion,
  DateQuestion,
  NoteQuestion,
  GeopointQuestion,
  MediaQuestion,
  RangeQuestion,
  CalculateQuestion,
} from './questions';
import type { QuestionProps } from './questions/types';

interface FormRendererProps {
  readonly parsedForm: ParsedForm;
  readonly formValues: Record<string, unknown>;
  readonly onValueChange: (name: string, value: unknown) => void;
  readonly selectedQuestion: string | null;
  readonly onQuestionSelect: (name: string) => void;
}

interface ValidationError {
  readonly questionName: string;
  readonly message: string;
}

type FormItem = XLSFormQuestion | GroupStructure;

function isGroup(item: FormItem): item is GroupStructure {
  return 'children' in item;
}

const TEXT_TYPES = new Set(['text', 'integer', 'decimal', 'phone_number', 'barcode']);
const DATE_TYPES = new Set(['date', 'time', 'datetime']);
const GEO_TYPES = new Set(['geopoint', 'geotrace', 'geoshape']);
const MEDIA_TYPES = new Set(['image', 'audio', 'video', 'file']);

function getBaseType(type: string): string {
  return type.split(' ')[0];
}

function evaluateRelevant(
  expression: string | undefined,
  formValues: Record<string, unknown>,
): boolean {
  if (!expression) return true;

  try {
    const substituted = expression.replace(
      /\$\{([^}]+)\}/g,
      (_, varName: string) => {
        const val = formValues[varName];
        if (val === undefined || val === null || val === '') return "''";
        if (typeof val === 'string') return `'${val.replace(/'/g, "\\'")}'`;
        return String(val);
      },
    );

    const sanitized = substituted
      .replace(/\bselected\s*\(([^,]+),\s*'([^']+)'\)/g, (_, field, choice) => {
        return `(${field} === '${choice}' || (Array.isArray(${field}) && ${field}.includes('${choice}')))`;
      })
      .replace(/\b(and)\b/gi, '&&')
      .replace(/\b(or)\b/gi, '||')
      .replace(/!=/g, '!==')
      .replace(/([^!=<>])=([^=])/g, '$1===$2');

    return Boolean(new Function(`return (${sanitized})`)()); // eslint-disable-line no-new-func
  } catch {
    return true;
  }
}

function isRequired(question: XLSFormQuestion): boolean {
  return question.required === 'yes' || question.required === 'true';
}

function getQuestionComponent(type: string): React.ComponentType<QuestionProps> | null {
  const base = getBaseType(type);
  if (TEXT_TYPES.has(base)) return TextQuestion;
  if (base === 'select_one' || base === 'select_multiple') return SelectQuestion;
  if (DATE_TYPES.has(base)) return DateQuestion;
  if (base === 'note') return NoteQuestion;
  if (GEO_TYPES.has(base)) return GeopointQuestion;
  if (MEDIA_TYPES.has(base)) return MediaQuestion;
  if (base === 'range') return RangeQuestion;
  if (base === 'calculate') return CalculateQuestion;
  return null;
}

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

function validateItems(
  items: readonly FormItem[],
  formValues: Record<string, unknown>,
): readonly ValidationError[] {
  const errors: ValidationError[] = [];

  for (const item of items) {
    if (isGroup(item)) {
      errors.push(...validateItems(item.children, formValues));
      continue;
    }

    if (!isRequired(item)) continue;
    if (!evaluateRelevant(item.relevant, formValues)) continue;

    const val = formValues[item.name];
    if (val === undefined || val === null || val === '' || (Array.isArray(val) && val.length === 0)) {
      errors.push({ questionName: item.name, message: 'This field is required' });
    }
  }

  return errors;
}

export function FormRenderer({
  parsedForm,
  formValues,
  onValueChange,
  selectedQuestion,
  onQuestionSelect,
}: FormRendererProps) {
  const [errors, setErrors] = useState<readonly ValidationError[]>([]);
  const errorMap = new Map(errors.map((e) => [e.questionName, e.message]));

  const items: readonly FormItem[] = parsedForm.groups.length > 0
    ? parsedForm.groups
    : parsedForm.questions;

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const validationErrors = validateItems(items, formValues);
      setErrors(validationErrors);
    },
    [items, formValues],
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {parsedForm.settings.form_title && (
        <h2 className="text-lg font-semibold text-gray-900">
          {parsedForm.settings.form_title}
        </h2>
      )}

      {items.map((item) => (
        <FormItemRenderer
          key={item.name}
          item={item}
          parsedForm={parsedForm}
          formValues={formValues}
          onValueChange={onValueChange}
          selectedQuestion={selectedQuestion}
          onQuestionSelect={onQuestionSelect}
          errorMap={errorMap}
        />
      ))}

      <button
        type="submit"
        className="rounded-md bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
      >
        Submit
      </button>
    </form>
  );
}

interface ItemRendererProps {
  readonly item: FormItem;
  readonly parsedForm: ParsedForm;
  readonly formValues: Record<string, unknown>;
  readonly onValueChange: (name: string, value: unknown) => void;
  readonly selectedQuestion: string | null;
  readonly onQuestionSelect: (name: string) => void;
  readonly errorMap: Map<string, string>;
}

function FormItemRenderer(props: ItemRendererProps) {
  const { item } = props;

  if (isGroup(item)) {
    return <GroupRenderer group={item} {...props} />;
  }

  return <QuestionRenderer question={item} {...props} />;
}

function GroupRenderer({
  group,
  parsedForm,
  formValues,
  onValueChange,
  selectedQuestion,
  onQuestionSelect,
  errorMap,
}: ItemRendererProps & { readonly group: GroupStructure }) {
  const isVisible = evaluateRelevant(group.relevant, formValues);

  if (group.type === 'repeat') {
    return (
      <RepeatRenderer
        group={group}
        parsedForm={parsedForm}
        formValues={formValues}
        onValueChange={onValueChange}
        selectedQuestion={selectedQuestion}
        onQuestionSelect={onQuestionSelect}
        errorMap={errorMap}
        isVisible={isVisible}
      />
    );
  }

  return (
    <div style={{ display: isVisible ? undefined : 'none' }}>
      <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
        {group.label && (
          <h3 className="mb-3 text-base font-semibold text-gray-800">{group.label}</h3>
        )}
        <div className="space-y-4">
          {group.children.map((child) => (
            <FormItemRenderer
              key={child.name}
              item={child}
              parsedForm={parsedForm}
              formValues={formValues}
              onValueChange={onValueChange}
              selectedQuestion={selectedQuestion}
              onQuestionSelect={onQuestionSelect}
              errorMap={errorMap}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function RepeatRenderer({
  group,
  parsedForm,
  formValues,
  onValueChange,
  selectedQuestion,
  onQuestionSelect,
  errorMap,
  isVisible,
}: {
  readonly group: GroupStructure;
  readonly parsedForm: ParsedForm;
  readonly formValues: Record<string, unknown>;
  readonly onValueChange: (name: string, value: unknown) => void;
  readonly selectedQuestion: string | null;
  readonly onQuestionSelect: (name: string) => void;
  readonly errorMap: Map<string, string>;
  readonly isVisible: boolean;
}) {
  const repeatKey = `__repeat_count_${group.name}`;
  const repeatCount = typeof formValues[repeatKey] === 'number'
    ? (formValues[repeatKey] as number)
    : 1;

  const handleAdd = () => onValueChange(repeatKey, repeatCount + 1);
  const handleRemove = () => {
    if (repeatCount > 1) onValueChange(repeatKey, repeatCount - 1);
  };

  return (
    <div style={{ display: isVisible ? undefined : 'none' }}>
      <div className="rounded-lg border-2 border-dashed border-gray-300 bg-gray-50/50 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-semibold text-gray-800">
            {group.label}
            <span className="ml-2 text-xs font-normal text-gray-500">(repeat)</span>
          </h3>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleRemove}
              disabled={repeatCount <= 1}
              className="rounded border border-gray-300 px-2 py-1 text-xs hover:bg-gray-100 disabled:opacity-40"
            >
              Remove
            </button>
            <button
              type="button"
              onClick={handleAdd}
              className="rounded border border-blue-300 bg-blue-50 px-2 py-1 text-xs text-blue-700 hover:bg-blue-100"
            >
              Add
            </button>
          </div>
        </div>

        {Array.from({ length: repeatCount }, (_, idx) => (
          <div key={idx} className="mb-4 rounded-md border border-gray-200 bg-white p-3 last:mb-0">
            <p className="mb-2 text-xs font-medium text-gray-400">#{idx + 1}</p>
            <div className="space-y-4">
              {group.children.map((child) => {
                const suffixed = isGroup(child)
                  ? child
                  : { ...child, name: `${child.name}_${idx}` };
                return (
                  <FormItemRenderer
                    key={`${child.name}_${idx}`}
                    item={suffixed}
                    parsedForm={parsedForm}
                    formValues={formValues}
                    onValueChange={onValueChange}
                    selectedQuestion={selectedQuestion}
                    onQuestionSelect={onQuestionSelect}
                    errorMap={errorMap}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function QuestionRenderer({
  question,
  parsedForm,
  formValues,
  onValueChange,
  selectedQuestion,
  onQuestionSelect,
  errorMap,
}: ItemRendererProps & { readonly question: XLSFormQuestion }) {
  const isVisible = evaluateRelevant(question.relevant, formValues);
  const isSelected = selectedQuestion === question.name;
  const error = errorMap.get(question.name);
  const baseType = getBaseType(question.type);
  const isCalculate = baseType === 'calculate';

  const enrichedQuestion = question.parameters
    ? { ...question, _parsedParameters: parseParameters(question.parameters) }
    : question;

  const Component = getQuestionComponent(question.type);
  if (!Component) return null;

  return (
    <div
      data-question={question.name}
      style={{ display: isVisible || isCalculate ? undefined : 'none' }}
      className={`rounded-md p-3 transition-colors ${
        isSelected ? 'border-l-4 border-l-blue-500 bg-blue-50/50' : ''
      } ${!isCalculate ? 'cursor-pointer' : ''}`}
      onClick={() => onQuestionSelect(question.name)}
    >
      {!isCalculate && (
        <label className="mb-1.5 block text-sm font-bold text-gray-900">
          {question.label}
          {isRequired(question) && <span className="ml-1 text-red-500">*</span>}
        </label>
      )}

      <Component
        question={enrichedQuestion}
        value={formValues[question.name]}
        onChange={(val) => onValueChange(question.name, val)}
        error={error}
        parsedForm={parsedForm}
      />

      {error && (
        <p className="mt-1 text-xs text-red-600">{error}</p>
      )}
    </div>
  );
}
