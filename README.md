# Alun Rotina — Hackathon Parenting Tools (POSTECH 6FRNT)

Plataforma integrada (**Web + Mobile**) para o **Grupo Alun / FIAP School**, transformando a rotina familiar (6 a 18 anos) em autonomia, desenvolvimento de habilidades e colaboração entre responsáveis e filhos.

## Equipe

- **Alan Fernando Lenz** (`@alanfernando16`) — Core (`domain`, `application`), Firebase (`infra-firebase`, `firestore.rules`, Emulator, `seed`), CI/CD e Documentação de Regras/Arquitetura.
- **Victor G. Coelho** (`@victorgcoelho`) — Web (`apps/web`), Design System (`packages/design-tokens`), E2E (`e2e/`) e Deploy Vercel.
- **Amanda Ribeiro** (`@amandaribeiro5`) — Mobile (`apps/mobile`), Acessibilidade Mobile (TalkBack/VoiceOver) e Build Android/Expo.

## Estrutura do Monorepo

```text
/
├── apps/
│   ├── web/                 # Next.js (Hub dos Responsáveis)
│   └── mobile/              # Expo / React Native (Hub da Criança + Ações Rápidas)
├── packages/
│   ├── domain/              # Entidades puras, State Machine, Motor de Habilidades e In-Memory Store
│   ├── application/         # Casos de uso independentes de UI/Firebase (Cenários A–E)
│   ├── design-tokens/       # Tokens compartilhados de acessibilidade e tema
│   └── infra-firebase/      # Adaptadores Firebase (runTransaction, onSnapshot, seed.ts)
├── e2e/                     # Testes ponta a ponta (Playwright)
├── docs/                    # Documentação técnica obrigatória
├── firestore.rules          # Regras de segurança e isolamento por família/papel
├── firestore.indexes.json   # Índices compostos do Firestore
└── firebase.json            # Configuração do Firebase Emulator Suite
```

## Documentação Técnica

1. [Visão do Produto](docs/visao-produto.md)
2. [Arquitetura e Segurança](docs/arquitetura.md)
3. [Regras de Execução de Tarefas (Cenários A–C)](docs/regras-tarefas.md)
4. [Estratégia de Gamificação (Cenários D–E)](docs/gamificacao.md)
5. [Design System e Acessibilidade](docs/design-acessibilidade.md)
6. [Qualidade, Testes, CI/CD e Operação](docs/qualidade-operacao.md)

## Setup Rápido (100% Local com Firebase Emulator)

Pré-requisitos: **Node.js >= 20**, **pnpm >= 9** e **Java 21** (para o Firebase Emulator).

```bash
cp .env.example .env.local
pnpm install
pnpm lint
pnpm typecheck
pnpm test:unit
pnpm build
```

### Rodando o Emulator Suite + Seed (Família Silva)

```bash
# Terminal 1
pnpm emulators

# Terminal 2
pnpm seed
```

### Rodando Testes de Integração (`firestore.rules`)

```bash
npx -y firebase-tools@13 emulators:exec --only firestore --project demo-parenting-tools "pnpm test:integration"
```
