import { describe, expect, it } from "vitest";
import { isOneOf, isRecord } from "@/shared/utils/types";

describe("isRecord", () => {
  it("retorna true para objetos simples", () => {
    expect(isRecord({})).toBe(true);
    expect(isRecord({ a: 1, b: "test" })).toBe(true);
  });

  it("retorna false para arrays", () => {
    expect(isRecord([])).toBe(false);
    expect(isRecord([1, 2, 3])).toBe(false);
  });

  it("retorna false para valores primitivos", () => {
    expect(isRecord(null)).toBe(false);
    expect(isRecord(undefined)).toBe(false);
    expect(isRecord(42)).toBe(false);
    expect(isRecord("string")).toBe(false);
    expect(isRecord(true)).toBe(false);
  });
});

describe("isOneOf", () => {
  const validValues = ["apple", "banana", "cherry"] as const;

  it("retorna true para valores que estão na lista", () => {
    expect(isOneOf("apple", validValues)).toBe(true);
    expect(isOneOf("banana", validValues)).toBe(true);
  });

  it("retorna false para valores que não estão na lista", () => {
    expect(isOneOf("orange", validValues)).toBe(false);
    expect(isOneOf("grape", validValues)).toBe(false);
  });

  it("retorna false para tipos diferentes", () => {
    expect(isOneOf(42, validValues)).toBe(false);
    expect(isOneOf(null, validValues)).toBe(false);
  });
});
