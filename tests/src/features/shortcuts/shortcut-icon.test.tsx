import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  getShortcutInitial,
  ShortcutIcon,
} from "@/features/shortcuts/shortcut-icon";

describe("ShortcutIcon", () => {
  it("extrai a inicial em maiúscula ou '?' para título vazio", () => {
    expect(getShortcutInitial("github")).toBe("G");
    expect(getShortcutInitial("  Notion  ")).toBe("N");
    expect(getShortcutInitial("   ")).toBe("?");
  });

  it("renderiza <img> apontando para /_favicon/", () => {
    const { getByRole } = render(
      <ShortcutIcon url="https://github.com" title="GitHub" />,
    );

    const img = getByRole("img", { hidden: true });
    expect(img).not.toBeNull();
    expect(img).toHaveAttribute("data-slot", "shortcut-favicon");
    expect(img?.getAttribute("src")).toContain("/_favicon/");
    expect(img?.getAttribute("src")).toContain(
      encodeURIComponent("https://github.com/"),
    );
  });

  it("aplica tokens de densidade na variante default e garante piso de 11px no monograma mini", () => {
    const { container, rerender, getByText } = render(
      <ShortcutIcon url="https://github.com" title="GitHub" />,
    );

    const iconWrapper = container.querySelector('[data-slot="shortcut-icon"]');
    const favicon = container.querySelector('[data-slot="shortcut-favicon"]');
    expect(iconWrapper).toHaveClass("size-[var(--shortcut-icon-size)]");
    expect(favicon).toHaveClass("size-[var(--shortcut-favicon-size)]");

    rerender(
      <ShortcutIcon url="javascript:alert(1)" title="Mini" variant="mini" />,
    );

    const monogram = getByText("M");
    expect(monogram).toHaveClass("text-[max(0.6875rem,11px)]");
    expect(monogram).not.toHaveClass("text-[0.625rem]");
  });

  it("renderiza monograma em caso de erro na imagem", () => {
    const { getByRole, getByText, container } = render(
      <ShortcutIcon url="https://github.com" title="GitHub" />,
    );

    const img = getByRole("img", { hidden: true });
    fireEvent.error(img);

    expect(container.querySelector("img")).toBeNull();
    expect(getByText("G")).toBeInTheDocument();
  });

  it("troca para monograma se a imagem carregar com naturalWidth igual a 0", () => {
    const { getByRole, getByText, container } = render(
      <ShortcutIcon url="https://notion.so" title="Notion" />,
    );

    const img = getByRole("img", { hidden: true });
    Object.defineProperty(img, "naturalWidth", { value: 0 });
    fireEvent.load(img);

    expect(container.querySelector("img")).toBeNull();
    expect(getByText("N")).toBeInTheDocument();
  });

  it("exibe monograma diretamente para URL inválida e volta a tentar quando a URL muda", () => {
    const { container, rerender, getByText, getByRole } = render(
      <ShortcutIcon url="javascript:alert(1)" title="Inválido" />,
    );

    expect(container.querySelector("img")).toBeNull();
    expect(getByText("I")).toBeInTheDocument();

    rerender(<ShortcutIcon url="https://developer.mozilla.org" title="MDN" />);

    const img = getByRole("img", { hidden: true });
    expect(img).not.toBeNull();
    expect(img?.getAttribute("src")).toContain("/_favicon/");
  });
});
