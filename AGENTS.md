# AGENTS.md

Instruções técnicas e contexto para agentes de código que trabalham no repositório **CentraTab**.

## Visão Geral do Projeto

O **CentraTab** é uma extensão de navegador de nova aba minimalista, rápida e offline-first, construída com **WXT** (Chrome MV3 e Firefox), **React 19** e **TypeScript 5.9**.

### Stack principal

- **Framework de extensão:** `wxt` + `@wxt-dev/module-react`
- **UI:** React 19, Tailwind CSS v4 (`@tailwindcss/vite`), Base UI (`@base-ui/react`), shadcn (`style: "base-nova"`), `lucide-react`, `class-variance-authority`
- **Tipografia:** `@fontsource-variable/inter` (embutida localmente para uso offline)
- **Testes:** Vitest 5 (`WxtVitest`), Testing Library (`@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`), `jsdom`
- **Lint e formatação:** Biome (`@biomejs/biome`, configurado em `biome.json`)
- **Gerenciador de pacotes:** `pnpm` (CI usa `pnpm@10` e Node.js `22`)

### Arquitetura (`src/`)

```text
src/
├── entrypoints/newtab/  # Ponto de entrada da página de nova aba (App.tsx, main.tsx, index.html)
├── app/                 # Tipos (types.ts), registro de views (view-registry.ts) e configs (config/)
├── views/               # Telas completas renderizadas na área principal (ex.: home-view.tsx)
├── features/            # Funcionalidades independentes (clock/, shortcuts/)
├── shared/              # Componentes reutilizáveis (components/, components/ui/) e utils (cn.ts)
├── platform/            # Camada de acesso a APIs do navegador via wxt/browser (ex.: favicon.ts)
├── styles/              # Tema (theme.css) e estilos base (base.css)
└── assets/              # Assets internos importados via bundler
```

Regra de separação: isole chamadas a `wxt/browser` em `src/platform/`, configurações e registro de telas em `src/app/`, e UI em `views/`, `features/` e `shared/`.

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
- Executar testes: `pnpm test` (`vitest run`)
- Build de produção (Chrome): `pnpm build`
- Build de produção (Firefox): `pnpm build:firefox`
- Gerar pacote `.zip` (Chrome): `pnpm zip`
- Gerar pacote `.zip` (Firefox): `pnpm zip:firefox`

## Fluxo de Desenvolvimento

### Alias e TypeScript

- `tsconfig.json` estende `./.wxt/tsconfig.json`, habilita `allowImportingTsExtensions: true` e `jsx: "react-jsx"`, e define o alias `@/*` -> `./src/*`.
- Sempre prefira imports com `@/` para atravessar módulos (ex.: `@/app/types`, `@/shared/utils/cn`).

### Como adicionar uma nova View

1. Adicione o novo ID em `ViewId` em `src/app/types.ts`.
2. Crie o componente da tela em `src/views/<nome>-view.tsx`.
3. Registre a view em `VIEW_REGISTRY` em `src/app/view-registry.ts` (com `id`, `title`, `icon` de `lucide-react` e `component`).
4. Habilite o ID em `ENABLED_VIEWS` em `src/app/config/views.ts`.

### Componentes UI (shadcn / Base UI)

- Configuração em `components.json`: `style: "base-nova"`, `rsc: false`, `iconLibrary: "lucide"`.
- Aliases configurados:
  - `@/shared/components` -> componentes compartilhados
  - `@/shared/components/ui` -> primitivos de UI (Base UI / shadcn)
  - `@/shared/utils/cn` -> helper `cn()` para mesclar classes Tailwind

### Estilos e tema

- `src/styles/theme.css` define tokens em OKLCH com suporte automático a tema claro e escuro via `@media (prefers-color-scheme: dark)`.
- `src/styles/base.css` usa `@reference "./theme.css";` e define estilos em `@layer base`.
- A fonte `Inter Variable` é importada em `src/entrypoints/newtab/main.tsx`.

## Instruções de Testes

- Configurado em `vitest.config.ts` com o plugin `WxtVitest()`, `globals: true`, ambiente `jsdom` e `setupFiles: "./vitest.setup.ts"`.
- `vitest.setup.ts` executa `fakeBrowser.reset()` no `beforeEach` e `cleanup()` no `afterEach`.
- Rodar toda a suíte: `pnpm test`
- Rodar um arquivo específico: `pnpm vitest run tests/src/app/view-registry.test.ts`
- Filtrar por nome de teste: `pnpm vitest run -t "<nome do teste>"`
- Convenção de localização: espelhe a estrutura de `src/` dentro de `tests/src/` (ex.: `src/features/clock/use-clock.ts` -> `tests/src/features/clock/use-clock.test.tsx`).
- Ao adicionar ou alterar lógica/componentes, atualize ou crie os testes correspondentes.

## Estilo de Código e Convenções

- **Idioma:** textos de interface, comentários/JSDoc, README, nomes de steps de CI e mensagens de commit em **português (`pt-BR`)**.
- **Nomenclatura de arquivos:** `kebab-case` para módulos, hooks e componentes (`sidebar-rail.tsx`, `shortcut-grid.tsx`, `use-clock.ts`). `App.tsx` permanece em `PascalCase`.
- **Exports:** prefira exports nomeados para componentes, hooks e funções (`App.tsx` também mantém export default).
- **Tipos:** exporte interfaces de props/estado explícitas junto ao módulo (`ClockProps`, `SidebarRailProps`, `ClockState`).
- **Classes CSS:** use `cn(...)` de `@/shared/utils/cn` ao combinar classes dinâmicas ou aceitar `className`.
- **Lint/formatação:** configurado com **Biome** (`biome.json`), utilizando 2 espaços de indentação, aspas duplas, ponto e vírgula, organização automática de imports e suporte a diretivas do Tailwind CSS v4. A regra `noRestrictedImports` bloqueia imports diretos de `wxt/browser` fora de `src/platform/` (e `tests/src/platform/`). Execute `pnpm check` (ou `pnpm check:fix`) junto com `pnpm compile`.

## Build, CI/CD e Release

- Os artefatos de build e pacotes `.zip` são gerados em `.output/` (ex.: `.output/chrome-mv3`, `.output/*.zip`).
- **CI (`.github/workflows/ci.yml`):** dispara em push e PR para `main`, executando:
  1. `pnpm install --frozen-lockfile`
  2. `pnpm check`
  3. `pnpm compile`
  4. `pnpm test`
  5. `pnpm build`
- **Release (`.github/workflows/release.yml`):** dispara ao publicar tags `v*`. Verifica se a tag coincide com `version` em `package.json`, executa `pnpm check`, `pnpm compile`, `pnpm test`, `pnpm zip` e cria a GitHub Release anexando `.output/*.zip`.

## Segurança e Privacidade

- Permissões mínimas no manifest (`wxt.config.ts`): apenas `["favicon"]`.
- **Sem requisições externas:** favicons são lidos exclusivamente do cache local do navegador (`_favicon/`) via `src/platform/favicon.ts`.
- **Validação de URLs:** sempre valide URLs de atalhos ou links externos com `parseSafeHttpUrl()` (permite apenas `http:` e `https:`).
- Mantenha a extensão funcional offline (fontes e ícones locais).

## Convenções de Commit e PR

- Siga **Conventional Commits** em português, alinhado ao histórico do repositório (ex.: `feat(home): ...`, `fix(config): ...`, `refactor(shortcuts): ...`, `chore: ...`).
- Antes de concluir alterações ou abrir PR, execute e mantenha verdes:
  - `pnpm check`
  - `pnpm compile`
  - `pnpm test`
  - `pnpm build`
