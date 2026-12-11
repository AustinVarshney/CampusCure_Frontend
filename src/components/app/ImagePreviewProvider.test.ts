// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import ImagePreviewProvider from "./ImagePreviewProvider";

afterEach(cleanup);

describe("ImagePreviewProvider", () => {
  it("previews clicked images instead of following their download link", () => {
    const src = "https://example.test/attachment.png";
    render(
      createElement(
        ImagePreviewProvider,
        null,
        createElement(
          "a",
          { href: src, target: "_blank", rel: "noreferrer" },
          createElement("img", { src, alt: "Classroom repair" }),
        ),
      ),
    );

    const click = new MouseEvent("click", {
      bubbles: true,
      cancelable: true,
    });
    fireEvent(screen.getByRole("img", { name: "Classroom repair" }), click);

    expect(click.defaultPrevented).toBe(true);
    const dialog = screen.getByRole("dialog", { name: "Classroom repair" });
    expect(dialog.querySelector("img")?.getAttribute("src")).toBe(src);

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
