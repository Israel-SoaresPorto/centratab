export const CLOCK_LOCALE = "pt-BR";

const TIME_FORMATTER = new Intl.DateTimeFormat(CLOCK_LOCALE, {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const DATE_FORMATTER = new Intl.DateTimeFormat(CLOCK_LOCALE, {
  weekday: "long",
  day: "numeric",
  month: "long",
});

/**
 * Formata a hora de um objeto Date para uma string no formato "HH:mm" (24 horas).
 */
export function formatTime(date: Date): string {
  return TIME_FORMATTER.format(date);
}

/**
 * Formata a data de um objeto Date para uma string no formato "weekday, day month".
 */
export function formatDate(date: Date): string {
  return DATE_FORMATTER.format(date);
}

/**
 * Calcula o número de milissegundos restantes até o próximo minuto.
 */
export function getMsUntilNextMinute(date: Date): number {
  const elapsedMsInMinute =
    date.getSeconds() * 1_000 + date.getMilliseconds();
  return 60_000 - elapsedMsInMinute;
}
