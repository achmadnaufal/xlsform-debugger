export interface XLSFormQuestion {
  readonly type: string;
  readonly name: string;
  readonly label: string;
  readonly hint?: string;
  readonly required?: string;
  readonly relevant?: string;
  readonly constraint?: string;
  readonly constraint_message?: string;
  readonly default?: string;
  readonly calculation?: string;
  readonly appearance?: string;
  readonly parameters?: string;
  readonly choice_filter?: string;
  readonly read_only?: string;
  readonly media?: string;
  readonly repeatCount?: string;
}

export interface XLSFormChoice {
  readonly list_name: string;
  readonly name: string;
  readonly label: string;
}

export interface XLSFormSettings {
  readonly form_title: string;
  readonly form_id: string;
  readonly version: string;
  readonly default_language: string;
}

export interface XLSFormData {
  readonly survey: readonly XLSFormQuestion[];
  readonly choices: readonly XLSFormChoice[];
  readonly settings: XLSFormSettings;
}

export interface GroupStructure {
  readonly type: "group" | "repeat";
  readonly name: string;
  readonly label: string;
  readonly children: readonly (XLSFormQuestion | GroupStructure)[];
  readonly relevant?: string;
  readonly repeatCount?: string;
}

// Raw sheet data for XLSForm Source viewer
export interface RawSheetData {
  readonly headers: readonly string[];
  readonly rows: readonly Record<string, string>[];
}

export interface ParsedForm {
  readonly questions: readonly XLSFormQuestion[];
  readonly choices: Readonly<Record<string, readonly XLSFormChoice[]>>;
  readonly settings: XLSFormSettings;
  readonly groups: readonly GroupStructure[];
  readonly rawSheets?: {
    readonly survey: RawSheetData;
    readonly choices: RawSheetData;
    readonly settings: RawSheetData;
  };
}

// UI types for Debug Panel
export type QuestionStatus = 'answered' | 'empty' | 'hidden' | 'calculated';

export const INSPECTOR_FIELDS = [
  'type',
  'name',
  'label',
  'hint',
  'required',
  'relevant',
  'constraint',
  'constraint_message',
  'calculation',
  'appearance',
  'choice_filter',
  'default',
] as const;

export type InspectorField = (typeof INSPECTOR_FIELDS)[number];
