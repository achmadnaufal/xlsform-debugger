import { useState, useMemo } from 'react';
import type { ParsedForm } from '../types/xlsform';
import QuestionInspector from './QuestionInspector';
import VariableInspector from './VariableInspector';
import XLSFormSource from './XLSFormSource';
import WarningsPanel, { scanWarnings } from './WarningsPanel';
import PulldataManager from './PulldataManager';

interface DebugPanelProps {
  readonly parsedForm: ParsedForm | null;
  readonly formValues: Record<string, unknown>;
  readonly selectedQuestion: string | null;
  readonly onQuestionSelect: (name: string) => void;
}

type TabId = 'inspector' | 'variables' | 'warnings' | 'source' | 'external';

interface TabDef {
  readonly id: TabId;
  readonly label: string;
}

const TABS: readonly TabDef[] = [
  { id: 'inspector', label: 'Question Inspector' },
  { id: 'variables', label: 'Variable Inspector' },
  { id: 'warnings', label: 'Warnings' },
  { id: 'external', label: 'External Data' },
  { id: 'source', label: 'XLSForm Source' },
];

export default function DebugPanel({
  parsedForm,
  formValues,
  selectedQuestion,
  onQuestionSelect,
}: DebugPanelProps) {
  const [activeTab, setActiveTab] = useState<TabId>('inspector');

  const warningCount = useMemo(
    () => (parsedForm ? scanWarnings(parsedForm).length : 0),
    [parsedForm],
  );

  if (!parsedForm) {
    return (
      <div className="flex items-center justify-center h-full text-gray-500 text-sm">
        Upload an XLSForm to start debugging
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-gray-900 text-gray-100">
      {/* Tab header */}
      <div className="flex border-b border-gray-700 bg-gray-900/80 shrink-0">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 text-sm font-medium transition-colors flex items-center gap-1.5 ${
              activeTab === tab.id
                ? 'text-blue-400 border-b-2 border-blue-400'
                : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            {tab.label}
            {tab.id === 'warnings' && warningCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold rounded-full bg-yellow-500 text-gray-900">
                {warningCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'inspector' && (
          <QuestionInspector
            parsedForm={parsedForm}
            formValues={formValues}
            selectedQuestion={selectedQuestion}
            onQuestionSelect={onQuestionSelect}
          />
        )}
        {activeTab === 'variables' && (
          <VariableInspector
            parsedForm={parsedForm}
            formValues={formValues}
            onQuestionSelect={onQuestionSelect}
          />
        )}
        {activeTab === 'warnings' && (
          <WarningsPanel parsedForm={parsedForm} />
        )}
        {activeTab === 'external' && (
          <PulldataManager parsedForm={parsedForm} />
        )}
        {activeTab === 'source' && (
          <XLSFormSource
            parsedForm={parsedForm}
            selectedQuestion={selectedQuestion}
          />
        )}
      </div>
    </div>
  );
}
