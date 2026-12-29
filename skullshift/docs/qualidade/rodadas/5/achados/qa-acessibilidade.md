# Rodada 5: achados de acessibilidade (qa-acessibilidade)

Lente: Game Accessibility Guidelines (básico e intermediário). Evidência: o pacote `validacao/qualidade/rodada-5/`
(coleta no commit 13c8d8c: `capturas/telas/`, `fases/capturas/`, `fases/dossie/`) e o código atual em `src/`, com a
música nova (`game/score.ts`, `game/themes/`) e o voo refeito (`game/flight/`). Os robôs da rodada 5 ainda rodam:
os números de morte são **parciais** (`robos/rel_*.json`, as 11 primeiras fases, 3 perfis). Não rodei o jogo.

## O que mudou desde a rodada 4 (não repetir)

- **Resolvido (A11Y4-03, parte dos lutadores)**: anel, aura, escudo e etiqueta saem na cor real do jogador
  (`Fighter.ts:1036-1052` chama `markerTextures`/`tagTexture` com `color`; `coopart.ts:303-351` gera `_<hex>`, com
  `EXTRA_TONES` à mão para o laranja do daltonismo, `coopart.ts:50`). Fica a parte do coop e do menu (A11Y5-05).
- **Resolvido em parte (A11Y4-02, R4-09)**: placas `textPx(14)` (`level.ts:4876`) e lembranças `textPx(25, 1.25)`
  (`GameScene.ts:1915`). A placa obrigatória do `coop_2` c2 agora cresce. Fica o resto (A11Y5-03).
- **Novo e bom: o voo refeito respeita as opções.** Clarão do chefe e do relâmpago só com `flashes`
  (`flight/boss.ts:336`, `:598`; `flight/scenery.ts:166`), montaria ferida branca só com `flashes` (`flight/mount.ts:195`),
  chuva e balanço com `motionFx` (`flight/scenery.ts:79-80`, `:229`, `:280`), tremor pelo controle deslizante
  (filtro de `settings.ts:191-197`). A dica ganhou placa escura no canto (`shmup.ts:463-470`,
  `fases/capturas/stormflight/c2.jpg`) e não cobre mais o título (`c0_entrada.jpg`).
- **Novo e bom: avisos do chefe do voo em vários canais.** Bote com faixa, "!", tinta e som (`flight/boss.ts:473-481`,
  o comentário diz "aviso para quem não está olhando"); chuva com linha tracejada e gota que incha (`flight/beeboss.ts:160-168`);
  piso de 450 ms e +25% no Fácil (`flight/beeboss.ts:13`, `:32-34`). A morte do chefe troca a cor a cada 400 ms
  (`flight/boss.ts:588-590`), abaixo de 3 Hz.
- **Música nova (`score.ts`)**: a camada `tense`/`calm` segue o que já se vê (chefe, fuga, cena:
  `GameScene.ts:1256`), não carrega informação só pelo som, e o volume da música é separado (`settings.ts:22`, `:63`).
  Sem achado novo pela minha lente.

## O que existe hoje (SettingsScene / RemapScene)

- `SettingsScene.ts`: JOGO (velocidade do texto, comentários, contra-relógio, tremor), TELA, ÁUDIO, CONTROLES (toque
  duplo, tamanho e opacidade do toque, vibração), ACESSIBILIDADE (daltonismo, clarões, efeitos de movimento,
  transição simples: `:60-65`) e AJUDA (tamanho do texto, tiro automático: `:67-73`, **2 de 4 linhas usadas**).
- `RemapScene` + `remap.ts`: teclado (10 ações) e controle. Toque: não.
- `buttons.ts`: `say()`/`actionKey` trocam o nome do botão pela tecla em uso.
- Dificuldade: vidas no solo; no coop, vidas 12/8/4 e balão 10/8/6 s; no chefe do voo, aviso ×1,25 no Fácil.

---

### A11Y5-01: Faltam as duas assistências motoras (rede de segurança e escudo de osso); continua A11Y4-01
- Lente: GAG intermediário (ajuda motora, dificuldade ajustável) / Fluxo   Camada MDA: mecânica
- Gravidade: S2   Alcance: todas as fases da história e os chefes   Custo estimado: M
- Evidência:
  - Rodada 5 (parcial), `validacao/qualidade/rodada-5/robos/rel_*.json`, campo `lista`: 54 mortes nas 11 primeiras
    fases, **37 de água (69%)** e 17 de golpe. `shore` tem 5/3/2 mortes (agressivo/cauteloso/explorador), quase todas
    em x ≈ 1868 (`rel_cauteloso.json`, `shore.lista`). As feridas do R4-02 ficam em 0 nessas fases: a água não é alcançada.
  - `grep -rn "safetyNet\|boneShield" src/`: nada. `settings.ts` só tem `textSize` e `autoFire` como ajudas; a aba
    AJUDA tem 2 linhas livres (`SettingsScene.ts:67-73`).
  - As peças existem: sentido aranha em `GameScene.ts` (só `spider`), escudo-bolha do voo, bloco do Osso Teimoso em
    `killFighter`, e o voo já tem `warnMs` por dificuldade (`flight/beeboss.ts:32`), sem opção à parte.
- Por quê: P2 e Fluxo. Para quem joga com uma mão ou tem tremor, a única alavanca do solo segue sendo o número de vidas,
  e a água (salto de precisão) é a causa que mais mata.
- Proposta: a mesma do A11Y4-01. `safetyNet` (story): devolve à última borda segura na 1ª queda na água de cada
  checkpoint; `boneShield`: 1º golpe não mata, recarrega no checkpoint; 2 linhas na AJUDA. Opcional: com qualquer um
  ligado, `warnMs` do voo usa o fator do Fácil. **Nunca no coop online nem no versus** (lockstep). Aceite: com
  `safetyNet`, o agressivo em `shore`/`floodgates` ≤ 2 mortes; `settings.test.ts`: as chaves voltam a `false` com lixo.
  Dono sugerido: mecanica

### A11Y5-02: "Clarões na tela" ainda não filtra o Troll a 15 Hz, os raios do mapa nem a marca do chão dos chefes; continua A11Y4-04
- Lente: GAG básico (evitar e avisar sobre flashes)   Camada MDA: estética
- Gravidade: S3   Alcance: chefe do coop, mapa do mundo, chefes, casarão   Custo estimado: P
- Evidência:
  - `coopboss.ts:539-542`: `flashF % 4 < 2` → `setTintFill(0xffffff)` em 12 quadros por golpe (`:613`), branco
    cheio a 15 Hz num sprite grande. Sem mudança desde a R4.
  - `WorldScene.ts:814-830`: raio desenhado sem ler `flashes`. `boss.ts:495-498`: `warnMark` pisca vermelho a ~4 Hz
    (`duration: 120`, `yoyo`). `level.ts:4151-4156`: relâmpago do casarão (alfa 0,18, fraco mas fora do filtro).
  - Voo: `shmup.ts:280` deixa o inimigo branco por 60 ms a cada tiro que acerta, fora do filtro; com o tiro
    automático isso se repete várias vezes por segundo em vários sprites pequenos.
  - O voo novo mostra que a peça certa é `settings().flashes` (`flight/boss.ts:336`, `flight/mount.ts:195`), mas
    não há `flashesOn()` exportado e nenhum aviso de fotossensibilidade (`grep -ri "fotossens\|epilep" src/`: nada).
- Por quê: P5; fotossensibilidade é item básico das GAG. O voo refeito acertou; o resto do jogo ficou para trás.
- Proposta: `export const flashesOn = () => current.flashes`; com a opção desligada: troll com `setTint(0xffd0d0)`
  fixo, sem raio no mapa nem relâmpago no casarão, `warnMark` fixa com alfa 0,6, acerto do voo com `setTint(0xffd0d0)`.
  Uma linha de aviso na 1ª abertura. (Só apresentação: fora do hash do coop.)
  Dono sugerido: estetica

### A11Y5-03: "Tamanho do texto" ainda não chega à visual novel do coop, ao selo PASSA nem à dica do voo; resto do A11Y4-02
- Lente: GAG básico (texto legível)   Camada MDA: estética
- Gravidade: S3   Alcance: capítulos do coop, HUD do coop, 5 fases de voo   Custo estimado: P
- Evidência:
  - Visual novel do coop: `CoopScene.ts:625` (nome 26/38 px) e `:627` (fala 26/40 px) fixos; a da história escala
    (`StoryScene.ts:140`).
  - Selo "PASSA: R": `ui/coophud.ts:298`, 14 px deitado, fixo.
  - Dica do voo nova: `shmup.ts:467`, `fontSize: '18px'` fixo (`fases/capturas/plane/c3.jpg`).
  - `grep -rn textPx src/` fora dos testes: só `speech.ts`, `StoryScene.ts`, `level.ts`, `GameScene.ts`.
- Por quê: P4 e C1. A ajuda da opção promete "Falas e lembranças maiores" (`SettingsScene.ts:71`), e as falas do coop
  são as únicas que não crescem.
- Proposta: `CoopScene.ts:625/627` `textPx(P ? 38 : 26, 1.25)` e `textPx(P ? 40 : 26, 1.25)`;
  `coophud.ts:298` `textPx(this.portrait ? 22 : 14)`; `shmup.ts:467` `textPx(18, 1.25)` (a placa já é por `padding`).
  Aceite: a 100%, os mesmos px; a 150%, a dica do voo cabe à esquerda do indicador de cenários (x < 560).
  Dono sugerido: estetica

### A11Y5-04: O tempo das falas não lê "Velocidade do texto", na história nem no coop; continua A11Y4-05
- Lente: GAG básico (tempo de leitura)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todas as fases com falas e o coop   Custo estimado: P
- Evidência:
  - `GameScene.ts:1857`: `Math.max(2800, text.length * 58)` fixo (e as outras contas da R4, que só mudaram de linha).
  - Coop: `coopscene.ts:774` `this.host.speak(who, text, 1400)` fixo.
  - `capturas/telas/settings_paisagem.jpg`: a opção diz "Quão rápido as falas da história aparecem", mas `textSpeed`
    só vale na visual novel (`typeDelay`, `StoryScene.ts:14`).
- Por quê: P4 (10 anos ou mais) e C1 (atenção dividida no sofá).
- Proposta: `readMs(len, perChar, min)` em `settings.ts` (fator 1,6 / 1 / 0,85) nas contas fixas; no coop, só no
  tempo do balão do host (apresentação), não no `beatBusy`; online, fator 1.
  Dono sugerido: mecanica

### A11Y5-05: No coop, o daltonismo ainda não chega ao HUD, à Bolota nem à meia-lua do troll; o menu diz "P2 = vermelho"; resto do A11Y4-03
- Lente: GAG básico (não depender só de cor) / consistência   Camada MDA: estética
- Gravidade: S3   Alcance: coop (P2), menu de modos   Custo estimado: P
- Evidência:
  - `ui/coophud.ts:140`: `KNOT` com os tons fixos de `PLAYER_TONES` (laço do balão). `coopart.ts:33-37`:
    `BOLOTA_PALETTE` pinta o gorro de vermelho fixo. As meias-luas do troll seguem com tons fixos e dizem **só pela cor**
    quem ele vigia (sem número).
  - `capturas/telas/menu_modos_paisagem.jpg` e `MenuScene.ts:380`: "P1 = azul · P2 = vermelho" fixo, mesmo com a opção.
  - Os lutadores já fazem o certo (`Fighter.ts:1040`, `markerTextures`): o coop ficou com a metade antiga.
- Por quê: P2 e C1. Com a opção ligada, o P2 é laranja no corpo e vermelho no HUD e na Bolota.
- Proposta: `KNOT[1]` e `BOLOTA_PALETTE` via `tonesFor(PLAYER_TINT[1])` (`coopart.ts:304`), com chave `_<hex>` como
  em `markerTextures`; um "1"/"2" na ponta da meia-lua (o `glyph` de `coopart.ts` já existe); o menu usa o nome da cor
  real (`tr(PLAYER_TINT[1] === 0xff9f1c ? 'laranja' : 'vermelho')`). Aceite: captura do coop com daltonismo, P2 laranja
  no corpo, no laço e no gorro.
  Dono sugerido: estetica

### A11Y5-06: No coop deitado, PASSA e AGACHAR ficam abaixo de 44 px CSS, e GRANDE é só +15%; continua A11Y4-07
- Lente: GAG básico (alvos de toque grandes)   Camada MDA: mecânica
- Gravidade: S3   Alcance: celular deitado no coop (e todos os layouts no GRANDE)   Custo estimado: P
- Evidência: `touch.ts:90` (`crouch` raio 28) e `:96` (`pass` raio 32) no `LANDSCAPE_COOP`; num 844×390 (fator ~0,66),
  PASSA ~42 px CSS, AGACHAR ~37 px. `touch.ts:233`: `[0.82, 1, 1.15][touchSize]`. `RemapScene` não tem toque.
  PASSA segue obrigatório no caixote do `coop_2` c2 (`coopLevels.ts:168`).
- Por quê: autonomia motora (uma mão, tremor, canhotos); C3 ("sem trava").
- Proposta: no coop, raio mínimo 34 antes da escala; GRANDE = 1,3 (o `fitRadii` já evita sobreposição). Aceite: teste
  do layout com distância entre centros ≥ r1 + r2 + 6 também no GRANDE.
  Dono sugerido: mecanica

### A11Y5-07: Nome do HUD na cor do jogador abaixo de 4,5:1 (agora também "OSSIAN" no voo) e o "acabando" do anel do balão quase invisível; continua A11Y4-06
- Lente: GAG básico (contraste)   Camada MDA: estética
- Gravidade: S3   Alcance: HUD da história (solo e voo), versus; anel do balão do coop   Custo estimado: P
- Evidência:
  - `Hud.ts:96`: `color: '#' + p.color…` com contorno `#10223a` (azul 4,27:1, vermelho 4,02:1, fórmula WCAG). Nas
    capturas do voo novo, "OSSIAN" azul sobre o disco azul e o céu (`fases/capturas/plane/c3.jpg`,
    `fases/capturas/stormflight/c2.jpg`, canto de baixo à esquerda).
  - `ui/coophud.ts:138`: `RING_OFF = 0x445566` (2,09:1 contra o contorno); nos últimos 2 s o anel pisca entre essa cor
    e a do jogador (`:419`).
- Por quê: P2 (ler num relance) e C3 (o anel é o que diz "levante a dupla agora").
- Proposta: `PLAYER_TEXT = ['#5aa8ff', '#ff7a6a']` (laranja `#ffb44d` com daltonismo) só para texto em `Hud.ts:96`;
  `RING_OFF = 0x8a98a8`. Disco, sprite e marcador não mudam.
  Dono sugerido: estetica

### A11Y5-08: Dica do voo refeita, mas com setas fixas e "segure ATACAR" mesmo com o tiro automático; continua A11Y4-09
- Lente: GAG básico (remapear, instrução correta)   Camada MDA: estética
- Gravidade: S4   Alcance: 5 fases de voo   Custo estimado: P
- Evidência: `shmup.ts:460-461`, texto fixo "↑ ↓ ← → voar · segure ATACAR (TIRO) para atirar · PEGAR / DEFENDER
  (GRITO)", fora de `say()`/`actionKey`, sem ler `settings().autoFire` (que o tiro lê em `shmup.ts:240`). Visto em
  `fases/capturas/stormflight/c2.jpg` e `fases/capturas/plane/c3.jpg`. No toque, o botão segue "TIRO" com o
  automático ligado (`touch.ts:295`).
- Proposta: com `autoFire`, a linha vira "tiro automático"; as teclas passam por `actionKey` (como o selo PASSA,
  `ui/coophud.ts:56`).
  Dono sugerido: mecanica

### A11Y5-09: Menu de modos com teclas fixas na ajuda; continua A11Y4-08
- Lente: GAG básico (instrução correta, remapear)   Camada MDA: estética
- Gravidade: S4   Alcance: menu de modos   Custo estimado: P
- Evidência: `capturas/telas/menu_modos_paisagem.jpg` e `MenuScene.ts:381`: "DEFESA no botão (Q, K, B)" escrito à mão
  (e copiado em 13 idiomas, `i18n/locales/*.json`). Quem trocou a DEFESA lê a tecla errada. O texto escuro fica direto
  sobre grama e água, sem placa.
- Proposta: `trf('DEFESA no botão ({0}, {1}, {2})', actionKey('kb-left','guard'), actionKey('kb-right','guard'), actionKey('pad0','guard'))`
  e `textPx(19, 1.25)`.
  Dono sugerido: estetica

### A11Y5-10: "Como jogar": teclas só por cor e sem RESERVA/PASSE; continua A11Y4-10
- Lente: GAG básico (não depender só de cor)   Camada MDA: estética
- Gravidade: S4   Alcance: Como jogar (teclado)   Custo estimado: P
- Evidência: `capturas/telas/howto_paisagem.jpg`; `HowToScene.ts:127-131` desenha retângulos coloridos sem letra;
  a lista `rows` (`:112`) não tem a reserva/passe.
- Proposta: a letra dentro de cada tecla e a linha "Reserva / passe" (R, `,`).
  Dono sugerido: estetica

### A11Y5-11: O valor do controle deslizante ainda sai do painel; continua A11Y4-11
- Lente: PLAY (usabilidade)   Camada MDA: estética
- Gravidade: S4   Alcance: Configurações deitado   Custo estimado: P
- Evidência: `capturas/telas/settings_paisagem.jpg` (rodada 5): o "100%" do Tremor da tela fica sobre a borda de
  baixo do painel (y ≈ 580). `SettingsScene.ts:274` (`rowH - 32`) e `:311` (`cy + 30`).
- Proposta: na linha compacta, o valor à direita do título (`x = pw - 30`, origem `(1, 0)`).
  Dono sugerido: estetica

---

## O que está bom (não estragar)

1. **O voo refeito é o modelo de como ler as opções**: `flashes`, `motionFx` e o tremor em todos os efeitos novos
   (`flight/boss.ts:336`, `:598`; `flight/mount.ts:195`; `flight/scenery.ts:79-80`, `:166`, `:229`). Copiar esse padrão
   no A11Y5-02.
2. **Avisos do chefe do voo em três canais** (forma, cor e som) com piso de 450 ms e mais tempo no Fácil
   (`flight/beeboss.ts:13`, `:32-34`; `flight/boss.ts:473-481`). Não baixar o `MIN_WARN`.
3. **A cor real do jogador nos marcadores**: `markerTextures`/`tagTexture`/`tonesFor` (`coopart.ts:303-351`) resolveram a
   regressão da R4 sem perder o número do escudo. Usar a mesma peça no coop (A11Y5-05).
4. **"Tamanho do texto" nas placas e lembranças** (`level.ts:4876`, `GameScene.ts:1915`): a placa obrigatória do coop
   cresce. Ponto único `textPx` (`settings.ts:175`): as próximas correções devem usá-lo.
5. **O coop é generoso por padrão** (balão 10/8/6 s, 12 vidas no Fácil, `chargeH` 160) e a música nova não esconde
   informação só no som (camadas seguem o que se vê, `GameScene.ts:1256`).
