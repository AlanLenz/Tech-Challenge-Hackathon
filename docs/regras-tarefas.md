# Regras de Negócio — Execução de Tarefas (Cenários A–C)

## 1. Máquina de Estados de `TaskInstance`

```mermaid
stateDiagram-v2
    [*] --> PENDING: Materialização da ocorrência do dia
    PENDING --> IN_PROGRESS: Criança inicia (Modo Foco / Guiada)
    PENDING --> SKIPPED_BY_CHOICE: Criança escolhe outra opção do trio (1 de 3)
    PENDING --> EXPIRED: Dia encerrou sem execução (sem punição)

    IN_PROGRESS --> PAUSED: Interrupção / Pausa
    PAUSED --> IN_PROGRESS: Retomada
    IN_PROGRESS --> HELP_REQUESTED: Botão "Preciso de Ajuda" (gera alerta)
    HELP_REQUESTED --> IN_PROGRESS: Criança retoma (com ou sem apoio)

    IN_PROGRESS --> COMPLETED: Conclui (Nível = AUTO) + Credita Pontos
    IN_PROGRESS --> AWAITING_CONFIRMATION: Conclui (Nível = GUARDIAN_REQUIRED)

    AWAITING_CONFIRMATION --> COMPLETED: Responsável aprova (1x idempotente) + Credita Pontos
    AWAITING_CONFIRMATION --> NEEDS_REVISION: Responsável pede ajuste gentil
    NEEDS_REVISION --> IN_PROGRESS: Criança ajusta

    COMPLETED --> REVISED: Responsável corrige aprovação indevida (estorna pontos)
```

## 2. Atores Autorizados por Transição

- **Criança (`CHILD`):** `START`, `SKIP_BY_CHOICE`, `PAUSE`, `RESUME`, `REQUEST_HELP`, `COMPLETE` (transita para `COMPLETED` somente se `confirmationLevel === 'AUTO'`; caso contrário vai para `AWAITING_CONFIRMATION`).
- **Responsável (`GUARDIAN`):** Todas as ações de gestão de templates, `CONFIRM` (individual ou em lote), `REQUEST_REVISION` (`NEEDS_REVISION`), `REVERT_APPROVAL` (`REVISED`), `EXPIRE`.
- **Sistema (`SYSTEM`):** Materialização diária e expiração de ocorrências antigas sem punição.

## 3. Decisões dos Cenários A, B e C

### Cenário A — Recorrência, Histórico e "Eu Escolho"

- Responsáveis criam `TaskTemplate` com frequência (`ONCE`, `DAILY`, `WEEKLY`).
- Ocorrências `TaskInstance` são materializadas com ID determinístico `${templateId}_${YYYY-MM-DD}`.
- **Preservação do histórico:** Editar um template altera **apenas** ocorrências futuras (`scheduledDate >= fromDateStr`) ainda em `PENDING`. Tarefas passadas, em andamento ou concluídas permanecem intactas.
- **Modalidade "Eu Escolho":**
  1. **Ordenação Livre no Turno:** A criança reordena suas tarefas de Manhã, Tarde ou Noite (`reorderShiftTasks`).
  2. **Bloco 1 de 3 (`PICK_ONE_OF_THREE`):** Os pais configuram 3 opções vinculadas por `choiceGroupId`. Ao escolher 1 (`chooseTaskOption`), as outras 2 transitam automaticamente para `SKIPPED_BY_CHOICE` sem penalidade.

### Cenário B — Pedido de Ajuda & Temporizador

- Acionar `HELP_REQUESTED` registra tag (`DID_NOT_UNDERSTAND`, `NEED_MATERIAL`, `TOO_TIRED`, `OTHER`) e mensagem opcional, gera `FamilyAlert` com severidade `PRIORITY`, **não desconta pontos** e **não bloqueia** a retomada (`RESUME`).
- Quando o temporizador visual zera, a UI exibe aviso suave respeitando preferências de som/estímulo, sem reprovar automaticamente a tarefa.

### Cenário C — Confirmação, Idempotência e Revisão

- **Cliques simultâneos (Ana & Bruno):** `confirmTask` executa em `runTransaction` verificando `status === 'AWAITING_CONFIRMATION'` e gravando `pointLedger/task_{instanceId}` de forma idempotente. O segundo clique recebe `alreadyConfirmed: true` sem duplicar crédito.
- **Histórico de autoria:** `confirmedBy` e `confirmedAt` ficam persistidos na instância e no `auditLogs`.
- **Revisão / Estorno (`REVISED`):** Caso uma tarefa tenha sido aprovada por engano, o responsável aciona `revertCompletedTask`, transitando `COMPLETED -> REVISED` e lançando `TASK_REVERSAL` negativo (`reversal_{instanceId}`) no extrato.

## 4. Cenários Verificáveis (Feliz + Exceções)

1. **Cenário Feliz:** Responsável cria tarefa `GUARDIAN_REQUIRED` (30 pts) → criança executa com etapas, conclui (`AWAITING_CONFIRMATION`) → responsável confirma → extrato credita +30 pts e habilidade evolui.
2. **Exceção 1 (Pedido de Ajuda + Pausa):** Criança pausa (`PAUSED`), retoma, aciona `HELP_REQUESTED`, recebe apoio, retoma e conclui sem perda de pontos e desbloqueando _"Comunicador Corajoso"_.
3. **Exceção 2 (Concorrência + Revisão/Estorno):** Dois responsáveis clicam em aprovar ao mesmo tempo → crédito único → posteriormente um responsável reverte (`REVISED`) → estorno auditável de -30 pts no `pointLedger`.
