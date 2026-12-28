# Multiplayer · Rodada 2 · Relatório

**Resultado: APROVADA (12/12, V1–V7 e O1–O5).** Prioridades em `PRIORIDADES.md`, verificação em `VERIFICACAO.md` (commit verificado 40ddceb).

## O que mudou

**Versus e coop online (mp-melhoria-versus)**
- V1 (S1): caixotes, águas-vivas e maré determinísticos (`src/net/detmath.ts`: `dsin`/`dcos`; caixote com fase pelo índice e balanço por quadro); fase do voador pelo índice.
- V2: o resumo da partida cobre quebra-cabeça e maré.
- V3: no coop online os dois aparelhos salvam, cada um no próprio save; o convidado também vê o final.
- V4: fim de fase com `done` dos dois (prazo de 15 s), sem `setTimeout`; quem fica termina a fase com os comandos que chegaram.
- V5: PRÓXIMA FASE na mesma sala, medindo o atraso de novo (vale para a revanche do Versus).
- V6: assinatura da fase no `start`/`room`; fase diferente avisa e mantém a sala; versão diferente tem mensagem própria.
- V7: rastro da divergência em `localStorage` e lockstep sem crescer sem limite.

**Oficina (mp-melhoria-oficina)**
- O1 (S1): saneamento por lista nas tuplas (portão gigante não trava mais a aba), alturas múltiplas de 0,25 (as fases do coop passam inteiras), varredura com as 130 fases + 4 do coop e testes de abuso.
- O2: texto limpo (`cleanLine`): sem controle, sem bidi, emoji inteiro no corte.
- O3: selo de verificação no código `SKS1-…​.<fnv>`: 0 de 600 trocas de letra abrem fase errada; códigos antigos continuam abrindo.
- O4: COLAR, COPIAR com frase pronta, diálogo que não fecha depois de digitar.
- O5: o Desafio sem fim explica o sorteio (sem prova, filtradas, quantas faltam) e oferece "Usar todas as baixadas".

## Medidas

- Versus `online-determinism.cjs`: 0 diferenças (69 pontos comparados). `online-lobby.cjs`: passou.
- Coop online novo (`scripts/multiplayer/e2e-coop-online.cjs`): 17/17 sem atraso e 17/17 com 150 ± 40 ms e 2% de perda; coop_2 com caixotes e coop_3 com 0 diferenças; os dois salvam.
- Oficina e2e: onda1 44/44, onda2 68/68 (expectativa do texto antigo atualizada), onda3 83/83, onda4 49/49.
- Unitários: o bloco V5 de `match.test.ts` dependia de relógio real com prazo curto; prazo subiu para 25 s (`until`) e 40 s por teste.

## Backlog para a rodada 3

- Sala sob rede lenta: em 3 de 8 corridas com atraso o anfitrião não viu o convidado entrar em 60 s (teste ou sala: investigar).
- Coop online não testado em `coop_1`, `coop_boss` e no final; `startLocalMatch` não tem modo coop.
- `tests/e2e/online-lobby.cjs:72`: o ArrowRight agora troca o modo (testa coop em vez de Versus).
- `_seat` sem uso em `coopSeatArgs`/`coopMapData`; `hoverFeet` do `combo.ts` com `Math.sin` (fora do online).
- Online sem configuração de sinalização (`FIREBASE_CONFIG = null`): a tela convida a criar sala (SOC-01 da qualidade).
- Pausa no online, CHOQUE em trocas no mesmo quadro, série melhor de 3 no online, tolerância de atraso nas janelas curtas do coop (MPP-03), Steam Remote Play Together (benchmark).
