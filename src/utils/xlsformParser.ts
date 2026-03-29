import * as XLSX from "xlsx";
import type {
  XLSFormQuestion,
  XLSFormChoice,
  XLSFormSettings,
  ParsedForm,
  GroupStructure,
  RawSheetData,
} from "../types/xlsform";

type RawRow = Record<string, string | number | undefined>;

function findLabelColumn(headers: readonly string[]): string {
  const labelCol = headers.find((h) => h === "label");
  if (labelCol) return labelCol;

  const langLabel = headers.find((h) => h.startsWith("label::"));
  if (langLabel) return langLabel;

  return "label";
}

function findHintColumn(headers: readonly string[]): string | undefined {
  const hintCol = headers.find((h) => h === "hint");
  if (hintCol) return hintCol;

  const langHint = headers.find((h) => h.startsWith("hint::"));
  return langHint;
}

function findConstraintMessageColumn(
  headers: readonly string[]
): string | undefined {
  const col = headers.find((h) => h === "constraint_message");
  if (col) return col;

  return headers.find((h) => h.startsWith("constraint_message::"));
}

function str(value: string | number | undefined): string {
  if (value === undefined || value === null) return "";
  return String(value).trim();
}

function readSheet(
  workbook: XLSX.WorkBook,
  sheetName: string
): readonly RawRow[] {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) return [];

  const rows = XLSX.utils.sheet_to_json<RawRow>(sheet, { defval: "" });
  return rows;
}

function getHeaders(workbook: XLSX.WorkBook, sheetName: string): string[] {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) return [];

  const rows = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1 });
  if (rows.length === 0) return [];

  return (rows[0] as string[]).map((h) => String(h).trim());
}

function parseSurveyRow(
  row: RawRow,
  labelCol: string,
  hintCol: string | undefined,
  constraintMsgCol: string | undefined
): XLSFormQuestion {
  const rawType = str(row["type"]);

  return {
    type: rawType,
    name: str(row["name"]),
    label: str(row[labelCol]),
    hint: hintCol ? str(row[hintCol]) : undefined,
    required: str(row["required"]) || undefined,
    relevant: str(row["relevant"]) || undefined,
    constraint: str(row["constraint"]) || undefined,
    constraint_message: constraintMsgCol
      ? str(row[constraintMsgCol]) || undefined
      : undefined,
    default: str(row["default"]) || undefined,
    calculation: str(row["calculation"]) || undefined,
    appearance: str(row["appearance"]) || undefined,
    parameters: str(row["parameters"]) || undefined,
    choice_filter: str(row["choice_filter"]) || undefined,
    read_only: str(row["read_only"]) || undefined,
    media: str(row["media::image"] || row["media"]) || undefined,
    repeatCount: str(row["repeat_count"]) || undefined,
  };
}

function parseChoiceRow(row: RawRow, labelCol: string): XLSFormChoice {
  return {
    list_name: str(row["list_name"]),
    name: str(row["name"]),
    label: str(row[labelCol]),
  };
}

function parseSettings(rows: readonly RawRow[]): XLSFormSettings {
  const row = rows[0] ?? {};
  return {
    form_title: str(row["form_title"]) || "Untitled Form",
    form_id: str(row["form_id"]) || "untitled",
    version: str(row["version"]) || "1",
    default_language: str(row["default_language"]) || "default",
  };
}

function groupChoices(
  choices: readonly XLSFormChoice[]
): Record<string, XLSFormChoice[]> {
  const grouped: Record<string, XLSFormChoice[]> = {};

  for (const choice of choices) {
    if (!choice.list_name) continue;
    const existing = grouped[choice.list_name];
    grouped[choice.list_name] = existing
      ? [...existing, choice]
      : [choice];
  }

  return grouped;
}

interface StackFrame {
  readonly type: "group" | "repeat";
  readonly name: string;
  readonly label: string;
  readonly relevant?: string;
  readonly repeatCount?: string;
  readonly children: (XLSFormQuestion | GroupStructure)[];
}

function buildGroupStructure(
  questions: readonly XLSFormQuestion[]
): readonly GroupStructure[] {
  const root: (XLSFormQuestion | GroupStructure)[] = [];
  const stack: StackFrame[] = [];

  for (const q of questions) {
    const typeLower = q.type.toLowerCase().trim();

    if (typeLower === "begin group" || typeLower === "begin_group") {
      stack.push({
        type: "group",
        name: q.name,
        label: q.label,
        relevant: q.relevant,
        children: [],
      });
    } else if (typeLower === "begin repeat" || typeLower === "begin_repeat") {
      stack.push({
        type: "repeat",
        name: q.name,
        label: q.label,
        relevant: q.relevant,
        repeatCount: q.repeatCount,
        children: [],
      });
    } else if (
      typeLower === "end group" ||
      typeLower === "end_group" ||
      typeLower === "end repeat" ||
      typeLower === "end_repeat"
    ) {
      const frame = stack.pop();
      if (frame) {
        const group: GroupStructure = {
          type: frame.type,
          name: frame.name,
          label: frame.label,
          children: frame.children,
          relevant: frame.relevant,
          repeatCount: frame.repeatCount,
        };
        const parent = stack[stack.length - 1];
        if (parent) {
          parent.children.push(group);
        } else {
          root.push(group);
        }
      }
    } else {
      const parent = stack[stack.length - 1];
      if (parent) {
        parent.children.push(q);
      } else {
        root.push(q);
      }
    }
  }

  return root.filter(
    (item): item is GroupStructure =>
      "children" in item && "type" in item && (item as GroupStructure).children !== undefined
  );
}

function isStructuralType(type: string): boolean {
  const lower = type.toLowerCase().trim();
  return (
    lower === "begin group" ||
    lower === "begin_group" ||
    lower === "end group" ||
    lower === "end_group" ||
    lower === "begin repeat" ||
    lower === "begin_repeat" ||
    lower === "end repeat" ||
    lower === "end_repeat"
  );
}

export function parseXLSForm(buffer: ArrayBuffer): ParsedForm {
  const workbook = XLSX.read(buffer, { type: "array" });

  const sheetNames = workbook.SheetNames.map((s) => s.toLowerCase());

  if (!sheetNames.includes("survey")) {
    throw new Error(
      "Invalid XLSForm: missing 'survey' sheet. " +
        `Found sheets: ${workbook.SheetNames.join(", ")}`
    );
  }

  const surveySheetName =
    workbook.SheetNames.find((s) => s.toLowerCase() === "survey") ?? "survey";
  const choicesSheetName =
    workbook.SheetNames.find(
      (s) => s.toLowerCase() === "choices" || s.toLowerCase() === "external_choices"
    ) ?? "choices";
  const settingsSheetName =
    workbook.SheetNames.find((s) => s.toLowerCase() === "settings") ?? "settings";

  const surveyHeaders = getHeaders(workbook, surveySheetName);
  const choicesHeaders = getHeaders(workbook, choicesSheetName);

  const surveyLabelCol = findLabelColumn(surveyHeaders);
  const surveyHintCol = findHintColumn(surveyHeaders);
  const constraintMsgCol = findConstraintMessageColumn(surveyHeaders);

  const choicesLabelCol = findLabelColumn(choicesHeaders);

  const rawSurvey = readSheet(workbook, surveySheetName);
  const rawChoices = readSheet(workbook, choicesSheetName);
  const rawSettings = readSheet(workbook, settingsSheetName);

  const allQuestions = rawSurvey
    .map((row) => parseSurveyRow(row, surveyLabelCol, surveyHintCol, constraintMsgCol))
    .filter((q) => q.type !== "");

  const questions = allQuestions.filter((q) => !isStructuralType(q.type));

  const choices = rawChoices
    .map((row) => parseChoiceRow(row, choicesLabelCol))
    .filter((c) => c.list_name !== "" && c.name !== "");

  const settings = parseSettings(rawSettings);
  const groups = buildGroupStructure(allQuestions);
  const groupedChoices = groupChoices(choices);

  const toStringRow = (row: RawRow): Record<string, string> => {
    const result: Record<string, string> = {};
    for (const [key, val] of Object.entries(row)) {
      result[key] = str(val);
    }
    return result;
  };

  const settingsHeaders = getHeaders(workbook, settingsSheetName);

  const rawSheets: {
    readonly survey: RawSheetData;
    readonly choices: RawSheetData;
    readonly settings: RawSheetData;
  } = {
    survey: {
      headers: surveyHeaders,
      rows: rawSurvey.map(toStringRow),
    },
    choices: {
      headers: choicesHeaders,
      rows: rawChoices.map(toStringRow),
    },
    settings: {
      headers: settingsHeaders,
      rows: rawSettings.map(toStringRow),
    },
  };

  return {
    questions,
    choices: groupedChoices,
    settings,
    groups,
    rawSheets,
  };
}
