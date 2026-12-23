import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type ComponentType, lazy } from "react";
import { describe, expect, it } from "vitest";
import { ExpandablePanel } from "@/shared/components/expandable-panel/expandable-panel";
import { PanelProvider } from "@/shared/components/expandable-panel/panel-context";

describe("shared/components/expandable-panel/ExpandablePanel", () => {
  it("abre pelo gatilho, fecha com Esc e devolve o foco ao gatilho", async () => {
    const user = userEvent.setup();

    render(
      <PanelProvider>
        <ExpandablePanel
          id="exemplo"
          title="Painel de exemplo"
          description="Descrição do painel"
          trigger={<button type="button">Abrir exemplo</button>}
        >
          <p>Conteúdo interno</p>
        </ExpandablePanel>
      </PanelProvider>,
    );

    const trigger = screen.getByRole("button", { name: "Abrir exemplo" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(trigger);

    const dialog = await screen.findByRole("dialog", {
      name: "Painel de exemplo",
    });
    expect(dialog).toBeInTheDocument();
    expect(screen.getByText("Descrição do painel")).toBeInTheDocument();
    expect(screen.getByText("Conteúdo interno")).toBeInTheDocument();

    await user.keyboard("{Escape}");

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(trigger).toHaveFocus();
  });

  it("exibe o fallback de Suspense enquanto o conteúdo lazy carrega e renderiza ao resolver", async () => {
    const user = userEvent.setup();
    let resolveChunk:
      | ((module: { default: ComponentType }) => void)
      | undefined;
    let loaderCalls = 0;

    const LazyContent = lazy(() => {
      loaderCalls += 1;
      return new Promise<{ default: ComponentType }>((resolve) => {
        resolveChunk = resolve;
      });
    });

    render(
      <PanelProvider>
        <ExpandablePanel
          id="lazy-panel"
          title="Painel lazy"
          trigger={<button type="button">Abrir lazy</button>}
        >
          <LazyContent />
        </ExpandablePanel>
      </PanelProvider>,
    );

    expect(loaderCalls).toBe(0);

    await user.click(screen.getByRole("button", { name: "Abrir lazy" }));

    expect(loaderCalls).toBe(1);
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Carregando...",
    );

    if (!resolveChunk) {
      throw new Error("Esperado resolver do chunk lazy definido.");
    }

    resolveChunk({
      default: function LoadedContent() {
        return <p>Conteúdo carregado</p>;
      },
    });

    expect(await screen.findByText("Conteúdo carregado")).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("renderiza corretamente na variante sheet e fecha com Esc", async () => {
    const user = userEvent.setup();

    render(
      <PanelProvider>
        <ExpandablePanel
          id="sheet-panel"
          variant="sheet"
          side="left"
          title="Painel lateral"
          description="Detalhes laterais"
          trigger={<button type="button">Abrir lateral</button>}
        >
          <p>Corpo do sheet</p>
        </ExpandablePanel>
      </PanelProvider>,
    );

    await user.click(screen.getByRole("button", { name: "Abrir lateral" }));

    const sheet = await screen.findByRole("dialog", { name: "Painel lateral" });
    expect(sheet).toHaveAttribute("data-slot", "sheet-content");
    expect(sheet).toHaveAttribute("data-side", "left");
    expect(screen.getByText("Detalhes laterais")).toBeInTheDocument();
    expect(screen.getByText("Corpo do sheet")).toBeInTheDocument();

    await user.keyboard("{Escape}");

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });
});
