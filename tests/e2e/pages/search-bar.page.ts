import type { BrowserContext, Locator, Page } from "@playwright/test";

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
   * Foco no campo de pesquisa.
   */
  async focus(): Promise<void> {
    await this.input.focus();
  }

  /**
   * Foco no campo de pesquisa usando o atalho de teclado "/".
   */
  async focusWithShortcut(): Promise<void> {
    await this.page.keyboard.press("/");
  }

  /**
   * Pressiona Enter no campo de pesquisa.
   */
  async pressEnter(): Promise<void> {
    await this.input.press("Enter");
  }

  /**
   * Pressiona Ctrl+Enter no campo de pesquisa.
   */
  async pressCtrlEnter(): Promise<void> {
    await this.input.press("Control+Enter");
  }

  /**
   * Altera o provedor de pesquisa para o especificado.
   */
  async changeProvider(providerName: string): Promise<void> {
    await this.selectProvider(providerName);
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
   * Limpa o campo de pesquisa.
   */
  async clear(): Promise<void> {
    await this.clearButton.click();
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
  async searchInNewTab(context: BrowserContext, query: string): Promise<Page> {
    await this.input.fill(query);
    const [newPage] = await Promise.all([
      context.waitForEvent("page"),
      this.input.press("Control+Enter"),
    ]);
    return newPage;
  }
}
