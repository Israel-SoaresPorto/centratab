import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource/merriweather/400.css";
import "@fontsource/merriweather/500.css";
import "@fontsource/merriweather/700.css";
import React from "react";
import ReactDOM from "react-dom/client";
import "@/styles/theme.css";
import "@/styles/base.css";
import { SettingsProvider } from "@/features/settings/settings-context.tsx";
import { PanelProvider } from "@/shared/components/expandable-panel/panel-context";
import App from "./App.tsx";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error('Elemento "#root" não encontrado.');
}

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <SettingsProvider>
      <PanelProvider>
        <App />
      </PanelProvider>
    </SettingsProvider>
  </React.StrictMode>,
);
