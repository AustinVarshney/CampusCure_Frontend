import { describe, expect, it } from "vitest";
import {
  buildMathLatex,
  containsMath,
  normalizeLatexSource,
  normalizeEscapedMathSpans,
  type MathExpressionFields,
} from "./math";

const fields = (overrides: Partial<MathExpressionFields> = {}): MathExpressionFields => ({
  numerator: "",
  denominator: "",
  lowerLimit: "",
  upperLimit: "",
  expression: "",
  variable: "",
  customLatex: "",
  ...overrides,
});

describe("normalizeEscapedMathSpans", () => {
  it("restores escaped math markup and leaves formula text safe", () => {
    expect(
      normalizeEscapedMathSpans(
        '<p>&lt;span class="math-inline"&gt;x^2 + 1&lt;/span&gt;</p>',
      ),
    ).toBe('<p><span class="math-inline">x^2 + 1</span></p>');
  });

  it("escapes markup in the formula source instead of turning it into HTML", () => {
    expect(
      normalizeEscapedMathSpans(
        '<p>&lt;span class="math-inline"&gt;&lt;script&gt;alert(1)&lt;/script&gt;&lt;/span&gt;</p>',
      ),
    ).toBe(
      '<p><span class="math-inline">&lt;script&gt;alert(1)&lt;/script&gt;</span></p>',
    );
  });

  it("leaves already-valid math spans unchanged", () => {
    const html = '<p><span class="math-inline">x^2</span></p>';
    expect(normalizeEscapedMathSpans(html)).toBe(html);
  });
});

describe("containsMath", () => {
  it("detects inline math in stored HTML", () => {
    expect(containsMath('<p><span class="math-inline">x^{2}</span></p>')).toBe(true);
  });

  it("detects math spans restored from escaped HTML", () => {
    expect(
      containsMath(normalizeEscapedMathSpans(
        '&lt;p&gt;&lt;span class="math-inline"&gt;x^{2}&lt;/span&gt;&lt;/p&gt;',
      )),
    ).toBe(true);
  });
});

describe("normalizeLatexSource", () => {
  it("removes dollar delimiters and decodes HTML entities", () => {
    expect(normalizeLatexSource(" $\\frac{5}{8}$ ")).toBe("\\frac{5}{8}");
  });
});

describe("buildMathLatex", () => {
  it("builds a fraction", () => {
    expect(buildMathLatex("fraction", fields({ numerator: "5", denominator: "7" })))
      .toBe("\\frac{5}{7}");
  });

  it("builds a summation with limits", () => {
    expect(buildMathLatex("summation", fields({
      variable: "i",
      lowerLimit: "1",
      upperLimit: "n",
      expression: "i^2",
    }))).toBe("\\sum_{i=1}^{n} i^2");
  });

  it("builds an integral", () => {
    expect(buildMathLatex("integral", fields({
      lowerLimit: "0",
      upperLimit: "1",
      expression: "x^2",
      variable: "x",
    }))).toBe("\\int_{0}^{1} x^2\\,dx");
  });

  it("builds roots and powers", () => {
    expect(buildMathLatex("square-root", fields({ expression: "x + 1" })))
      .toBe("\\sqrt{x + 1}");
    expect(buildMathLatex("power", fields({ expression: "x", upperLimit: "2" })))
      .toBe("x^{2}");
  });

  it("passes custom LaTeX without dollar delimiters", () => {
    expect(buildMathLatex("custom", fields({ customLatex: "\\lim_{x \\to 0} x" })))
      .toBe("\\lim_{x \\to 0} x");
  });
});
