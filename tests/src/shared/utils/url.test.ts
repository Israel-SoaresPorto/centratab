import { describe, expect, it } from "vitest";
import { parseSafeHttpUrl } from "@/shared/utils/url";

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
