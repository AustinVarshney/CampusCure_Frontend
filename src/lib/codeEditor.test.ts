import { describe, expect, it } from "vitest";
import { getAutoIndent, getCodeLineContext } from "./codeEditor";

describe("code editor indentation", () => {
  it("continues the current indentation", () => {
    expect(getAutoIndent("  for (let i = 0; i < 2; i++) ", "").inserted)
      .toBe("\n  ");
  });

  it("adds indentation after an opening bracket", () => {
    expect(getAutoIndent("  if (ready) {", "").inserted)
      .toBe("\n    ");
  });

  it("adds an intermediate line and matching closing bracket", () => {
    expect(getAutoIndent("  function test() {", "}"))
      .toEqual({
        inserted: "\n    \n  ",
        cursorOffset: 5,
      });
  });

  it("returns the current line indentation", () => {
    expect(getCodeLineContext("const x = 1;\n    return x;", "").indentation)
      .toBe("    ");
  });
});
