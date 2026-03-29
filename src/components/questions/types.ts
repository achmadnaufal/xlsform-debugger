import type { XLSFormQuestion, ParsedForm } from '../../types/xlsform';

export interface QuestionProps {
  readonly question: XLSFormQuestion;
  readonly value: unknown;
  readonly onChange: (value: unknown) => void;
  readonly error?: string;
  readonly parsedForm: ParsedForm;
}
