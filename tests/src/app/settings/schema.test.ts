import { describe, expect, it } from "vitest";
import { DEFAULT_SHORTCUTS } from "@/app/config/shortcuts";
import {
  createDefaultUserSettings,
  DEFAULT_APPEARANCE_SETTINGS,
  DEFAULT_FEATURES_SETTINGS,
  migrateSettings,
  normalizeUserSettings,
  parseUserSettings,
  SETTINGS_SCHEMA_VERSION,
  UnsupportedSettingsVersionError,
} from "@/app/settings/schema";

describe("settings schema", () => {
  it("retorna os padrões da v1 quando o dado está ausente ou corrompido", () => {
    const expected = createDefaultUserSettings();

    expect(normalizeUserSettings(undefined)).toEqual(expected);
    expect(normalizeUserSettings(null)).toEqual(expected);
    expect(normalizeUserSettings("corrompido")).toEqual(expected);
    expect(normalizeUserSettings(42)).toEqual(expected);
    expect(normalizeUserSettings([])).toEqual(expected);
  });

  it("aplica fallback completo quando a versão do schema é incompatível", () => {
    const expected = createDefaultUserSettings();

    expect(
      normalizeUserSettings({
        version: 99,
        appearance: { theme: "dracula" },
      }),
    ).toEqual(expected);

    expect(
      normalizeUserSettings({
        version: "1",
        appearance: { theme: "nord" },
      }),
    ).toEqual(expected);
  });

  it("cria cópias independentes dos padrões", () => {
    const first = createDefaultUserSettings();
    const second = createDefaultUserSettings();

    first.features.clock = false;
    first.shortcuts.pop();
    first.appearance.theme = "dracula";

    expect(second.features).toEqual(DEFAULT_FEATURES_SETTINGS);
    expect(second.shortcuts).toHaveLength(DEFAULT_SHORTCUTS.length);
    expect(second.appearance).toEqual(DEFAULT_APPEARANCE_SETTINGS);
  });

  it("preserva configurações válidas completas incluindo grupos de atalhos", () => {
    const normalized = normalizeUserSettings({
      version: SETTINGS_SCHEMA_VERSION,
      features: {
        clock: false,
      },
      shortcutGroups: [
        { id: "dev", title: "Desenvolvimento" },
        { id: "docs", title: "Documentação" },
      ],
      shortcuts: [
        {
          id: "gh",
          title: "GitHub",
          url: "https://github.com",
          groupId: "dev",
        },
        {
          id: "mdn",
          title: "MDN",
          url: "https://developer.mozilla.org",
          groupId: null,
        },
      ],
      appearance: {
        theme: "nord",
        colorMode: "dark",
        fontFamily: "mono",
        fontScale: "lg",
        density: "compact",
        hasBackgroundImage: true,
      },
    });

    expect(normalized).toEqual({
      version: 1,
      features: {
        clock: false,
      },
      shortcutGroups: [
        { id: "dev", title: "Desenvolvimento" },
        { id: "docs", title: "Documentação" },
      ],
      shortcuts: [
        {
          id: "gh",
          title: "GitHub",
          url: "https://github.com",
          groupId: "dev",
        },
        {
          id: "mdn",
          title: "MDN",
          url: "https://developer.mozilla.org",
          groupId: null,
        },
      ],
      appearance: {
        theme: "nord",
        colorMode: "dark",
        fontFamily: "mono",
        fontScale: "lg",
        density: "compact",
        hasBackgroundImage: true,
      },
    });
  });

  it("aplica fallback campo a campo para dados parciais", () => {
    const normalized = normalizeUserSettings({
      version: 1,
      appearance: {
        theme: "soft-paper",
        density: "invalida",
      },
    });

    expect(normalized.features).toEqual(DEFAULT_FEATURES_SETTINGS);
    expect(normalized.shortcuts).toHaveLength(DEFAULT_SHORTCUTS.length);
    expect(normalized.shortcutGroups).toEqual([]);
    expect(normalized.appearance).toEqual({
      ...DEFAULT_APPEARANCE_SETTINGS,
      theme: "soft-paper",
    });
  });

  it("normaliza hasBackgroundImage com fallback seguro para false", () => {
    expect(
      normalizeUserSettings({
        version: 1,
        appearance: {
          hasBackgroundImage: true,
        },
      }).appearance.hasBackgroundImage,
    ).toBe(true);

    expect(
      normalizeUserSettings({
        version: 1,
        appearance: {
          hasBackgroundImage: "invalido",
        },
      }).appearance.hasBackgroundImage,
    ).toBe(false);

    expect(
      normalizeUserSettings({
        version: 1,
        appearance: {},
      }).appearance.hasBackgroundImage,
    ).toBe(false);
  });

  it("normaliza features com fallback seguro quando valores são inválidos", () => {
    expect(
      normalizeUserSettings({
        version: 1,
        features: {
          clock: "nao-booleano",
        },
      }).features,
    ).toEqual({
      clock: true,
    });

    expect(
      normalizeUserSettings({
        version: 1,
        features: null,
      }).features,
    ).toEqual({
      clock: true,
    });

    expect(
      normalizeUserSettings({
        version: 1,
        features: {
          clock: false,
        },
      }).features,
    ).toEqual({
      clock: false,
    });
  });

  it("descarta atalhos inválidos ou perigosos e limpa groupId órfão", () => {
    const normalized = normalizeUserSettings({
      version: 1,
      shortcutGroups: [
        { id: "work", title: "Trabalho" },
        { id: "work", title: "Duplicado" },
        { id: " ", title: "Vazio" },
      ],
      shortcuts: [
        {
          id: "xss",
          title: "Malicioso",
          url: "javascript:alert(1)",
          groupId: "work",
        },
        {
          id: "invalid-url",
          title: "Sem protocolo",
          url: "github.com",
        },
        {
          id: "ok",
          title: "  GitHub  ",
          url: " https://github.com ",
          groupId: "grupo-inexistente",
        },
        {
          id: "ok",
          title: "Duplicado",
          url: "https://example.com",
        },
      ],
    });

    expect(normalized.shortcutGroups).toEqual([
      { id: "work", title: "Trabalho" },
    ]);
    expect(normalized.shortcuts).toEqual([
      {
        id: "ok",
        title: "GitHub",
        url: "https://github.com",
        groupId: null,
      },
    ]);
  });

  it("faz fallback para atalhos padrão se todos os itens forem inválidos, mas preserva array vazio", () => {
    const allInvalid = normalizeUserSettings({
      version: 1,
      shortcuts: [{ id: "bad", title: "Bad", url: "javascript:void(0)" }],
    });
    expect(allInvalid.shortcuts).toHaveLength(DEFAULT_SHORTCUTS.length);

    const intentionallyEmpty = normalizeUserSettings({
      version: 1,
      shortcuts: [],
    });
    expect(intentionallyEmpty.shortcuts).toEqual([]);
  });

  it("migra dados v1/sem versão e lança UnsupportedSettingsVersionError para versões incompatíveis", () => {
    expect(migrateSettings(null)).toBeNull();
    expect(migrateSettings("invalido")).toBeNull();

    const withoutVersion = { appearance: { theme: "nord" } };
    expect(migrateSettings(withoutVersion)).toBe(withoutVersion);

    const v1 = { version: 1, appearance: { theme: "dracula" } };
    expect(migrateSettings(v1)).toBe(v1);

    expect(() => migrateSettings({ version: 2 })).toThrow(
      UnsupportedSettingsVersionError,
    );
    expect(() => parseUserSettings({ version: 99 })).toThrow(
      UnsupportedSettingsVersionError,
    );
  });
});
