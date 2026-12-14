# Design System & Acessibilidade

## 1. Identidade Visual & Paleta Acessível (`packages/design-tokens`)

Produto: **Autonominhos** (`"Crescer fazendo."` · `Hackathon FIAP POSTECH · Parenting Tools`, público de 6 a 18 anos).
Referência oficial no Figma: `Autonominhos — Identidade Visual` (`fileKey: X44eXSegEoiKnyBf4zXLOV`).

- **Verde-broto (`#237A4C` / `accent`):** Área da criança, ações principais e status **Feito**.
- **Azul-céu (`#3A6FD8` / `primary`):** Área dos pais, aprovações e anel de foco (`3px` + `2px` de respiro).
- **Lilás-ajuda (`#7457C9` / `help`):** Ação acolhedora `"Preciso de ajuda"`, sem tom de alarme.
- **Amarelo-sol (`#F5B83D` / `achievementSolid`):** Conquistas e loja de trocas (apenas preenchimento sobre claro; texto usa `#8A5A00`).
- **Laranja-calma (`#A8481A` / `warningText`):** Pendente / atenção — **sem vermelho de erro ou punição**.

| Tema                    | Uso                  | Fundo (`background` / `surface`) | Texto (`textPrimary`) | Pais (`primary`)      | Criança (`accent`)    | Meta WCAG         |
| :---------------------- | :------------------- | :------------------------------- | :-------------------- | :-------------------- | :-------------------- | :---------------- |
| **Claro (`light`)**     | Padrão diurno        | `#FBF8F3` / `#FFFFFF`            | `#1F1C19`             | `#3A6FD8` / `#FFFFFF` | `#237A4C` / `#FFFFFF` | AA ($\ge 4.5:1$)  |
| **Escuro (`dark`)**     | Conforto noturno     | `#141210` / `#1F1C19`            | `#FBF8F3`             | `#8FB0F0` / `#141210` | `#6FBF92` / `#141210` | AA ($\ge 4.5:1$)  |
| **High Contrast Light** | Baixa visão (claro)  | `#FFFFFF` / `#FFFFFF`            | `#000000`             | `#142E63` / `#FFFFFF` | `#174F31` / `#FFFFFF` | AAA ($\ge 7.0:1$) |
| **High Contrast Dark**  | Baixa visão (escuro) | `#000000` / `#141210`            | `#FFFFFF`             | `#CFDDF8` / `#000000` | `#C9E8D6` / `#000000` | AAA ($\ge 7.0:1$) |

Todas as combinações de contraste (texto, pais, criança, ajuda, conquistas e pendente) são verificadas automaticamente em `packages/design-tokens/tests/contrast.test.ts`.

## 2. Tipografia e Preferências Persistidas (`AccessibilityPreferences`)

Persistidas em `/families/{familyId}/children/{childId}` e reaplicadas automaticamente no login:

1. **Tamanho de fonte (`fontScale`):** 4 níveis (`1`, `1.15`, `1.3`, `1.5`), respeitando a escala do SO (`rem` na Web e `fontScale` no React Native).
2. **Cores e Temas (`theme`, `highContrast`):** Claro / Escuro + Toggle de Alto Contraste.
3. **Tipografia (`dyslexiaFont`):**
   - **Títulos e marca:** `Nunito` (700 e 800 ExtraBold).
   - **Leitura padrão:** `Atkinson Hyperlegible Next` (400 e 600 — distingue `I`, `l` e `1`).
   - **Leitura facilitada (dislexia):** `Lexend` (+3% `letter-spacing`, entrelinha `1.75`; alternativa OpenDyslexic).
4. **Complexidade (`simpleMode`):** Modo Padrão vs. Modo Simples (uma coisa por tela e botões amplos).
5. **Baixo Estímulo (`reducedMotion`, `soundEnabled`):** Transições de `250ms` ou `0ms` (fade), celebrações até `1,2s` e sem elementos piscando.

## 3. Diretrizes de Interface

- **Nunca depender só de cor:** Status sempre combinam ícone + texto + contraste adequado; ícones infantis sempre acompanhados de rótulo.
- **Alvos de toque e foco:** $\ge 48 \times 48\text{dp}$ para Pais (`MIN_TOUCH_TARGET_DP = 48`), $\ge 64 \times 64\text{dp}$ para Criança (`CHILD_TOUCH_TARGET_DP = 64`), espaçamento mínimo de `8px` entre alvos e foco visível com anel azul (`3px` + `2px` de respiro).
- **Web (`apps/web`):** Next.js App Router + Tailwind CSS + CSS Variables (`buildThemeCssVariables`), logo oficial **Autonominhos** (`/brand/*.svg`) e suporte às 5 preferências de acessibilidade.
- **Mobile (`apps/mobile`):** Expo + Native Stack (`ProfileSelector` → `ChildHome` / `GuardianQuick`) com fontes `Nunito`, `Atkinson Hyperlegible Next` e `Lexend`.
