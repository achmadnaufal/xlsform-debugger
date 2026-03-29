import { useMemo } from 'react';
import type { ParsedForm, XLSFormQuestion } from '../types/xlsform';
import { INSPECTOR_FIELDS } from '../types/xlsform';
import {
  evaluateRelevant,
  evaluateConstraint,
} from '../utils/expressionEvaluator';
import {
  buildDependencyMap,
  getDependents,
  getDependencies,
} from '../utils/dependencyAnalyzer';
import type { DependentInfo } from '../utils/dependencyAnalyzer';

interface QuestionInspectorProps {
  readonly parsedForm: ParsedForm;
  readonly formValues: Record<string, unknown>;
  readonly selectedQuestion: string | null;
  readonly onQuestionSelect: (name: string) => void;
}

const HIGHLIGHTED_FIELDS = new Set(['relevant', 'constraint']);

function getSelectedQuestion(
  parsedForm: ParsedForm,
  name: string,
): XLSFormQuestion | undefined {
  return parsedForm.questions.find((q) => q.name === name);
}

function getFilteredChoices(
  parsedForm: ParsedForm,
  question: XLSFormQuestion,
  formValues: Record<string, unknown>,
): readonly { readonly name: string; readonly label: string }[] {
  const listName = question.type.replace(/^select_one\s+|^select_multiple\s+/, '');
  const allChoices = parsedForm.choices[listName];
  if (!allChoices) return [];

  if (!question.choice_filter) return allChoices;

  return allChoices.filter((choice) => {
    try {
      const filterExpr = question.choice_filter!
        .replace(/name/g, JSON.stringify(choice.name))
        .replace(/label/g, JSON.stringify(choice.label));
      const prepared = filterExpr
        .replace(/\$\{([^}]+)\}/g, (_m, v: string) => {
          const val = formValues[v] ?? '';
          return typeof val === 'string' ? JSON.stringify(val) : String(val);
        })
        .replace(/\band\b/g, '&&')
        .replace(/\bor\b/g, '||')
        .replace(/(?<![!<>=])=(?!=)/g, '==');
      // eslint-disable-next-line no-new-func
      return Boolean(new Function(`return (${prepared})`)());
    } catch {
      return true;
    }
  });
}

function isQuestionHidden(
  questionName: string,
  parsedForm: ParsedForm,
  formValues: Record<string, unknown>,
): boolean {
  const q = parsedForm.questions.find((q) => q.name === questionName);
  if (!q?.relevant) return false;
  return !evaluateRelevant(q.relevant, formValues);
}

function DependencyChip({
  name,
  fieldLabel,
  isHidden,
  onClick,
}: {
  readonly name: string;
  readonly fieldLabel?: string;
  readonly isHidden: boolean;
  readonly onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-mono transition-colors ${
        isHidden
          ? 'bg-orange-900/40 text-orange-300 hover:bg-orange-900/60'
          : 'bg-gray-700 text-gray-200 hover:bg-gray-600'
      }`}
      title={isHidden ? `${name} is currently hidden` : name}
    >
      {name}
      {fieldLabel && (
        <span className="text-gray-400 font-sans">({fieldLabel})</span>
      )}
      {isHidden && <span className="text-orange-400 ml-0.5">!</span>}
    </button>
  );
}

export default function QuestionInspector({
  parsedForm,
  formValues,
  selectedQuestion,
  onQuestionSelect,
}: QuestionInspectorProps) {
  const dependencyMap = useMemo(
    () => buildDependencyMap(parsedForm.questions),
    [parsedForm.questions],
  );

  if (!selectedQuestion) {
    return (
      <div className="flex items-center justify-center h-full text-gray-400 text-sm italic p-8">
        Click a question in the form to inspect it
      </div>
    );
  }

  const question = getSelectedQuestion(parsedForm, selectedQuestion);
  if (!question) {
    return (
      <div className="p-4 text-red-400 text-sm">
        Question "{selectedQuestion}" not found
      </div>
    );
  }

  const currentValue = formValues[selectedQuestion];
  const isRelevant = question.relevant
    ? evaluateRelevant(question.relevant, formValues)
    : true;
  const constraintPasses = question.constraint
    ? evaluateConstraint(question.constraint, currentValue, formValues)
    : true;

  const isSelectType =
    question.type.startsWith('select_one') ||
    question.type.startsWith('select_multiple');
  const filteredChoices = isSelectType
    ? getFilteredChoices(parsedForm, question, formValues)
    : [];

  const deps = getDependencies(selectedQuestion, dependencyMap);
  const dependents = getDependents(selectedQuestion, dependencyMap);

  return (
    <div className="overflow-y-auto p-4 space-y-4">
      {/* Raw field data table */}
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="border-b border-gray-700">
            <th className="text-left py-1.5 px-2 text-gray-400 font-medium w-40">
              Field
            </th>
            <th className="text-left py-1.5 px-2 text-gray-400 font-medium">
              Value
            </th>
          </tr>
        </thead>
        <tbody>
          {INSPECTOR_FIELDS.filter((field) => {
            const val = question[field];
            return val !== undefined && val !== '' && val !== null;
          }).map((field) => (
            <tr
              key={field}
              className={`border-b border-gray-800 ${
                HIGHLIGHTED_FIELDS.has(field)
                  ? 'bg-yellow-900/20'
                  : ''
              }`}
            >
              <td className="py-1.5 px-2 text-gray-300 font-medium">
                {field}
              </td>
              <td className="py-1.5 px-2 font-mono text-xs text-gray-100 break-all">
                {String(question[field])}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Evaluated results */}
      <div className="space-y-2">
        <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
          Evaluated Results
        </h4>

        {question.relevant && (
          <div className="bg-gray-800 rounded p-3 text-sm">
            <div className="text-gray-400 text-xs mb-1">relevant</div>
            <code className="text-xs text-gray-200 block mb-2 break-all">
              {question.relevant}
            </code>
            <span
              className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded ${
                isRelevant
                  ? 'bg-green-900/40 text-green-300'
                  : 'bg-red-900/40 text-red-300'
              }`}
            >
              {isRelevant ? '✅ visible' : '🚫 hidden'}
            </span>
          </div>
        )}

        {question.constraint && (
          <div className="bg-gray-800 rounded p-3 text-sm">
            <div className="text-gray-400 text-xs mb-1">constraint</div>
            <code className="text-xs text-gray-200 block mb-2 break-all">
              {question.constraint}
            </code>
            <span
              className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded ${
                constraintPasses
                  ? 'bg-green-900/40 text-green-300'
                  : 'bg-red-900/40 text-red-300'
              }`}
            >
              {constraintPasses ? '✅ passes' : '❌ fails'}
            </span>
          </div>
        )}
      </div>

      {/* Dependencies: what this question depends on */}
      <div className="space-y-2">
        <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
          This question depends on:
        </h4>
        {deps.length === 0 ? (
          <p className="text-xs text-gray-500 italic">No dependencies</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {deps.map((dep) => (
              <DependencyChip
                key={dep}
                name={dep}
                isHidden={isQuestionHidden(dep, parsedForm, formValues)}
                onClick={() => onQuestionSelect(dep)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Dependents: what references this question */}
      <div className="space-y-2">
        <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
          Referenced by:
        </h4>
        {dependents.length === 0 ? (
          <p className="text-xs text-gray-500 italic">
            Not referenced by any other question
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {dependents.map((dep: DependentInfo) => (
              <DependencyChip
                key={`${dep.questionName}-${dep.field}`}
                name={dep.questionName}
                fieldLabel={dep.field}
                isHidden={isQuestionHidden(dep.questionName, parsedForm, formValues)}
                onClick={() => onQuestionSelect(dep.questionName)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Available choices */}
      {isSelectType && filteredChoices.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
            Available Choices
            {question.choice_filter && (
              <span className="ml-2 text-yellow-400 font-normal normal-case">
                (filtered)
              </span>
            )}
          </h4>
          <div className="bg-gray-800 rounded p-2">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-gray-700">
                  <th className="text-left py-1 px-2 text-gray-400">Name</th>
                  <th className="text-left py-1 px-2 text-gray-400">Label</th>
                </tr>
              </thead>
              <tbody>
                {filteredChoices.map((choice) => (
                  <tr key={choice.name} className="border-b border-gray-800/50">
                    <td className="py-1 px-2 font-mono text-gray-200">
                      {choice.name}
                    </td>
                    <td className="py-1 px-2 text-gray-300">{choice.label}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
