# Achados: qa-narrativa (rodada 5)

Lentes: Lente da Curiosidade (Schell), pilar P4 (mistério gentil), Lemarchand (atenção), ludonarrativa no coop e no voo.
Fontes: pacote `validacao/qualidade/rodada-5/` (coleta no `13c8d8c`: `fases/dossie/` e `fases/capturas/` de 21 fases,
`capturas/telas/`), comparado com `rodada-4/` e `docs/qualidade/rodadas/4/` (achados, RELATORIO e backlog). Código: `src/data/lore.ts`,
`beats.ts`, `coop.ts`, `src/game/coopscene.ts`, `coopLevels.ts`, `src/game/flight/` (roteiros, cenários, chefes), `score.ts` e
`themes/`, `music.ts`, `src/scenes/GameScene.ts`, `StoryScene.ts`, `areas.ts`, `level.ts`, `src/i18n/locales/en.json`. Os robôs (`robos/`)
não estavam prontos e não foram usados (para texto eles não mudam nada).

Ponto de partida: de `0091dcb` a `13c8d8c` o texto mudou só em `beats.ts` (5 falas do voo, R4-07) e `coop.ts` (2 falas do `coop_2` c2
com falante relativo e gatilho, mais as placas do `coopLevels.ts`). `lore.ts`, `finale.ts`, `achievements.ts`, `tips.ts` e `MapScene.ts`
estão iguais (`git diff --stat 0091dcb 13c8d8c -- src/data ...`). Fecharam: **N23** (a placa do vau, agora "Ninguém pula o vão: o
LAGARTO nada ao caixote de lá e PASSA a forma.", `coopLevels.ts` e `en.json:3063`) e a metade do **N8** que era o HUD ("OSSIAN" em
toda captura da R5). Há um achado novo (N24, efeito colateral do R4-07); o resto é backlog conferido linha a linha. De fora por
limite, ainda no código: N5 (`volcano` 11 falas), N6 ("vacina", `houses.ts:101`), N12 (bordões de tutorial).

Resumo: 0 S1, 0 S2, 10 S3, 2 S4.

---

### N24 — Voo: ao encurtar os lampejos, o R4-07 apagou duas marcas da irmã (NOVO)
- Lente: P4 (pista sutil) / Curiosidade   Camada MDA: estética
- Gravidade: S3   Alcance: `skyroute` e `stormflight`, os dois lampejos do Reino das Asas   Custo estimado: P
- Evidência: `beats.ts:391` era "Um papagaio de papel preso no telhado azul. Eu segurava a linha. **Alguém pequeno** ria." e
  virou "Um papagaio de papel sobre a casa azul. Eu na linha, **alguém rindo**."; `beats.ts:399` era "Uma vela na janela e **uma
  vozinha**: "Conta comigo..."" e virou "Uma vela na janela. "Conta comigo até o trovão passar."" (`diff` entre
  `rodada-4/fases/dossie/stormflight.md` e `rodada-5/.../stormflight.md`, linhas 19-20). A R4 pôs justamente esse lampejo no "O que está
  bom" nº 3 como parte do fio da irmã. Sem "vozinha", a frase não tem dono, e na fase seguinte do fio (`darkmine`) o Hex diz "Tua mãe,
  claro." (`lore.ts:1460`): o jogador fica livre para ler a mãe aqui também, e a rachadura "Era uma menina. Minha irmã." perde um dos
  apoios.
- Por quê: o P4 depende de detalhes pequenos repetidos ("menina pequena", "alguém pequeno", "mão pequena", "vozinha") que só no fim
  viram "irmã". Encurtar era certo (as falas do voo têm 8 s), mas a palavra cortada era a pista, não o enfeite.
- Proposta: `skyroute` → "Papagaio de papel sobre a casa azul. Eu na linha, alguém pequeno rindo." (EN "A paper kite over the blue
  house. Me on the string, someone small laughing."); `stormflight` → "Trovão longe. Uma vela. Uma vozinha: "Conta comigo até o
  trovão passar."" (EN "Thunder far off. A candle. A small voice: "Count with me till the thunder's gone.""). As duas cabem no tempo
  (`GameScene.ts:1856`, 58 ms por letra). Um teste em `lore-ordem.test.ts` que procure "pequen|vozinha|menina" nos lampejos do fio
  evita a volta.   Dono sugerido: roteiro

### N17 + C1 — Coop: o gatilho de evento existe, mas só o `coop_2` c2 usa; o resto ainda conta antes de acontecer (reavaliado: meio feito)
- Lente: Ludonarrativa / Lemarchand   Camada MDA: dinâmica
- Gravidade: S3 (o C1 do enredo é S2 no backlog)   Alcance: `coop_1` c1, `coop_3` c1 e c2   Custo estimado: P (c1) + M (casulo)
- Evidência: a v1.2 criou o falante relativo `'x'/'f'` e o 4º campo `on: 'pass' | 'split'` (`coop.ts:36-45`, lido em
  `coopscene.ts:709-727`), e as duas falas do vau já usam (`coop.ts:83-84`). Continuam no gatilho `arrive`, sem evento: `coop.ts:69`
  "Derrubei o bicho e virei ele!" / `:70` "...Ah. Agora eu sou o bicho." (antes de qualquer passe), `:94` "Passou, voltou, passou.
  Três vezes.", `:95-96` "Fiquei presa no casulo!" / "goblin volta". `coop_cocoon_bolota` (`coopart.ts:579-611`) segue sem uso fora da
  criação.
- Por quê: o pagamento do arco do Pico ("Regra nova da mina: goblin volta") ainda sai mesmo se quem ficou presa não foi a Bolota ou
  se ninguém ficou. Agora que a ferramenta existe, deixar só duas falas com ela faz o resto parecer mais solto.
- Proposta: `:70` → `[1, 'f', '...Ah. Agora eu sou o bicho. Que nojo. Que útil.', 'pass']`; `:94` → `[1, 'f', 'Passou, voltou,
  passou...', 'pass']`. O casulo: gatilho novo `'down'` (um dos dois caído no cenário) com a fala lida por quem caiu; a textura do
  casulo fica para depois.   Dono sugerido: mecanica (dono do coop) + roteiro

### N18 — Coop: "Goblin volta, lembra?" no reanimar antes de o Pico virar a regra (reavaliado: sem mudança)
- Lente: Preparação e pagamento   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `coop_1` e `coop_2`   Custo estimado: P
- Evidência: `coop.ts:243` mantém "De pé! Goblin volta, lembra?" e `coopscene.ts:917` sorteia entre as 3 falas em qualquer fase. A
  regra contrária vem em `coop.ts:73` (`coop_1` c3) e a virada em `:96` (`coop_3` c2).
- Por quê: 1 chance em 3 a cada reanimar de ouvir o pagamento antes da preparação.
- Proposta: a da rodada 3 (filtrar a fala antes de vencer a `coop_3`; no lugar, "De pé! ...Não voltei por tu, tá? Passei por
  acaso.").   Dono sugerido: mecanica

### N19 — Coop online: a fala de abertura cai por cima das falas da fase (reavaliado: sem mudança)
- Lente: Lemarchand (texto por cima de texto)   Camada MDA: estética
- Gravidade: S3   Alcance: as 4 fases do coop online, a cada carga   Custo estimado: P
- Evidência: `GameScene.ts:4404` `this.time.delayedCall(1900, () => this.coopSpeak('both', COOP_ONLINE_LINES.start, 3200))`, fora da
  fila do diretor; a de "voltou" (`:4420`) também. Toda fase do coop tem duas falas no cenário 0 (`coop.ts:67-68, 79-80, 91-92, 104-105`).
- Proposta: a da rodada 3 (pela fila do diretor, na frente, só na primeira carga).   Dono sugerido: mecanica

### N21 — Escadaria: costura do R2-12 e 11 falas cortam o melhor par do ato 3 (reavaliado: sem mudança)
- Lente: P4 (falas curtas) / Fluxo   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `stairs`, `shore`   Custo estimado: P
- Evidência: `lore.ts:317-318` "...Então sobe. Lá em cima eu te conto tudo." e logo depois `:319-320` "Falta só subir a Escadaria da
  Maré até o Portão." / "Escadaria? São ilhas soltas...", espanto de quem ouve pela primeira vez. Na Maré, "E se a minha casa não for a
  vila?" segue colada no tutorial (`rodada-5/fases/dossie/shore.md`, igual à R4).
- Proposta: a da rodada 3 (apagar `:319-320`, tutorial `:321` para a placa; na Maré, subir o tutorial para depois de `:182`). Teto de
  9 falas por capítulo em `lore-ordem.test.ts`.   Dono sugerido: roteiro

### N14 + N4 — "Selo" gasto antes do Trono, inclusive no cartão da própria revelação (reavaliado: sem mudança)
- Lente: Curiosidade / P4   Camada MDA: estética
- Gravidade: S3   Alcance: mapa de toda área, fim de dungeon, 1ª conquista de rei, Lagoa, cartão do Trono   Custo estimado: P
- Evidência: `MapScene.ts:1003` "SELO DO REI", `achievements.ts:40` "Primeiro Selo", `lore.ts:970` e `:1020` ("selo... quer dizer"),
  `lore.ts:1355` blurb "A coroa está inteira. Os selos caíram." (`rodada-5/fases/dossie/finale.md`), uma tela antes de "O que existia
  eram selos. Nove." (`:1358`). O comentário de `areas.ts:195` ("o selo do rei foi quebrado") mostra que o termo também guia o código.
- Proposta: blurb → "A coroa está inteira. O Xamã está esperando." (EN "The crown is whole. The Shaman is waiting."); o resto, a da
  rodada 3 ("CORRENTES DO REI", "Primeiro Fragmento", `:970`/`:1020` sem a palavra).   Dono sugerido: roteiro

### N8 (resto) — Prólogo: o HUD diz OSSIAN, mas a primeira fala dele ainda sai de um balão solto (reavaliado: metade feita)
- Lente: Lemarchand (quem fala?) / identidade   Camada MDA: estética
- Gravidade: S3   Alcance: `p_vila`, primeira cena do jogo   Custo estimado: P
- Evidência: `validacao/qualidade/rodada-5/fases/capturas/p_vila/c1.jpg`: "OSSIAN: Por que você luta como um de nós?" no centro
  (x≈640), rabicho entre dois esqueletos moradores; o marcador "1" está em x≈225 sobre o círculo azul de reaparecer **sem corpo**. O
  HUD já mostra "OSSIAN" (R4-01), o que deixa o problema mais visível: o nome está no canto, mas o jogador não acha o esqueleto.
- Proposta: a da rodada 3 (balão preso ao sprite da caveira na cena guiada; não esconder o corpo enquanto fala).   Dono sugerido: estetica

### N15 — Primeiro voo: três nomes para a mesma montaria, e "aliado" antes do acordo (reavaliado + item novo)
- Lente: Coerência da lore   Camada MDA: estética
- Gravidade: S3   Alcance: `plane`, `sky`   Custo estimado: P
- Evidência: `rodada-5/fases/capturas/plane/c0_entrada.jpg`: cartão "Montado no príncipe aliado" (`level.ts:1038`); capítulo
  "Montado no Príncipe dos Morcegos" e "Um morcego das cavernas te leva até ele", e duas falas depois "É um príncipe." (`lore.ts:425,
  428, 430`). O Céu abre com `unlock: 'after-pradaria'` (`areas.ts:126`) e os Príncipes estão nas Teias (`:76`): dá para chegar ao
  `plane` sem acordo nenhum, e o cartão chama de "aliado" quem ainda não é. `level.ts:476` segue "Santuário das Nuvens" para a `sky`.
- Por quê: em quatro textos a montaria muda de identidade, e erro de continuidade parece pista falsa.
- Proposta: `level.ts:1038` → "Montado num morcego das cavernas: ondas de inimigos e, no fim, o Diabrete Gigante!"; `lore.ts:425` e
  `:430` "das cavernas" (a da rodada 3); `level.ts:476` → "Nuvens do Diabrete".   Dono sugerido: roteiro

### N2 + N7 — Nomes riscados e Príncipes; o voo novo deu corpo ao "tio/pai" (reavaliado: motivo novo)
- Lente: Coerência da lore   Camada MDA: estética
- Gravidade: S3   Alcance: Teias, Santuário, final secreto, Diário, `flight`   Custo estimado: P
- Evidência: continuam `finale.ts:43` "Os nomes riscados... eram todos Ossian." e `lore.ts:348` contra o final secreto e `:1457`;
  `lore.ts:292` "o sobrinho dele" / `:304` "vingança pelo sobrinho" contra "Agora derruba o pai"; `achievements.ts:45` "Princesa
  Abelha". Novo: o voo refeito pôs na tela os dois reis com barra e título (`flight/boss.ts:43-44`, "REI DAS ABELHAS — Soberano da
  Colmeia", "REI DOS MORCEGOS — Senhor da Noite Eterna"), então o parentesco agora tem rosto e a contradição fica ao lado da luta.
- Proposta: a da rodada 3 (escolher "pai" nos dois lados, "Príncipe Abelha" na conquista, nomes diferentes nas pedras).   Dono sugerido: roteiro

### N3 + N25 — A rachadura corta pergunta e resposta, e soa igual a uma lembrança (reavaliado + item novo)
- Lente: Lemarchand (atenção) / P4   Camada MDA: dinâmica e estética
- Gravidade: S3   Alcance: wreck, boneyard, treetops, firewinds, darkmine   Custo estimado: P
- Evidência: `GameScene.ts:540` empurra a rachadura para o fim de `beatsLeft`, e todas são `screen: 2` (`lore.ts:1454-1462`): a fila
  solta o par do cenário 2 e a rachadura antes da resposta do cenário 3. Novo, pela música: `memoryFlash` chama `jingle('flash')` para
  lembrança e rachadura igual (`GameScene.ts:1899`), e `music.ts:401` toca o tema da memória inteiro nas duas. A trilha nova já tem o
  contra-motivo certo: o Hex "escorrega por meio tom (o 2 abaixado) e nunca diz tudo" (`themes/story.ts:3-6`) e a cadência enganada
  "a lembrança escapa" (`:20`).
- Por quê: "· ALGO NÃO BATE ·" é o único momento em que o jogo desmente o Hex. Com o mesmo som da lembrança, o ouvido diz "tudo
  certo" enquanto o texto diz o contrário.
- Proposta: `screen: 4` nas quatro e teste de ordem (rodada 3). Para a rachadura, vinheta própria: o tema da memória que para no 3 e
  cai no b2 do Hex (uma frase, ~2 s). Dono sugerido: roteiro + audio

### N16 + N20 (resto) — A legenda da visão narra o desenho, e o troll fala do canto do Hex (reavaliado: sem mudança)
- Lente: P4 (pista visual) / Lemarchand (quem fala?)   Camada MDA: estética
- Gravidade: S4   Alcance: `coop_3` c3, `coop_boss`   Custo estimado: P
- Evidência: `coop.ts:97` "uma nuvem roxa baixa. E uma caveira pequena embaixo dela." descreve a figura que está na tela
  (`coopart.ts`, `coopscene.ts`). O troll usa o balão `far` sem rabicho no canto de cima (`GameScene.ts:1026-1028`
  `cam.worldView.right - 24`), a voz de quem não está ali.
- Proposta: legenda → "Lá longe, do outro lado da ilha..." (EN "Far off, across the island..."); troll com balão ancorado no corpo,
  abaixo da barra.   Dono sugerido: roteiro + mecanica

### N22 — Texto e tradução: voz do Hex, lusitanismos, duplos sentidos em EN, e duas arestas novas (reavaliado + itens novos)
- Lente: Tom / tradução   Camada MDA: estética
- Gravidade: S4   Alcance: ~16 falas da história, 4 do coop, `tips.ts`   Custo estimado: P
- Evidência: seguem o "Não para em cima delas" (`dossie/emberclouds.md`), `beats.ts:156` "Faz-lhe esse favor", `beats.ts:47` → EN
  "Swim, Ossian. Just swim.", `finale.ts:58` "não estava na barca", `tips.ts:59`, coop EN "Toll with what?" e "Carry it evenly.".
  Novos: a placa do vau "o LAGARTO **nada ao** caixote de lá" soa traduzido (PT natural: "nada até o caixote"); `beats.ts:411`
  "Depois dele, a noite é do rei." não diz qual rei, e no lado do morcego o Hex responde em `lore.ts:294` "A noite é do morcego" (o
  aliado), não do rei inimigo.
- Proposta: a da rodada 3; placa → "Ninguém pula o vão: o\nLAGARTO nada até o caixote\nde lá e PASSA a forma."; `:411` → "O último
  voo com sol. Depois dele, só noite." (EN "The last flight in daylight. After it, only night.").   Dono sugerido: roteiro

---

## O que está bom (não estragar)

1. **O vau ficou honesto**: a placa nova diz exatamente o que a fase pede ("Ninguém pula o vão... PASSA a forma",
   `coopLevels.ts`), e as duas falas do c2 agora saem de quem ficou para trás (`'split'`) e de quem jogou (`'pass'`), com "eu fiquei
   pra trás" no lugar do "estou do lado de lá" (`coop.ts:83-84`). As 10 línguas têm as falas novas (conferido por `grep -c` nos
   locales). É o modelo para fechar o N17.
2. **"Não olhes para a lua, Ossian. Olha para a frente."** (`beats.ts:400`): a lua está mesmo no céu da tempestade
   (`rodada-5/fases/capturas/stormflight/c2.jpg` a `c4.jpg`), a voz do Hex fica no "tu" certo, e a frase toca de leve na promessa
   "voltar antes de anoitecer" (`lore.ts:1313`) sem dizer nada. P4 na medida.
3. **O voo refeito conversa com as lembranças**: o roteiro da `skyroute` se chama "As Pipas" e usa a formação `pipa`, "o papagaio de
   papel, do pequeno ao grande" (`flight/scripts.ts:63-76`), na fase do lampejo do papagaio; o `duskflight` tem um sol que desce atrás
   do jogador (`flight/scenery.ts:178`) e a fala "O último voo com sol". Texto, cenário e tropa dizem a mesma coisa.
4. **A trilha nova tem leitmotif de verdade**: o motivo da memória (`5, 1 2 3 5`, `themes/memory.ts:4-6`) contra o do Hex (`5 4 3 7,`,
   o avesso dele, `themes/centro.ts:3-6`), os dois brigando na luta final até a memória vencer em Ré maior (`themes/final.ts:3-9`); o
   lampejo toca a vinheta da memória (`music.ts:401`) e o Trono e o epílogo a trazem de volta (`StoryScene.ts:88-89`). É a melhor
   pista sem palavras do jogo.
5. **Os chefes do voo seguem o acordo**: o inimigo é sempre o outro lado (`shmup.ts:93`), com nome e título próprios
   (`flight/boss.ts:43-44`), e o Rei das Abelhas sem coroa, "a realeza vem da massa" (`flight/kingbee.ts:5`). Nenhuma fala nova
   do voo põe a palavra "selo" ou alguém além do Ossian e do Hex para falar.
