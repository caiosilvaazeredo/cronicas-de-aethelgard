# Verificação — multiplayer, rodada 3 (mp-verificador)

O código de produção está no commit **f55c101**. A cópia congelada do código atual (**f41703c**, que também traz a
música nova e o voo da outra sessão) foi servida em `http://localhost:5186`. Os testes de unidade e de tipos rodaram
na árvore atual. Para comparar o ritmo, uma cópia limpa do **151074f** (antes da R3) subiu na porta 5190.

**Resultado geral: DEVOLVER.** Há 1 defeito S1 no online (MPV3-01) e 2 e2e da Oficina estão desatualizados (MPV3-02).
O resto passa, e o determinismo segue com 0 diferenças.

A máquina foi dividida com outras equipes. A carga chegou a 31 em 4 núcleos, com 3 a 4 navegadores de bots. Os números
de ritmo abaixo foram tirados com a máquina livre (carga entre 2 e 3). As corridas feitas com carga estão marcadas.

## O que rodou

| Teste | Resultado |
|---|---|
| `npx tsc --noEmit` | 0 erros |
| `npx vitest run` (suíte inteira) | 1068/1069. A que falhou foi `score.test.ts` "tema boss", por tempo esgotado (5 s) com a máquina carregada. Esse teste é da música, de outra sessão. Sozinho passa 76/76 |
| `npx vitest run src/net src/maker` 3× seguidas | 235/235 nas 3 vezes (aceite do V9) |
| `tests/e2e/online-determinism.cjs 45` (aba 2 com a CPU 4× mais lenta) | **PASSOU, 0 diferenças** em todas as 4 corridas. Com a máquina livre: 1379/1375 quadros, 46 resumos, travadas/ritmo `{154,19}` `{12,0}`. Na mesma máquina e no mesmo minuto, o R2 (151074f) fez 853 quadros com `{179,40}` `{6,3}` e o R3 fez 1183 com `{156,27}` `{4,0}`. Logo, o ritmo não piorou e as pausas do Pacer caíram (V5). Os 2045 quadros do R2 vieram de outra máquina e não servem de comparação |
| `tests/e2e/online-lobby.cjs` (Versus e Coop) | **FALHOU nos dois modos** no passo "quem criou não viu o amigo entrar" (MPV3-01). Com `NAMES=1` (os dois com nome escolhido) **PASSOU nos dois**: sala, código, ligação, partida na fase escolhida, 0 divergências, e a aba que ficou foi para `online` ("a sala acabou — CRIAR SALA de novo") no Versus e para `coop` no Coop (V2 a/e) |
| `scripts/multiplayer/e2e-coop-online.cjs` (sala, rede 150 ± 40 ms e 2% de perda) | **FALHOU** no mesmo ponto (MPV3-01). Com um invólucro de teste que dá nome às abas, **PASSOU 31/31 em 257 s**: campanha inteira, 0 diferenças em todas as fases, saves separados, final do coop nos dois |
| `scripts/oficina/e2e-onda1.cjs` | 44/44 |
| `scripts/oficina/e2e-onda2.cjs` | Parou no item [15] depois de 22 passarem: espera o botão do sem fim na aba Baixadas vazia, que o O3 tirou de propósito (MPV3-02) |
| `scripts/oficina/e2e-onda3.cjs` | Parou no item [6] depois de 11 passarem e 2 falharem. As 2 falhas: [3] "Código curto" com ⎘ COPIAR próprio, e [3] o chip `#…` no cartão. As duas são mudanças de propósito do O1. A parada: o ＋ "Vença a fase antes de pôr no mundo" vem desligado (O3). As 3 são expectativas velhas (MPV3-02) |
| `scripts/oficina/e2e-onda4.cjs` | 49/49 |
| **novo** `tests/e2e/versus-cpu.cjs` (20 sementes × 3 fases) | Passa e é repetível. Os números estão abaixo (V8) |
| Link `#fase=` (sonda no navegador) | **PASSOU** |
| O4: bomba de peças pelo código SKS1 (sonda no navegador) | **PASSOU** |

## MPV3-01 (S1): no online, quem criou a sala trava em "o amigo entrou! ligando direto…" quando o amigo usa o nome padrão. Dono: mp-melhoria-versus

- **Causa:** `OnlineScene.ts:591-592` agora manda o nome vazio quando o modo é `'default'` (MPJ3-01/V6). Mas
  `OnlineMatch.onHello` (`match.ts:427-430`) decide se o `hello` já chegou por `if (this.peerName)`. Com o nome vazio,
  `peerName` fica `''`, e quem se inscreve depois do `hello` nunca é chamado. Em `host()` (`OnlineScene.ts:279-281`),
  `await measure(5)` vem antes de `await onHello`, e o `hello` já chegou durante a medida. Por isso quem criou nunca
  chega ao COMEÇAR. O nome padrão é o que todo jogador tem até escolher outro, então isso trava **todo** Versus e Coop
  online pela sala.
- **Prova:** uma sonda isolada com o `OnlineMatch` e uma ligação falsa: com o convidado `""`, `onHello` nunca chama;
  com `"Ana"`, chama. No navegador, as telas ficam `["o amigo entrou! ligando direto…", "conectado com Jogador 1 · ping 49 ms ·
  esperando começar…"]`. Com nomes, tudo passa.
- **Conserto sugerido (1 linha):** `if (this.gotHello) cb();` em `onHello`. Mais um teste em `match.test.ts` com os dois
  nomes `''` (os testes de hoje usam sempre 'Ana'/'Bia'). O `startLocalMatch` (devtools) não passa por aí, e por isso o
  determinismo não pegou o defeito.

## MPV3-02 (S3, testes): os e2e da Oficina ondas 2 e 3 esperam o comportamento antigo. Dono: mp-melhoria-oficina

As três paradas vêm de mudanças pedidas no O1 e no O3 e conferidas como certas no jogo:
- onda2 [15]: o "desafio sem fim com 0 baixadas" clica `.mk-b[data-k="endless"]`, que não existe mais na aba Baixadas vazia (O3).
- onda3 [3]: o código curto foi para o `<details>` "Só neste navegador ▸", e o cartão não mostra mais o `#` (O1).
- onda3 [6]: o mundo novo usa fases sem prova, e agora o ＋ vem desligado (O3). O teste precisa vencer as fases antes,
  ou marcar a prova.

É preciso atualizar os dois scripts e rodar de novo até o fim. Há itens depois das paradas que **não rodaram**.

## Itens

| Item | Situação |
|---|---|
| V1 online desligado | OK. Em `online_retrato.jpg` e `online_paisagem.jpg` aparecem o aviso e CRIAR SALA / ENTRAR em cinza sem nenhum clique. A tecla C só repete o aviso e não cria sala. Com `mode:'coop'`, o aviso diz "O Coop online…" e ESC volta ao mapa (conferido na paisagem). `ready.test.ts` tem 4/4 |
| V2 menu e saídas | OK no que dá para ver: o título "MENU — A PARTIDA CONTINUA", a partida que continua andando com o menu aberto (80 quadros em 1,5 s) e SAIR DA PARTIDA (`pausa_online.jpg`). O destino ao sair está conferido no lobby, Versus para `online` e Coop para `coop`. Não conferi no navegador a faixa "saiu da tela" do amigo (d): a sonda usou o `startLocalMatch`, que não tem `OnlineMatch`. Ela está só no teste de unidade |
| V3 ausência e carga | OK na unidade: `session.test` cobre coop com `away` até 120 s e `peerLoading` |
| V4 reconexão | OK na unidade: `peer.test` "reconexão de verdade (V4)" e "oscila e volta" |
| V5 ritmo | OK. `stepper.test` −2/+2 sem pausa e fixo 2 com pausa, mais "a 120 Hz ≤ ~61 pacotes". Ritmo melhor que o do R2 na mesma máquina (tabela acima) |
| V6 nomes e ping | **Ver MPV3-01.** O nome vazio quebra a sala. Com nomes: "Bia entrou · ping 49 ms" e "conectado com Ana · ping 51 ms" |
| V7 sala | OK na unidade (`coopDone` saneado). No lobby, o convidado vê a fase do coop ("COOP · FASE 1 · A Toca da Fronteira") |
| V8 CPU | OK no aceite: a mesma semente repete vencedor, duração e quadro de cada morte (nas 3 fases), `cpu.test` "400 px → sign(dx)", e a CPU tomou a vez em 242 das 276 trocas. **As metas de equilíbrio do MVP3-01 não foram atingidas** (abaixo). Isso fica como observação para a mecânica e não bloqueia |
| V9 proteções | OK: `input.test` (bordas seguidas valem 1), `lockstep.test` (`|adv|`), `hash.test` (`levelSigOf`), `src/net` 3× verde |
| O1 link | OK. `#fase=<código>` abre a Oficina (MenuScene) com o código já colado, deitado e em pé (390×844). O `#` é limpo, recarregar volta ao menu, e um `#fase=SKS1-@@@` estragado vai ao menu e também é limpo. "GUARDAR E JOGAR" abre a fase. `link.test` passa |
| O2 sem fim e prova | OK na unidade (`endless.r3.test`, `store.r3.test`) |
| O3 hub | OK na unidade (20 `getMaker` = 1 parse, 2 M recusado e coop grava). As e2e ondas 2/3 ficam para depois (MPV3-02) |
| O4 teto de trechos e inimigos (MPOA3-01) | OK. Testei a bomba (40 cenários, cada um com 30× `[0,40,9]`, 30× `[0,40,5]` e 24 goblins) codificada em SKS1 de 614 letras, aberta pela Oficina. Resultado: **200 inimigos** (eram 960), 80 corpos estáticos, saneamento em 96 ms. A fase abre em 5,3 s (a fase 1 do jogo abre em 4,3 s), o maior travamento é de 1,1 s e o quadro cai de 17,5 para 13,8 q/s (navegador sem GPU). Sobram 10 789 objetos de exibição (a fase normal tem 398): são os 40 + 40 tiles permitidos por cenário. Não trava. Se quiserem, dá para baixar o teto para 20 + 20, que é o que o editor faz |

### `versus-cpu.cjs` (V8 / MVP3-01): o que mede e o que deu

O teste liga `useSeed(semente)`, põe a CPU nos dois lados e **simula em passo fixo de 1/60 s sem desenhar**. O laço do
Phaser fica parado e o teste chama `game.scene.update`. `Date.now` e `window.setTimeout` seguem o relógio do teste, porque o
gerenciador de tweens e a câmera lenta do sentido aranha usam o relógio real. Sem isso, a mesma semente dava partidas
diferentes. As 60 partidas rodam em ~105 s.

Com 20 sementes × fases 0, 1 e 2, no NORMAL: 59 partidas com vencedor e 1 sem fim em 240 s.
- P1 venceu **66%**, contra a meta de 45–55%. Na fase 0 a CPU azul venceu 5/19, na fase 1 venceu 14/20, e na
  **fase 2 venceu 20/20, sempre em ~7,6 s com 4 mortes**. A fase 2 não muda com a semente: a CPU de P2 morre logo
  depois de nascer, e a partida real em tempo real confirmou o mesmo.
- Duração: mediana de **15 s**, com só 17% das partidas entre 45 e 120 s. A meta é a maioria nessa faixa.
- Mortes no caos: **11%**, dentro da meta de ≤ 15%.
- Repetição com a mesma semente: igual.

Para a mecânica e o dono do `cpu.ts`: a CPU de P2 na fase 2 e o equilíbrio geral. O teste já serve para medir.

## Desempenho (passo 4)

Não há trabalho novo relevante por quadro. O `session.ts` ganhou `debounceEdges` (2 operações de bits por assento) e um
`performance.now()` por quadro para o `flush`, e passou a mandar **menos** pacotes. O `waitStage` só compara números.
O canto do ping no `UIScene` só refaz o texto quando o número muda (`pingShown`). O ping de fundo é 1 mensagem a cada
2 s. Não achei alocação por quadro nova nos blocos `// MP R3`.

## Anotações

- **MPOA3-02 (`harness.cjs:17` esconde `URL`):** não atrapalhou. Nenhum e2e desta lista usa o `harness.cjs`, e os sprites estão
  em `public/assets`. O defeito continua lá para quem usar o harness sem os sprites.
- **Já existia antes, achado pelo `versus-cpu.cjs`:** `GameScene.spiderSense` (`GameScene.ts` ~2870) usa `window.setTimeout(280)`
  para devolver `physics.world.timeScale`. É tempo real dentro da regra. Se a cena fecha antes de 280 ms, dá
  `Cannot set properties of null (setting 'timeScale')`, e no online seria uma fonte de divergência se a aranha estiver
  no Versus online. Dono: quem cuida do `GameScene` (qualidade/mecânica). Fica sugerido o `this.time.delayedCall`.
- Arquivos proibidos: entre 151074f e f55c101 mudaram `src/data/coop.ts` e `coopscene.ts`. As mudanças são da volta 4 do
  coop (S4-9, S4-11), não da multiplayer.
- No retrato (390×844), o ESC do aviso do Coop online não mostrou cena ativa em 0,8 s (a troca ainda estava no
  fade). Na paisagem, voltou ao mapa. Não é defeito confirmado.

## O que mudei (só testes, que são meus)

- `tests/e2e/online-lobby.cjs`:
  - foto `lobby-${MODE}-guest-ready.png` depois do `onRoom`;
  - a aba que fica espera o destino do V2 (`online` no Versus, `coop` no Coop), com 40 s de prazo e foto `lobby-${MODE}-end.png`;
  - `NAMES=1` dá nome às duas abas, um contorno do MPV3-01 que serve só para medir o resto.
- **Novo** `tests/e2e/versus-cpu.cjs`. Uso: `--base`, `--seeds`, `--levels`, `--skill` e `--max`.
- Capturas em `rodadas/3/capturas/`: `online_paisagem.jpg`, `online_retrato.jpg`, `pausa_online.jpg`, `lobby-*-guest-ready.png`
  e `lobby-*-end.png`.

## Para aprovar

1. MPV3-01 consertado, com teste de unidade dos nomes vazios. `online-lobby.cjs` **sem** `NAMES` e `e2e-coop-online.cjs`
   passando.
2. `e2e-onda2.cjs` e `e2e-onda3.cjs` atualizados para o O1/O3 e verdes até o fim.
