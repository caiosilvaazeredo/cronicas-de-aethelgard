---
name: modo-coop
description: Equipe de 10 agentes que cria o modo cooperativo do Skullshift com uma história paralela ao jogo principal, podendo alterar mecânicas e dinâmicas: diretor, roteirista, designer de mecânicas, level designer, arquiteto, programadores de jogo e de interface, artista, testador e revisor. Use quando pedirem para criar, evoluir ou testar o modo coop.
---

# Modo coop do Skullshift

Documentos em `skullshift/docs/coop/` (GDD-COOP, HISTORIA, MECANICAS, FASES, ARQUITETURA, TESTES, REVISAO).
Agentes em `.claude/agents/coop-*.md` (se não estiverem registrados, `general-purpose` com "Você é o agente coop-X.
Leia e siga `.claude/agents/coop-X.md`.").

## Fluxo da v1

1. **Conceito**: `coop-diretor` → `GDD-COOP.md` (pilares, escopo da v1, divisão de trabalho).
2. **Pré-produção em paralelo**: `coop-roteirista` (HISTORIA.md + `src/data/coop.ts`), `coop-mecanicas`
   (MECANICAS.md) e, depois deles, `coop-level-designer` (FASES.md + `src/game/coopLevels.ts`).
3. **Contrato técnico**: `coop-arquiteto` → ARQUITETURA.md, tipos, esqueleto e divisão exata de arquivos.
4. **Produção em paralelo**: `coop-programador-jogo`, `coop-programador-ui`, `coop-artista` (cada um só nos seus
   arquivos).
5. **Juntar**: `npx tsc --noEmit`, `npx vitest run`; textos novos nos 11 idiomas (`scripts/i18n/retext.py`).
6. **Testar**: cópia congelada do jogo na porta 5174 → `coop-testador` (robôs em dupla, e2e, capturas).
7. **Revisar**: `coop-revisor` → APROVADO ou DEVOLVER (volta ao dono; máx. 2 voltas).
8. **Fechar**: nota no `skullshift/HANDOFF.md` (seção "Modo coop"), um commit (português sem acentos no corpo), push.
   Nunca merge na main, force-push nem PR sem pedido.

Regras: o modo história não pode mudar de comportamento; o coop é determinístico (para o online por lockstep);
arte só no estilo Tiny Swords; produção nunca ao mesmo tempo que outra equipe mexendo nos mesmos arquivos.
