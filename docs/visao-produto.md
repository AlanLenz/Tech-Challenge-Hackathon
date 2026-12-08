# Visão do Produto — Alun Rotina (Parenting Tools)

## 1. Problema

Famílias da **FIAP School / Grupo Alun** com crianças e adolescentes de **6 a 18 anos** convivem com cobranças repetitivas, informações espalhadas entre agendas/mensagens, falta de sincronização entre múltiplos responsáveis e pouca visibilidade das conquistas e dificuldades das crianças.

## 2. Proposta de Valor

Transformar a rotina familiar em **autonomia, aprendizado e colaboração** (inspirada em motivação intrínseca, consequências lógicas e filosofia Montessori), substituindo cobranças por escolhas guiadas, apoio acolhedor e evolução visível de habilidades.

## 3. Personas de Demonstração (Família Silva)

- **Ana Silva (`GUARDIAN`):** Responsável 1, organiza rotinas e acompanha alertas.
- **Bruno Silva (`GUARDIAN`):** Responsável 2, convidado via código/link, compartilha permissões e histórico de confirmações.
- **Lucas Silva (`CHILD`, 7 anos):** Utiliza **Modo Simples**, fonte ampliada (`130%`) e fonte para **dislexia** (`Lexend`/`OpenDyslexic`).
- **Marina Silva (`CHILD`, 13 anos):** Utiliza **Modo Padrão**, maior autonomia com tarefas `AUTO` e acompanhamento escolar.

## 4. Divisão por Plataforma (Sem Duplicação de Telas)

| Plataforma                 | Público Principal                | Cobertura                                                                                                                                                                                                                                                        |
| :------------------------- | :------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Web (`apps/web`)**       | Responsáveis                     | Auth, criação de família, convite para 2º responsável, gestão de filhos + 5 preferências A11y, CRUD de tarefas/etapas, Agenda Escolar, Painel Semanal, Fila de Confirmação (individual/lote/revisão), Central de Alertas e Loja/Evolução.                        |
| **Mobile (`apps/mobile`)** | Crianças + Apoio Rápido dos Pais | Login inicial + seletor de criança (PIN), **Meu Dia** (Manhã/Tarde/Noite), **Tarefa Guiada** (etapas + timer visual), **Modo Foco**, **Eu Escolho**, **Preciso de Ajuda**, **Meu Progresso**, **Loja de Trocas** e área rápida dos pais (alertas + confirmação). |
