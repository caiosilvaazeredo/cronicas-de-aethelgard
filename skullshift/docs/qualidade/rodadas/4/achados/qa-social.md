# Achados — qa-social (rodada 4)

Lentes: **PENS (relação)** e **Expressão** (GDD §6, item 5), com o coop (GDD-COOP C1–C5).
Fontes: pacote `validacao/qualidade/rodada-4/` (coleta no commit 0091dcb: 36 capturas de telas, `dados.json`, `fases/`; os
`robos/` ainda não estavam prontos e **não** foram usados) e o código da **árvore de trabalho** (coop v1.2 e arte rodada 3 já
aplicados, sem commit). Cada achado foi conferido no código atual. Quando o código mudou depois da coleta, vale o código.

O que mudou no meu escopo desde a rodada 3:
- **SOC-17 resolvido (R3-04)**: a CPU só entra na escolha de parceiro do coop no DEV (`src/scenes/CoopScene.ts:102`). Falta a CPU parceira
  de verdade, que já está no backlog da rodada 4 (RELATORIO §Backlog). Por isso não repito o achado.
- **SOC-16 em parte resolvido (R3-11)**: a coleta agora tem `coop_dupla_*`, `coop_mapa_*`, `menu_modos_*` e `pausa_*`. Faltam
  Versus e coop **em jogo**, a tela de fim e a sala `?online=local` (abaixo).
- **Online, na árvore de trabalho**: quem entra vê "Ligado à sala do amigo" (`OnlineScene.ts:446`), o nome padrão vira "Jogador 1/2"
  (`peerLabel`, `OnlineScene.ts:39-51`) e as setas da sala respeitam a borda (`:273-283`). Fica no "O que está bom".

Achados novos: **SOC-18** (texto fixo do menu de modos) e **SOC-19** (tela da dupla e mapa do coop em pé). O resto continua.

### SOC-01 — Online: CRIAR SALA, ENTRAR e JOGAR ONLINE ativos num jogo sem online ligado (continua)
- Lente: PENS (relação) / Heurísticas PLAY (usabilidade)   Camada MDA: dinâmica
- Gravidade: S2   Alcance: menu → ONLINE, mapa do coop → JOGAR ONLINE, link `?sala=`; Versus e coop   Custo estimado: P
- Evidência: `src/net/firebase-config.ts:10-16` (`FIREBASE_CONFIG = null`). `OnlineScene.home()` (`src/scenes/OnlineScene.ts:183-196`) desenha
  CRIAR SALA em amarelo e ENTRAR sem olhar `onlineConfigured()`; o erro só aparece depois do clique (`:202`, texto em `:546`). Captura
  `capturas/telas/online_paisagem.jpg`: os dois botões ativos, nenhum aviso, e a frase "Jogue com um amigo pela internet: Versus ou Coop."
  O mapa do coop tem o botão JOGAR ONLINE sem condição (`src/scenes/CoopScene.ts:494`; `capturas/telas/coop_mapa_paisagem.jpg`).
  Também está no backlog da rodada 4 ("online sem sinalização configurada").
- Por quê: os dois amigos combinam jogar, um passa o código e só aí descobrem que não funciona. Fere o Companheirismo (GDD §6.5) no Versus e no coop.
- Proposta: em `home()`, com `!onlineConfigured()` e sem `?online=local`: subtítulo "O online ainda não foi ligado nesta versão do jogo."
  em `#ffb3a8` e CRIAR/ENTRAR cinza e sem ação. No mapa do coop, não desenhar o JOGAR ONLINE nesse caso. O `import` de `firebase.ts` já é
  feito em `store()`, então basta trazê-lo para o `create()`.   Dono sugerido: dinamica

### SOC-02 — Poderes do Duelo: as colunas seguem a ordem dos controles e as teclas são fixas, sem olhar os aparelhos escolhidos (continua)
- Lente: PENS (relação, justiça) / PLAY (controle)   Camada MDA: mecânica
- Gravidade: S2   Alcance: tela `loadout` em todo Versus local (com controle, ou teclado + CPU)   Custo estimado: P
- Evidência: `src/scenes/LoadoutScene.ts:201` (`pads.slice(0, 2).forEach((pad, pi) => …)`: a coluna sai da ordem de conexão, sem
  `this.lastData.devices`). `:87-92`: W/S/E sempre na coluna 1 e ↑/↓/. sempre na coluna 2. Quem joga contra a CPU com "Teclado ·
  Predefinição 2" mexe na coluna da CPU. A linha de ajuda é fixa: "P1: W/S escolhe, E marca · P2: ↑/↓ escolhe, . marca" (`:78`;
  `capturas/telas/loadout_paisagem.jpg`). O arquivo não mudou desde a rodada 3.
- Por quê: um escolhe os poderes do outro sem perceber. Fere a justiça do duelo (Habilidade × Sorte).
- Proposta: um mapa `colOf(device)` feito com `this.lastData.devices` (`kb-left` → W/S/E, `kb-right` → ↑/↓/., `padN` → a coluna do dono).
  Controle sem dono e teclas de quem não joga não fazem nada. B só sai se as duas colunas estiverem vazias. A linha de ajuda sai do mesmo mapa.   Dono sugerido: mecanica

### SOC-18 — Menu de modos: um texto fixo para todos os modos, e no COOP ele está errado ("os dois começam como esqueleto") (novo)
- Lente: PENS (relação: escolher com quem e como jogar) / Lemarchand (atenção)   Camada MDA: estética
- Gravidade: S3   Alcance: menu de modos (8 opções), deitado e em pé, 11 idiomas   Custo estimado: P
- Evidência: captura nova `capturas/telas/menu_modos_paisagem.jpg` e `menu_modos_retrato.jpg`: com HISTÓRIA · 1 JOGADOR selecionado, o rodapé
  diz "Na próxima tela, cada jogador escolhe teclado, controle ou toque. P1 = azul · P2 = vermelho. Os dois começam como esqueleto."
  e mais uma linha de defesa e contra. Código: `src/scenes/MenuScene.ts:362-380`, texto fixo, sem ligação com `select()`. No coop, os dois
  começam como Pico (goblin) e Bolota (gnoma) (`capturas/telas/coop_dupla_paisagem.jpg`, `CoopScene.ts:368-376`). Na História e no
  Online não há "cada jogador escolhe". Nada diz a diferença entre VERSUS (um contra o outro), COOP (juntos, uma dupla) e ONLINE.
- Por quê: o jogador escolhe o modo social pelo texto, e o texto diz a mesma coisa para tudo e descreve mal o coop. Duas pessoas no sofá
  não sabem qual escolher para jogar juntas.
- Proposta: `MODE_HINT: Record<mode, string>` com uma ou duas linhas por modo, trocada em `select(i)`. Ex.: VERSUS "Um contra o outro na mesma
  tela. Os dois começam como esqueleto."; COOP "Os dois juntos: Pico e Bolota, uma dupla. Precisa de duas pessoas."; ONLINE "Versus ou Coop
  com um amigo pela internet."; OFICINA "Crie fases e troque códigos com amigos." A linha de defesa e contra só na História e no Versus.
  Textos novos em `i18n-<dono>.json`.   Dono sugerido: estetica

### SOC-19 — Coop em pé: as setas dos dois cartões da dupla se encostam no meio, e o mapa encosta na borda (novo)
- Lente: PENS (relação: cada um troca o seu controle) / PLAY (alvo de toque)   Camada MDA: estética
- Gravidade: S3   Alcance: tela da dupla e mapa do coop em pé (celular)   Custo estimado: P
- Evidência: `capturas/telas/coop_dupla_retrato.jpg`: o ▶ do Pico e o ◀ da Bolota ficam colados no meio (x≈520-560 na captura) e saem
  dos cartões. Código: `src/scenes/CoopScene.ts:398` (`ax = cx + dir * Math.max(name.width / 2 + 50, colW / 2 - 50)`): com o nome
  "Teclado · Predefinição 1" a seta passa da borda do cartão. Os cartões ficam a 30 px um do outro (`:356`, `:361`, `cx = W/2 ± 305`,
  `colW = 580`). Na mesma captura, a linha de ajuda quebra em "T:" / "DIFICULDADE" (`:91`). `capturas/telas/coop_mapa_retrato.jpg`:
  a lança do Pico e o rótulo "O TROLL DO VAU" entram na borda em zigue-zague, porque `span = 1000` em pé (`CoopScene.ts:432`) põe as
  fases das pontas em x 140 e 1140, e os bonecos ficam 46 px para fora (`:538`). A sala do online já resolveu o mesmo problema com
  `EDGE` (`OnlineScene.ts:40`, `:275`, na árvore de trabalho).
- Por quê: no celular, quem toca para trocar o próprio controle pode trocar o do parceiro. E o mapa, que é o convite do modo, parece cortado.
- Proposta: `ax = cx + dir * (colW / 2 - (P ? 44 : 30))` (dentro do cartão) e o nome do aparelho encolhe com `setScale` até caber entre
  as setas. Em pé, `span = 900` e ajuda em duas linhas (quebrar no "·"). Mesma conta de `EDGE` da sala online.   Dono sugerido: estetica

### SOC-13 — CPU do Versus nunca defende nem agacha, só ataca colada, e não tem nível (continua)
- Lente: PENS (competência e relação) / Koster (o adversário ensina o padrão)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Versus contra o computador (o único Versus de quem joga sozinho, agora que o coop não tem CPU)   Custo estimado: P
- Evidência: `src/game/cpu.ts:23`: `guard` e `crouch` começam `false` e nenhuma linha os liga (119 linhas, sem mudança). `:56` (`reach =
  (me.def.melee?.reach ?? 70) + 10`) e `:80` (ataque só com `dist <= reach`): gnoll, tubarão e gnomo de funda, sem `melee` em
  `validacao/qualidade/rodada-4/dados.json` → `formas`, só atiram a 80 px. Não existe nível de CPU (grep `cpuLevel` em `src/`: nada). O menu
  ensina "DEFESA no botão (Q, K, B). ATAQUE bem na hora do golpe: CONTRA!" (`capturas/telas/menu_modos_paisagem.jpg`), e a CPU nunca faz isso.
- Por quê: o Versus solo fica fácil e sempre igual, e não mostra os padrões que o próprio jogo ensina.
- Proposta: (1) formas sem `melee` atiram alinhadas a até 360 px, paradas; (2) com `foe.state === 'attack'`, segurar `guard` 0,3 s numa parte
  das vezes; agachar com projétil na altura da cabeça; (3) Fácil/Normal/Difícil mudando só as chances de `:71-72` e o `cool` de `:82`.   Dono sugerido: mecanica

### SOC-14 — Poderes do Duelo: "MODO TESTE" na tela do jogador libera tudo e tira o limite (continua)
- Lente: Recompensa (Schell) / Interesting choices (Sid Meier)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: tela `loadout`, todo Versus local   Custo estimado: P
- Evidência: `capturas/telas/loadout_paisagem.jpg` (botão roxo "MODO TESTE: DESLIGADO"; 5 de 10 poderes com cadeado num save novo).
  `src/scenes/LoadoutScene.ts:65` (botão, tecla T e Y do controle), `:100` (`this.test || o.unlocked()`), `:122` ("Libere no modo história
  (ou ligue o MODO TESTE)"), `:126` e `:129` (sem limite), `:192` (a CPU ganha os bloqueados no teste).
- Por quê: a recompensa da História perde valor e o limite de 3, que dá troca à escolha, some com uma tecla.
- Proposta: botão só com `import.meta.env.DEV` ou `?teste`; o texto de `:122` diz onde se libera. Para festa, "TODOS OS PODERES" que libera
  mas **mantém o limite de 3**.   Dono sugerido: dinamica

### SOC-09 — Fases da Oficina não vão para o Versus, embora já nasçam prontas para ele (continua)
- Lente: Expressão + Companheirismo (GDD §6.5) / Fullerton (laço social)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Oficina inteira e Versus local   Custo estimado: M
- Evidência: `src/maker/store.ts:235` (toda fase nova sai com `versusStart: [2, 16]`), marcador `vstart` no editor (`src/editor/model.ts`)
  e saneamento (`src/editor/sane.ts`). Mas `MakerScene.play()` abre sempre `mode: 'story'` com `soloDevices` (`src/scenes/MakerScene.ts:1167`),
  e a lista do Versus é `versusLevels()` (`src/game/level.ts`), sem fases da Oficina.
- Por quê: quem cria uma arena não pode jogá-la com o amigo do sofá, que é o melhor público dela.
- Proposta: no cartão da fase, botão "⚔ VERSUS" (só local) que monta a fase (`mountMaker`) e abre `controls` com `mode: 'versus'`; sem
  `versusStart` válido, cinza com "coloque as duas bandeiras do Versus no editor".   Dono sugerido: dinamica

### SOC-08 — Oficina no primeiro uso: tela vazia, e o Desafio sem fim só abre com fases de amigos (continua)
- Lente: Koster (aprender padrões) / PENS (competência no primeiro contato)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: primeira visita à Oficina; Desafio sem fim   Custo estimado: M
- Evidência: `capturas/telas/maker_paisagem.jpg` (rodada 4): "MINHAS FASES (0) · BAIXADAS (0) · MUNDOS (0)", "Nenhuma fase ainda. Crie a
  primeira!" e ~75% da tela vazia. Baixadas: "Peça um código a um amigo" (`src/scenes/MakerScene.ts:229`). O sorteio aceita só
  `from === 'code' && cleared` (`src/maker/endless.ts:48`).
- Por quê: o jogador não tem o que jogar, de onde copiar nem o que ver de possível. A Expressão começa na página em branco.
- Proposta: 3 a 5 fases da casa em Baixadas (códigos SKS1 embutidos, marcadas "da casa", com prova), que servem de modelo, abrem o
  Desafio sem fim e mostram puzzle, maré e Versus (MOP2-10 do multiplayer).   Dono sugerido: dinamica

### SOC-05 — Online: quem recebe o pedido de revanche não fica sabendo (continua)
- Lente: PENS (relação) / Fullerton (laço social)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: fim de partida do Versus online   Custo estimado: P
- Evidência: `src/net/match.ts:336` só faz `peerWantsRematch = true` e chama `maybeRematch()`; nenhuma cena lê isso (grep `peerWantsRematch`
  em `src/scenes/` e `src/ui/`: nada; só `match.test.ts:112`). No fim, `src/scenes/UIScene.ts:1248` muda só o **próprio** botão para
  "ESPERANDO O AMIGO…". O coop online já avisa "esperando {0}…" (`src/scenes/GameScene.ts:1059-1065`).
- Por quê: o "vamos de novo?" é o momento mais social do Versus, e aqui ele não aparece; os dois podem sair achando que o outro não quis.
- Proposta: `OnlineMatch.onPeerRematch(cb)`; no `UIScene`, selo pulsando "{nome} QUER REVANCHE!" acima do botão, com o `peerLabel` novo.   Dono sugerido: dinamica

### SOC-11 — Tela de fim do Versus: o título pode ficar maior que a faixa, e a tela dividida perde a tabela (continua)
- Lente: Lemarchand (texto que vaza) / Recompensa   Camada MDA: estética
- Gravidade: S3   Alcance: fim de rodada e de série, local e online, 11 idiomas   Custo estimado: P
- Evidência: `src/scenes/UIScene.ts:1310-1311` (faixa de 820 px); `:1318-1329` (título a 62 px, sem limite, tween até escala 1; só o
  subtítulo encolhe, `:1343`). Texto em `src/scenes/GameScene.ts:4718` (`'{0} LEVA A RODADA!'`) com nome de até 12 letras; em alemão
  "{0} HOLT DIE RUNDE!". Na tela dividida a tabela da série não aparece (`UIScene.ts:1345`, `!g.split`). Ainda sem captura (SOC-16).
- Por quê: o momento de glória sai cortado, e quem joga em tela dividida termina a série sem estatísticas.
- Proposta: `const s = Math.min(1, 780 / title.width)` e o tween até `s`; tabela compacta em cada metade com `g.split`.   Dono sugerido: estetica

### SOC-12 — Ferramentas de desenvolvimento na tela do jogador: EDITOR na tela de título, EDITOR DE FASES e LIVRE · testes no menu (continua)
- Lente: PLAY (usabilidade) / Lemarchand (atenção reflexa)   Camada MDA: estética
- Gravidade: S3   Alcance: tela de título e menu de modos   Custo estimado: P
- Evidência: **nova**: `capturas/telas/menu_modos_paisagem.jpg` e `menu_modos_retrato.jpg` mostram as 8 linhas, com "LIVRE · TESTES",
  "OFICINA DE FASES" e "EDITOR DE FASES" seguidas; deitado, as linhas ficam a 36 px (`MenuScene.ts:31`) e a última encosta no rodapé.
  Código: `src/scenes/MenuScene.ts:25-27` e o "✎ EDITOR" da tela de título em `:298-299` (sem `DEV`).
- Por quê: o jogador novo vê três portas para "fazer fases" e um modo chamado "testes". O editor cru não tem prova nem compartilhar:
  é a porta errada para a Expressão.
- Proposta: o botão da tela de título e a linha "EDITOR DE FASES" só com `import.meta.env.DEV` ou `?editor` (já existe, `:301`);
  "LIVRE · testes" vira "LIVRE · todas as fases" ou também só no DEV. Com 6 linhas, o menu respira e cabe o texto do SOC-18.   Dono sugerido: estetica

### SOC-16 — Evidência: ainda não há Versus nem coop em jogo, tela de fim nem sala online na coleta (lacuna, menor)
- Lente: método (PLANO §4; Fullerton)   Camada MDA: —
- Gravidade: S4   Alcance: coletor   Custo estimado: P
- Evidência: `validacao/qualidade/rodada-4/capturas/telas/` (36 imagens) já tem `coop_dupla_*`, `coop_mapa_*` e `menu_modos_*` (R3-11 cumprido
  nesse ponto). `fases/fases.txt` tem 21 fases, nenhuma `coop_*` nem arena do Versus. Continuam sem captura: Versus em jogo, tela de fim do
  Versus e do coop, sala criada com `?online=local` e uma fase da Oficina aberta. SOC-04 (equilíbrio: minotauro 200 × morcego 265 em
  `dados.json`), SOC-11 e SOC-13 seguem medidos só pelo código.
- Por quê: os achados sociais mais caros (equilíbrio, CPU, telas de fim) não têm medida de jogo.
- Proposta (coletor, fora do jogo): uma partida CPU × CPU de cada par de formas (20 rodadas, vitórias e tempo); capturas do fim do Versus,
  do fim do coop (`scripts/coop/`) e da sala `?online=local` em 1280×720 e 1080×1920.   Dono sugerido: coletor

## Continuam abertos sem mudança (texto nas rodadas 1 a 3)

- **SOC-03** a descrição do poder segue só o cursor do P1 (`LoadoutScene.ts:180`); `loadout_retrato.jpg` com a faixa vazia.
- **SOC-04** equilíbrio das formas no Versus sem medida (ver SOC-16).
- **SOC-07** (o que sobrou) fase sem link nem `navigator.share` (`MakerScene.ts:1064`); backlog MOJ2-01 do multiplayer.
- **SOC-10** Oficina e editor sem controle (grep `gamepad` em `MakerScene.ts`, `src/editor/`, `src/maker/`: nada).
- **SOC-15** telas de entrada em pé: `online_retrato.jpg` com espaço vazio entre título e texto (`OnlineScene.ts:187`, `mid - 420`).
- **SOC-17** (resto) jogador sozinho no coop: sem CPU parceira (backlog da rodada 4). Enquanto isso, o SOC-18 pede o aviso "Precisa de duas pessoas".

## O que está bom (não estragar)

- **Tela da dupla do coop**: Pico e Bolota na mesma escala, papel em uma linha, vidas da dupla pela dificuldade, ajuda que muda com o
  aparelho (`CoopScene.ts:89-94`, `:350-420`) e sem a CPU adversária como parceira (`:102`).
- **Sala online mais clara (árvore de trabalho)**: "Ligado à sala do amigo" para quem entra, "Jogador 1/2" no lugar de "Player 1" no
  nome do amigo (`OnlineScene.ts:39-51`, `:246`, `:446`, `:490`) e setas da sala dentro da borda (`:273-283`).
- **Fim do coop online**: cada um espera o outro com "esperando {nome}…" e PRÓXIMA FASE na mesma sala (`GameScene.ts:1059-1065`). É o
  modelo para a revanche do Versus (SOC-05).
- **Mensagens de queda honestas**: W.O., "partida sem resultado", "VERSÕES DIFERENTES"; ninguém perde por culpa da rede.
- **Mapa do coop em pixel**: nós com anel ouro/creme/cinza e trilha em quadradinhos (`CoopScene.ts:435-448`, `nodeImage` `:836-861`), a
  caveira do Troll maior, combinando com o mapa da História. Ao mexer no SOC-19, mudar só posições, não o desenho.
