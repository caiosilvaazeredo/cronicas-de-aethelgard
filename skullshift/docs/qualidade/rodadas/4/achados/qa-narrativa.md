# Achados: qa-narrativa (rodada 4)

Lentes: Lente da Curiosidade (Schell), pilar P4 (mistério gentil), Lemarchand (atenção), ludonarrativa no coop.
Fontes: pacote `validacao/qualidade/rodada-4/` (coleta no `0091dcb`: `fases/dossie/` de 21 fases, `fases/capturas/`),
`src/data/lore.ts`, `beats.ts`, `coop.ts`, `src/game/coopscene.ts`, `coopLevels.ts`, `coopart.ts`, `speech.ts`, `finale.ts`,
`achievements.ts`, `src/scenes/GameScene.ts`, `MapScene.ts`, `src/i18n/locales/en.json`, e a **árvore de trabalho atual** (coop v1.2 e
arte rodada 3, ainda sem commit). Os robôs (`robos/`) não estavam prontos e não foram usados.

Ponto de partida: entre a rodada 3 (`40ddceb`) e agora, o texto mudou só em dois lugares: R3-10 (revelação sabendo da ponte,
`lore.ts:1357-1363`) e R3-08 (legenda da visão, `coop.ts:85`). O código fechou o N16 (a figura `coop_vision` aparece com a legenda,
`coopscene.ts:704-718`) e metade do N20 (o troll tem etiqueta própria e saiu o "Troll:" do texto, `coopscene.ts:686-688`,
`GameScene.ts:1004-1005`). Esses não voltam como estão. A v1.2 em andamento (`git diff` sem commit) **não traz fala nova**; mexe no
desenho do `coop_2` c2, e isso deixou uma placa errada (N23, único achado novo). O resto é backlog que continua no código, conferido
linha a linha. De fora por limite, ainda no código: N5 (`volcano` 11 falas, `rodada-4/fases/dossie/volcano.md`), N6 ("vacina",
`houses.ts:101`), N12 (bordões de tutorial).

Resumo: 0 S1, 0 S2, 10 S3, 2 S4.

---

### N23 — Coop v1.2: a placa do vau manda parar no "caixote do meio", que deixou de existir (NOVO)
- Lente: Lemarchand (o texto diz o que a fase não é) / ludonarrativa   Camada MDA: mecânica
- Gravidade: S3   Alcance: `coop_2` cenário 2, o passe obrigatório do ato 2 (`mandatoryPass: true`, `coopLevels.ts:497`)   Custo estimado: P
- Evidência: na árvore atual o 2º caixote foi do tile 12 para o 17 (`coopLevels.ts:137` `[2, 17, 2]`) e a margem direita começa no
  tile 19 (`:164` `segments: [[0, 5, 1], [19, 1, 1]]`). O comentário `:159-162` diz que ele "encosta na margem direita". A placa
  continua a da v1.1: `:168` "O LAGARTO nada. Pare no\ncaixote do meio e passe\na forma para o outro." (EN `en.json`: "Stop on the
  middle crate"). Agora os dois caixotes ficam cada um numa margem (tile 5 na esquerda, tile 17 na direita), e nenhum está "no meio".
  A fala do cenário (`coop.ts:71`, Bolota) "Me passa a forma, eu estou do lado de lá!" sai de quem **recebe**, e quem recebe fica no
  caixote 5, do lado de cá (`coopLevels.ts:493` "passa a forma para o outro no caixote do tile 5").
- Por quê: a placa é a única instrução do passe obrigatório. Com o vão de 10 tiles, nenhum pulo resolve, e quem lê "caixote do meio"
  procura um terceiro caixote na água. É texto ensinando a fase errada, logo no momento que o GDD-COOP chama de "um segura, o outro
  passa".
- Proposta: placa → "O LAGARTO nada até o\ncaixote do outro lado e\njoga a forma de volta." (EN "The LIZARD swims to\nthe far crate
  and throws\nthe form back."). `coop.ts:71` → "A maré está voltando! Joga a forma pra cá, eu fico deste lado!" (EN "The tide's coming
  back! Throw the form over here, I'm on this side!"). Um teste em `coopLevels` que compare o número de caixotes do cenário com
  "do meio" na placa evita a volta.   Dono sugerido: roteiro (texto) + mecanica (dona do `coopLevels.ts` na v1.2)

### N17 + C1 — Coop: as falas contam ações antes de acontecerem, e o casulo da Bolota segue só no texto (reavaliado: sem mudança)
- Lente: Ludonarrativa / Lemarchand   Camada MDA: dinâmica
- Gravidade: S3 (o C1 do enredo é S2 no backlog)   Alcance: `coop_1`, `coop_2`, `coop_3`   Custo estimado: M
- Evidência: `coopscene.ts:677` ainda solta a fala só pelo cenário (`b[0] <= sc`), sem evento. Seguem iguais `coop.ts:57` "Derrubei
  o bicho e virei ele!", `:72` "Pegou? Pegou!", `:82` "Passou, voltou, passou. Três vezes." e `:83-84` "Fiquei presa no casulo!" /
  "goblin volta". A textura `coop_cocoon_bolota` (`coopart.ts:675`) continua sem uso: `grep -rn coop_cocoon_bolota src` só acha a
  criação. O `coop_3` c2 não tem `hangers`, e a v1.2 não mexeu no `coop_3`.
- Por quê: o pagamento do arco do Pico ("Regra nova da mina: goblin volta") sai mesmo quando quem voltou foi a Bolota, ou quando
  ninguém precisou voltar. O jogador aprende que as falas da dupla não olham o jogo.
- Proposta: a da rodada 3 (campo `on?: 'pass' | 'shift' | 'lever'` no beat; a fala do casulo escolhida por quem ficou embaixo;
  descartar depois de 8 s sem o evento). O casulo de verdade fica para depois.   Dono sugerido: mecanica

### N18 — Coop: "Goblin volta, lembra?" no reanimar antes de o Pico virar a regra (reavaliado: sem mudança)
- Lente: Preparação e pagamento   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `coop_1` e `coop_2`   Custo estimado: P
- Evidência: `coop.ts:231` mantém "De pé! Goblin volta, lembra?" e `coopscene.ts:862` sorteia entre as 3 falas em qualquer fase. A
  regra contrária vem em `coop.ts:61` (`coop_1` c3) e a virada em `:84` (`coop_3` c2).
- Por quê: 1 chance em 3 a cada reanimar de ouvir o pagamento antes da preparação.
- Proposta: a da rodada 3 (filtrar a fala fora de `coop_boss` e antes de vencer a `coop_3`; no lugar, "De pé! ...Não voltei por
  tu, tá? Passei por acaso.").   Dono sugerido: mecanica

### N19 — Coop online: a fala de abertura cai por cima das falas da fase (reavaliado: sem mudança)
- Lente: Lemarchand (texto por cima de texto)   Camada MDA: estética
- Gravidade: S3   Alcance: as 4 fases do coop online, a cada carga   Custo estimado: P
- Evidência: `GameScene.ts:4318` `this.time.delayedCall(1900, () => this.coopSpeak('both', COOP_ONLINE_LINES.start, 3200))`, fora da
  fila do diretor. A fila (`beatBusy`) ficou mais rígida no R3-06 (`coopscene.ts:921-931` não abre o balão da espera se houver
  outro), mas essa fala e a de "voltou" (`:4334`) continuam passando por fora.
- Por quê: toda fase do coop tem duas falas no cenário 0 (`coop.ts:55-56, 67-68, 79-80, 92-93`), e a primeira ainda está aberta
  aos 1,9 s.
- Proposta: a da rodada 3 (mandar pela fila do diretor, na frente, só na primeira carga).   Dono sugerido: mecanica

### N21 — Escadaria: costura do R2-12 e 11 falas, e agora a revelação já paga a promessa (reavaliado: sem mudança + motivo novo)
- Lente: P4 (falas curtas) / Fluxo   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `stairs`, `shore`   Custo estimado: P
- Evidência: `lore.ts:317-318` "Eu lembrei da ponte, Hex... Quero ouvir de você." / "...Então sobe. Lá em cima eu te conto tudo." e
  logo depois `:319-320` "Falta só subir a Escadaria da Maré até o Portão." / "**Escadaria?** São ilhas soltas...", com o espanto de
  quem ouve pela primeira vez. Ainda 11 falas. Na Maré, "E se a minha casa não for a vila?" segue colada no tutorial
  (`rodada-4/fases/dossie/shore.md`, capítulo: falas 6 e 7).
- Por quê: o R3-10 fez a revelação começar com "Agora conta: o portão, a ponte, tudo." (`lore.ts:1357`), que responde ao "Lá em
  cima eu te conto tudo". Esse fio é o melhor par do ato 3, e as duas falas antigas no meio o cortam.
- Proposta: a da rodada 3 (apagar `:319-320`, tutorial `:321` para a placa, ficam 8 falas; na Maré, subir o tutorial para depois de
  `:182`). Teto de 9 falas por capítulo em `lore-ordem.test.ts`.   Dono sugerido: roteiro

### N14 + N4 — "Selo" gasto antes do Trono, agora também no cartão da própria revelação (reavaliado + item novo)
- Lente: Curiosidade / P4   Camada MDA: estética
- Gravidade: S3   Alcance: mapa de toda área, fim de dungeon, 1ª conquista de rei, Lagoa, cartão do Trono   Custo estimado: P
- Evidência: continuam `MapScene.ts:1003` "SELO DO REI", `achievements.ts:40` "Primeiro Selo", `lore.ts:970` "Quem guarda um selo...
  quer dizer, um fragmento" e `:1020` "Quanto mais selos caem... quer dizer". Novo para esta lente: o cartão do capítulo da
  revelação abre com `lore.ts:1355` blurb "A coroa está inteira. **Os selos caíram.**" (também em `rodada-4/fases/dossie/finale.md`),
  na tela antes de o Hex dizer "O que existia eram selos. Nove." (`:1358`).
- Por quê: a frase-chave da reviravolta aparece no cartão, uma tela antes da boca do Hex. A pista vira legenda.
- Proposta: blurb → "A coroa está inteira. O Xamã está esperando." (EN "The crown is whole. The Shaman is waiting."). O resto, a
  da rodada 3 ("CORRENTES DO REI", "Primeiro Fragmento", `:970`/`:1020` sem a palavra).   Dono sugerido: roteiro

### N8 — Quem é o Ossian na tela: balão solto no prólogo e HUD "PLAYER 1" (reavaliado: sem mudança)
- Lente: Lemarchand (quem fala?) / identidade   Camada MDA: estética
- Gravidade: S3   Alcance: `p_vila` (primeira cena), HUD de toda fase da história   Custo estimado: P
- Evidência: `validacao/qualidade/rodada-4/fases/capturas/p_vila/c1.jpg`: "OSSIAN: Por que você luta como um de nós?" no centro
  (x≈640), com o rabicho entre dois esqueletos moradores; o marcador P1 está em x≈220 sobre um círculo azul **sem corpo**. Em
  `.../p_vila/c0_entrada.jpg` o mesmo balão está certo, sobre a caveira. As duas capturas mostram "PLAYER 1" ao lado do retrato. O
  `Hud.ts` foi refeito na arte rodada 3, mas o nome ainda vem de `names.ts:45` `` `Player ${i + 1}` `` (`GameScene.ts:374`).
- Por quê: o nome é tema da história ("Ossian? É... é o meu nome?", "meu nome não é Ossian"), e a primeira cena deixa o jogador sem
  saber qual esqueleto é ele.
- Proposta: a da rodada 3 ("OSSIAN" no HUD da história com nome padrão; balão preso ao sprite da caveira na cena guiada, sem
  esconder o corpo enquanto fala).   Dono sugerido: estetica

### N15 — Voo do Céu: morcego qualquer e príncipe no mesmo capítulo (reavaliado: sem mudança)
- Lente: Coerência da lore   Camada MDA: estética
- Gravidade: S3   Alcance: `plane`, `sky`   Custo estimado: P
- Evidência: `rodada-4/fases/dossie/plane.md`: blurb "Montado no Príncipe dos Morcegos", Hex "Um morcego das cavernas te leva até
  ele" e, duas falas depois, "É um príncipe." (`lore.ts:425, 428, 430`). `level.ts:475` ainda chama a `sky` de "Santuário das Nuvens".
- Por quê: em três falas a montaria muda de identidade, e erro de continuidade parece pista falsa.
- Proposta: a da rodada 3 (`:425` e `:430` "das cavernas"; `level.ts:475` → "Nuvens do Diabrete").   Dono sugerido: roteiro

### N2 + N7 — Nomes riscados e Príncipes (reavaliado: sem mudança)
- Lente: Coerência da lore   Camada MDA: estética
- Gravidade: S3   Alcance: Teias, Santuário, final secreto, Diário   Custo estimado: P
- Evidência: `finale.ts:43` "Os nomes riscados na pedra... eram todos Ossian." e `lore.ts:348` "o mesmo título na lombada: 'Ossian'"
  contra o final secreto (nomes diferentes) e `lore.ts:1457` "Os mesmos do meu 'pesadelo de criança'... Eles também."; `lore.ts:292`
  "o sobrinho dele" / `:304` "vingança pelo sobrinho" contra "Agora derruba o pai"; `achievements.ts:45` "Princesa Abelha".
- Por quê: o final secreto é a maior recompensa de quem segue as pistas, e o Diário é lido com calma.
- Proposta: a da rodada 3.   Dono sugerido: roteiro

### N3 — A rachadura ainda corta pergunta e resposta (reavaliado: sem mudança)
- Lente: Lemarchand (atenção) / P4   Camada MDA: dinâmica
- Gravidade: S3   Alcance: wreck, boneyard, treetops, firewinds   Custo estimado: P
- Evidência: `GameScene.ts:521` empurra a rachadura para o fim de `beatsLeft`, e todas são `screen: 2` (`lore.ts:1454-1462`). A
  fila solta o par do cenário 2 e a rachadura antes da resposta do cenário 3.
- Proposta: a da rodada 3 (`screen: 4` nessas quatro e teste de ordem).   Dono sugerido: roteiro

### N16 + N20 (resto) — Visão e troll entraram, mas a legenda ainda narra o desenho e o troll fala do canto do Hex (reavaliado: metade feita)
- Lente: P4 (pista visual) / Lemarchand (quem fala?)   Camada MDA: estética
- Gravidade: S4   Alcance: `coop_3` c3, `coop_boss`   Custo estimado: P
- Evidência: a figura aparece (`coopscene.ts:704-718`, `coopart.ts:485-524`: Hex de capuz numa nuvem roxa e uma caveira embaixo),
  e a legenda descreve exatamente o que está desenhado: `coop.ts:85` "uma nuvem roxa baixa. E uma caveira pequena embaixo dela."
  O troll ganhou a etiqueta "Troll do Vau", mas o balão dele é o mesmo `far` do Hex (`GameScene.ts:1005`
  `SpeechBubble(..., cam.worldView.right - 24, ..., true)`), no canto de cima e sem rabicho (`speech.ts:72-79`), longe do corpo.
- Por quê: com a imagem na tela, o texto que a descreve tira do jogador a descoberta. E o canto sem rabicho é a voz de quem não está
  ali, o que contradiz o troll a poucos tiles.
- Proposta: legenda → "Lá longe, do outro lado da ilha..." (EN "Far off, across the island..."); a Bolota conta o resto, como já
  faz. Troll: balão ancorado em `boss.x, sim.top` com rabicho, abaixo da barra (y ≥ 175, R3-06).   Dono sugerido: roteiro + mecanica

### N22 — Texto e tradução: voz do Hex, lusitanismos, duplos sentidos em EN (reavaliado: sem mudança)
- Lente: Tom / tradução   Camada MDA: estética
- Gravidade: S4   Alcance: ~16 falas da história, 3 do coop, `tips.ts`   Custo estimado: P
- Evidência: o Hex sai do "tu" em `emberclouds` "Não para em cima delas" (`rodada-4/fases/dossie/emberclouds.md`) e nas falas da
  lista da rodada 3; `beats.ts:156` "Faz-lhe esse favor" (`dossie/lizardking.md`); `beats.ts:47` "Nada, Ossian. Só nada." → EN "Swim,
  Ossian. Just swim."; `finale.ts:58` "não estava na barca"; `tips.ts:59` "nunca diz o próprio [nome]"; coop EN "Toll with what?" e
  "Carry it evenly." (perde o "leve para dois").
- Proposta: a da rodada 3.   Dono sugerido: roteiro

---

## O que está bom (não estragar)

1. **O R3-10 amarrou o ato 3**: "Lá em cima eu te conto tudo" (`lore.ts:318`) → "Agora conta: o portão, a ponte, tudo." (`:1357`)
   → "O portão só dava aqui, na minha casa." (`:1358`). Ossian chega sabendo e cobra; o Hex continua no controle. As 10 línguas
   receberam as falas novas (conferido em `en`, `es`, `de`, `ja`).
2. **A visão do Xamã no coop é pista na medida**: figura pequena (24×26 px ×2), atrás do chão, só enquanto a legenda está aberta
   (`coopscene.ts:704-718`). A Bolota vê "alguém de roxo" e "um esqueleto andando", e o Pico nega ("Ninguém viu nada"). Quem jogou
   a história reconhece, quem não jogou fica com um mistério.
3. **Os lampejos da irmã formam um fio limpo entre fases**: `windmill` "Uma menina pequena... Não me deixa no escuro!",
   `stormflight` "uma vozinha: Conta comigo até o trovão passar", `darkmine` "Alguém deixava uma vela acesa" / Hex "Tua mãe, claro."
   (e a rachadura que desmente). Curtos e laterais (`rodada-4/fases/dossie/`).
4. **As desconfianças pequenas do Hex**: `gnollking` "Por que ele tem as mesmas cores que você?" / "Coincidência.", `goblinking`
   "Não gosto de como ela ilumina as coisas", `windmill` "Não tem ponte nenhuma. É miragem do vento.", `emberclouds` "Menos uma vez o
   quê? Fala comigo". O P4 funcionando: o jogador desconfia sem ninguém explicar.
5. **O troll fala sem o prefixo colado e com nome** (`coopscene.ts:686-688`), e as falas dele continuam sendo a tese do modo ("Só
   passa um" → "Dois que não largam um do outro. Troll nunca viu. Passa.", `coop.ts:170, 204`). A palavra "selo" segue fora do coop.
