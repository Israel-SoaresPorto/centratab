import { afterEach, describe, expect, it, vi } from "vitest";
import { downloadTextFile } from "@/shared/utils/file-download";

describe("downloadTextFile", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("cria Blob, dispara download pelo elemento <a> e revoga a ObjectURL", async () => {
    const createObjectUrlSpy = vi
      .spyOn(URL, "createObjectURL")
      .mockReturnValue("blob:centratab-backup");
    const revokeObjectUrlSpy = vi
      .spyOn(URL, "revokeObjectURL")
      .mockImplementation(() => {});

    let clickedHref = "";
    let clickedDownload = "";
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(function (this: HTMLAnchorElement) {
        clickedHref = this.href;
        clickedDownload = this.download;
      });

    downloadTextFile('{"version":1}', "centratab-config-2026-12-28.json");

    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    const createdBlob = createObjectUrlSpy.mock.calls[0]?.[0];
    expect(createdBlob).toBeInstanceOf(Blob);
    expect((createdBlob as Blob).type).toBe("application/json;charset=utf-8");
    expect(await (createdBlob as Blob).text()).toBe('{"version":1}');

    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(clickedHref).toBe("blob:centratab-backup");
    expect(clickedDownload).toBe("centratab-config-2026-12-28.json");

    expect(document.body.querySelector("a")).toBeNull();
    expect(revokeObjectUrlSpy).toHaveBeenCalledWith("blob:centratab-backup");
  });

  it("remove o link e revoga a ObjectURL mesmo se o clique lançar erro", () => {
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:erro");
    const revokeObjectUrlSpy = vi
      .spyOn(URL, "revokeObjectURL")
      .mockImplementation(() => {});
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {
      throw new Error("falha no download");
    });

    expect(() =>
      downloadTextFile("conteudo", "backup.txt", "text/plain"),
    ).toThrow("falha no download");

    expect(document.body.querySelector("a")).toBeNull();
    expect(revokeObjectUrlSpy).toHaveBeenCalledWith("blob:erro");
  });
});
