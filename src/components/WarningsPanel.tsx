import { useMemo } from 'react';
import type { ParsedForm, XLSFormQuestion } from '../types/xlsform';
import { extractPulldataRefs, isLoaded } from '../utils/pulldataManager';

interface WarningsPanelProps {
  readonly parsedForm: ParsedForm;
}

export interface FormWarning {
  readonly questionName: string;
  readonly field: string;
  readonly message: string;
}

function getBaseType(type: string): string {
  return type.split(' ')[0];
}

function getChoiceListName(type: string): string | null {
  const parts = type.split(' ');
  if (parts.length >= 2 && (parts[0] === 'select_one' || parts[0] === 'select_multiple')) {
    return parts[1];
  }
  return null;
}

function extractVarRefs(expression: string): readonly string[] {
  const refs: string[] = [];
  const regex = /\$\{([^}]+)\}/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(expression)) !== null) {
    refs.push(match[1]);
  }
  return refs;
}

function checkUndefinedVars(
  expression: string,
  fieldName: string,
  question: XLSFormQuestion,
  allNames: ReadonlySet<string>,
): readonly FormWarning[] {
  const refs = extractVarRefs(expression);
  const warnings: FormWarning[] = [];

  for (const ref of refs) {
    if (!allNames.has(ref)) {
      warnings.push({
        questionName: question.name,
        field: fieldName,
        message: `References undefined variable \${${ref}}`,
      });
    }
  }

  return warnings;
}

export function scanWarnings(parsedForm: ParsedForm): readonly FormWarning[] {
  const warnings: FormWarning[] = [];
  const allNames = new Set(parsedForm.questions.map((q) => q.name));

  for (const question of parsedForm.questions) {
    // (a) relevant references undefined variable
    if (question.relevant) {
      warnings.push(
        ...checkUndefinedVars(question.relevant, 'relevant', question, allNames),
      );
    }

    // (b) constraint references undefined variable
    if (question.constraint) {
      warnings.push(
        ...checkUndefinedVars(question.constraint, 'constraint', question, allNames),
      );
    }

    // (c) select_one/select_multiple with no matching choices list
    const baseType = getBaseType(question.type);
    if (baseType === 'select_one' || baseType === 'select_multiple') {
      const listName = getChoiceListName(question.type);
      if (!listName) {
        warnings.push({
          questionName: question.name,
          field: 'type',
          message: `${baseType} missing choices list name`,
        });
      } else if (!parsedForm.choices[listName] || parsedForm.choices[listName].length === 0) {
        warnings.push({
          questionName: question.name,
          field: 'type',
          message: `Choices list "${listName}" not found or empty`,
        });
      }
    }

    // (d) calculate with empty formula
    if (baseType === 'calculate' && !question.calculation) {
      warnings.push({
        questionName: question.name,
        field: 'calculation',
        message: 'Calculate question has no formula',
      });
    }

    // (e) required field with no label
    const isRequired = question.required === 'yes' || question.required === 'true';
    if (isRequired && !question.label) {
      warnings.push({
        questionName: question.name,
        field: 'label',
        message: 'Required field has no label',
      });
    }
  }

  // (f) pulldata references with missing CSV files
  const pulldataRefs = extractPulldataRefs(parsedForm.questions);
  const checkedFiles = new Set<string>();
  for (const ref of pulldataRefs) {
    if (checkedFiles.has(ref.filename)) continue;
    if (!isLoaded(ref.filename)) {
      checkedFiles.add(ref.filename);
      warnings.push({
        questionName: ref.questionName,
        field: 'pulldata',
        message: `pulldata references file '${ref.filename}' but it hasn't been uploaded`,
      });
    }
  }

  return warnings;
}

const SEVERITY_ICON: Record<string, string> = {
  relevant: '⚡',
  constraint: '⚡',
  type: '⚠',
  calculation: '⚠',
  label: '⚠',
  pulldata: '📂',
};

export default function WarningsPanel({ parsedForm }: WarningsPanelProps) {
  const warnings = useMemo(() => scanWarnings(parsedForm), [parsedForm]);

  if (warnings.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-500 text-sm gap-2 py-12">
        <span className="text-2xl">✓</span>
        <span>No warnings found</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-gray-700 text-xs text-gray-400">
        {warnings.length} warning{warnings.length !== 1 ? 's' : ''} found
      </div>

      <div className="overflow-y-auto flex-1">
        <table className="w-full text-sm border-collapse">
          <thead className="sticky top-0 bg-gray-900 z-10">
            <tr className="border-b border-gray-700">
              <th className="text-left py-2 px-3 text-gray-400 font-medium w-8" />
              <th className="text-left py-2 px-3 text-gray-400 font-medium">
                Question
              </th>
              <th className="text-left py-2 px-3 text-gray-400 font-medium">
                Issue
              </th>
            </tr>
          </thead>
          <tbody>
            {warnings.map((w, i) => (
              <tr
                key={`${w.questionName}-${w.field}-${i}`}
                className="border-b border-gray-800 hover:bg-gray-800/50"
              >
                <td className="py-1.5 px-3 text-center">
                  {SEVERITY_ICON[w.field] ?? '⚠'}
                </td>
                <td className="py-1.5 px-3 font-mono text-xs text-yellow-300">
                  {w.questionName}
                </td>
                <td className="py-1.5 px-3 text-xs text-gray-300">
                  {w.message}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
