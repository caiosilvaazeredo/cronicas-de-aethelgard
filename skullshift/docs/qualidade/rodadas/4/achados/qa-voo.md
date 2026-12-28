# Achados — qa-voo (rodada 4)

Lentes: Fluxo e Juice. Escopo: as 5 fases de voo (`plane`, `flight`, `skyroute`, `stormflight`, `duskflight`),
`src/game/shmup.ts` (780 linhas) e `GameScene.setupShmup` (`src/scenes/GameScene.ts:3779-3807`).
Evidência: `validacao/qualidade/rodada-4/` (coleta no `0091dcb`) e o código atual da árvore.

**O que mudou desde a coleta**: só a arte (`2664fed`). Escudo, medidor do grito e anel do grito agora são de pixel
(`shmup.ts:117-158`, `:280-291`, `:652-668`, `:685-703`). As capturas ainda mostram o aro amarelo e a bolha com
degradê antigos, por isso não entram aqui como problema. A lógica do voo é a mesma da rodada 3: entre `7212a3c` e
`0091dcb` o `shmup.ts` não mudou. Os itens VOO-04 a VOO-15 continuam abertos, agora com as linhas novas.
Não repito o que outros testadores já registraram: a placa de dica com tecla fixa e por cima do medidor (QI4-08,
A11Y4-09) e o som do tiro do jogador e do disparo inimigo (AU-08, AU-03).

**"Segundo P1 parado na nuvem" (`fases/capturas/stormflight/c2.jpg`, também em `plane/c2.jpg`): é defeito do
coletor, não do jogo.** Detalhes no VOO-18.

---

### VOO-17 — Nenhuma fala nem lembrança aparece dentro das fases de voo (a fila trava na 1ª fala) (novo)
- Lente: Ludonarrativa / Kishōtenketsu   Camada MDA: estética
- Gravidade: S2   Alcance: as 5 fases de voo, 13 falas, 3 delas lembranças (`skyroute`, `stormflight`, `duskflight`)   Custo estimado: P
- Evidência: no voo a caveira a pé fica parada no ponto de partida, escondida e sem corpo
  (`GameScene.ts:3780-3782`). As falas do voo saem por tempo: `6000 + cenário × 13000` ms (`GameScene.ts:1811`,
  `:1816`). Toda fase de voo começa com uma fala de Ossian (`'s'`) no cenário 1 (`src/data/beats.ts:379-427`), que
  vence aos 19 s. A essa altura a câmera já está ~2800 px à frente. A regra "Ossian só fala com ele inteiro no quadro"
  (`GameScene.ts:1833-1837`) olha `players[0].x` (a caveira escondida), devolve a fala para o **início** da fila
  (`unshift`) e tenta de novo a cada 400 ms. Isso nunca acaba, e a lembrança (`'f'`) e a fala do Hex (`'x'`) que vêm
  atrás ficam presas. Mesmo destravada, a fala do cenário 3 vence aos 45 s, depois do fim de uma fase sem chefe
  (~34 s, VOO-07). E o balão seguiria a caveira escondida (`:1841`), não a montaria. Os dossiês (`fases/dossie/stormflight.md`,
  "Falas dentro da fase") e o qa-narrativa citam essas falas como se o jogador as visse.
- Por quê: P4 (história contada jogando). As lembranças são o arco da memória de Ossian, e o voo as perde todas.
- Proposta: em `updateBeats`, se `this.shmup`, pular o teste de "no quadro" e ancorar o balão num `shmup.riderPos()`
  (x e y da montaria, `shmup.ts:385`). Quando a fala não puder sair, devolver ao **fim** da fila (`push`), não ao
  início. No voo, usar `4000 + cenário × 8000` ms (cenário 3 aos 28 s). Teste: em `stormflight`, aos 30 s,
  `beatsLeft` e `beatQueue` vazios.   Dono sugerido: roteiro (com mecanica)

### VOO-04 — Em pé (retrato), menos tempo de reação e o bote do chefe teleporta (sem mudança; inclui VOO-15)
- Lente: Fluxo (ansiedade)   Camada MDA: dinâmica
- Gravidade: S2   Alcance: 5 fases de voo no celular em pé (bote: `plane`, `flight`)   Custo estimado: M
- Evidência: as posições não dependem da largura da tela (`halfView()`). O jogador nasce em `left + 220`
  (`shmup.ts:273`), os inimigos em `right + 60` (`:345`, `:348`, `:353-354`) e o atirador para em `right − 360`
  (`:402`), com tiro a 360 px/s (`:410`). Em pé (tela ≈ 674) o atirador fica a ~94 px do jogador na mesma faixa:
  o tiro chega em ~0,3 s, contra ~1,9 s deitado. O bote do chefe anda 900 px/s por 0,9 s (`:503-506`), ou seja 810 px,
  sai da tela e volta num só quadro com `Math.max(x, left + 200)` (`:506`). Ainda não há captura de voo em retrato
  (`capturas/telas/` só tem menus).
- Por quê: GDD §3 (celular em pé é plataforma-alvo) e P2: girar o aparelho não pode mudar a dificuldade.
- Proposta: `stop = right − max(160, halfView × 0,56)`; velocidades × `max(0,7, halfView/640)`; jogador nasce em
  `left + min(220, halfView × 0,33)`; bote com `min(810, halfView × 2 − 260)` e volta com `Linear`.   Dono sugerido: dinamica

### VOO-18 — O pacote não mostra o voo: um "P1" fantasma e as 5 capturas presas nos primeiros 11 s (coletor)
- Lente: Playcentric (evidência)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: as 5 fases de voo, todas as rodadas   Custo estimado: P
- Evidência: para cada cenário, `scripts/validar/capturar.cjs:85-101` teleporta `players[0]` com `pl.body.reset(k × 1280 + 640, …)`
  e, em `:107`, força `pl.sprite.setAlpha(1).setVisible(true)`. No voo essa é a caveira escondida de
  `setupShmup` (`GameScene.ts:3780-3782`), e os marcadores dela (aura, aro, etiqueta P1) acompanham `sprite.visible`
  (`Fighter.ts:1071-1075`). Por isso, em `stormflight/c2.jpg` e `plane/c2.jpg` aparece uma caveira a pé com "P1"
  numa nuvem (x = 1920, que nesse momento está na tela). Nos cenários 2 a 4 ela cai fora do quadro e não aparece. No jogo de verdade nada
  mostra essa caveira: `revive` sai cedo no voo (`:2628`) e o replay que chama `setShown(true)` (`:5062`) só
  existe no Versus (`:429`). Pior: as capturas avançam só 120 quadros (~1,9 s) por cenário, então c1 a c5 saem entre 3 e 10,6 s.
  A câmera do voo só chega ao cenário 1 (os pontos do HUD ficam no 2º em `c2`–`c5` das duas fases). O
  chefe (`plane`, que entra aos ~34 s) nunca é fotografado. A conferência "o herói chegou ao cenário" (`:104-105`)
  passa por engano, porque lê o `x` teleportado.
- Por quê: PLANO §4. Os testadores de arte, narrativa e chefes estão vendo o voo errado.
- Proposta: em `capturar.cjs`, se `s.shmup`, não mexer em `players[0]`. Avançar `k × 1280 ÷ 150` s de relógio por
  cenário (ou pôr `s.shmup.camX` direto) e, em fase com `shmupBoss`, esperar `boss` e tirar `c6_chefe.jpg`.
  Na conferência, usar `screenOf(s.shmup.camX)`.   Dono sugerido: dinamica

### VOO-16 — Robôs: o progresso no voo é só o relógio, e a morte ainda não tem causa (resto)
- Lente: Playcentric / Fluxo   Camada MDA: dinâmica
- Gravidade: S3   Alcance: 5 fases de voo   Custo estimado: P
- Evidência: o R3-11 funcionou. O robô lê `s.shmup.camX`, e o cauteloso segura o tiro (`scripts/bots/bot.cjs:70-73`, `:87-91`):
  `travadoMax` foi de 16–29 para 0 e o progresso de 0% para 37–47% (`robos/rel_*.json`, `lv` 11, 15, 88, 90, 93). Mas
  20 s a 150 px/s dão 3000 px de 6400 (47%): é o teto, e todos chegam a ele. O progresso no voo não mede
  habilidade. Mortes (plane/flight/skyroute/stormflight/duskflight): agressivo 2/1/1/2/1, cauteloso 0/1/0/1/1
  (na R3 eram 1/2/2/2/2, antes de atirar), explorador 2/1/1/2/2. `causas` continua `null` em todas: `deaths().add` só
  roda na morte a pé (`GameScene.ts:2440`), e o `shmup.die()` (`shmup.ts:723-745`) não avisa.
- Por quê: sem o lugar da morte não dá para afinar onda nem atirador. Sem fim de fase, ninguém vê o chefe do voo.
- Proposta: 45 s por fase de voo no robô (40 s em `plane`/`flight` mais o chefe, se der). `host.deathAt(x, y)` em
  `die()` chamando `deaths().add(id, camX, y, 'hit')`. No resumo, listar o voo à parte, com "terminou" e mortes por onda.   Dono sugerido: dinamica

### VOO-14 — Dá para morrer depois de derrotar o chefe (sem mudança)
- Lente: Recompensa / Habilidade vs. Sorte   Camada MDA: mecânica
- Gravidade: S3   Alcance: `plane`, `flight`   Custo estimado: P
- Evidência: o ataque 3 do chefe chama `line('bat', 3|4, y)` (`shmup.ts:537`), com 280 ms entre um morcego e outro (`:345`).
  `bossDown` só apaga os tiros (`:577`), e `done = true` só vem 1,5 s depois (`:585`, `:597`). O `spawn` atrasado só
  desiste com `done` (`:324`), e `hits()` só ignora contato com `done` (`:707`). Um capanga ainda pode tirar uma vida
  na explosão (`:719`, `:732`).
- Por quê: o triunfo não pode punir (mesma regra da R1-03 nos chefes a pé).
- Proposta: em `bossDown`, `pop()` em todos os `foes` e `invulnUntil = Infinity`; o `spawn` desiste também com
  `this.boss?.dying`.   Dono sugerido: mecanica

### VOO-13 — O grito sônico tira 3 de 240 do chefe (sem mudança)
- Lente: Juice / Escolhas interessantes   Camada MDA: mecânica
- Gravidade: S3   Alcance: `plane`, `flight` na rota do morcego (a padrão)   Custo estimado: P
- Evidência: `b.hp - 3` (`shmup.ts:677`) contra 240/300 de vida (`shmupBossHp`, `:199-202`) é 1,25% da barra, com 6 s de
  recarga (`:175`). Com a arte nova, o grito ficou ainda maior na tela: 3 aros de pixel até 372 px (`:157`,
  `:652-668`), tremor e `sfx('boss')` (`:649-650`). A promessa visual cresceu e o dano não mudou.
- Por quê: o Juice tem de confirmar o tamanho da ação; o especial deixa de virar a luta.
- Proposta: `ceil(max × 0,05)` no chefe (12/15), com número grande ("−12"); manter 2 nos comuns (`:672`).   Dono sugerido: mecanica

### VOO-05 — Todo robô acaba colado na borda direita, perto de onde os inimigos nascem (sem mudança)
- Lente: Habilidade vs. Sorte   Camada MDA: mecânica
- Gravidade: S3   Alcance: 5 fases de voo   Custo estimado: P
- Evidência: o jogador vai até `right − 80` (`shmup.ts:371`) e os inimigos nascem em `right + 60`, sem aviso (`:345`,
  `:348`, `:353-354`). O par de atiradores nasce em `top + 90` (`:351`), a 50 px do teto do jogador (`top + 40`, `:372`).
  O agressivo e o explorador seguram `d` e morrem 1–2 vezes em ~15 s de ondas (VOO-16). O cauteloso solta o `d` a
  cada turno e morre menos (0–1).
- Por quê: P2. Morrer para o que não estava na tela é sorte, não leitura.
- Proposta: limitar o jogador a `right − 220` e mostrar uma seta piscando por 300 ms na borda onde a onda vai entrar (antes do `spawn`).   Dono sugerido: mecanica

### VOO-07 — A fase de voo dura ~34 s e termina com ~6 s de céu vazio (sem mudança)
- Lente: Fluxo / Kishōtenketsu   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `skyroute`, `stormflight`, `duskflight` (e o trecho antes do chefe em `plane`/`flight`)   Custo estimado: P
- Evidência: 5 cenários (`dados.json` → `fases`: `cenarios` 5; `flight` 6). São (6400 − 1280) ÷ 150 = 34,1 s de rolagem.
  As ondas vão de 2105 px (`shmup.ts:304`) até `width − 900` (`:302`), ou seja 22,6 s, e os últimos 900 px não
  têm onda até o "CÉU LIMPO!" (`:457-461`). Isso também deixa a fala do cenário 3 para depois do fim (VOO-17).
- Por quê: GDD §3 (fases de 1–3 min) e kishōtenketsu: a fase deve fechar com um pico, não com vazio.
- Proposta: 8 cenários (≈ 54 s) e uma "ÚLTIMA ONDA!" (atirador elite de 6 de vida com escolta) em `width − 700`.   Dono sugerido: dinamica

### VOO-08 — Mesmo roteiro nas 5 fases; tempestade sem tempestade, vento sem vento (sem mudança; inclui VOO-09)
- Lente: Theory of Fun / Ludonarrativa   Camada MDA: dinâmica e estética
- Gravidade: S3   Alcance: 5 fases de voo   Custo estimado: M
- Evidência: o tipo de onda é `k % 5` (`shmup.ts:308-315`); semente e densidade só mudam a altura e o espaçamento.
  `fases/capturas/plane/c5.jpg` e `stormflight/c5.jpg` (rodada 4) repetem o mesmo V de 5 inimigos como 3ª onda (x ≈ 590–770 e 340–520), só com a altura diferente.
  `stormflight/c0..c5.jpg`: noite limpa, lua cheia e estrelas (`GameScene.ts:3804-3806`, `:3810-3818`), mas a
  introdução diz "no meio da tempestade" e Ossian fala de "trovão, raio, chuva" (`beats.ts:398`). `skyroute`
  ("Rota do Vento") não tem vento. `duskflight` promete inimigos "mais fortes", mas só a densidade sobe.
- Por quê: P3 (aprender padrão novo) e P4 (o texto promete uma regra que a fase não cumpre).
- Proposta: campo `shmupWaves` por fase. `stormflight`: chuva diagonal (alpha 0,35), relâmpago a cada 6–9 s com aviso
  de 400 ms e sem lua. `skyroute`: rajada que empurra 80 px/s por 2 s, com setas antes. `duskflight`: `shmupHp: 1` e véu
  laranja.   Dono sugerido: dinamica (céu: estetica)

### VOO-06 — Recusar o acordo (abelha) é punição dupla e a abelha não tem especial (sem mudança)
- Lente: Escolhas interessantes (Sid Meier)   Camada MDA: mecânica
- Gravidade: S3   Alcance: 5 fases de voo na rota da abelha   Custo estimado: M
- Evidência: a abelha tem 300 de velocidade (contra 390), tiro a cada 260 ms (contra 190) e não tem leque, grito nem escudo (`shmup.ts:170-173`).
  `hard` (`:271`) soma +2 inimigos por linha (`:310`), ondas 28% mais juntas (`:316`), +1 de vida em todos (`:332`), 3 tiros a cada
  0,95 s (`:407-409`) e chefe 15% mais rápido (`:516`). Sem medidor nem escudo, a montaria da abelha não mostra nada em volta (`:280-291`).
- Por quê: uma escolha sem troca é um seletor de dificuldade escondido na história.
- Proposta: ferrão que atravessa 2 inimigos e "rastro de mel" em PEGAR (8 s de recarga; deixa os tiros inimigos lentos por 2 s).
  Tirar o +1 de vida dos inimigos e manter o resto do `hard`.   Dono sugerido: mecanica

### VOO-10 — O atirador (3 de vida) parece igual ao voador (1 de vida) (parte visual; o som está no AU-03/AU-08)
- Lente: Lemarchand (atenção reflexa)   Camada MDA: estética
- Gravidade: S3   Alcance: 5 fases de voo   Custo estimado: P
- Evidência: atirador e voador usam a mesma arte (`shmup.ts:328`). A diferença é só a escala, 0,95 contra 0,8 (`:329`), e
  uma tinta (`:331`); no céu de brasa nem a tinta (`key !== 'bee_ember_idle'`). Em `stormflight/c5.jpg` o atirador de
  baixo (≈ 1100, 490) e o de cima (≈ 1040, 180) são iguais às abelhas do V. Em `plane/c5.jpg`, todas são vermelhas e iguais.
  Nada avisa antes do disparo (`:406-411`).
- Por quê: P2. É preciso saber de relance quem atira e quando.
- Proposta: atirador com aro de pixel 0xff5c5c (a mesma `ringPx`, `:118`, com raio 14) e o ferrão piscando branco
  300 ms antes do disparo.   Dono sugerido: estetica

### VOO-12 — O escudo de pixel tem 69 px de raio e o ponto de acerto continua invisível (atualizado com a arte nova)
- Lente: Lemarchand / PLAY   Camada MDA: estética
- Gravidade: S4   Alcance: 5 fases de voo   Custo estimado: P
- Evidência: o acerto real é um círculo de 16 px em `(x, y − 14)` (`shmup.ts:709`). A bolha nova é um aro vazio de raio 23 × 3 = 69 px
  (`:139`, `:144`, `:281`), com os 12 gomos do grito a 86 px (`:288`). Com isso há dois aros concêntricos de ~140–190 px em
  volta de um ponto de acerto de 32 px que não aparece. Sem o preenchimento antigo, nada mostra que o escudo
  está ligado, a não ser o aro (pisca 0,9/0,7, `:692`). Quando ele quebra, só some (`:692`, `:710-717`), sem quadro de quebra.
- Por quê: quem joga desvia pelo maior círculo que vê e deixa espaço demais. O escudo que acabou passa despercebido.
- Proposta: ponto branco de 6 px com contorno no centro do acerto enquanto ATACAR estiver segurado. Quando o escudo
  quebrar, 2 quadros de pixel (aro partido em 4 arcos que se afastam 8 px).   Dono sugerido: estetica

---

## O que está bom (não estragar)

1. **Robô do voo (R3-11)**: lê `s.shmup.camX`, e o cauteloso atira. `travadoMax` 0 nas 15 corridas, e o cauteloso foi
   de 1–2 para 0–1 mortes. Falta só o tempo da corrida e a causa da morte (VOO-16).
2. **Arte nova do voo**: escudo, gomos e anel do grito em pixel 3×, com contorno 0x1d1a2b e luz em cima à esquerda (`shmup.ts:117-158`).
   O anel maior (372 px) bate com o alcance real do grito (`R = 380`, `:651`). Mexer só no dano (VOO-13), não no desenho.
3. **Leitura dos tiros**: halo duplo e miolo claro (`shmup.ts:63-113`), tiro frio violeta no céu de brasa (`:607`), e o
   atirador para fora do disco da lua (`:401-402`). Em `stormflight/c5.jpg` as abelhas amarelas e, em `plane/c5.jpg`, as vermelhas se leem
   de longe contra o céu.
4. **Respiro e chefe justos**: 2 s invencível no começo e 2,2 s ao renascer, com escudo de volta (`:294`, `:738-742`).
   A primeira onda só entra depois da dica (`:304`). O bote tem duas etapas, com recuo, piscar, "!" e som (`:494-502`, `:529-534`).
5. **Voo escondido do resto do jogo**: `revive` sai cedo no voo (`GameScene.ts:2627-2628`), o replay é só do Versus e
   nenhuma fase do coop tem `shmup` (`coopLevels.ts`). O "P1" fantasma é só do coletor (VOO-18).
