import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import React from "react";
import { useClock } from "@/features/clock/use-clock";

function setVisibilityState(state: "visible" | "hidden") {
  Object.defineProperty(document, "visibilityState", {
    value: state,
    configurable: true,
  });
  document.dispatchEvent(new Event("visibilitychange"));
}

describe("useClock", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    setVisibilityState("visible");
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it("inicializa imediatamente com o tempo atual", () => {
    const initialTime = new Date(2026, 0, 1, 12, 0, 0, 0); // 1 de janeiro de 2026 às 12:00:00
    vi.setSystemTime(initialTime);

    const { result } = renderHook(() => useClock());

    expect(result.current.time).toBe("12:00");
    expect(result.current.date).toBe("quinta-feira, 1 de janeiro");
    expect(result.current.isoDateTime).toBe(initialTime.toISOString());
  });

  it("sincroniza exatamente na virada de minuto e reagenda a próxima atualização", () => {
    vi.setSystemTime(new Date(2026, 0, 1, 12, 0, 15, 250)); // 1 de janeiro de 2026 às 12:00:00

    const { result } = renderHook(() => useClock());

    act(() => {
      vi.advanceTimersByTime(44_749); // Avança 44.749 ms (até 12:00:44.749)
    });

    expect(result.current.time).toBe("12:00");

    act(() => {
      vi.advanceTimersByTime(1); // Avança 1 ms (até 12:00:44.750)
    });

    expect(result.current.time).toBe("12:01");

    act(() => {
      vi.advanceTimersByTime(60_000); // Avança 59.999 ms (até 12:01:44.749)
    });

    expect(result.current.time).toBe("12:02");
  });

  it("atualiza corretamente em virada de dia", () => {
    vi.setSystemTime(new Date(2026, 0, 1, 23, 59, 0, 0)); // 1 de janeiro de 2026 às 23:59:00

    const { result } = renderHook(() => useClock());

    expect(result.current.time).toBe("23:59");
    expect(result.current.date).toBe("quinta-feira, 1 de janeiro");

    act(() => {
      vi.advanceTimersByTime(60_000); // Avança 1 minuto
    });

    expect(result.current.time).toBe("00:00");
    expect(result.current.date).toBe("sexta-feira, 2 de janeiro");
  });

  it("resincroniza corretamente quando a aba do navegador se torna visível", () => {
    vi.setSystemTime(new Date(2026, 0, 1, 12, 0, 0, 0)); // 1 de janeiro de 2026 às 12:00:00

    const { result } = renderHook(() => useClock());

    // Simula a aba ficando invisível
    vi.setSystemTime(new Date(2026, 0, 1, 12, 5, 0, 0)); // Avança o tempo para 12:05:00
    act(() => {
      setVisibilityState("hidden");
    });
    expect(result.current.time).toBe("12:00"); // Ainda mostra o tempo antigo

    // Simula a aba se tornando visível novamente
    act(() => {
      setVisibilityState("visible");
    });

    expect(result.current.time).toBe("12:05");
    expect(vi.getTimerCount()).toBe(1); // Verifica se há apenas um timer ativo
  });

  it("remove event listener e limpa timers ao desmontar, sem aviso de erros", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const removeEventListenerSpy = vi.spyOn(document, "removeEventListener");

    vi.setSystemTime(new Date(2026, 11, 20, 9, 30, 0, 0));

    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <React.StrictMode>{children}</React.StrictMode>
    );

    const { unmount } = renderHook(() => useClock(), { wrapper });
    expect(vi.getTimerCount()).toBe(1);
    expect(removeEventListenerSpy).not.toHaveBeenCalled();

    unmount();
  
    expect(vi.getTimerCount()).toBe(0);
    expect(removeEventListenerSpy).toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(120_000);
      document.dispatchEvent(new Event("visibilitychange"));
    });

    expect(errorSpy).not.toHaveBeenCalled();
    expect(warnSpy).not.toHaveBeenCalled();
  });
});
