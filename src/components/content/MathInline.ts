import { mergeAttributes, Node, nodeInputRule } from "@tiptap/core";

export const MathInline = Node.create({
  name: "mathInline",
  group: "inline",
  inline: true,
  atom: true,

  addAttributes() {
    return {
      latex: { default: "", rendered: false },
    };
  },

  parseHTML() {
    return [
      {
        tag: "span.math-inline",
        getAttrs: (element) => ({
          latex: (element as HTMLElement).textContent ?? "",
        }),
      },
    ];
  },

  renderHTML({ node, HTMLAttributes }) {
    return [
      "span",
      mergeAttributes(HTMLAttributes, { class: "math-inline" }),
      node.attrs.latex,
    ];
  },

  addInputRules() {
    return [
      nodeInputRule({
        find: /\$([^$\n]+)\$$/,
        type: this.type,
        getAttributes: (match) => {
          const latex = match[1]?.trim();
          return latex ? { latex } : false;
        },
      }),
    ];
  },
});

export default MathInline;
