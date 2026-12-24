---
name: multiplayer-jogo
description: Equipe de multiplayer do Skullshift (13 agentes) para o Versus (local e online) e o lado social da Oficina de fases. Testadores de UX/UI e jornada, rede (ping, atraso, determinismo), qualidade das partidas e anti-trapaça leve, um de benchmarking, um coordenador, dois melhoradores e um verificador. Use quando pedirem para testar, melhorar ou planejar o multiplayer, o online, o compartilhamento de fases ou o anti-cheat.
---

# Multiplayer do Skullshift (em rodadas)

Argumento: número da rodada (padrão: a próxima que não existe em `skullshift/docs/multiplayer/rodadas/`).
Plano: `skullshift/docs/multiplayer/PLANO.md`. Agentes: `.claude/agents/mp-*.md` (se não estiverem registrados,
lance `general-purpose` com "Você é o agente mp-X. Leia e siga `.claude/agents/mp-X.md`. Rodada N.").

1. **Preparar**: `git status` limpo; cópia congelada do jogo na porta 5174 (como em `qualidade-jogo`). Capturas das
   telas do online, do Loadout, do Como jogar e do hub da Oficina em `skullshift/validacao/multiplayer/rodada-N/`
   (`node scripts/qualidade/coletar.cjs --base <url> --saida validacao/multiplayer/rodada-N --so telas`).
2. **Testar**: os 9 testadores em paralelo (8 por modo + `mp-benchmark`) → `docs/multiplayer/rodadas/N/achados/`.
3. **Priorizar**: `mp-coordenador` → `PRIORIDADES.md` (≤ 12, um arquivo = um dono, desempenho primeiro).
4. **Melhorar**: `mp-melhoria-versus` e `mp-melhoria-oficina` em paralelo.
5. **Juntar**: `npx tsc --noEmit`, `npx vitest run`; textos novos nos 11 idiomas (`scripts/i18n/retext.py`).
6. **Verificar**: cópia congelada atualizada → `mp-verificador` (e2e do online e da Oficina). Máx. 2 voltas.
7. **Fechar**: `docs/multiplayer/rodadas/N/RELATORIO.md`, nota no `skullshift/HANDOFF.md`, um commit por rodada,
   push. Nunca merge na main, force-push nem PR sem pedido.

Não rode esta skill ao mesmo tempo que outra equipe que mexa nos mesmos arquivos (`GameScene.ts`, `MakerScene.ts`).
