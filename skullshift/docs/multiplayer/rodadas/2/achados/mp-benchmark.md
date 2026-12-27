# mp-benchmark: rodada 2

Agente: `mp-benchmark`. Foco desta rodada: o **coop online pela mesma sala** (`docs/coop/ARQUITETURA.md` §6) e os
itens do backlog da rodada 1 (botão COLAR, código de mundo `SKW1-`, aviso de corte do MPOA-02, link `#fase=`).
Este documento não muda nenhum código.

**Não repito** o que a rodada 1 já recomendou e foi feito: canal `ctrl` confiável, ping pela mediana, 8 s de
tolerância com `restartIce`, W.O. e partida anulada, ESPERAR/ENCERRAR, cancelar sala, limites no `sane.ts`,
importação honesta e prova só da Oficina. Também não repito Mario Maker 2 e LBP (`docs/oficina/REFERENCIAS.md`).

**Fontes.** Houve busca na web. Saíram confirmados três pontos:

- **It Takes Two**: no online, quem convida escolhe o capítulo. Na Steam (Remote Play Together), o capítulo salvo
  também fica liberado para quem entrou.
- **Overcooked 2**: um patch passou a dar o segundo cozinheiro a quem fica sozinho numa campanha online, quando o
  outro cai.
- **Steam Remote Play Together**: transmite um jogo local para um amigo, que não precisa ter o jogo. O
  desenvolvedor liga a opção nas *features* da página da loja.

O resto vem do conhecimento do agente: Spelunky 2, Rayman Legends, Trine, New Super Mario Bros., Cuphead, Diablo,
Portal 2, Celeste, Among Us e Fall Guys. **Esses detalhes precisam ser conferidos antes de virarem argumento.**

Custo: **P** = até meio dia, num arquivo ou dois. **M** = 1 a 3 dias, com teste novo. **G** = um projeto próprio.
Código conferido: o código de trabalho (`src/`), mais as capturas da rodada 2. A versão congelada (7212a3c) ainda
mostra "Jogue o Versus com um amigo" em `online_paisagem.jpg`.

## Achados que vieram da comparação (conferidos no código de trabalho)

- **BM2-01 — A sala acaba quando a dupla vence uma fase (S2).**
  - Hoje: em `GameScene.coopWin`, no online, `leaveOnline(this, { key: 'coop', … })` fecha a sessão e cada um
    volta ao mapa do próprio aparelho. Para a fase seguinte, é preciso criar uma sala nova, mandar o código e
    esperar a ligação.
  - Nos jogos de referência (It Takes Two, Overcooked 2, Spelunky 2, Portal 2), a dupla fica junta entre as fases
    e quem convidou escolhe a próxima.
  - Já existe o caminho: `restartMatch()` recomeça a cena com a **mesma** `NetSession` (`net.hold()`), e é isso
    que o fim de jogo do coop online já usa.
  - Custo de desempenho: nenhum.
- **BM2-02 — Quem entrou não guarda nada (S3).**
  - Hoje: `CoopDirector` recebe `save: !this.net || this.net.seat === 0` (`GameScene.ts:863`), então só quem criou
    a sala marca a fase.
  - Na Steam, o It Takes Two libera para quem entrou os capítulos jogados juntos.
  - Num jogo amigável, sem disputa, não há motivo para o convidado jogar a fase 3 com o amigo e depois a
    encontrar trancada no próprio mapa.
- **BM2-03 — Uma queda definitiva acaba a fase para os dois (S3).**
  - Hoje: depois dos 8 s de tolerância, ou com `bye`, aparece "O AMIGO SAIU · a dupla se desfez" e os dois vão ao
    menu (`startNet`, ramo `this.coop`).
  - No Overcooked 2 (patch), quem fica continua com dois cozinheiros. Em Rayman Legends, Trine e NSMB, alguém pode
    sair no meio sem acabar a fase de quem ficou.

## Coop online

| Prática | Jogo(s) | Como o Skullshift faz hoje (arquivo) | Recomendação | Custo | Impacto |
|---|---|---|---|---|---|
| Lockstep × rollback no coop | Lockstep: Portal 2 e Overcooked (host). Rollback: jogos de luta e Spelunky 2 (a conferir) | Lockstep com atraso de 3 a 10 quadros (`net/match.ts delayFor`). `coop.ts` determinístico, `hashCoop` no resumo (`GameScene.netState`), teste `net/coopnet.test.ts` | **Manter o lockstep.** No coop não há rival para punir o atraso, e plataforma com atraso fixo se aprende. Medir no `online-determinism.cjs` uma variante com coop (passe e degrau em `coop_2`). Se o atraso passar de ~6 quadros, mostrar "conexão longa: pulos com atraso" na sala | P (medir e avisar) / G (rollback) | Médio |
| A dupla fica junta entre as fases | It Takes Two, Overcooked 2, Portal 2 | Sala fecha em `coopWin` (BM2-01) | Depois de "PASSARAM OS DOIS!", quem criou vê **PRÓXIMA FASE / ESCOLHER FASE / SAIR**. Quem entrou vê "esperando {nome} escolher…". Reusar `restartMatch` com `coopArgs.level` novo, mandado por uma mensagem do `ctrl` (`{t:'next', level}`, saneada por `saneMode`). As duas cenas recomeçam no mesmo ponto, como no game over de hoje | M | **Alto**: tira um ciclo inteiro de sala por fase |
| Progresso para os dois | It Takes Two (Steam libera os capítulos jogados juntos) | Só o assento 0 salva (`GameScene.ts:863`) | O assento 1 também chama `markCoopDone` com o selo "jogado com amigo", sem `justDone` animado, se quiserem diferenciar. Não há disputa, então não há o que trapacear | P | Médio |
| Quem convida escolhe; quem entra vê antes | It Takes Two (P1 escolhe o capítulo), Overcooked (lobby mostra o mapa) | Já há: seletor VERSUS/COOP, fase e dificuldade na sala do host (`OnlineScene.ts` linhas do host). O convidado recebe o aviso da sala a cada 1 s pelo canal do jogo (`sendRoom`) | Já no nível. Falta dizer ao convidado **quem ele é**: "você é BOLOTA (vermelho)". Hoje é fixo: assento 0 = Pico, assento 1 = Bolota. A linha vai no mesmo aviso da sala | P | Médio: evita "qual sou eu?" no 1º quadro |
| Queda passageira com fala, não com menu | Jogos com reconexão curta (P2P) | Muito bom: fala do personagem depois de 2,5 s (`COOP_PEER_GONE_MS`, `COOP_ONLINE_LINES.drop/back`) e tolerância de 8 s no `peer.ts` | Manter. Só alinhar com a faixa ESPERAR/ENCERRAR do V5 (8 s / 30 s): no coop o texto deve ser "esperar o amigo", sem "vitória" | — | — |
| Quem fica continua (sair no meio) | Overcooked 2 (patch: segundo cozinheiro), Rayman Legends, Trine, NSMB | A dupla se desfaz e os dois vão ao menu (BM2-03) | Na queda definitiva, oferecer **CONTINUAR SOZINHO**. A partida vira local: a entrada do assento que caiu passa a ser do robô de dupla do `coop-testador` (`scripts/coop/lib.cjs` mostra o comportamento; um `CpuController` em modo "seguir") ou de um 2º controle local. A simulação já é local nos dois aparelhos: basta trocar o `controllers[i]` e soltar o passo fixo. Não salva como "jogado com amigo" | M | Alto quando cai perto do fim da fase |
| Voltar para a mesma partida (rejoin) | Spelunky 2 e Portal 2 (reentrar no lobby do amigo), It Takes Two (volta ao último checkpoint) | Não há: com a sessão fechada, o progresso da fase some | Barato, sem copiar estado: na queda, quem criou a sala guarda `{level, screen, lives}`. Ao reabrir a sala (mesmo código, se o Firebase deixar; senão um código novo), o `start` leva `coop.from = {screen, lives}` e os dois começam do checkpoint daquele cenário. Restaurar o estado exato, sem voltar ao checkpoint, pediria um retrato serializável (G, junto com o rollback) | M | Médio |
| Desync no coop | Jogos com lockstep: ressincronizar ou recomeçar do checkpoint | "PARTIDA ANULADA" e menu (`net.onDesync`) | No coop não há resultado a anular. Melhor **recomeçar a fase do último checkpoint com a mesma sessão**, com o aviso "os jogos se desencontraram, voltando ao marco". Precisa combinar o quadro pelo `ctrl` (`{t:'resync', at:f}`), porque cada lado percebe o desync num quadro diferente. Contar e mostrar no console, para achar a causa | M | Médio (deve ser raro) |
| Pausa no online | Overcooked e It Takes Two (o menu abre e o jogo continua, ou pausa para os dois) | Sem pausa no online. O menu abre e o boneco fica parado (`quiet()` em `startNet`) | Manter na v1, como o §6.4 propõe. Fase seguinte: "pausa para os dois" com aviso "{nome} pausou", que já cabe no `away/back` do V5 | P | Baixo a médio |
| Convite direto do coop | It Takes Two e Overcooked (convidar amigo no menu), Among Us (código curto) | Atalho do mapa do coop para a sala (`OnlineScene.from = 'coop'`), código de 5 letras, link `?sala=` | Na primeira entrada do mapa do coop, o botão **JOGAR ONLINE COM UM AMIGO** já abre a sala no modo coop. Corrigir a frase da tela inicial ("Jogue o Versus…" na captura `online_paisagem.jpg`) para "Versus ou Coop com um amigo pela internet" | P | Médio |
| Online de graça pela Steam | Steam Remote Play Together (qualquer jogo local com 2 controles; o amigo não precisa ter o jogo) | Versão Steam em `desktop/` (Electron + steamworks). O coop local com 2 controles já existe | Marcar "Remote Play Together" e "Shared/Split Screen Co-op" na página da loja e testar com 2 controles. Isso dá online sem TURN, mesmo nas redes em que o WebRTC falha (o limite conhecido do STUN). A latência é de vídeo, mas no coop isso pesa pouco | P | **Alto** para a versão Steam |
| Indicador de conexão no coop | SF6, Smash (barras) | A rodada 1 já recomendou as 3 barras para o online (backlog R5) | Usar o mesmo ícone no HUD do coop (`ui/coophud.ts`), ao lado das vidas da dupla. Não é preciso nada novo | P | Médio |

## Versus online (só o que ficou no backlog)

| Prática | Jogo(s) | Como o Skullshift faz hoje (arquivo) | Recomendação | Custo | Impacto |
|---|---|---|---|---|---|
| Série melhor de 3 no online | Smash (série), TowerFall/Duck Game (rodadas sem menu) | Série desligada no online (backlog). V4 (fim justo) já entrou | Agora dá para fazer: `bestOf` no `start`, placar da série no `ctrl`. É o mesmo mecanismo de "próxima fase na mesma sessão" do BM2-01. **Fazer os dois juntos**, com uma mensagem `next` só | M | Alto |
| Nomes no placar | Todos | Limite conhecido (Player 1/2). No coop, `this.nameOf(...)` já existe em `startNet` | Usar o `nameOf` também no placar do Versus e no HUD do coop | P | Médio |

## Oficina: itens do backlog

| Prática | Jogo(s) | Como o Skullshift faz hoje (arquivo) | Recomendação | Custo | Impacto |
|---|---|---|---|---|---|
| Botão COLAR | Among Us e Fall Guys (colar código), Fortnite Creative (campo do código da ilha) | Só COPIAR (`MakerScene.ts` ~l.1055/1076, `navigator.clipboard.writeText`). Para colar, Ctrl+V no campo | Botão **📋 COLAR** com `navigator.clipboard.readText()`, só quando a função existe e só no clique (o navegador pede gesto e pode mostrar "Colar"). Erro ou recusa: foca o campo e diz "aperte Ctrl+V". O texto passa pelo `decodeLevelWhy` que já acha `SKS1-` no meio da frase | P | Alto no celular (colar à mão em campo longo é ruim) |
| Link `#fase=SKS1-…` | Fortnite Creative, Levelhead, Dreams | Ainda não lê o endereço: `invite.ts` só limpa o `#` (`u.hash = ''`) | Igual à rodada 1, mas agora com o COLAR. Os dois são a mesma porta: ler o `#fase=` no boot, abrir "Jogar código" com o texto já colado e passar pelo mesmo `decodeLevelWhy` | P | Alto |
| Código de mundo `SKW1-` | Mario Maker 2 (Super Mundo compartilhado pelo ID do criador), Levelhead (playlists), LBP (*packs*) | Mundos só locais (`maker/worlds.ts`) | `SKW1-` = `{name, levels: [ed…≤5]}` com a mesma compressão e o mesmo saneamento por fase. Teto pelo tamanho total, já que 5 fases podem passar de um QR. Importar cria as fases como "baixadas" **e** o mundo apontando para elas. Uma fase ruim não derruba o mundo: entra com o aviso "1 fase ficou de fora". Mesmo `#mundo=` no link. Sem prova por fase além do selo "⚠ Sem prova" do O5 | M | Médio a alto (dá uma "campanha" de amigo) |
| Avisar o que foi cortado | Mario Maker 2 (avisa o limite de peças no editor), Roblox (aviso de modelo grande) | O2 corta acima do teto em silêncio (`editor/sane.ts`) | O `saneEditable` devolve um contador (`cut: {enemies: 51, …}`). O hub mostra uma linha só, como "Parte da fase foi cortada: 51 inimigos além do limite". No editor, o aviso aparece **antes**, ao chegar no teto ("máximo de 24 inimigos por cenário"), como faz o Mario Maker. Custo zero por quadro: só ao importar ou editar | P | Médio (honestidade: a fase "não é a que o amigo fez") |

## As 5 recomendações de maior valor por custo

1. **Steam Remote Play Together** (P): marcar a opção na loja e testar com 2 controles. Dá coop e versus online
   sem código novo e sem TURN, e vale também para quem não comprou.
2. **A dupla fica na sala entre as fases** (M, BM2-01): PRÓXIMA FASE e ESCOLHER FASE com a mesma `NetSession`,
   pelo caminho do `restartMatch`. A mesma mensagem `next` liga a **série melhor de 3** do Versus.
3. **Botão COLAR + link `#fase=`** (P): uma porta só para chegar ao `decodeLevelWhy`. No celular, é o que falta para
   compartilhar fases de verdade.
4. **Progresso para os dois e "você é BOLOTA" na sala** (P, BM2-02): duas linhas, sem risco de trapaça num modo
   sem disputa.
5. **CONTINUAR SOZINHO na queda definitiva do coop** (M, BM2-03): troca a entrada do assento perdido pelo robô de
   dupla ou por um 2º controle local, em vez de mandar os dois ao menu.

Logo depois destes: o aviso "parte da fase foi cortada" (P) e o `SKW1-` (M).

## Fontes da busca

- [Steamworks, Remote Play](https://partner.steamgames.com/doc/features/remoteplay) e [Steam, Remote Play](https://store.steampowered.com/remoteplay)
- [Tom's Guide, como funciona o Remote Play Together](https://www.tomsguide.com/reference/steam-remote-play-together-how-to-use)
- [EA, FAQ do It Takes Two](https://www.ea.com/games/it-takes-two/it-takes-two/faq) e [Friend's Pass](https://www.ea.com/games/it-takes-two/about/friends-pass)
- [Team17, notas de atualização do Overcooked 2](https://www.team17.com/?p=38789) e [suporte Team17, multiplayer local e online](https://support.team17.com/en/articles/319376-overcooked-2-multiplayer-with-local-and-online-players-ps4-xbox-switch)
