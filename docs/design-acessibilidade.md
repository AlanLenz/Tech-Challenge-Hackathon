# Design System & Acessibilidade

> **Responsáveis pela evolução visual:** Victor G. Coelho (Web + Tokens + A11y Web) e Amanda Ribeiro (Mobile + A11y Mobile).

## 1. Preferências Persistidas por Criança (`AccessibilityPreferences`)

Persistidas em `/families/{familyId}/children/{childId}` e reaplicadas automaticamente no login:

1. **Tamanho de fonte (`fontScale`):** 4 níveis (`1`, `1.15`, `1.3`, `1.5`), respeitando escala do SO.
2. **Cores e Temas (`theme`, `highContrast`):** Light / Dark + Toggle de Alto Contraste ($\ge 4.5:1$ WCAG AA no padrão; $\ge 7:1$ WCAG AAA no alto contraste).
3. **Tipografia (`dyslexiaFont`):** Fonte padrão legível (`Inter` / `Plus Jakarta Sans`) + opção para Dislexia (`Lexend` / `OpenDyslexic`).
4. **Complexidade (`simpleMode`):** Modo Padrão vs. Modo Simples (oculta métricas secundárias, destaca 1 card central por vez e botões amplos).
5. **Estímulos (`reducedMotion`, `soundEnabled`):** Redução de animações/confetes e controle de sons in-app.

## 2. Diretrizes de Interface

- **Nunca depender só de cor:** Badges de status e feedback usam ícone + texto + contraste adequado.
- **Web:** Navegação completa por teclado (`Tab`, `Enter`, `Esc`), foco visível e _focus trap_ em modais/drawers; verificação com `axe-core` / Lighthouse.
- **Mobile:** Áreas de toque $\ge 48 \times 48\text{dp}$ (`MIN_TOUCH_TARGET_DP = 48` em `packages/design-tokens`) e validação com TalkBack / VoiceOver.
