import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import type { ShortcutGroup } from "@/app/config/shortcuts";
import { SearchBar } from "@/features/search/search-bar";
import { SettingsProvider } from "@/features/settings/settings-context";
import {
  SETTINGS_PANEL_ID,
  SettingsPanel,
} from "@/features/settings/settings-panel";
import {
  ShortcutFormDialog,
  type ShortcutFormValues,
} from "@/features/shortcuts/shortcut-form-dialog";
import {
  PanelProvider,
  usePanels,
} from "@/shared/components/expandable-panel/panel-context";
import { Button } from "@/shared/components/ui/button";
import { TooltipProvider } from "@/shared/components/ui/tooltip";

const sampleGroups: readonly ShortcutGroup[] = [
  { id: "work", title: "Trabalho" },
  { id: "study", title: "Estudos" },
];

describe("ShortcutFormDialog", () => {
  it("cria atalho normalizando URL sem protocolo e respeitando grupo pré-selecionado", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const onOpenChange = vi.fn();

    render(
      <PanelProvider>
        <ShortcutFormDialog
          open={true}
          onOpenChange={onOpenChange}
          mode="create"
          initialValues={{ groupId: "work" }}
          groups={sampleGroups}
          onSubmit={onSubmit}
        />
      </PanelProvider>,
    );

    expect(
      screen.getByRole("dialog", { name: "Adicionar atalho" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Grupo" })).toHaveTextContent(
      "Trabalho",
    );

    await user.type(screen.getByLabelText("Nome"), "  React Docs  ");
    await user.type(screen.getByLabelText("URL"), "react.dev");
    await user.click(screen.getByRole("button", { name: "Adicionar" }));

    expect(onSubmit).toHaveBeenCalledWith({
      title: "React Docs",
      url: "https://react.dev/",
      groupId: "work",
    } satisfies ShortcutFormValues);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("permite trocar o grupo via Select dentro do Dialog", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <PanelProvider>
        <ShortcutFormDialog
          open={true}
          onOpenChange={vi.fn()}
          mode="create"
          groups={sampleGroups}
          onSubmit={onSubmit}
        />
      </PanelProvider>,
    );

    await user.type(screen.getByLabelText("Nome"), "MDN");
    await user.type(screen.getByLabelText("URL"), "developer.mozilla.org");

    const groupTrigger = screen.getByRole("combobox", { name: "Grupo" });
    expect(groupTrigger).toHaveTextContent("Sem grupo (Início)");
    await user.click(groupTrigger);

    const studyOption = await screen.findByRole("option", { name: "Estudos" });
    await user.click(studyOption);
    expect(groupTrigger).toHaveTextContent("Estudos");

    await user.click(screen.getByRole("button", { name: "Adicionar" }));

    expect(onSubmit).toHaveBeenCalledWith({
      title: "MDN",
      url: "https://developer.mozilla.org/",
      groupId: "study",
    });
  });

  it("edita atalho existente com valores preenchidos e oculta Select quando não há grupos", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <PanelProvider>
        <ShortcutFormDialog
          open={true}
          onOpenChange={vi.fn()}
          mode="edit"
          initialValues={{
            title: "GitHub",
            url: "https://github.com/",
            groupId: null,
          }}
          groups={[]}
          onSubmit={onSubmit}
        />
      </PanelProvider>,
    );

    expect(
      screen.getByRole("dialog", { name: "Editar atalho" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("combobox", { name: "Grupo" }),
    ).not.toBeInTheDocument();

    const titleInput = screen.getByLabelText("Nome");
    const urlInput = screen.getByLabelText("URL");
    expect(titleInput).toHaveValue("GitHub");
    expect(urlInput).toHaveValue("https://github.com/");

    await user.clear(titleInput);
    await user.type(titleInput, "GitHub Enterprise");
    await user.clear(urlInput);
    await user.type(urlInput, "github.example.com");
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    expect(onSubmit).toHaveBeenCalledWith({
      title: "GitHub Enterprise",
      url: "https://github.example.com/",
      groupId: null,
    });
  });

  it("exibe erros acessíveis e bloqueia salvamento para nome vazio, URL vazia, inválida ou perigosa", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const onOpenChange = vi.fn();

    render(
      <PanelProvider>
        <ShortcutFormDialog
          open={true}
          onOpenChange={onOpenChange}
          mode="create"
          groups={sampleGroups}
          onSubmit={onSubmit}
        />
      </PanelProvider>,
    );

    const titleInput = screen.getByLabelText("Nome");
    const urlInput = screen.getByLabelText("URL");
    const submitButton = screen.getByRole("button", { name: "Adicionar" });

    // Nome e URL vazios
    await user.click(submitButton);
    expect(titleInput).toHaveAttribute("aria-invalid", "true");
    expect(urlInput).toHaveAttribute("aria-invalid", "true");
    expect(titleInput).toHaveFocus();
    expect(screen.getAllByRole("alert")).toHaveLength(2);
    expect(onSubmit).not.toHaveBeenCalled();

    // URL inválida sem domínio
    await user.type(titleInput, "Site");
    await user.type(urlInput, "texto invalido");
    await user.click(submitButton);
    expect(urlInput).toHaveAttribute("aria-invalid", "true");
    expect(urlInput).toHaveFocus();
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    // URLs perigosas
    for (const dangerousUrl of [
      "javascript:alert(1)",
      "data:text/html,<h1>x</h1>",
    ]) {
      await user.clear(urlInput);
      await user.type(urlInput, dangerousUrl);
      await user.click(submitButton);
      expect(urlInput).toHaveAttribute("aria-invalid", "true");
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Use apenas endereços com protocolo http:// ou https://.",
      );
      expect(onSubmit).not.toHaveBeenCalled();
    }

    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

interface PanelIntegrationHarnessProps {
  onExposeActions?: (actions: {
    openShortcutForm: () => void;
    openSettingsPanel: () => void;
  }) => void;
}

function PanelIntegrationHarness({
  onExposeActions,
}: PanelIntegrationHarnessProps) {
  const [shortcutOpen, setShortcutOpen] = useState(false);
  const { isAnyPanelOpen, openPanel } = usePanels();

  onExposeActions?.({
    openShortcutForm: () => setShortcutOpen(true),
    openSettingsPanel: () => openPanel(SETTINGS_PANEL_ID),
  });

  return (
    <div>
      <span data-testid="panel-open">{String(isAnyPanelOpen)}</span>
      <SettingsPanel />
      <Button type="button" onClick={() => setShortcutOpen(true)}>
        Abrir novo atalho
      </Button>
      <SearchBar />
      <ShortcutFormDialog
        open={shortcutOpen}
        onOpenChange={setShortcutOpen}
        mode="create"
        groups={sampleGroups}
        onSubmit={vi.fn()}
      />
    </div>
  );
}

describe("Integração de ShortcutFormDialog com PanelProvider, SearchBar e SettingsPanel", () => {
  it("bloqueia atalho global '/' enquanto o modal está aberto e fecha com Esc", async () => {
    const user = userEvent.setup();

    render(
      <SettingsProvider>
        <PanelProvider>
          <TooltipProvider>
            <PanelIntegrationHarness />
          </TooltipProvider>
        </PanelProvider>
      </SettingsProvider>,
    );

    const searchInput = screen.getByRole("searchbox");
    expect(screen.getByTestId("panel-open")).toHaveTextContent("false");

    await user.click(screen.getByRole("button", { name: "Abrir novo atalho" }));
    expect(
      await screen.findByRole("dialog", { name: "Adicionar atalho" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("panel-open")).toHaveTextContent("true");

    // Pressionar "/" não deve focar a barra de pesquisa
    await user.keyboard("/");
    expect(searchInput).not.toHaveFocus();

    // Esc fecha o modal e libera o estado global de painéis
    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(
        screen.queryByRole("dialog", { name: "Adicionar atalho" }),
      ).not.toBeInTheDocument();
    });
    expect(screen.getByTestId("panel-open")).toHaveTextContent("false");
  });

  it("garante apenas um painel aberto por vez entre SettingsPanel e ShortcutFormDialog", async () => {
    const user = userEvent.setup();
    let actions: {
      openShortcutForm: () => void;
      openSettingsPanel: () => void;
    } | null = null;

    render(
      <SettingsProvider>
        <PanelProvider>
          <TooltipProvider>
            <PanelIntegrationHarness
              onExposeActions={(nextActions) => {
                actions = nextActions;
              }}
            />
          </TooltipProvider>
        </PanelProvider>
      </SettingsProvider>,
    );

    // Abre Configurações
    await user.click(screen.getByRole("button", { name: "Configurações" }));
    expect(
      await screen.findByRole("dialog", { name: "Configurações" }),
    ).toBeInTheDocument();

    // Abrir modal de atalho fecha Configurações
    act(() => {
      actions?.openShortcutForm();
    });
    expect(
      await screen.findByRole("dialog", { name: "Adicionar atalho" }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(
        screen.queryByRole("dialog", { name: "Configurações" }),
      ).not.toBeInTheDocument();
    });

    // Abrir Configurações fecha o modal de atalho
    act(() => {
      actions?.openSettingsPanel();
    });
    expect(
      await screen.findByRole("dialog", { name: "Configurações" }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(
        screen.queryByRole("dialog", { name: "Adicionar atalho" }),
      ).not.toBeInTheDocument();
    });
  });
});
