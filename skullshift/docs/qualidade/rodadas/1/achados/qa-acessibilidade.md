# Rodada 1 — achados de acessibilidade (qa-acessibilidade)

Lente: Game Accessibility Guidelines (básico e intermediário). Evidência: pacote
`validacao/qualidade/rodada-1/` (capturas, `sensacao.json`, `robos/resumo.txt`) e código em `src/`.
O jogo não foi rodado.

## O que já existe (SettingsScene / RemapScene)

- **SettingsScene** (`src/scenes/SettingsScene.ts:22-67`), 5 abas:
  - JOGO: velocidade do texto (só na visual novel, `settings.ts:158-160`), comentários da caveira, contra-relógio, tremor da tela 0–100%.
  - TELA: tela cheia, resolução (só no computador), alta resolução, brilho 50–150%.
  - ÁUDIO: volume geral, efeitos, música (separados).
  - CONTROLES: correr com toque duplo, tamanho dos botões de toque (P/M/G), opacidade 20–100%, vibração.
  - ACESSIBILIDADE: cores para daltonismo (só P2 vermelho → laranja), clarões na tela, efeitos de movimento (esticar/rastro), transição simples.
  - Navegação completa por teclado, controle e toque; cada opção tem uma frase de ajuda; salva sozinho.
- **RemapScene** (`src/scenes/RemapScene.ts:16-21`): troca teclas do teclado (história, versus P1, versus P2) e botões do controle, com troca automática quando há conflito e Esc reservado (`remap.ts:88`). Não há como trocar os botões de toque.
- **Dificuldade** (`SlotsScene.ts:23-27`, `progress.ts:417-421`): FÁCIL/PADRÃO/DIFÍCIL, que só muda quantas mortes a fase aguenta (10/6/3) e os golpes do Xamã.
- **Entradas**: teclado, 2 controles, toque, gestos/mouse (`capturas/telas/controls_paisagem.jpg`).

---

### A11Y-01 — Texto pequeno demais e sem opção de tamanho
- Lente: GAG básico (texto legível) / Lemarchand (atenção)   Camada MDA: estética
- Gravidade: S2   Alcance: todas as fases (balões), Configurações, Trocar botões, Como jogar, HUD   Custo estimado: M
- Evidência: o jogo é desenhado em 1280×720 e encolhido para caber na tela. Num celular deitado (cerca de 844 px CSS de largura, fator 0,66) um texto de 14 px vira cerca de 9 px. Exemplos:
  - ajuda das opções 14 px (`SettingsScene.ts:263`, linhas compactas; `capturas/telas/settings_paisagem.jpg`)
  - dica de teclas 15 px (`SettingsScene.ts:131`, `RemapScene.ts:63`)
  - corpo do balão de fala 17 px e nome 15 px (`game/speech.ts:27`, `:46`; `fases/capturas/darkmine/c2.jpg`)
  - "RESERVA" no HUD 13 px (`game/Hud.ts:130`)
  - Como jogar 11–13 px (`HowToScene.ts:143`, `:198`, `:303`)
  - `Settings` (`game/settings.ts:10-49`) não tem nenhuma opção de tamanho de texto.
- Por quê: pilar P2 (ler e reagir) e P4 (as pistas vêm em falas curtas). Se a fala não dá para ler, a história se perde. O PLANO §2 cita "texto ilegível" como exemplo de S2.
- Proposta:
  1. Nova opção `textScale` (100/125/150%) na aba ACESSIBILIDADE, aplicada primeiro em `SpeechBubble` (fonte e `wordWrap`) e nas linhas de ajuda das Configurações.
  2. Piso de 18 px deitado para texto corrido (ajuda, dicas, RESERVA).
  - Dono sugerido: estetica

### A11Y-02 — Nenhuma assistência para quem tem pouca precisão; a dificuldade só dá mais vidas e fica presa ao save
- Lente: GAG intermediário (ajuda motora, dificuldade ajustável) / Fluxo   Camada MDA: mecânica
- Gravidade: S2   Alcance: todas as fases da história, voo e chefes   Custo estimado: M
- Evidência:
  - um golpe mata (`Fighter.ts:816`, `kill('hit')`); FÁCIL só troca 6 vidas por 10 (`progress.ts:417-421`)
  - a dificuldade é escolhida ao criar o save e não há `setDifficulty` em lugar nenhum (`progress.ts:172`, `SlotsScene.ts:235`)
  - a janela do contra é fixa em 170 ms (`sensacao.json` → `contra_janela_ms`)
  - no voo é preciso segurar ATACAR o tempo todo para atirar ("sem tiro automático", `shmup.ts:287`)
  - correr pede segurar Shift ou tocar duas vezes e segurar (`SettingsScene.ts:52`)
  - os robôs reforçam o quadro: o perfil cauteloso morre 88 vezes e as 5 fases de voo travam nos 3 perfis (`robos/resumo.txt`)
- Por quê: Fluxo (ansiedade quando o desafio passa da habilidade) e P2 ("morrer é culpa do jogador" só vale se o jogador consegue executar). Quem joga com uma mão, tem tremor ou demora para reagir não tem nenhuma alavanca além de vidas.
- Proposta: um bloco "Ajuda" na aba ACESSIBILIDADE, com:
  1. Velocidade do jogo 100/85/70%, usando `physics.world.timeScale` e `anims.globalTimeScale`, que o jogo já usa no momento do sentido (`GameScene.ts:2416-2417`).
  2. Tiro automático no voo.
  3. Correr como liga/desliga.
  4. Contra mais largo (+80 ms).
  5. Também: deixar trocar a dificuldade do save pela pausa.
  - Dono sugerido: mecanica

### A11Y-03 — Em pé, o botão "TROCAR BOTÕES" fica escondido atrás do painel de opções
- Lente: GAG básico (remapear controles) / PLAY (usabilidade)   Camada MDA: estética
- Gravidade: S2   Alcance: Configurações em pé (celular, tablet com controle), todas as abas   Custo estimado: P
- Evidência:
  - `capturas/telas/settings_retrato.jpg`: "TROCAR BOTÕES" aparece apagado por baixo da última linha (Tremor da tela).
  - Código: o botão fica em `by - 170 = HH - 320`, ou seja y ≈ 1600 (`SettingsScene.ts:123`, `:128`). O painel começa em 530 com altura `4 × 265 + 30 = 1090` e vai até y ≈ 1620 (`:230-239`, `:244`). O painel é criado depois do botão, então fica por cima dele, e a zona clicável da última linha (`:255`) cobre a metade de cima do botão.
- Por quê: remapear é o item mais básico das GAG. No celular em pé o atalho de teclado "T" não existe, então a tela de troca fica praticamente inacessível.
- Proposta: em pé, descontar a altura do botão no espaço livre, trocando `free = HH - 300 - py - 30` por `HH - 480 - py - 30` em `:235`. Outra saída é transformar "Trocar botões" numa linha da aba CONTROLES.
  - Dono sugerido: estetica

### A11Y-04 — "Clarões na tela" não desliga todos os clarões, e o jogo começa com eles ligados e sem aviso
- Lente: GAG básico (evitar e avisar sobre flashes)   Camada MDA: estética
- Gravidade: S3   Alcance: casarão, mapa do mundo, chefes, voo   Custo estimado: P
- Evidência:
  - O desligamento só intercepta `Camera.flash` (`game/settings.ts:181-184`). Ficam de fora:
    - relâmpago do casarão: retângulo de 1280×420 que pisca sozinho a cada 7 s (`game/level.ts:4041-4046`)
    - relâmpagos roxos do mapa a cada 2,6 s (`WorldScene.ts:781-797`)
    - marca de aviso do chefe, que pisca a cada 120 ms, cerca de 4 Hz (`game/boss.ts:461`)
  - O padrão é `flashes: true` (`settings.ts:55`) e não existe aviso de fotossensibilidade: a busca por "fotossens" ou "epilep" no `src/` não acha nada.
  - Há clarões brancos de tela inteira de 500 ms ligados por padrão (`boss.ts:499`, `shmup.ts:486`, `princes.ts:279`).
- Por quê: P5 (pequeno e caloroso, sem agredir). O tremor já tem ajuste (0–100%), mas o clarão ainda escapa da opção.
- Proposta:
  1. Exportar `flashesOn()` de `settings.ts` e usar no relâmpago do casarão e no do mapa (sem o tween quando desligado).
  2. Com a opção desligada, a `warnMark` pisca a cada ≥ 250 ms.
  3. Uma linha "Este jogo tem clarões; dá para desligar em Configurações › Acessibilidade" na primeira abertura.
  - Dono sugerido: estetica

### A11Y-05 — Falas na fase somem por tempo fixo e ignoram "Velocidade do texto"
- Lente: GAG básico (tempo de leitura) / Lemarchand (atenção executiva)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todas as fases com falas (balões de Ossian, Xamã, moradores)   Custo estimado: P
- Evidência:
  - A duração é `Math.max(2800, text.length * 58)` ms (`GameScene.ts:1439`) e o balão fecha sozinho (`:1457-1460`). São cerca de 17 letras/s enquanto o jogador pula e luta.
  - A opção "Velocidade do texto" só muda a digitação da visual novel (`settings.ts:158-160`).
  - Exemplo: `fases/capturas/darkmine/c2.jpg`, um balão de 3 linhas sobre um combate no escuro.
- Por quê: P4 (mistério gentil), porque a pista perdida não volta. A ajuda da opção promete "Quão rápido as falas da história aparecem".
- Proposta: multiplicar `ms` por `[1.6, 1, 0.85, 0.85][settings().textSpeed]` (LENTO dá 60% a mais de tempo) e ajustar o texto de ajuda para "falas da história e das fases".
  - Dono sugerido: dinamica

### A11Y-06 — Sem tolerância de pulo (coyote) nem memória de botão (buffer)
- Lente: GAG intermediário (ajuda motora) / Game Feel   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases de plataforma   Custo estimado: P
- Evidência:
  - `sensacao.json`: `"coyote_codigo": "não encontrado no Fighter.ts"`, `"buffer_codigo": "não encontrado"`.
  - O pulo só sai se `it.jump` chega no quadro em que está no chão (`Fighter.ts:458-459`).
  - Quem sai da borda um pouco antes de apertar ganha só o pulo duplo, mais baixo (`:485-488`, `DOUBLE_JUMP`). Quem aperta um pouco antes de pousar perde o toque.
- Por quê: pouca precisão vira morte de um golpe só (A11Y-02). P2 quer que a morte seja culpa do jogador, não de um quadro.
- Proposta: guardar `lastGroundAt` e `jumpPressedAt` e aceitar o pulo normal até 100 ms depois de sair do chão e até 120 ms antes de pousar.
  - Dono sugerido: mecanica

### A11Y-07 — Nome do jogador no HUD abaixo da meta de contraste; P1 e P2 se distinguem só pela cor
- Lente: GAG básico (contraste, não depender só de cor)   Camada MDA: estética
- Gravidade: S3   Alcance: HUD de todas as fases e do versus   Custo estimado: P
- Evidência:
  - O texto usa a cor do jogador com contorno `#10223a` (`game/Hud.ts:76-81`). A razão de contraste é 4,27:1 para P1 `#2f86e0` e 4,02:1 para P2 `#e5463a`; a meta do PLANO §6 é ≥ 4,5:1.
  - P1 contra P2 tem luminância quase igual (1,06:1).
  - `fases/capturas/shore/c1.jpg`: "PLAYER 1" azul sobre a água azul.
  - A opção de daltonismo só troca o vermelho do P2 (`settings.ts:168-170`).
- Por quê: P2 (ler e reagir), porque no versus é preciso saber quem é quem num relance.
- Proposta: clarear as cores só no texto, `#5aa8ff` para P1 (6,46:1) e `#ff7a6a` para P2 (6,28:1), mantendo a cor do disco e do sprite. O marcador "P1/P2" sobre a cabeça já resolve a forma; manter.
  - Dono sugerido: estetica

### A11Y-08 — Botões de toque: só tamanho e opacidade, GRANDE é só +15% e não dá para inverter os lados
- Lente: GAG básico (botões grandes, remapear)   Camada MDA: mecânica
- Gravidade: S3   Alcance: celular e tablet em todas as fases   Custo estimado: M
- Evidência:
  - `touch.ts:209` usa `[0.82, 1, 1.15][touchSize]`. Com o fator de escala de um celular deitado (cerca de 0,66), o agachar de raio 40 no PEQUENO fica com cerca de 43 px CSS de diâmetro, abaixo dos 44 pt do HIG (`touch.ts:63`).
  - RemapScene não tem alvo "Toque" (`RemapScene.ts:16-21`).
- Por quê: autonomia motora. Canhotos e quem tem mobilidade reduzida em uma das mãos não conseguem trocar ◀▶ com PULA/ATQ.
- Proposta:
  1. GRANDE = 1,3. O `fitRadii` (`touch.ts:212`, `:223`) já impede que um botão cubra outro.
  2. Opção "Inverter lados" que espelha o x dos botões (o código do P2 espelhado já faz isso em `touch.ts:193-207`).
  - Dono sugerido: estetica

### A11Y-09 — Dica do voo mostra setas fixas mesmo com teclas trocadas ou no controle
- Lente: GAG básico (remapear) / PLAY   Camada MDA: estética
- Gravidade: S4   Alcance: 5 fases de voo   Custo estimado: P
- Evidência: o texto "↑ ↓ ← →  voar" é fixo (`game/shmup.ts:662-663`; `fases/capturas/stormflight/c2.jpg`). As outras dicas já usam nomes de ação (ATACAR, PEGAR).
- Por quê: quem trocou as teclas recebe uma instrução falsa justo nas fases em que os robôs mais travam.
- Proposta: trocar por "MOVER  voar", seguindo o mesmo padrão de nome de ação.
  - Dono sugerido: estetica

### A11Y-10 — Valor do controle deslizante sai do painel
- Lente: PLAY (usabilidade) / Lemarchand   Camada MDA: estética
- Gravidade: S4   Alcance: Configurações deitado (abas com 4 opções)   Custo estimado: P
- Evidência: `capturas/telas/settings_paisagem.jpg` mostra "100%" abaixo da borda do painel. Em linha compacta `cy = y + rowH - 32` (`SettingsScene.ts:264`) e o rótulo fica em `cy + 30` (`:301`).
- Por quê: texto por cima de borda; meta "0 telas" do PLANO §6.
- Proposta: em linhas compactas, pôr o valor à direita do título (`x = pw - 30`, `y = y + 8`, alinhado à direita).
  - Dono sugerido: estetica

---

## O que está bom (não estragar)

1. **Tremor ajustável e clarões interceptados em um ponto só**: `Camera.shake` e `Camera.flash` passam pelo filtro de `settings.ts:172-185`, o que cobre as cerca de 20 chamadas `cameras.main.flash` de uma vez. Estender esse padrão, não substituir.
2. **Blocos de cor não dependem só da cor**: o ligado é cheio e o desligado é só um contorno tracejado (`ui/pixelart.ts:1303-1321`). Os portais da vila escrevem "Nível sugerido: N" além da cor (`VillageScene.ts:826-829`).
3. **Remapeamento completo de teclado e controle**, com troca automática em conflito e Esc reservado (`RemapScene.ts`, `remap.ts:88`). Muitas entradas: teclado, 2 controles, toque e gestos/mouse (`controls_paisagem.jpg`).
4. **Opções de conforto já presentes**: efeitos de movimento (`juice.ts:60`, `Fighter.ts:326`), transição simples (`transition.ts:42`), brilho, volumes separados, vibração desligável. Cada opção tem frase de ajuda.
5. **Avisos visuais para sons importantes**: a marca no chão antes de algo cair (`boss.ts:460`), o "!" do chefe (`boss.ts:465-470`) e o marcador "P1" sobre a cabeça (`shore/c1.jpg`).
