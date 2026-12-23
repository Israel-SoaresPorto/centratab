import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  PanelProvider,
  usePanels,
} from "@/shared/components/expandable-panel/panel-context";

function wrapper({ children }: { children: ReactNode }) {
  return <PanelProvider>{children}</PanelProvider>;
}

describe("shared/components/expandable-panel/panel-context", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("lança erro quando usePanels é usado fora de PanelProvider", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() => renderHook(() => usePanels())).toThrow(
      "usePanels deve ser usado dentro de um PanelProvider.",
    );
  });

  it("inicia sem nenhum painel aberto", () => {
    const { result } = renderHook(() => usePanels(), { wrapper });

    expect(result.current.activePanelId).toBeNull();
    expect(result.current.isAnyPanelOpen).toBe(false);
    expect(result.current.isPanelOpen("settings")).toBe(false);
  });

  it("abre um painel e mantém apenas um painel aberto por vez", () => {
    const { result } = renderHook(() => usePanels(), { wrapper });

    act(() => {
      result.current.openPanel("settings");
    });

    expect(result.current.activePanelId).toBe("settings");
    expect(result.current.isAnyPanelOpen).toBe(true);
    expect(result.current.isPanelOpen("settings")).toBe(true);
    expect(result.current.isPanelOpen("shortcuts")).toBe(false);

    act(() => {
      result.current.openPanel("shortcuts");
    });

    expect(result.current.activePanelId).toBe("shortcuts");
    expect(result.current.isAnyPanelOpen).toBe(true);
    expect(result.current.isPanelOpen("settings")).toBe(false);
    expect(result.current.isPanelOpen("shortcuts")).toBe(true);
  });

  it("closePanel(id) fecha apenas o painel correspondente sem afetar outro painel ativo", () => {
    const { result } = renderHook(() => usePanels(), { wrapper });

    act(() => {
      result.current.openPanel("settings");
    });

    act(() => {
      result.current.closePanel("shortcuts");
    });

    expect(result.current.activePanelId).toBe("settings");
    expect(result.current.isAnyPanelOpen).toBe(true);

    act(() => {
      result.current.closePanel("settings");
    });

    expect(result.current.activePanelId).toBeNull();
    expect(result.current.isAnyPanelOpen).toBe(false);
  });

  it("closePanel() sem argumento fecha o painel atualmente aberto", () => {
    const { result } = renderHook(() => usePanels(), { wrapper });

    act(() => {
      result.current.openPanel("settings");
    });

    act(() => {
      result.current.closePanel();
    });

    expect(result.current.activePanelId).toBeNull();
    expect(result.current.isAnyPanelOpen).toBe(false);
  });
});
