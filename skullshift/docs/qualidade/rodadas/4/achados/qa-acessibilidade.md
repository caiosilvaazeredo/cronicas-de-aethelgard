# Rodada 4: achados de acessibilidade (qa-acessibilidade)

Lente: Game Accessibility Guidelines (básico e intermediário). Evidência: o pacote `validacao/qualidade/rodada-4/`
(coleta no commit 0091dcb: `capturas/telas/`, `fases/`) e o código **atual** em `src/` (árvore de trabalho com o
coop v1.2 e a arte rodada 3: etiquetas/anel/aura em pixel, HUD em pixel, `chargeH` 160, `coop_2` c2 com vão de 10).
Os robôs da rodada 4 ainda não estavam prontos: os números de morte vêm da rodada 3 (`validacao/qualidade/rodada-3/robos/`),
e as fases que eles mostraram não mudaram nesse ponto. Não rodei o jogo.

## O que mudou desde a rodada 3 (não repetir)

- **Resolvido (A11Y3-01, R3-01)**: botão PASSA no toque só no coop, deitado e em pé (`touch.ts:94-96`, `:110`,
  `controls.ts:233`), selo "PASSA: R" sob o retrato (`coophud.ts:49-53`, `:282-295`) e o aviso de reanimar lê a troca
  de botões (`coophud.ts:46`, `actionKey` em `buttons.ts:46`).
- **Resolvido (A11Y3-02)**: a placa da fase 1 diz onde está a tecla (`coopLevels.ts:59`); `remap.ts` diz "Reserva / passe".
- **Resolvido em parte (A11Y3-08, R3-07)**: os textos do HUD do coop são creme com contorno (`coophud.ts` `HUD_TEXT`).
  Fica o resto (A11Y4-06).
- **Novo e bom**: o anel do balão desvia dos balões de fala abertos (`coophud.ts:99-126`, `speechRects :337-347`).
  O pulso do disco do retrato agora troca de quadro a cada 650 ms (`Hud.ts:73-74`): ~0,8 Hz, sem risco de clarão.

## O que existe hoje (SettingsScene / RemapScene)

- `SettingsScene.ts`: abas JOGO (velocidade do texto, comentários, contra-relógio, tremor), TELA, ÁUDIO, CONTROLES
  (toque duplo, tamanho e opacidade do toque, vibração), ACESSIBILIDADE (daltonismo, clarões, efeitos de movimento,
  transição simples) e AJUDA (tamanho do texto, tiro automático: `:67-73`, **2 de 4 linhas usadas**).
- `RemapScene` + `remap.ts`: teclado (10 ações, com "Reserva / passe") e controle. Toque: não.
- `buttons.ts`: `say()`/`buttonize` troca PULAR/ATACAR/DEFESA/PEGAR (e agora RESERVA) pela tecla em uso, só na
  história com 1 jogador (`GameScene.ts:501`).
- Dificuldade: só muda vidas (solo); no coop, vidas 12/8/4 e balão 10/8/6 s.

---

### A11Y4-01: Faltam as duas assistências motoras (rede de segurança e escudo de osso); continua A11Y3-03
- Lente: GAG intermediário (ajuda motora, dificuldade ajustável) / Fluxo   Camada MDA: mecânica
- Gravidade: S2   Alcance: todas as fases da história e os chefes   Custo estimado: M
- Evidência:
  - Rodada 3, `validacao/qualidade/rodada-3/robos/rel_*.json` (`causas.causes`): 718 mortes, 339 de água e 31 de queda
    (52%). As fases com mais mortes são todas de água (`floodgates`, `chase`, `mangrove`, `sheeppen`, `reef`).
  - `safetyNet` e `boneShield` não existem: `grep` em `src/` não acha nada; `settings.ts:7-9` só tem `textSize` e
    `autoFire` como ajudas. A aba AJUDA continua com 2 linhas livres (`SettingsScene.ts:67-73`).
  - As peças estão prontas: o sentido aranha (`GameScene.ts:2788-2793`, só `spider`), a bolha do voo, agora em
    pixel (`shmup.ts` `bat_shield`, `makeMountFx`), e o bloco do Osso Teimoso em `killFighter`.
- Por quê: P2 e Fluxo. Para quem joga com uma mão ou tem tremor, a única alavanca do solo é o número de vidas (DIF3-04).
- Proposta: a mesma do A11Y3-03. `safetyNet` aceita o jogador em `updateSpiderSense` quando `mode === 'story'`;
  `boneShield` no `killFighter` (1º golpe não mata, recarrega no checkpoint); 2 linhas na AJUDA. **Nunca no coop
  online nem no versus** (lockstep). Aceite: com `safetyNet`, o agressivo em `floodgates`/`mangrove` ≤ 2 mortes;
  `settings.test.ts`: as duas chaves voltam a `false` com lixo.
  Dono sugerido: mecanica

### A11Y4-02: "Tamanho do texto" não chega às placas (14 px), às lembranças, à visual novel do coop nem ao selo PASSA; continua A11Y3-04
- Lente: GAG básico (texto legível)   Camada MDA: estética
- Gravidade: S2   Alcance: placas de todas as fases (história e coop), lembranças, capítulos do coop, HUD do coop   Custo estimado: P
- Evidência:
  - Placa: `level.ts:4865`, `fontSize: '14px'` fixo. No coop as placas ensinam passe, degrau, reanimar e a porta
    (`coopLevels.ts:52`, `:59`, `:68`, `:78`, `:88`, `:168`). Com o vão de 10 tiles do `coop_2` c2 (v1.2), a placa
    `:168` ("pare no caixote do meio e passe a forma") virou **a única saída**: quem não a lê fica preso.
  - Lembrança: `GameScene.ts:1869`, `'25px'` fixo, mas a ajuda da opção promete "Falas e lembranças maiores"
    (`SettingsScene.ts:71`).
  - Visual novel do coop: `CoopScene.ts:615` (nome 26/38 px) e `:617` (fala 26/40 px) fixos; a da história escala
    (`StoryScene.ts:140`).
  - Selo "PASSA: R" do coop: `coophud.ts:295`, 14 px deitado.
  - `textPx` só é usado em `speech.ts` e `StoryScene.ts` (grep em `src/`).
- Por quê: P4 e C1. O ensino do coop está nas placas; agora a placa do `coop_2` c2 é obrigatória.
- Proposta: `level.ts:4865` `textPx(14)`; `GameScene.ts:1869` `textPx(25, 1.25)`; `CoopScene.ts:615/617`
  `textPx(P ? 38 : 26, 1.25)` e `textPx(P ? 40 : 26, 1.25)`; `coophud.ts:295` `textPx(P ? 22 : 14)`. Aceite: a 100%,
  os mesmos px; a 150%, a placa de `coop_1` com 21 px sem cobrir o spawn.
  Dono sugerido: estetica

### A11Y4-03: As etiquetas e o anel em pixel ignoram "Cores para daltonismo" (regressão da arte rodada 3), e o coop continua com tons fixos
- Lente: GAG básico (não depender só de cor) / consistência   Camada MDA: estética
- Gravidade: S3   Alcance: versus, história com 2 jogadores, coop (P2)   Custo estimado: P
- Evidência:
  - **Novo na árvore de trabalho**: `Fighter.ts:1005-1020` troca a elipse e a pílula, que antes eram pintadas com
    `color` (laranja com o daltonismo), por texturas prontas: `ring_p${n}` (`:1011`), `coop_mark_p${n}` (`:1013`) e
    `tagTexture` (`:1019`). As três são desenhadas com `PLAYER_TONES` fixos (`coopart.ts:42-45`, vermelho do P2), e o
    `n` vem de `PLAYER_TINT.indexOf(color)`. Com a opção ligada, o P2 fica com **aura laranja** (`:1009`, ainda
    `setTint(color)`) e **anel e etiqueta vermelhos**. O mesmo no replay da vitória (`GameScene.ts:5010`).
  - Antes da arte rodada 3, o anel e a etiqueta seguiam a opção (o `git diff` de `Fighter.ts` mostra
    `setStrokeStyle(3, color, …)` e `fillStyle(color, …)`).
  - O coop continua como na rodada 3 (A11Y3-07): `KNOT` do HUD (`coophud.ts:137-140`), `BOLOTA_PALETTE`
    (`coopart.ts:33`) e as meias-luas do troll (`coopart.ts:456`) fixos, e a meia-lua diz **só pela cor** quem o troll vigia.
  - `MenuScene.ts:369`: "P1 = azul · P2 = vermelho" fixo, mesmo com a opção ligada.
- Por quê: P2 e C1. A opção existe para separar os dois jogadores; hoje ela troca só metade do jogador.
- Proposta: `PLAYER_TONES[1]` vira uma função `playerTones(n)` que devolve laranja (`0xffc070, 0xff9f1c, 0xb86a10`)
  com o daltonismo; as chaves do P2 ganham sufixo `_cb` (`ring_p2_cb`, `tag_p2_cb`, `coop_mark_p2_cb`, `aura_p2_cb`);
  `KNOT[1]` vem da mesma função; um "1"/"2" na ponta da meia-lua (o `glyph` de `coopart.ts:172` já existe); a frase do
  menu usa `tr(colorName(1))`. Aceite: captura do versus com daltonismo, P2 com aura, anel e etiqueta da mesma cor.
  Dono sugerido: estetica

### A11Y4-04: "Clarões na tela" não filtra o Troll piscando branco a 15 Hz nem os relâmpagos; continua A11Y3-05
- Lente: GAG básico (evitar e avisar sobre flashes)   Camada MDA: estética
- Gravidade: S3   Alcance: chefe do coop, casarão, mapa do mundo, chefes   Custo estimado: P
- Evidência:
  - `coopboss.ts:539-542`: `flashF % 4 < 2` → `setTintFill(0xffffff)` em 12 quadros a cada golpe (`:613`), ou seja,
    branco cheio a 15 Hz num sprite grande, e com dois jogadores batendo se repete várias vezes por segundo.
  - `settings.ts:59` (`flashes: true`) só filtra `Camera.flash`; não há `flashesOn()` exportado.
  - Fora do filtro: relâmpago do casarão (`level.ts:4146`, retângulo inteiro), raios do mapa
    (`WorldScene.ts:814-826`), `warnMark` piscando (`boss.ts:495`). Nenhum aviso de fotossensibilidade (grep
    "fotossens"/"epilep": nada).
- Por quê: P5; fotossensibilidade é item básico das GAG.
- Proposta: a do A11Y3-05: `export const flashesOn = () => current.flashes`; com a opção desligada, o troll ganha
  `setTint(0xffd0d0)` fixo nos 12 quadros, sem relâmpago nem raio, `warnMark` fixa com alfa 0,6; uma linha de aviso na
  1ª abertura. (Só apresentação: fora do hash do coop.)
  Dono sugerido: estetica

### A11Y4-05: O tempo das falas não lê "Velocidade do texto", na história nem no coop; continua A11Y3-06
- Lente: GAG básico (tempo de leitura)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todas as fases com falas e o coop   Custo estimado: P
- Evidência:
  - História: contas fixas em `GameScene.ts:1825` (58 ms/letra), `:3226`, `:3366` (55), `:3411`, `:3475`, `:4085` (60).
  - Coop: `coopscene.ts:692` (`90 + 3 × letras` quadros, 1,5 s + 50 ms/letra) e `:722` (comentário com 1400 ms fixos).
  - A ajuda da opção diz "Quão rápido as falas da história aparecem" (`capturas/telas/settings_paisagem.jpg`), mas
    `textSpeed` só vale na visual novel.
- Por quê: P4 (público de 10 anos ou mais) e C1 (atenção dividida no sofá).
- Proposta: `readMs(len, perChar, min)` em `settings.ts` (fator 1,6 / 1 / 0,85) nas 6 contas; no coop, o fator só no
  tempo do balão do host (apresentação), não no `beatBusy`; online, fator 1.
  Dono sugerido: mecanica

### A11Y4-06: Nome do HUD na cor do jogador abaixo de 4,5:1 e o "acabando" do anel do balão quase invisível; resto do A11Y3-08
- Lente: GAG básico (contraste)   Camada MDA: estética
- Gravidade: S3   Alcance: HUD da história e do versus; anel do balão do coop   Custo estimado: P
- Evidência:
  - `Hud.ts:80-86`: o nome usa `p.color` com contorno `#10223a` (azul 4,27:1, vermelho 4,02:1, pela fórmula WCAG).
    `capturas/telas/pausa_paisagem.jpg`: "PLAYER 1" azul-escuro sobre o disco azul.
  - `coophud.ts:135`: `RING_OFF = 0x445566` (2,09:1 contra o contorno); nos últimos 2 s o anel pisca entre essa cor
    e a do jogador (`:416`), justo quando o aviso importa.
- Por quê: P2 (ler num relance) e C3 (o anel é o que diz "levante a dupla agora").
- Proposta: `PLAYER_TEXT = ['#5aa8ff', '#ff7a6a']` (laranja `#ffb44d` com daltonismo) só para texto, em `Hud.ts:84`;
  `RING_OFF = 0x8a98a8`. Disco, sprite e marcador não mudam.
  Dono sugerido: estetica

### A11Y4-07: No coop deitado, PASSA e AGACHAR ficam abaixo de 44 px CSS, e GRANDE é só +15%; continua A11Y3-09
- Lente: GAG básico (alvos de toque grandes)   Camada MDA: mecânica
- Gravidade: S3   Alcance: celular deitado no coop (e todos os layouts no GRANDE)   Custo estimado: P
- Evidência:
  - `touch.ts:87-96` (`LANDSCAPE_COOP`): `crouch` raio 28, `guard` 32, `pass` 32. Num 844×390 (fator ~0,66), PASSA
    tem ~42 px CSS e AGACHAR ~37 px. PASSA é a mecânica central e, com o vão de 10 tiles do `coop_2` c2
    (`coopLevels.ts:168`), passou a ser obrigatório num caixote no meio da água.
  - `touch.ts:233`: `[0.82, 1, 1.15][touchSize]`. `RemapScene` não tem toque nem espelhamento.
- Por quê: autonomia motora (uma mão, tremor, canhotos); C3 ("sem trava").
- Proposta: no coop, raio mínimo de 34 antes da escala (PASSA 34, AGACHAR 34); GRANDE = 1,3 (o `fitRadii` de
  `:236` e `:246` já evita sobreposição e borda). Aceite: teste do layout com topo ≥ 520 e distância entre centros
  ≥ r1 + r2 + 6 também no GRANDE.
  Dono sugerido: mecanica

### A11Y4-08: Menu de modos com teclas fixas e cor fixa na ajuda
- Lente: GAG básico (instrução correta, remapear)   Camada MDA: estética
- Gravidade: S4   Alcance: menu de modos (captura nova da rodada 4)   Custo estimado: P
- Evidência: `capturas/telas/menu_modos_paisagem.jpg` e `MenuScene.ts:368-370`: "DEFESA no botão (Q, K, B)" com
  as teclas padrão escritas à mão (quem trocou a DEFESA lê a tecla errada) e "P2 = vermelho" (ver A11Y4-03).
  O texto tem 19 px num bloco de 3 linhas, e `textPx` não vale aqui.
- Proposta: passar por `actionKey('kb-left', 'guard')` / `actionKey('kb-right', 'guard')` / `actionKey('pad0', 'guard')`
  e `textPx(19, 1.25)`.
  Dono sugerido: estetica

### A11Y4-09: Dica do voo com setas fixas e "segure ATACAR" mesmo com o tiro automático; continua A11Y3-10
- Lente: GAG básico (remapear, instrução correta)   Camada MDA: estética
- Gravidade: S4   Alcance: 5 fases de voo   Custo estimado: P
- Evidência: `shmup.ts:763-764`, texto fixo "↑ ↓ ← → voar · segure ATACAR (ou TIRO) para atirar", fora de `say()`,
  e sem ler `settings().autoFire`.
- Proposta: com `autoFire`, "tiro automático" no lugar do "segure ATACAR"; o texto passa por `say()`.
  Dono sugerido: mecanica

### A11Y4-10: "Como jogar": teclas só por cor e sem RESERVA/PASSE; continua A11Y3-11
- Lente: GAG básico (não depender só de cor)   Camada MDA: estética
- Gravidade: S4   Alcance: Como jogar (teclado)   Custo estimado: P
- Evidência: `capturas/telas/howto_paisagem.jpg`; `HowToScene.ts:127-131` desenha retângulos coloridos sem letra;
  a lista `rows` (`:112`) não tem a reserva/passe.
- Proposta: a letra dentro de cada tecla e a linha "Reserva / passe" (R, `,`).
  Dono sugerido: estetica

### A11Y4-11: O valor do controle deslizante ainda sai do painel; continua A11Y3-12
- Lente: PLAY (usabilidade)   Camada MDA: estética
- Gravidade: S4   Alcance: Configurações deitado   Custo estimado: P
- Evidência: `capturas/telas/settings_paisagem.jpg` (rodada 4): o "100%" do Tremor da tela fica sobre a borda de
  baixo do painel (y ≈ 580). `SettingsScene.ts:274` (`rowH - 32`) e `:311` (`cy + 30`).
- Proposta: na linha compacta, o valor à direita do título (`x = pw - 30`, origem `(1, 0)`).
  Dono sugerido: estetica

---

## O que está bom (não estragar)

1. **O passe no toque e na tela entrou do jeito certo**: o PASSA existe só no coop, longe do ATQ e do PEGA
   (`touch.ts:94-96`), e o selo "PASSA: R" e o "SEGURE {tecla}" leem a troca de botões pelo mesmo `actionKey`
   (`buttons.ts:46`, `coophud.ts:46-53`). Para o A11Y4-08, use essa peça.
2. **O anel do balão desvia dos balões de fala** (`coophud.ts:99-126`): aviso e fala não se cobrem mais.
3. **Os avisos do coop não dependem só de cor**: o marcador tem número, "SEGURE F" e "Esperando Bolota" escrevem
   o nome, e o anel mostra o tempo pela forma. A arte em pixel nova manteve o número do escudo (`coopart.ts:202`).
4. **O coop é generoso por padrão**: balão para reanimar de 10/8/6 s, 12 vidas no Fácil, e a investida do troll mais
   baixa (`coopboss.ts:60`, `chargeH` 160) deixa o pulo duplo passar com mais folga. Não tirar isso.
5. **Ponto único para texto e câmera**: `textScale`/`textPx` (`settings.ts:175`) e o filtro de câmera
   (`settings.ts:191-197`). As correções (A11Y4-02, A11Y4-04) devem usar essas peças, sem espalhar condições.
