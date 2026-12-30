// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

class TestResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

vi.stubGlobal("ResizeObserver", TestResizeObserver);
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

const mocks = vi.hoisted(() => ({ getAuditLog: vi.fn() }));
vi.mock("@/api/admin", () => ({ getAuditLog: mocks.getAuditLog }));

import "@/i18n";
import AuditLogPage from "./AuditLogPage";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const nativeGetComputedStyle = window.getComputedStyle.bind(window);

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(window, "getComputedStyle").mockImplementation((element) =>
    nativeGetComputedStyle(element),
  );
  mocks.getAuditLog.mockResolvedValue({
    entries: [{
      id: "event-1",
      actorType: "USER",
      actorId: "user-1",
      actorRole: "ADMIN",
      actorLabel: "A001",
      action: "complaint.assign",
      targetType: "Complaint",
      targetId: "complaint-1",
      summary: "Assigned a complaint",
      metadata: null,
      createdAt: "2026-12-29T10:00:00.000Z",
    }],
    total: 1,
    page: 1,
    pageSize: 25,
  });
});

describe("AuditLogPage", () => {
  it("loads paginated entries and searches through the server API", async () => {
    render(createElement(AuditLogPage));
    expect(await screen.findByText("Assigned a complaint")).toBeTruthy();

    const search = screen.getByRole("searchbox", { name: "Search audit log" });
    fireEvent.change(search, { target: { value: "complaint-1" } });
    fireEvent.keyDown(search, { key: "Enter", code: "Enter", charCode: 13 });

    await waitFor(() => {
      expect(mocks.getAuditLog).toHaveBeenLastCalledWith({
        page: 1,
        pageSize: 25,
        search: "complaint-1",
      });
    });
  });
});
