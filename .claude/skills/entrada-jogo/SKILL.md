---
name: entrada-jogo
description: Equipe de 12 agentes que melhora a entrada do Skullshift em UI, UX e arte - menu principal, menu de modos, escolha de controle e explicações (como jogar). Um pesquisa referências, 5 avaliam, um diretor define o conceito, 4 constroem com arquivos exclusivos e um verificador aprova com antes e depois. Use quando pedirem para modernizar, redesenhar ou melhorar o menu inicial, a escolha de controle ou as explicações do jogo.
---

# Entrada do Skullshift (12 agentes, em rodadas)

Regras: `skullshift/docs/entrada/CRITERIOS.md`. Tudo da rodada N em `skullshift/docs/entrada/rodadas/N/`.

| Papel | Agentes (`.claude/agents/ent-*.md`) |
|---|---|
| Referências | `ent-benchmark` |
| Avaliar | `ent-val-ui`, `ent-val-ux`, `ent-val-arte`, `ent-val-explicacoes`, `ent-val-novato` |
| Decidir | `ent-diretor` |
| Construir | `ent-kit` (primeiro), depois `ent-menu`, `ent-controles`, `ent-explicacoes` |
| Aprovar | `ent-verificador` |

Tipo não registrado na sessão: lance `general-purpose` com "Você é o agente ent-X. Leia e siga `.claude/agents/ent-X.md`. Rodada N."

1. **Preparar**: ninguém mais editando estas telas; `git status` limpo; cópia congelada do jogo numa porta própria.
2. **Fotografar o antes**: `scripts/responsivo/auditar.cjs --telas titulo,modos,controles,controles_vs,comojogar_teclado,comojogar_controle,comojogar_toque,comojogar_gestos,comojogar_vs`
   em todos os aparelhos, `--saida validacao/entrada/rodada-N`, mais `pranchas.py`.
3. **Referências e avaliação** em paralelo → `achados/`.
4. **Conceito**: `ent-diretor` → `CONCEITO.md` (as telas desenhadas, contratos do kit, dono de cada arquivo).
5. **Construir**: `ent-kit` sozinho; depois os outros três em paralelo, cada um com cópia e porta.
6. **Juntar**: textos traduzidos (`scripts/i18n/retext.py`), `npx tsc --noEmit`, `npx vitest run`.
7. **Verificar**: fotos de depois e `ent-verificador`. DEVOLVER volta ao dono (no máximo 2 voltas).
8. **Fechar**: `RELATORIO.md`, `HANDOFF.md`, commit em português (corpo sem acentos), push.
