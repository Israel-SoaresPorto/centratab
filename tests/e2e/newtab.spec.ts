import { test, expect } from "./fixtures";

test("exibe a extensão na nova aba", async ({ newtabPage }) => {
  expect(await newtabPage.title()).toBe("Nova aba - CentraTab");
});
