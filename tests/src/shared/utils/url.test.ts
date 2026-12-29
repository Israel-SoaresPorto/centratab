import { describe, expect, it } from "vitest";
import {
  isValidHostname,
  isValidIpv4,
  normalizeHttpUrlInput,
  parseSafeHttpUrl,
} from "@/shared/utils/url";

describe("parseSafeHttpUrl", () => {
  it("aceita apenas URLs http e https", () => {
    expect(parseSafeHttpUrl("https://github.com")?.href).toBe(
      "https://github.com/",
    );
    expect(parseSafeHttpUrl("http://localhost:3000")?.href).toBe(
      "http://localhost:3000/",
    );
    expect(parseSafeHttpUrl("javascript:alert(1)")).toBeNull();
    expect(parseSafeHttpUrl("data:text/html,<h1>x</h1>")).toBeNull();
    expect(parseSafeHttpUrl("url-invalida")).toBeNull();
    expect(parseSafeHttpUrl("")).toBeNull();
  });
});

describe("isValidIpv4", () => {
  it("aceita endereços IPv4 válidos", () => {
    expect(isValidIpv4("0.0.0.0")).toBe(true);
    expect(isValidIpv4("127.0.0.1")).toBe(true);
    expect(isValidIpv4("192.168.0.1")).toBe(true);
    expect(isValidIpv4("255.255.255.255")).toBe(true);
  });

  it("rejeita endereços IPv4 inválidos", () => {
    expect(isValidIpv4("")).toBe(false);
    expect(isValidIpv4("127.0.0")).toBe(false);
    expect(isValidIpv4("127.0.0.1.1")).toBe(false);
    expect(isValidIpv4("256.0.0.1")).toBe(false);
    expect(isValidIpv4("999.999.999.999")).toBe(false);
    expect(isValidIpv4("192.168.a.1")).toBe(false);
  });
});

describe("isValidHostname", () => {
  it("aceita localhost, domínios válidos, punycode, IPv4 e IPv6 válidos", () => {
    expect(isValidHostname("localhost")).toBe(true);
    expect(isValidHostname("LOCALHOST")).toBe(true);
    expect(isValidHostname("github.com")).toBe(true);
    expect(isValidHostname("docs.google.com")).toBe(true);
    expect(isValidHostname("example.xn--p1ai")).toBe(true);
    expect(isValidHostname("127.0.0.1")).toBe(true);
    expect(isValidHostname("[::1]")).toBe(true);
    expect(isValidHostname("[2001:db8::1]")).toBe(true);
  });

  it("rejeita hostnames malformados, sem TLD válido ou IPv6 inválidos", () => {
    expect(isValidHostname("")).toBe(false);
    expect(isValidHostname("github")).toBe(false);
    expect(isValidHostname(".")).toBe(false);
    expect(isValidHostname(".example.com")).toBe(false);
    expect(isValidHostname("example.com.")).toBe(false);
    expect(isValidHostname("a..b.com")).toBe(false);
    expect(isValidHostname("-example.com")).toBe(false);
    expect(isValidHostname("example-.com")).toBe(false);
    expect(isValidHostname("example.c")).toBe(false);
    expect(isValidHostname("999.999.999.999")).toBe(false);
    expect(isValidHostname("[]")).toBe(false);
    expect(isValidHostname("[foo]")).toBe(false);
    expect(isValidHostname("[::1]/[x]")).toBe(false);
    expect(isValidHostname("[::1]:3000")).toBe(false);
  });
});

describe("normalizeHttpUrlInput", () => {
  it("normaliza URLs com e sem protocolo, incluindo IPv6 e punycode com porta", () => {
    expect(normalizeHttpUrlInput("github.com")).toEqual({
      ok: true,
      value: "https://github.com/",
    });
    expect(
      normalizeHttpUrlInput("  http://localhost:3000/app?x=1#top  "),
    ).toEqual({
      ok: true,
      value: "http://localhost:3000/app?x=1#top",
    });
    expect(normalizeHttpUrlInput("example.xn--p1ai:8080/painel")).toEqual({
      ok: true,
      value: "https://example.xn--p1ai:8080/painel",
    });
    expect(normalizeHttpUrlInput("[::1]:3000")).toEqual({
      ok: true,
      value: "https://[::1]:3000/",
    });
    expect(normalizeHttpUrlInput("192.168.0.1:8080")).toEqual({
      ok: true,
      value: "https://192.168.0.1:8080/",
    });
  });

  it("retorna códigos de erro apropriados para entradas inválidas ou bloqueadas", () => {
    expect(normalizeHttpUrlInput("")).toEqual({ ok: false, code: "empty" });
    expect(normalizeHttpUrlInput("   ")).toEqual({ ok: false, code: "empty" });
    expect(normalizeHttpUrlInput("https://github.com/meu repo")).toEqual({
      ok: false,
      code: "whitespace",
    });
    expect(normalizeHttpUrlInput("javascript:alert(1)")).toEqual({
      ok: false,
      code: "unsupported_protocol",
    });
    expect(normalizeHttpUrlInput("ftp://example.com")).toEqual({
      ok: false,
      code: "unsupported_protocol",
    });

    const invalidInputs = [
      "123",
      "1.2",
      "1.2.3",
      "0x7f000001",
      "0177.0.0.1",
      "https://123",
      "https://1.2.3",
      "atalho",
      "//example.com",
      "://example.com",
      ":8080",
      "[foo]",
    ];

    for (const input of invalidInputs) {
      expect(
        normalizeHttpUrlInput(input),
        `Esperava invalid_url para "${input}"`,
      ).toEqual({
        ok: false,
        code: "invalid_url",
      });
    }
  });
});
