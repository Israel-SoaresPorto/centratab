import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DEFAULT_SHORTCUTS } from "@/app/config/shortcuts";
import { createDefaultUserSettings } from "@/app/settings/schema";
import { SettingsProvider } from "@/app/settings/settings-context";
import { saveSettings } from "@/platform/storage";
import { HomeView } from "@/views/home-view";

describe("HomeView", () => {
  it("renderiza os atalhos padrão quando o storage está vazio", async () => {
    render(
      <SettingsProvider>
        <HomeView />
      </SettingsProvider>,
    );

    await waitFor(() => {
      expect(screen.getAllByRole("link")).toHaveLength(
        DEFAULT_SHORTCUTS.length,
      );
    });
  });

  it("renderiza os atalhos persistidos no storage", async () => {
    await saveSettings({
      ...createDefaultUserSettings(),
      shortcuts: [
        {
          id: "wxt",
          title: "WXT",
          url: "https://wxt.dev",
          groupId: null,
        },
        {
          id: "react",
          title: "React",
          url: "https://react.dev",
          groupId: null,
        },
      ],
    });

    render(
      <SettingsProvider>
        <HomeView />
      </SettingsProvider>,
    );

    await waitFor(() => {
      expect(screen.getAllByRole("link")).toHaveLength(2);
    });

    expect(screen.getByRole("link", { name: /WXT/i })).toHaveAttribute(
      "href",
      "https://wxt.dev/",
    );
    expect(screen.getByRole("link", { name: /React/i })).toHaveAttribute(
      "href",
      "https://react.dev/",
    );
  });
});
