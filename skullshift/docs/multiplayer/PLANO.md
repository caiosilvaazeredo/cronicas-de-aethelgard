# Plano de testes do multiplayer (Versus e Oficina)

Equipe (skill `.claude/skills/multiplayer-jogo/SKILL.md`, agentes `.claude/agents/mp-*.md`):

| Agente | Foco | Modo |
|---|---|---|
| `mp-versus-jornada` | UX, UI e jornada do usuário, do menu à revanche | Versus local e online |
| `mp-versus-rede` | ping, atraso de comando, travadas, determinismo, desconexão | Versus online |
| `mp-versus-partidas` | equilíbrio, ritmo, duração, viradas, CPU | Versus |
| `mp-versus-anticheat` | ameaças de P2P lockstep e defesas baratas | Versus online |
| `mp-oficina-jornada` | criar → provar → compartilhar → baixar → jogar | Oficina |
| `mp-oficina-rede` | códigos SKS1: tamanho, integridade, versões, armazenamento | Oficina |
| `mp-oficina-partidas` | jogar fases de outros: curadoria, justiça, desafio sem fim, fantasmas | Oficina |
| `mp-oficina-anticheat` | código malicioso, prova/recorde forjados, abuso de versão, texto ofensivo | Oficina |
| `mp-benchmark` | melhores práticas de outros jogos (luta online e criação de fases) | os dois |
| `mp-coordenador` | prioriza e divide (um arquivo, um dono) | — |
| `mp-melhoria-versus` / `mp-melhoria-oficina` | implementam | — |
| `mp-verificador` | testes de unidade, e2e do online e da Oficina, desempenho | — |

## Princípios

- **Nada pesa**: anti-trapaça e telemetria só se custarem quase nada por quadro e na rede; quem joga honesto não
  percebe nada além de mensagens claras.
- **Determinismo é sagrado** no online (lockstep): sem `Math.random`/`Date.now()` na simulação.
- **Sem servidor próprio**: o Firebase só apresenta os jogadores; a Oficina funciona sem rede.
- Base teórica: heurísticas de Nielsen e PLAY (jornada), GGPO/lockstep (rede), modelagem de ameaças STRIDE simples
  (anti-trapaça), PENS — relação e competência (partidas), benchmarking competitivo (melhores práticas).

## Gravidade e formato

Mesma escala S1–S4 e mesmo formato de achado de `docs/qualidade/PLANO.md` §2–3, com um campo a mais:
**Custo de desempenho** (nenhum / por partida / por quadro).

## Metas

| Métrica | Meta |
|---|---|
| Diferenças de estado no `online-determinism.cjs` | 0 |
| Cliques do menu até a partida online (quem cria / quem entra) | ≤ 4 / ≤ 3 |
| Mensagem clara em toda falha de conexão | 100% |
| Código SKS1 malicioso que trava ou corrompe o jogo | 0 (todo campo saneado e testado) |
| Trabalho por quadro acrescentado pelo anti-trapaça | ~0 (só no resumo a cada 30 quadros) |
