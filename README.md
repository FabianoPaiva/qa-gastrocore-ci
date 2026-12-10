# QA GastroCore CI — Esteira Automatizada E2E & Contratos API

[![QA E2E Pipeline — GastroCore Lab](https://github.com/FabianoPaiva/qa-gastrocore-ci/actions/workflows/qa-e2e.yml/badge.svg)](https://github.com/FabianoPaiva/qa-gastrocore-ci/actions/workflows/qa-e2e.yml)
![Playwright](https://img.shields.io/badge/Playwright-E2E%20%26%20API-2EAD33?logo=playwright&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub%20Actions-CI%2FCD-2088FF?logo=githubactions&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)
![Squad](https://img.shields.io/badge/Squad-QA--4%20%7C%20FAP%202026-6E40C9)

> **Suíte Oficial de Engenharia de Qualidade (Squad QA-4 — Sprints 1, 2 e 3)** do **GastroCore ERP v0.4.0**, estruturada em repositório dedicado para execução contínua (**CI/CD**) via **GitHub Actions** contra o ambiente público **GastroCore Lab** (`https://lab.gastrocore.cesic.com.br`).

---

## Sumário

- [Visão Geral e Escopo](#visão-geral-e-escopo)
- [Arquitetura da Esteira CI/CD](#arquitetura-da-esteira-cicd)
- [Estrutura do Repositório](#estrutura-do-repositório)
- [Matriz de Projetos e Suítes de Teste](#matriz-de-projetos-e-suítes-de-teste)
- [Guia de Instalação e Execução Local](#guia-de-instalação-e-execução-local)
- [Configuração de Secrets no GitHub Actions](#configuração-de-secrets-no-github-actions)
- [Publicação e Validação na Aba Actions](#publicação-e-validação-na-aba-actions)
- [Segurança e Boas Práticas](#segurança-e-boas-práticas)

---

## Visão Geral e Escopo

O **qa-gastrocore-ci** consolida os artefatos de garantia da qualidade desenvolvidos ao longo das Sprints 1, 2 e 3 em um pipeline isolado, reprodutível e auditável:

- **Validação End-to-End (E2E) Multi-Browser:** execução paralela em `chromium`, `firefox` e `webkit` cobrindo disponibilidade pública, acesso operacional via PIN, isolamento Dual-Shell (KDS vs. Backoffice), regras sanitárias ANVISA RDC 216 e responsividade mobile (`390x844`).
- **Contratos de API & Segurança de Dados (Padrão AAR — *Arrange, Act, Assert & Rollback*):** validação de endpoints PostgREST/Supabase (`/temperature_logs`, `/kds_dish_status`, `/waste_records`, `/app_users`), proteção contra exposição de `password_hash` e limpeza automática de massa.
- **Rastreabilidade BDD & Regras de Negócio:** especificação comportamental em Gherkin (Sprint 1), Page Object Models desacoplados (`POM` puros) e suíte unitária Vitest preservada para referência técnica.

---

## Arquitetura da Esteira CI/CD

O workflow `.github/workflows/qa-e2e.yml` foi projetado com práticas de engenharia de pipelines:

| Recurso | Configuração no Workflow | Objetivo Técnico |
| :--- | :--- | :--- |
| **Gatilhos (`on`)** | `push` (`main`), `pull_request` (`main`), `schedule` (`0 3 * * *` UTC) e `workflow_dispatch` | Execução contínua em cada entrega, regressão noturna automatizada e disparo manual sob demanda. |
| **Inputs Manuais** | `browser` (`all`, `chromium`, `firefox`, `webkit`), `suite` e `base_url` | Permite isolar um único navegador, selecionar uma suíte específica ou apontar para outro ambiente. |
| **Concorrência** | `group: ${{ github.workflow }}-${{ github.ref }}` (`cancel-in-progress: true`) | Cancela execuções anteriores pendentes no mesmo branch para economizar minutos de runner. |
| **Matrix Strategy** | `browser: [chromium, firefox, webkit]` com `fail-fast: false` | Garante que a falha em um motor de renderização não interrompa o diagnóstico dos demais. |
| **Timeout de Segurança** | `timeout-minutes: 20` | Evita jobs travados consumindo recursos indefinidamente no GitHub Actions. |
| **Evidências & Relatórios** | `actions/upload-artifact@v4` com `if: always()` e `retention-days: 7` | Publica o relatório HTML (`playwright-report-<browser>`), screenshots (`only-on-failure`) e traces (`on-first-retry`) mesmo quando há falhas. |
| **Job Summary** | Escrita formatada em `$GITHUB_STEP_SUMMARY` | Exibe um painel executivo com ambiente, navegador, gatilho, branch e status diretamente na página do run. |

---

## Estrutura do Repositório

```text
qa-gastrocore-ci/
├── .github/
│   └── workflows/
│       └── qa-e2e.yml                                # Pipeline CI/CD (Push, PR, Cron, Dispatch, Matrix, Artifacts e Summary)
├── tests/
│   └── squads/
│       └── qa-4/
│           ├── api/                                  # Testes de Contrato API PostgREST (Padrão AAR)
│           │   ├── estoque-compras-contracts.spec.ts
│           │   ├── sprint3-negativos-contratos.spec.ts
│           │   └── supabase-contracts.spec.ts
│           ├── e2e/                                  # Suítes End-to-End (Playwright)
│           │   ├── gastrocore-lab-ci.spec.ts         # Suíte principal CI contra GastroCore Lab (CT-CI-01 a CT-CI-04)
│           │   ├── estoque-compras.spec.ts           # Fluxos de Estoque, PVPS, Kardex e Açougue
│           │   ├── happy-path.spec.ts                # Caminhos felizes Backoffice & KDS
│           │   ├── rbac-pin-responsividade.spec.ts   # Isolamento Dual-Shell, Cooldown PIN e Mobile 390x844
│           │   └── rdc216-auditoria-despensa.spec.ts # Termometria ANVISA RDC 216 (4°C vs 8°C) e Trava de Auditoria
│           ├── fixtures/
│           │   └── auth.fixture.ts                   # Fixtures tipadas de autenticação e contexto REST
│           ├── gherkin/                              # Especificações BDD (Sprint 1)
│           │   ├── 01-backoffice-fichas-cardapio.feature
│           │   ├── 02-estoque-kardex-pvps-nfe.feature
│           │   ├── 03-acougue-requisicao-d1-cubas.feature
│           │   ├── 04-kds-operacao-balanca-rdc216.feature
│           │   └── 05-rbac-autenticacao-pin-seguranca.feature
│           ├── helpers/
│           │   └── env.helper.ts                     # Leitura segura de variáveis de ambiente com fallback
│           ├── masses/                               # Massas de dados tipadas (Sprints 2 e 3)
│           │   ├── checkout.mass.ts
│           │   ├── sprint2-estoque.mass.ts
│           │   ├── sprint2-seguro.mass.ts
│           │   └── sprint3.mass.ts
│           ├── pages/                                # Page Object Models (POM puros sem asserções)
│           │   ├── AuthAndShellPage.ts
│           │   ├── CheckoutPage.ts
│           │   └── KdsAndThermalPage.ts
│           ├── unit/                                 # Testes Unitários de Regras de Negócio (Vitest - Sprint 1)
│           │   ├── kioskUtils.test.ts
│           │   ├── menuMath.test.ts
│           │   ├── nfeXmlParser.test.ts
│           │   ├── pricingStrategy.test.ts
│           │   ├── rbacPermissions.test.ts
│           │   ├── recipeMath.test.ts
│           │   └── stockRules.test.ts
│           ├── .env.example                          # Modelo de variáveis de ambiente da suíte
│           └── vitest.config.ts                      # Configuração Vitest (referência Sprint 1)
├── .env.example                                      # Modelo oficial de variáveis de ambiente na raiz
├── .gitignore                                        # Bloqueia node_modules, .env.local e relatórios locais
├── package.json                                      # Dependências e scripts NPM
├── playwright.config.ts                              # Configuração oficial Playwright na raiz para CI
└── README.md                                         # Documentação técnica do repositório
```

---

## Matriz de Projetos e Suítes de Teste

O arquivo `playwright.config.ts` na raiz organiza a execução em **6 projetos especializados**:

| Projeto (`--project`) | Arquivo(s) Alvo | Comando de Execução | Escopo Validado |
| :--- | :--- | :--- | :--- |
| `chromium` | `e2e/gastrocore-lab-ci.spec.ts` | `npx playwright test --project=chromium` | Matrix CI — Desktop Chrome (`CT-CI-01` a `CT-CI-04`) |
| `firefox` | `e2e/gastrocore-lab-ci.spec.ts` | `npx playwright test --project=firefox` | Matrix CI — Desktop Firefox (`CT-CI-01` a `CT-CI-04`) |
| `webkit` | `e2e/gastrocore-lab-ci.spec.ts` | `npx playwright test --project=webkit` | Matrix CI — Desktop WebKit/Safari (`CT-CI-01` a `CT-CI-04`) |
| `e2e-sprint3-rbac-pin-rdc216` | `e2e/rbac-pin-responsividade.spec.ts`<br>`e2e/rdc216-auditoria-despensa.spec.ts` | `npx playwright test --project=e2e-sprint3-rbac-pin-rdc216` | E2E Desktop (`1366x820`) — RBAC/PIN, Cooldown 60s, RDC 216 e Trava de Auditoria |
| `e2e-sprint3-mobile-390x844` | `e2e/rbac-pin-responsividade.spec.ts` | `npx playwright test --project=e2e-sprint3-mobile-390x844` | E2E Mobile (`390x844`, touch) — Responsividade sem overflow e isolamento PIN |
| `api-sprint3-negativos-contratos` | `api/sprint3-negativos-contratos.spec.ts` | `npx playwright test --project=api-sprint3-negativos-contratos` | Contratos PostgREST (AAR), projeção segura e bloqueios negativos |

---

## Guia de Instalação e Execução Local

### Pré-requisitos
- **Node.js 20+** e **npm**
- **Git**

### Passo a Passo

1. **Clonar o repositório e acessar o diretório:**
   ```bash
   git clone https://github.com/FabianoPaiva/qa-gastrocore-ci.git
   cd qa-gastrocore-ci
   ```

2. **Instalar as dependências e os navegadores do Playwright:**
   ```bash
   npm install
   npx playwright install
   ```

3. **Configurar as variáveis de ambiente locais:**
   ```bash
   cp .env.example .env.local
   ```
   Preencha os valores no `.env.local` conforme necessário (o arquivo já é ignorado pelo `.gitignore`).

4. **Executar os testes localmente:**
   ```bash
   # Rodar a suíte principal de smoke/CI no Chromium
   npx playwright test --project=chromium

   # Rodar toda a matriz configurada no playwright.config.ts
   npx playwright test

   # Abrir o relatório HTML interativo após a execução
   npx playwright show-report
   ```

---

## Configuração de Secrets no GitHub Actions

A suíte pública (`gastrocore-lab-ci.spec.ts`) executa automaticamente contra `https://lab.gastrocore.cesic.com.br` sem exigir credenciais. Para habilitar também as suítes autenticadas (KDS por PIN, Backoffice e contratos Supabase/PostgREST), cadastre as variáveis do seu `.env.local` em:

> **Repositório no GitHub → Settings → Secrets and variables → Actions → New repository secret**

| Categoria | Nome do Secret | Obrigatório | Finalidade |
| :--- | :--- | :---: | :--- |
| **Backend / API** | `SUPABASE_URL` | Opcional* | Endpoint base da API PostgREST/Supabase |
| **Backend / API** | `SUPABASE_ANON_KEY` | Opcional* | Chave pública anônima para testes de contrato AAR |
| **Backoffice** | `QA_MANAGER_EMAIL` | Opcional* | E-mail de login do perfil Gestor |
| **Backoffice** | `QA_MANAGER_PASSWORD` | Opcional* | Senha de login do perfil Gestor |
| **Backoffice** | `QA_NUTRI_EMAIL` / `QA_NUTRI_PASSWORD` | Opcional | Credenciais do perfil Nutricionista |
| **Backoffice** | `QA_STOCK_EMAIL` / `QA_STOCK_PASSWORD` | Opcional | Credenciais do perfil Estoquista |
| **Operação KDS** | `QA_PIN_CHEF` | Opcional* | PIN operacional do Cozinheiro/Chef no KDS |
| **Operação KDS** | `QA_PIN_ATTENDANT` | Opcional* | PIN operacional do Atendente no KDS |
| **Operação KDS** | `QA_PIN_MANAGER` | Opcional | PIN operacional de supervisão |

*\*Quando não informados, os testes dependentes utilizam `test.skip(...)` gracioso sem quebrar a execução pública da esteira.*

---

## Publicação e Validação na Aba Actions

### Subindo Alterações para o Repositório Remoto
```bash
git add .
git commit -m "docs(readme): atualiza documentacao tecnica da esteira QA GastroCore CI"
git push -u origin main
```

### Checklist de Validação da Esteira

1. **Execução Automática (`push` na `main`):** acesse a aba **Actions** no GitHub e confirme a execução verde (`✅`) nos 3 jobs da matrix (`chromium`, `firefox`, `webkit`).
2. **Inspeção de Evidências (`Artifacts`):** abra o run concluído, baixe `playwright-report-chromium` na seção **Artifacts**, descompacte e abra `index.html` no navegador.
3. **Execução Manual (`workflow_dispatch`):** em **Actions → QA E2E Pipeline — GastroCore Lab → Run workflow**, escolha um navegador específico (ex.: `firefox`) ou uma suíte (`suite`) e acompanhe o *Job Summary*.
4. **Resiliência na Falha (`if: always()`):** em caso de falha de asserção, o workflow garante o upload automático do relatório HTML, `screenshot` e `trace` para diagnóstico rápido.

---

## Segurança e Boas Práticas

- **Zero Vazamento de Credenciais:** `.env.local`, `.env` e diretórios de saída (`playwright-report/`, `test-results/`, `node_modules/`) estão bloqueados no `.gitignore`.
- **Proteção de Dados Sensíveis:** testes automatizados validam explicitamente a ausência de exposição de `password_hash`, tokens ou valores financeiros na interface pública e nos terminais operacionais KDS.
- **Limpeza de Massa (AAR):** todos os testes de escrita via API executam *rollback* (`DELETE`) ao final da verificação para manter a integridade do ambiente compartilhado.
