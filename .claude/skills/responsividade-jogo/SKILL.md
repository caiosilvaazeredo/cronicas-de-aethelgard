---
name: responsividade-jogo
description: Sistema multiagente de responsividade do Skullshift (15 agentes). 7 testadores leem medidas e fotos de 62 telas em 10 aparelhos (celular, dobrável, tablet, computador, ultralarga) e em outros idiomas, um coordenador prioriza, 6 ajustadores corrigem menus, explicações, HUD, mapas e modos com arquivos exclusivos, e um verificador aprova com antes e depois. Use quando pedirem para testar, validar ou ajustar responsividade, celular, tablet, tela em pé ou deitada, texto pequeno, cortado ou sobreposto, menus ou explicações.
---

# Responsividade do Skullshift (15 agentes, em rodadas)

Argumento: número da rodada (padrão: a próxima que não existe em `skullshift/docs/responsivo/rodadas/`).
Regras do que é "bom": `skullshift/docs/responsivo/CRITERIOS.md`. Você é o **orquestrador**: mede, distribui, junta, traduz, faz o commit.

| Papel | Agentes (`.claude/agents/resp-*.md`) |
|---|---|
| Testar | `resp-val-menus`, `-explicacoes`, `-hud`, `-mundo`, `-modos`, `-idiomas`, `-aparelhos` |
| Decidir | `resp-coordenador` |
| Ajustar | `resp-fix-base`, `-menus`, `-explicacoes`, `-hud`, `-mundo`, `-modos` |
| Aprovar | `resp-verificador` |

Se os tipos não estiverem registrados na sessão, lance `general-purpose` com "Você é o agente resp-X. Leia e siga
`.claude/agents/resp-X.md`. Rodada N."

## Fluxo de uma rodada N

1. **Preparar**: `git status` limpo; cópia congelada do jogo na porta 5174 (tar sem `node_modules`, `validacao`,
   `marketing`, `.git`; link para `node_modules`; `./node_modules/.bin/vite --port 5174 --strictPort`).
2. **Medir** (em segundo plano, com `NODE_PATH` apontando para o Playwright da máquina):
   - `node scripts/responsivo/auditar.cjs --base URL --saida validacao/responsivo/rodada-N --p 8`
   - girando: o mesmo com `--giro --aparelhos cel-em-pe,cel-deitado`
   - idiomas: `--saida validacao/responsivo/rodada-N-idiomas --idiomas de,ru,ja --aparelhos cel-deitado,cel-em-pe,computador`
   - `python3 scripts/responsivo/pranchas.py <pasta>` em cada pasta.
3. **Testar**: os 7 testadores em paralelo → `docs/responsivo/rodadas/N/achados/`.
4. **Priorizar**: `resp-coordenador` → `PRIORIDADES.md`. Confira que nenhum arquivo tem dois donos.
5. **Ajustar**: `resp-fix-base` primeiro se outros dependem dele; depois os demais em paralelo, cada um com a sua cópia
   congelada e porta (5181 a 5186).
6. **Juntar**: `npx tsc --noEmit`, `npx vitest run`, textos dos `textos-*.json` traduzidos com `scripts/i18n/retext.py`.
7. **Medir de novo** em `rodada-N-depois` e gerar pranchas com a pasta de antes.
8. **Verificar**: `resp-verificador`. DEVOLVER volta ao dono (no máximo 2 voltas).
9. **Fechar**: `RELATORIO.md` com a tabela antes e depois, nota no `HANDOFF.md`, commit em português (corpo sem acentos), push.

Fora do git: `validacao/`. Tela nova no jogo: acrescente em `scripts/responsivo/telas.cjs`.
