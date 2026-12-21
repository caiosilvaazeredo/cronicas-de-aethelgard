---
name: evoluir-oficina
description: Sistema multiagente orquestrado que implementa na Oficina de fases (modo criação) do Skullshift as ideias boas de Super Mario Maker 2 e LittleBigPlanet, em ondas, seguindo o backlog de skullshift/docs/oficina/REFERENCIAS.md. Use quando pedirem para evoluir, melhorar ou implementar recursos no modo criação, no editor ou na Oficina.
---

# Evoluir a Oficina de fases (multiagente orquestrado)

Argumento: o número da onda (`1` a `4`) ou uma lista de itens (`1,16,2`). Sem argumento, faça a
próxima onda que ainda tem itens `a fazer` no backlog (seção 4 do REFERENCIAS.md).

Você (a sessão principal) é o **orquestrador**: não implementa; distribui, junta, confere e faz o commit.

## Agentes

| Agente | Papel | Mexe em |
|---|---|---|
| `oficina-arquiteto` | plano por item + contrato compartilhado (tipos, saneamento) | `docs/oficina/planos/`, `src/editor/model.ts`, `src/editor/sane.ts`, tipos em `src/maker/store.ts` |
| `oficina-editor` | parte do editor | `src/editor/editor.ts`, `tools.ts`, `check.ts` |
| `oficina-jogo` | regras e partida | `src/scenes/GameScene.ts`, `UIScene.ts`, `src/game/`, `src/maker/rules*.ts` |
| `oficina-hub` | hub da Oficina | `src/scenes/MakerScene.ts`, `src/maker/store.ts` (funções), módulos novos do hub |
| `oficina-traducao` | 11 idiomas | `src/i18n/` (via `scripts/i18n/retext.py`) |
| `oficina-testador` | unitários + e2e Playwright + capturas | `*.test.ts`, `scripts/oficina/` |
| `oficina-revisor` | aprova ou devolve | nada (só lê) |

Se a sessão começou fora da pasta do repositório, os agentes `oficina-*` não aparecem como tipo de
agente: lance `general-purpose` com "Você é o agente oficina-X. Leia e siga
/caminho/do/repo/.claude/agents/oficina-X.md" no começo da mensagem.

Um arquivo tem **um dono por onda**. Se dois itens precisam do mesmo arquivo, o mesmo agente faz os
dois (em sequência) ou o arquiteto passa a parte compartilhada para o contrato.

## Fluxo de uma onda

1. **Preparar**: `git status` limpo em `skullshift/`; jogo rodando em `http://localhost:5175`
   (`npx vite --port 5175 --strictPort` em segundo plano) para o testador.
2. **Arquitetura** (1 agente): `oficina-arquiteto` com os itens da onda. Ele devolve os planos, o
   contrato aplicado e a divisão de arquivos por dono. Confira que não há arquivo com dois donos.
3. **Implementação** (em paralelo, numa única mensagem): um `oficina-editor`, um `oficina-jogo` e
   um `oficina-hub`, cada um só com os itens e arquivos que o plano lhe deu. Mensagem: "Implemente os
   itens <n> conforme skullshift/docs/oficina/planos/<arquivos>. Seus arquivos: <lista>. Siga
   skullshift/docs/oficina/REFERENCIAS.md." Dono sem trabalho na onda não é lançado.
4. **Juntar**: `npx tsc --noEmit` e `npx vitest run`. Falhou: devolva ao dono do arquivo com a
   mensagem de erro (no máximo 2 voltas; depois, corrija você e anote).
5. **Tradução**: `oficina-traducao` com a lista de textos novos que os agentes devolveram.
6. **Teste**: `oficina-testador` com os itens da onda.
7. **Revisão**: `oficina-revisor`. DEVOLVER → mande cada problema ao dono, rode 4–7 de novo
   (no máximo 2 voltas).
8. **Fechar**: marque os itens como `feito (<commit>)` na seção 4 do REFERENCIAS.md, acrescente ao
   `skullshift/HANDOFF.md` (seção "Oficina de fases") o que entrou, e faça **um commit por onda**:
   mensagem em português sem acentos no corpo, push para a branch de trabalho; nunca merge na main,
   nunca force-push, nunca abrir PR sem o usuário pedir. Fora do commit: `validacao/`, sprites,
   fontes, SDK, `marketing/tools/out`.
9. **Relatar** ao usuário: itens feitos, o que conferir, capturas principais (`SendUserFile`) e a
   próxima onda.

## Regras gerais

- O backlog é a verdade: item fora dele só com pedido do usuário (acrescente-o como novo número).
- Sem servidor, sem nomes/ícones/arte de Mario ou LittleBigPlanet, sem quebrar fases antigas.
- Se faltar algo para instalar, pergunte ao usuário antes.
- Limite de uso: se um agente parar por limite, retome-o com SendMessage quando o limite voltar, em
  vez de recomeçar a onda.
