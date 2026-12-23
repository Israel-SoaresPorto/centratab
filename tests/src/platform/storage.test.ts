import { describe, expect, it, vi } from "vitest";
import { browser } from "wxt/browser";
import {
  createDefaultUserSettings,
  UnsupportedSettingsVersionError,
} from "@/app/settings/schema";
import {
  loadSettings,
  resetSettings,
  SETTINGS_STORAGE_KEY,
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

  it("aplica fallback seguro se browser.storage.local.get falhar na leitura", async () => {
    const getSpy = vi
      .spyOn(browser.storage.local, "get")
      .mockRejectedValueOnce(new Error("Storage indisponível"));

    const loaded = await loadSettings();

    expect(loaded).toEqual(createDefaultUserSettings());
    getSpy.mockRestore();
  });

  it("aborta updateSettings e não sobrescreve dados se a leitura falhar", async () => {
    const original = {
      ...createDefaultUserSettings(),
      appearance: {
        ...createDefaultUserSettings().appearance,
        theme: "nord" as const,
      },
    };
    await saveSettings(original);

    const getSpy = vi
      .spyOn(browser.storage.local, "get")
      .mockRejectedValueOnce(new Error("Falha transitória"));
    const setSpy = vi.spyOn(browser.storage.local, "set");

    await expect(
      updateSettings((current) => ({
        ...current,
        appearance: {
          ...current.appearance,
          theme: "dracula",
        },
      })),
    ).rejects.toThrow("Falha transitória");

    expect(setSpy).not.toHaveBeenCalled();
    getSpy.mockRestore();
    setSpy.mockRestore();

    expect((await loadSettings()).appearance.theme).toBe("nord");
  });

  it("não sobrescreve configurações de uma versão futura ou desconhecida durante updateSettings", async () => {
    const futurePayload = {
      version: 2,
      appearance: { theme: "future-theme" },
    };
    await browser.storage.local.set({
      [SETTINGS_STORAGE_KEY]: futurePayload,
    });

    await expect(
      updateSettings((current) => ({
        ...current,
        appearance: {
          ...current.appearance,
          theme: "dracula",
        },
      })),
    ).rejects.toThrow(UnsupportedSettingsVersionError);

    const rawStored = await browser.storage.local.get(SETTINGS_STORAGE_KEY);
    expect(rawStored[SETTINGS_STORAGE_KEY]).toEqual(futurePayload);
  });

  it("serializa atualizações concorrentes sem perder alterações", async () => {
    await Promise.all([
      updateSettings((current) => ({
        ...current,
        appearance: {
          ...current.appearance,
          theme: "dracula",
        },
      })),
      updateSettings((current) => ({
        ...current,
        appearance: {
          ...current.appearance,
          density: "compact",
        },
      })),
      updateSettings((current) => ({
        ...current,
        shortcuts: [],
      })),
    ]);

    const finalSettings = await loadSettings();
    expect(finalSettings.appearance.theme).toBe("dracula");
    expect(finalSettings.appearance.density).toBe("compact");
    expect(finalSettings.shortcuts).toEqual([]);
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

  it("notifica listeners quando settings mudam em storage.local e ignora outras chaves", async () => {
    const listener = vi.fn();
    const unsubscribe = subscribeSettings(listener);

    await browser.storage.local.set({ "centratab:other": "valor" });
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
});
