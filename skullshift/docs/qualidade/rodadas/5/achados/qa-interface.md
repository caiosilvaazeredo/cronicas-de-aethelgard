# Achados: qa-interface (rodada 5)

Lentes: Heurísticas PLAY (usabilidade) e Lemarchand (atenção reflexa contra atenção executiva).

**Fontes**
- Pacote `validacao/qualidade/rodada-5/` (coleta no commit 13c8d8c): `capturas/telas/*` (36 imagens, 1280×720 e 1080×1920) e
  `fases/capturas/*` (21 fases, com as de voo `stormflight`, `emberclouds` e `wingsgate`). Os robôs (`robos/`) ainda não tinham terminado
  e não foram usados. Nenhum achado depende deles.
- Código atual em `src/scenes/`, `src/ui/`, `src/game/` (com o voo refeito em `src/game/flight/` e `shmup.ts`, e a música nova em
  `src/game/score.ts`, `themes/` e `music.ts`). Conferi cada item no código antes de anotar. Não abri o jogo.
- Comparei com `rodadas/4/achados/qa-interface.md`, `rodada-4/capturas/telas/*` e o backlog de `rodadas/4/PRIORIDADES.md` §4 e
  `RELATORIO.md`.

**Conferido como corrigido (não repito):**
- QI4-01 (R4-01): o HUD solo mostra "OSSIAN" com 26 px e as vidas junto do disco (`Hud.ts:65-99`; `rodada-5/capturas/telas/pausa_paisagem.jpg`,
  `pausa_retrato.jpg`).
- QI4-05: em pé, as setas ◀ ▶ ficam dentro de cada cartão, e o aparelho quebra em "TECLADO / PREDEFINIÇÃO 1" (`coop_dupla_retrato.jpg`).
- QI4-11, parte do mapa: "O TROLL DO VAU" quebra em 2 linhas dentro da borda (`coop_mapa_retrato.jpg`, `CoopScene.ts:442`, `span = 880`).
- QI4-02, parte online: o título do painel diz "MENU — A PARTIDA CONTINUA" (`UIScene.ts:532`).

**Continuam abertos:** QI4-02 (parte local), QI4-03, QI4-04, QI4-06 a QI4-10, o resto do QI4-11 e o QI4-12. Viraram QI5-01, QI5-02 e
QI5-05 a QI5-12. QI5-03 e QI5-04 são novos e vêm do voo refeito. O QI5-11 é sobre a música nova.

---

### QI5-01: escolha de modo: 8 linhas coladas, sem VOLTAR no toque e a ajuda errada para o coop (reincidente QI3-04/QI4-04 + SOC-18, 3ª rodada)
- Lente: PLAY (saída sempre visível; menu curto; instrução certa para a opção escolhida)   Camada MDA: estética
- Gravidade: S3   Alcance: tela por onde passam todos os modos   Custo estimado: P
- Evidência:
  - `rodada-5/capturas/telas/menu_modos_paisagem.jpg` é igual ao da rodada 4: oito opções de 36 px com passo de 36 (`MenuScene.ts:20-32`,
    `OPT_GAP = 36`), encostadas umas nas outras e por cima das casas e do capim. Nenhum botão VOLTAR na tela. Só ESC volta
    (`MenuScene.ts:400`).
  - A ajuda fixa (`MenuScene.ts:379-381`) segue dizendo "P1 = azul · P2 = vermelho. Os dois começam como esqueleto" com
    "HISTÓRIA · 1 JOGADOR" selecionado. No COOP, a frase é falsa, porque a dupla é Pico e Bolota (`coop_dupla_paisagem.jpg`).
  - "LIVRE · TESTES", "OFICINA DE FASES" e "EDITOR DE FASES" aparecem lado a lado. O título já tem um "✎ EDITOR" (`menu_paisagem.jpg`).
  - `menu_modos_retrato.jpg`: em pé, a ajuda tem 7 linhas com 42 px sobre a água, e a lista desce até o telhado das casas.
- Por quê: é a tela que decide o modo. O RELATORIO da R4 pôs este item (com o SOC-18) no backlog para a rodada 5, e o código não mudou.
- Proposta: um `pillButton` "◀ VOLTAR" com selo ESC/B no canto. "LIVRE" e "EDITOR DE FASES" só no DEV. `OPT_GAP = 48`, com uma faixa
  escura atrás da lista. A ajuda fixa vira uma linha que muda com `select(i)` ("1 jogador · o progresso fica salvo", "Pico e Bolota ·
  uma dupla, vidas juntas"…).   Dono sugerido: estetica

### QI5-02: o jogo não pausa quando perde o foco (reincidente QI2-01/QI3-05/QI4-02, 4ª rodada)
- Lente: PLAY (interromper não pode punir)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todas as fases no celular e no navegador   Custo estimado: P
- Evidência: ainda não existe ouvinte de `Phaser.Core.Events.BLUR/HIDDEN` que chame `openPause`. Os únicos ouvintes de foco são
  `game/touch.ts:160-161`, que soltam os toques, e `net/online.ts:47-49`, que avisam a sala. O `music.ts:230-233` já trata a aba escondida
  (volta no compasso seguinte), ou seja, a música sabe que o jogador saiu e o jogo não.
- Por quê: uma notificação no meio de um chefe vira uma morte que não é culpa do jogador (P2).
- Proposta: em `UIScene.create`, `this.game.events.on(Phaser.Core.Events.BLUR, () => !this.g.net && !this.g.ended && this.openPause())`,
  o mesmo para HIDDEN, e tirar os ouvintes no `shutdown`.   Dono sugerido: dinamica

### QI5-03: voo: o título e a frase de abertura passam por cima do cavaleiro (novo, do voo refeito)
- Lente: Lemarchand (texto para ler por cima de onde o reflexo precisa olhar)   Camada MDA: estética
- Gravidade: S3   Alcance: as fases de voo (`shmup`), deitado   Custo estimado: P
- Evidência: `rodada-5/fases/capturas/stormflight/c0_entrada.jpg`: a faixa "UM VOO NOTURNO NO MEIO DA TEMPESTADE…" (y≈212–255,
  x 128–1152) atravessa o anel do escudo e a cabeça do cavaleiro (x≈130–310, y≈205–385). O título fica em `worldMidY - titleDy`
  (`UIScene.ts:286-297`), que é o mesmo lugar nas fases a pé. Ali o jogador está no chão, mas no voo a montaria nasce no meio da altura
  (`shmup.ts:97`, `this.y = (top + bottom) / 2`). A frase só some `ms + 1400` depois (`UIScene.ts:284`), e a invencibilidade inicial é de
  2 s (`shmup.ts:101`).
- Por quê: nos primeiros segundos, o que importa é achar o próprio personagem e ver as ondas que entram pela direita. A faixa tapa
  justamente o cavaleiro.
- Proposta: com `g.shmup`, o banner desce para a faixa de baixo (acima do retrato do HUD) ou começa com a montaria em `top + 0.7 ×
  (bottom − top)` até o banner sair.   Dono sugerido: estetica

### QI5-04: voo: a placa de comandos fala o nome da ação e mostra setas para quem joga com WASD ou toque (reincidente QI3-08/QI4-08, parte do voo)
- Lente: PLAY (instrução certa para o aparelho em uso)   Camada MDA: estética
- Gravidade: S3   Alcance: todas as fases de voo   Custo estimado: P
- Evidência: `rodada-5/fases/capturas/stormflight/c3.jpg`: "↑ ↓ ← → VOAR / SEGURE ATACAR (TIRO) PARA ATIRAR / PEGAR / DEFENDER (GRITO):
  GRITO SÔNICO". O texto é fixo e passa por `tr(key)`, não por `say()`/`buttonize` (`shmup.ts:459-464`). As setas aparecem até para o P1 em
  WASD e no toque. O tamanho é `'18px'` fixo, e o "Tamanho do texto" não chega a ela (as placas usam `textPx`, R4-09). A placa some sozinha
  depois de 5,2 s (`:473`) e não volta.
  O lugar novo, no canto de cima à esquerda, longe dos inimigos e do retrato, ficou bom (`:467-470`).
- Por quê: no voo não dá para tirar os olhos da tela para procurar "ATACAR (TIRO)" no teclado. A placa precisa dizer a tecla.
- Proposta: `say()` no texto (como na placa do passe do coop, `buttons.ts`), com "mover" no lugar de "↑ ↓ ← →" quando o aparelho não é
  `kb-right`, e `textPx(18)`.   Dono sugerido: estetica

### QI5-05: chefes: fala do Xamã dentro da janela "MARÉ BAIXA: ATAQUE AGORA!" e "BARRA 1/9" sobre uma barra de 3 partes (reincidente QI3-06/QI3-11/QI4-07)
- Lente: Lemarchand (texto para ler competindo com aviso de reflexo) / PLAY (progresso legível)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: chefes com falas em `beats.ts`; luta final   Custo estimado: P
- Evidência:
  - `rodada-5/fases/capturas/sharkking/c3.jpg`: o balão de 3 linhas "NÃO ESCUTES NADA DO QUE ELE DISSER…" aparece junto com a faixa
    amarela do ataque. `updateBeats` só segura a fala durante `bossWarnUntil`, a entrada do chefe (`GameScene.ts`, em `updateBeats`,
    `if (time < this.bossWarnUntil) return`), e não durante a janela vulnerável.
  - `rodada-5/fases/capturas/finale/c1.jpg`: "XAMÃ HEX · BARRA 1/9 · ILHAS DA MARÉ" sobre a barra com marcas I/II/III
    (`shamanboss.ts:31`). A captura é igual à da rodada 4.
- Por quê: a janela de ataque é o momento mais importante do chefe (P2), e a pista do Xamã (P4) se perde nela.
- Proposta: em `updateBeats`, não soltar falas `x`/`s` enquanto houver faixa de chefe ou chefe vulnerável. No final, "MUNDO 1/9 · ILHAS DA
  MARÉ".   Dono sugerido: dinamica

### QI5-06: COMO JOGAR não ensina RESERVA nem PIQUE (reincidente QI4-06)
- Lente: PLAY (toda ação é explicada antes de ser cobrada)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: modo história e coop (no coop, o passe é a tecla de RESERVA)   Custo estimado: P
- Evidência: `rodada-5/capturas/telas/howto_paisagem.jpg`: 6 ações por teclado (`HowToScene.ts:114-121`), sem RESERVA (R, ",", SELECT) e
  sem PIQUE (SHIFT). A linha "Também:" (`HowToScene.ts:197`) também não fala delas. A única pista é o rótulo de 13 px sob a caixa do HUD
  (`Hud.ts:142-145`).
- Por quê: a reserva é um dos sistemas do P1, e no coop é o passe (C1). Do jeito que está, o jogador só aprende pelo HUD, no meio da ação.
- Proposta: uma 7ª linha "Reserva" na legenda e "Pique: SHIFT" na linha "Também:".   Dono sugerido: estetica

### QI5-07: coop: plaquinha de nome branca sobre creme ("PICO E BOLOTA") e sobre verde-claro (TROLL) (reincidente QI3-03/QI4-03)
- Lente: PLAY (quem fala precisa ser legível) / Game Accessibility (contraste ≥ 4,5:1, PLANO §6)   Camada MDA: estética
- Gravidade: S3   Alcance: toda fala `'both'` e toda fala do troll no coop   Custo estimado: P
- Evidência: o nome ainda sai com `color: '#ffffff'` (`speech.ts:50`) sobre a cor da placa (`:55`). A dupla passa `0xfff7dc`
  (`GameScene.ts:1030-1034`), o que dá cerca de 1,05:1. O troll passa `0x7fae5a` (`GameScene.ts:1028`), cerca de 2,5:1. Nas falas solo, que
  usam azul e roxo, o branco se lê bem (`fases/capturas/emberclouds/c3.jpg`, `wingsgate/c5.jpg`).
- Por quê: são as únicas falas do jogo em que não se lê quem está falando.
- Proposta: o `SpeechBubble` escolhe a cor do nome pela luminância da placa (`#1d1a2b` quando a placa é clara).   Dono sugerido: estetica

### QI5-08: pausa de uma fase coop: "SAIR PARA O MENU" leva para fora do coop (reincidente, resto do QI4-11)
- Lente: PLAY (a saída leva para onde se espera)   Camada MDA: estética
- Gravidade: S3   Alcance: os 4 capítulos do coop   Custo estimado: P
- Evidência: `const story = g.mode === 'story'` (`UIScene.ts:473`). Como o coop tem `mode === 'coop'` (`:65`, `:101`), ele cai em
  `'SAIR PARA O MENU'` → `menu {stage:'modes'}` (`:486`). A vitória do coop já volta ao mapa do coop. Em `coop_mapa_retrato.jpg` sobram
  cerca de 330 px vazios entre o título e os nós, e cerca de 300 px entre "8 VIDAS DA DUPLA" e os botões.
- Por quê: quem quer sair de um capítulo perde o mapa e a dupla, e precisa refazer modo → dupla → mapa (3 telas).
- Proposta: `coop ? 'SAIR PARA O MAPA' → g.scene.start('coop', { stage: 'map' })`. Em pé, descer os nós para o meio da área livre.   Dono sugerido: estetica

### QI5-09: sete telas até a fase para quem só continua o save (reincidente QI2-06/QI3-09/QI4-09)
- Lente: PLAY (entrar rápido no jogo; não repetir telas já vistas)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: toda sessão do modo história   Custo estimado: P
- Evidência: título (`menu_*`) → `menu_modos_*` → `slots_*` → `controls_*` → `howto_*` → `world_*` → `map_*`, todas no pacote.
  `SlotsScene.continue` vai sempre para `controls` (`SlotsScene.ts:231-238`).
- Por quê: o GDD §3 promete sessões curtas.
- Proposta: em `continue(n)`, se houver um só aparelho e o save tiver progresso, ir direto ao mapa da última área.   Dono sugerido: dinamica

### QI5-10: Mapa-múndi: o anel ainda risca "ILHAS DA MARÉ" (reincidente QI2-05/QI3-10/QI4-10)
- Lente: Lemarchand (o que chama o olho não pode tapar o que se quer ler)   Camada MDA: estética
- Gravidade: S3   Alcance: Mapa-múndi, deitado e em pé   Custo estimado: P
- Evidência: `rodada-5/capturas/telas/world_paisagem.jpg` e `world_retrato.jpg`: o traço amarelo passa por cima da placa "ILHAS DA MARÉ",
  que fica ilegível. O anel tem depth 18 (`WorldScene.ts:184`). O nome tem depth 12, em `y + 66` (`WorldScene.ts:839`).
- Por quê: o nome mais importante da tela é o único que não se lê.
- Proposta: o nome da área escolhida vai para depth 19, ou o anel fica menor e centrado acima da placa.   Dono sugerido: estetica

### QI5-11: música nova: o texto das Configurações ainda diz "Trilha 8-bit", e no online a pausa acalma a música de uma partida que continua (novo)
- Lente: PLAY (a interface descreve o que o jogo faz; o estado do jogo é claro)   Camada MDA: estética
- Gravidade: S4   Alcance: Configurações › Áudio (todas as línguas); menu do online   Custo estimado: P
- Evidência:
  - `SettingsScene.ts:46`: "Trilha 8-bit: um tema para cada área, chefes e memórias." A trilha agora é um dueto de ocarina e violão em
    todas as músicas (`score.ts:2`). A frase está traduzida assim nos locales (por exemplo `i18n/locales/it.json`, chave da linha 2027).
  - `UIScene.ts:466-469`: no online, `openPause` não pausa a cena, mas chama `setMusicIntensity('calm')`, o arpejo baixinho da pausa
    (`music.ts:92`). A música diz "parado" enquanto o painel diz "A PARTIDA CONTINUA" e o amigo segue jogando.
- Por quê: são pequenos. O primeiro descreve errado o que se ouve. O segundo tira a única pista sonora de que o jogo segue rodando.
- Proposta: "Ocarina e violão: um tema para cada área, chefes e memórias." (com `tr` nas línguas). Com `g.net`, não chamar `'calm'`.   Dono sugerido: estetica

### QI5-12: polimento em lote (reincidente QI4-12, com casos novos)
- Lente: PLAY (consistência e polimento)   Camada MDA: estética
- Gravidade: S4   Alcance: Configurações, Mapa de fases, pausa, título, Empório, HUD   Custo estimado: P
- Evidência:
  - `settings_paisagem.jpg`: o "100%" do Tremor fica fora do painel (`SettingsScene.ts:311`, `cy + 30 * dot`).
  - `map_retrato.jpg`: o botão "DUNGEON · NV 1" está em inglês (`MapScene.ts:997`), e o painel ainda traz "◀ ▶ ESCOLHER · ENTER / A / TOQUE:
    ENTRAR · ESC: MUNDO" dentro da descrição, com o "◀" solto no fim da linha de cima (resto do QI4-08).
  - `pausa_paisagem.jpg`: o MENU da fase continua sem selo (`UIScene.ts:191`), e "REINICIAR FASE" age no primeiro toque (`UIScene.ts:485`).
  - Novo: o título chama a tela de "⚙ AJUSTES" (`MenuScene.ts:265`, `menu_paisagem.jpg`). A escolha de modo e a pausa chamam a mesma tela de
    "CONFIGURAÇÕES" (`MenuScene.ts:29`, `UIScene.ts:477`), e ela se abre com o título "CONFIGURAÇÕES".
  - Novo: `shop_retrato.jpg`: o cursor começa num item trancado ("OSSO TEIMOSO", `sel = 0`, `ShopScene.ts:113`), e o COMPRAR continua amarelo
    e aceso para item trancado ou já comprado (`ShopScene.ts:261`, `:300`). A dona responde ("Ainda não chegou…", `:367-370`), mas o botão
    promete uma compra que não acontece.
  - Novo: na história, o indicador de cenários mantém o ponto grande no meio (`Hud.ts:111-118`, "o do meio é o central", que é uma ideia do
    Versus). O cenário atual é só um quadradinho cheio e menor que o aro vazio do meio
    (`fases/capturas/stormflight/c3.jpg`, `p_vila/c0_entrada.jpg`).
- Por quê: são pequenos, mas juntos deixam os menus menos cuidados que as fases (P5).
- Proposta: valor do controle deslizante ao lado do rótulo. "MASMORRA · NV 1" via `tr`. Selo "ESC" no MENU. REINICIAR pede um segundo toque.
  Um nome só ("CONFIGURAÇÕES"). No Empório, o cursor começa no primeiro item comprável, e o COMPRAR fica apagado quando não dá para
  comprar. Na história (`mode !== 'versus'`), todos os pontos com o mesmo tamanho.   Dono sugerido: estetica

---

## O que está bom (não estragar)

1. **HUD solo da R4-01** (`rodada-5/capturas/telas/pausa_paisagem.jpg`, `fases/capturas/sharkking/c3.jpg`): "OSSIAN" pequeno, vidas junto
   do disco e RESERVA no mesmo bloco, longe da ação. No voo, o retrato compacto fica no canto de baixo (`stormflight/c3.jpg`).
2. **Tela da dupla do coop em pé** (`coop_dupla_retrato.jpg`): setas dentro de cada cartão, aparelho em 2 linhas e os quatro botões com
   selo (X, T, ESC, ENTER). É o QI4-05 resolvido do jeito certo.
3. **Placa de comandos do voo no canto de cima à esquerda, sumindo com o chefe** (`shmup.ts:467-470`): saiu do meio da tela e do caminho
   das ondas. Falta só o texto (QI5-04).
4. **A música acompanha a pausa e as conversas** (`UIScene.ts:469`/`:576`, `setMusicIntensity('calm'/'normal')`, e `GameScene.ts:1256`):
   abrir o menu deixa só o arpejo do violão. É uma confirmação sonora de que o jogo parou. Volume e música também se ajustam direto no
   título (V e M, `menu_paisagem.jpg`).
5. **Empório em ondas** (`shop_retrato.jpg`): cadeado, "CHEGA DEPOIS DE N REIS" dentro da carta e preço apagado. Dá para entender sem
   ler o painel.
