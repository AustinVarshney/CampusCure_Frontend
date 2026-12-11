export type AssistantInlinePart = {
  type: 'text' | 'strong' | 'emphasis' | 'code';
  text: string;
};

export type AssistantBlock =
  | { type: 'paragraph' | 'heading'; text: string }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'table'; headers: string[]; rows: string[][] };

export const parseAssistantInline = (text: string): AssistantInlinePart[] => {
  const parts: AssistantInlinePart[] = [];
  const pattern = /(\*\*[^*\n]+\*\*|__[^_\n]+__|`[^`\n]+`|\*[^*\n]+\*|_[^_\n]+_)/g;
  let cursor = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > cursor) {
      parts.push({ type: 'text', text: text.slice(cursor, match.index) });
    }

    const token = match[0];
    const isStrong = token.startsWith('**') || token.startsWith('__');
    const markerLength = isStrong ? 2 : 1;
    parts.push({
      type: isStrong ? 'strong' : token.startsWith('`') ? 'code' : 'emphasis',
      text: token.slice(markerLength, -markerLength),
    });
    cursor = match.index + token.length;
  }

  if (cursor < text.length) {
    parts.push({ type: 'text', text: text.slice(cursor) });
  }

  return parts;
};

const tableCells = (line: string): string[] =>
  line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());

const isTableDivider = (line: string): boolean =>
  line.includes('|') &&
  tableCells(line).every((cell) => /^:?-{3,}:?$/.test(cell));

const listItem = (line: string): { ordered: boolean; text: string } | null => {
  const unordered = /^\s*[-*+•]\s+(.+)$/.exec(line);
  if (unordered) return { ordered: false, text: unordered[1] };

  const ordered = /^\s*\d+[.)]\s+(.+)$/.exec(line);
  return ordered ? { ordered: true, text: ordered[1] } : null;
};

export const parseAssistantReply = (source: string): AssistantBlock[] => {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const blocks: AssistantBlock[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index].trim();
    if (!line || /^[-*_]{3,}$/.test(line)) {
      index += 1;
      continue;
    }

    if (line.includes('|') && index + 1 < lines.length && isTableDivider(lines[index + 1])) {
      const headers = tableCells(line);
      const rows: string[][] = [];
      index += 2;
      while (index < lines.length && lines[index].includes('|') && !isTableDivider(lines[index])) {
        rows.push(tableCells(lines[index]));
        index += 1;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    const item = listItem(lines[index]);
    if (item) {
      const items: string[] = [];
      const ordered = item.ordered;
      while (index < lines.length) {
        const nextItem = listItem(lines[index]);
        if (!nextItem || nextItem.ordered !== ordered) break;
        items.push(nextItem.text);
        index += 1;
      }
      blocks.push({ type: 'list', ordered, items });
      continue;
    }

    const heading = /^#{1,6}\s+(.+)$/.exec(line);
    if (heading) {
      blocks.push({ type: 'heading', text: heading[1] });
      index += 1;
      continue;
    }

    const paragraph: string[] = [line.replace(/^>\s?/, '')];
    index += 1;
    while (index < lines.length && lines[index].trim()) {
      if (
        (lines[index].includes('|') &&
          index + 1 < lines.length &&
          isTableDivider(lines[index + 1])) ||
        listItem(lines[index]) ||
        /^#{1,6}\s+/.test(lines[index].trim())
      ) {
        break;
      }
      paragraph.push(lines[index].trim().replace(/^>\s?/, ''));
      index += 1;
    }
    blocks.push({ type: 'paragraph', text: paragraph.join(' ') });
  }

  return blocks;
};
