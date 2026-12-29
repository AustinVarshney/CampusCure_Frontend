export const CODE_INDENT = "  ";

export const getCodeLineContext = (
  textBeforeCursor: string,
  textAfterCursor: string,
) => {
  const currentLineStart = textBeforeCursor.lastIndexOf("\n") + 1;
  const textBeforeLine = textBeforeCursor.slice(currentLineStart);
  const indentation = /^[\t ]*/.exec(textBeforeLine)?.[0] ?? "";

  return {
    textBeforeLine,
    indentation,
    currentLineStart,
    textAfterCursor,
  };
};

export const getAutoIndent = (
  textBeforeCursor: string,
  textAfterCursor: string,
): { inserted: string; cursorOffset: number } => {
  const line = textBeforeCursor.split("\n").pop() ?? "";
  const indentation = /^[\t ]*/.exec(line)?.[0] ?? "";
  const extraIndent = /[{[(]\s*$/.test(line) ? CODE_INDENT : "";
  const closing = textAfterCursor.match(/^([\])}])/)?.[1];
  const opening = line.trimEnd().at(-1);

  if (
    closing
    && ((opening === "{" && closing === "}")
      || (opening === "[" && closing === "]")
      || (opening === "(" && closing === ")"))
  ) {
    const inserted = `\n${indentation}${extraIndent}\n${indentation}`;
    return { inserted, cursorOffset: indentation.length + extraIndent.length + 1 };
  }

  return {
    inserted: `\n${indentation}${extraIndent}`,
    cursorOffset: indentation.length + extraIndent.length + 1,
  };
};
