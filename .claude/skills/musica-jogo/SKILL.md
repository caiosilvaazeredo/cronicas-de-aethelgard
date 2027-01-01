---
name: musica-jogo
description: Equipe de 10 agentes que revisa e melhora a trilha do Skullshift (composição, melodia, harmonia, arranjo e encaixe com cada fase) aprendendo com a técnica de outros jogos. Dois pesquisam referências, três criticam, quatro compõem com arquivos exclusivos e um verifica com gravações de antes e depois. Use quando pedirem para revisar, melhorar ou compor músicas do jogo.
---

# Música do Skullshift (10 agentes, em rodadas)

Regras: `skullshift/docs/musica/GUIA.md`. Tudo da rodada N em `skullshift/docs/musica/rodadas/N/`.

| Papel | Agentes (`.claude/agents/mus-*.md`) |
|---|---|
| Referências | `mus-ref-melodia`, `mus-ref-arranjo` |
| Criticar | `mus-val-melodia`, `mus-val-harmonia`, `mus-val-arranjo` |
| Compor | `mus-comp-comeco`, `mus-comp-meio`, `mus-comp-fim`, `mus-comp-acao` |
| Aprovar | `mus-verificador` |

Tipo não registrado na sessão: lance `general-purpose` com "Você é o agente mus-X. Leia e siga `.claude/agents/mus-X.md`. Rodada N."

1. **Dossiê**: `analisar.mjs <tema> <fase> --notas` de tudo numa pasta de rascunho, e cópia de `src/game/themes` de antes.
2. **Referências e crítica** em paralelo -> `achados/`.
3. **Plano** (quem conduz a sessão): `PLANO.md`, com o que cada compositor muda, a técnica, o aceite e o que não tocar.
4. **Motor** (`score.ts`, `music.ts`), se o plano pedir: antes dos compositores, por quem conduz.
5. **Compor** em paralelo, arquivos exclusivos. 6. Testes. 7. **Verificar** (no máximo 2 voltas).
8. `RELATORIO.md`, `HANDOFF.md`, commit, e gravações de antes e depois para o dono ouvir: só ele julga o som.
