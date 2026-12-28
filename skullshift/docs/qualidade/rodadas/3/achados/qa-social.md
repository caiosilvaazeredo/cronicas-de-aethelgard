# Achados — qa-social (rodada 3)

Lentes: **PENS (relação)** e **Expressão** (GDD §6, item 5), agora também no **modo coop** (GDD-COOP §4, pilares C1–C4).
Fontes: pacote `validacao/qualidade/rodada-3/` (coleta no commit 7212a3c: 28 capturas, `robos/`, `erros.txt`) e o código da
**árvore de trabalho** (depois de 34ff4c9 e 40ddceb). Cada achado abaixo foi conferido no código atual; o que a equipe de
multiplayer já fechou (sala com VERSUS/COOP, fase visível para quem entra, COLAR, desafio sem fim explicado, fim do coop online
na mesma sala) sai da lista. Não repito itens que estão no backlog da `docs/multiplayer/rodadas/2/PRIORIDADES.md` sem evidência
nova.

O que mudou no meu escopo desde a rodada 2:
- **SOC-05 em parte resolvido**: quem entra já vê modo, fase e dificuldade (`src/scenes/OnlineScene.ts:376-383`, `onRoom`). Falta o aviso de revanche (abaixo).
- **SOC-07 em parte resolvido**: COPIAR agora leva uma frase com o passo a passo (`src/scenes/MakerScene.ts:1134-1141`) e o "Jogar código" tem 📋 COLAR (`:936-938`). Falta link/ENVIAR (fica no backlog MOJ2-01, sem repetir).
- **SOC-16 em parte resolvido**: o menu saiu certo nesta coleta (`capturas/telas/menu_paisagem.jpg`, `menu_retrato.jpg`).
- O texto da tela inicial do online já diz "Versus ou Coop" (`OnlineScene.ts:173`); a captura é anterior.

Achado novo: **SOC-17** (CPU como parceira do coop). Os outros são os antigos, com a evidência desta rodada.

### SOC-17 — Coop: a "CPU" que se escolhe como parceira é o adversário do Versus (corre para trás e encara o parceiro) (novo)
- Lente: PENS (relação) / GDD-COOP C1 e C4 (um precisa do outro, sem trava)   Camada MDA: dinâmica
- Gravidade: S2   Alcance: tela da dupla e as 4 fases do coop, sempre que um lado está em "Computador (CPU)"   Custo estimado: M
- Evidência: `src/scenes/CoopScene.ts:101` põe `'cpu'` em `COOP_DEVICES`, e `:277` só recusa quando os **dois** são CPU, então quem
  joga sozinho pode escolher a CPU como parceiro. O cartão mostra `dev.detail` (`CoopScene.ts:377`), que para a CPU é
  **"Joga sozinho contra você"** (`src/game/controls.ts:64`). Na fase, `src/scenes/GameScene.ts:1128-1137` cria o mesmo
  `CpuController` do Versus para qualquer modo: `foe: () => this.players[1 - i]` (o parceiro vira o alvo) e `goal: i === 0 ? 1 : -1`
  (Bolota, no lado 2, corre para a **esquerda**, rumo ao começo da fase). Em `src/game/cpu.ts:61-83` ela encara e golpeia o "foe" a
  menos de 420 px; não há nada de passe, degrau ou reanimar (o arquivo inteiro, 119 linhas). `docs/coop/MECANICAS.md:490` descreve uma
  CPU parceira que "segue o humano a ≤ 200 px, faz degrau, reanima" e o GDD-COOP §7.3 diz "CPU parceira simples só para testes": nenhuma
  das duas coisas existe no código.
- Por quê: o jogador sozinho que tenta o coop recebe um parceiro que vai para o lado errado e ataca ele. Pelo C1, fase do coop não termina
  sem a dupla: com essa CPU nenhuma termina. É a primeira impressão do modo para quem não tem com quem jogar.
- Proposta: agora, tirar `'cpu'` de `COOP_DEVICES` fora do `import.meta.env.DEV` (uma linha). Depois, se o coop solo for desejado, um
  `CoopBuddy` próprio em `src/game/` com as regras de `MECANICAS.md:490` e `goal = 1` para os dois lados.   Dono sugerido: mecanica (com a equipe de coop)

### SOC-01 — Online: três portas convidam para criar sala, e o modo não está ligado (continua, alcance maior)
- Lente: PENS (relação) / Heurísticas PLAY (usabilidade)   Camada MDA: dinâmica
- Gravidade: S2   Alcance: menu → ONLINE, mapa do coop → JOGAR ONLINE, link `?sala=`; Versus e coop   Custo estimado: P
- Evidência: `src/net/firebase-config.ts:10-16` (`FIREBASE_CONFIG = null`), `src/net/firebase.ts:6`. `OnlineScene.home()` (`:168-180`) desenha
  CRIAR SALA em amarelo e ENTRAR sem olhar `onlineConfigured()`; o erro só vem depois do clique (`:187`, texto em `:526`). Captura:
  `capturas/telas/online_paisagem.jpg` e `online_retrato.jpg` (os dois botões ativos, nenhum aviso). **Novo**: o mapa do coop ganhou o
  botão "JOGAR ONLINE" (`src/scenes/CoopScene.ts:470-471`) e a tela inicial agora promete "Versus ou Coop" (`OnlineScene.ts:173`).
  Menu: `src/scenes/MenuScene.ts:24` ("ONLINE · com um amigo").
- Por quê: os dois amigos combinam jogar, um passa o código e só aí descobrem que não existe. Fere o Companheirismo (GDD §6.5) e,
  agora, também o coop.
- Proposta: em `home()`, se `!onlineConfigured()` e sem `?online=local`: subtítulo "O online ainda não foi ligado nesta versão do
  jogo." em `#ffb3a8` e CRIAR/ENTRAR cinza e sem ação. No mapa do coop, esconder o JOGAR ONLINE nesse caso (`CoopScene.ts:471`).   Dono sugerido: dinamica

### SOC-02 — Poderes do Duelo: as colunas seguem a ordem dos controles e teclas fixas, não os aparelhos escolhidos (continua, com caso novo)
- Lente: PENS (relação, justiça) / PLAY (controle)   Camada MDA: mecânica
- Gravidade: S2   Alcance: tela `loadout` em todo Versus local (com controle, ou com teclado + CPU)   Custo estimado: P
- Evidência: `src/scenes/LoadoutScene.ts:200-201` (`pads.slice(0, 2).forEach((pad, pi) => …)`: coluna pela ordem de conexão, sem olhar
  `this.lastData.devices`); `:211-213` (o B de **qualquer** controle volta ao menu e perde as escolhas dos dois). O padrão com um controle é
  `['kb-left', 'pad0']` (`src/scenes/ControlsScene.ts:92`): o P2 no controle mexe na coluna do P1. **Caso novo**: o teclado também é fixo,
  W/S para a coluna 1 e setas para a coluna 2 (`LoadoutScene.ts:87-92`). Quem joga contra a CPU com "Teclado · Predefinição 2 (setas)"
  (`ControlsScene.ts:23`, `controls.ts:59`) mexe na coluna da CPU e não acha a sua; a linha de ajuda diz "P1: W/S" (`:78`,
  `capturas/telas/loadout_paisagem.jpg`).
- Por quê: um escolhe os poderes do outro sem perceber, e um B apaga tudo. Fere a justiça do duelo (Habilidade vs. Sorte).
- Proposta: um mapa `colOf(device)` a partir de `this.lastData.devices` (`kb-left` → W/S/E, `kb-right` → ↑/↓/., `padN` → a coluna do
  dono pelo mesmo `padIndex` de `src/game/controls.ts`); controle sem dono e teclas de quem não está jogando não fazem nada; B só sai se
  as duas colunas estiverem vazias. A linha de ajuda sai do mesmo mapa.   Dono sugerido: mecanica

### SOC-13 — CPU do Versus nunca defende nem agacha, só ataca colada, e não tem nível (continua)
- Lente: PENS (competência e relação) / Koster (o adversário ensina o padrão)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Versus contra o computador (o único Versus de quem joga sozinho)   Custo estimado: P
- Evidência: `src/game/cpu.ts:23`: `guard` e `crouch` nascem `false` e nenhuma outra linha os liga (o arquivo não mudou desde a rodada 2).
  `:56` (`reach = (me.def.melee?.reach ?? 70) + 10`) e `:80` (ataque só com `dist <= reach`): gnoll, tubarão e gnomo, formas de
  arremesso sem `melee` em `validacao/qualidade/rodada-3/dados.json` → `formas`, só atiram a 80 px. Não há nível de CPU (grep
  `cpuLevel`/dificuldade da CPU em `src/`: nada). O "Como jogar" ensina "Defesa: segure o botão" e "Agachado: desvia de tiros"
  (`capturas/telas/howto_retrato.jpg`), que o adversário nunca usa.
- Por quê: o Versus solo fica fácil e sempre igual; não serve para quem domina o contra nem para uma criança, e não mostra os padrões
  que a própria tela ensina.
- Proposta: (1) formas sem `melee` atiram alinhadas a até 360 px, paradas; (2) com `foe.state === 'attack'` e sem contra, segurar `guard`
  0,3 s numa parte das vezes; agachar quando há projétil na altura da cabeça; (3) Fácil/Normal/Difícil mudando só as chances de `:71-72`
  e o `cool` de `:82`, escolhido no cartão da CPU.   Dono sugerido: mecanica

### SOC-14 — Poderes do Duelo: "MODO TESTE" na tela do jogador libera tudo e tira o limite (continua)
- Lente: Recompensa (Schell) / Interesting choices (Sid Meier)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: tela `loadout`, todo Versus local   Custo estimado: P
- Evidência: `capturas/telas/loadout_paisagem.jpg` e `loadout_retrato.jpg` (botão roxo "MODO TESTE: DESLIGADO", 5 de 10 poderes com
  cadeado num save novo). `src/scenes/LoadoutScene.ts:65` (botão, tecla T **e** botão Y do controle), `:99-101` (`available = this.test || …`),
  `:122` ("Libere no modo história (ou ligue o MODO TESTE)"), `:126` e `:129` (sem limite no teste), `:192` (a CPU também ganha os
  bloqueados), `:210` (o Y de qualquer controle liga o teste).
- Por quê: a recompensa do modo história perde valor e o limite de 3, que faz a escolha ter troca, some com uma tecla.
- Proposta: botão só com `import.meta.env.DEV` ou `?teste`; trocar "(ou ligue o MODO TESTE)" por onde se libera. Para festa, se quiserem,
  "TODOS OS PODERES" que libera mas **mantém o limite de 3**.   Dono sugerido: dinamica

### SOC-09 — Fases da Oficina não vão para o Versus, embora já nasçam prontas para ele (continua, com evidência nova)
- Lente: Expressão + Companheirismo (GDD §6.5) / Fullerton (laço social)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Oficina inteira e Versus local   Custo estimado: M
- Evidência: **nova**: `src/maker/store.ts:235`: toda fase nova já sai com `versusStart: [2, 16]`, e o editor tem o marcador `vstart`
  (`src/editor/model.ts:240`, `:282-285`) e o saneamento cuida dele (`src/editor/sane.ts:211`). Mas `MakerScene.play()` abre sempre
  `mode: 'story'` com `soloDevices` (`src/scenes/MakerScene.ts:1167`), e a lista do Versus é `versusLevels()` (`OnlineScene.ts:3`), que
  não inclui fases da Oficina.
- Por quê: o jogador cria uma arena e não pode jogá-la com o amigo do sofá, que é o melhor público para ela. A Expressão fica sem
  plateia e o Versus sem conteúdo novo; o dado já está lá, falta a porta.
- Proposta: no cartão da fase, botão "⚔ VERSUS" (só local) que monta a fase (`mountMaker`) e abre `controls` com `mode: 'versus'` e o
  `level` montado; sem `versusStart` válido, o botão fica cinza com "coloque as duas bandeiras do Versus no editor".   Dono sugerido: dinamica

### SOC-08 — Oficina no primeiro uso: tela vazia e Desafio sem fim só com fases de amigos (continua)
- Lente: Koster (aprender padrões) / PENS (competência no primeiro contato)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: primeira visita à Oficina; Desafio sem fim   Custo estimado: M
- Evidência: `capturas/telas/maker_paisagem.jpg`: "MINHAS FASES (0) · BAIXADAS (0) · MUNDOS (0)", "Nenhuma fase ainda. Crie a primeira!" e
  ~70% da tela vazia. A aba Baixadas diz "Peça um código a um amigo" (`src/scenes/MakerScene.ts:229`). A fase nova é três telas planas
  com uma placa (`src/maker/store.ts:231-236`). O sorteio aceita só `from === 'code' && cleared` (`src/maker/endless.ts:47-49`) e pede 3
  (`:13`): agora o diálogo explica o que falta (`MakerScene.ts:222`, `:349`), mas sem amigos o modo continua fechado.
- Por quê: o jogador não tem o que jogar, de onde copiar, nem o que ver de possível. A Expressão começa na página em branco.
- Proposta: 3 a 5 fases da casa em Baixadas (códigos SKS1 embutidos, marcadas "da casa", com prova), que servem de modelo, abrem o
  Desafio sem fim e mostram puzzle, maré e Versus. É o MOP2-10 do multiplayer, que eles marcaram como de maior valor.   Dono sugerido: dinamica

### SOC-05 — Online: quem recebe o pedido de revanche não fica sabendo (continua, metade resolvida)
- Lente: PENS (relação) / Fullerton (laço social)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: fim de partida do Versus online   Custo estimado: P
- Evidência: `src/net/match.ts:336` só faz `peerWantsRematch = true` e chama `maybeRematch()`; não há callback para a tela (grep
  `peerWantsRematch` em `src/scenes/` e `src/ui/`: nada). Na tela de fim, `src/scenes/UIScene.ts:1232-1240` só muda o **próprio** botão para
  "ESPERANDO O AMIGO…"; quem não apertou continua vendo um REVANCHE parado. A parte da fase já foi resolvida (`OnlineScene.ts:376-383`).
- Por quê: o "vamos de novo?" é o momento mais social do Versus e aqui ele é mudo; muitas vezes os dois saem achando que o outro não quis.
- Proposta: `OnlineMatch.onPeerRematch(cb)`; no `UIScene`, selo pulsando "{nome} QUER REVANCHE!" acima do botão. O coop online já faz o
  mesmo com "esperando {0}…" (`GameScene.ts:1033-1043`): é o modelo.   Dono sugerido: dinamica

### SOC-11 — Tela de fim do Versus: título maior que a faixa (continua)
- Lente: Lemarchand (texto que vaza) / Recompensa   Camada MDA: estética
- Gravidade: S3   Alcance: fim de rodada e de série, local e online, 11 idiomas   Custo estimado: P
- Evidência: `src/scenes/UIScene.ts:1301-1302`: faixa de 820 px; `:1309-1319`: título a 62 px, sem limite, com tween até escala 1 (só o
  subtítulo encolhe, `:1334`). Texto em `src/scenes/GameScene.ts:4685` (`'{0} LEVA A RODADA!'`) com nome de até 12 letras
  (`src/game/names.ts:11`); em alemão "{0} HOLT DIE RUNDE!" (`src/i18n/locales/de.json:2500`). Na tela dividida a tabela da série não
  aparece (`UIScene.ts:1337`, `!g.split`).
- Por quê: o momento de glória sai cortado fora da faixa, e quem joga em tela dividida termina a série sem estatísticas.
- Proposta: `const s = Math.min(1, 780 / title.width)` e o tween até `s`; tabela compacta em cada metade com `g.split`.   Dono sugerido: estetica

### SOC-12 — Ferramentas de desenvolvimento na tela do jogador: EDITOR na tela de título, EDITOR DE FASES e LIVRE · testes no menu (continua, com evidência nova)
- Lente: PLAY (usabilidade) / Lemarchand (atenção reflexa)   Camada MDA: estética
- Gravidade: S3   Alcance: tela de título e menu de modos   Custo estimado: P
- Evidência: **nova**: `capturas/telas/menu_paisagem.jpg` e `menu_retrato.jpg` mostram "✎ EDITOR" (tecla E) na tela de título, do mesmo
  tamanho de CRÉDITOS e AJUSTES; em pé ele fica sozinho no canto de baixo, perto do JOGAR. Código: `src/scenes/MenuScene.ts:297-299`
  (sem `DEV`). No menu de modos: "OFICINA DE FASES" e "EDITOR DE FASES" lado a lado e "LIVRE · testes" (`MenuScene.ts:25-27`).
- Por quê: o jogador novo vê três portas para "fazer fases" e um modo chamado "testes" antes de saber o que é a Oficina. O editor
  cru não tem prova de conclusão nem o fluxo de compartilhar: é a porta errada para a Expressão.
- Proposta: o botão da tela de título e a linha "EDITOR DE FASES" só com `import.meta.env.DEV` ou `?editor` (que já existe, `:301`);
  "LIVRE · testes" vira "LIVRE · todas as fases" ou também só em DEV.   Dono sugerido: estetica

### SOC-03 — Poderes do Duelo: a descrição mostra só o que o Player 1 está olhando (continua)
- Lente: Lemarchand (atenção) / PENS (autonomia do P2)   Camada MDA: estética
- Gravidade: S3   Alcance: tela `loadout` (deitado e em pé)   Custo estimado: P
- Evidência: `src/scenes/LoadoutScene.ts:180-181` (`OPTS[this.cursor[0]]`, só o cursor do P1). `capturas/telas/loadout_retrato.jpg`: faixa
  vazia de ~420 px entre o fim da lista (y≈1055) e a linha de teclas (y≈1480); a linha de teclas em pé fala de "W/S", "↑/↓" e ". marca"
  num aparelho que quase sempre é celular.
- Por quê: o P2 escolhe poderes sem saber o que fazem; não é escolha interessante.
- Proposta: uma descrição embaixo de cada coluna, na cor do jogador (`PLAYER_HEX`), seguindo o próprio cursor; em pé, na faixa vazia.
  Em pé com toque, a linha de ajuda vira só "toque para marcar".   Dono sugerido: estetica

### SOC-16 — Evidência: o coop dos robôs foi jogado pela caveira sozinha, e ainda não há Versus nem coop em jogo (lacuna, mudou)
- Lente: método (PLANO §4; Fullerton)   Camada MDA: —
- Gravidade: S4   Alcance: coletor   Custo estimado: P
- Evidência: `validacao/qualidade/rodada-3/robos/rel_*.json`: `coop_1`, `coop_2`, `coop_3` e `coop_boss` aparecem com `"forma": "skull"` nos três
  perfis (ex.: cauteloso `coop_1` 9% de progresso, `travadoMax` 13; `coop_3` morte nos primeiros 320 px nos três perfis). Pelo C1 do
  GDD-COOP, uma pessoa sozinha não deve terminar fase do coop, então esses números não medem o coop, e o `robos/resumo.txt` põe `coop_1`
  e `coop_3` em "pouco progresso e parado" como se fosse defeito. Continuam sem captura: Versus em jogo, tela de fim do Versus e do coop,
  sala criada (`?online=local`), fase da Oficina aberta, tela da dupla e mapa do coop.
- Por quê: SOC-04 (equilíbrio), SOC-11 (título), SOC-13 e SOC-17 (CPUs) seguem medidos só pelo código, e o coop ganha falsos alarmes.
- Proposta (coletor, fora do jogo): tirar as fases `coop_*` da varredura solo dos robôs (ou rodar com `mode: 'coop'` e o robô de dupla de
  `scripts/coop/`); capturas de `coop` (tela da dupla e mapa), de uma vitória do Versus CPU × CPU e da sala com `?online=local`.   Dono sugerido: coletor

## Continuam abertos sem mudança (texto nas rodadas 1 e 2)

- **SOC-04** equilíbrio das formas no Versus ainda sem medida (minotauro 200 × morcego 265 em `dados.json`; VP-07/VP-12 do multiplayer pedem o mesmo CPU × CPU).
- **SOC-07** (o que sobrou) fase sem link nem `navigator.share` (`MakerScene.ts:1064-1144`); está no backlog MOJ2-01 do multiplayer.
- **SOC-10** Oficina e editor sem controle (grep `gamepad` em `MakerScene.ts`, `src/editor/`, `src/maker/`: nada).
- **SOC-15** telas de entrada em pé: `online_retrato.jpg` com ~380 px vazios entre título e texto (`OnlineScene.ts:173-174`, `mid - 420`);
  `howto_retrato.jpg` com título encostado no cartão 1, cartões 1 e 2 colados e o desenho do item saindo da caixa escura à esquerda.

## O que está bom (não estragar)

- **Sala online com VERSUS/COOP, fase e dificuldade**, escolhidas por quem criou e mostradas na hora para quem entra
  (`OnlineScene.ts:245-383`), com ↑/↓ e ◀ ▶ no teclado e no controle e setas de toque em cada linha.
- **Fim do coop online cuidadoso**: cada um espera o outro terminar, "esperando {nome}…", PRÓXIMA FASE na mesma sala e aviso claro
  quando o amigo sai (`GameScene.ts:1014-1085`). É o modelo para a revanche do Versus (SOC-05).
- **Mensagens de queda honestas e diferentes**: "VITÓRIA POR W.O.!", "O AMIGO CAIU · partida sem resultado", "VERSÕES DIFERENTES",
  "PARTIDA ANULADA" (`GameScene.ts:4258-4273`); ninguém perde por culpa da rede.
- **Compartilhar na Oficina ficou mais fácil**: COPIAR leva a frase com o passo a passo, "Copiar só o código" ao lado, 📋 COLAR, aviso de
  fase sem prova e o Desafio sem fim mostra quanto falta (`MakerScene.ts:222`, `:936-938`, `:1089-1141`).
- **Tela da dupla do coop**: Pico e Bolota na mesma escala, papel de cada um em uma linha, vidas da dupla pela dificuldade e ajuda que muda
  com o aparelho em uso (`CoopScene.ts:91-93`, `:283-399`).
