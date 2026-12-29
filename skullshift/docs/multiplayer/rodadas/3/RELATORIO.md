# Multiplayer · Rodada 3 · Relatório

**Resultado: APROVADA (13 de 13, 2 voltas).** Achados em `achados/` (9 testadores), prioridades em
`PRIORIDADES.md` (V1–V9, O1–O3, mais O4 do anticheat), verificação em `VERIFICACAO.md`. A volta 1 devolveu
MPV3-01 (S1: sala travava para quem usa o nome padrão) e MPV3-02 (e2e da Oficina com o comportamento antigo);
os dois foram corrigidos e conferidos (lobby Versus e Coop sem nomes nas abas, coop online da campanha inteira
com 0 diferenças, Oficina onda 2 70/70 e onda 3 85/85).

## O que mudou

| Item | Mudança | Dono |
|---|---|---|
| V1 | Online desligado avisa já na entrada; CRIAR SALA/ENTRAR/JOGAR ONLINE ficam cinza com o motivo (`ready.ts`) | versus |
| V2 | Saídas honestas: coop volta ao mapa, Versus à sala; SAIR pede confirmação; menu diz que a partida continua | versus + estética (UIScene) |
| V3 | Ausência não derruba antes da hora: aba e menu separados, coop espera 120 s, W.O. no Versus | versus + mecânica/estética |
| V4 | Reconexão de verdade: sinalização aberta e `iceRestart` | versus |
| V5 | Ritmo suavizado (α 0,1) e menos pacotes | versus |
| V6 | Nomes traduzidos ("Jogador N"), ping na partida, "✔ quer!" na revanche | versus + estética |
| V7 | Sala mais rápida | versus |
| V8 | CPU que disputa a vez, com FÁCIL/NORMAL/DIFÍCIL, e `__versusLog` com semente | versus + mecânica |
| V9 | Proteções baratas (mensagens, `nope.edit`) | versus |
| O1 | Link `#fase=`, botão ENVIAR, COPIAR com frase e link | oficina (+ MenuScene) |
| O2 | Desafio sem fim justo (pular grátis antes da 1ª morte ou depois de 3, tirar do sorteio) e prova honesta | oficina |
| O3 | Hub leve (cache), orçamento de espaço, celular | oficina |
| O4 | Teto de trechos e inimigos no saneamento contra código SKS1 forjado (960 → 200 inimigos) | oficina |

Também: `spiderSense` pelo relógio da cena (dessincronizava o Versus online quando alguém virava aranha).

## Medidas

- Determinismo do Versus online: 0 diferenças; ritmo melhor que o da R2 na mesma máquina.
- `versus-cpu.cjs` (novo): mesma semente repete a partida; P1 vence 66%, mediana 15 s (equilíbrio ainda fora da
  meta, não bloqueia).
- Testes: 1164/1164.

## Backlog para a rodada 4

- Equilíbrio da CPU no Versus (fase 2: P1 vence sempre em ~7,6 s).
- `CoopScene.ts:503-504` (JOGAR ONLINE do mapa cinza e com a fase escolhida), `editor.ts` usar o diálogo novo de
  compartilhar, MVP3-03 (janelas do coop online descontarem o atraso).
- CONTINUAR SOZINHO, desync que recomeça a fase, melhor de 3 online, mundos `SKW1-`, fases da casa, rollback/TURN.
- `tests/e2e/harness.cjs:17` sombreia `URL` (MPOA3-02).
- Online ainda precisa da sinalização configurada (`FIREBASE_CONFIG`), que depende do usuário.
