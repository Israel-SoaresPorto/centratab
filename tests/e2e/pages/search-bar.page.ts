import type { Locator, Page } from "@playwright/test";

export class SearchBarPage {
  readonly form: Locator;
  readonly input: Locator;
  readonly providerTrigger: Locator;
  readonly clearButton: Locator;

  constructor(private readonly page: Page) {
    this.form = page.getByRole("search", { name: "Pesquisa na web" });
    this.input = this.form.getByRole("searchbox");
    this.providerTrigger = this.form.getByRole("combobox", {
      name: /Provedor de pesquisa:/i,
    });
    this.clearButton = this.form.getByRole("button", {
      name: "Limpar pesquisa",
    });
  }

  /**
   * Seleciona o provedor de pesquisa especificado.
   */
  async selectProvider(providerName: string): Promise<void> {
    await this.providerTrigger.click();
    await this.page.getByRole("option", { name: providerName }).click();
  }

  /**
   * Preenche o campo de pesquisa com a consulta especificada.
   */
  async fill(query: string): Promise<void> {
    await this.input.fill(query);
  }

  /**
   * Realiza uma pesquisa com a consulta especificada.
   */
  async search(query: string): Promise<void> {
    await this.input.fill(query);
    await this.input.press("Enter");
  }

  /**
   * Realiza uma pesquisa em uma nova aba com a consulta especificada.
   */
  async searchInNewTab(query: string): Promise<Page> {
    await this.input.fill(query);
    const [newPage] = await Promise.all([
      this.page.context().waitForEvent("page"),
      this.input.press("ControlOrMeta+Enter"),
    ]);
    return newPage;
  }
}
