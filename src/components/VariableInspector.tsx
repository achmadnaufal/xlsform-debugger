import { useState, useMemo } from 'react';
import type { ParsedForm, QuestionStatus } from '../types/xlsform';
import {
  evaluateRelevant,
  evaluateCalculation,
} from '../utils/expressionEvaluator';

interface VariableInspectorProps {
  readonly parsedForm: ParsedForm;
  readonly formValues: Record<string, unknown>;
  readonly onQuestionSelect: (name: string) => void;
}

interface VariableRow {
  readonly name: string;
  readonly type: string;
  readonly value: unknown;
  readonly status: QuestionStatus;
  readonly calculation?: string;
  readonly calculatedValue?: unknown;
}

const STATUS_STYLES: Record<QuestionStatus, { readonly bg: string; readonly text: string; readonly label: string }> = {
  answered: { bg: 'bg-green-900/40', text: 'text-green-300', label: 'answered' },
  empty: { bg: 'bg-gray-700/40', text: 'text-gray-400', label: 'empty' },
  hidden: { bg: 'bg-orange-900/40', text: 'text-orange-300', label: 'hidden' },
  calculated: { bg: 'bg-blue-900/40', text: 'text-blue-300', label: 'calculated' },
};

function getQuestionStatus(
  question: { readonly relevant?: string; readonly calculation?: string },
  value: unknown,
  formValues: Record<string, unknown>,
): QuestionStatus {
  if (question.relevant) {
    const isVisible = evaluateRelevant(question.relevant, formValues);
    if (!isVisible) return 'hidden';
  }

  if (question.calculation) return 'calculated';

  const hasValue =
    value !== undefined &&
    value !== null &&
    value !== '' &&
    !(Array.isArray(value) && value.length === 0);

  return hasValue ? 'answered' : 'empty';
}

function formatValue(value: unknown): string {
  if (value === undefined || value === null) return '';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

export default function VariableInspector({
  parsedForm,
  formValues,
  onQuestionSelect,
}: VariableInspectorProps) {
  const [searchTerm, setSearchTerm] = useState('');

  const variables: readonly VariableRow[] = useMemo(() => {
    return parsedForm.questions.map((q) => {
      const value = formValues[q.name];
      const status = getQuestionStatus(q, value, formValues);
      const calculatedValue = q.calculation
        ? evaluateCalculation(q.calculation, formValues)
        : undefined;

      return {
        name: q.name,
        type: q.type,
        value,
        status,
        calculation: q.calculation,
        calculatedValue,
      };
    });
  }, [parsedForm.questions, formValues]);

  const filtered = useMemo(() => {
    if (!searchTerm) return variables;
    const lower = searchTerm.toLowerCase();
    return variables.filter(
      (v) =>
        v.name.toLowerCase().includes(lower) ||
        v.type.toLowerCase().includes(lower) ||
        v.status.toLowerCase().includes(lower),
    );
  }, [variables, searchTerm]);

  return (
    <div className="flex flex-col h-full">
      {/* Search box */}
      <div className="p-3 border-b border-gray-700">
        <input
          type="text"
          placeholder="Filter variables..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-gray-800 text-gray-200 text-sm rounded px-3 py-1.5 border border-gray-600 focus:border-blue-500 focus:outline-none placeholder-gray-500"
        />
      </div>

      {/* Variable table */}
      <div className="overflow-y-auto flex-1">
        <table className="w-full text-sm border-collapse">
          <thead className="sticky top-0 bg-gray-900 z-10">
            <tr className="border-b border-gray-700">
              <th className="text-left py-2 px-3 text-gray-400 font-medium">
                Name
              </th>
              <th className="text-left py-2 px-3 text-gray-400 font-medium">
                Type
              </th>
              <th className="text-left py-2 px-3 text-gray-400 font-medium">
                Current Value
              </th>
              <th className="text-left py-2 px-3 text-gray-400 font-medium">
                Status
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((variable) => {
              const style = STATUS_STYLES[variable.status];
              return (
                <tr
                  key={variable.name}
                  className="border-b border-gray-800 hover:bg-gray-800/50 cursor-pointer transition-colors"
                  onClick={() => onQuestionSelect(variable.name)}
                >
                  <td className="py-1.5 px-3 font-mono text-xs text-gray-100">
                    {variable.name}
                  </td>
                  <td className="py-1.5 px-3 text-xs text-gray-300">
                    {variable.type}
                  </td>
                  <td className="py-1.5 px-3 font-mono text-xs text-gray-200 max-w-48 truncate">
                    {variable.status === 'calculated' && variable.calculation ? (
                      <span title={`Formula: ${variable.calculation}`}>
                        <span className="text-blue-400 mr-1">f(x)</span>
                        {formatValue(variable.calculatedValue)}
                      </span>
                    ) : (
                      formatValue(variable.value)
                    )}
                  </td>
                  <td className="py-1.5 px-3">
                    <span
                      className={`inline-block text-xs font-medium px-2 py-0.5 rounded ${style.bg} ${style.text}`}
                    >
                      {style.label}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {filtered.length === 0 && (
          <div className="text-center text-gray-500 text-sm py-8">
            No variables match "{searchTerm}"
          </div>
        )}
      </div>
    </div>
  );
}
