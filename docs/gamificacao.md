# Estratégia de Gamificação (Cenários D e E)

## 1. Princípio Central: Pontos ≠ Habilidades

Para estimular motivação intrínseca (Montessori e consequências lógicas), o domínio separa completamente:

- **Pontos de Cooperação (`pointLedger`):** Moeda acumulável e gastável na **Loja de Trocas** por experiências em família.
- **Árvore de Habilidades (`skillsProgress`):** Mede crescimento contínuo em 4 eixos:
  - `ORGANIZATION` (**Organização**)
  - `STUDIES` (**Estudos**)
  - `SELF_CARE` (**Autocuidado**)
  - `COEXISTENCE` (**Convivência**)

## 2. Evolução de Habilidades (Cenário D)

Cada habilidade evolui pelos estágios:
`SEED` (Semente: 0–29 XP) → `SPROUT` (Broto: 30–79 XP) → `TREE` (Árvore: 80–159 XP) → `GUARDIAN` (Guardião: 160+ XP).

### Regras Anti-Farming e Reforço Positivo

- **Teto diário por habilidade (`DAILY_SKILL_XP_CAP = 20`):** Impede que fazer 30 tarefas triviais no mesmo dia maximize uma habilidade complexa.
- **Bônus de consistência (`+8 XP`):** Concluir atividade em um dia distinto inédito para aquela habilidade.
- **Bônus de autonomia (`+4 XP`):** Concluir sem acionar ajuda.
- **Pedir ajuda nunca pune:** Se `hadHelpRequest === true`, a habilidade continua ganhando XP base + consistência (nunca regride) e desbloqueia a conquista **`BRAVE_COMMUNICATOR` ("Comunicador Corajoso")**.

## 3. Conquistas

- `FIRST_STEP` — **Primeiro Passo:** Primeira tarefa concluída.
- `BRAVE_COMMUNICATOR` — **Comunicador Corajoso:** Concluiu tarefa após pedir ajuda sem desistir.
- `CONSISTENT_WEEK` — **Constância em Ação:** Praticou uma habilidade em 5 dias distintos.
- `AUTONOMOUS_HERO` — **Autonomia Brilhante:** Concluiu 10 atividades com autonomia em uma habilidade.

## 4. Loja de Trocas, Reserva Atômica e Conflito de Saldo (Cenário E)

- **Cálculo de saldo:**
  - `totalPoints = totalEarned - totalReversed - totalSpent`
  - `reservedPoints` = soma dos custos de resgates em `REDEMPTION_REQUESTED`
  - `availablePoints = totalPoints - reservedPoints`
- **Idempotência de resgate:** `requestRedemption` exige `idempotencyKey`. Cliques repetidos retornam o mesmo registro sem reservar duas vezes.
- **Bloqueio de saldo insuficiente:** Se `availablePoints < reward.costPoints`, lança `InsufficientBalanceError`.
- **Conflito após estorno (`ON_HOLD_BALANCE`):** Se uma tarefa antiga for revertida (`REVISED`) e `totalPoints` ficar menor que a soma das trocas pendentes, os resgates pendentes excedentes (mais recentes primeiro) transitam automaticamente para `ON_HOLD_BALANCE`, emitindo alerta prioritário para decisão amigável dos pais sem corromper o extrato.
