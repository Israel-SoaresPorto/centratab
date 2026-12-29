import { cn } from "@/shared/utils/cn";
import { useClock } from "./use-clock";

export interface ClockProps {
  className?: string;
}

/**
 * Componente de relógio que exibe a hora e a data atual.
 */
export function Clock({ className }: ClockProps) {
  const { time, date, isoDateTime } = useClock();

  return (
    <section
      aria-label="Relógio e data"
      data-slot="background-readable-text"
      className={cn(
        "flex flex-col items-center gap-2 text-center select-none",
        className,
      )}
    >
      <time
        dateTime={isoDateTime}
        className="text-6xl leading-none font-light tracking-tight text-foreground tabular-nums"
      >
        {time}
      </time>
      <p className="text-base text-muted-foreground first-letter:uppercase">
        {date}
      </p>
    </section>
  );
}
