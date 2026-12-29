import { describe, expect, it } from "vitest";
import {
  createSettingsExportFilename,
  MAX_SETTINGS_IMPORT_BYTES,
  mergeImportedSettings,
  parseImportedSettingsJson,
  serializeSettingsForExport,
  toExportableUserSettings,
  validateSettingsImportFile,
} from "@/app/settings/backup";
import {
  createDefaultUserSettings,
  SETTINGS_SCHEMA_VERSION,
  type UserSettings,
} from "@/app/settings/schema";

function createCustomSettings(): UserSettings {
  return {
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
        title: "MDN Web Docs",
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
  };
}

describe("settings backup", () => {
  describe("createSettingsExportFilename", () => {
    it("gera o nome do arquivo com data local formatada em YYYY-MM-DD", () => {
      const date = new Date(2026, 0, 5);
      expect(createSettingsExportFilename(date)).toBe(
        "centratab-config-2026-01-05.json",
      );
    });
  });

  describe("exportação (toExportableUserSettings / serializeSettingsForExport)", () => {
    it("omite appearance.hasBackgroundImage e preserva todos os demais campos", () => {
      const settings = createCustomSettings();
      const exportable = toExportableUserSettings(settings);

      expect(exportable).toEqual({
        version: 1,
        features: { clock: false },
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
            title: "MDN Web Docs",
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
        },
      });
      expect("hasBackgroundImage" in exportable.appearance).toBe(false);
    });

    it("serializa em JSON legível com indentação de 2 espaços", () => {
      const settings = createCustomSettings();
      const serialized = serializeSettingsForExport(settings);

      expect(serialized).toContain('\n  "version": 1,');
      expect(serialized).not.toContain("hasBackgroundImage");
      expect(JSON.parse(serialized)).toEqual(
        toExportableUserSettings(settings),
      );
    });
  });

  describe("validateSettingsImportFile", () => {
    it("aceita arquivo dentro do limite de tamanho", () => {
      expect(validateSettingsImportFile({ size: 256 })).toEqual({
        ok: true,
        value: true,
      });
    });

    it("rejeita arquivo vazio ou acima do limite máximo", () => {
      expect(validateSettingsImportFile({ size: 0 })).toEqual({
        ok: false,
        error: "O arquivo selecionado está vazio.",
      });

      expect(
        validateSettingsImportFile({ size: MAX_SETTINGS_IMPORT_BYTES + 1 }),
      ).toEqual({
        ok: false,
        error: "O arquivo excede o limite máximo de 1 MB.",
      });
    });
  });

  describe("parseImportedSettingsJson", () => {
    it("faz round-trip completo de um JSON exportado", () => {
      const settings = createCustomSettings();
      const json = serializeSettingsForExport(settings);

      const result = parseImportedSettingsJson(json);
      expect(result).toEqual({
        ok: true,
        value: toExportableUserSettings(settings),
      });
    });

    it("aceita lista vazia de atalhos e grupos e descarta hasBackgroundImage booleano se presente", () => {
      const json = JSON.stringify({
        version: 1,
        features: { clock: true },
        shortcutGroups: [],
        shortcuts: [],
        appearance: {
          theme: "dracula",
          colorMode: "system",
          fontFamily: "sans",
          fontScale: "md",
          density: "spacious",
          hasBackgroundImage: true,
        },
      });

      const result = parseImportedSettingsJson(json);
      expect(result).toEqual({
        ok: true,
        value: {
          version: 1,
          features: { clock: true },
          shortcutGroups: [],
          shortcuts: [],
          appearance: {
            theme: "dracula",
            colorMode: "system",
            fontFamily: "sans",
            fontScale: "md",
            density: "spacious",
          },
        },
      });
    });

    it("rejeita JSON malformado", () => {
      const result = parseImportedSettingsJson("{ invalido");
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error).toContain("JSON válido");
      }
    });

    it("rejeita raiz que não seja objeto JSON", () => {
      for (const raw of ["null", "[]", '"texto"', "123"]) {
        const result = parseImportedSettingsJson(raw);
        expect(result.ok).toBe(false);
      }
    });

    it("rejeita versão ausente ou incompatível", () => {
      const base = toExportableUserSettings(createDefaultUserSettings());
      const withoutVersion = { ...base, version: undefined };
      const missingRes = parseImportedSettingsJson(
        JSON.stringify(withoutVersion),
      );
      expect(missingRes.ok).toBe(false);

      const futureRes = parseImportedSettingsJson(
        JSON.stringify({ ...base, version: 2 }),
      );
      expect(futureRes.ok).toBe(false);
      if (!futureRes.ok) {
        expect(futureRes.error).toContain("Versão de configurações");
      }
    });

    it("rejeita features ausente ou com clock inválido", () => {
      const base = toExportableUserSettings(createDefaultUserSettings());

      expect(
        parseImportedSettingsJson(JSON.stringify({ ...base, features: null }))
          .ok,
      ).toBe(false);

      expect(
        parseImportedSettingsJson(
          JSON.stringify({ ...base, features: { clock: "sim" } }),
        ).ok,
      ).toBe(false);
    });

    it("rejeita campos inválidos em appearance", () => {
      const base = toExportableUserSettings(createDefaultUserSettings());

      const invalidCases = [
        null,
        { ...base.appearance, theme: "inexistente" },
        { ...base.appearance, colorMode: "auto" },
        { ...base.appearance, fontFamily: "comic-sans" },
        { ...base.appearance, fontScale: "xl" },
        { ...base.appearance, density: "ultra" },
        { ...base.appearance, hasBackgroundImage: "true" },
      ];

      for (const appearance of invalidCases) {
        expect(
          parseImportedSettingsJson(JSON.stringify({ ...base, appearance })).ok,
        ).toBe(false);
      }
    });

    it("rejeita shortcutGroups inválidos ou com IDs duplicados", () => {
      const base = toExportableUserSettings(createDefaultUserSettings());

      expect(
        parseImportedSettingsJson(
          JSON.stringify({ ...base, shortcutGroups: "nao-array" }),
        ).ok,
      ).toBe(false);

      expect(
        parseImportedSettingsJson(
          JSON.stringify({
            ...base,
            shortcutGroups: [{ id: " ", title: "Trabalho" }],
          }),
        ).ok,
      ).toBe(false);

      expect(
        parseImportedSettingsJson(
          JSON.stringify({
            ...base,
            shortcutGroups: [
              { id: "work", title: "Trabalho" },
              { id: "work", title: "Duplicado" },
            ],
          }),
        ).ok,
      ).toBe(false);
    });

    it("rejeita atalhos com URL perigosa, ID duplicado ou groupId inexistente", () => {
      const base = toExportableUserSettings(createDefaultUserSettings());

      // URL javascript:
      const xssRes = parseImportedSettingsJson(
        JSON.stringify({
          ...base,
          shortcuts: [
            {
              id: "xss",
              title: "Malicioso",
              url: "javascript:alert(1)",
              groupId: null,
            },
          ],
        }),
      );
      expect(xssRes.ok).toBe(false);

      // ID duplicado
      const dupRes = parseImportedSettingsJson(
        JSON.stringify({
          ...base,
          shortcuts: [
            {
              id: "gh",
              title: "GitHub",
              url: "https://github.com",
              groupId: null,
            },
            {
              id: "gh",
              title: "Outro",
              url: "https://example.com",
              groupId: null,
            },
          ],
        }),
      );
      expect(dupRes.ok).toBe(false);

      // groupId órfão
      const orphanRes = parseImportedSettingsJson(
        JSON.stringify({
          ...base,
          shortcutGroups: [{ id: "dev", title: "Dev" }],
          shortcuts: [
            {
              id: "gh",
              title: "GitHub",
              url: "https://github.com",
              groupId: "grupo-inexistente",
            },
          ],
        }),
      );
      expect(orphanRes.ok).toBe(false);

      // groupId undefined
      const missingGroupIdRes = parseImportedSettingsJson(
        JSON.stringify({
          ...base,
          shortcuts: [
            {
              id: "gh",
              title: "GitHub",
              url: "https://github.com",
            },
          ],
        }),
      );
      expect(missingGroupIdRes.ok).toBe(false);
    });
  });

  describe("mergeImportedSettings", () => {
    it("aplica os dados importados preservando hasBackgroundImage local", () => {
      const current: UserSettings = {
        ...createDefaultUserSettings(),
        appearance: {
          ...createDefaultUserSettings().appearance,
          hasBackgroundImage: true,
        },
      };

      const imported = toExportableUserSettings({
        ...createCustomSettings(),
        appearance: {
          ...createCustomSettings().appearance,
          hasBackgroundImage: false,
        },
      });

      const merged = mergeImportedSettings(current, imported);

      expect(merged).toEqual({
        ...imported,
        appearance: {
          ...imported.appearance,
          hasBackgroundImage: true,
        },
      });
    });
  });
});
