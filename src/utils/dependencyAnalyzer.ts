import type { XLSFormQuestion } from '../types/xlsform';

export interface DependentInfo {
  readonly questionName: string;
  readonly field: string;
}

export interface DependencyMap {
  /** questionName -> list of questions (with field info) that depend on it */
  readonly dependents: Readonly<Record<string, readonly DependentInfo[]>>;
  /** questionName -> list of question names it depends on */
  readonly dependencies: Readonly<Record<string, readonly string[]>>;
}

const EXPRESSION_FIELDS = ['relevant', 'constraint', 'calculation', 'choice_filter'] as const;

function extractVarRefs(expression: string): readonly string[] {
  const refs: string[] = [];
  const regex = /\$\{([^}]+)\}/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(expression)) !== null) {
    refs.push(match[1]);
  }
  return refs;
}

export function buildDependencyMap(
  questions: readonly XLSFormQuestion[],
): DependencyMap {
  const dependents: Record<string, DependentInfo[]> = {};
  const dependencies: Record<string, string[]> = {};

  const allNames = new Set(questions.map((q) => q.name));

  for (const question of questions) {
    const deps = new Set<string>();

    for (const field of EXPRESSION_FIELDS) {
      const expr = question[field];
      if (!expr) continue;

      const refs = extractVarRefs(expr);
      for (const ref of refs) {
        if (!allNames.has(ref) || ref === question.name) continue;

        deps.add(ref);

        if (!dependents[ref]) {
          dependents[ref] = [];
        }
        // Avoid duplicate entries for same question+field
        const existing = dependents[ref].find(
          (d) => d.questionName === question.name && d.field === field,
        );
        if (!existing) {
          dependents[ref] = [
            ...dependents[ref],
            { questionName: question.name, field },
          ];
        }
      }
    }

    dependencies[question.name] = [...deps];
  }

  return { dependents, dependencies };
}

export function getDependents(
  name: string,
  map: DependencyMap,
): readonly DependentInfo[] {
  return map.dependents[name] ?? [];
}

export function getDependencies(
  name: string,
  map: DependencyMap,
): readonly string[] {
  return map.dependencies[name] ?? [];
}
