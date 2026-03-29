import { pulldata, isLoaded } from './pulldataManager';

type FormValues = Record<string, unknown>;

const replaceVariableRefs = (
  expression: string,
  formValues: FormValues,
): string => {
  return expression.replace(
    /\$\{([^}]+)\}/g,
    (_match, varName: string) => {
      const value = formValues[varName] ?? '';
      if (typeof value === 'string') return JSON.stringify(value);
      return String(value);
    },
  );
};

const replacePulldataCalls = (expression: string): string => {
  // pulldata('filename', 'returnCol', 'matchCol', matchValue)
  // matchValue can be a quoted string or a variable reference (already replaced)
  return expression.replace(
    /pulldata\s*\(\s*'([^']+)'\s*,\s*'([^']+)'\s*,\s*'([^']+)'\s*,\s*([^)]+)\)/g,
    (_match, filename: string, returnCol: string, matchCol: string, matchValue: string) => {
      const trimmedValue = matchValue.trim();
      if (!isLoaded(filename)) return JSON.stringify('');
      // Evaluate matchValue — it may be a JS expression (e.g. a string literal or number)
      let resolvedValue: string;
      try {
        // eslint-disable-next-line no-new-func
        resolvedValue = String(new Function(`return (${trimmedValue})`)());
      } catch {
        resolvedValue = trimmedValue.replace(/^["']|["']$/g, '');
      }
      const result = pulldata(filename, returnCol, matchCol, resolvedValue);
      return JSON.stringify(result);
    },
  );
};

const replaceXPathFunctions = (expression: string): string => {
  let result = expression;

  // selected(field, 'value') → array/string includes check
  result = result.replace(
    /selected\(([^,]+),\s*'([^']+)'\)/g,
    '(String($1).split(" ").includes("$2"))',
  );
  result = result.replace(
    /selected\(([^,]+),\s*"([^"]+)"\)/g,
    '(String($1).split(" ").includes("$2"))',
  );

  // string-length(x) → String(x).length
  result = result.replace(
    /string-length\(([^)]*)\)/g,
    'String($1).length',
  );

  // number(x) → Number(x)
  result = result.replace(
    /number\(([^)]*)\)/g,
    'Number($1)',
  );

  // true() / false()
  result = result.replace(/true\(\)/g, 'true');
  result = result.replace(/false\(\)/g, 'false');

  // XPath operators: 'and' → '&&', 'or' → '||', 'mod' → '%'
  result = result.replace(/\band\b/g, '&&');
  result = result.replace(/\bor\b/g, '||');
  result = result.replace(/\bmod\b/g, '%');

  // != is already JS-compatible, but = (single) needs → ==
  // Only replace standalone = (not !=, <=, >=)
  result = result.replace(/(?<![!<>=])=(?!=)/g, '==');

  return result;
};

const prepareExpression = (
  expression: string,
  formValues: FormValues,
): string => {
  const withVars = replaceVariableRefs(expression, formValues);
  const withPulldata = replacePulldataCalls(withVars);
  return replaceXPathFunctions(withPulldata);
};

export const evaluateRelevant = (
  expression: string,
  formValues: FormValues,
): boolean => {
  try {
    const prepared = prepareExpression(expression, formValues);
    // eslint-disable-next-line no-new-func
    const result = new Function(`return (${prepared})`)();
    return Boolean(result);
  } catch {
    return true;
  }
};

export const evaluateConstraint = (
  expression: string,
  value: unknown,
  formValues: FormValues,
): boolean => {
  try {
    const withDot = expression.replace(/\./g, '__DOT__');
    const prepared = prepareExpression(withDot, formValues);
    const withValue = prepared.replace(
      /__DOT__/g,
      typeof value === 'string' ? JSON.stringify(value) : String(value ?? ''),
    );
    // eslint-disable-next-line no-new-func
    const result = new Function(`return (${withValue})`)();
    return Boolean(result);
  } catch {
    return true;
  }
};

export const evaluateCalculation = (
  formula: string,
  formValues: FormValues,
): unknown => {
  try {
    const prepared = prepareExpression(formula, formValues);
    // eslint-disable-next-line no-new-func
    return new Function(`return (${prepared})`)();
  } catch {
    return null;
  }
};
