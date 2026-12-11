import {
  parseAssistantInline,
  parseAssistantReply,
  type AssistantInlinePart,
} from '@/lib/assistantFormatting';

const renderInline = (text: string) =>
  parseAssistantInline(text).map((part: AssistantInlinePart, index) => {
    if (part.type === 'strong') {
      return <strong key={index} className="font-semibold">{part.text}</strong>;
    }
    if (part.type === 'emphasis') {
      return <em key={index}>{part.text}</em>;
    }
    if (part.type === 'code') {
      return (
        <code key={index} className="rounded bg-background/70 px-1 py-0.5 text-[0.9em]">
          {part.text}
        </code>
      );
    }
    return <span key={index}>{part.text}</span>;
  });

const AssistantMessage = ({ content }: { content: string }) => (
  <div className="space-y-2 wrap-break-word">
    {parseAssistantReply(content).map((block, index) => {
      if (block.type === 'heading') {
        return <p key={index} className="font-semibold">{renderInline(block.text)}</p>;
      }

      if (block.type === 'paragraph') {
        return <p key={index}>{renderInline(block.text)}</p>;
      }

      if (block.type === 'list') {
        const List = block.ordered ? 'ol' : 'ul';
        return (
          <List
            key={index}
            className={block.ordered ? 'list-decimal space-y-1 pl-5' : 'list-disc space-y-1 pl-5'}
          >
            {block.items.map((item, itemIndex) => (
              <li key={itemIndex} className="pl-0.5">{renderInline(item)}</li>
            ))}
          </List>
        );
      }

      if (block.type !== 'table') return null;

      return (
        <div key={index} className="space-y-2">
          {block.rows.map((row, rowIndex) => (
            <div key={rowIndex} className="rounded-lg border border-border/70 bg-background/50 p-2.5">
              <p className="font-medium">
                <span className="mr-1 text-xs text-muted-foreground">
                  {renderInline(block.headers[0] ?? 'Item')}:
                </span>
                {renderInline(row[0] ?? '')}
              </p>
              {block.headers.slice(1).map((header, cellIndex) => (
                <p key={cellIndex} className="mt-1 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">{renderInline(header)}:</span>{' '}
                  {renderInline(row[cellIndex + 1] ?? '—')}
                </p>
              ))}
            </div>
          ))}
        </div>
      );
    })}
  </div>
);

export default AssistantMessage;
