# mp-benchmark: rodada 3

Agente: `mp-benchmark`. Base: o código atual (`src/`, depois do coop v1.2), as capturas em
`validacao/multiplayer/rodada-3/capturas/telas` (cópia congelada em :5182) e o backlog de `rodadas/2/RELATORIO.md`.
Este documento não muda nenhum código. **Não repito** Mario Maker 2 e LBP (`docs/oficina/REFERENCIAS.md`) nem o que
as rodadas 1 e 2 já recomendaram **e foi feito**.

## Conferência do que a rodada 2 recomendou (código atual)

| Item da rodada 2 | Estado hoje | Onde |
|---|---|---|
| BM2-01 A dupla fica na sala entre as fases | **Feito**: PRÓXIMA FASE / MAPA no fim, `match.rematch(next)` na mesma sessão; depois do chefe os dois vão ao final | `GameScene.coopNetEnd` (~l.1039), `nextCoopLevel` em `net/match.ts:71` |
| BM2-02 Os dois salvam | **Feito** (`save: true` nos dois assentos). A busca confirma que o Overcooked 2 fez o mesmo num patch (todos guardam a campanha online) | `net/match.ts:80` |
| B5 Título e nomes do convidado | **Feito**: "Ligado à sala do amigo"; "Player N" vira "Jogador N" | `OnlineScene.joined()` l.442, `peerLabel` l.46 |
| Frase da tela inicial | **Feito**: "Jogue com um amigo pela internet: Versus ou Coop." (`online_paisagem.jpg`, `online_retrato.jpg`) | `OnlineScene.ts:187` |
| B4 e2e com `coop_1`, chefe e final; `startLocalMatch` com coop | **Feito** | `scripts/multiplayer/e2e-coop-online.cjs`, `src/net/devtools.ts:42-75` |
| B8 Lobby testa o Versus de novo | **Feito** (`MODE === 'versus'` desce para a fase) | `tests/e2e/online-lobby.cjs:77` |
| B10 `_seat` sem uso | **Ainda lá**, só que inofensivo (o parâmetro com `_` documenta que os dois assentos recebem o mesmo). Não é falha | `net/match.ts:80` e `:85` |
| "Você é BOLOTA" na sala do convidado | **Aberto**: `onRoom` mostra modo, fase e vidas, mas não o personagem | `OnlineScene.onRoom` l.395 |
| BM2-03 CONTINUAR SOZINHO na queda definitiva | **Aberto**: "O AMIGO SAIU · a dupla se desfez" e menu | `GameScene.startNet` (~l.4296) |
| Desync no coop volta ao marco | **Aberto**: "PARTIDA ANULADA" também no coop | `GameScene.ts:4306` |
| Indicador de conexão no jogo | **Aberto**: o ping só aparece na sala ("entrou · ping N ms"); nada no HUD | `OnlineScene.ts:246`; `ui/coophud.ts` |
| Série melhor de 3 no online | **Aberto**: `series` só sem `net` | `GameScene.ts:432` |
| `#fase=`, `SKW1-`, aviso do que foi cortado | **Abertos** (`invite.ts:18` só limpa o `#`; nada de `SKW1`; `sane.ts` corta em silêncio) | `src/net/invite.ts`, `src/editor/sane.ts` |
| Sinalização (`FIREBASE_CONFIG = null`) | **Aberto**. A mensagem é honesta ("O online ainda não foi ligado nesta versão"), mas só aparece **depois** de CRIAR SALA; a tela inicial convida a criar | `net/firebase-config.ts:10`, `OnlineScene.fail` l.546 |

**Fontes.** Houve busca na web nesta rodada, para dois pontos:
- **SF6**: o indicador de conexão mostra por padrão o tempo de ida e volta, o atraso atual e os quadros de rollback. Também mostra se o outro está no Wi-Fi.
- **Overcooked 2**: uma atualização fez todos guardarem o progresso da campanha online.

Não achei fonte sobre a pausa no online do Overcooked. O resto vem do conhecimento do agente (Smash, Brawlhalla,
Rivals, TowerFall, Duck Game, Nidhogg 2, Trackmania, Geometry Dash, Levelhead, Spelunky 2). **Confira esses detalhes
antes de usar como argumento.**

Custo: **P** = até meio dia. **M** = 1 a 3 dias, com teste. **G** = projeto próprio.

## Versus e coop online

| Prática | Jogo(s) | Como o Skullshift faz hoje (arquivo) | Recomendação | Custo | Impacto |
|---|---|---|---|---|---|
| Saber antes que o online está desligado | Jogos com modo offline (o botão aparece cinza e diz por quê) | Tela convida a CRIAR SALA; o "não foi ligado" só vem depois do clique (`OnlineScene.fail`, `'not-configured'`) | Sem `?online=local` e com `onlineConfigured()` falso, mostrar a frase já na tela inicial e deixar CRIAR/ENTRAR apagados, com "Versus e Coop locais funcionam com 2 controles". Melhor ainda: preencher o `FIREBASE_CONFIG` na versão publicada (é o que liga tudo o resto) | P | **Alto**: hoje o online publicado não funciona |
| Indicador de conexão na partida | SF6 (ida e volta, atraso, quadros de rollback, Wi-Fi), Smash e Brawlhalla (barras/ping) | Só na sala ("ping N ms"). No jogo, nada; `net.waitingMs` já existe | 3 barras no canto (verde/amarelo/vermelho) a partir do atraso escolhido (`delayFor`) e do `waitingMs` médio. Toque/segurar mostra "ping 80 ms · atraso 4 quadros". Ler só a cada 30 quadros, fora da simulação | P | Médio: explica "o pulo saiu tarde" |
| Personagem do convidado na sala | It Takes Two e Overcooked (o lobby mostra quem é quem) | `onRoom` não diz o personagem; assento 1 é sempre Bolota | Na linha do coop: "você é BOLOTA (vermelho)". No Versus: "você é o P2 (vermelho)". Só texto | P | Médio |
| Quem fica continua | Overcooked 2, Rayman Legends, Trine, NSMB | Queda definitiva → "a dupla se desfez" → menu | CONTINUAR SOZINHO: o assento perdido vira o robô de dupla ou um 2º controle local. Soltar o passo fixo, sem salvar como "com amigo" | M | Alto perto do fim da fase |
| Desync no coop sem punir | Jogos em lockstep (voltam ao checkpoint) | "PARTIDA ANULADA" e menu, igual ao Versus | No coop, `{t:'resync', at}` no `ctrl` e `restartMatch` do marco do cenário atual, com "os jogos se desencontraram: voltando ao marco". O rastro V7 continua | M | Médio (raro) |
| Pausa e "foi ao menu" | Jogos de luta online (sem pausa; o outro vê aviso), Overcooked (sem fonte) | `away/back` já viaja e o `UIScene` mostra `peerAway` (l.584) | Manter sem pausa. Só conferir que o aviso diz o nome ("{nome} saiu da tela") e some no `back` | — | Baixo |
| Série melhor de 3 no online | Smash (série), TowerFall/Duck Game (rodadas sem menu) | Desligada no online (`GameScene.ts:432`). O caminho `rematch` da PRÓXIMA FASE agora existe | Reusar o `rematch`/`again` com `bestOf` no `start` e o placar da série no `ctrl`. Usar `nameOf` no placar | M | Alto |
| Lockstep × rollback | Rivals/Brawlhalla/SF6 (rollback), Nidhogg 2 e TowerFall (atraso fixo) | Lockstep 3–10 quadros, 0 diferenças no e2e | Manter. Mostrar o atraso no indicador acima. Rollback só com o retrato serializável (G) | — / G | — |
| Online sem TURN pela Steam | Steam Remote Play Together | `desktop/` tem steamworks; nada na loja | Ligar Remote Play Together e Shared/Split Screen Co-op na página da loja e testar com 2 controles (repetido da rodada 2, ainda aberto) | P | Alto na versão Steam |

## Oficina

| Prática | Jogo(s) | Como o Skullshift faz hoje (arquivo) | Recomendação | Custo | Impacto |
|---|---|---|---|---|---|
| Link que abre a fase | Fortnite Creative, Levelhead, Dreams | Há COLAR (O4), mas o endereço não é lido: `invite.ts:18` apaga o `#` | Ler `#fase=SKS1-…` no boot e abrir "Jogar código" já preenchido, pelo `decodeLevelWhy`. O COPIAR passa a gerar o link | P | Alto no celular |
| Avisar o que foi cortado | Mario Maker 2 (limite de peças no editor) | `saneEditable` corta em silêncio | Devolver `cut` com as contas. Mostrar uma linha no hub ("51 inimigos além do limite ficaram de fora") e avisar no editor ao chegar no teto | P | Médio |
| Fantasma do recorde | Trackmania, Mario Maker 2 (fantasmas no Course World) | Recorde só como número (`maker/endless.ts`) | Gravar os comandos da melhor vitória de cada fase baixada (já são determinísticos) e mostrar um boneco translúcido ao jogar de novo. Só local, sem rede | M | Médio |
| Código de mundo | Mario Maker 2 (Super Mundo), Levelhead (playlists) | Mundos só locais (`maker/worlds.ts`) | `SKW1-` com até 5 fases e o mesmo saneamento. Uma fase ruim entra com o aviso "1 fase ficou de fora" | M | Médio a alto |
| Curadoria local | Geometry Dash (rate), Levelhead (marcar) | Desafio sem fim explicado (O5) | Joinha/“não curti” local por fase baixada; o sorteio do desafio evita as marcadas como ruins | P | Baixo a médio |

## As 5 recomendações de maior valor por custo

1. **Ligar o online publicado ou dizer antes que está desligado** (P): preencher `FIREBASE_CONFIG` ou apagar CRIAR/ENTRAR
   com a frase já na tela inicial. Sem isso, todo o coop v1.2 online fica invisível para quem joga.
2. **Link `#fase=` + COPIAR como link** (P): o COLAR já existe, então falta só esta porta para compartilhar fases no celular.
3. **Indicador de conexão de 3 barras no HUD** (P), como no SF6. Os números já existem (`delayFor` e `waitingMs`).
4. **"Você é BOLOTA / P2" na sala do convidado** (P): uma linha em `onRoom`.
5. **Série melhor de 3 no online** (M): reusa o `rematch` que a PRÓXIMA FASE do coop já provou.

Logo depois: CONTINUAR SOZINHO no coop (M), desync do coop voltando ao marco (M) e Steam Remote Play Together (P,
depende da página da loja).

## Fontes da busca

- [Dashfight, SF6 no PC, Steam Deck e PS: netcode e indicador](https://dashfight.com/news/sf-6-on-pc-steam-deck-and-ps-performance-netcode-and-accessibility-2806)
- [Push Square, SF6 mostra se o oponente usa Wi-Fi](https://pushsquare.com/news/2023/05/street-fighter-6-will-show-whether-your-opponents-ps5-ps4-is-wired-or-wireless)
- [Co-Optimus, review do coop do Overcooked 2](https://co-optimus.com/review/2181/overcooked-2-co-op-review.html)
- [Team17, notas de atualização do Overcooked 2](https://www.team17.com/?p=38789)
- [Suporte Team17, multiplayer local e online](https://support.team17.com/en/articles/319376-overcooked-2-multiplayer-with-local-and-online-players-ps4-xbox-switch)
