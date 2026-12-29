# AGENTS.md

Instruções técnicas e contexto para agentes de código que trabalham no repositório **CentraTab**.

## Visão Geral do Projeto

O **CentraTab** é uma extensão de navegador de nova aba minimalista, rápida e offline-first, construída com **WXT** (Chrome MV3 e Firefox), **React 19** e **TypeScript 5.9**.

### Stack principal

- **Framework de extensão:** `wxt` + `@wxt-dev/module-react`
- **UI:** React 19, Tailwind CSS v4 (`@tailwindcss/vite`), Base UI (`@base-ui/react`), shadcn (`style: "base-nova"`), `@dnd-kit/*` (`core`, `sortable`, `utilities`), `lucide-react`, `class-variance-authority`
- **Tipografia:** `@fontsource-variable/inter`, `@fontsource/merriweather`, `@fontsource-variable/jetbrains-mono` (embutidas localmente para uso offline)
- **Testes:** Vitest 5 (`WxtVitest`), Testing Library (`@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`), `jsdom` (unitários e integração); Playwright (`@playwright/test`) para testes E2E
- **Lint e formatação:** Biome (`@biomejs/biome`, configurado em `biome.json`)
- **Gerenciador de pacotes:** `pnpm` (CI usa `pnpm@10` e Node.js `22`)

### Arquitetura (`src/`)

```text
src/
├── entrypoints/newtab/  # Ponto de entrada da página de nova aba (App.tsx, main.tsx, index.html)
├── app/                 # Configurações (config/), domínio (domain/) e schema/backup de preferências (settings/)
├── features/            # Funcionalidades independentes (appearance/, clock/, search/, settings/, shortcuts/)
├── shared/              # Componentes reutilizáveis (components/, components/expandable-panel/, components/ui/) e utils (cn.ts, url.ts, etc.)
├── platform/            # Camada de acesso a APIs do navegador e persistência local (favicon.ts, search.ts, storage.ts, background-storage.ts, appearance-cache.ts)
└── styles/              # Tokens de temas em OKLCH (theme.css) e estilos base (base.css)
```

`public/theme-init.js` é carregado de forma síncrona no `<head>` para aplicar tema, modo de cor, fonte e fundo inicial antes do primeiro paint (prevenção de FOUC, compatível com CSP do MV3).

Regra de separação: isole chamadas a `wxt/browser` em `src/platform/`, configurações e estado de preferências em `src/app/`, e UI em `entrypoints/`, `features/` e `shared/`.

## Comandos de Setup e Desenvolvimento

Execute na raiz do repositório (`/mnt/nvme0n1p6/israel/Projetos/centratab`):

- Instalar dependências: `pnpm install` (executa automaticamente `postinstall`: `wxt prepare`, que gera `.wxt/tsconfig.json`)
- Servidor de dev (Chrome/Chromium): `pnpm dev`
- Servidor de dev (Firefox): `pnpm dev:firefox`
- Checagem de tipos (TypeScript): `pnpm compile` (`tsc --noEmit`)
- Checagem de lint e formatação (Biome): `pnpm check` (`biome check .`)
- Corrigir lint e formatação automaticamente: `pnpm check:fix` (`biome check --write .`)
- Executar apenas lint: `pnpm lint` (`biome lint .`)
- Formatar arquivos: `pnpm format` (`biome format --write .`)
- Executar testes unitários e de integração: `pnpm test` (`vitest run`)
- Instalar Chromium do Playwright (primeira execução local): `pnpm exec playwright install chromium`
- Executar testes E2E (requer `pnpm build` prévio): `pnpm test:e2e` (`playwright test`)
- Executar testes E2E em modo interativo (UI): `pnpm test:e2e:ui` (`playwright test --ui`)
- Build de produção (Chrome): `pnpm build`
- Build de produção (Firefox): `pnpm build:firefox`
- Gerar pacote `.zip` (Chrome): `pnpm zip`
- Gerar pacote `.zip` (Firefox): `pnpm zip:firefox`

## Fluxo de Desenvolvimento

### Alias e TypeScript

- `tsconfig.json` estende `./.wxt/tsconfig.json`, habilita `allowImportingTsExtensions: true` e `jsx: "react-jsx"`, e define o alias `@/*` -> `./src/*`.
- Sempre prefira imports com `@/` para atravessar módulos (ex.: `@/app/settings/schema`, `@/shared/utils/cn`).

### Componentes UI (shadcn / Base UI)

- Configuração em `components.json`: `style: "base-nova"`, `rsc: false`, `iconLibrary: "lucide"`.
- Aliases configurados:
  - `@/shared/components` -> componentes compartilhados
  - `@/shared/components/ui` -> primitivos de UI (Base UI / shadcn)
  - `@/shared/utils/cn` -> helper `cn()` para mesclar classes Tailwind

### Estilos e tema

- `src/styles/theme.css` define tokens em OKLCH para os 6 temas (`Clean Minimal`, `Soft Paper`, `Dracula`, `Nord`, `Sage & Nature` e `Midnight`), com suporte a modo claro/escuro (`Sistema`, `Claro`, `Escuro`, mantendo `Dracula` e `Midnight` fixos escuros), escalas de fonte em `rem` (piso mínimo de `11px`) e densidade da grade de atalhos (`spacious` / `compact`).
- `src/styles/base.css` usa `@reference "./theme.css";`, define estilos em `@layer base` e sobrescreve estilos injetados em páginas de extensão do Chrome via `:root body`.
- As fontes locais (`Inter Variable`, `Merriweather` e `JetBrains Mono Variable`) são importadas em `src/entrypoints/newtab/main.tsx`.
- A prevenção de FOUC é feita via `public/theme-init.js` lendo o cache leve em `localStorage` (`src/platform/appearance-cache.ts`).

## Instruções de Testes

### Testes unitários e de integração (Vitest)

- Configurado em `vitest.config.ts` com o plugin `WxtVitest()`, `globals: true`, ambiente `jsdom`, `setupFiles: "./vitest.setup.ts"` e `include: ["tests/src/**/*.test.{ts,tsx}"]` (que isola a suíte Vitest dos specs do Playwright).
- `vitest.setup.ts` executa `fakeBrowser.reset()` no `beforeEach` e `cleanup()` no `afterEach`.
- Rodar toda a suíte: `pnpm test`
- Rodar um arquivo específico: `pnpm vitest run tests/src/app/settings/schema.test.ts`
- Filtrar por nome de teste: `pnpm vitest run -t "<nome do teste>"`
- Convenção de localização: espelhe a estrutura de `src/` dentro de `tests/src/` (ex.: `src/features/clock/use-clock.ts` -> `tests/src/features/clock/use-clock.test.tsx`).
- Ao adicionar ou alterar lógica/componentes, atualize ou crie os testes correspondentes.

### Testes E2E (Playwright)

- Configurado em `playwright.config.ts` (`testDir: "./tests/e2e"`, `testMatch: ["**/*.spec.ts"]`, projeto `chromium` com `Desktop Chrome`, `trace: "on-first-retry"`, `screenshot: "only-on-failure"`, `retries: 2` e `workers: 1` no CI).
- **Pré-requisitos locais:** instale o Chromium (`pnpm exec playwright install chromium`) e gere a build da extensão (`pnpm build`) antes de executar `pnpm test:e2e`.
- Rodar toda a suíte: `pnpm test:e2e`
- Rodar em modo interativo (UI): `pnpm test:e2e:ui`
- Rodar um arquivo específico: `pnpm exec playwright test tests/e2e/newtab.spec.ts`
- **Estrutura em `tests/e2e/`:**
  - `*.spec.ts`: especificações dos fluxos ponta a ponta.
  - `fixtures.ts`: carrega `.output/chrome-mv3` via `chromium.launchPersistentContext` com `channel: "chromium"`, abre `chrome://newtab`, falha o teste em caso de `pageerror` e expõe `newtabPage`, `extensionId`, `settingsPanel` e `searchBar`.
  - `pages/*.page.ts`: Page Objects com locators acessíveis (`getByRole`).
  - `helpers/*.ts`: tipos e helpers auxiliares locais dos testes E2E (`appearance.ts`, `features.ts`, `shortcuts.ts`, `types.ts`).
- **Boas práticas no projeto:**
  - Intercepte requisições externas com `context.route` / `page.route` + `route.fulfill(...)` para manter os testes offline e determinísticos.
  - Evite instalar `@types/chrome` globalmente; prefira tipagem local em `tests/e2e/helpers/types.ts` para não poluir `src/` com a global `chrome`.
  - Em testes com `reload()`, aguarde a persistência em `chrome.storage.local` antes de recarregar e aguarde um elemento pós-hidratação (`isLoaded === true`) antes de asserções de ausência de elementos.

## Estilo de Código e Convenções

- **Idioma:** textos de interface, comentários/JSDoc, README, nomes de steps de CI e mensagens de commit em **português (`pt-BR`)**.
- **Nomenclatura de arquivos:** `kebab-case` para módulos, hooks e componentes (`shortcut-grid.tsx`, `search-bar.tsx`, `use-clock.ts`). `App.tsx` permanece em `PascalCase`.
- **Exports:** prefira exports nomeados para componentes, hooks e funções (`App.tsx` também mantém export default).
- **Tipos:** exporte interfaces de props/estado explícitas junto ao módulo (`ClockProps`, `ShortcutsGridProps`, `ClockState`).
- **Classes CSS:** use `cn(...)` de `@/shared/utils/cn` ao combinar classes dinâmicas ou aceitar `className`.
- **Lint/formatação:** configurado com **Biome** (`biome.json`), utilizando 2 espaços de indentação, aspas duplas, ponto e vírgula, organização automática de imports e suporte a diretivas do Tailwind CSS v4. A regra `noRestrictedImports` bloqueia imports diretos de `wxt/browser` fora de `src/platform/` (e `tests/src/platform/`). Em `tests/e2e/**`, `biome.json` define um override desabilitando apenas `noEmptyPattern` (útil para fixtures do Playwright), mantendo `noRestrictedImports` ativo. Execute `pnpm check` (ou `pnpm check:fix`) junto com `pnpm compile`.

## Build, CI/CD e Release

- Os artefatos de build e pacotes `.zip` são gerados em `.output/` (ex.: `.output/chrome-mv3`, `.output/*.zip`).
- **CI (`.github/workflows/ci.yml`):** dispara em `push` para `main` e `pull_request` para `main` e `v*.*.*`, executando:
  - Job `validate`: `pnpm install --frozen-lockfile`, `pnpm check`, `pnpm compile`, `pnpm test` e `pnpm build`.
  - Job `e2e` (reusable workflow `.github/workflows/e2e.yml`, com `needs: validate`, também acionável via `workflow_dispatch`): instala dependências (`pnpm install --frozen-lockfile`), executa `pnpm build`, instala o Chromium (`pnpm exec playwright install --with-deps chromium`), executa `pnpm test:e2e` e faz upload do relatório em `playwright-report/`.
- **Release (`.github/workflows/release.yml`):** dispara ao publicar tags `v*`. Verifica se a tag coincide com `version` em `package.json`, executa `pnpm check`, `pnpm compile`, `pnpm test`, `pnpm zip` e cria a GitHub Release anexando `.output/*.zip`.

## Segurança e Privacidade

- Permissões mínimas no manifest (`wxt.config.ts`): apenas `["favicon", "search", "storage"]` (sem `host_permissions`).
- **Sem requisições externas:** favicons são lidos exclusivamente do cache local do navegador (`_favicon/`) via `src/platform/favicon.ts`, fontes e ícones são embutidos localmente e a imagem de fundo fica armazenada no IndexedDB (`src/platform/background-storage.ts`).
- **Validação de URLs e importação:** sempre valide URLs de atalhos ou links externos com `parseSafeHttpUrl()` (permite apenas `http:` e `https:`) e valide estritamente backups JSON importados (`src/app/settings/backup.ts`).
- Mantenha a extensão funcional offline (fontes, ícones e armazenamento locais).

## Convenções de Commit e PR

- Siga **Conventional Commits** em português, alinhado ao histórico do repositório (ex.: `feat(home): ...`, `fix(config): ...`, `refactor(shortcuts): ...`, `chore: ...`).
- Antes de concluir alterações ou abrir PR, execute e mantenha verdes:
  - `pnpm check`
  - `pnpm compile`
  - `pnpm test`
  - `pnpm build`
  - `pnpm test:e2e` (quando houver alterações em fluxos da interface ou nos testes E2E)
