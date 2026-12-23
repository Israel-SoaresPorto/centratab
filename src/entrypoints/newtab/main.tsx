import "@fontsource-variable/inter";
import React from "react";
import ReactDOM from "react-dom/client";
import "@/styles/theme.css";
import "@/styles/base.css";
import { SettingsProvider } from "@/features/settings/settings-context.tsx";
import App from "./App.tsx";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error('Elemento "#root" não encontrado.');
}

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <SettingsProvider>
      <App />
    </SettingsProvider>
  </React.StrictMode>,
);
