import { useEffect, useState } from "react";
import {
  formatDate,
  formatTime,
  getMsUntilNextMinute,
} from "@/app/config/clock";

export interface ClockState {
  now: Date;
  time: string;
  date: string;
  isoDateTime: string;
}

/**
 * Hook para fornecer o estado do relógio, incluindo a hora atual, data e representação ISO.
 * O hook atualiza automaticamente a cada minuto e também quando a aba do navegador se torna visível.
 */
export function useClock(): ClockState {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    // Função para limpar o timeout agendado, se houver
    const clearScheduledTick = () => {
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
    };

    // Função para agendar a próxima atualização do relógio
    const scheduleNextTick = () => {
      clearScheduledTick();

      const delay = getMsUntilNextMinute(new Date());
      timeoutId = setTimeout(() => {
        setNow(new Date());
        scheduleNextTick();
      }, delay);
    };

    // Função para lidar com a mudança de visibilidade da aba do navegador
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        setNow(new Date());
        scheduleNextTick();
      }
    };

    scheduleNextTick();
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      clearScheduledTick();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  return {
    now,
    time: formatTime(now),
    date: formatDate(now),
    isoDateTime: now.toISOString(),
  };
}
