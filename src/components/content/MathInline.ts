import { mergeAttributes, Node, nodeInputRule } from "@tiptap/core";
import katex from "katex";
import "katex/dist/katex.min.css";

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

  addNodeView() {
    return ({ node }) => {
      const dom = document.createElement("span");
      dom.className = "math-inline";
      dom.contentEditable = "false";

      const render = (latex: string) => {
        dom.textContent = "";
        try {
          katex.render(latex, dom, {
            throwOnError: false,
            displayMode: false,
            output: "html",
          });
        } catch {
          dom.textContent = latex;
        }
      };

      render(node.attrs.latex as string);

      return {
        dom,
        update: (updatedNode) => {
          if (updatedNode.type !== this.type) return false;
          render(updatedNode.attrs.latex as string);
          return true;
        },
      };
    };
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
