import { mergeAttributes, Node, nodeInputRule } from "@tiptap/core";
import { loadKatex } from "@/lib/math";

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
          latex:
            (element as HTMLElement).dataset.latex
            || (element as HTMLElement).textContent
            || "",
        }),
      },
    ];
  },

  renderHTML({ node, HTMLAttributes }) {
    return [
      "span",
      mergeAttributes(HTMLAttributes, {
        class: "math-inline",
        "data-latex": String(node.attrs.latex ?? ""),
      }),
      node.attrs.latex,
    ];
  },

  addNodeView() {
    return ({ node }) => {
      const dom = document.createElement("span");
      dom.className = "math-inline";
      dom.contentEditable = "false";

      let destroyed = false;
      let latestLatex = "";

      const render = (latex: string) => {
        latestLatex = latex;
        dom.textContent = latex;
        void loadKatex()
          .then((katex) => {
            if (destroyed || latestLatex !== latex) return;
            dom.textContent = "";
            katex.render(latex, dom, {
              throwOnError: false,
              displayMode: false,
              output: "html",
            });
          })
          .catch(() => {
            if (!destroyed && latestLatex === latex) dom.textContent = latex;
          });
      };

      render(node.attrs.latex as string);

      return {
        dom,
        update: (updatedNode) => {
          if (updatedNode.type !== this.type) return false;
          render(updatedNode.attrs.latex as string);
          return true;
        },
        destroy: () => {
          destroyed = true;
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
