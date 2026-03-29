import { useState, useCallback } from "react";
import { FileUpload } from "./components/FileUpload";
import { FormRenderer } from "./components/FormRenderer";
import DebugPanel from "./components/DebugPanel";
import QuestionSidebar from "./components/QuestionSidebar";
import { exportAsJSON, exportAsCSV } from "./utils/exportUtils";
import type { ParsedForm } from "./types/xlsform";

declare global {
  interface Window {
    __xlsformData?: ParsedForm;
  }
}

function App() {
  const [parsedForm, setParsedForm] = useState<ParsedForm | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const [formValues, setFormValues] = useState<Record<string, unknown>>({});
  const [selectedQuestion, setSelectedQuestion] = useState<string | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const handleParsed = useCallback((form: ParsedForm, name: string) => {
    window.__xlsformData = form;
    setParsedForm(form);
    setFileName(name);
    setFormValues({});
    setSelectedQuestion(null);
  }, []);

  const handleReset = useCallback(() => {
    window.__xlsformData = undefined;
    setParsedForm(null);
    setFileName("");
    setFormValues({});
    setSelectedQuestion(null);
  }, []);

  const handleValueChange = useCallback(
    (name: string, value: unknown) => {
      setFormValues((prev) => ({ ...prev, [name]: value }));
    },
    [],
  );

  const handleQuestionSelect = useCallback((name: string) => {
    setSelectedQuestion(name);
  }, []);

  const handleToggleSidebar = useCallback(() => {
    setSidebarCollapsed((prev) => !prev);
  }, []);

  const handleExportJSON = useCallback(() => {
    exportAsJSON(formValues, fileName);
    setExportOpen(false);
  }, [formValues, fileName]);

  const handleExportCSV = useCallback(() => {
    exportAsCSV(formValues, fileName);
    setExportOpen(false);
  }, [formValues, fileName]);

  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <header className="shrink-0 border-b border-gray-200 bg-white px-6 py-3 flex items-center gap-4">
        <h1 className="text-xl font-bold text-gray-900">XLSForm Debugger</h1>
        {parsedForm && (
          <>
            <span className="text-sm text-gray-500">
              {fileName} — {parsedForm.questions.length} questions
            </span>
            <div className="ml-auto relative">
              <button
                onClick={() => setExportOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="shrink-0">
                  <path d="M8 2v8m0 0l-3-3m3 3l3-3M3 12v1a1 1 0 001 1h8a1 1 0 001-1v-1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Export
              </button>
              {exportOpen && (
                <div className="absolute right-0 mt-1 w-44 rounded-md border border-gray-200 bg-white shadow-lg z-50">
                  <button
                    onClick={handleExportJSON}
                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                  >
                    Export Answers (JSON)
                  </button>
                  <button
                    onClick={handleExportCSV}
                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 border-t border-gray-100"
                  >
                    Export Answers (CSV)
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </header>

      {!parsedForm && (
        <main className="flex flex-1 items-center justify-center">
          <FileUpload onParsed={handleParsed} />
        </main>
      )}

      {parsedForm && (
        <div className="flex flex-1 overflow-hidden">
          {/* Left: Question Sidebar — 220px */}
          <QuestionSidebar
            parsedForm={parsedForm}
            formValues={formValues}
            selectedQuestion={selectedQuestion}
            onQuestionSelect={handleQuestionSelect}
            collapsed={sidebarCollapsed}
            onToggle={handleToggleSidebar}
          />

          {/* Center: Form Renderer — 55% of remaining */}
          <div className="overflow-y-auto border-r border-gray-200 bg-white p-6" style={{ flex: '55 1 0%' }}>
            <div className="mb-4 flex items-center justify-end">
              <button
                onClick={handleReset}
                className="text-sm text-blue-600 hover:text-blue-800 underline"
              >
                Load different file
              </button>
            </div>
            <FormRenderer
              parsedForm={parsedForm}
              formValues={formValues}
              onValueChange={handleValueChange}
              selectedQuestion={selectedQuestion}
              onQuestionSelect={handleQuestionSelect}
            />
          </div>

          {/* Right: Debug Panel — 35% of remaining */}
          <div className="overflow-hidden" style={{ flex: '35 1 0%' }}>
            <DebugPanel
              parsedForm={parsedForm}
              formValues={formValues}
              selectedQuestion={selectedQuestion}
              onQuestionSelect={handleQuestionSelect}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
