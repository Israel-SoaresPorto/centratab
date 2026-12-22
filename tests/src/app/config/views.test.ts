import { describe, expect, it, vi } from "vitest";
import { isViewId, normalizeViewsSettings } from "@/app/config/views";

vi.mock("@/app/config/views", async (importOriginal) => ({
  ...(await importOriginal()),
  ENABLED_VIEWS: ["home"],
}));

vi.mock("@/app/types", () => ({
  VIEW_IDS: ["home", "settings"],
}));

describe("isViewId", () => {
  it("retorna verdadeiro para IDs de visualização válidos", () => {
    expect(isViewId("home")).toBe(true);
    expect(isViewId("settings")).toBe(true);
  });

  it("retorna falso para IDs de visualização inválidos", () => {
    expect(isViewId("invalid")).toBe(false);
    expect(isViewId(123)).toBe(false);
    expect(isViewId(null)).toBe(false);
  });
});

describe("normalizeViewsSettings", () => {
  it("retorna configurações padrão para entrada não é um registro", () => {
    const result = normalizeViewsSettings(null);
    expect(result.enabled).toEqual(["home"]);
    expect(result.lastActiveId).toEqual("home");
  });

  it("normaliza as visualizações ativadas e o último ID ativo corretamente", () => {
    const rawSettings = {
      enabled: ["home", "settings", "invalid"],
      lastActiveId: "settings",
    };
    const result = normalizeViewsSettings(rawSettings);
    expect(result.enabled).toEqual(["home", "settings"]);
    expect(result.lastActiveId).toEqual("settings");
  });

  it("lida com array de visualizações ativadas vazio e define lastActiveId como null", () => {
    const rawSettings = {
      enabled: [],
      lastActiveId: "home",
    };
    const result = normalizeViewsSettings(rawSettings);
    expect(result.enabled).toEqual([]);
    expect(result.lastActiveId).toBeNull();
  });

  it("faz fallback para visualizações ativadas padrão se todos os IDs fornecidos forem inválidos", () => {
    const rawSettings = {
      enabled: ["invalid1", "invalid2"],
      lastActiveId: "invalid1",
    };
    const result = normalizeViewsSettings(rawSettings);
    expect(result.enabled).toEqual(["home"]);
    expect(result.lastActiveId).toEqual("home");
  });
});
