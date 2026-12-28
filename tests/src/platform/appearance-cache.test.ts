import { describe, expect, it, vi } from "vitest";
import {
  type AppearanceSettings,
  DEFAULT_APPEARANCE_SETTINGS,
} from "@/app/settings/schema";
import {
  APPEARANCE_CACHE_STORAGE_KEY,
  clearAppearanceCache,
  readAppearanceCache,
  writeAppearanceCache,
} from "@/platform/appearance-cache";

describe("platform/appearance-cache", () => {
  it("escreve, lê e limpa o snapshot de aparência no localStorage", () => {
    expect(readAppearanceCache()).toBeNull();

    const appearance: AppearanceSettings = {
      theme: "dracula",
      colorMode: "dark",
      fontFamily: "mono",
      fontScale: "lg",
      density: "compact",
      hasBackgroundImage: true,
    };

    writeAppearanceCache(appearance);

    expect(
      window.localStorage.getItem(APPEARANCE_CACHE_STORAGE_KEY),
    ).not.toBeNull();
    expect(readAppearanceCache()).toEqual(appearance);

    clearAppearanceCache();
    expect(readAppearanceCache()).toBeNull();
  });

  it("retorna null para JSON corrompido ou valor não-objeto no cache", () => {
    window.localStorage.setItem(APPEARANCE_CACHE_STORAGE_KEY, "{invalido");
    expect(readAppearanceCache()).toBeNull();

    window.localStorage.setItem(
      APPEARANCE_CACHE_STORAGE_KEY,
      JSON.stringify("texto"),
    );
    expect(readAppearanceCache()).toBeNull();

    window.localStorage.setItem(
      APPEARANCE_CACHE_STORAGE_KEY,
      JSON.stringify(["dracula"]),
    );
    expect(readAppearanceCache()).toBeNull();
  });

  it("normaliza campos parciais ou inválidos ao ler o cache", () => {
    window.localStorage.setItem(
      APPEARANCE_CACHE_STORAGE_KEY,
      JSON.stringify({
        theme: "midnight",
        density: "invalida",
        hasBackgroundImage: "nao-booleano",
      }),
    );

    expect(readAppearanceCache()).toEqual({
      ...DEFAULT_APPEARANCE_SETTINGS,
      theme: "midnight",
    });
  });

  it("resiste a erros de acesso ao localStorage sem lançar exceções", () => {
    const getItemSpy = vi
      .spyOn(window.localStorage, "getItem")
      .mockImplementation(() => {
        throw new Error("SecurityError");
      });
    const setItemSpy = vi
      .spyOn(window.localStorage, "setItem")
      .mockImplementation(() => {
        throw new Error("QuotaExceededError");
      });
    const removeItemSpy = vi
      .spyOn(window.localStorage, "removeItem")
      .mockImplementation(() => {
        throw new Error("SecurityError");
      });

    expect(() =>
      writeAppearanceCache(DEFAULT_APPEARANCE_SETTINGS),
    ).not.toThrow();
    expect(readAppearanceCache()).toBeNull();
    expect(() => clearAppearanceCache()).not.toThrow();

    expect(setItemSpy).toHaveBeenCalled();
    expect(getItemSpy).toHaveBeenCalled();
    expect(removeItemSpy).toHaveBeenCalled();
  });
});
