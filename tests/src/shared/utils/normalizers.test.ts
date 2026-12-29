import { describe, expect, it } from "vitest";
import { normalizeNonEmptyString } from "@/shared/utils/normalizers";

describe("normalizeNonEmptyString", () => {
  it("retorna null para valores que não são strings", () => {
    expect(normalizeNonEmptyString(undefined)).toBeNull();
    expect(normalizeNonEmptyString(null)).toBeNull();
    expect(normalizeNonEmptyString(42)).toBeNull();
    expect(normalizeNonEmptyString({})).toBeNull();
    expect(normalizeNonEmptyString([])).toBeNull();
  });

  it("retorna a string sem espaços em branco para strings não vazias", () => {
    expect(normalizeNonEmptyString("  hello  ")).toBe("hello");
    expect(normalizeNonEmptyString("\nworld\n")).toBe("world");
  });
});
