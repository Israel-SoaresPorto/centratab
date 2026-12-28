import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BackgroundLayer } from "@/features/appearance/background-layer";

describe("features/appearance/BackgroundLayer", () => {
  it("não renderiza nada quando imageUrl é null", () => {
    const { container } = render(<BackgroundLayer imageUrl={null} />);
    expect(container.firstChild).toBeNull();
  });

  it("renderiza imagem de fundo com scrim e faz transição de opacidade ao carregar", () => {
    const { container, rerender } = render(
      <BackgroundLayer imageUrl="blob:centratab-1" />,
    );

    const layer = container.querySelector('[data-slot="background-layer"]');
    const scrim = container.querySelector('[data-slot="background-scrim"]');
    const image = container.querySelector("img");

    expect(layer).toBeInTheDocument();
    expect(layer).toHaveAttribute("aria-hidden", "true");
    expect(scrim).toBeInTheDocument();
    expect(image).toHaveAttribute("src", "blob:centratab-1");
    expect(image).toHaveClass("opacity-0");

    if (!image) {
      throw new Error("Elemento <img> esperado dentro de BackgroundLayer.");
    }

    fireEvent.load(image);
    expect(image).toHaveClass("opacity-100");

    // Ao trocar a imagem, retorna para opacity-0 até o novo load concluir
    rerender(<BackgroundLayer imageUrl="blob:centratab-2" />);
    expect(image).toHaveAttribute("src", "blob:centratab-2");
    expect(image).toHaveClass("opacity-0");

    fireEvent.load(image);
    expect(image).toHaveClass("opacity-100");
  });
});
