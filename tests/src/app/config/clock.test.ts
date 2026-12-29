import { describe, expect, it } from "vitest";
import {
  formatDate,
  formatTime,
  getMsUntilNextMinute,
} from "@/app/config/clock";

describe("config/clock", () => {
  it("formata a hora em 24h (HH:mm) e a data em pt-BR", () => {
    const date = new Date(2026, 11, 20, 9, 5, 0, 0);

    expect(formatTime(date)).toBe("09:05");
    expect(formatDate(date)).toBe("domingo, 20 de dezembro");
  });

  it("calcula os milissegundos exatos até a próxima virada de minuto", () => {
    expect(getMsUntilNextMinute(new Date(2026, 11, 20, 9, 5, 0, 0))).toBe(
      60_000,
    );
    expect(getMsUntilNextMinute(new Date(2026, 11, 20, 9, 5, 15, 250))).toBe(
      44_750,
    );
    expect(getMsUntilNextMinute(new Date(2026, 11, 20, 9, 5, 59, 999))).toBe(1);
  });
});
