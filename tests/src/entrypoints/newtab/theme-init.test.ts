import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getThemeBootBackground,
  resolveEffectiveColorMode,
  THEME_CONFIGS,
} from "@/app/config/appearance";
import { APPEARANCE_CACHE_STORAGE_KEY } from "@/platform/appearance-cache";

const THEME_INIT_SCRIPT_PATH = resolve(process.cwd(), "public/theme-init.js");
const THEME_INIT_SOURCE = readFileSync(THEME_INIT_SCRIPT_PATH, "utf-8");

function runThemeInitScript() {
  // Executa o script síncrono exatamente como o navegador faz no <head>
  const runner = new Function(THEME_INIT_SOURCE);
  runner();
}

function setSystemPrefersDark(prefersDark: boolean) {
  vi.mocked(window.matchMedia).mockImplementation(
    (query: string) =>
      ({
        matches: query === "(prefers-color-scheme: dark)" ? prefersDark : false,
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }) as MediaQueryList,
  );
}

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

describe("public/theme-init.js (prevenção de FOUC)", () => {
  beforeEach(() => {
    resetRootElement();
  });

  afterEach(() => {
    resetRootElement();
  });

  it("aplica os padrões Clean Minimal conforme preferência do sistema quando não há cache", () => {
    runThemeInitScript();

    const root = document.documentElement;
    expect(root.dataset.theme).toBe("clean-minimal");
    expect(root.dataset.colorMode).toBe("light");
    expect(root.dataset.fontFamily).toBe("sans");
    expect(root.dataset.fontScale).toBe("md");
    expect(root.dataset.density).toBe("spacious");
    expect(root.dataset.hasBackground).toBe("false");
    expect(root.style.colorScheme).toBe("light");
    expect(root.style.backgroundColor).toBe("rgb(255, 255, 255)");

    resetRootElement();
    setSystemPrefersDark(true);
    runThemeInitScript();

    expect(root.dataset.colorMode).toBe("dark");
    expect(root.style.colorScheme).toBe("dark");
    expect(root.style.backgroundColor).toBe("rgb(20, 20, 20)");
  });

  it("aplica imediatamente tema escuro salvo e mantém dracula e midnight escuros mesmo em modo claro", () => {
    for (const fixedTheme of ["dracula", "midnight"] as const) {
      resetRootElement();
      window.localStorage.setItem(
        APPEARANCE_CACHE_STORAGE_KEY,
        JSON.stringify({
          theme: fixedTheme,
          colorMode: "light",
          fontFamily: "mono",
          fontScale: "lg",
          density: "compact",
          hasBackgroundImage: true,
        }),
      );

      runThemeInitScript();

      const root = document.documentElement;
      expect(root.dataset.theme).toBe(fixedTheme);
      expect(root.dataset.colorMode).toBe("dark");
      expect(root.dataset.fontFamily).toBe("mono");
      expect(root.dataset.fontScale).toBe("lg");
      expect(root.dataset.density).toBe("compact");
      expect(root.dataset.hasBackground).toBe("true");
      expect(root.style.colorScheme).toBe("dark");
      expect(root.style.backgroundColor).not.toBe("rgb(255, 255, 255)");
    }
  });

  it("mantém cores de boot sincronizadas com THEME_CONFIGS para todos os 6 temas", () => {
    const probe = document.createElement("div");

    for (const config of THEME_CONFIGS) {
      for (const requestedMode of ["light", "dark"] as const) {
        resetRootElement();
        window.localStorage.setItem(
          APPEARANCE_CACHE_STORAGE_KEY,
          JSON.stringify({
            theme: config.id,
            colorMode: requestedMode,
            fontFamily: config.defaultFontFamily,
            fontScale: "md",
            density: config.defaultDensity,
            hasBackgroundImage: false,
          }),
        );

        runThemeInitScript();

        const expectedMode = resolveEffectiveColorMode(
          config.id,
          requestedMode,
          false,
        );
        probe.style.backgroundColor = getThemeBootBackground(
          config.id,
          expectedMode,
        );

        expect(document.documentElement.dataset.theme).toBe(config.id);
        expect(document.documentElement.dataset.colorMode).toBe(expectedMode);
        expect(document.documentElement.style.backgroundColor).toBe(
          probe.style.backgroundColor,
        );
      }
    }
  });

  it("faz fallback seguro quando o cache do localStorage está corrompido ou inacessível", () => {
    window.localStorage.setItem(APPEARANCE_CACHE_STORAGE_KEY, "{json-invalido");
    runThemeInitScript();
    expect(document.documentElement.dataset.theme).toBe("clean-minimal");
    expect(document.documentElement.dataset.colorMode).toBe("light");

    resetRootElement();
    vi.spyOn(window.localStorage, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });

    expect(() => runThemeInitScript()).not.toThrow();
    expect(document.documentElement.dataset.theme).toBe("clean-minimal");
  });
});
