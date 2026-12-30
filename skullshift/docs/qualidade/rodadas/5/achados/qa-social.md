# Achados — qa-social (rodada 5)

Lentes: **PENS (relação)** e **Expressão** (GDD §6, item 5), com o coop (GDD-COOP C1–C5).
Fontes: pacote `validacao/qualidade/rodada-5/` (coleta no commit 13c8d8c: 36 capturas de telas, `dados.json`, `fases/` com 21 fases;
os `robos/` ainda estavam rodando e **não** foram usados) e o código em 13c8d8c (árvore limpa). Comparado com
`docs/qualidade/rodadas/4/achados/qa-social.md`, o backlog da R4 (`rodadas/4/RELATORIO.md`) e o da multiplayer R3
(`docs/multiplayer/rodadas/3/RELATORIO.md`). A música nova e o voo refeito não mexem nas telas sociais que olhei.

O que mudou no meu escopo desde a rodada 4:
- **SOC-01 resolvido na tela ONLINE (MP R3 V1)**: `capturas/telas/online_paisagem.jpg` e `online_retrato.jpg` mostram CRIAR SALA e
  ENTRAR cinza e o aviso "O online ainda não foi ligado nesta versão do jogo. Versus e coop locais funcionam com 2 controles."
  (`src/scenes/OnlineScene.ts:206`, `src/net/ready.ts:8`). Sobra o botão do mapa do coop (SOC-20, abaixo).
- **SOC-05 resolvido (MP R3 V6)**: o botão de revanche vira "✔ {nome} quer!" quando o amigo pede (`src/scenes/UIScene.ts:1357`,
  `src/net/match.ts:461`); o coop online faz o mesmo (`src/scenes/GameScene.ts:1120`).
- **SOC-07 resolvido (MP R3 O1)**: link `#fase=` e ENVIAR/COPIAR com frase (`src/scenes/MakerScene.ts:126`).
- **SOC-13 em parte resolvido (MP R3 V8)**: a CPU tem FÁCIL/NORMAL/DIFÍCIL (`src/game/cpu.ts:29-41`), responde ao golpe no tempo do contra
  e se esquiva por cima (`:160-170`). Sobra: nunca defende nem agacha, e as formas de longe continuam só de perto (abaixo).
- **SOC-19 resolvido**: `coop_dupla_retrato.jpg` mostra as setas dentro de cada cartão e a ajuda em duas linhas; `coop_mapa_retrato.jpg`
  tem os bonecos e "O TROLL DO VAU" dentro da borda.
- **SOC-08 melhorou um pouco**: a Oficina vazia agora mostra dois cartões de primeiro uso, "+ CRIAR A PRIMEIRA FASE (3 MIN)" e "RECEBEU UM
  CÓDIGO? COLE AQUI" (`capturas/telas/maker_paisagem.jpg`). Continua sem fases da casa.

Achado novo: **SOC-20** (JOGAR ONLINE do mapa do coop). SOC-18 e SOC-12 seguem no backlog da R4 e são os de menor custo e maior alcance.

### SOC-18 — Menu de modos: um texto fixo para todos os modos, e no COOP ele está errado ("os dois começam como esqueleto") (continua)
- Lente: PENS (relação: escolher com quem e como jogar) / Lemarchand (atenção)   Camada MDA: estética
- Gravidade: S3   Alcance: menu de modos (8 opções), deitado e em pé, 11 idiomas   Custo estimado: P
- Evidência: `capturas/telas/menu_modos_paisagem.jpg` (rodada 5): com HISTÓRIA · 1 JOGADOR selecionado, o rodapé ainda diz "Na próxima tela,
  cada jogador escolhe teclado, controle ou toque. P1 = azul · P2 = vermelho. Os dois começam como esqueleto." e a linha de DEFESA/CONTRA.
  Código sem mudança: `src/scenes/MenuScene.ts:374-392`, texto fixo, sem ligação com `select()` (`:596`). No coop os dois começam como
  Pico (goblin) e Bolota (gnoma) (`capturas/telas/coop_dupla_paisagem.jpg`). Está no backlog da R4 ("SOC-18 e QI4-04").
- Por quê: o jogador escolhe o modo social pelo texto, e o texto diz a mesma coisa para tudo e descreve mal o coop.
- Proposta: `MODE_HINT: Record<mode, string>` trocado em `select(i)`. VERSUS "Um contra o outro na mesma tela. Os dois começam como esqueleto.";
  COOP "Os dois juntos: Pico e Bolota, uma dupla. Precisa de duas pessoas."; ONLINE "Versus ou Coop com um amigo pela internet.";
  OFICINA "Crie fases e troque códigos com amigos."; HISTÓRIA "Ossian, sozinho, de reino em reino." A linha de defesa só na História e no
  Versus. Textos novos em `i18n-<dono>.json`.   Dono sugerido: estetica

### SOC-20 — Mapa do coop: JOGAR ONLINE aceso com o online desligado (novo; resto do SOC-01)
- Lente: PENS (relação) / Heurísticas PLAY (usabilidade)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: mapa do coop, deitado e em pé   Custo estimado: P
- Evidência: `capturas/telas/coop_mapa_paisagem.jpg` e `coop_mapa_retrato.jpg`: JOGAR ONLINE em azul claro, igual aos botões ativos, enquanto
  a tela ONLINE da mesma coleta mostra o online desligado. Código: `src/scenes/CoopScene.ts:502-504` desenha o botão sem olhar
  `onlineReady()`. O próprio backlog da multiplayer R3 pede "CoopScene.ts:503-504 (JOGAR ONLINE do mapa cinza e com a fase escolhida)".
- Por quê: a dupla que já escolheu a fase toca no convite e cai numa tela que diz que não dá. É o mesmo desapontamento que o V1 tirou da tela ONLINE.
- Proposta: `const ok = onlineReady()`; sem `ok`, botão cinza (`0x8a96a8`) e sem ação, ou não desenhar. Com `ok`, mandar a fase escolhida:
  `{ mode: 'coop', coopLevel: this.sel }`.   Dono sugerido: dinamica

### SOC-12 — Ferramentas de desenvolvimento na tela do jogador: EDITOR na tela de título, EDITOR DE FASES e LIVRE · testes no menu (continua)
- Lente: PLAY (usabilidade) / Lemarchand (atenção reflexa)   Camada MDA: estética
- Gravidade: S3   Alcance: tela de título e menu de modos   Custo estimado: P
- Evidência: `capturas/telas/menu_modos_paisagem.jpg` (rodada 5): 8 linhas, com "LIVRE · TESTES", "OFICINA DE FASES" e "EDITOR DE FASES"
  seguidas. Código: `src/scenes/MenuScene.ts:26-28` e "✎ EDITOR" na tela de título (`:307`), sem `import.meta.env.DEV`.
- Por quê: o jogador novo vê três portas para "fazer fases" e um modo chamado "testes"; o editor cru não tem prova nem compartilhar, e é a
  porta errada para a Expressão.
- Proposta: "EDITOR DE FASES" e "✎ EDITOR" só com `DEV` ou `?editor`; "LIVRE · testes" vira "LIVRE · todas as fases" ou só no DEV. Com 6
  linhas, o menu respira e cabe o texto do SOC-18.   Dono sugerido: estetica

### SOC-02 — Poderes do Duelo: as colunas seguem a ordem dos controles e as teclas são fixas, sem olhar os aparelhos escolhidos (continua)
- Lente: PENS (relação, justiça) / PLAY (controle)   Camada MDA: mecânica
- Gravidade: S3 (era S2; com a CPU agora o caso comum é teclado + CPU, e aí a coluna 1 certa é a do teclado)   Alcance: tela `loadout` em todo
  Versus local com controle, ou teclado na predefinição 2   Custo estimado: P
- Evidência: `src/scenes/LoadoutScene.ts:221` (`pads.slice(0, 2).forEach((pad, pi) => …)`: coluna pela ordem de conexão, sem
  `this.lastData.devices`); `:91-94` W/S/E sempre na coluna 1 e ↑/↓/. sempre na coluna 2, mesmo quando a coluna 2 é a CPU (`cpuSeat()`, `:103`).
  A ajuda é fixa ("P1: W/S escolhe, E marca · P2: ↑/↓ escolhe, . marca", `:80`; `capturas/telas/loadout_paisagem.jpg`).
- Por quê: com dois controles, quem conectou primeiro mexe na coluna do outro; quem joga com setas contra a CPU escolhe os poderes da CPU.
- Proposta: `colOf(device)` a partir de `this.lastData.devices` (`kb-left` → W/S/E, `kb-right` → ↑/↓/., `padN` → coluna do dono); a coluna
  da CPU não recebe tecla; a ajuda sai do mesmo mapa.   Dono sugerido: mecanica

### SOC-13 — CPU do Versus: com nível agora, mas nunca defende nem agacha, e as formas de longe só lutam de perto (continua, menor)
- Lente: PENS (competência) / Koster (o adversário ensina o padrão)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Versus contra a CPU   Custo estimado: P
- Evidência: `src/game/cpu.ts:83` (`guard: false, crouch: false`) e nenhuma linha liga `it.guard` ou `it.crouch` (213 linhas). `:144`
  (`reach = (me.def.melee?.reach ?? 70) + 10`) e `:171` (ataque só com `dist <= reach`): gnoll, tubarão e gnomo de funda, sem `melee` em
  `validacao/qualidade/rodada-5/dados.json` → `formas`, atiram colados. O menu ensina "DEFESA no botão (Q, K, B)" (`menu_modos_paisagem.jpg`).
  A MP R3 mediu P1 vencendo 66% (`versus-cpu.cjs`) e deixou o equilíbrio no backlog.
- Por quê: a CPU agora contra-ataca e se esquiva (bom), mas não mostra a defesa que o jogo ensina, e a forma de longe não tem graça contra ela.
- Proposta: (1) sem `melee`, atirar alinhado a até 360 px, parado; (2) com `foe.state === 'attack'` e sem contra sorteado, segurar `guard`
  0,3 s com chance por nível (`CPU_TUNING.guard`: 0,1/0,3/0,5); (3) agachar com projétil na altura da cabeça.   Dono sugerido: mecanica

### SOC-14 — Poderes do Duelo: "MODO TESTE" na tela do jogador libera tudo e tira o limite (continua)
- Lente: Recompensa (Schell) / Interesting choices (Sid Meier)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: tela `loadout`, todo Versus local   Custo estimado: P
- Evidência: `capturas/telas/loadout_paisagem.jpg` e `loadout_retrato.jpg` (rodada 5): botão roxo "MODO TESTE: DESLIGADO", 5 de 10 poderes com
  cadeado. `src/scenes/LoadoutScene.ts:67` (botão, T e Y do controle), `:116`, `:138` ("Libere no modo história (ou ligue o MODO TESTE)"),
  `:142` e `:145` (sem limite), `:212` (a CPU ganha os bloqueados no teste).
- Por quê: a recompensa da História perde valor e o limite de 3, que dá troca à escolha, some com uma tecla.
- Proposta: botão só com `DEV` ou `?teste`; para festa, "TODOS OS PODERES" que libera mas mantém o limite de 3.   Dono sugerido: dinamica

### SOC-11 — Tela de fim do Versus: o título pode ficar maior que a faixa, e a tela dividida perde a tabela (continua)
- Lente: Lemarchand (texto que vaza) / Recompensa   Camada MDA: estética
- Gravidade: S3   Alcance: fim de rodada e de série, local e online, 11 idiomas   Custo estimado: P
- Evidência: `src/scenes/UIScene.ts:1411` (faixa de 820 px); `:1418-1429` (título 62 px, tween até escala 1, sem limite; só o subtítulo
  encolhe, `:1444`). Com nome de 12 letras e "{0} HOLT DIE RUNDE!" passa da faixa. Tela dividida sem tabela: `:1446` (`!g.split`).
  Ainda sem captura (SOC-16).
- Por quê: o momento de glória sai cortado, e quem joga dividido termina a série sem estatísticas.
- Proposta: `const s = Math.min(1, 780 / title.width)` e tween até `s`; tabela compacta em cada metade com `g.split`.   Dono sugerido: estetica

### SOC-09 — Fases da Oficina não vão para o Versus, embora já nasçam prontas para ele (continua)
- Lente: Expressão + Companheirismo (GDD §6.5)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Oficina e Versus local   Custo estimado: M
- Evidência: `src/maker/store.ts` (fase nova com `versusStart`), mas `MakerScene.play()` abre sempre `mode: 'story'` com `soloDevices`
  (`src/scenes/MakerScene.ts:1281-1286`); o Versus só lista `versusLevels()` (`src/game/level.ts`).
- Por quê: quem cria uma arena não pode jogá-la com o amigo do sofá, o melhor público dela.
- Proposta: botão "⚔ VERSUS" no cartão da fase (só local) que monta a fase e abre `controls` com `mode: 'versus'`; sem `versusStart` válido,
  cinza com o motivo.   Dono sugerido: dinamica

### SOC-08 — Oficina: sem fases da casa, e o Desafio sem fim só abre com fases de amigos (continua, menor)
- Lente: Koster (aprender padrões) / PENS (competência no primeiro contato)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: primeira visita à Oficina; Desafio sem fim   Custo estimado: M
- Evidência: `capturas/telas/maker_paisagem.jpg` (rodada 5): os dois cartões novos ajudam, mas "BAIXADAS (0) · MUNDOS (0)" e ~60% da tela
  vazia. O sorteio aceita só `from === 'code' && cleared` (`src/maker/endless.ts:59`). "Fases da casa" está no backlog da MP R3.
- Por quê: sem um amigo que já crie fases, não há o que jogar, de onde copiar nem o Desafio sem fim.
- Proposta: 3 a 5 fases da casa em Baixadas (códigos SKS1 embutidos, com prova), que abrem o Desafio sem fim e mostram puzzle, maré e Versus.   Dono sugerido: dinamica

### SOC-16 — Evidência: ainda não há Versus nem coop em jogo, tela de fim nem sala online na coleta (lacuna, menor)
- Lente: método (PLANO §4)   Camada MDA: —
- Gravidade: S4   Alcance: coletor   Custo estimado: P
- Evidência: `validacao/qualidade/rodada-5/capturas/telas/` tem as mesmas 36 telas da R4; `fases/fases.txt` lista 21 fases de história,
  nenhuma `coop_*` nem arena. SOC-04, SOC-11 e SOC-13 seguem medidos só pelo código e pelo `versus-cpu.cjs` da MP R3.
- Proposta: capturas do Versus em jogo (CPU × CPU), da tela de fim do Versus e do coop, e da sala `?online=local`, em 1280×720 e
  1080×1920; juntar o resultado do `versus-cpu.cjs` ao `dados.json`.   Dono sugerido: coletor

## Continuam abertos sem mudança (texto nas rodadas 1 a 4)

- **SOC-03** a descrição do poder segue só o cursor do P1 (`LoadoutScene.ts:200`); em pé há ~350 px vazios sob as colunas (`loadout_retrato.jpg`).
- **SOC-04** equilíbrio das formas no Versus sem medida (MP R3: P1 vence 66%).
- **SOC-10** Oficina e editor sem controle.
- **SOC-15** `online_retrato.jpg`: ~400 px vazios entre o título e o texto.
- **SOC-17** jogador sozinho no coop: sem CPU parceira (D1–D9 do coop v1.3 e "CONTINUAR SOZINHO" da MP R3).

## O que está bom (não estragar)

- **Online desligado avisa antes** (`online_paisagem.jpg`): botões cinza, aviso em coral e a saída "Versus e coop locais funcionam com
  2 controles". É o modelo para o SOC-20.
- **Revanche com o nome do amigo** ("✔ {nome} quer!", `UIScene.ts:1357`) e "esperando {nome}…" no coop online: o convite aparece.
- **CPU com nível na própria coluna** ("CPU ◀ NORMAL ▶", clicável, guardado no aparelho; `LoadoutScene.ts:165-168`, `cpu.ts:46-63`) e a
  mesma semente repete a partida.
- **Tela da dupla e mapa do coop em pé** (`coop_dupla_retrato.jpg`, `coop_mapa_retrato.jpg`): setas dentro dos cartões, ajuda em duas linhas,
  mapa dentro da borda, nós em pixel. Ao mexer no SOC-20, mudar só o botão.
- **Oficina no primeiro uso** com dois caminhos claros (criar em 3 min ou colar código) e o "vença antes de compartilhar" no subtítulo.
