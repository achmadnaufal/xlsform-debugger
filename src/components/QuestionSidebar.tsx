import { useState, useMemo, useCallback } from 'react';
import type { ParsedForm, XLSFormQuestion, GroupStructure } from '../types/xlsform';
import { evaluateRelevant } from '../utils/expressionEvaluator';

interface QuestionSidebarProps {
  readonly parsedForm: ParsedForm;
  readonly formValues: Record<string, unknown>;
  readonly selectedQuestion: string | null;
  readonly onQuestionSelect: (name: string) => void;
  readonly collapsed: boolean;
  readonly onToggle: () => void;
}

type SidebarStatus = 'visible' | 'hidden' | 'answered' | 'error';

interface FlatQuestion {
  readonly name: string;
  readonly label: string;
  readonly type: string;
  readonly groupLabel: string | null;
  readonly status: SidebarStatus;
}

const TYPE_ICONS: Record<string, string> = {
  text: 'Aa',
  integer: '#',
  decimal: '#.',
  select_one: '◉',
  select_multiple: '☑',
  date: '📅',
  time: '⏱',
  datetime: '📅',
  note: '📝',
  calculate: 'fx',
  geopoint: '📍',
  image: '🖼',
  audio: '🔊',
  video: '🎬',
  file: '📎',
  range: '⟷',
  barcode: '▮▯',
  phone_number: '📞',
};

const STATUS_COLORS: Record<SidebarStatus, { readonly dot: string; readonly label: string }> = {
  visible: { dot: 'bg-gray-400', label: 'visible' },
  hidden: { dot: 'bg-orange-400', label: 'hidden' },
  answered: { dot: 'bg-green-400', label: 'answered' },
  error: { dot: 'bg-red-400', label: 'error' },
};

function getBaseType(type: string): string {
  return type.split(' ')[0];
}

function getStatus(
  question: XLSFormQuestion,
  formValues: Record<string, unknown>,
): SidebarStatus {
  if (question.relevant) {
    const isVisible = evaluateRelevant(question.relevant, formValues);
    if (!isVisible) return 'hidden';
  }

  const value = formValues[question.name];
  const hasValue =
    value !== undefined &&
    value !== null &&
    value !== '' &&
    !(Array.isArray(value) && value.length === 0);

  if (hasValue) return 'answered';

  const isRequired = question.required === 'yes' || question.required === 'true';
  if (isRequired && !hasValue) return 'error';

  return 'visible';
}

function flattenQuestions(
  items: readonly (XLSFormQuestion | GroupStructure)[],
  groupLabel: string | null,
  formValues: Record<string, unknown>,
): readonly FlatQuestion[] {
  const result: FlatQuestion[] = [];

  for (const item of items) {
    if ('children' in item) {
      result.push(
        ...flattenQuestions(item.children, item.label || item.name, formValues),
      );
    } else {
      result.push({
        name: item.name,
        label: item.label || item.name,
        type: item.type,
        groupLabel,
        status: getStatus(item, formValues),
      });
    }
  }

  return result;
}

export default function QuestionSidebar({
  parsedForm,
  formValues,
  selectedQuestion,
  onQuestionSelect,
  collapsed,
  onToggle,
}: QuestionSidebarProps) {
  const [searchTerm, setSearchTerm] = useState('');

  const items: readonly (XLSFormQuestion | GroupStructure)[] =
    parsedForm.groups.length > 0 ? parsedForm.groups : parsedForm.questions;

  const allQuestions = useMemo(
    () => flattenQuestions(items, null, formValues),
    [items, formValues],
  );

  const filtered = useMemo(() => {
    if (!searchTerm) return allQuestions;
    const lower = searchTerm.toLowerCase();
    return allQuestions.filter(
      (q) =>
        q.name.toLowerCase().includes(lower) ||
        q.label.toLowerCase().includes(lower),
    );
  }, [allQuestions, searchTerm]);

  const handleClick = useCallback(
    (name: string) => {
      onQuestionSelect(name);
      const el = document.querySelector(`[data-question="${name}"]`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    },
    [onQuestionSelect],
  );

  // Grouped display
  const grouped = useMemo(() => {
    const groups: { label: string | null; questions: readonly FlatQuestion[] }[] = [];
    let currentGroup: string | null | undefined = undefined;
    let currentQuestions: FlatQuestion[] = [];

    for (const q of filtered) {
      if (q.groupLabel !== currentGroup) {
        if (currentQuestions.length > 0) {
          groups.push({ label: currentGroup ?? null, questions: currentQuestions });
        }
        currentGroup = q.groupLabel;
        currentQuestions = [];
      }
      currentQuestions.push(q);
    }
    if (currentQuestions.length > 0) {
      groups.push({ label: currentGroup ?? null, questions: currentQuestions });
    }

    return groups;
  }, [filtered]);

  if (collapsed) {
    return (
      <div className="flex flex-col items-center py-3 bg-gray-50 border-r border-gray-200 w-10 shrink-0">
        <button
          onClick={onToggle}
          className="text-gray-400 hover:text-gray-600 p-1"
          title="Expand sidebar"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col bg-gray-50 border-r border-gray-200 shrink-0" style={{ width: 220 }}>
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-gray-200">
        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          Questions
        </span>
        <button
          onClick={onToggle}
          className="text-gray-400 hover:text-gray-600 p-0.5"
          title="Collapse sidebar"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M10 3l-5 5 5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      {/* Search */}
      <div className="px-2 py-2 border-b border-gray-200">
        <input
          type="text"
          placeholder="Search questions..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full text-xs rounded border border-gray-300 px-2 py-1 focus:border-blue-400 focus:outline-none placeholder-gray-400"
        />
      </div>

      {/* Question list */}
      <div className="flex-1 overflow-y-auto">
        {grouped.map((group, gi) => (
          <div key={gi}>
            {group.label && (
              <div className="px-3 py-1.5 text-[10px] font-semibold text-gray-400 uppercase tracking-wider bg-gray-100 sticky top-0 z-10">
                {group.label}
              </div>
            )}
            {group.questions.map((q) => {
              const baseType = getBaseType(q.type);
              const icon = TYPE_ICONS[baseType] ?? '?';
              const statusStyle = STATUS_COLORS[q.status];
              const isSelected = selectedQuestion === q.name;

              return (
                <button
                  key={q.name}
                  onClick={() => handleClick(q.name)}
                  className={`w-full text-left px-3 py-1.5 flex items-center gap-2 text-xs transition-colors hover:bg-gray-200/60 ${
                    isSelected ? 'bg-blue-50 border-l-2 border-l-blue-500' : ''
                  }`}
                  title={`${q.name} (${statusStyle.label})`}
                >
                  <span className="text-[10px] text-gray-400 w-4 text-center shrink-0 font-mono">
                    {icon}
                  </span>
                  <span className="truncate flex-1 text-gray-700">
                    {q.label}
                  </span>
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${statusStyle.dot}`}
                    title={statusStyle.label}
                  />
                </button>
              );
            })}
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="text-center text-gray-400 text-xs py-6">
            No questions match
          </div>
        )}
      </div>
    </div>
  );
}
