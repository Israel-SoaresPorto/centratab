import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SearchBar } from "@/features/search/search-bar";
import { executeSearch } from "@/platform/search";
import {
  PanelProvider,
  usePanels,
} from "@/shared/components/expandable-panel/panel-context";

vi.mock("@/platform/search", () => ({
  executeSearch: vi.fn().mockResolvedValue(true),
}));

const executeSearchMock = vi.mocked(executeSearch);

function PanelControlHarness() {
  const { openPanel, closePanel } = usePanels();

  return (
    <div>
      <button type="button" onClick={() => openPanel("settings")}>
        Abrir painel
      </button>
      <button type="button" onClick={() => closePanel("settings")}>
        Fechar painel
      </button>
      <SearchBar />
    </div>
  );
}

describe("features/search/SearchBar", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("inicia sempre no Padrão do navegador, mesmo ao abrir novamente (nova aba)", async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <PanelProvider>
        <SearchBar />
      </PanelProvider>,
    );

    const trigger = screen.getByRole("combobox", {
      name: "Provedor de pesquisa: Padrão do navegador",
    });
    expect(trigger).toBeInTheDocument();

    await user.click(trigger);
    await user.click(await screen.findByRole("option", { name: "Google" }));

    expect(
      screen.getByRole("combobox", { name: "Provedor de pesquisa: Google" }),
    ).toBeInTheDocument();

    unmount();
    render(
      <PanelProvider>
        <SearchBar />
      </PanelProvider>,
    );

    expect(
      screen.getByRole("combobox", {
        name: "Provedor de pesquisa: Padrão do navegador",
      }),
    ).toBeInTheDocument();
  });

  it("executa busca na aba atual com Enter e em nova aba com Ctrl/Cmd + Enter", async () => {
    const user = userEvent.setup();
    render(
      <PanelProvider>
        <SearchBar />
      </PanelProvider>,
    );

    const input = screen.getByRole("searchbox");
    await user.type(input, "centratab{Enter}");

    expect(executeSearchMock).toHaveBeenCalledWith({
      query: "centratab",
      provider: expect.objectContaining({ id: "browser-default" }),
      disposition: "current-tab",
    });

    await user.keyboard("{Control>}{Enter}{/Control}");

    expect(executeSearchMock).toHaveBeenCalledWith({
      query: "centratab",
      provider: expect.objectContaining({ id: "browser-default" }),
      disposition: "new-tab",
    });

    await user.keyboard("{Meta>}{Enter}{/Meta}");

    expect(executeSearchMock).toHaveBeenCalledTimes(3);
    expect(executeSearchMock).toHaveBeenLastCalledWith({
      query: "centratab",
      provider: expect.objectContaining({ id: "browser-default" }),
      disposition: "new-tab",
    });
  });

  it("alterna o provedor com Alt + ↓ e Alt + ↑ e limpa o campo com Esc", async () => {
    const user = userEvent.setup();
    render(
      <PanelProvider>
        <SearchBar />
      </PanelProvider>,
    );

    const input = screen.getByRole("searchbox");
    await user.type(input, "wxt");

    await user.keyboard("{Alt>}{ArrowDown}{/Alt}");
    expect(
      screen.getByRole("combobox", { name: "Provedor de pesquisa: Google" }),
    ).toBeInTheDocument();

    await user.keyboard("{Alt>}{ArrowUp}{/Alt}");
    expect(
      screen.getByRole("combobox", {
        name: "Provedor de pesquisa: Padrão do navegador",
      }),
    ).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(input).toHaveValue("");
  });

  it("foca o input com o atalho global '/' e não intercepta quando já está em um campo editável", async () => {
    const user = userEvent.setup();
    render(
      <PanelProvider>
        <div>
          <input aria-label="Campo externo" />
          <SearchBar />
        </div>
      </PanelProvider>,
    );

    const searchInput = screen.getByRole("searchbox");
    expect(searchInput).not.toHaveFocus();

    await user.keyboard("/");
    expect(searchInput).toHaveFocus();
    expect(searchInput).toHaveValue("");

    const externalInput = screen.getByLabelText("Campo externo");
    await user.click(externalInput);
    await user.keyboard("/");

    expect(externalInput).toHaveFocus();
    expect(externalInput).toHaveValue("/");
  });

  it("não foca o input com o atalho global '/' quando há um painel aberto", async () => {
    const user = userEvent.setup();
    render(
      <PanelProvider>
        <PanelControlHarness />
      </PanelProvider>,
    );

    const searchInput = screen.getByRole("searchbox");
    const openButton = screen.getByRole("button", { name: "Abrir painel" });
    const closeButton = screen.getByRole("button", { name: "Fechar painel" });

    await user.click(openButton);
    await user.keyboard("/");
    expect(searchInput).not.toHaveFocus();

    await user.click(closeButton);
    await user.keyboard("/");
    expect(searchInput).toHaveFocus();
  });

  it("renderiza os ícones dos provedores 100% offline via SVG (sem tags img)", async () => {
    const user = userEvent.setup();
    render(
      <PanelProvider>
        <SearchBar />
      </PanelProvider>,
    );

    const trigger = screen.getByRole("combobox", {
      name: "Provedor de pesquisa: Padrão do navegador",
    });
    await user.click(trigger);

    const options = await screen.findAllByRole("option");
    expect(options).toHaveLength(7);
    expect(document.querySelectorAll("img")).toHaveLength(0);
  });
});
