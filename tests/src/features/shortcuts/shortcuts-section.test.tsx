import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { createDefaultUserSettings } from "@/app/settings/schema";
import {
  SettingsProvider,
  useSettings,
} from "@/features/settings/settings-context";
import { ShortcutsSection } from "@/features/shortcuts/shortcuts-section";
import { loadSettings, saveSettings } from "@/platform/storage";
import { PanelProvider } from "@/shared/components/expandable-panel/panel-context";

function ShortcutsSectionHarness() {
  const { isLoaded } = useSettings();
  if (!isLoaded) return null;
  return <ShortcutsSection />;
}

function renderShortcutsSection() {
  return render(
    <SettingsProvider>
      <PanelProvider>
        <ShortcutsSectionHarness />
      </PanelProvider>
    </SettingsProvider>,
  );
}

describe("ShortcutsSection", () => {
  it("adiciona atalho pelo card fixo '+' mantendo Adicionar e Novo grupo ao final", async () => {
    const user = userEvent.setup();
    renderShortcutsSection();

    const addCard = await screen.findByRole("button", {
      name: "Adicionar atalho",
    });
    await user.click(addCard);

    expect(
      await screen.findByRole("dialog", { name: "Adicionar atalho" }),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText("Nome"), "React Docs");
    await user.type(screen.getByLabelText("URL"), "react.dev");
    await user.click(screen.getByRole("button", { name: "Adicionar" }));

    const addedLink = await screen.findByRole("link", { name: "React Docs" });
    expect(addedLink).toHaveAttribute("href", "https://react.dev/");

    // Cards fixos permanecem nas duas últimas posições
    const listItems = screen.getAllByRole("listitem");
    expect(listItems[listItems.length - 2]).toHaveTextContent("Adicionar");
    expect(listItems[listItems.length - 1]).toHaveTextContent("Novo grupo");

    await waitFor(async () => {
      const saved = await loadSettings();
      expect(saved.shortcuts.some((s) => s.url === "https://react.dev/")).toBe(
        true,
      );
    });
  });

  it("bloqueia URLs perigosas sem persistir no storage", async () => {
    const user = userEvent.setup();
    renderShortcutsSection();

    await user.click(
      await screen.findByRole("button", { name: "Adicionar atalho" }),
    );
    await user.type(screen.getByLabelText("Nome"), "Malicioso");
    await user.type(screen.getByLabelText("URL"), "javascript:alert(1)");
    await user.click(screen.getByRole("button", { name: "Adicionar" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Use apenas endereços com protocolo http:// ou https://.",
    );

    const saved = await loadSettings();
    expect(saved.shortcuts.some((s) => s.title === "Malicioso")).toBe(false);
  });

  it("edita e remove atalhos diretamente preservando lista vazia", async () => {
    await saveSettings({
      ...createDefaultUserSettings(),
      shortcuts: [
        {
          id: "one",
          title: "GitHub",
          url: "https://github.com/",
          groupId: null,
        },
      ],
      shortcutGroups: [],
    });

    const user = userEvent.setup();
    renderShortcutsSection();

    const menuTrigger = await screen.findByRole("button", {
      name: "Ações de GitHub",
    });

    // Editar
    await user.click(menuTrigger);
    await user.click(await screen.findByRole("menuitem", { name: "Editar" }));
    const titleInput = screen.getByLabelText("Nome");
    await user.clear(titleInput);
    await user.type(titleInput, "GitHub Work");
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(async () => {
      const saved = await loadSettings();
      expect(saved.shortcuts[0]?.title).toBe("GitHub Work");
    });

    // Excluir último item imediatamente (sem diálogo de confirmação)
    await user.click(
      screen.getByRole("button", { name: "Ações de GitHub Work" }),
    );
    await user.click(await screen.findByRole("menuitem", { name: "Excluir" }));

    await waitFor(async () => {
      const saved = await loadSettings();
      expect(saved.shortcuts).toEqual([]);
    });

    expect(
      screen.getByRole("button", { name: "Adicionar atalho" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Novo grupo" }),
    ).toBeInTheDocument();
  });

  it("cria grupo pelo card fixo, abre pasta, adiciona atalho pré-selecionado e volta à visão principal", async () => {
    const user = userEvent.setup();
    renderShortcutsSection();

    await user.click(await screen.findByRole("button", { name: "Novo grupo" }));
    await user.type(screen.getByLabelText("Nome do grupo"), "Trabalho");
    await user.click(screen.getByRole("button", { name: "Criar grupo" }));

    const folderButton = await screen.findByRole("button", {
      name: "Trabalho",
    });

    // Abre a pasta substituindo a grade principal
    await user.click(folderButton);
    expect(
      await screen.findByRole("heading", { name: "Trabalho" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Novo grupo" }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Adicionar atalho" }));
    expect(screen.getByRole("combobox", { name: "Grupo" })).toHaveTextContent(
      "Trabalho",
    );

    await user.type(screen.getByLabelText("Nome"), "Jira");
    await user.type(screen.getByLabelText("URL"), "jira.example.com");
    await user.click(screen.getByRole("button", { name: "Adicionar" }));

    expect(
      await screen.findByRole("link", { name: "Jira" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Voltar" }));
    const groupCard = await screen.findByRole("button", { name: "Trabalho" });
    expect(
      groupCard.querySelectorAll('[data-slot="shortcut-icon"]'),
    ).toHaveLength(1);

    await waitFor(async () => {
      const saved = await loadSettings();
      const workGroup = saved.shortcutGroups.find(
        (g) => g.title === "Trabalho",
      );
      expect(workGroup).toBeDefined();
      expect(saved.shortcuts.find((s) => s.title === "Jira")?.groupId).toBe(
        workGroup?.id,
      );
    });
  });

  it("reordena atalhos, reordena grupos e move atalhos entre grupos via menu", async () => {
    await saveSettings({
      ...createDefaultUserSettings(),
      shortcutGroups: [
        { id: "work", title: "Trabalho" },
        { id: "study", title: "Estudos" },
      ],
      shortcuts: [
        {
          id: "a",
          title: "Alpha",
          url: "https://a.example.com/",
          groupId: null,
        },
        {
          id: "b",
          title: "Beta",
          url: "https://b.example.com/",
          groupId: null,
        },
      ],
    });

    const user = userEvent.setup();
    renderShortcutsSection();

    // Reordena grupos: move Trabalho para direita -> [study, work]
    await user.click(
      await screen.findByRole("button", { name: "Ações do grupo Trabalho" }),
    );
    await user.click(
      await screen.findByRole("menuitem", { name: "Mover para direita" }),
    );

    await waitFor(async () => {
      const saved = await loadSettings();
      expect(saved.shortcutGroups.map((g) => g.id)).toEqual(["study", "work"]);
    });

    // Reordena atalhos sem grupo: move Alpha para direita -> [b, a]
    await user.click(screen.getByRole("button", { name: "Ações de Alpha" }));
    await user.click(
      await screen.findByRole("menuitem", { name: "Mover para direita" }),
    );

    await waitFor(async () => {
      const saved = await loadSettings();
      expect(
        saved.shortcuts.filter((s) => s.groupId === null).map((s) => s.id),
      ).toEqual(["b", "a"]);
    });

    // Move Alpha para o grupo Trabalho
    await user.click(screen.getByRole("button", { name: "Ações de Alpha" }));
    await user.click(await screen.findByRole("menuitem", { name: "Trabalho" }));

    await waitFor(async () => {
      const saved = await loadSettings();
      expect(saved.shortcuts.find((s) => s.id === "a")?.groupId).toBe("work");
    });

    // Entra na pasta Trabalho e move Alpha de volta para Início
    await user.click(screen.getByRole("button", { name: "Trabalho" }));
    await user.click(
      await screen.findByRole("button", { name: "Ações de Alpha" }),
    );
    await user.click(
      await screen.findByRole("menuitem", { name: "Início (sem grupo)" }),
    );

    await waitFor(async () => {
      const saved = await loadSettings();
      expect(saved.shortcuts.find((s) => s.id === "a")?.groupId).toBeNull();
    });
  });

  it("renomeia e exclui grupo via menu do cabeçalho e AlertDialog movendo atalhos para o Início", async () => {
    await saveSettings({
      ...createDefaultUserSettings(),
      shortcutGroups: [{ id: "work", title: "Trabalho" }],
      shortcuts: [
        {
          id: "w1",
          title: "Jira",
          url: "https://jira.example.com/",
          groupId: "work",
        },
      ],
    });

    const user = userEvent.setup();
    renderShortcutsSection();

    // Entra na pasta
    await user.click(await screen.findByRole("button", { name: "Trabalho" }));

    // Renomeia pelo menu '...' do cabeçalho
    await user.click(
      screen.getByRole("button", { name: "Ações do grupo Trabalho" }),
    );
    await user.click(
      await screen.findByRole("menuitem", { name: "Renomear grupo" }),
    );
    const nameInput = screen.getByLabelText("Nome do grupo");
    await user.clear(nameInput);
    await user.type(nameInput, "Projetos");
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    expect(
      await screen.findByRole("heading", { name: "Projetos" }),
    ).toBeInTheDocument();

    // Abre confirmação e cancela
    await user.click(
      screen.getByRole("button", { name: "Ações do grupo Projetos" }),
    );
    await user.click(
      await screen.findByRole("menuitem", { name: "Excluir grupo" }),
    );
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(
      screen.getByRole("heading", { name: "Projetos" }),
    ).toBeInTheDocument();

    // Abre confirmação e confirma exclusão
    await user.click(
      screen.getByRole("button", { name: "Ações do grupo Projetos" }),
    );
    await user.click(
      await screen.findByRole("menuitem", { name: "Excluir grupo" }),
    );
    const dialog = screen.getByRole("alertdialog");
    await user.click(
      within(dialog).getByRole("button", { name: "Excluir grupo" }),
    );

    // Volta à visão principal e preserva o atalho Jira sem grupo
    await waitFor(async () => {
      const saved = await loadSettings();
      expect(saved.shortcutGroups).toEqual([]);
      expect(saved.shortcuts[0]).toMatchObject({ id: "w1", groupId: null });
    });

    expect(
      screen.queryByRole("heading", { name: "Projetos" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Jira" })).toBeInTheDocument();
  });
});
