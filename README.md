# QA GastroCore CI — Esteira Automatizada E2E & Contratos API (Playwright + GitHub Actions)

[![QA E2E Pipeline — GastroCore Lab](https://github.com/FabianoPaiva/qa-gastrocore-ci/actions/workflows/qa-e2e.yml/badge.svg)](https://github.com/FabianoPaiva/qa-gastrocore-ci/actions/workflows/qa-e2e.yml)

Este repositório consolida a suíte completa de Engenharia de Qualidade (**Squad QA-4 — Sprints 1, 2 e 3**) do **GastroCore ERP v0.4.0** e implementa a esteira oficial de **Integração Contínua (CI)** no GitHub Actions executando testes automatizados contra o ambiente público **GastroCore Lab** (`https://lab.gastrocore.cesic.com.br`).

---

## Estratégia da Esteira CI/CD

A esteira executa automaticamente em eventos de `push` e `pull_request` na branch `main`, além de possuir agendamento noturno via `cron` (`03:00 UTC`) e disparo manual sob demanda (`workflow_dispatch`) com seleção dinâmica de navegador (`all`, `chromium`, `firefox` ou `webkit`). Aplicamos `concurrency` para cancelar execuções obsoletas no mesmo branch, `timeout-minutes` de segurança e execução em *matrix* multi-navegador com `fail-fast: false` para isolar falhas por engine. Em caso de erro, evidências de `screenshot` (`only-on-failure`) e `trace` (`on-first-retry`) são geradas e publicadas no relatório HTML nos *Artifacts* (`if: always()`, retenção de 7 dias) junto com um *Job Summary* executivo.

---

## Arquitetura Consolidada do Projeto (Sprints 1, 2 e 3)

A estrutura abaixo une todos os artefatos produzidos ao longo das sprints em um repositório limpo, isolado e pronto para execução no CI:

```text
qa-gastrocore-ci/
├── .github/
│   └── workflows/
│       └── qa-e2e.yml                               # Pipeline CI/CD (Push, PR, Dispatch, Cron, Matrix, Artifacts e Job Summary)
├── tests/
│   └── squads/
│       └── qa-4/
│           ├── api/                                 # Testes de Contrato API PostgREST (Padrão AAR)
│           │   ├── estoque-compras-contracts.spec.ts
│           │   ├── sprint3-negativos-contratos.spec.ts
│           │   └── supabase-contracts.spec.ts
│           ├── e2e/                                 # Suítes End-to-End (Playwright)
│           │   ├── gastrocore-lab-ci.spec.ts        # Suíte principal CI contra GastroCore Lab (4 cenários E2E)
│           │   ├── estoque-compras.spec.ts          # Fluxos de Estoque, PVPS, Kardex e Açougue
│           │   ├── happy-path.spec.ts               # Caminhos felizes Backoffice & KDS
│           │   ├── rbac-pin-responsividade.spec.ts  # Isolamento Dual-Shell, Cooldown PIN e Mobile 390x844
│           │   └── rdc216-auditoria-despensa.spec.ts# Termometria ANVISA RDC 216 e Trava de Auditoria
│           ├── fixtures/
│           │   └── auth.fixture.ts                  # Fixtures tipadas de autenticação e contexto REST
│           ├── gherkin/                             # Especificações BDD (Sprint 1)
│           │   ├── 01-backoffice-fichas-cardapio.feature
│           │   ├── 02-estoque-kardex-pvps-nfe.feature
│           │   ├── 03-acougue-requisicao-d1-cubas.feature
│           │   ├── 04-kds-operacao-balanca-rdc216.feature
│           │   └── 05-rbac-autenticacao-pin-seguranca.feature
│           ├── helpers/
│           │   └── env.helper.ts                    # Leitura segura de variáveis de ambiente
│           ├── masses/                              # Massas de dados tipadas (Sprints 2 e 3)
│           │   ├── checkout.mass.ts
│           │   ├── sprint2-estoque.mass.ts
│           │   ├── sprint2-seguro.mass.ts
│           │   └── sprint3.mass.ts
│           ├── pages/                               # Page Object Models (POM puros sem expect)
│           │   ├── AuthAndShellPage.ts
│           │   ├── CheckoutPage.ts
│           │   └── KdsAndThermalPage.ts
│           ├── unit/                                # Testes Unitários de Regras de Negócio (Vitest - Sprint 1)
│           │   ├── kioskUtils.test.ts
│           │   ├── menuMath.test.ts
│           │   ├── nfeXmlParser.test.ts
│           │   ├── pricingStrategy.test.ts
│           │   ├── rbacPermissions.test.ts
│           │   ├── recipeMath.test.ts
│           │   └── stockRules.test.ts
│           ├── .env.example                         # Modelo de variáveis de ambiente
│           └── vitest.config.ts                     # Configuração Vitest (Sprint 1)
├── .env.example                                     # Modelo de variáveis na raiz do projeto
├── .gitignore                                       # Bloqueia node_modules, .env.local e relatórios locais
├── package.json                                     # Dependências e scripts de execução
├── playwright.config.ts                             # Configuração oficial Playwright pronta para CI
└── README.md                                        # Documentação principal da esteira
```

---

## Como Baixar, Configurar e Subir no GitHub (Passo a Passo)

### 1. Baixar o projeto
1. Fazer o git clone https://github.com/FabianoPaiva/qa-gastrocore-ci.git
2. 
3. 

### 2. Instalar Dependências e Validar Localmente
```bash
# Instalar dependências do Node/Playwright
npm install

# Instalar os navegadores do Playwright
npx playwright install

# Copiar o arquivo modelo de variáveis de ambiente (nunca commitar o .env.local)
cp .env.example .env.local

# Rodar os testes E2E localmente contra o GastroCore Lab
npm run test:e2e:smoke
```

### 3. Criar o Repositório Separado no GitHub e Subir o Código
1. Acesse o [GitHub](https://github.com) e crie um novo repositório **Público** chamado **`qa-gastrocore-ci`** (sem marcar *Add a README file* ou *.gitignore*, pois o pacote já contém ambos).
2. No terminal, na raiz da pasta `qa-gastrocore-ci`, execute:
```bash
git init
git add .
git commit -m "chore(ci): configura esteira E2E Playwright no GitHub Actions para GastroCore Lab"
git branch -M main
git remote add origin https://github.com/FabianoPaiva/qa-gastrocore-ci.git
git push -u origin main
```

### 4. Configurar Secrets Opcionais no GitHub (Para Suítes Autenticadas)
A suíte principal (`gastrocore-lab-ci.spec.ts`) executa e passa imediatamente contra `https://lab.gastrocore.cesic.com.br` sem necessidade de credenciais. Caso deseje habilitar também os testes autenticados da Sprint 3 no CI, acesse **Settings → Secrets and variables → Actions → New repository secret** e cadastre:
- `SUPABASE_URL` e `SUPABASE_ANON_KEY`
- `QA_MANAGER_EMAIL` e `QA_MANAGER_PASSWORD`
- `QA_PIN_CHEF` e `QA_PIN_ATTENDANT`

---

## Roteiro de Validação na Aba Actions (Checklist da Atividade)

1. **Execução Verde Automática (`push`):** Logo após o `git push -u origin main`, abra a aba **Actions** do seu repositório no GitHub e confirme que o workflow **QA E2E Pipeline — GastroCore Lab** executou os 3 jobs da matrix (`chromium`, `firefox`, `webkit`) com status verde (`✅`).
2. **Download do Artifact:** Clique na execução concluída, role até a seção **Artifacts** e baixe `playwright-report-chromium` (descompacte e abra o `index.html` no navegador para inspecionar o relatório).
3. **Execução Manual (`workflow_dispatch`):** Na aba **Actions**, clique em **QA E2E Pipeline — GastroCore Lab** → **Run workflow**, selecione apenas `firefox` (ou `webkit`) no seletor de navegador e confirme a execução individual.
4. **Teste de Falha Proposital (Validação de Evidências):**
   - Altere temporariamente uma asserção em `tests/squads/qa-4/e2e/gastrocore-lab-ci.spec.ts` (ex.: `expect(bodyText).toContain('TEXTO_INEXISTENTE_TESTE_FALHA')`).
   - Faça `git commit` e `git push`.
   - Verifique na aba **Actions** que a esteira ficará vermelha (`❌`), mas o passo de upload rodará mesmo assim (`if: always()`), permitindo baixar o Artifact com o **screenshot da falha** e o **trace**.
   - Reverta a alteração e faça `git push` para deixar a esteira novamente verde (`✅`).
