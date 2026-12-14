# Arquitetura do Sistema

## 1. Visão Geral & Clean Architecture

O projeto adota um **Monorepo TypeScript** gerenciado com **Turborepo** e **pnpm workspaces**, aplicando **Clean Architecture** e **Inversão de Dependência** para preservar exatamente as mesmas regras de negócio entre Web e Mobile.

```mermaid
flowchart TB
    subgraph UI["Camada de Apresentação (UI)"]
        WEB["apps/web (Next.js App Router)"]
        MOB["apps/mobile (Expo / React Native)"]
    end

    subgraph SHARED["Pacotes Compartilhados"]
        TOKENS["packages/design-tokens"]
        APP["packages/application (Casos de Uso)"]
        INFRA["packages/infra-firebase (Adaptadores SDK, runTransaction, onSnapshot)"]
        DOMAIN["packages/domain (Entidades, State Machine, Motor de Habilidades, Portas)"]
    end

    subgraph BAAS["Persistência e Segurança (Firebase Spark)"]
        AUTH["Firebase Auth (E-mail/Senha + Sessão PIN)"]
        FS["Cloud Firestore + firestore.rules"]
    end

    WEB --> APP
    WEB --> TOKENS
    WEB --> INFRA
    MOB --> APP
    MOB --> TOKENS
    MOB --> INFRA
    APP --> DOMAIN
    INFRA --> DOMAIN
    INFRA --> APP
    INFRA --> AUTH
    INFRA --> FS
```

### Regra Estrita de Dependências

`packages/domain` e `packages/application` possuem **zero dependências** de `react`, `react-native`, `next`, `expo` ou `firebase` (enforced via `no-restricted-imports` no `eslint.config.mjs`). Durante desenvolvimento/testes rápidos, `InMemoryStore` implementa todas as portas de repositório; em produção/emulator, `FirestoreTransactionRunner` (`packages/infra-firebase`) é injetado sem alterar casos de uso ou UI.

## 2. Modelagem no Cloud Firestore

Todos os dados pertencem exclusivamente à árvore `/families/{familyId}`:

- `members/{uid}` (`role: 'GUARDIAN' | 'CHILD'`, `childId?`)
- `invites/{inviteId}` (convite com código e expiração para 2º responsável)
- `children/{childId}` (dados mínimos, `pinHash` e `accessibilityPrefs`)
- `taskTemplates/{templateId}` (recorrência, turno, etapas, nível de confirmação, `choiceMode`)
- `taskInstances/{instanceId}` (ocorrência diária determinística `${templateId}_${YYYY-MM-DD}`)
- `schoolEvents/{eventId}` (provas, entregas e eventos escolares)
- `skillsProgress/{childId}_{category}` (XP e estágio por habilidade)
- `achievements/{childId}_{code}` (conquistas desbloqueadas)
- `rewards/{rewardId}` (catálogo da loja familiar)
- `pointLedger/{entryId}` (extrato imutável: `task_{instanceId}`, `reversal_{instanceId}`, `redemption_{redemptionId}`)
- `redemptions/{redemptionId}` (pedidos de troca com `idempotencyKey` e status)
- `alerts/{alertId}` (pedidos de ajuda, pendências de confirmação e resgates)
- `auditLogs/{logId}` (trilha append-only de auditoria)

## 3. Segurança, Privacidade (LGPD) e Concorrência

- **Isolamento Estrito:** `firestore.rules` exige autenticação e pertencimento em `/families/{familyId}/members/$(request.auth.uid)`. Uma família jamais lê ou escreve dados de outra.
- **Separação Real de Papéis no Servidor:** Perfis `CHILD` são bloqueados no servidor caso tentem aprovar tarefas `GUARDIAN_REQUIRED`, alterar `points`, manipular `pointLedger` ou criar/editar recompensas.
- **Idempotência & Concorrência:** Operações críticas executam em `runTransaction` com chaves determinísticas (`pointLedger/task_{instanceId}` e `idempotencyKey` em `redemptions`), garantindo que cliques simultâneos de dois responsáveis ou cliques duplos não dupliquem saldo.
- **Minimização de Dados (LGPD):** Apenas dados fictícios na demonstração, sem segredos no repositório e sem coleta de dados sensíveis desnecessários de menores.
