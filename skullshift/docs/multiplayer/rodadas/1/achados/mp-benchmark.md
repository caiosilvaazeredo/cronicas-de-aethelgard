# mp-benchmark: rodada 1

Agente: `mp-benchmark`. Compara o Versus online e o lado social da Oficina com outros jogos.
Este documento não muda nenhum código.

**Fontes.** Houve busca na web, mas pouca coisa saiu confirmada. Três pontos têm fonte:

- o indicador de conexão e as faixas de atraso do Street Fighter 6;
- as penalidades por abandono em vários jogos;
- a investigação de trapaça por replays no Trackmania e a curadoria do Geometry Dash ("rate").

O resto vem do conhecimento do agente até 2026, que inclui GGPO, Smash Ultimate, Brawlhalla, Rivals, Nidhogg 2,
Samurai Gunn 2, TowerFall, Duck Game, Fall Guys, Stick Fight, Super Mario Maker 2, Dreams, Levelhead e
Fortnite Creative. **Esses detalhes de outros jogos precisam ser conferidos antes de virarem argumento.**

Não repito o que já está em `docs/oficina/REFERENCIAS.md`: Mario Maker 2 e LBP, itens 1 a 16, todos feitos.

Custo: **P** = até meio dia, num arquivo ou dois. **M** = 1 a 3 dias, com teste novo. **G** = um projeto próprio.

## Achado que veio da comparação (confirmado no código)

- **A conexão cai num soluço de rede.** Em `src/net/peer.ts:57`, o estado `disconnected` do WebRTC dispara
  `fireClose()`, e `GameScene.startNet` mostra "O AMIGO SAIU" e volta ao menu.
- No WebRTC, `disconnected` é **passageiro**: a ligação pode voltar sozinha em alguns segundos (troca de Wi-Fi,
  perda de pacotes). Só `failed` e `closed` são definitivos.
- Os jogos de luta com P2P esperam alguns segundos antes de encerrar a partida, mostrando "aguardando o
  oponente". Hoje o Skullshift encerra uma partida que ainda poderia continuar.
- Gravidade sugerida: **S2**. Custo de desempenho: nenhum.

## Versus online

| Prática | Jogo(s) | Como o Skullshift faz hoje (arquivo) | Recomendação | Custo | Impacto |
|---|---|---|---|---|---|
| Lockstep × rollback | GGPO; Rivals, Nidhogg 2, Samurai Gunn 2 e SF6 com rollback | Lockstep com atraso de 3 a 10 quadros e ritmo combinado tipo GGPO (`net/match.ts delayFor`, `net/stepper.ts Pacer`). Rollback foi adiado de propósito (HANDOFF v121) | Manter o adiamento. Antes, medir com amigos de verdade: registrar `stats.stalls`/`paced` e o atraso escolhido em cada partida (só no console). Fazer rollback só se o atraso incomodar acima de ~6 quadros | G (rollback) / P (medir) | Alto se o atraso incomodar; hoje, incerto |
| Indicador de conexão durante a partida | SF6 (ida e volta, atraso e quadros de rollback, e se o rival usa Wi-Fi), Smash (barra de conexão), Brawlhalla (ping no canto) | O ping aparece só na sala ("entrou · ping N ms", `OnlineScene.ts:153`). Na partida só aparece "esperando o amigo…" depois de 400 ms (`UIScene.ts:528`) | Ícone pequeno de 3 barras no HUD do online, calculado pelo ping e pelo `jitter` do `OnlineMatch`. Ao segurar Select, mostrar "ping · atraso N quadros". Sem custo por quadro: atualiza a cada 30 quadros com o resumo | P | Alto: o jogador entende por que ficou "pesado" |
| Aviso de ping antes de começar | SF6 e Brawlhalla (filtro de ping na busca) | Não há busca de partidas: é só sala com código, então não há o que filtrar. O host vê o ping, mas não recebe nenhum aviso | Acima de ~150 ms, o host vê "conexão longa: os comandos vão atrasar um pouco" antes de COMEÇAR | P | Médio: ajusta a expectativa |
| Atraso fixo durante a partida | Pedido da comunidade do SF6, porque o atraso que muda no meio da luta atrapalha a memória muscular | O atraso é sorteado no `start` e fica fixo (`saneStart`) | Já está certo. Não deixar o atraso mudar no meio da partida | — | — |
| Sala por código e link | Smash (ID de sala), Fall Guys e Fortnite (código de grupo), Among Us (código curto) | Código de 5 letras sem caracteres ambíguos (`net/room.ts`), link `?sala=` (`net/invite.ts`), `navigator.share` com cópia para a área de transferência (`OnlineScene.ts:185`) | Já está no nível dos melhores. Falta só um QR do link na tela do host, para quem está no sofá com o celular (ver também a Oficina) | M | Baixo a médio |
| Revanche rápida | TowerFall, Duck Game e Stick Fight (rodadas curtas sem menu), Smash (manter a sala) | Há REVANCHE para os dois (`match.ts 'again'`). A série melhor de 3 ou 5 fica **desligada no online** (`GameScene.ts:379`, `!data.net`) | Ligar a série no online, com o `bestOf` decidido pelo host e enviado no `start`. Também PRÓXIMA FASE na revanche, como o rodízio de mapas do Duck Game | M | Alto: partidas mais longas sem voltar à sala |
| Desconexão: pausa curta e vitória por W.O. | Jogos de luta P2P (alguns segundos de espera), Rocket League e DbD (quem sai perde ou fica bloqueado) | A partida acaba na hora e não fica registro de quem venceu (`GameScene.startNet`, `peer.ts:57`) | (1) Tratar `disconnected` como espera de até 8 s, com a contagem "o amigo caiu… 8". Como a simulação já para sozinha no lockstep, não há nada a pausar. (2) Encerrar só em `failed`, `closed` ou no fim da espera. (3) Mostrar "VITÓRIA POR W.O." para quem ficou e contar isso no placar local | P | Alto (S2) |
| Penalidade por abandono sem servidor | Ranqueadas de Rocket League, Apex e DBFZ. Todas dependem de servidor | Não há ranking, só partidas amigáveis | Não punir: sem servidor, nada é confiável e quem perdeu a internet sairia punido. Basta o W.O. local e um contador "partidas que o amigo abandonou" no placar entre os dois (por nome, no localStorage). **Um desync deve contar igual a um abandono**: se não contar, gerar um desync vira um jeito de sair sem perder | P | Médio |
| Espectador | Smash e Brawlhalla (salas com espectadores), Rivals | Não existe. A conexão é 1:1 | Fica para depois. No lockstep, o espectador só precisaria das entradas dos dois e da semente, mas isso pede uma 3ª ligação ou retransmissão pelo host | G | Baixo para partidas amigáveis |
| Replay completo da partida online | Rivals, SF6 e Smash (replays salvos como entradas) | Replay de 6 s só no fim do Versus local (`replay.ts`) | O online já é determinístico: semente, fase, atraso e lista de entradas (2 bytes por quadro, ~7 KB por minuto) reproduzem a partida inteira. Guardar a última partida e oferecer "ASSISTIR DE NOVO". Isso também serve de prova quando alguém disser que houve trapaça | M | Médio a alto |
| Trapaça: hash do estado e versão | GGPO (checksum de sincronia), qualquer jogo P2P | Resumo do estado a cada 30 quadros (`netState`, `net/hash.ts`), `GAME_BUILD` comparado na sala (`net/version.ts`) e entradas saneadas (`sanePeerName`, movimento entre -1 e 1) | Já cobre o essencial: mudar o próprio estado vira desync. A seguir, recusar pacotes com bits fora dos 15 usados (`net/input.ts FLAGS`, 4 + 11 bits) e quadros `f` fora de uma janela razoável. Custo zero por quadro (uma máscara) | P | Médio |
| Trapaça: espiar o comando do outro ("lookahead") | Problema conhecido do lockstep puro: quem atrasa o envio vê o comando do rival antes de decidir | Não há detecção. O `adv` de cada pacote já mostra quem está "atrás" | Detecção leve: se o `adv` do outro ficar sempre negativo além do `jitter` por muitos segundos, encerrar com a mensagem "conexão instável demais". Usar só um contador, sem acusar ninguém. Num jogo amigável, prioridade baixa | M | Baixo |
| Comunicação sem texto | Rivals e Brawlhalla (provocações), Fall Guys (emotes), Stick Fight | Não há | 4 emotes fixos (😂 👏 😱 GG), mandados como mensagem de controle (`Ctrl`), **fora do lockstep e sem efeito na simulação**. Sem texto livre não é preciso moderar | P | Médio: o lado social |
| Nomes no placar | Todos os jogos mostram o nome do rival | Limite conhecido: o placar mostra Player 1/2 (HANDOFF v120), mesmo com `peerName` disponível | Passar `peerName` e o nome local para o HUD e para o placar final | P | Médio |
| Ensinar o online no primeiro uso | Fall Guys e Among Us (um botão e um código), Smash (explica a arena) | A tela da sala funciona sem clique. Sem TURN, algumas redes falham com "tente outra rede" | Uma linha fixa na tela: "1. crie a sala  2. mande o link  3. COMEÇAR". Ligar um TURN de plano grátis se os testes reais mostrarem falhas (verificar o provedor) | P (texto) / M (TURN) | Médio a alto em redes 4G |

## Oficina: compartilhar e jogar fases de outros

| Prática | Jogo(s) | Como o Skullshift faz hoje (arquivo) | Recomendação | Custo | Impacto |
|---|---|---|---|---|---|
| Link que abre a fase direto | Fortnite Creative (códigos de ilha), Levelhead, Dreams (link do "dream") | Código `SKS1-` copiado (`MakerScene.ts:1014/1035`, `editor.ts:2333`). O código curto só vale no mesmo navegador (`maker/shortcode.ts`). **O jogo não lê código de fase pelo endereço** (não há `location` em `maker/`) | `#fase=SKS1-…` no endereço, lido uma vez ao abrir, como o `?sala=` (`net/invite.ts`), indo para "Jogar código". Usar `#` e não `?`: o código não vai para o servidor e não há limite de tamanho. Botão COMPARTILHAR com `navigator.share`, igual ao do online | P | Alto: compartilhar vira um toque |
| QR do link | Mario Maker 2 (QR para o app), Animal Crossing (designs), Tomodachi | Não existe | QR na janela de compartilhar quando o link couber (cerca de 2,9 KB num QR versão 40 binário). Se não couber, mostrar só o link. O codificador é um módulo pequeno, próprio e puro, com teste | M | Médio (celular ↔ PC) |
| Prova de conclusão confiável | Mario Maker 2 (Clear Check), Geometry Dash (o criador verifica), Trackmania (recordes validados pelo replay; a investigação de trapaça foi feita lendo as entradas) | `cleared` local e condição cumprida (`clearMaker(..., goalOk)`). No código SKS1, a prova é a palavra do autor, e alterar o código à mão forja a prova | Sem servidor, não dá para impedir a forja. O certo é **mostrar com honestidade**: o selo "verificada pelo autor" vem do código, e "✓ você venceu" é local e confiável. Opcional: o fantasma do autor (próxima linha) faz a prova aparecer na tela | P | Médio |
| Fantasma do autor ou recorde no código | Trackmania (baixar o fantasma do recorde e correr contra ele), Mario Maker 2 (tempo do autor) | O fantasma do recorde fica **fora do SKS1** (`maker/ghost.ts`, até 8000 letras, `MakerLevel.ghost`) | Opção "incluir meu fantasma" ao compartilhar: o código cresce até ~8 KB, cabe num link e não num QR. Quem baixa vê "👻 tempo do autor" e corre contra ele. Também serve de prova que se vê: o fantasma passa pela fase | M | Alto: rejogar e confiar na fase |
| Curadoria sem servidor | Geometry Dash ("rate" do criador do jogo, com dificuldade votada), Levelhead (seleção da equipe) | Nota e favorita só locais (onda 2), filtro por etiqueta | "Fases da casa": um JSON com 10 a 20 códigos escolhidos pela equipe, que vem com o jogo numa aba própria. A curadoria fica fora do jogo, sem servidor. Além disso, dificuldade declarada pelo autor (fácil/média/difícil/caveira), comparada com o % de vitórias local | M | Alto para quem não tem amigos criando |
| Moderação de texto | Mario Maker 2 (filtro de palavras e denúncia), Roblox (filtro forte) | Descrição de 140 letras e etiquetas de uma lista fixa (`MAKER_TAGS`). Não achei filtro de palavras para nome e descrição de fases baixadas (`maker/`, `editor/sane.ts`) | Etiquetas fixas já são o ideal. Para nome e descrição: (1) o `cleanName` ou equivalente tira controles e quebras; (2) uma lista curta de palavrões nos 12 idiomas troca a palavra por `***`; (3) "ocultar textos das fases baixadas" nas Configurações. Tudo isso só ao importar, sem custo por quadro | P | Médio (proteger crianças) |
| Crédito de remix | Dreams (árvore de remix), LBP, Levelhead | `props.share = {o, r}` guarda autor e versão (onda 2) | Ao editar uma fase baixada e compartilhar de novo, guardar `share.from = o` antigo e mostrar "baseada na fase de X". Um campo opcional, saneado | P | Baixo a médio |
| Maratona e desafio sem fim | Mario Maker 2 (sem fim, já feito), Levelhead (maratona), Trackmania (campanha diária) | Desafio sem fim (onda 2). Desafio do dia só na dungeon da história (`daily.ts`) | "Fase do dia" das Fases da casa, escolhida pela data (`daily.ts` já sorteia pela data). O mesmo código para todos, sem servidor | P | Médio |
| Criar junto, online | LBP, Dreams, Fortnite Creative | Fora do escopo (REFERENCIAS §3) | Manter fora. O link `#fase=` e o remix cobrem o lado social sem servidor | — | — |
| Fase da Oficina no Versus | Smash (palcos criados no online), Brawlhalla (mapas personalizados nas salas) | O Versus online escolhe uma fase de `LEVELS`, e o slot da Oficina é história | Fica para depois: a fase precisaria ir no `start` e ser determinística nos dois lados | G | Médio |

## As 5 recomendações de maior valor por custo

1. **Esperar 8 s antes de encerrar e dar vitória por W.O.** (`net/peer.ts:57`, `GameScene.startNet`).
   - Hoje um soluço de rede encerra a partida, e quem ficou não leva a vitória.
   - Contar desync como abandono.
   - Custo **P**, desempenho nenhum.
2. **Link `#fase=SKS1-…` e botão COMPARTILHAR com `navigator.share` na Oficina.** Usa o mesmo padrão do `?sala=` que
   já existe em `net/invite.ts`. Custo **P**, alto impacto.
3. **Indicador de conexão de 3 barras no HUD do online**, com ping e atraso ao segurar Select. Usa o `jitter` e o
   ping do `OnlineMatch` e atualiza a cada 30 quadros. Custo **P**.
4. **Nomes de verdade no placar e 4 emotes sem texto**, mandados como mensagem de controle, fora do lockstep.
   - Os nomes resolvem o limite conhecido.
   - Os emotes trazem o lado social, sem precisar de moderação.
   - Custo **P**.
5. **Fantasma do autor opcional no código da Oficina**, como o recorde do Trackmania. Ele faz quatro coisas:
   - mostra a prova de conclusão na tela;
   - dá um alvo para rejogar;
   - reaproveita `maker/ghost.ts`;
   - funciona com o link do item 2.

   Custo **M**.

Quase de graça e logo depois destas: a série melhor de 3 ou 5 no online (M) e as "Fases da casa", curadas num JSON (M).

## Fontes da busca

- [Infil, revisão do netcode do SF6](https://words.infil.net/w04-sf6review-p5.html) e [revisão do beta](https://words.infil.net/w03-sf6beta-p7.html)
- [Dashfight, netcode do SF6](https://dashfight.com/news/sf-6-on-pc-steam-deck-and-ps-performance-netcode-and-accessibility-2806) e [Push Square, indicador de Wi-Fi](https://pushsquare.com/news/2023/05/street-fighter-6-will-show-whether-your-opponents-ps5-ps4-is-wired-or-wireless)
- [Epic, quem sai de partida competitiva no Rocket League](https://www.epicgames.com/help/c-202300000001622/c-202300000001682/what-happens-when-i-leave-or-get-disconnected-from-a-competitive-match-in-rocket-league-a202300000010289), [DbD, penalidade por desconexão](https://support.deadbydaylight.com/hc/en-us/articles/4497940181652-Disconnection-Penalty-Matchmaking-Locked) e [GamesRadar, Sparking Zero](https://gamesradar.com/games/fighting/dragon-ball-sparking-zero-is-strengthening-timeout-penalties-for-rage-quitting-but-all-players-want-is-for-the-quitters-to-lose)
- [PC Gamer, trapaça em recordes do Trackmania](https://www.pcgamer.com/cheating-allegations-catch-up-with-some-of-trackmanias-fastest-drivers) e [análise de 15 anos de recordes](https://www.pcgamer.com/trackmania-dev-analyses-15-years-worth-of-records-to-root-out-the-cheaters)
- [RobTop, FAQ de fases](https://www.robtopgames.com/faq/en/answers/level) e [guia de rate do GD](https://www.touchtapplay.com/how-to-get-a-rated-level-in-geometry-dash-tips-guide/)
