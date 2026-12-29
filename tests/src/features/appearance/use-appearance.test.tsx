import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createDefaultUserSettings,
  DEFAULT_APPEARANCE_SETTINGS,
  type UserSettings,
} from "@/app/settings/schema";
import { applyAppearanceToDocument } from "@/features/appearance/apply-appearance";
import {
  notifyBackgroundImageChanged,
  useAppearance,
} from "@/features/appearance/use-appearance";
import {
  SettingsProvider,
  useSettings,
} from "@/features/settings/settings-context";
import { readAppearanceCache } from "@/platform/appearance-cache";
import * as backgroundStorage from "@/platform/background-storage";
import * as storage from "@/platform/storage";

function resetRootElement() {
  const root = document.documentElement;
  delete root.dataset.theme;
  delete root.dataset.colorMode;
  delete root.dataset.fontFamily;
  delete root.dataset.fontScale;
  delete root.dataset.density;
  delete root.dataset.hasBackground;
  root.style.colorScheme = "";
  root.style.backgroundColor = "";
}

function createInteractiveMatchMedia(initialDark: boolean) {
  let matches = initialDark;
  const listeners = new Set<() => void>();

  vi.mocked(window.matchMedia).mockImplementation(
    (query: string) =>
      ({
        get matches() {
          return query === "(prefers-color-scheme: dark)" ? matches : false;
        },
        media: query,
        onchange: null,
        addEventListener: (_event: string, listener: () => void) => {
          listeners.add(listener);
        },
        removeEventListener: (_event: string, listener: () => void) => {
          listeners.delete(listener);
        },
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }) as unknown as MediaQueryList,
  );

  return {
    setDark(nextDark: boolean) {
      matches = nextDark;
      for (const listener of listeners) {
        listener();
      }
    },
  };
}

function AppearanceHarness() {
  const { updateSettings } = useSettings();
  const appearance = useAppearance();

  return (
    <div>
      <span data-testid="effective-mode">{appearance.effectiveColorMode}</span>
      <span data-testid="bg-url">
        {appearance.backgroundImageUrl ?? "none"}
      </span>
      <button
        type="button"
        onClick={() => {
          void updateSettings((current) => ({
            ...current,
            appearance: {
              ...current.appearance,
              theme: "midnight",
              colorMode: "light",
              fontFamily: "mono",
              density: "compact",
            },
          }));
        }}
      >
        Aplicar Midnight
      </button>
      <button
        type="button"
        onClick={() => {
          void updateSettings((current) => ({
            ...current,
            appearance: {
              ...current.appearance,
              hasBackgroundImage: true,
            },
          }));
        }}
      >
        Ativar fundo
      </button>
      <button
        type="button"
        onClick={() => {
          void updateSettings((current) => ({
            ...current,
            appearance: {
              ...current.appearance,
              hasBackgroundImage: false,
            },
          }));
        }}
      >
        Remover fundo
      </button>
    </div>
  );
}

describe("features/appearance/useAppearance", () => {
  beforeEach(() => {
    resetRootElement();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    resetRootElement();
  });

  it("aplica atributos no <html>, remove backgroundColor inline do boot e atualiza o cache", () => {
    document.documentElement.style.backgroundColor = "#000000";

    const mode = applyAppearanceToDocument(
      {
        ...DEFAULT_APPEARANCE_SETTINGS,
        theme: "midnight",
        colorMode: "light",
        fontFamily: "mono",
        fontScale: "lg",
        density: "compact",
        hasBackgroundImage: true,
      },
      false,
    );

    expect(mode).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("midnight");
    expect(document.documentElement.dataset.colorMode).toBe("dark");
    expect(document.documentElement.dataset.fontFamily).toBe("mono");
    expect(document.documentElement.dataset.fontScale).toBe("lg");
    expect(document.documentElement.dataset.density).toBe("compact");
    expect(document.documentElement.dataset.hasBackground).toBe("true");
    expect(document.documentElement.style.colorScheme).toBe("dark");
    expect(document.documentElement.style.backgroundColor).toBe("");
    expect(readAppearanceCache()?.theme).toBe("midnight");
  });

  it("preserva atributos de boot antes da hidratação (anti-FOUC) e aplica Live Preview após carregar", async () => {
    let resolveLoad: ((settings: UserSettings) => void) | undefined;
    vi.spyOn(storage, "loadSettings").mockImplementation(
      () =>
        new Promise<UserSettings>((resolve) => {
          resolveLoad = resolve;
        }),
    );

    document.documentElement.dataset.theme = "dracula";
    document.documentElement.dataset.colorMode = "dark";
    document.documentElement.style.backgroundColor = "rgb(40, 42, 54)";

    const user = userEvent.setup();
    render(
      <SettingsProvider>
        <AppearanceHarness />
      </SettingsProvider>,
    );

    // Enquanto isLoaded === false, não sobrescreve o estado inicial anti-FOUC
    expect(document.documentElement.dataset.theme).toBe("dracula");
    expect(document.documentElement.dataset.colorMode).toBe("dark");
    expect(document.documentElement.style.backgroundColor).toBe(
      "rgb(40, 42, 54)",
    );

    await act(async () => {
      resolveLoad?.({
        ...createDefaultUserSettings(),
        appearance: {
          ...DEFAULT_APPEARANCE_SETTINGS,
          theme: "nord",
          colorMode: "dark",
        },
      });
    });

    await waitFor(() => {
      expect(document.documentElement.dataset.theme).toBe("nord");
      expect(document.documentElement.dataset.colorMode).toBe("dark");
      expect(document.documentElement.style.backgroundColor).toBe("");
    });

    await user.click(screen.getByRole("button", { name: "Aplicar Midnight" }));

    await waitFor(() => {
      expect(document.documentElement.dataset.theme).toBe("midnight");
      expect(document.documentElement.dataset.colorMode).toBe("dark");
      expect(document.documentElement.dataset.fontFamily).toBe("mono");
      expect(document.documentElement.dataset.density).toBe("compact");
    });
  });

  it("reage em tempo real às mudanças de prefers-color-scheme quando colorMode é system", async () => {
    const media = createInteractiveMatchMedia(false);

    render(
      <SettingsProvider>
        <AppearanceHarness />
      </SettingsProvider>,
    );

    await waitFor(() => {
      expect(document.documentElement.dataset.colorMode).toBe("light");
      expect(screen.getByTestId("effective-mode")).toHaveTextContent("light");
    });

    act(() => {
      media.setDark(true);
    });

    await waitFor(() => {
      expect(document.documentElement.dataset.colorMode).toBe("dark");
      expect(screen.getByTestId("effective-mode")).toHaveTextContent("dark");
    });
  });

  it("carrega, recarrega e revoga o ObjectURL da imagem de fundo sem vazamento de memória", async () => {
    const firstBlob = new Blob(["img-1"], { type: "image/png" });
    const secondBlob = new Blob(["img-2"], { type: "image/png" });

    const loadBgSpy = vi
      .spyOn(backgroundStorage, "loadBackgroundImage")
      .mockResolvedValueOnce(firstBlob)
      .mockResolvedValueOnce(secondBlob);

    let urlCounter = 0;
    const createObjectUrlSpy = vi
      .spyOn(URL, "createObjectURL")
      .mockImplementation(() => `blob:centratab-${++urlCounter}`);
    const revokeObjectUrlSpy = vi
      .spyOn(URL, "revokeObjectURL")
      .mockImplementation(() => {});

    const user = userEvent.setup();
    const { unmount } = render(
      <SettingsProvider>
        <AppearanceHarness />
      </SettingsProvider>,
    );

    await waitFor(() => {
      expect(document.documentElement.dataset.theme).toBe("clean-minimal");
    });
    expect(loadBgSpy).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Ativar fundo" }));

    await waitFor(() => {
      expect(screen.getByTestId("bg-url")).toHaveTextContent(
        "blob:centratab-1",
      );
    });
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);

    act(() => {
      notifyBackgroundImageChanged();
    });

    await waitFor(() => {
      expect(screen.getByTestId("bg-url")).toHaveTextContent(
        "blob:centratab-2",
      );
    });
    expect(revokeObjectUrlSpy).toHaveBeenCalledWith("blob:centratab-1");

    await user.click(screen.getByRole("button", { name: "Remover fundo" }));

    await waitFor(() => {
      expect(screen.getByTestId("bg-url")).toHaveTextContent("none");
    });
    expect(revokeObjectUrlSpy).toHaveBeenCalledWith("blob:centratab-2");

    unmount();
  });
});
