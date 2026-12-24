# Achados — qa-voo (rodada 1)

Lentes: Fluxo (Csikszentmihalyi) e Juice (Jonasson e Purho). Escopo: as 5 fases de voo (`plane` 11,
`flight` 15, `skyroute` 88, `stormflight` 90, `duskflight` 93), todas em `src/game/shmup.ts`.
Evidência: código, capturas de `plane` e `stormflight` (só paisagem) e robôs. Os robôs ficam "parados" com 0%
nas cinco fases porque a tela rola sozinha (esperado). As mortes deles, porém, contam (ver VOO-05).

Contas feitas a partir do código: rolagem `SCROLL = 150` px/s; fase = `screens × 1280` px; câmera de
`halfView` até `width − halfView`.

---

### VOO-01 — Chefes de voo da rota do morcego caem em segundos (o Diabrete em ~4 s)
- Lente: Fluxo / Problema   Camada MDA: dinâmica
- Gravidade: S2   Alcance: `plane`, `flight` (rota morcego, a padrão)   Custo estimado: P
- Evidência: `src/game/shmup.ts:107` (morcego: `rate: 190`, `spread: true`); `shmup.ts:526-529` (3 ondas por
  tiro, vy ±140, vx 900); `shmup.ts:450` (raio de acerto no chefe `50 × scale` = 150 px no Diabrete, escala 3);
  `shmup.ts:388` (Diabrete com 60 de vida no morcego); `shmup.ts:571` (grito tira 3). A ~860 px de distância
  as ondas laterais se abrem ~134 px, dentro dos 150 px: as três acertam. 60 ÷ (3 ÷ 0,19 s) ≈ **3,8 s** de
  tiro, ou seja, cerca de 2 ataques (`b.next` a cada 2,2 s, `shmup.ts:419`), e cada terço da barra dura ~1,3 s.
  Rei das Abelhas: 90 de vida e raio 105 px (`shmup.ts:128`) → ~6 s. Na rota abelha o Rei dos Morcegos leva
  ≥ 15,6 s (60 de vida ÷ 1 ferrão a cada 0,26 s).
- Por quê: GDD §2 (chefe com 3 partes e padrões com aviso) e §6 (Desafio em 1º). A barra em 3 partes não chega a
  aparecer: o chefe some antes de mostrar os padrões. É tédio, não domínio (GDD §7, Reino das Asas = domínio).
- Proposta: escalar a vida do chefe pela potência da montaria (morcego: Diabrete 150, Rei das Abelhas 180) ou
  contar as 3 ondas como 1 acerto por quadro no chefe; meta de 25–40 s de luta.   Dono sugerido: mecanica

### VOO-02 — O bote do chefe não tem aviso: o "!" e a investida saem no mesmo quadro
- Lente: Habilidade vs. Sorte / Fluxo   Camada MDA: mecânica
- Gravidade: S2   Alcance: `plane`, `flight` (todos os chefes de voo)   Custo estimado: P
- Evidência: `src/game/shmup.ts:432-434` (`b.dashing = 0.9` e o `popText('!')` na mesma chamada);
  `shmup.ts:406-408` (avança 900 px/s logo no quadro seguinte, ~810 px em 0,9 s); `shmup.ts:469` (encostar
  derruba, raio `30 × scale + 16` = 106 px no Diabrete). Os leques de tiro (`k === 0`, `k === 1`,
  `shmup.ts:425-431`) também nascem sem pose nem brilho.
- Por quê: pilar P2 ("toda ameaça tem aviso antes do dano"). Um bote de 900 px/s cruza a tela em ~1 s; sem
  antecipação, morrer nele não é culpa do jogador.
- Proposta: separar em duas fases: 450 ms de aviso (recuo para a direita, tinta vermelha piscando, "!" e
  `sfx('boss')`) e depois o bote. Nos leques, 250 ms de brilho na boca antes do disparo.   Dono sugerido: mecanica

### VOO-03 — Tiros inimigos se perdem no céu de brasa (contraste 1,1–1,6:1)
- Lente: Juice (sem esconder a leitura) / Lemarchand   Camada MDA: estética
- Gravidade: S2   Alcance: `plane` (ondas e chefe), em parte `stormflight`/`flight` perto da lua   Custo estimado: P
- Evidência: céu medido em `validacao/qualidade/rodada-1/fases/capturas/plane/c5.jpg` (pixel 500,450 =
  rgb 207,136,92). Contraste com as cores de `src/game/shmup.ts:65-87`: bola de fogo 0xff5a1a **1,09:1**,
  0xffa030 1,41:1; mel 0xffb428 1,61:1, 0xc06a08 1,38:1. Só o contorno de 1 px (×3) separa o tiro do fundo.
  O Diabrete atira bola de fogo (`shmup.ts:127`, `shot: 0xff7a1a` → `shotKind` `shmup.ts:99-103`) num céu
  laranja. Na noite, o mel contra a lua (`stormflight/c5.jpg`, pixel 1040,150 = rgb 243,238,206) dá 1,52:1;
  a lua fica em y 150 (`src/scenes/GameScene.ts:3376-3378`), dentro da faixa onde as ondas nascem
  (`shmup.ts:222`, `top + 80`).
- Por quê: P2 (ler e reagir) e a meta de leitura do PLANO §6 (≥ 4,5:1 para o que importa).
- Proposta: miolo claro e halo escuro nos tiros inimigos (anel 0x1d1a2b de 2 px + núcleo 0xfff2a0) e, no céu de
  brasa, trocar a bola de fogo do Diabrete por uma cor fria (violeta 0xb07aff com núcleo branco); lua com
  `alpha` menor ou atrás de uma faixa onde não nascem inimigos.   Dono sugerido: estetica

### VOO-04 — Em pé (retrato) o tempo de reação cai pela metade
- Lente: Fluxo (ansiedade)   Camada MDA: dinâmica
- Gravidade: S2   Alcance: 5 fases de voo no celular em pé   Custo estimado: M
- Evidência: `src/scenes/GameScene.ts:771-773` e `src/config.ts:73` (zoom 1,9 → `halfView` ≈ 337 px, tela de
  674 px). Inimigos nascem em `right + 60` (`shmup.ts:258`) e o jogador começa em `left + 220`
  (`shmup.ts:192`): 1120 px em paisagem, **514 px** em pé (voador a 350 px/s relativos: 3,2 s → 1,5 s).
  O atirador para em `right − 160` (`shmup.ts:313`): o tiro dele (360 px/s, `shmup.ts:321`) leva 2,5 s em
  paisagem e **0,8 s** em pé. A densidade (`shmup.ts:229`) e as velocidades não levam a largura em conta.
- Por quê: GDD §3 (celular em pé é plataforma-alvo) e P2. A mesma fase vira outra dificuldade só por girar o
  aparelho. Não há captura de voo em retrato no pacote: a conta vem do código.
- Proposta: no retrato, escalar velocidades dos inimigos e dos tiros por `halfView / 640` (mínimo 0,7), atirador
  parar em `right − 100` e o jogador começar em `left + 120`.   Dono sugerido: dinamica

### VOO-05 — Inimigos nascem a 140 px do jogador colado na borda direita
- Lente: Habilidade vs. Sorte   Camada MDA: mecânica
- Gravidade: S3   Alcance: 5 fases de voo   Custo estimado: P
- Evidência: o jogador pode ir até `right − 80` (`shmup.ts:284`) e os inimigos nascem em `right + 60`
  (`shmup.ts:258`, `261`, `266`): 140 px, ~0,4 s de reação, sem nenhum aviso de entrada. Os robôs morreram
  em janelas de só 6 s, apesar dos 2 s de invencibilidade e do escudo: `robos/rel_agressivo.json`
  (`flight` 1 morte, `stormflight` 1) e `robos/rel_cauteloso.json` (`plane` 1, `skyroute` 1, `stormflight` 1);
  o perfil agressivo segura "para a frente" (`scripts/bots/bot.cjs:38`). Com escudo, uma linha de 3–5 morcegos
  a 280 ms (`shmup.ts:258`) quebra o escudo e mata logo depois dos 1,2 s de invencibilidade (`shmup.ts:613`).
- Por quê: P2. Avançar é o instinto do jogador agressivo; ser punido por algo que ainda não estava na tela é
  sorte, não habilidade.
- Proposta: limitar o jogador a `right − 220` e mostrar uma seta piscando na borda (300 ms) onde cada onda vai
  entrar.   Dono sugerido: mecanica

### VOO-06 — Recusar o acordo (abelha) é punição dupla e a abelha não tem poder especial
- Lente: Interesting choices (Sid Meier) / Fluxo   Camada MDA: mecânica
- Gravidade: S3   Alcance: 5 fases de voo na rota abelha   Custo estimado: M
- Evidência: `src/game/shmup.ts:107-108` (abelha: velocidade 300 x 390, cadência 260 x 190 ms, tiro simples x
  triplo, sem grito, sem escudo). Ao mesmo tempo `hard = pact === 'bee'` (`shmup.ts:190`) dá: +2 inimigos por
  linha (`:223`), ondas 28% mais juntas (`:229`), +1 de vida em todos (`:245`), atiradores com 3 tiros a cada
  0,95 s (`:318-320`), chefe 15% mais rápido (`:419`) e o anel sônico de 14 tiros (`:440-444`). PEGAR/DEFENDER
  não fazem nada na abelha (`:294`) e a dica só fala de voar e atirar (`:661-663`).
- Por quê: uma escolha só é boa se tiver troca. Aqui a abelha só perde: um toque derruba (sem escudo) num céu
  mais cheio. Vira um seletor de dificuldade escondido na história, não uma escolha.
- Proposta: dar à abelha uma identidade própria em troca: ferrão que atravessa 2 inimigos e, em PEGAR/DEFENDER,
  "rastro de mel" (8 s de recarga) que deixa os tiros inimigos lentos por 2 s; manter `hard`, mas tirar o +1 de
  vida dos inimigos.   Dono sugerido: mecanica

### VOO-07 — A fase de voo dura ~34 s e termina com ~6 s de céu vazio
- Lente: Fluxo / Recompensa   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `skyroute`, `stormflight`, `duskflight` (e a parte antes do chefe em `plane`/`flight`)   Custo estimado: P
- Evidência: 5 cenários (`src/game/level.ts:2892`, `width = screens × 1280` em `level.ts:3618`) → (6400 − 1280)
  ÷ 150 = **34 s** de rolagem. As ondas começam com a borda em 2105 px (5,5 s, `shmup.ts:217`) e param em
  `width − 900` = 5500 (`shmup.ts:215`): ~22,6 s de ondas (~8–12 ondas, conforme `shmupDensity`) e os
  últimos ~6 s sem nada até o "CÉU LIMPO!" (`shmup.ts:368-371`).
- Por quê: GDD §3 (fases de 1–3 min). Menos de 25 s de ação não deixa a curva subir; o fim vazio corta a
  tensão em vez de fechar com um pico (kishōtenketsu: concluir).
- Proposta: fases de voo sem chefe com 8 cenários (≈ 54 s) e uma "onda final" (elite com 6 de vida e escolta)
  em `width − 700`, com o texto "ÚLTIMA ONDA!".   Dono sugerido: dinamica

### VOO-08 — As 5 fases de voo usam o mesmo roteiro de ondas
- Lente: Theory of Fun (Koster) / Kishōtenketsu   Camada MDA: dinâmica
- Gravidade: S3   Alcance: 5 fases de voo   Custo estimado: M
- Evidência: o tipo de onda é `k % 5` fixo (`src/game/shmup.ts:221-228`): linha → V → par de atiradores →
  linha de diabretes → par + linha, sempre nessa ordem. A semente (`shmupSeed`) só muda a altura `y0` e o
  intervalo, e `shmupDensity` só aperta o espaço (`level.ts:2917-2918`, `2945-2946`, `3008-3009`). As capturas
  `fases/capturas/plane/c3.jpg` e `fases/capturas/stormflight/c3.jpg` mostram a mesma onda (linha de 4 na mesma
  altura, na mesma posição) em fases de mundos diferentes.
- Por quê: diversão é aprender padrões novos; da 2ª fase de voo em diante não há padrão novo, só mais do
  mesmo. P3 pede "ensinar → torcer" por fase.
- Proposta: um campo `shmupWaves` por fase (lista de tipos) e 2 padrões novos para os voos do Reino das Asas:
  "parede com buraco" (coluna de 6 com um vão) e "mergulhadores" (descem em diagonal mirando o jogador).   Dono sugerido: dinamica

### VOO-09 — "Voo na Tempestade" não tem tempestade
- Lente: Imaginação / Juice   Camada MDA: estética
- Gravidade: S3   Alcance: `stormflight`   Custo estimado: M
- Evidência: introdução e falas prometem "Trovão, raio, chuva" (`validacao/qualidade/rodada-1/fases/dossie/stormflight.md`),
  mas o voo só ganha o véu de noite, as estrelas e a lua (`src/scenes/GameScene.ts:3361-3364`); não existe
  chuva nem raio no código de voo (`shmup.ts` inteiro, `GameScene.setupShmup`). As capturas
  `fases/capturas/stormflight/c1.jpg`…`c5.jpg` mostram uma noite limpa com lua cheia, igual à de `flight`.
- Por quê: P3 (cada fase com sua regra) e P4 (texto e imagem coerentes). A única diferença real para `flight` é a
  densidade 1,25.
- Proposta: chuva diagonal em partículas (atrás dos lutadores, alpha 0,35), relâmpago a cada 6–9 s com aviso
  (céu clareia 400 ms antes) que deixa a tela clara 120 ms, e tirar a lua nesta fase.   Dono sugerido: estetica

### VOO-10 — Voador e atirador parecem o mesmo bicho; o atirador dispara sem aviso
- Lente: Lemarchand (atenção reflexa) / Habilidade vs. Sorte   Camada MDA: estética
- Gravidade: S3   Alcance: 5 fases de voo   Custo estimado: P
- Evidência: os dois usam a mesma arte `${enemy}_idle` (`src/game/shmup.ts:241`); o atirador só ganha escala
  0,95 x 0,8 e uma tinta pálida (`:242-244`), e no céu de brasa nem a tinta (`:244` exclui `bee_ember_idle`).
  Em `fases/capturas/stormflight/c5.jpg` os atiradores (à direita, 3 de vida) são quase iguais aos voadores
  (1 de vida). O tiro sai em `shootAt` (`:317-322`) sem brilho, pose nem som antes.
- Por quê: P2. O jogador precisa saber, de relance, quem atira e quem só passa, e quando o tiro vem.
- Proposta: atirador com contorno/anel colorido (0xff5c5c) e uma luz no ferrão que acende 300 ms antes do disparo,
  com `sfx('clack', 1.4)`.   Dono sugerido: estetica

### VOO-11 — Pouco retorno: tiro mudo, acerto no chefe mudo, mesmo som para coisas diferentes, abate sem prêmio
- Lente: Juice / Recompensa   Camada MDA: estética
- Gravidade: S3   Alcance: 5 fases de voo   Custo estimado: P
- Evidência: `fire()` não toca som (`src/game/shmup.ts:512-535`); acerto no chefe só muda o alpha por 90 ms, sem
  som nem faísca (`:448-454`); o grito usa `sfx('boss')` (`:542`), o mesmo da entrada do chefe (`:391`) e da
  troca de parte da barra (`:460`); abate e escudo quebrado usam o mesmo `sfx('hit')` (`:614`, `:648`);
  nenhum abate dá ouro ou pontos (não há `coin`/ouro em `shmup.ts`).
- Por quê: Juice é retorno imediato e exagerado para cada ação; sem som do tiro e sem distinguir eventos, o voo
  parece "frouxo" e o grito parece o chefe chegando.
- Proposta: `sfx('attack', 1.6)` baixo a cada tiro; `sfx('clack')` + faísca `spark` no acerto do chefe; grito com
  `sfx('boom', 1.3)`; escudo quebrado com `sfx('clack', 0.7)`; cada abate solta uma moeda que voa até o HUD
  (`sfx('coin')`, 1 de ouro).   Dono sugerido: estetica

### VOO-12 — A dica cobre o cavaleiro e o ponto de acerto do jogador é invisível
- Lente: Lemarchand / PLAY (usabilidade)   Camada MDA: estética
- Gravidade: S4   Alcance: 5 fases de voo   Custo estimado: P
- Evidência: `fases/capturas/plane/c3.jpg` e `fases/capturas/stormflight/c3.jpg`: a placa da dica (y 126–226)
  corta o anel do grito e a espada da caveira (anel começa em ~y 209). A placa fica em `top + 56`
  (`src/game/shmup.ts:671`) e o jogador começa no meio da faixa (`:193`). O acerto real é um círculo de 16 px
  em `(x, y − 14)` (`:608`) dentro de uma montaria de ~150 px (`:194`, escala 1,2), sem nenhuma marca.
- Por quê: texto por cima do jogador é defeito (PLANO §1, Lemarchand); num jogo de tiro, mostrar o ponto de acerto
  é o que transforma o hitbox justo em confiança.
- Proposta: placa no canto de baixo à direita da faixa (`bottom − 120`) ou o jogador começar em `y = top + 300`;
  ponto branco de 6 px com contorno escuro no centro do acerto enquanto ATACAR estiver segurado.   Dono sugerido: estetica

---

## O que está bom (não estragar)

1. **Hitbox justo**: o jogador só é acertado no miolo (16 px, `shmup.ts:608`) e o tiro inimigo usa o miolo do
   desenho (`shmup.ts:509`). É o certo para tiro na tela; mexer só na visibilidade (VOO-12), não no tamanho.
2. **Respiro no começo**: 2 s invencível piscando (`shmup.ts:207`) e a primeira onda só depois da dica
   (`shmup.ts:216-217`); renascer dá 2,2 s de invencibilidade e devolve o escudo (`shmup.ts:637-641`).
3. **Arte dos tiros**: bola de fogo, mel e orbe com 2 quadros e contorno (`shmup.ts:63-95`), girando na direção
   do voo. O problema é só a cor contra o céu de brasa (VOO-03), não o desenho.
4. **Barra em 3 partes com virada clara**: clarão vermelho, tremor e pausa de 1,2 s ao trocar de parte
   (`shmup.ts:455-462`), e derrota do chefe em cadeia com clarão e orbes (`shmup.ts:473-499`).
5. **Poderes desenhados na própria montaria**: bolha do escudo e arco de carga do grito em volta do cavaleiro,
   com "GRITO PRONTO!" e "ESCUDO!" (`shmup.ts:579-602`; visível em `fases/capturas/plane/c0_entrada.jpg`).
