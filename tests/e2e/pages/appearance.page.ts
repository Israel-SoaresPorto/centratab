import type { Locator, Page } from "@playwright/test";
import { SettingsPanelPage } from "./settings-panel.page";

export class AppearanceSettingsPage extends SettingsPanelPage {
  readonly themeSelection: Locator;
  readonly themeModeSelection: Locator;
  readonly fontFamilySelection: Locator;
  readonly fontSizeSelection: Locator;
  readonly densitySelection: Locator;
  readonly backgroundImageSelection: Locator;

  constructor(page: Page) {
    super(page);
    this.themeSelection = this.dialog.getByRole("group", { name: "Tema" });
    this.themeModeSelection = this.dialog.getByRole("group", {
      name: "Modo de cor",
    });
    this.fontFamilySelection = this.dialog.getByRole("group", {
      name: "Tipografia",
    });
    this.fontSizeSelection = this.dialog.getByRole("group", {
      name: "Tamanho da fonte",
    });
    this.densitySelection = this.dialog.getByRole("group", {
      name: "Densidade da grade",
    });
    this.backgroundImageSelection = this.dialog.getByRole("group", {
      name: "Imagem de fundo",
    });
  }

  async themeSelect(theme: string): Promise<Locator> {
    const themeOption = this.themeSelection.getByRole("button", {
      name: theme,
    });

    return themeOption;
  }

  async themeModeSelect(mode: string): Promise<Locator> {
    const modeOption = this.themeModeSelection.getByRole("button", {
      name: mode,
    });

    return modeOption;
  }

  async fontFamilySelect(fontFamily: string): Promise<Locator> {
    const fontFamilyOption = this.fontFamilySelection.getByRole("button", {
      name: fontFamily,
      exact: true,
    });

    return fontFamilyOption;
  }

  async fontScaleSelect(fontSize: string): Promise<Locator> {
    const fontSizeOption = this.fontSizeSelection.getByRole("button", {
      name: fontSize,
    });

    return fontSizeOption;
  }

  async densitySelect(density: string): Promise<Locator> {
    const densityOption = this.densitySelection.getByRole("button", {
      name: density,
    });

    return densityOption;
  }

  async backgroundImageInput(): Promise<Locator> {
    const backgroundImageInput = this.backgroundImageSelection.getByLabel(
      "Selecionar imagem de fundo",
    );

    return backgroundImageInput;
  }

  async backgroundImageSelect(): Promise<Locator> {
    const backgroundImageSelectButton = this.backgroundImageSelection.getByRole(
      "button",
      {
        name: "Escolher imagem",
      },
    );

    return backgroundImageSelectButton;
  }

  async backgroundImageChange(): Promise<Locator> {
    const backgroundImageChangeButton = this.backgroundImageSelection.getByRole(
      "button",
      {
        name: "Trocar imagem",
      },
    );

    return backgroundImageChangeButton;
  }

  async backgroundImageRemove(): Promise<Locator> {
    const backgroundImageRemoveButton = this.backgroundImageSelection.getByRole(
      "button",
      {
        name: "Remover imagem",
      },
    );

    return backgroundImageRemoveButton;
  }
}
