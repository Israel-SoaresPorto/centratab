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
> O projeto está em sua versão inicial (`0.1.0`), com foco na experiência essencial da tela inicial e em uma base organizada para receber novos recursos com facilidade.

## Funcionalidades

- **Relógio e data em português:** exibe a hora atual em formato 24h e a data por extenso (`pt-BR`), atualizando automaticamente a cada virada de minuto para manter o uso de recursos no mínimo.
- **Grade de atalhos rápidos:** reúne os principais links em um layout responsivo que se adapta bem a diferentes tamanhos de tela (atualmente traz GitHub, Gmail, Google Calendar, YouTube, Notion e MDN Web Docs pré-configurados).
- **Ícones reais dos sites (com proteção):** busca os favicons diretamente do cache local do navegador, sem fazer requisições para serviços externos. Caso um site não tenha ícone disponível ou ocorra alguma falha ao carregar, o card exibe automaticamente a letra inicial do nome do atalho.
- **Tema claro e escuro automático:** adapta as cores da interface de acordo com a preferência do seu sistema operacional, com aparência suave e consistente.
- **Leve, privado e offline:** não coleta dados, não envia informações pela internet e solicita apenas permissões locais do navegador.

## Arquitetura (resumo)

O projeto foi organizado para que cada parte tenha um papel claro e seja fácil de evoluir sem mexer no restante do código:

```text
src/
├── entrypoints/   # Ponto de entrada da extensão (a página de nova aba)
├── app/           # Configurações gerais e preferências do usuário
├── features/      # Funcionalidades independentes (relógio, busca e grade de atalhos)
├── shared/        # Componentes visuais reutilizáveis e utilitários
├── platform/      # Ponte com recursos nativos do navegador (favicon, search, storage)
└── styles/        # Estilos globais e paleta de cores (claro/escuro)
```

A ideia principal é separar **o que o usuário vê** (`entrypoints`, `features`, `shared`), **como o projeto é configurado** (`app`) e **o que depende diretamente do navegador** (`platform`). Assim, evoluir ou adicionar uma nova funcionalidade fica simples e seguro.

## Stack utilizada

| Tecnologia                   | Papel no projeto                                                                                           |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------- |
| **WXT**                      | Estrutura que facilita criar, testar e empacotar extensões para diferentes navegadores (Chrome e Firefox). |
| **React**                    | Construção da interface de forma modular e reativa.                                                        |
| **TypeScript**               | Adiciona checagem de tipos ao código, evitando erros comuns durante o desenvolvimento.                     |
| **Tailwind CSS**             | Estilização rápida e consistente, com suporte nativo ao tema claro/escuro.                                 |
| **Base UI / shadcn**         | Base de componentes acessíveis (como tooltips) adaptados ao visual do projeto.                             |
| **Lucide React**             | Conjunto de ícones simples e leves para a interface.                                                       |
| **Inter (Fontsource)**       | Fonte utilizada na interface, embutida localmente para funcionar offline.                                  |
| **Vitest + Testing Library** | Testes unitários e de integração para garantir que as funcionalidades continuam funcionando bem.           |
| **Playwright**               | Testes ponta a ponta (E2E) com a extensão real carregada no Chromium.                                      |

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
| `pnpm compile`     | Verifica erros de tipagem sem gerar arquivos de build.                               |

> [!NOTE]
> Para rodar os testes E2E localmente, instale o Chromium do Playwright (`pnpm exec playwright install chromium`) e gere a build da extensão (`pnpm build`) antes de executar `pnpm test:e2e`.
