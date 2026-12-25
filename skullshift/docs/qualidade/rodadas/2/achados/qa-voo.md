# Achados — qa-voo (rodada 2)

Lentes: Fluxo (Csikszentmihalyi) e Juice (Jonasson e Purho). Escopo: as 5 fases de voo (`plane`, `flight`,
`skyroute`, `stormflight`, `duskflight`), todas em `src/game/shmup.ts` (702 linhas) e
`GameScene.setupShmup` (`src/scenes/GameScene.ts:3359-3401`).
Evidência: código, capturas de `plane` e `stormflight` em `validacao/qualidade/rodada-2/fases/capturas/`
(paisagem, jogador parado). **Lacuna**: nesta rodada os robôs só rodaram 3 fases (`shore`, `cave`, `key1`,
ver `validacao/qualidade/rodada-2/robos/rel_*.json`), então não há mortes de voo medidas; não há captura de
voo em retrato nem de chefe de voo. Contrastes medidos com WCAG nas capturas da rodada 2.

**Verificação da rodada 1**: VOO-01 (vida do chefe) e VOO-02 (aviso do bote) estão corrigidos
(`shmup.ts:126-138`, `:419-427`, `:454-457`). Todo o resto (VOO-03 a VOO-12) continua igual no código.
Três achados novos (VOO-13, VOO-14, VOO-15), dois deles efeitos colaterais da R1-08.

Contas: rolagem `SCROLL = 150` px/s (`shmup.ts:167`); faixa jogável y 70–560 (`GameScene.ts:3369-3370`);
`halfView` 640 em paisagem e ≈ 337 em pé (`src/config.ts:73`).

---

### VOO-03 — Tiros inimigos se perdem no céu; na noite, o atirador de cima estaciona sempre em cima da lua
- Lente: Juice (sem esconder a leitura) / Lemarchand   Camada MDA: estética
- Gravidade: S2   Alcance: `plane`, `duskflight`, `skyroute` (céu claro) e `flight`, `stormflight` (lua)   Custo estimado: P
- Evidência: cores dos tiros sem mudança (`src/game/shmup.ts:65-94`). Medido na rodada 2:
  céu de brasa (`fases/capturas/plane/c5.jpg`, pixel 500,450 = rgb 207,136,92): bola de fogo 0xff5a1a
  **1,09:1**, orbe 0xff4a5a 1,15:1, mel 0xffb428 1,61:1; no alto da tela (640,120) o mel escuro 0xc06a08
  dá **1,00:1**. Céu noturno (`stormflight/c5.jpg`, 640,450 = rgb 87,112,142): mel escuro 1,29:1, bola
  de fogo 1,64:1; sobre a lua (1040,150): mel 1,52:1. Novo nesta rodada: em `stormflight/c5.jpg` o atirador
  de cima está **dentro do halo da lua** (x ≈ 1115, y ≈ 180). Não é acaso: o par nasce em `top + 90` = y 160
  (`shmup.ts:278`), oscila ±30 (`:330`) e para em `right − 160` = x de tela 1120 (`:327`); a lua fica fixa em
  x de tela `W − 220` = 1060, y 150, halo de raio 90 (`GameScene.ts:3394-3396`, `setScrollFactor(0, 1)`).
  Em toda onda de atiradores das fases noturnas o tiro de mel sai de cima da lua. Só o contorno 0x1d1a2b
  (4,2–14,5:1) separa o tiro do fundo, e ele tem 1 px × 3.
- Por quê: P2 (ler e reagir) e a meta de leitura do PLANO §6 (≥ 4,5:1 para o que importa).
- Proposta: halo escuro de 2 px (0x1d1a2b) + miolo claro 0xfff2a0 em todo tiro inimigo; no céu de brasa,
  tiro de cor fria (violeta 0xb07aff com núcleo branco); mover a lua para `W − 520, 110` ou parar o atirador
  de cima em `right − 260`.   Dono sugerido: estetica

### VOO-04 — Em pé (retrato) o tempo de reação cai pela metade (sem mudança)
- Lente: Fluxo (ansiedade)   Camada MDA: dinâmica
- Gravidade: S2   Alcance: 5 fases de voo no celular em pé   Custo estimado: M
- Evidência: código igual ao da rodada 1. Jogador começa em `left + 220` (`shmup.ts:206`), inimigos nascem em
  `right + 60` (`:272`, `:275`, `:280`): 1120 px em paisagem, **514 px** em pé (3,2 s → 1,5 s para um voador a
  350 px/s relativos). O atirador para em `right − 160` (`:327`): seu tiro de 360 px/s (`:335`) chega em
  2,5 s em paisagem e **0,8 s** em pé (3 tiros a cada 0,95 s na rota abelha, `:332-334`). Nenhuma velocidade nem
  a densidade (`:243`) olham `halfView()`. Continua sem captura de voo em retrato no pacote.
- Por quê: GDD §3 (celular em pé é plataforma-alvo) e P2: girar o aparelho muda a dificuldade.
- Proposta: no retrato, multiplicar velocidades de inimigos e tiros por `max(0,7, halfView/640)`, atirador
  parar em `right − 100`, jogador começar em `left + 120`; incluir `plane` em retrato no coletor.   Dono sugerido: dinamica

### VOO-13 — Depois da R1-08 o grito sônico ficou inútil contra o chefe (3 de 240)
- Lente: Juice / Interesting choices   Camada MDA: mecânica
- Gravidade: S3   Alcance: `plane`, `flight` na rota morcego (a padrão)   Custo estimado: P
- Evidência: a vida do chefe subiu de 60/90 para 240/300 (`src/game/shmup.ts:135-138`), mas o grito ainda tira
  **3** (`:594`): era 5% da barra, agora **1,25%** (1% no Rei das Abelhas). Recarga de 6 s (`:111`, `:563`) numa
  luta de ~15–19 s = 2 a 3 gritos = 6–9 de vida, menos de 1 s de tiro normal (15,8 acertos/s, comentário em
  `:130`). O grito também apaga tiros, mas os ataques do chefe vêm a cada 2,2/1,5 s (`:441`) e o anel tem
  raio 380 (`:567`): defensivamente ainda serve; ofensivamente o "GRITO PRONTO!" (`:623`) vira ruído.
  Os 3 de dano ainda tocam `sfx('boss')` e tremem a tela (`:565-566`), prometendo um golpe forte que a barra
  quase não mostra.
- Por quê: Juice pede que o efeito confirme o tamanho da ação; o poder especial perde o papel de "virada"
  na luta que o GDD §2 dá aos chefes (padrões e janelas de punição).
- Proposta: dano do grito no chefe proporcional à vida (`ceil(max × 0,05)` = 12/15) e um número grande
  "−12" no chefe; manter 2 nos inimigos comuns.   Dono sugerido: mecanica

### VOO-14 — Dá para morrer depois de derrotar o chefe (capangas do chefe continuam vivos na explosão)
- Lente: Habilidade vs. Sorte / Recompensa   Camada MDA: mecânica
- Gravidade: S3   Alcance: `plane`, `flight` (todos os chefes de voo)   Custo estimado: P
- Evidência: o ataque 3 do chefe chama `this.line('bat', 3 ou 4, y)` (`src/game/shmup.ts:458-460`), e esse
  ataque está no pool das partes II e III (`stagePool`, `src/game/boss.ts:76-81`, com 4 padrões: parte I
  = [0,1], parte II = [2,3], parte III = todos). Na derrota, `bossDown` apaga só os **tiros** inimigos
  (`shmup.ts:500`), não os `foes`; `this.done = true` só vem 1,5 s depois (`:508-520`), e `hits()` só ignora
  o contato quando `done` (`:629`). Logo, durante os 1,5 s de explosões em cadeia um capanga invocado no
  último ataque ainda colide e mata: `die()` chama `host.died()` (`:654`), que conta morte da história
  (`GameScene.ts:3371`, `countStoryDeath`), e a vitória sai do mesmo jeito em `:521`. Com escudo gasto e sem
  invencibilidade, perder uma vida na tela de vitória é provável quando a parte III dura ~5 s
  (80 de vida ÷ 15,8/s) e a invocação vem a cada 1,5 s.
- Por quê: P2 e Recompensa: o momento do triunfo não pode punir. Mesmo defeito que a R1-03 corrigiu nos chefes
  a pé (capangas que sobram).
- Proposta: em `bossDown`, estourar todos os `foes` com `pop()` (ficam fogos da vitória) e pôr
  `invulnUntil = Infinity`; parar de invocar (`waves`/`spawn`) quando `boss.dying`.   Dono sugerido: mecanica

### VOO-15 — Em pé, o bote do chefe atravessa a tela inteira e o chefe teleporta de volta
- Lente: Fluxo / Juice   Camada MDA: dinâmica
- Gravidade: S3   Alcance: chefes de voo em retrato   Custo estimado: P
- Evidência: o chefe fica em `homeX = right − 200` (`src/game/shmup.ts:417`), recua 140 px/s × 0,45 s = 63 px
  no aviso (`:422`) e avança 900 px/s × 0,9 s = **810 px** (`:426`, `:430`). Em paisagem (tela 1280) ele para em
  `left + 333`: quem está atrás (x < `left + 227`) escapa também para os lados. Em pé (tela ≈ 674) ele chega a
  `left − 273`, **fora da tela**, e no fim do bote é posto em `left + 200` (`:431`, `Math.max` só aplicado
  quando `dashing <= 0`): um salto visível de ~470 px num quadro, e o bote varre a tela toda, só dá para
  desviar na vertical (raio de contato `30 × 3 + 16` = 106 px no Diabrete, `:492`).
- Por quê: P2 (ameaça legível) e GDD §3 (retrato é alvo). O teleporte quebra a leitura do movimento que o
  aviso de 450 ms acabou de ensinar.
- Proposta: distância do bote `min(810, (halfView × 2) − 260)` (duração = distância ÷ 900) e voltar com
  `Linear` em vez do `Math.max`.   Dono sugerido: dinamica

### VOO-05 — Inimigos nascem a 140 px do jogador colado na borda direita (sem mudança)
- Lente: Habilidade vs. Sorte   Camada MDA: mecânica
- Gravidade: S3   Alcance: 5 fases de voo   Custo estimado: P
- Evidência: o jogador ainda vai até `right − 80` (`src/game/shmup.ts:298`) e os inimigos nascem em
  `right + 60` sem aviso (`:272`, `:275`, `:280-281`): 140 px, ~0,4 s de reação. Na rodada 1 os robôs morreram
  nessas janelas (`rodada-1/robos/rel_agressivo.json`: `flight` 1, `stormflight` 1); nesta rodada não há robô de
  voo para confirmar ou desmentir (lacuna acima). Com escudo, uma linha de 3–5 a 280 ms (`:272`) quebra o
  escudo e mata logo após os 1,2 s de invencibilidade (`:636`).
- Por quê: P2. Avançar é o instinto do jogador agressivo; morrer para algo que não estava na tela é sorte.
- Proposta: limitar o jogador a `right − 220` e uma seta piscando 300 ms na borda onde cada onda vai entrar.
  Coletor: voltar a rodar os robôs nas 5 fases de voo.   Dono sugerido: mecanica

### VOO-06 — Recusar o acordo (abelha) é punição dupla e a abelha não tem poder especial (sem mudança)
- Lente: Interesting choices (Sid Meier) / Fluxo   Camada MDA: mecânica
- Gravidade: S3   Alcance: 5 fases de voo na rota abelha   Custo estimado: M
- Evidência: `src/game/shmup.ts:107-108` (abelha 300 x 390 de velocidade, 260 x 190 ms, tiro simples, sem
  grito nem escudo); `hard = pact === 'bee'` (`:204`) dá +2 por linha (`:237`), ondas 28% mais juntas
  (`:243`), +1 de vida em todos (`:259`), atiradores com 3 tiros a cada 0,95 s (`:332-334`), chefe 15% mais
  rápido (`:441`) e o anel de 14 tiros (`:461-467`). PEGAR/DEFENDER não fazem nada (`:308`) e a dica só fala
  de voar e atirar (`:686`). Continua no backlog (DIF-03, `rodadas/1/RELATORIO.md`).
- Por quê: escolha sem troca não é escolha; é um seletor de dificuldade escondido na história.
- Proposta: ferrão que atravessa 2 inimigos e "rastro de mel" em PEGAR/DEFENDER (recarga 8 s, tiros
  inimigos lentos 2 s); tirar o +1 de vida dos inimigos e manter o resto do `hard`.   Dono sugerido: mecanica

### VOO-07 — A fase de voo dura ~34 s e termina com ~6 s de céu vazio (sem mudança)
- Lente: Fluxo / Recompensa   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `skyroute`, `stormflight`, `duskflight` (e o trecho antes do chefe em `plane`/`flight`)   Custo estimado: P
- Evidência: `validacao/qualidade/rodada-2/fases_log.txt` linhas 4 e 20 ("plane (5 cenários)",
  "stormflight (5 cenários)") → (6400 − 1280) ÷ 150 = **34 s**. Ondas de 2105 px (`shmup.ts:231`) até
  `width − 900` (`:229`): ~22,6 s de ação e ~6 s vazios antes do "CÉU LIMPO!" (`:382-385`).
- Por quê: GDD §3 (fases de 1–3 min) e kishōtenketsu (concluir com pico, não com vazio).
- Proposta: 8 cenários nas fases sem chefe (≈ 54 s) e uma "ÚLTIMA ONDA!" (elite com 6 de vida e escolta) em
  `width − 700`.   Dono sugerido: dinamica

### VOO-08 — As 5 fases de voo usam o mesmo roteiro de ondas (sem mudança, reconfirmado)
- Lente: Theory of Fun (Koster) / Kishōtenketsu   Camada MDA: dinâmica
- Gravidade: S3   Alcance: 5 fases de voo   Custo estimado: M
- Evidência: tipo da onda = `k % 5` (`src/game/shmup.ts:235-242`); semente e densidade só mudam altura e
  espaço. As capturas da rodada 2 repetem o padrão: `plane/c3.jpg` e `stormflight/c3.jpg` mostram a mesma
  linha de 4 em diagonal (≈ x 850–1020, y 160–310); `plane/c5.jpg` e `stormflight/c5.jpg` mostram o mesmo V
  de 5 na mesma posição (≈ x 330–480 / 590–740), com sementes diferentes (`plane` usa a padrão,
  `stormflight` usa `voo-na-tempestade`, `src/game/level.ts:2945`).
- Por quê: diversão é aprender padrão novo; da 2ª fase de voo em diante só há "mais do mesmo" (P3).
- Proposta: campo `shmupWaves` por fase e 2 padrões novos para o Reino das Asas: "parede com buraco" (coluna
  de 6 com um vão) e "mergulhadores" (diagonal mirando o jogador).   Dono sugerido: dinamica

### VOO-09 — "Voo na Tempestade" não tem tempestade (sem mudança)
- Lente: Imaginação / Juice   Camada MDA: estética
- Gravidade: S3   Alcance: `stormflight`   Custo estimado: M
- Evidência: o dossiê promete trovão, raio e chuva (`validacao/qualidade/rodada-2/fases/dossie/stormflight.md`),
  mas `setupShmup` só põe véu 0x0b1030 e `nightSky` (estrelas e lua) (`src/scenes/GameScene.ts:3383-3386`,
  `3390-3397`); não há chuva nem raio no código de voo. `stormflight/c3.jpg` e `c5.jpg`: noite limpa com lua
  cheia e estrelas.
- Por quê: P3 (cada fase com sua regra) e P4 (texto e imagem coerentes).
- Proposta: chuva diagonal em partículas (alpha 0,35, atrás dos lutadores), relâmpago a cada 6–9 s com aviso
  (céu clareia 400 ms antes, clarão de 120 ms) e sem lua nesta fase (resolve também parte de VOO-03).   Dono sugerido: estetica

### VOO-10 — Atirador igual ao voador, disparo sem aviso e quase nenhum retorno sonoro (VOO-10 + VOO-11 da rodada 1)
- Lente: Lemarchand (atenção reflexa) / Juice   Camada MDA: estética
- Gravidade: S3   Alcance: 5 fases de voo   Custo estimado: P
- Evidência: atirador e voador usam a mesma arte (`src/game/shmup.ts:255`), só escala 0,95 x 0,8 e tinta
  (`:256-258`); no céu de brasa nem a tinta (`:258` exclui `bee_ember_idle`). Em `stormflight/c5.jpg` os
  atiradores (direita, 3 de vida) só se distinguem dos voadores (1 de vida) pela posição; em `plane/c5.jpg`
  todos são abelhas de brasa iguais. O disparo (`:331-336`) sai sem brilho, pose nem som. Retorno: `fire()`
  sem som (`:535-558`); acerto no chefe só muda o alpha 90 ms (`:477`); `sfx('boss')` serve para entrada do
  chefe (`:404`), troca de parte (`:483`) e grito (`:565`); abate e escudo quebrado usam o mesmo `sfx('hit')`
  (`:637`, `:671`); abate não dá ouro.
- Por quê: P2 (saber de relance quem atira e quando) e Juice (cada ação com retorno próprio).
- Proposta: atirador com anel 0xff5c5c e luz no ferrão 300 ms antes do disparo + `sfx('clack', 1.4)`;
  `sfx('attack', 1.6)` baixo no tiro; `sfx('clack')` + faísca no acerto do chefe; grito com `sfx('boom', 1.3)`;
  moeda de 1 de ouro por abate (`sfx('coin')`).   Dono sugerido: estetica

### VOO-12 — A dica cobre o anel do grito e o ponto de acerto do jogador é invisível (sem mudança)
- Lente: Lemarchand / PLAY (usabilidade)   Camada MDA: estética
- Gravidade: S4   Alcance: 5 fases de voo   Custo estimado: P
- Evidência: `fases/capturas/plane/c3.jpg` e `stormflight/c3.jpg` (rodada 2): a placa (y 126–226) corta o
  topo do anel de carga do grito (raio 86 em `y − 20`, topo ≈ y 209) e encosta na espada da caveira. Placa em
  `top + 56` (`src/game/shmup.ts:694`), jogador começa no meio da faixa (`:207`). O acerto real é um círculo
  de 16 px em `(x, y − 14)` (`:631`), sem marca.
- Por quê: texto por cima do jogador é defeito (PLANO §1); mostrar o ponto de acerto dá confiança ao hitbox justo.
- Proposta: placa em `bottom − 120` à direita do retrato do HUD, ou jogador começar em `top + 300`; ponto
  branco de 6 px com contorno escuro enquanto ATACAR estiver segurado.   Dono sugerido: estetica

---

## O que está bom (não estragar)

1. **R1-08 funcionou**: bote em duas etapas com recuo, piscar vermelho e "!" por 450 ms antes da investida
   (`shmup.ts:419-427`, `:454-457`) e vida pela montaria (`:135-138`). A barra em 3 partes agora tem tempo de
   aparecer. Ajustar só o grito (VOO-13) e o retrato (VOO-15), não a vida.
2. **Hitbox justo**: o jogador só é acertado no miolo de 16 px (`:631`) e os tiros inimigos usam o miolo do
   desenho (`:532`). Mexer na visibilidade (VOO-12), não no tamanho.
3. **Respiro no começo e ao renascer**: 2 s invencível (`:221`), primeira onda depois da dica (`:231`),
   renascer com 2,2 s de invencibilidade e escudo de volta (`:655-664`).
4. **Virada de parte e derrota do chefe com peso**: clarão vermelho, tremor e pausa de 1,2 s (`:479-486`);
   derrota em cadeia com clarão e orbes (`:496-523`).
5. **Poderes desenhados na montaria e silhuetas fortes**: bolha do escudo e arco de carga do grito em volta do
   cavaleiro (`:602-625`; `plane/c0_entrada.jpg`); os inimigos (abelhas de brasa, abelhas da noite) se leem bem
   contra os dois céus nas capturas, o problema é só o tiro (VOO-03).
