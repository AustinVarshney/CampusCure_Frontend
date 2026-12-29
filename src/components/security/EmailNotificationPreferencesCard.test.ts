// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  setPreference: vi.fn(),
  refreshUser: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("@/api/notifications", () => ({
  setEmailNotificationPreference: mocks.setPreference,
}));
vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    user: { emailNotifications: true },
    refreshUser: mocks.refreshUser,
  }),
}));
vi.mock("sonner", () => ({
  toast: { success: mocks.toastSuccess, error: mocks.toastError },
}));

import { EmailNotificationPreferencesCard } from "./EmailNotificationPreferencesCard";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("EmailNotificationPreferencesCard", () => {
  it("persists the selected preference and refreshes the signed-in user", async () => {
    mocks.setPreference.mockResolvedValueOnce(false);
    mocks.refreshUser.mockResolvedValueOnce(undefined);
    render(createElement(EmailNotificationPreferencesCard));

    fireEvent.click(screen.getByRole("switch", { name: "Email notifications" }));

    await waitFor(() => {
      expect(mocks.setPreference).toHaveBeenCalledWith(false);
      expect(mocks.refreshUser).toHaveBeenCalledOnce();
    });
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Email notifications turned off");
  });

  it("keeps the existing value when saving fails", async () => {
    mocks.setPreference.mockRejectedValueOnce(new Error("Preference update failed"));
    render(createElement(EmailNotificationPreferencesCard));

    const toggle = screen.getByRole("switch", { name: "Email notifications" });
    fireEvent.click(toggle);

    await waitFor(() => {
      expect(mocks.toastError).toHaveBeenCalledWith("Preference update failed");
    });
    expect(toggle.getAttribute("aria-checked")).toBe("true");
  });
});
