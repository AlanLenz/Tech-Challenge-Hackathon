# Qualidade, Testes, Segurança e Operação

## 1. Estratégia de Testes

- **Testes Unitários (`pnpm test:unit`):** Executados com **Vitest** em `packages/domain` e `packages/application`, cobrindo Máquina de Estados, Recorrência, Motor de Habilidades, Idempotência e Cenários A–E sem dependência de Firebase ou UI.
- **Testes de Integração (`pnpm test:integration`):** Executados com `@firebase/rules-unit-testing` no **Firebase Emulator Suite**, validando:
  - Isolamento cruzado entre famílias (`fam-a` vs `fam-b`).
  - Bloqueio de ações administrativas por perfil `CHILD` (aprovar `GUARDIAN_REQUIRED`, alterar pontos/ledger, criar recompensas, alterar PIN).
  - Imutabilidade do `pointLedger`.
- **Testes E2E (`e2e/`):** Planejados com **Playwright** para a jornada Web principal (Victor G. Coelho).

## 2. Pipeline CI/CD (`.github/workflows/ci.yml`)

Acionado em `push` e `pull_request` nas branches `main` e `develop`:

1. `quality-and-unit-tests`: `pnpm lint`, `pnpm typecheck`, `pnpm test:unit`, `pnpm build`.
2. `firebase-emulator-integration`: Sobe Java 21 + Firebase Firestore Emulator e executa `pnpm test:integration`.

## 3. Como Executar Localmente com Emulator & Seed

1. Copie `.env.example` para `.env.local` (nenhum segredo real é necessário no modo Emulator).
2. Instale dependências: `pnpm install`
3. Em um terminal, inicie os emuladores: `pnpm emulators`
4. Em outro terminal, popule a Família Silva: `pnpm seed`
5. Para rodar testes de integração automaticamente com Emulator efêmero:
   `npx -y firebase-tools@13 emulators:exec --only firestore --project demo-parenting-tools "pnpm test:integration"`

## 4. Limitações Conhecidas (Escopo do Edital)

- Integração com sistemas reais da FIAP School, envio real de e-mails/push notifications e bloqueio de notificações do sistema operacional não fazem parte do escopo obrigatório.
- As aplicações `apps/web`, `apps/mobile` e `e2e` encontram-se estruturadas no monorepo com workspaces e contratos prontos para o desenvolvimento das frentes de Web e Mobile.
