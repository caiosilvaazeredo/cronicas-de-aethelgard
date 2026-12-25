# Rodada 2 — achados de acessibilidade (qa-acessibilidade)

Lente: Game Accessibility Guidelines (básico e intermediário). Evidência: pacote
`validacao/qualidade/rodada-2/` (capturas, `sensacao.json`, `robos/rel_*.json`) e código em `src/`.
O jogo não foi rodado.

## O que mudou desde a rodada 1 (não repetir)

- **Resolvido A11Y-03 (R1-11)**: "TROCAR BOTÕES" aparece inteiro e fora do painel em pé
  (`capturas/telas/settings_retrato.jpg`; `SettingsScene.ts:235` desconta 480).
- **Resolvido A11Y-06 (R1-01)**: coyote 100 ms e buffer 120 ms (`sensacao.json` → `"COYOTE_MS = 100;"`, `"BUFFER_MS = 120;"`).
- **Novo e bom (R1-02)**: golpe inimigo com som grave e brilho (`Fighter.ts:835-845`).
- Continuam abertos (com linhas conferidas de novo): A11Y-01, A11Y-02 (agora com proposta mínima), A11Y-04,
  A11Y-05, A11Y-07, A11Y-08, A11Y-09 e A11Y-10 da rodada 1. Abaixo eles têm nova numeração.

## O que existe hoje (SettingsScene / RemapScene)

- `SettingsScene.ts:22-67`: JOGO (velocidade do texto, comentários, contra-relógio, tremor), TELA (tela cheia,
  resolução, alta resolução, brilho), ÁUDIO (geral, efeitos, música), CONTROLES (correr com toque duplo,
  tamanho e opacidade do toque, vibração), ACESSIBILIDADE (daltonismo, clarões, efeitos de movimento,
  transição simples). Sem tamanho de texto e sem nenhuma assistência.
- `RemapScene.ts`: teclado e controle; toque não.
- Dificuldade: só no save novo (`progress.ts:172`), só muda vidas (`progress.ts:417-421`).

**Restrição de layout que vale para A11Y-01 e A11Y-02**: em pé, o vão do painel é
`free = 1920 - 480 - 530 - 30 = 880` (`SettingsScene.ts:229`, `:235`) e a linha tem piso de 200
(`:238`). Cinco linhas (1000) voltariam a cobrir "TROCAR BOTÕES". A aba ACESSIBILIDADE já tem 4.
Então as opções novas vão numa **6ª aba "AJUDA"**, com no máximo 4 linhas. Seis abas cabem sem mudar nada:
em pé são 2 linhas de 3 (`py` continua igual, `:229`); deitado a 6ª aba fica em y = 150 + 5×72 = 510
(`:111`), acima da dica de teclas (y 612).

---

### A11Y-01 — Texto pequeno demais e sem opção de tamanho (continua; proposta mínima)
- Lente: GAG básico (texto legível) / Lemarchand (atenção)   Camada MDA: estética
- Gravidade: S2   Alcance: balões de todas as fases, lembranças, visual novel, Diário   Custo estimado: M (mínimo: P+)
- Evidência:
  - balão de fala: corpo 17 px com `wordWrap: 300` e nome 15 px (`game/speech.ts:27`, `:46`). Num celular
    deitado (fator ~0,66) o corpo vira ~11 px. Captura: `fases/capturas/darkmine/c2.jpg`, 3 linhas de fala sobre
    o escuro.
  - Diário (tela nova no pacote): descrição de conquista 12 px, linha de mundo 13,5 px, dica 14 px
    (`JournalScene.ts:225`, `:131`, `:151`; `capturas/telas/journal_paisagem.jpg`).
  - `Settings` (`game/settings.ts:10-49`) continua sem nenhuma chave de tamanho de texto.
- Por quê: P2 e P4 (as pistas vêm em falas curtas). Fala que não dá para ler é pista perdida.
- Proposta (menor implementação que cabe numa rodada):
  1. `src/game/settings.ts`:
     - em `Settings`: `/** Tamanho do texto: 0 100% · 1 125% · 2 150% */ textSize: number;`
     - `DEFAULTS.textSize = 0`; `RANGES.textSize = [0, 2]` (o `clean()` já valida o resto)
     - dois ajudantes:
       ```ts
       export function textScale(): number { return [1, 1.25, 1.5][current.textSize] ?? 1; }
       export function textPx(base: number, max = 1.5): string { return `${Math.round(base * Math.min(textScale(), max))}px`; }
       ```
  2. `src/game/speech.ts`:
     - `:27`: `fontSize: textPx(17)` e `wordWrap: { width: Math.round(300 * textScale()) }`
     - `:46`: `fontSize: textPx(15)`
     - `:48-49`: a plaquinha passa a ter a altura do nome (`tag.height + 8` e `tag.height + 4`), no lugar de 26/22 fixos
     - Isso cobre os 9 usos de `SpeechBubble` (balões de Ossian, Xamã, moradores e comentários).
  3. `src/scenes/GameScene.ts:1502` (lembrança): `fontSize: textPx(25)` (a largura já é limitada a 820).
  4. `src/scenes/StoryScene.ts:139` (visual novel): `textPx(VIEW.portrait ? 40 : 27, 1.25)`. O teto de 1,25 existe
     porque a caixa deitada tem 190 px (`:115`) e 3 linhas de 34 px + 8 cabem; com 1,5 não cabem.
  5. `src/scenes/SettingsScene.ts`: linha `{ key: 'textSize', label: 'Tamanho do texto', help: 'Falas e
     lembranças maiores.', kind: 'choice', options: ['100%', '125%', '150%'] }` na aba nova AJUDA (ver A11Y-02).
  6. Textos novos em `src/i18n/locales/en.json` (os outros idiomas caem no EN).
  - Fora desta rodada: Configurações, Como jogar, Diário e HUD (layouts fixos; aplicar `textPx` ali pede
    rever cada painel).
  - Aceite:
    - `settings.test.ts`: `clean({ textSize: 3 })` e `clean({ textSize: 1.5 })` voltam a 0; `clean({ textSize: 2 })` mantém 2.
    - Captura de `darkmine/c2` com 150%: o corpo do balão tem 26 px, o balão não sai da tela e não cobre o HUD
      do alto (o `follow` de `speech.ts:53-80` já empurra).
    - Com 100%, nada muda: os mesmos px de hoje.
  - Dono sugerido: estetica

### A11Y-02 — Nenhuma assistência; 74% das mortes dos robôs são quedas (continua; proposta mínima)
- Lente: GAG intermediário (ajuda motora, dificuldade ajustável) / Fluxo   Camada MDA: mecânica
- Gravidade: S2   Alcance: todas as fases da história, voo e chefes   Custo estimado: M (mínimo: P+)
- Evidência:
  - Robôs desta rodada (`robos/rel_*.json`, campo `causas.causes`): 58 mortes nas 8 primeiras fases, sendo
    **43 por água/buraco** e 16 por golpe. Agressivo: 25 água e 4 golpe. Cauteloso: 12 e 1. Explorador: 6 e 11.
    `shore`: 7 mortes do agressivo, todas na água, no trecho x 640–960. `gun1`: 6 mortes do cauteloso, todas na água.
  - Um golpe mata (`GameScene.ts:2034-2059`). FÁCIL só dá 10 vidas (`progress.ts:417-421`).
  - Dificuldade presa ao save: não existe `setDifficulty` (`progress.ts:172`).
  - Voo: o tiro sai só enquanto ATACAR fica apertado (`shmup.ts:301-302`).
  - O jogo **já tem as peças**:
    - um salvamento de queda pronto, o "sentido aranha", que acha o chão mais perto e puxa o personagem para lá
      (`GameScene.ts:2404-2445`), hoje só para a forma aranha (`:2406`)
    - um escudo de um golpe com bolha desenhada, no voo do morcego (`shmup.ts:212-215`, `:604-612`, `:632-640`)
    - bônus de contra-ataque, `parryBonus`, usado pelo perk Reflexo (`GameScene.ts:1562`, `Fighter.ts:325`)
- Por quê: Fluxo (ansiedade quando o desafio passa da habilidade) e P2 ("culpa do jogador" só vale se ele
  consegue executar). Quem joga com uma mão ou tem tremor não tem nenhuma alavanca além de vidas.
- Proposta (menor implementação que cabe numa rodada; tudo desligado por padrão, só no modo história, números do GDD §5 intactos):
  1. **`src/game/settings.ts`**:
     - em `Settings`: `safetyNet: boolean; boneShield: boolean; autoFire: boolean;`
     - `DEFAULTS`: os três `false`
     - com `textSize` (A11Y-01), a aba AJUDA fica com 4 linhas
  2. **Rede de segurança (`safetyNet`)**, em `src/scenes/GameScene.ts`:
     - em `updateSpiderSense` (`:2406`), aceitar também o jogador:
       ```ts
       const spider = (f.def.base ?? f.def.id) === 'spider';
       const net = this.mode === 'story' && settings().safetyNet && this.players.includes(f)
         && !f.freeSwim && !LEVELS[this.levelIndex].undersea && !this.shmup;
       if ((!spider && !net) || !f.alive || f.zipping || !f.body.moves) continue;
       ```
     - em `spiderSense` (`:2417`), o selo da aranha só aparece se for aranha de verdade:
       `if (pi >= 0 && (f.def.base ?? f.def.id) === 'spider')`
     - Sem limite de usos: o puxão já custa ~0,7 s (`:2439`, 220 + 460 ms) e serve de penalidade.
  3. **Escudo de osso (`boneShield`)**: aguenta 1 golpe por vida e deixa o contra 80 ms mais largo.
     - `src/game/Fighter.ts`: campo `shieldUsed = false`, zerado em `revive()` (perto de `:952`).
     - `src/scenes/GameScene.ts`, em `killFighter`, logo depois do bloco do Osso Teimoso (`:2045`):
       ```ts
       if (story && cause === 'hit' && this.players.includes(victim) && settings().boneShield && !victim.shieldUsed) {
         victim.shieldUsed = true; victim.knockback(dir, 380); victim.protect(1200);
         this.popText(victim.x, victim.feet - 150, 'ESCUDO DE OSSO!', '#bfe9ff'); return;
       }
       ```
     - em `applyPerks` (`:1562`): `p.parryBonus = (this.hasPerk(pi, 'reflex') ? 110 : 0) + (this.mode === 'story' && settings().boneShield ? 80 : 0);`
     - no voo, em `src/game/shmup.ts`:
       - `:212`: `if (this.mount.shield || assist)`, com `const assist = settings().boneShield` (importar `settings`)
       - em `hits` (`:635`): `this.shieldAt = this.mount.shield ? time + SHIELD_MS : Infinity` (o do morcego volta sozinho; o da ajuda só no renascer)
       - no renascer (`:661`): `if (this.mount.shield || assist)`
       - A bolha azul que já existe mostra se o escudo está de pé.
  4. **Tiro automático (`autoFire`)**, em `src/game/shmup.ts:302`:
     `if ((it.attack || it.attackHeld || settings().autoFire) && time >= this.nextShot)`.
  5. **`src/scenes/SettingsScene.ts`**: 6ª aba depois de ACESSIBILIDADE:
     ```ts
     { name: 'AJUDA', rows: [
       { key: 'textSize', label: 'Tamanho do texto', help: 'Falas e lembranças maiores.', kind: 'choice', options: ['100%', '125%', '150%'] },
       { key: 'safetyNet', label: 'Rede de segurança', help: 'Ao cair num buraco ou na água, uma teia puxa você ao chão mais perto.', kind: 'toggle' },
       { key: 'boneShield', label: 'Escudo de osso', help: 'Aguenta um golpe por vida e o contra fica mais fácil.', kind: 'toggle' },
       { key: 'autoFire', label: 'Tiro automático (voo)', help: 'Nas fases de voo, atira sem segurar ATACAR.', kind: 'toggle' },
     ] },
     ```
     Ainda: textos em `en.json` e a frase do topo da classe (`:74-77`) citando a aba nova.
  - Fica para a rodada 3, com o motivo:
    - **Velocidade do jogo 85/70%**: `physics.world.timeScale` e `time.timeScale` não bastam. O `Clock.now` do
      Phaser não é escalado (`node_modules/phaser/src/time/Clock.js:360`, `this.now = time`), e janelas, IA e chefes
      usam `time.now` (cerca de 52 usos em `GameScene`, `Fighter`, `boss`, `shmup`, `ai`).
      - Além disso, `GameScene.ts:1185` e `:2442` voltam o `timeScale` para 1 e apagariam a ajuda.
      - O jeito certo é um ponto único, como o filtro de câmera de `settings.ts:171-186`: um `src/game/pace.ts` que
        embrulha `game.loop.step(time)` com um tempo virtual contínuo (`base + (t - realBase) × k`). Ligado só em
        `GameScene` (`create`/`shutdown`) e nunca no online.
    - **Trocar a dificuldade pela pausa**: pede `setDifficulty` em `progress.ts` e uma linha na pausa (`UIScene.ts:424`).
  - Aceite:
    - `settings.test.ts`: as 3 chaves voltam a `false` com lixo.
    - Robô agressivo em `shore` com `safetyNet` ligado: mortes na água de 7 para ≤ 1.
      Testar também `volcano` (6 mortes "água"), para confirmar que a lava entra no `landingY === null`.
    - Log ou teste: com `boneShield`, o 1º golpe numa vida não mata, o 2º mata, e o escudo volta ao renascer.
      O versus não muda.
    - Voo com `autoFire`: tiros saem sem nenhuma entrada.
    - Aba AJUDA em pé (`settings_retrato`) sem cobrir "TROCAR BOTÕES" (4 linhas, mesmo vão de hoje).
  - Dono sugerido: mecanica (GameScene, Fighter, shmup); a linha da aba e o `settings.ts` podem ir junto, porque
    é um dono por arquivo.

### A11Y-03 — "Clarões na tela" ainda não desliga todos os clarões e o jogo começa com eles ligados (era A11Y-04)
- Lente: GAG básico (evitar e avisar sobre flashes)   Camada MDA: estética
- Gravidade: S3   Alcance: casarão, mapa do mundo, chefes, voo   Custo estimado: P
- Evidência:
  - `settings.ts:181-185` só filtra `Camera.flash`; não há `flashesOn()` exportado.
  - A busca por "fotossens", "epilep" ou "flashesOn" em `src/` não acha nada.
  - `DEFAULTS.flashes = true` (`settings.ts:55`).
  - Os relâmpagos de `level.ts` e `WorldScene.ts` e a `warnMark` de `boss.ts`, citados na rodada 1, não foram tocados.
- Por quê: P5 (caloroso, sem agredir); fotossensibilidade é item básico das GAG.
- Proposta: a mesma da rodada 1.
  1. `export const flashesOn = () => current.flashes` em `settings.ts`.
  2. Usar no relâmpago do casarão e no do mapa (sem o tween quando desligado).
  3. `warnMark` piscando a cada ≥ 250 ms com a opção desligada.
  4. Uma linha de aviso na primeira abertura.
  - Dono sugerido: estetica

### A11Y-04 — Tempo das falas na fase fixo e espalhado em 6 lugares; ignora "Velocidade do texto" (era A11Y-05)
- Lente: GAG básico (tempo de leitura)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todas as fases com falas   Custo estimado: P
- Evidência:
  - `GameScene.ts:1458` usa `Math.max(2800, len×58)`.
  - Há variações em `:2810` (2400/55), `:2947` (2600/55), `:2992`, `:3056` e `:3665` (2400/60).
  - Nenhuma lê `settings().textSpeed`, que só vale na visual novel (`settings.ts:158-160`), apesar da ajuda
    "Quão rápido as falas da história aparecem" (`SettingsScene.ts:26`).
  - Com A11Y-01 a 150%, o balão fica maior, mas o tempo continua o mesmo.
- Por quê: P4, porque a pista perdida não volta.
- Proposta:
  1. Em `settings.ts`: `export function readMs(len: number, perChar: number, min: number): number { return Math.max(min, len * perChar) * ([1.6, 1, 0.85, 0.85][current.textSpeed] ?? 1); }`.
  2. Trocar as 6 contas por `readMs(...)`, mantendo os números de cada uma.
  3. Ajuda da opção: "falas da história e das fases".
  - Dono sugerido: dinamica (ou mecanica, se ficar com `GameScene.ts`)

### A11Y-05 — Nome do jogador no HUD abaixo de 4,5:1 e P1/P2 quase iguais em luminância (era A11Y-07)
- Lente: GAG básico (contraste, não depender só de cor)   Camada MDA: estética
- Gravidade: S3   Alcance: HUD de todas as fases e do versus   Custo estimado: P
- Evidência: `Hud.ts:76-81` (cor do jogador com contorno `#10223a`): 4,27:1 para P1 e 4,02:1 para P2.
  `fases/capturas/darkmine/c2.jpg`: "PLAYER 1" azul sobre o fundo escuro, pouco legível.
- Por quê: P2 (ler num relance).
- Proposta: só no texto do HUD, `#5aa8ff` (P1) e `#ff7a6a` (P2), mantendo disco e sprite.
  - Dono sugerido: estetica

### A11Y-06 — Botões de toque: GRANDE é só +15% e não dá para inverter os lados (era A11Y-08)
- Lente: GAG básico (botões grandes, remapear)   Camada MDA: mecânica
- Gravidade: S3   Alcance: celular e tablet   Custo estimado: M
- Evidência:
  - `touch.ts:209` usa `[0.82, 1, 1.15][touchSize]`, sem mudança.
  - `RemapScene` continua sem alvo de toque.
  - O espelhamento já existe para o P2 (`touch.ts:224`, `flip`).
- Por quê: autonomia motora (canhotos, mobilidade numa mão).
- Proposta: GRANDE = 1,3 (o `fitRadii` evita sobreposição) e a chave `touchMirror: boolean` em `settings.ts`,
  que espelha o x em `touchLayout`. Precisa de linha nova em CONTROLES, que já tem 4: trocar "Correr com toque duplo"
  por uma escolha "Correr: SEGURAR / TOQUE DUPLO" não libera espaço. Então a linha vai para a aba AJUDA da rodada 3,
  ou só a mudança 1,15 → 1,3 entra agora.
  - Dono sugerido: estetica

### A11Y-07 — Dica do voo com setas fixas mesmo com teclas trocadas ou no controle (era A11Y-09)
- Lente: GAG básico (remapear)   Camada MDA: estética
- Gravidade: S4   Alcance: 5 fases de voo   Custo estimado: P
- Evidência: `shmup.ts:685-686` ainda diz "↑ ↓ ← →  voar"; `fases/capturas/stormflight/`.
- Por quê: instrução falsa justo onde os robôs mais travam.
- Proposta: "MOVER  voar"; com `autoFire` ligado (A11Y-02), trocar a segunda parte por "tiro automático".
  - Dono sugerido: mecanica (dono de `shmup.ts`)

### A11Y-08 — Valor do controle deslizante ainda sai do painel (era A11Y-10)
- Lente: PLAY (usabilidade)   Camada MDA: estética
- Gravidade: S4   Alcance: Configurações deitado, abas de 4 opções   Custo estimado: P
- Evidência: `capturas/telas/settings_paisagem.jpg`: "100%" do Tremor da tela abaixo da borda do painel
  (y ≈ 580 contra a borda em ≈ 578). Código igual: `SettingsScene.ts:264` (`cy = y + rowH - 32`) e `:301` (`cy + 30`).
  A aba AJUDA nova não tem controle deslizante, mas TELA e CONTROLES têm.
- Proposta: em linha compacta, valor à direita do título (`x = pw - 30`, `y = y + 8`, origem `(1, 0)`).
  - Dono sugerido: estetica

### A11Y-09 — "Como jogar": o mapa do teclado depende só da cor
- Lente: GAG básico (não depender só de cor)   Camada MDA: estética
- Gravidade: S4   Alcance: Como jogar (teclado)   Custo estimado: P
- Evidência: `capturas/telas/howto_paisagem.jpg`.
  - No desenho do teclado as teclas de cada ação são só quadrados coloridos, sem letra.
  - Os pares difíceis para daltonismo ficam lado a lado: verde (PULAR), ocre (PEGAR ITEM) e laranja (ATACAR),
    na predefinição 1 (W/E/F) e na 2 (↑/./Enter).
  - A legenda embaixo tem a letra, mas ligar a legenda à tecla depende de casar a cor.
- Por quê: P2 (ler e reagir); o daltonismo do jogo só troca o vermelho do P2 (`settings.ts:168-170`).
- Proposta: escrever a letra (ou seta) dentro de cada tecla colorida do desenho, com a mesma fonte da legenda.
  - Dono sugerido: estetica

### A11Y-10 — O aviso visual do golpe inimigo dura 60 ms
- Lente: GAG intermediário (aviso visual de sons importantes)   Camada MDA: dinâmica
- Gravidade: S4   Alcance: todos os inimigos corpo a corpo   Custo estimado: P
- Evidência: `Fighter.ts:838-845`: `setTintFill(0xfff1a8)` desfeito em 60 ms, cerca de 4 quadros. A metade sonora
  (`sfx('attack', 0.7)`) dura 80 ms. Para quem joga sem som, o brilho é o aviso, e ele é curto contra os
  128 ms do golpe até o dano (`sensacao.json` → `golpe_ate_acertar.s = 0.128`).
- Por quê: P2 ("toda ameaça tem aviso: pose, som, brilho").
- Proposta: com `boneShield` ou `safetyNet` ligados (modo de ajuda), segurar o brilho por 120 ms. Não piscar:
  é um tom fixo, então não esbarra em A11Y-03. Sem a ajuda, fica como está (não mexer no ritmo do GDD).
  - Dono sugerido: mecanica

---

## O que está bom (não estragar)

1. **"TROCAR BOTÕES" acessível em pé**: `settings_retrato.jpg` mostra o botão e o selo "T" inteiros. A aba
   nova não pode passar de 4 linhas, ou o painel volta a cobrir o botão (ver a restrição de layout no topo).
2. **Filtro único de câmera** (`settings.ts:171-186`): tremor e clarões passam por um ponto só. A velocidade
   do jogo (rodada 3) deve seguir o mesmo padrão, num `pace.ts`, e não espalhar `timeScale`.
3. **Coyote e buffer** (`sensacao.json`) e pulo variável: ajuda motora invisível, que não precisa de opção.
4. **Peças prontas para assistência**: o sentido aranha (`GameScene.ts:2404-2445`), a bolha de escudo do voo
   (`shmup.ts:604-612`) e o `parryBonus` (`Fighter.ts:325`). A proposta de A11Y-02 só religa essas peças; não cria
   sistema novo.
5. **Cada opção tem frase de ajuda e salva sozinha**, com `clean()` validando tipo e faixa
   (`settings.ts:100-121`, `settings.test.ts`). As chaves novas herdam isso de graça.
