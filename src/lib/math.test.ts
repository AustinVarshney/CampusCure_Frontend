import { describe, expect, it } from "vitest";
import { normalizeEscapedMathSpans } from "./math";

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
