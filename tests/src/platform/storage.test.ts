import { describe, expect, it, vi } from "vitest";
import { browser } from "wxt/browser";
import { createDefaultUserSettings } from "@/app/settings/schema";
import {
  BACKGROUND_IMAGE_STORAGE_KEY,
  clearBackgroundImage,
  loadBackgroundImage,
  loadSettings,
  resetSettings,
  SETTINGS_STORAGE_KEY,
  saveBackgroundImage,
  saveSettings,
  subscribeSettings,
  updateSettings,
} from "@/platform/storage";

describe("platform/storage", () => {
  it("retorna os padrões da v1 quando o storage está vazio", async () => {
    const settings = await loadSettings();

    expect(settings).toEqual(createDefaultUserSettings());
  });

  it("persiste e recarrega configurações salvas em browser.storage.local", async () => {
    const customSettings = {
      ...createDefaultUserSettings(),
      shortcutGroups: [{ id: "dev", title: "Dev" }],
      shortcuts: [
        {
          id: "gh",
          title: "GitHub",
          url: "https://github.com",
          groupId: "dev",
        },
      ],
      appearance: {
        ...createDefaultUserSettings().appearance,
        theme: "dracula" as const,
        density: "compact" as const,
      },
    };

    const saved = await saveSettings(customSettings);
    const loaded = await loadSettings();

    expect(saved).toEqual(customSettings);
    expect(loaded).toEqual(customSettings);
  });

  it("aplica fallback seguro sem sobrescrever dados corrompidos na leitura", async () => {
    await browser.storage.local.set({
      [SETTINGS_STORAGE_KEY]: "dado-corrompido",
    });

    const loaded = await loadSettings();
    const rawStored = await browser.storage.local.get(SETTINGS_STORAGE_KEY);

    expect(loaded).toEqual(createDefaultUserSettings());
    expect(rawStored[SETTINGS_STORAGE_KEY]).toBe("dado-corrompido");
  });

  it("aplica fallback seguro se browser.storage.local.get falhar", async () => {
    const getSpy = vi
      .spyOn(browser.storage.local, "get")
      .mockRejectedValueOnce(new Error("Storage indisponível"));

    const loaded = await loadSettings();

    expect(loaded).toEqual(createDefaultUserSettings());
    getSpy.mockRestore();
  });

  it("atualiza e reseta configurações corretamente", async () => {
    await updateSettings((current) => ({
      ...current,
      appearance: {
        ...current.appearance,
        theme: "nord",
      },
    }));

    expect((await loadSettings()).appearance.theme).toBe("nord");

    const reset = await resetSettings();
    expect(reset).toEqual(createDefaultUserSettings());
    expect(await loadSettings()).toEqual(createDefaultUserSettings());
  });

  it("notifica listeners quando settings mudam em storage.local e ignora outras chaves/áreas", async () => {
    const listener = vi.fn();
    const unsubscribe = subscribeSettings(listener);

    await saveBackgroundImage("data:image/png;base64,AAA");
    expect(listener).not.toHaveBeenCalled();

    await updateSettings((current) => ({
      ...current,
      appearance: {
        ...current.appearance,
        theme: "midnight",
      },
    }));

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener.mock.calls[0]?.[0].appearance.theme).toBe("midnight");

    unsubscribe();

    await updateSettings((current) => ({
      ...current,
      appearance: {
        ...current.appearance,
        theme: "soft-paper",
      },
    }));

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("gerencia backgroundImage em uma chave separada sem interferir nas settings", async () => {
    expect(await loadBackgroundImage()).toBeNull();

    const dataUrl = "data:image/webp;base64,UklGRh4AAABXRUJQVlA4";
    await saveBackgroundImage(dataUrl);

    expect(await loadBackgroundImage()).toBe(dataUrl);
    const raw = await browser.storage.local.get([
      SETTINGS_STORAGE_KEY,
      BACKGROUND_IMAGE_STORAGE_KEY,
    ]);
    expect(raw[SETTINGS_STORAGE_KEY]).toBeUndefined();
    expect(raw[BACKGROUND_IMAGE_STORAGE_KEY]).toBe(dataUrl);

    await clearBackgroundImage();
    expect(await loadBackgroundImage()).toBeNull();

    await saveBackgroundImage(dataUrl);
    expect(await saveBackgroundImage(null)).toBeNull();
    expect(await loadBackgroundImage()).toBeNull();
  });
});
