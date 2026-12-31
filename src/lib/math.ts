/**
 * KaTeX rendering for stored math spans (CC-23).
 *
 * Rendered at READ time from the LaTeX source rather than stored as rendered
 * output: the source stays editable, and a KaTeX upgrade does not become a
 * data migration.
 *
 * Loaded dynamically, only when a post actually contains math - the same
 * reasoning CC-22 applied to Shiki. A student reading a prose thread should
 * not download a maths typesetter.
 */

let katexPromise: Promise<typeof import("katex").default> | null = null;

/** Dynamically load KaTeX and its stylesheet once, only when math is rendered. */
export const loadKatex = (): Promise<typeof import("katex").default> => {
  katexPromise ??= Promise.all([
    import("katex"),
    import("katex/dist/katex.min.css"),
  ]).then(([mod]) => mod.default);
  return katexPromise;
};

export const MATH_SELECTOR = ".math-inline, .math-block";

/** True when a post carries math. Mirrors hasMath() on the server. */
export const containsMath = (html: string): boolean =>
  /class=["'][^"']*\bmath-(?:inline|block)\b[^"']*["']/.test(html);

export type MathExpressionKind =
  | "fraction"
  | "summation"
  | "integral"
  | "square-root"
  | "power"
  | "custom";

export interface MathExpressionFields {
  numerator: string;
  denominator: string;
  lowerLimit: string;
  upperLimit: string;
  expression: string;
  variable: string;
  customLatex: string;
}

export const buildMathLatex = (
  kind: MathExpressionKind,
  fields: MathExpressionFields,
): string => {
  const clean = (value: string) => value.trim();
  const fraction = (top: string, bottom: string) =>
    `\\frac{${clean(top)}}{${clean(bottom)}}`;

  switch (kind) {
    case "fraction":
      return fraction(fields.numerator, fields.denominator);
    case "summation":
      return `\\sum_{${clean(fields.variable) || "i"}=${clean(fields.lowerLimit) || "1"}}^{${clean(fields.upperLimit) || "n"}} ${clean(fields.expression)}`;
    case "integral":
      {
        const lower = clean(fields.lowerLimit);
        const upper = clean(fields.upperLimit);
        const limits = lower || upper
          ? `_{${lower}}^{${upper}}`
          : "";
        return `\\int${limits} ${clean(fields.expression)}\\,d${clean(fields.variable) || "x"}`;
      }
    case "square-root":
      return `\\sqrt{${clean(fields.expression)}}`;
    case "power":
      {
        const base = clean(fields.expression);
        const baseLatex = /^[a-zA-Z0-9]+$/.test(base) || /^\\[a-zA-Z]+$/.test(base)
          ? base
          : `\\left(${base}\\right)`;
        return `${baseLatex}^{${clean(fields.upperLimit)}}`;
      }
    case "custom":
      return clean(fields.customLatex);
  }
};

const escapeHtmlText = (text: string): string =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const decodeMathEntities = (text: string): string => {
  let decoded = text;
  const entities: Record<string, string> = {
    "&amp;": "&",
    "&lt;": "<",
    "&gt;": ">",
    "&quot;": '"',
    "&#39;": "'",
    "&nbsp;": " ",
  };

  for (let pass = 0; pass < 2; pass += 1) {
    decoded = decoded.replace(
      /&(?:amp|lt|gt|quot|#39|nbsp);/gi,
      (entity) => entities[entity.toLowerCase()] ?? entity,
    );
  }

  return decoded;
};

/** Restore math spans that older editor versions serialized as escaped text. */
export const normalizeEscapedMathSpans = (html: string): string => {
  const leftAngle = String.raw`(?:&amp;)?(?:&lt;|lt;|<)`;
  const rightAngle = String.raw`(?:&amp;)?(?:&gt;|gt;|>)`;
  const escapedSpan = new RegExp(
    `(${leftAngle})span class="math-inline"(${rightAngle})([\\s\\S]*?)(${leftAngle})/span(${rightAngle})`,
    "gi",
  );

  return html.replace(
    escapedSpan,
    (match, openLeft, openRight, source, closeLeft, closeRight) => {
      if (
        openLeft === "<" &&
        openRight === ">" &&
        closeLeft === "<" &&
        closeRight === ">"
      ) {
        return match;
      }

      return `<span class="math-inline">${escapeHtmlText(
        decodeMathEntities(source),
      )}</span>`;
    },
  );
};

export const normalizeLatexSource = (source: string): string =>
  decodeMathEntities(source)
    .replace(/^\s*\$\$?/, "")
    .replace(/\$\$?\s*$/, "")
    .trim();

/**
 * Replace every math span's LaTeX source with rendered KaTeX.
 *
 * Idempotent: a span that has already been rendered is marked and skipped, so
 * a re-render on state change does not double-typeset.
 */
export const renderMathIn = async (root: HTMLElement): Promise<void> => {
  const spans = Array.from(
    root.querySelectorAll<HTMLElement>(MATH_SELECTOR),
  ).filter((span) => span.dataset.rendered !== "true");

  if (spans.length === 0) return;
  const katex = await loadKatex();
  for (const span of spans) {
    const latex = normalizeLatexSource(
      span.dataset.latex
        ? decodeMathEntities(span.dataset.latex)
        : span.textContent ?? "",
    );

    try {
      katex.render(latex, span, {
        displayMode: span.classList.contains("math-block"),
        // Never let a malformed formula throw away the rest of the post.
        throwOnError: false,
        output: "html",
      });
      span.dataset.rendered = "true";
    } catch {
      // Leave the LaTeX visible as text - a student can still read it, which
      // beats an empty space where their equation was.
      span.dataset.rendered = "true";
    }
  }
};
