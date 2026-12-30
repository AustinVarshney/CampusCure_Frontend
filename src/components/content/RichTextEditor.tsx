/**
 * The rich text editor (CC-23).
 *
 * Produces HTML. The server sanitises it on write — this editor is a
 * convenience, not a security boundary, and nothing here should be mistaken
 * for one: the API accepts whatever a client sends.
 *
 * See campus_cure_backend/docs/specs/CC-23-rich-text.md.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import { TextSelection } from "@tiptap/pm/state";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import { Input, Modal, Select, Tooltip, message } from "antd";
import {
  Bold,
  Code,
  Heading3,
  ImagePlus,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Loader2,
  Quote,
  Sigma,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  ALLOWED_MIME,
  type AttachmentEntity,
  uploadFile,
  validateFile,
} from "@/api/uploads";
import { stripImageMetadata } from "@/lib/stripImageMetadata";
import { InlineImage } from "./InlineImage";
import { MathInline } from "./MathInline";
import { CODE_INDENT, getAutoIndent } from "@/lib/codeEditor";
import {
  buildMathLatex,
  type MathExpressionFields,
  type MathExpressionKind,
} from "@/lib/math";

/** The picker offers images only; PDFs belong in the attachment tray. */
const IMAGE_MIME = ALLOWED_MIME.filter((type) => type.startsWith("image/"));

const looksLikeHtml = (text: string): boolean => /<\/?[a-z][\s\S]*>/i.test(text);

const escapeHtml = (text: string): string =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/**
 * Normalize externally supplied content for TipTap.
 *
 * Plain text (for example from CC-50 image transcription) would otherwise have
 * its newlines collapsed inside HTML parsing. Convert line breaks into `<p>`
 * blocks safely while leaving existing HTML untouched.
 */
const toEditorContent = (raw: string): string => {
  if (!raw) return "";
  if (looksLikeHtml(raw)) return raw;
  return raw
    .split(/\r?\n/)
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join("");
};

interface Props {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  disabled?: boolean;
  minHeight?: number;
  /**
   * What inline images belong to. Omit it and the editor offers no image
   * button - an image needs an entity type to be uploaded against.
   */
  imageEntity?: Extract<AttachmentEntity, "DOUBT" | "ANSWER">;
}

/** One toolbar button. Kept local — nothing else needs this shape. */
const ToolButton = ({
  label,
  active,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) => (
  <Tooltip title={label}>
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      // Buttons inside a form would submit it; this is a formatting control.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={cn(
        "flex h-8 w-8 items-center justify-center rounded-md transition-colors",
        active
          ? "bg-blue-100 text-primary dark:bg-blue-900/40 dark:text-blue-300"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      {children}
    </button>
  </Tooltip>
);

export const RichTextEditor = ({
  value,
  onChange,
  placeholder = "Write your question…",
  disabled = false,
  minHeight = 160,
  imageEntity,
}: Props) => {
  const [uploading, setUploading] = useState(false);
  const [mathModalOpen, setMathModalOpen] = useState(false);
  const [mathKind, setMathKind] = useState<MathExpressionKind>("fraction");
  const [numerator, setNumerator] = useState("");
  const [denominator, setDenominator] = useState("");
  const [lowerLimit, setLowerLimit] = useState("");
  const [upperLimit, setUpperLimit] = useState("");
  const [mathExpression, setMathExpression] = useState("");
  const [mathVariable, setMathVariable] = useState("");
  const [customLatex, setCustomLatex] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Object URLs for previews of fresh uploads, revoked on unmount.
  const previewUrls = useRef<string[]>([]);
  // Track the last HTML emitted by TipTap so external updates (e.g. CC-50
  // image transcription or form reset) sync in without resetting the cursor
  // during normal typing.
  const lastEmittedRef = useRef<string>(value);

  useEffect(
    () => () => previewUrls.current.forEach((url) => URL.revokeObjectURL(url)),
    [],
  );

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [3, 4] },
      }),
      // Always registered, so a saved post with images still parses when it
      // is edited. Only the upload button depends on `imageEntity`.
      InlineImage,
      MathInline,
      Link.configure({
        openOnClick: false,
        autolink: true,
        // Mirrors the server's allow-list so the editor cannot create a link
        // the sanitiser will then strip.
        protocols: ["http", "https", "mailto"],
        HTMLAttributes: { rel: "noopener noreferrer nofollow", target: "_blank" },
      }),
    ],
    content: toEditorContent(value),
    editable: !disabled,
    onUpdate: ({ editor: instance }) => {
      const html = instance.getHTML();
      lastEmittedRef.current = html;
      onChange(html);
    },
    editorProps: {
      attributes: {
        class: "cc23-prose focus:outline-none",
        "data-placeholder": placeholder,
      },
      handleKeyDown: (_view, event) => {
        const { state } = _view;
        const { $from } = state.selection;
        if ($from.parent.type.name !== "codeBlock") return false;

        const parentOffset = $from.parentOffset;
        const textBeforeCursor = $from.parent.textContent.slice(0, parentOffset);
        const textAfterCursor = $from.parent.textContent.slice(parentOffset);
        const fullLine = textBeforeCursor.split("\n").pop() ?? "";
        const lineIndent = /^[\t ]*/.exec(fullLine)?.[0] ?? "";

        if (event.key === "Tab") {
          event.preventDefault();
          if (event.shiftKey) {
            if (!lineIndent) return true;
            const removeLength = lineIndent.startsWith("\t")
              ? 1
              : Math.min(2, lineIndent.length);
            const from = $from.start() + textBeforeCursor.length - lineIndent.length;
            _view.dispatch(
              state.tr.delete(from, from + removeLength),
            );
          } else {
            _view.dispatch(
              state.tr.insertText(CODE_INDENT, state.selection.from, state.selection.to),
            );
          }
          return true;
        }

        if (event.key === "Enter") {
          event.preventDefault();
          const { inserted, cursorOffset } = getAutoIndent(
            textBeforeCursor,
            textAfterCursor,
          );
          const { from, to } = state.selection;
          const transaction = state.tr.insertText(inserted, from, to);
          transaction.setSelection(
            TextSelection.create(transaction.doc, from + cursorOffset),
          );
          _view.dispatch(transaction);
          return true;
        }

        if (event.key === "Backspace" && state.selection.empty) {
          const before = textBeforeCursor.at(-1);
          const after = textAfterCursor.at(0);
          const pair = before && after && (
            (before === "(" && after === ")")
            || (before === "[" && after === "]")
            || (before === "{" && after === "}")
            || (before === '"' && after === '"')
            || (before === "'" && after === "'")
            || (before === "`" && after === "`")
          );
          if (pair) {
            event.preventDefault();
            _view.dispatch(
              state.tr.delete(state.selection.from - 1, state.selection.from + 1),
            );
            return true;
          }
        }

        if (
          [")", "]", "}", '"', "'", "`"].includes(event.key)
          && textAfterCursor.startsWith(event.key)
        ) {
          event.preventDefault();
          _view.dispatch(
            state.tr.setSelection(
              TextSelection.create(state.doc, state.selection.from + 1),
            ),
          );
          return true;
        }

        const pairs: Record<string, string> = {
          "(": ")",
          "[": "]",
          "{": "}",
          '"': '"',
          "'": "'",
          "`": "`",
        };
        const closeForKey = pairs[event.key];
        if (closeForKey) {
          if ([")", "]", "}"].includes(event.key) && textAfterCursor.startsWith(event.key)) {
            event.preventDefault();
            _view.dispatch(
              state.tr.setSelection(
                TextSelection.create(state.doc, state.selection.from + 1),
              ),
            );
            return true;
          }

          if (![")", "]", "}"].includes(event.key)) {
            event.preventDefault();
            const { from, to } = state.selection;
            const transaction = state.tr.insertText(
              event.key + closeForKey,
              from,
              to,
            );
            transaction.setSelection(
              TextSelection.create(transaction.doc, from + 1),
            );
            _view.dispatch(transaction);
            return true;
          }
        }

        return false;
      },
    },
  });

  useEffect(() => {
    if (!editor) return;
    if (value === lastEmittedRef.current) return;

    const nextContent = toEditorContent(value);
    if (nextContent !== editor.getHTML()) {
      editor.commands.setContent(nextContent, { emitUpdate: false });
    }
    lastEmittedRef.current = value;
  }, [editor, value]);

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!disabled);
  }, [editor, disabled]);

  const insertMath = useCallback(() => {
    if (!editor) return;
    setMathKind("fraction");
    setNumerator("");
    setDenominator("");
    setLowerLimit("");
    setUpperLimit("");
    setMathExpression("");
    setMathVariable("");
    setCustomLatex("");
    setMathModalOpen(true);
  }, [editor]);

  const insertMathFormula = useCallback(() => {
    if (!editor) return;

    const fields: MathExpressionFields = {
      numerator,
      denominator,
      lowerLimit,
      upperLimit,
      expression: mathExpression,
      variable: mathVariable,
      customLatex,
    };
    const latex = buildMathLatex(mathKind, fields);
    const missingRequired =
      (mathKind === "fraction" && (!numerator.trim() || !denominator.trim()))
      || (mathKind === "summation" && (!upperLimit.trim() || !mathExpression.trim()))
      || (mathKind === "integral" && (!mathExpression.trim()))
      || (mathKind === "square-root" && !mathExpression.trim())
      || (mathKind === "power" && (!mathExpression.trim() || !upperLimit.trim()))
      || (mathKind === "custom" && !customLatex.trim());
    if (!latex || missingRequired) {
      message.error("Please complete the required fields for this expression");
      return;
    }

    editor
      .chain()
      .focus()
      .insertContent([
        { type: MathInline.name, attrs: { latex: latex.trim() } },
        { type: "text", text: " " },
      ])
      .run();
    setMathModalOpen(false);
  }, [
    editor,
    mathKind,
    numerator,
    denominator,
    lowerLimit,
    upperLimit,
    mathExpression,
    mathVariable,
    customLatex,
  ]);

  const setLink = useCallback(() => {
    if (!editor) return;

    const previous = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Link URL", previous ?? "https://");

    if (url === null) return;

    if (url === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }

    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  }, [editor]);

  /**
   * Upload one picked image and place it at the cursor.
   *
   * Same pipeline as the attachment tray: strip location data first (CC-30),
   * then validate what will actually be uploaded. The upload counts toward
   * the post's five-file cap, which the server enforces on submit.
   */
  const insertImage = useCallback(
    async (picked: File | undefined) => {
      if (!editor || !imageEntity || !picked) return;

      if (!picked.type.startsWith("image/")) {
        message.error("Only images can go in the text. Attach PDFs below.");
        return;
      }

      setUploading(true);
      try {
        const { file, stripped } = await stripImageMetadata(picked);
        if (!stripped) {
          message.warning(
            "This image could not be processed, so any location data in it " +
              "will be uploaded as-is.",
          );
        }

        const problem = validateFile(file);
        if (problem) {
          message.error(problem);
          return;
        }

        const attachmentId = await uploadFile(imageEntity, file);
        const previewSrc = URL.createObjectURL(file);
        previewUrls.current.push(previewSrc);

        editor
          .chain()
          .focus()
          .insertContent({
            type: InlineImage.name,
            attrs: { attachmentId, alt: picked.name, previewSrc },
          })
          .run();
      } catch (e) {
        message.error(e instanceof Error ? e.message : "Image upload failed");
      } finally {
        setUploading(false);
      }
    },
    [editor, imageEntity],
  );

  if (!editor) return null;

  return (
    <div
      className={cn(
        "rounded-lg border bg-background",
        disabled && "pointer-events-none opacity-60",
      )}
    >
      <div className="flex flex-wrap items-center gap-0.5 border-b px-2 py-1.5">
        <ToolButton
          label="Bold"
          active={editor.isActive("bold")}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <Bold className="h-4 w-4" />
        </ToolButton>
        <ToolButton
          label="Italic"
          active={editor.isActive("italic")}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <Italic className="h-4 w-4" />
        </ToolButton>
        <ToolButton
          label="Heading"
          active={editor.isActive("heading", { level: 3 })}
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 3 }).run()
          }
        >
          <Heading3 className="h-4 w-4" />
        </ToolButton>

        <span className="mx-1 h-5 w-px bg-border" />

        <ToolButton
          label="Bullet list"
          active={editor.isActive("bulletList")}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <List className="h-4 w-4" />
        </ToolButton>
        <ToolButton
          label="Numbered list"
          active={editor.isActive("orderedList")}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered className="h-4 w-4" />
        </ToolButton>
        <ToolButton
          label="Quote"
          active={editor.isActive("blockquote")}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        >
          <Quote className="h-4 w-4" />
        </ToolButton>

        <span className="mx-1 h-5 w-px bg-border" />

        <ToolButton
          label="Code block"
          active={editor.isActive("codeBlock")}
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
        >
          <Code className="h-4 w-4" />
        </ToolButton>
        <ToolButton
          label="Link"
          active={editor.isActive("link")}
          onClick={setLink}
        >
          <LinkIcon className="h-4 w-4" />
        </ToolButton>
        <ToolButton label="Math (LaTeX)" onClick={insertMath}>
          <Sigma className="h-4 w-4" />
        </ToolButton>

        {imageEntity && (
          <>
            <ToolButton
              label={uploading ? "Uploading image…" : "Insert image"}
              onClick={() => {
                if (!uploading) fileInputRef.current?.click();
              }}
            >
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ImagePlus className="h-4 w-4" />
              )}
            </ToolButton>
            <input
              ref={fileInputRef}
              type="file"
              accept={IMAGE_MIME.join(",")}
              className="hidden"
              onChange={(event) => {
                void insertImage(event.target.files?.[0]);
                // Reset so picking the same file again still fires.
                event.target.value = "";
              }}
            />
          </>
        )}
      </div>

      <EditorContent
        editor={editor}
        style={{ minHeight }}
        className="px-3 py-2 text-sm [&_.ProseMirror]:min-h-[inherit] [&_.ProseMirror]:outline-none"
      />
      <Modal
        open={mathModalOpen}
        title="Insert a math expression"
        onCancel={() => setMathModalOpen(false)}
        onOk={insertMathFormula}
        okText="Insert math"
        destroyOnHidden
        centered
      >
        <div className="space-y-3 pt-1">
          <label className="mb-1 block text-sm font-medium">Math type</label>
          <Select<MathExpressionKind>
            value={mathKind}
            onChange={(value) => setMathKind(value)}
            className="w-full"
            options={[
              { value: "fraction", label: "Fraction" },
              { value: "summation", label: "Summation" },
              { value: "integral", label: "Integral" },
              { value: "square-root", label: "Square root" },
              { value: "power", label: "Power / exponent" },
              { value: "custom", label: "Custom LaTeX" },
            ]}
          />

          {mathKind === "fraction" && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm font-medium">Numerator *</label>
                <Input value={numerator} onChange={(event) => setNumerator(event.target.value)} placeholder="e.g. 5 or x + 1" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Denominator *</label>
                <Input value={denominator} onChange={(event) => setDenominator(event.target.value)} placeholder="e.g. 7 or y - 2" />
              </div>
            </div>
          )}

          {mathKind === "summation" && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm font-medium">Variable</label>
                <Input value={mathVariable} onChange={(event) => setMathVariable(event.target.value)} placeholder="i" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Expression *</label>
                <Input value={mathExpression} onChange={(event) => setMathExpression(event.target.value)} placeholder="i^2 or 1/i" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Lower limit</label>
                <Input value={lowerLimit} onChange={(event) => setLowerLimit(event.target.value)} placeholder="1" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Upper limit *</label>
                <Input value={upperLimit} onChange={(event) => setUpperLimit(event.target.value)} placeholder="n" />
              </div>
            </div>
          )}

          {mathKind === "integral" && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm font-medium">Expression *</label>
                <Input value={mathExpression} onChange={(event) => setMathExpression(event.target.value)} placeholder="x^2 or sin(x)" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Variable</label>
                <Input value={mathVariable} onChange={(event) => setMathVariable(event.target.value)} placeholder="x" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Lower limit</label>
                <Input value={lowerLimit} onChange={(event) => setLowerLimit(event.target.value)} placeholder="0" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Upper limit</label>
                <Input value={upperLimit} onChange={(event) => setUpperLimit(event.target.value)} placeholder="1" />
              </div>
            </div>
          )}

          {mathKind === "square-root" && (
            <div>
              <label className="mb-1 block text-sm font-medium">Radicand *</label>
              <Input value={mathExpression} onChange={(event) => setMathExpression(event.target.value)} placeholder="e.g. x + 1 or 25" />
            </div>
          )}

          {mathKind === "power" && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm font-medium">Base *</label>
                <Input value={mathExpression} onChange={(event) => setMathExpression(event.target.value)} placeholder="e.g. x or 2" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Exponent *</label>
                <Input value={upperLimit} onChange={(event) => setUpperLimit(event.target.value)} placeholder="e.g. 2 or n" />
              </div>
            </div>
          )}

          {mathKind === "custom" && (
            <div>
              <label className="mb-1 block text-sm font-medium">LaTeX expression *</label>
              <Input.TextArea
                value={customLatex}
                onChange={(event) => setCustomLatex(event.target.value)}
                placeholder="e.g. \lim_{x \to 0} \frac{\sin(x)}{x}"
                autoSize={{ minRows: 2, maxRows: 4 }}
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Enter LaTeX without dollar signs. Examples: \sum, \int, \lim, \sqrt, \frac.
              </p>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};

/** What the API expects alongside the body. */
export const RICH_TEXT_FORMAT = "HTML" as const;

export default RichTextEditor;
