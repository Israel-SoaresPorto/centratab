import type { Locator, Page } from "@playwright/test";

export class ShortcutsPage {
  readonly page: Page;
  readonly section: Locator;
  readonly items: Locator;
  readonly addButton: Locator;
  readonly dialogAdd: Locator;
  readonly dialogEdit: Locator;
  readonly addGroupDialog: Locator;
  readonly addGroupButton: Locator;
  readonly renameGroupDialog: Locator;
  readonly removeGroupDialog: Locator;
  readonly backToAllShortcutsButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.section = page.getByRole("region", { name: "Atalhos" });
    this.items = this.section.getByRole("listitem");
    this.addButton = this.section.getByRole("button", {
      name: "Novo atalho",
    });
    this.dialogAdd = page.getByRole("dialog", {
      name: "Adicionar atalho",
    });
    this.dialogEdit = page.getByRole("dialog", {
      name: "Editar atalho",
    });
    this.addGroupButton = this.section.getByRole("button", {
      name: "Novo grupo",
    });
    this.addGroupDialog = page.getByRole("dialog", {
      name: "Novo grupo",
    });
    this.renameGroupDialog = page.getByRole("dialog", {
      name: "Renomear grupo",
    });
    this.removeGroupDialog = page.getByRole("alertdialog");
    this.backToAllShortcutsButton = page.getByRole("button", {
      name: "Voltar",
    });
  }

  getShortcutItemByName(name: string): Locator {
    return this.items.filter({
      has: this.page.getByRole("link", { name, exact: true }),
    });
  }

  async getShortcutItemActionButtonByName(name: string): Promise<Locator> {
    const item = this.getShortcutItemByName(name);
    await item.hover();

    return item.getByRole("button", {
      name: `Ações de ${name}`,
      exact: true,
    });
  }

  async getShortcutItemMoveToGroupButtonByName(
    name: string,
    targetGroup: string,
  ): Promise<Locator> {
    const actionButton = await this.getShortcutItemActionButtonByName(name);
    await actionButton.click();

    return this.page.getByRole("menuitem", { name: targetGroup, exact: true });
  }

  async getShortcutItemEditButtonByName(name: string): Promise<Locator> {
    const actionButton = await this.getShortcutItemActionButtonByName(name);
    await actionButton.click();

    return this.page.getByRole("menuitem", { name: "Editar", exact: true });
  }

  async getShortcutItemRemoveButtonByName(name: string): Promise<Locator> {
    const actionButton = await this.getShortcutItemActionButtonByName(name);
    await actionButton.click();

    return this.page.getByRole("menuitem", { name: "Excluir", exact: true });
  }

  async submitAddShortcutDialog(
    name: string,
    url: string,
    group?: string,
  ): Promise<void> {
    await this.dialogAdd.getByLabel("Nome").fill(name);
    await this.dialogAdd.getByLabel("URL").fill(url);

    if (group) {
      await this.dialogAdd.getByRole("combobox", { name: "Grupo" }).click();
      await this.page.getByRole("option", { name: group, exact: true }).click();
    }

    await this.dialogAdd.getByRole("button", { name: "Adicionar" }).click();
  }

  async submitEditShortcutDialog(
    name: string,
    url: string,
    group?: string,
  ): Promise<void> {
    await this.dialogEdit.getByLabel("Nome").fill(name);
    await this.dialogEdit.getByLabel("URL").fill(url);

    if (group) {
      await this.dialogEdit.getByRole("combobox", { name: "Grupo" }).click();
      await this.page.getByRole("option", { name: group, exact: true }).click();
    }

    await this.dialogEdit.getByRole("button", { name: "Salvar" }).click();
  }

  getShortcutGroupItemByName(name: string): Locator {
    return this.items.filter({
      has: this.page.getByRole("button", { name, exact: true }),
    });
  }

  async getShortcutGroupItemActionButtonByName(name: string): Promise<Locator> {
    const item = this.getShortcutGroupItemByName(name);
    await item.hover();

    return item.getByRole("button", {
      name: `Ações do grupo ${name}`,
      exact: true,
    });
  }

  async getShortcutGroupItemRenameButtonByName(name: string): Promise<Locator> {
    const actionButton =
      await this.getShortcutGroupItemActionButtonByName(name);
    await actionButton.click();

    return this.page.getByRole("menuitem", { name: "Renomear", exact: true });
  }

  async goToShortcutGroupByName(name: string): Promise<void> {
    const groupItem = this.getShortcutGroupItemByName(name).getByRole(
      "button",
      {
        name,
        exact: true,
      },
    );
    await groupItem.click();
  }

  async submitAddGroupDialog(name: string): Promise<void> {
    await this.addGroupDialog.getByLabel("Nome").fill(name);

    await this.addGroupDialog
      .getByRole("button", { name: "Criar grupo" })
      .click();
  }

  async submitRenameGroupDialog(name: string): Promise<void> {
    await this.renameGroupDialog.getByLabel("Nome").fill(name);

    await this.renameGroupDialog
      .getByRole("button", { name: "Salvar" })
      .click();
  }

  async submitRemoveGroupDialog(): Promise<void> {
    await this.removeGroupDialog
      .getByRole("button", { name: "Excluir grupo" })
      .click();
  }
}
