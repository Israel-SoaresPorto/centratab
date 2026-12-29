import { expect, test } from "./fixtures";
import {
  expectShortcutData,
  expectShortcutGroupContainsShortcut,
  expectShortcutGroupData,
  expectShortcutGroupOrder,
  setShortcutGroup,
} from "./helpers/shortcuts";

test.describe("Atalhos", () => {
  test.describe("Gerenciamento de atalhos", () => {
    test("Adiciona um atalho", async ({ shortcuts, newtabPage }) => {
      await shortcuts.addButton.click();
      await expect(shortcuts.dialogAdd).toBeVisible();

      await shortcuts.submitAddShortcutDialog(
        "Meu atalho",
        "https://example.com",
      );

      await expectShortcutData(shortcuts.page, "Meu atalho");

      await newtabPage.reload();
      await expect(shortcuts.addButton).toBeVisible();

      const newShortcut = shortcuts.getShortcutItemByName("Meu atalho");
      await expect(newShortcut).toBeVisible();
    });

    test("Invalida a adição de um atalho com URL inválida", async ({
      shortcuts,
    }) => {
      await shortcuts.addButton.click();
      await expect(shortcuts.dialogAdd).toBeVisible();

      // Teste com Nome e URL vazios
      await shortcuts.submitAddShortcutDialog("", "");

      await expect(
        shortcuts.dialogAdd.getByText("Informe o nome do atalho"),
      ).toBeVisible();

      await expect(
        shortcuts.dialogAdd.getByText("Informe a URL do atalho"),
      ).toBeVisible();

      // Teste com URL inválida (com espaços)
      await shortcuts.submitAddShortcutDialog("Site", "https://example .com");

      await expect(
        shortcuts.dialogAdd.getByText("A URL não pode conter espaços"),
      ).toBeVisible();

      // Teste com URL inválida (sem protocolo)
      await shortcuts.submitAddShortcutDialog("Site", "invalid-url");

      await expect(
        shortcuts.dialogAdd.getByText("Informe uma URL válida"),
      ).toBeVisible();

      // Teste com URL inválida (protocolo não suportado)
      await shortcuts.submitAddShortcutDialog("Site", "ftp://example.com");

      await expect(
        shortcuts.dialogAdd.getByText(
          "Use apenas endereços com http:// ou https://",
        ),
      ).toBeVisible();

      // Teste com URL perigosa (javascript:)
      await shortcuts.submitAddShortcutDialog("Site", "javascript:alert(1)");

      await expect(
        shortcuts.dialogAdd.getByText(
          "Use apenas endereços com http:// ou https://",
        ),
      ).toBeVisible();

      // Verifica se o atalho não foi adicionado
      await expectShortcutData(shortcuts.page, "Site", false);
    });

    test("Editar um atalho", async ({ shortcuts, newtabPage }) => {
      const existingShortcutEditButton =
        await shortcuts.getShortcutItemEditButtonByName("Google Calendar");

      await existingShortcutEditButton.click();
      await expect(shortcuts.dialogEdit).toBeVisible();

      await shortcuts.submitEditShortcutDialog(
        "Google",
        "https://www.google.com",
      );

      await expectShortcutData(shortcuts.page, "Google Calendar", false);
      await expectShortcutData(shortcuts.page, "Google");

      await newtabPage.reload();
      await expect(shortcuts.addButton).toBeVisible();

      const editedShortcut = shortcuts.getShortcutItemByName("Google");
      await expect(editedShortcut).toBeVisible();
    });

    test("Remover um atalho", async ({ shortcuts, newtabPage }) => {
      const existingShortcutRemoveButton =
        await shortcuts.getShortcutItemRemoveButtonByName("Notion");

      await existingShortcutRemoveButton.click();

      await expectShortcutData(shortcuts.page, "Notion", false);

      await newtabPage.reload();
      await expect(shortcuts.addButton).toBeVisible();

      const removedShortcut = shortcuts.getShortcutItemByName("Notion");
      await expect(removedShortcut).not.toBeVisible();
    });
  });

  test.describe("Gerenciamento de grupos de atalhos", () => {
    test("Adicionar um grupo de atalhos", async ({ shortcuts, newtabPage }) => {
      await shortcuts.addGroupButton.click();
      await expect(shortcuts.addGroupDialog).toBeVisible();

      await shortcuts.submitAddGroupDialog("Meu grupo");

      await expectShortcutGroupData(shortcuts.page, "Meu grupo");

      await newtabPage.reload();
      await expect(shortcuts.addButton).toBeVisible();

      const newGroup = shortcuts.getShortcutGroupItemByName("Meu grupo");
      await expect(newGroup).toBeVisible();
    });

    test("Invalida a adição de um grupo de atalhos com nome vazio", async ({
      shortcuts,
    }) => {
      await shortcuts.addGroupButton.click();
      await expect(shortcuts.addGroupDialog).toBeVisible();

      await shortcuts.submitAddGroupDialog("");

      await expect(
        shortcuts.addGroupDialog.getByText("Informe o nome do grupo"),
      ).toBeVisible();

      // Verifica se o grupo não foi adicionado
      await expectShortcutGroupData(shortcuts.page, "", false);
    });

    test("Abre seção do grupo", async ({ shortcuts }) => {
      // Adicionar um grupo de atalhos para abrir a seção
      await setShortcutGroup(shortcuts.page, "Trabalho");

      const groupItem = shortcuts.getShortcutGroupItemByName("Trabalho");
      await expect(groupItem).toBeVisible();

      await groupItem.click();

      await expect(
        shortcuts.section.getByRole("heading", { name: "Trabalho" }),
      ).toBeVisible();

      await expect(shortcuts.backToAllShortcutsButton).toBeVisible();
    });

    test("Renomear um grupo de atalhos", async ({ shortcuts, newtabPage }) => {
      // Adicionar um grupo de atalhos para renomear
      await setShortcutGroup(shortcuts.page, "Produtivida");

      const groupItem = shortcuts.getShortcutGroupItemByName("Produtivida");
      await expect(groupItem).toBeVisible();

      // Renomear o grupo de atalhos
      const renameButton =
        await shortcuts.getShortcutGroupItemRenameButtonByName("Produtivida");

      await renameButton.click();
      await expect(shortcuts.renameGroupDialog).toBeVisible();

      await shortcuts.submitRenameGroupDialog("Produtividade");

      await expectShortcutGroupData(shortcuts.page, "Produtivida", false);
      await expectShortcutGroupData(shortcuts.page, "Produtividade");

      await newtabPage.reload();
      await expect(shortcuts.addButton).toBeVisible();

      const renamedGroup =
        shortcuts.getShortcutGroupItemByName("Produtividade");
      await expect(renamedGroup).toBeVisible();
    });

    test("Remover um grupo de atalhos", async ({ shortcuts, newtabPage }) => {
      // Adicionar um grupo de atalhos para remover
      await setShortcutGroup(shortcuts.page, "Entretenimento");

      const groupItem = shortcuts.getShortcutGroupItemByName("Entretenimento");
      await expect(groupItem).toBeVisible();

      // Remover o grupo de atalhos
      const actionButton =
        await shortcuts.getShortcutGroupItemActionButtonByName(
          "Entretenimento",
        );
      await actionButton.click();

      const removeButton = shortcuts.page.getByRole("menuitem", {
        name: "Excluir",
        exact: true,
      });
      await removeButton.click();

      await expect(shortcuts.removeGroupDialog).toBeVisible();
      await expect(
        shortcuts.removeGroupDialog.getByText(
          "Este grupo está vazio e será removido.",
        ),
      ).toBeVisible();

      await shortcuts.submitRemoveGroupDialog();

      await expectShortcutGroupData(shortcuts.page, "Entretenimento", false);

      await newtabPage.reload();
      await expect(shortcuts.addButton).toBeVisible();

      const removedGroup =
        shortcuts.getShortcutGroupItemByName("Entretenimento");
      await expect(removedGroup).not.toBeVisible();
    });
  });

  test.describe("Integração de atalhos e grupos", () => {
    test("Adicionar um atalho com um grupo", async ({
      shortcuts,
      newtabPage,
    }) => {
      // Adicionar um grupo de atalhos para adicionar o atalho
      await setShortcutGroup(shortcuts.page, "Projetos");

      await shortcuts.goToShortcutGroupByName("Projetos");

      await shortcuts.addButton.click();
      await expect(shortcuts.dialogAdd).toBeVisible();
      const groupSelect = shortcuts.dialogAdd.getByRole("combobox", {
        name: "Grupo",
      });
      await expect(groupSelect).toContainText("Projetos");

      await shortcuts.submitAddShortcutDialog("Jira", "https://jira.com");

      // Verificar se o atalho foi adicionado ao grupo correto
      await expectShortcutData(shortcuts.page, "Jira");
      await expectShortcutGroupContainsShortcut(
        shortcuts.page,
        "Projetos",
        "Jira",
      );

      await newtabPage.reload();
      await expect(shortcuts.addButton).toBeVisible();

      await shortcuts.goToShortcutGroupByName("Projetos");
      const newShortcut = shortcuts.getShortcutItemByName("Jira");
      await expect(newShortcut).toBeVisible();
    });

    test("Mover um atalho para outro grupo", async ({
      shortcuts,
      newtabPage,
    }) => {
      // Adicionar dois grupos de atalhos para mover o atalho
      await setShortcutGroup(shortcuts.page, "Trabalho");
      await setShortcutGroup(shortcuts.page, "Pessoal");

      // Adicionar um atalho ao grupo "Trabalho"
      await shortcuts.goToShortcutGroupByName("Trabalho");
      await shortcuts.addButton.click();
      await expect(shortcuts.dialogAdd).toBeVisible();

      await shortcuts.submitAddShortcutDialog(
        "Slack",
        "https://slack.com",
        "Trabalho",
      );

      // Mover o atalho para o grupo "Pessoal"
      const moveToGroupButton =
        await shortcuts.getShortcutItemMoveToGroupButtonByName(
          "Slack",
          "Pessoal",
        );
      await expect(moveToGroupButton).toBeVisible();
      await moveToGroupButton.click();

      // Verificar se o atalho foi movido para o grupo correto
      await expectShortcutGroupContainsShortcut(
        shortcuts.page,
        "Trabalho",
        "Slack",
        false,
      );

      await expectShortcutGroupContainsShortcut(
        shortcuts.page,
        "Pessoal",
        "Slack",
      );

      await newtabPage.reload();
      await expect(shortcuts.addButton).toBeVisible();

      await shortcuts.goToShortcutGroupByName("Pessoal");
      const movedShortcut = shortcuts.getShortcutItemByName("Slack");
      await expect(movedShortcut).toBeVisible();
    });

    test("Remover um grupo com atalhos", async ({ shortcuts, newtabPage }) => {
      // Adicionar um grupo com atalhos únicos (sem colidir com os padrões)
      await setShortcutGroup(shortcuts.page, "Desenvolvimento", [
        { title: "GitLab", url: "https://gitlab.com" },
        { title: "Bitbucket", url: "https://bitbucket.org" },
      ]);

      await shortcuts.goToShortcutGroupByName("Desenvolvimento");
      await shortcuts.section
        .getByRole("button", { name: "Ações do grupo Desenvolvimento" })
        .click();

      await shortcuts.page
        .getByRole("menuitem", { name: "Excluir grupo", exact: true })
        .click();

      await expect(shortcuts.removeGroupDialog).toBeVisible();
      await expect(shortcuts.removeGroupDialog).toContainText(
        "Os 2 atalhos deste grupo serão movidos para o Início (sem grupo), sem perda de dados.",
      );

      await shortcuts.submitRemoveGroupDialog();

      // Verificar se o grupo foi removido e os atalhos preservados no Início
      await expectShortcutGroupData(shortcuts.page, "Desenvolvimento", false);
      await expectShortcutData(shortcuts.page, "GitLab");
      await expectShortcutData(shortcuts.page, "Bitbucket");

      await newtabPage.reload();
      await expect(shortcuts.addButton).toBeVisible();

      const removedGroup =
        shortcuts.getShortcutGroupItemByName("Desenvolvimento");
      await expect(removedGroup).not.toBeVisible();
      await expect(shortcuts.getShortcutItemByName("GitLab")).toBeVisible();
      await expect(shortcuts.getShortcutItemByName("Bitbucket")).toBeVisible();
    });
  });

  test.describe("Movimentação de atalhos", () => {
    test("Reordena atalhos arrastando com o mouse", async ({
      shortcuts,
      newtabPage,
    }) => {
      await setShortcutGroup(shortcuts.page, "Projetos", [
        { title: "Jira", url: "https://jira.com" },
        { title: "GitLab", url: "https://gitlab.com" },
      ]);
      await shortcuts.goToShortcutGroupByName("Projetos");

      const origem = shortcuts.getShortcutItemByName("Jira");
      const destino = shortcuts.getShortcutItemByName("GitLab");
      await expect(origem).toBeVisible();
      await expect(destino).toBeVisible();

      const origemLink = origem.getByRole("link");
      const destinoLink = destino.getByRole("link");
      const origemBox = await origemLink.boundingBox();
      const destinoBox = await destinoLink.boundingBox();
      if (!origemBox || !destinoBox)
        throw new Error("Atalho sem posição visível");

      const { mouse } = shortcuts.page;
      await mouse.move(
        origemBox.x + origemBox.width / 2,
        origemBox.y + origemBox.height / 2,
      );
      await mouse.down();
      await mouse.move(
        destinoBox.x + destinoBox.width / 2,
        destinoBox.y + destinoBox.height / 2,
        {
          steps: 8,
        },
      );
      await mouse.up();

      await expect(shortcuts.section.getByRole("link")).toHaveText([
        "GitLab",
        "Jira",
      ]);

      await expectShortcutGroupOrder(shortcuts.page, "Projetos", [
        "GitLab",
        "Jira",
      ]);

      await newtabPage.reload();
      await expect(shortcuts.addButton).toBeVisible();

      await shortcuts.goToShortcutGroupByName("Projetos");
      await expect(shortcuts.section.getByRole("link")).toHaveText([
        "GitLab",
        "Jira",
      ]);
    });

    test("Adiciona um atalho a um grupo arrastando para o card do grupo", async ({
      shortcuts,
    }) => {
      await setShortcutGroup(shortcuts.page, "Produtividade");

      const origem = shortcuts.getShortcutItemByName("Notion");
      const destino = shortcuts.getShortcutGroupItemByName("Produtividade");
      await expect(origem).toBeVisible();
      await expect(destino).toBeVisible();

      const origemBox = await origem.boundingBox();
      const destinoBox = await destino.boundingBox();
      if (!origemBox || !destinoBox)
        throw new Error("Atalho ou grupo sem posição visível");

      const { mouse } = shortcuts.page;
      await mouse.move(
        origemBox.x + origemBox.width / 2,
        origemBox.y + origemBox.height / 2,
      );
      await mouse.down();
      await mouse.move(
        destinoBox.x + destinoBox.width / 2,
        destinoBox.y + destinoBox.height / 2,
        {
          steps: 8,
        },
      );
      await mouse.up();

      await expectShortcutGroupContainsShortcut(
        shortcuts.page,
        "Produtividade",
        "Notion",
      );

      await shortcuts.goToShortcutGroupByName("Produtividade");

      await expect(shortcuts.section.getByRole("link")).toHaveText(["Notion"]);
    });
  });

  test.describe("Acessibilidade e teclado", () => {
    test("Fecha modais e menus com Esc e devolve o foco", async ({
      shortcuts,
    }) => {
      // Modal de adicionar atalho
      await shortcuts.addButton.click();
      await expect(shortcuts.dialogAdd).toBeVisible();

      await shortcuts.page.keyboard.press("Escape");
      await expect(shortcuts.dialogAdd).not.toBeVisible();
      await expect(shortcuts.addButton).toBeFocused();

      // Menu de ações de um atalho
      const actionButton =
        await shortcuts.getShortcutItemActionButtonByName("GitHub");
      await actionButton.click();
      await expect(shortcuts.page.getByRole("menu")).toBeVisible();

      await shortcuts.page.keyboard.press("Escape");
      await expect(shortcuts.page.getByRole("menu")).not.toBeVisible();
      await expect(actionButton).toBeFocused();
    });
  });
});
