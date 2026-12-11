import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import AssistantMessage from '@/components/chat/AssistantMessage';
import { parseAssistantInline, parseAssistantReply } from './assistantFormatting';

describe('assistant reply formatting', () => {
  it('converts markdown tables into structured rows', () => {
    expect(
      parseAssistantReply(
        'Here are your doubts:\n\n| Doubt | Subject | Answers |\n|---|---|---|\n| **Binary search** | DSA | 0 |',
      ),
    ).toEqual([
      { type: 'paragraph', text: 'Here are your doubts:' },
      {
        type: 'table',
        headers: ['Doubt', 'Subject', 'Answers'],
        rows: [['**Binary search**', 'DSA', '0']],
      },
    ]);
  });

  it('parses bold emphasis and list markers without losing the text', () => {
    expect(parseAssistantInline('**Resolved**')).toEqual([
      { type: 'strong', text: 'Resolved' },
    ]);
    expect(parseAssistantReply('- **Fan issue** is assigned.')).toEqual([
      { type: 'list', ordered: false, items: ['**Fan issue** is assigned.'] },
    ]);
    expect(parseAssistantInline('`ticket-1`')).toEqual([
      { type: 'code', text: 'ticket-1' },
    ]);
  });

  it('renders markdown markers as formatted, readable content', () => {
    const markup = renderToStaticMarkup(
      createElement(AssistantMessage, {
        content: '| Complaint | Status |\n|---|---|\n| **Loose seating** | **Resolved** |',
      }),
    );
    const text = markup.replace(/<[^>]*>/g, '');

    expect(markup).toContain('<strong class="font-semibold">Loose seating</strong>');
    expect(text).toContain('Complaint:');
    expect(text).not.toContain('|');
    expect(text).not.toContain('**');
  });
});
