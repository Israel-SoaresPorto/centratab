<p align="center">
  <img src="./public/centratab.svg" alt="Logo do CentraTab" width="80" height="80" />
</p>

<h1 align="center">CentraTab</h1>

<p align="center">
  Uma extensão de nova aba simples, rápida e minimalista para o navegador.
</p>

---

O **CentraTab** substitui a página padrão de nova aba do navegador por um painel limpo, com relógio, data e acesso rápido aos seus sites favoritos — sem distrações, sem anúncios e funcionando mesmo sem internet.

> [!NOTE]
> Versão atual: **`0.2.0`** — com barra de pesquisa integrada, edição e grupos de atalhos, personalização visual completa, persistência local e backup em JSON.

## Funcionalidades

- **Relógio e data em português:** exibe a hora atual em formato 24h e a data por extenso (`pt-BR`), atualizando automaticamente a cada virada de minuto para manter o uso de recursos no mínimo (pode ser ativado ou desativado nas configurações).
- **Barra de pesquisa web com seletor de provedor:** busca integrada diretamente na tela inicial com suporte a **Padrão do navegador**, Google, Bing, DuckDuckGo, YouTube, GitHub e Wikipedia (PT), ícones locais 100% offline e atalhos de teclado (`/` para focar, `Enter` na aba atual, `Ctrl/Cmd + Enter` em nova aba, `Alt + ↑/↓` para alternar provedor e `Esc` para limpar/fechar).
- **Grade de atalhos personalizável com grupos:** crie, edite, remova e reordene atalhos por arraste direto (_drag-and-drop_), organize links em pastas (grupos com prévia 2×2 e abertura inline) e valide URLs com segurança.
- **Ícones reais dos sites (com proteção):** busca os favicons diretamente do cache local do navegador, sem fazer requisições para serviços externos. Caso um site não tenha ícone disponível ou ocorra alguma falha ao carregar, o card exibe automaticamente a letra inicial do nome do atalho.
- **Personalização visual com _Live Preview_:** 6 temas (_Clean Minimal_, _Soft Paper_, _Dracula_, _Nord_, _Sage & Nature_ e _Midnight_), modo de cor (_Sistema_, _Claro_ ou _Escuro_), 3 famílias tipográficas offline (_Inter_, _Merriweather_ e _JetBrains Mono_), ajuste de tamanho de fonte, densidade da grade (_Espaçado_ / _Compacto_), imagem de fundo local armazenada em IndexedDB com legibilidade automática e prevenção de _flash_ branco (FOUC) ao abrir novas abas.
- **Persistência local e backup em JSON:** todas as preferências são salvas localmente em `browser.storage.local` com sincronização entre abas, além de exportação e importação em arquivo `.json` com validação estrita e confirmação antes de sobrescrever.
- **Leve, privado e offline:** não coleta dados, não envia informações pela internet e solicita apenas permissões locais mínimas (`favicon`, `search` e `storage`).

## Arquitetura (resumo)

O projeto foi organizado para que cada parte tenha um papel claro e seja fácil de evoluir sem mexer no restante do código:

```text
src/
├── entrypoints/   # Ponto de entrada da extensão (a página de nova aba)
├── app/           # Configurações, regras de domínio, schema e backup das preferências
├── features/      # Funcionalidades independentes (relógio, busca, atalhos, aparência e configurações)
├── shared/        # Componentes visuais reutilizáveis, painéis expansíveis e utilitários
├── platform/      # Ponte com APIs do navegador e armazenamento local (favicon, search, storage, IndexedDB)
└── styles/        # Estilos globais e tokens de tema em OKLCH (6 temas, claro/escuro)
```

A ideia principal é separar **o que o usuário vê** (`entrypoints`, `features`, `shared`), **como o projeto é configurado** (`app`) e **o que depende diretamente do navegador** (`platform`). Assim, evoluir ou adicionar uma nova funcionalidade fica simples e seguro.

## Stack utilizada

| Tecnologia                   | Papel no projeto                                                                                                      |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| **WXT**                      | Estrutura que facilita criar, testar e empacotar extensões para diferentes navegadores (Chrome e Firefox).            |
| **React**                    | Construção da interface de forma modular e reativa.                                                                   |
| **TypeScript**               | Adiciona checagem de tipos ao código, evitando erros comuns durante o desenvolvimento.                                |
| **Tailwind CSS**             | Estilização rápida e consistente, com suporte nativo ao tema claro/escuro.                                            |
| **Base UI / shadcn**         | Base de componentes acessíveis (dialogs, sheets, selects, switches, menus e tooltips) adaptados ao visual do projeto. |
| **dnd-kit**                  | Reordenação e organização de atalhos e grupos por arraste direto (_drag-and-drop_).                                   |
| **Lucide React**             | Conjunto de ícones simples e leves para a interface.                                                                  |
| **Fontsource**               | Fontes _Inter_, _Merriweather_ e _JetBrains Mono_ embutidas localmente para funcionar 100% offline.                   |
| **Biome**                    | Linter e formatador rápido para manter o código padronizado.                                                          |
| **Vitest + Testing Library** | Testes unitários e de integração para garantir que as funcionalidades continuam funcionando bem.                      |
| **Playwright**               | Testes ponta a ponta (E2E) com a extensão real carregada no Chromium.                                                 |

## Como rodar o projeto

### Pré-requisitos

- **Node.js** instalado (versão LTS recomendada).
- **pnpm** instalado (gerenciador de pacotes usado no projeto).
- Um navegador compatível, como **Google Chrome** (ou outro baseado em Chromium) ou **Firefox**.

### 1. Instalar as dependências

```bash
pnpm install
```

### 2. Rodar em modo de desenvolvimento

Para abrir o navegador com a extensão já carregada e atualização automática ao salvar arquivos:

```bash
# Chrome / Chromium
pnpm dev

# Firefox
pnpm dev:firefox
```

### 3. Gerar a versão de produção

```bash
# Chrome / Chromium
pnpm build

# Firefox
pnpm build:firefox
```

Os arquivos prontos serão gerados na pasta `.output/`.

Para carregar a extensão manualmente no Chrome:

1. Acesse `chrome://extensions`.
2. Ative o **Modo do desenvolvedor** (canto superior direito).
3. Clique em **Carregar sem compactação** e selecione a pasta gerada em `.output/chrome-mv3`.

> [!TIP]
> Se quiser empacotar a extensão em um arquivo `.zip` pronto para distribuição, execute `pnpm zip` (Chrome) ou `pnpm zip:firefox` (Firefox).

### Comandos úteis

| Comando            | O que faz                                                                            |
| ------------------ | ------------------------------------------------------------------------------------ |
| `pnpm test`        | Executa os testes unitários e de integração (Vitest).                                |
| `pnpm test:e2e`    | Executa os testes ponta a ponta (Playwright) usando a build em `.output/chrome-mv3`. |
| `pnpm test:e2e:ui` | Abre a interface interativa do Playwright para executar e depurar os testes E2E.     |
| `pnpm check`       | Executa lint e verificação de formatação com Biome.                                  |
| `pnpm compile`     | Verifica erros de tipagem sem gerar arquivos de build.                               |

> [!NOTE]
> Para rodar os testes E2E localmente, instale o Chromium do Playwright (`pnpm exec playwright install chromium`) e gere a build da extensão (`pnpm build`) antes de executar `pnpm test:e2e`.
