# Achados — qa-voo (rodada 3)

Lentes: Fluxo (Csikszentmihalyi) e Juice (Jonasson e Purho). Escopo: as 5 fases de voo (`plane`, `flight`,
`skyroute`, `stormflight`, `duskflight`), `src/game/shmup.ts` (736 linhas, sem mudança desde `f3b654b`) e
`GameScene.setupShmup` (`src/scenes/GameScene.ts:3747-3775`). Evidência: `validacao/qualidade/rodada-3/`
(coleta no `7212a3c`; `shmup.ts` é o mesmo no working tree) e código atual.

**Coop**: o modo coop "O Elo Partido" não tem fase de voo (`src/game/coopLevels.ts`, `docs/coop/FASES.md`:
só `coop_1..3` e a arena do Troll); `setupShmup` só esconde `players[0]` (`GameScene.ts:3748-3751`), mas nenhuma
fase coop tem `shmup`, então não há defeito alcançável. Nada de coop nesta lente.

**Verificação da rodada 2**: VOO-03 (tiro legível, atirador fora da lua) está resolvido: halo duplo e miolo
claro (`shmup.ts:63-113`), tiro frio no céu de brasa (`:557`), atirador para em `right − 360` (`:352`); em
`fases/capturas/stormflight/c5.jpg` o atirador de cima só cruza o halo da lua na entrada (~1 s). VOO-01/02 seguem
corrigidos. Todo o resto (VOO-04 a VOO-15) continua igual no código: `git log -- src/game/shmup.ts` não tem
commit depois de `f3b654b`.

---

### VOO-16 — Os robôs "parados" no voo são limitação do robô; as mortes, não (robô e mapa de mortes cegos no voo)
- Lente: Playcentric (evidência) / Fluxo   Camada MDA: dinâmica
- Gravidade: S3   Alcance: 5 fases de voo, todas as rodadas futuras   Custo estimado: P
- Evidência: **o robô sabe voar, mas mede a coisa errada**. `scripts/bots/bot.cjs:37` lê `players[0].x`; no voo
  essa caveira fica escondida e sem corpo (`GameScene.ts:3749-3751`, `p.body.setEnable(false)`) e quem anda é o
  `ShmupSystem` (`shmup.ts:319-321`, `this.x` privado). Logo `x` não muda: `progresso` = 0 (`bot.cjs:120`) e
  `travadoMax` 16–29 (`:106`) nos 3 perfis × 5 fases (`robos/rel_*.json`, entradas `lv` 11, 15, 88, 90, 93) são
  falso positivo. As teclas do robô funcionam no voo (`d` = avançar, `w` = subir, `j` = tiro, `e` = grito,
  `shmup.ts:315-332`), e a prova é que **as mortes são reais**: `deaths` vem de `countStoryDeath`, chamado por
  `host.died()` (`GameScene.ts:3760`, `shmup.ts:688`). Em 20 s por fase (~15 s de ondas, a 1ª entra aos 5,5 s,
  `shmup.ts:254`) morreram: agressivo 2/1/1/2/2, cauteloso 1/2/2/2/2, explorador 1/1/1/1/2 (plane, flight,
  skyroute, stormflight, duskflight), com escudo do morcego (`getPact()` padrão `'bat'`, `progress.ts:300`), ou
  seja 3–4 toques em ~4 ondas. Mas `causas` vem `null` em todas: a morte no voo não entra no mapa de mortes
  (`deaths().add` só na morte da caveira a pé, `GameScene.ts:2413`). O cauteloso nunca atira no voo (ele só ataca
  com `near < 170`, e `s.enemies` fica vazio no voo, `bot.cjs:34`, `:51`).
- Por quê: PLANO §6 (meta "parado ≥ 8 turnos") e §4 (evidência gravada): as 5 fases aparecem na lista de
  "POUCO PROGRESSO E PARADO" (`robos/resumo.txt`) sem estarem travadas, e o balanceamento do voo segue sem dado.
- Proposta: `bot.cjs` `state()`: se `s.shmup`, usar `x = s.shmup.camX`, `alive = s.shmup.alive` e
  `near` pelos `s.shmup.foes`; no voo o cauteloso segura `j`. Em `shmup.die()` chamar um `host.deathAt(x, y)` que
  faz `deaths().add(id, x, y, 'hit')`. Resumo: listar o voo à parte enquanto isso não entra.   Dono sugerido: dinamica

### VOO-04 — Em pé (retrato) o tempo de reação cai pela metade (sem mudança)
- Lente: Fluxo (ansiedade)   Camada MDA: dinâmica
- Gravidade: S2   Alcance: 5 fases de voo no celular em pé   Custo estimado: M
- Evidência: nenhuma velocidade nem a densidade olham `halfView()`: jogador nasce em `left + 220`
  (`shmup.ts:229`), inimigos em `right + 60` (`:295`, `:298`, `:303-304`), atirador para em `right − 360`
  (`:352`) e atira a 360 px/s (`:360`). Em paisagem (tela 1280) o tiro do atirador percorre ~700 px até o
  jogador (~1,9 s); em pé (`halfView` ≈ 337, tela ≈ 674) o atirador fica a ~94 px do jogador **na mesma faixa**
  (`674 − 360 − 220`), tiro em ~0,3 s, e na rota abelha são 3 tiros a cada 0,95 s (`:357-360`). Continua sem
  captura de voo em retrato (`capturas/telas/` só tem menus; `fases/` só paisagem).
- Por quê: GDD §3 (celular em pé é plataforma-alvo) e P2: girar o aparelho muda a dificuldade.
- Proposta: `stop = right − max(160, halfView × 0,56)`; velocidades de inimigos e tiros × `max(0,7, halfView/640)`;
  jogador começa em `left + min(220, halfView × 0,33)`; incluir `plane` em retrato no coletor.   Dono sugerido: dinamica

### VOO-05 — Todo robô acaba colado na borda direita, a 140 px de onde os inimigos nascem (sem mudança, agora com robô)
- Lente: Habilidade vs. Sorte   Camada MDA: mecânica
- Gravidade: S3   Alcance: 5 fases de voo   Custo estimado: P
- Evidência: o jogador vai até `right − 80` (`shmup.ts:321`) e os inimigos nascem em `right + 60` sem aviso
  (`:295`, `:298`, `:303-304`). Os 3 robôs seguram ou tocam `d` todo turno (`bot.cjs:43`, `:59`, `:64`), e
  com `speed` 390 (`:128`) chegam à borda em 2–3 s; o explorador ainda sobe (`w`) até `top + 40` (`:322`), o
  canto exato onde o par de atiradores nasce (`top + 90`, `:301-303`). Resultado: 1–2 mortes em ~15 s de ondas
  em todas as 15 corridas (VOO-16). É o instinto de quem joga "para a frente".
- Por quê: P2: morrer para algo que não estava na tela é sorte, não leitura.
- Proposta: limitar o jogador a `right − 220` (≈ 0,6 s de reação a 350 px/s relativos) e uma seta piscando 300 ms
  na borda onde cada onda vai entrar (antes do `spawn`).   Dono sugerido: mecanica

### VOO-14 — Dá para morrer depois de derrotar o chefe (capangas seguem vivos na explosão) (sem mudança)
- Lente: Recompensa / Habilidade vs. Sorte   Camada MDA: mecânica
- Gravidade: S3   Alcance: `plane`, `flight`   Custo estimado: P
- Evidência: o ataque 3 do chefe invoca `this.line('bat', 3|4, y)` com atraso de 280 ms por morcego
  (`shmup.ts:487`, `:295`); `bossDown` apaga só os tiros (`:527`) e `done = true` só sai 1,5 s depois
  (`:535`, `:547`). O `spawn` atrasado só desiste se `done` (`:274`), e `hits()` só ignora contato com `done`
  (`:663`). Nesses 1,5 s um capanga mata e conta vida (`:675`, `:688`).
- Por quê: o momento do triunfo não pode punir (mesmo defeito que a R1-03 tirou dos chefes a pé).
- Proposta: em `bossDown`, `pop()` em todos os `foes`, `invulnUntil = Infinity`, e `spawn` desistir também com
  `this.boss?.dying`.   Dono sugerido: mecanica

### VOO-13 — O grito sônico tira 3 de 240 do chefe (sem mudança)
- Lente: Juice / Interesting choices   Camada MDA: mecânica
- Gravidade: S3   Alcance: `plane`, `flight` na rota morcego (a padrão)   Custo estimado: P
- Evidência: `b.hp - 3` (`shmup.ts:628`) contra vida 240/300 (`shmupBossHp`, `:156-159`): 1,25% / 1% da barra,
  menos de 0,2 s de tiro normal, com recarga de 6 s (`:132`). O grito toca `sfx('boss')` e treme a tela (`:599`),
  prometendo um golpe forte que a barra não mostra.
- Por quê: Juice pede que o efeito confirme o tamanho da ação; o poder especial perde o papel de virada.
- Proposta: `ceil(max × 0,05)` (12/15) no chefe, com número "−12" grande; manter 2 nos comuns (`:623`).   Dono sugerido: mecanica

### VOO-07 — A fase de voo dura ~34 s, 22,6 s de ondas e ~6 s de céu vazio no fim (sem mudança)
- Lente: Fluxo / Kishōtenketsu   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `skyroute`, `stormflight`, `duskflight` (e o trecho antes do chefe em `plane`)   Custo estimado: P
- Evidência: `FLY` = 5 cenários (`level.ts:2896`), `fases_log.txt:4` e `:20` ("plane (5 cenários)",
  "stormflight (5 cenários)"): (6400 − 1280) ÷ 150 = **34,1 s** de rolagem; ondas de 2105 px (`shmup.ts:254`)
  até `width − 900` (`:252`) = 22,6 s; os últimos 900 px (6 s) sem onda nova até o "CÉU LIMPO!" (`:406-410`).
  Pela média do sorteio (`:266`): ~9 ondas em `skyroute`, ~12 em `stormflight`, ~13 em `duskflight`.
- Por quê: GDD §3 (fases de 1–3 min) e kishōtenketsu (concluir com pico, não com vazio).
- Proposta: `FLY` com 8 cenários (≈ 54 s) e uma "ÚLTIMA ONDA!" (atirador elite de 6 de vida com escolta) em
  `width − 700`.   Dono sugerido: dinamica

### VOO-08 — As 5 fases usam o mesmo roteiro; "Rota do Vento" sem vento e "mais fortes" que não são (ampliado)
- Lente: Theory of Fun (Koster) / Ludonarrativa   Camada MDA: dinâmica
- Gravidade: S3   Alcance: 5 fases de voo   Custo estimado: M
- Evidência: tipo da onda = `k % 5` (`shmup.ts:258-265`); semente e densidade só mudam altura e espaçamento.
  `fases/capturas/plane/c5.jpg` e `stormflight/c5.jpg` (rodada 3) mostram o mesmo V de 5 na mesma posição
  (≈ x 330–520 / 590–770) com sementes diferentes. Novo: `skyroute` chama "Rota do Vento" e não há vento no voo
  (nenhuma referência a vento em `shmup.ts`); `duskflight` promete "Muitos inimigos, e **mais fortes**"
  (`level.ts:3008`), mas a vida só muda pela montaria (`shmup.ts:282`), só a densidade sobe (1,4).
  `skyroute` e `duskflight` têm o mesmo céu de dia (`shmupDay`, `GameScene.ts:3771`): "entardecer" sem pôr do sol.
- Por quê: diversão é aprender padrão novo (P3); o texto promete uma regra que a mecânica não cumpre (P4).
- Proposta: campo `shmupWaves` por fase e um padrão novo por fase do Reino das Asas: `skyroute` com rajada de vento
  (empurra jogador e tiros 80 px/s para baixo por 2 s, com setas antes), `duskflight` com `shmupHp: 1` e véu
  laranja/rosa; "parede com buraco" e "mergulhadores" para `stormflight`.   Dono sugerido: dinamica

### VOO-09 — "Voo na Tempestade" continua sem tempestade (sem mudança)
- Lente: Imaginação / Juice   Camada MDA: estética
- Gravidade: S3   Alcance: `stormflight`   Custo estimado: M
- Evidência: `setupShmup` só põe véu 0x0b1030 e `nightSky` (estrelas e lua) (`GameScene.ts:3773-3774`,
  `:3778-3786`). `fases/capturas/stormflight/c4.jpg` e `c5.jpg` (rodada 3): noite limpa, lua cheia, estrelas;
  a intro diz "no meio da tempestade" (`level.ts:2946`). Era pendência da R2 ("recaptura de `stormflight/c5`").
- Por quê: P3 e P4: texto e imagem precisam contar a mesma coisa.
- Proposta: chuva diagonal em partículas (alpha 0,35, atrás dos lutadores), relâmpago a cada 6–9 s com aviso
  (céu clareia 400 ms antes, clarão de 120 ms, sem flash forte: ver aviso de flashes) e sem lua nesta fase.   Dono sugerido: estetica

### VOO-06 — Recusar o acordo (abelha) é punição dupla e a abelha não tem especial (sem mudança)
- Lente: Interesting choices (Sid Meier)   Camada MDA: mecânica
- Gravidade: S3   Alcance: 5 fases de voo na rota abelha   Custo estimado: M
- Evidência: abelha 300 × 390 de velocidade, tiro a cada 260 × 190 ms, sem leque, grito nem escudo
  (`shmup.ts:128-129`); `hard` (`:227`) soma +2 por linha, ondas 28% mais juntas (`:266`), +1 de vida em todos
  (`:282`), 3 tiros a cada 0,95 s (`:357-360`) e chefe 15% mais rápido. O botão GRITO some do toque na rota
  abelha (`UIScene.ts:179`), mas PEGAR/DEFENDER não fazem nada.
- Por quê: escolha sem troca é um seletor de dificuldade escondido na história.
- Proposta: ferrão que atravessa 2 inimigos e "rastro de mel" em PEGAR (recarga 8 s, tiros inimigos lentos 2 s);
  tirar o +1 de vida dos inimigos e manter o resto do `hard`.   Dono sugerido: mecanica

### VOO-10 — Atirador igual ao voador, disparo sem pose e tiro do jogador mudo (parte resolvida)
- Lente: Lemarchand (atenção reflexa) / Juice   Camada MDA: estética
- Gravidade: S3   Alcance: 5 fases de voo   Custo estimado: P
- Evidência: atirador (3 de vida) e voador (1) usam a mesma arte (`shmup.ts:278`), só escala e tinta (`:279-281`);
  no céu de brasa nem a tinta. `fases/capturas/stormflight/c5.jpg`: o atirador de baixo (≈ 1100, 490) é igual às
  abelhas do V; `plane/c5.jpg`: todas iguais. O R2-07 deu som ao disparo inimigo, mas é o `sfx('select', 0.55)`
  (`:561`), o clique de menu. `fire()` (`:569-592`) continua sem som; abate e escudo quebrado usam o mesmo
  `sfx('hit')`; abate não dá ouro.
- Por quê: P2 (saber de relance quem atira e quando) e Juice (cada ação com retorno próprio).
- Proposta: atirador com anel 0xff5c5c e brilho no ferrão 300 ms antes do disparo; disparo inimigo com som próprio
  (não o de menu); `sfx('attack', 1.6)` baixo no tiro do jogador; moeda de 1 por abate.   Dono sugerido: estetica

### VOO-15 — Em pé, o bote do chefe atravessa a tela e o chefe teleporta (sem mudança)
- Lente: Fluxo / Juice   Camada MDA: dinâmica
- Gravidade: S3   Alcance: chefes de voo em retrato   Custo estimado: P
- Evidência: `homeX = right − 200` (`shmup.ts:442`), bote a 900 px/s por 0,9 s = 810 px (`:455`); em pé (tela
  ≈ 674) ele sai pela esquerda e, quando o bote acaba, `Math.max(b.sprite.x, left + 200)` (`:456`) o põe de volta
  num quadro: salto de ~470 px.
- Por quê: P2 e GDD §3: o teleporte quebra a leitura que o aviso de 450 ms acabou de ensinar.
- Proposta: distância do bote `min(810, halfView × 2 − 260)` (duração = distância ÷ 900) e volta com `Linear`.   Dono sugerido: dinamica

### VOO-12 — A dica corta o anel do grito e o ponto de acerto é invisível (sem mudança)
- Lente: Lemarchand / PLAY   Camada MDA: estética
- Gravidade: S4   Alcance: 5 fases de voo   Custo estimado: P
- Evidência: `fases/capturas/plane/c3.jpg` e `stormflight/c4.jpg` (rodada 3): a placa (y ≈ 126–226) corta o
  topo do anel de carga (raio 86 em `y − 20`, topo ≈ 209) e encosta na espada da caveira. Placa em `top + 56`
  (`shmup.ts:728`); jogador nasce no meio da faixa (`:230`). O acerto real é um círculo de 16 px em
  `(x, y − 14)` (`:665`), sem marca.
- Por quê: texto por cima do jogador é defeito (PLANO §1 e §6).
- Proposta: placa em `bottom − 120` à direita do retrato do HUD; ponto branco de 6 px com contorno enquanto ATACAR
  estiver segurado.   Dono sugerido: estetica

---

## O que está bom (não estragar)

1. **R2-07 funcionou na leitura**: tiros inimigos com halo duplo 0x1d1a2b e miolo 0xfff2a0 (`shmup.ts:63-113`),
   tiro frio violeta no céu de brasa (`:557`) e atirador parado fora do disco da lua (`:352`). Mudar a arte do
   atirador (VOO-10), não a do tiro.
2. **Contraste dos inimigos contra os dois céus**: abelhas de brasa vermelhas no laranja (`plane/c3.jpg`, `c5.jpg`)
   e abelhas amarelas no azul da noite (`stormflight/c4.jpg`) se leem de longe.
3. **Hitbox justo e respiro**: miolo de 16 px (`:665`), 2 s invencível no começo e 2,2 s ao renascer com escudo de
   volta (`:689-699`), primeira onda só depois da dica (`:254`).
4. **Bote do chefe em duas etapas** (recuo, piscar, "!" e som, `:444-452`, `:481-484`) e vida pela montaria
   (`:156-159`): ajustar só o retrato (VOO-15) e o grito (VOO-13).
5. **Toque no voo**: manche e TIRO no lugar dos botões, GRITO só na rota morcego (`touch.ts:47-57`, `UIScene.ts:179`),
   e Tiro automático na aba AJUDA (`shmup.ts:326`).
