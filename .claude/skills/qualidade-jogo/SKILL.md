---
name: qualidade-jogo
description: Sistema multiagente de testes e qualidade do Skullshift (22 agentes). 16 testadores olham o jogo por lentes de game design (MDA, Book of Lenses, fluxo, game feel, kishōtenketsu, acessibilidade), um coordenador prioriza, quatro melhoradores (mecânica, estética, dinâmica, roteiro) mudam o jogo e um verificador aprova. Use quando pedirem para testar, avaliar, melhorar ou polir o jogo, a jogabilidade, a estética ou a dificuldade.
---

# Qualidade do Skullshift (22 agentes, em rodadas)

Argumento: o número da rodada (padrão: a próxima que não existe em `skullshift/docs/qualidade/rodadas/`).
Base: `skullshift/docs/qualidade/GDD.md` (o que o jogo deve ser) e `skullshift/docs/qualidade/PLANO.md`
(teoria, gravidade, formato do achado, metas, os 22 agentes).

Você (sessão principal) é o **orquestrador**: não testa nem implementa; coleta, distribui, junta, traduz e faz o commit.

## Agentes (`.claude/agents/qa-*.md`)

Testadores (só leem e escrevem o próprio arquivo de achados): `qa-sensacao`, `qa-combate`, `qa-formas`,
`qa-level-design`, `qa-chefes`, `qa-voo`, `qa-dificuldade`, `qa-progressao`, `qa-visual`, `qa-audio`,
`qa-interface`, `qa-acessibilidade`, `qa-narrativa`, `qa-enredo`, `qa-tecnico`, `qa-social`.
Coordenação: `qa-coordenador`. Melhoradores: `qa-mecanica`, `qa-estetica`, `qa-dinamica`, `qa-roteiro`. Aprovação: `qa-verificador`.

Se os tipos `qa-*` não estiverem registrados na sessão (a sessão começou fora do repositório), lance
`general-purpose` com: "Você é o agente qa-X. Leia e siga `.claude/agents/qa-X.md` (o corpo depois do
cabeçalho). Rodada N."

## Fluxo de uma rodada N

1. **Preparar**: `git status` limpo; uma cópia congelada do jogo no ar (copie `skullshift/` sem
   `node_modules`, `marketing`, `validacao`, `.git` para uma pasta temporária, ligue o `node_modules` por link e
   rode `npx vite --port 5174 --strictPort` lá). O servidor de desenvolvimento recarrega a página quando um
   arquivo muda e estraga a coleta.
2. **Coletar**: `node scripts/qualidade/coletar.cjs --base http://localhost:5174 --saida validacao/qualidade/rodada-N`
   (~40 min: dados, game feel, telas, 21 fases, 3 robôs em todas as fases). Leia `resumo.md`.
3. **Testar**: os 16 testadores **em paralelo** (uma mensagem com 16 chamadas, em segundo plano). Cada um
   escreve `skullshift/docs/qualidade/rodadas/N/achados/<agente>.md`.
4. **Triar**: `qa-coordenador` → `PRIORIDADES.md` (≤ 12 mudanças, um arquivo = um dono). Confira que não há
   arquivo com dois donos.
5. **Melhorar**: `qa-mecanica`, `qa-estetica`, `qa-dinamica`, `qa-roteiro` em paralelo, cada um só com os seus itens e arquivos.
   Dono sem trabalho não é lançado.
6. **Juntar**: `npx tsc --noEmit` e `npx vitest run`. Textos PT-BR novos → `scripts/i18n/retext.py` (11 idiomas).
7. **Verificar**: copie o código novo para a cópia congelada, religue-a e lance `qa-verificador` com a porta.
   DEVOLVER → manda cada item ao dono e repete 6–7 (no máximo 2 voltas; depois corrija você ou leve ao backlog).
8. **Fechar**: `docs/qualidade/rodadas/N/RELATORIO.md` (o que mudou, métricas antes/depois, backlog),
   seção "Qualidade (rodadas)" no `skullshift/HANDOFF.md`, um commit por rodada (mensagem em português sem
   acentos no corpo), push para a branch de trabalho. Nunca merge na main, force-push nem PR sem pedido.
   Fora do git: `validacao/`, sprites, fontes, SDK, `marketing/tools/out`.
9. **Relatar** ao usuário: mudanças, métricas, capturas antes/depois e o backlog da próxima rodada.

## Regras

- O GDD manda. Mudança que contradiz um pilar precisa de motivo escrito no RELATORIO e atualização do GDD.
- Lore: só o `qa-roteiro` mexe, dentro do cânone do HANDOFF; nomes não mudam. Sem arte de outros jogos.
- Fases que o robô "trava" de propósito (ex.: Escadaria exige pique) ficam listadas no PRIORIDADES como exceção.
- Se faltar algo para instalar, pergunte ao usuário antes.
