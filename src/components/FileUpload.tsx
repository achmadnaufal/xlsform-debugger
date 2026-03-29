import { useState, useCallback, useRef } from "react";
import { parseXLSForm } from "../utils/xlsformParser";
import type { ParsedForm } from "../types/xlsform";

interface FileUploadProps {
  readonly onParsed: (form: ParsedForm, fileName: string) => void;
}

interface UploadState {
  readonly status: "idle" | "parsing" | "success" | "error";
  readonly fileName?: string;
  readonly questionCount?: number;
  readonly errorMessage?: string;
}

const INITIAL_STATE: UploadState = { status: "idle" };

const ACCEPTED_EXTENSIONS = [".xlsx", ".xls"];

function isValidFile(file: File): boolean {
  return ACCEPTED_EXTENSIONS.some((ext) =>
    file.name.toLowerCase().endsWith(ext)
  );
}

export function FileUpload({ onParsed }: FileUploadProps) {
  const [state, setState] = useState<UploadState>(INITIAL_STATE);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback(
    async (file: File) => {
      if (!isValidFile(file)) {
        setState({
          status: "error",
          errorMessage: `Invalid file type. Please upload an .xlsx or .xls file. Got: "${file.name}"`,
        });
        return;
      }

      setState({ status: "parsing", fileName: file.name });

      try {
        const buffer = await file.arrayBuffer();
        const parsed = parseXLSForm(buffer);

        setState({
          status: "success",
          fileName: file.name,
          questionCount: parsed.questions.length,
        });

        onParsed(parsed, file.name);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to parse XLSForm";
        setState({
          status: "error",
          fileName: file.name,
          errorMessage: message,
        });
      }
    },
    [onParsed]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);

      const file = e.dataTransfer.files[0];
      if (file) {
        processFile(file);
      }
    },
    [processFile]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        processFile(file);
      }
    },
    [processFile]
  );

  const handleClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  return (
    <div className="w-full max-w-xl mx-auto">
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={handleClick}
        className={`
          border-2 border-dashed rounded-xl p-12 text-center cursor-pointer
          transition-colors duration-200
          ${
            isDragging
              ? "border-blue-500 bg-blue-50"
              : "border-gray-300 hover:border-blue-400 hover:bg-gray-50"
          }
        `}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls"
          onChange={handleFileChange}
          className="hidden"
        />

        <div className="mb-4">
          <svg
            className="mx-auto h-12 w-12 text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
            />
          </svg>
        </div>

        <p className="text-lg font-medium text-gray-700">
          Drop your XLSForm here
        </p>
        <p className="mt-1 text-sm text-gray-500">
          or click to browse (.xlsx, .xls)
        </p>
      </div>

      {state.status === "parsing" && (
        <div className="mt-4 p-3 bg-blue-50 rounded-lg text-blue-700 text-sm">
          Parsing {state.fileName}...
        </div>
      )}

      {state.status === "success" && (
        <div className="mt-4 p-3 bg-green-50 rounded-lg text-green-700 text-sm">
          Loaded <span className="font-semibold">{state.questionCount}</span>{" "}
          questions from{" "}
          <span className="font-semibold">{state.fileName}</span>
        </div>
      )}

      {state.status === "error" && (
        <div className="mt-4 p-3 bg-red-50 rounded-lg text-red-700 text-sm">
          <p className="font-semibold">Error</p>
          <p className="mt-1">{state.errorMessage}</p>
        </div>
      )}
    </div>
  );
}
