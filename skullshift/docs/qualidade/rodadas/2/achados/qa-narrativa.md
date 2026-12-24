# Achados — qa-narrativa (rodada 2)

Lentes: Lente da Curiosidade (Schell), pilar P4 (mistério gentil), Lemarchand (atenção).
Fontes: `src/data/lore.ts`, `src/data/beats.ts`, `src/data/tips.ts`, `src/game/areas.ts`, `src/game/achievements.ts`,
`src/game/finale.ts`, `src/game/houses.ts`, `src/scenes/JournalScene.ts`, `src/scenes/MapScene.ts`,
`src/scenes/DungeonScene.ts`, `src/scenes/GameScene.ts`, `src/i18n/locales/en.json`, pacote
`validacao/qualidade/rodada-2/` (dados.json, capturas/telas).

Ponto de partida: na rodada 1 só o N1 entrou (R1-12, ordinais de fragmento nos capítulos de ordem livre,
com o teste `src/test/lore-ordem.test.ts`). N2–N12 foram para o backlog e **continuam todos no código**
(conferido linha a linha). Esta rodada traz 3 achados novos (N13–N15) e reavalia os antigos que mais pesam.
Ficaram de fora por limite: N8 (balão do Ossian no prólogo: o pacote da rodada 2 não tem capturas de fase
para reconferir) e N12 (bordões de tutorial: igual à rodada 1, 10 linhas com "Segura ATACAR"/"Nada passa sem
lutar" em `lore.ts` e "Cada portão só abre quando todos caírem" em `lore.ts:853, 945, 1045, 1159`).

Resumo: 1 S2, 8 S3, 3 S4.

---

### N13 — A tela de Conquistas conta a virada do jogo desde o primeiro minuto (NOVO)
- Lente: Curiosidade / P4   Camada MDA: estética
- Gravidade: S2   Alcance: Diário → página CONQUISTAS (aberta desde o mapa, tecla L), e o Steam se `syncSteam` publicar as descrições   Custo estimado: P
- Evidência: `JournalScene.ts:223` esconde o **nome** da conquista trancada (`'???'`), mas `JournalScene.ts:225` mostra a **descrição** sempre (`a.desc`, só muda a cor). As descrições em `achievements.ts`:
  - `:37` "Vença o **Xamã** no Trono." (O Mundo Livre)
  - `:39` "Aceite a ajuda do Xamã." (De Volta para Casa)
  - `:38` "Liberte os escolhidos da Vila dos Ossos." (o final secreto)
  O jogador que abre o Diário antes da Maré lê, com todas as letras, que o conselheiro gentil é o chefe final, que há uma escolha no fim e que existe um terceiro final. A revelação foi construída com 9 mundos de pistas (`lore.ts:1355` "Não existe portão... Existiam selos") e esta tela a entrega de graça.
- Por quê: P4 pede que nada seja dito com todas as letras (a própria regra de `tips.ts:2`). A pergunta "o Hex é amigo?" é o motor da curiosidade; respondida no menu, as rachaduras e os escorregões viram confirmação, não descoberta (estética Narrativa e Descoberta, GDD §6.4).
- Proposta: conquistas de história ficam secretas até destravar: no `JournalScene.ts:225` mostrar `on ? a.desc : '???'` para uma lista `SECRET = ['free', 'freechosen', 'home']` (ou um campo `secret: true` em `Achievement`). Se quiser dar pista, trocar por desc neutra quando trancada: "Chegue ao fim da história." / "Escolha outro caminho no fim." / "Há algo a devolver na Vila dos Ossos.". O mesmo flag deve ir para o Steam (conquista oculta).   Dono sugerido: dinamica

### N14 — A interface diz "selo" e "selado" antes da revelação dos selos (NOVO)
- Lente: Curiosidade / P4   Camada MDA: estética
- Gravidade: S3   Alcance: mapa de toda área (rei trancado), fim de cada dungeon, conquista do 1º rei   Custo estimado: P
- Evidência: a revelação do Trono gira em torno da palavra: `lore.ts:1355` "Não existe portão, Ossian. Existiam **selos**. Nove." e `lore.ts:1356` "Os reis... eles não guardavam fragmentos?". Antes disso, a própria interface já usa a palavra ligada aos **reis**:
  - `MapScene.ts:1003-1004`: título "SELO DO REI" e "Correntes roxas prendem o caminho... e o selo se abre." (EN `en.json:1878` "KING'S SEAL").
  - `MapScene.ts:986`: "O rei está **selado**: limpe a DUNGEON desta área para enfrentá-lo."
  - `DungeonScene.ts:775`: "O guardião caiu. O **selo do rei** desta área está aberto."
  - `achievements.ts:31`: conquista "**Primeiro Selo**" — "Derrote o primeiro rei." O toast sai logo depois do Rei Tubarão (`achievements.ts:75`). É a frase do segredo (`areas.ts:7`: "na verdade cada rei é um selo da prisão dele").
  - Somado aos dois escorregões do Hex com a mesma palavra (`lore.ts:967`, `:1017`, ver N4), o jogador ouve "selo" ligado a "rei" umas 20 vezes antes do Trono.
- Por quê: um escorregão do Xamã é pista porque é raro e sai da boca dele. Quando o menu repete a palavra como termo técnico, ela perde o peso de pista e a revelação "Existiam selos" soa como algo que o jogo já tinha dito.
- Proposta: chamar a trava da dungeon por outro nome: "CORRENTES DO REI" / "O rei está acorrentado: limpe a DUNGEON desta área..." / "As correntes do rei desta área se partiram." (as correntes roxas já estão no texto e no mapa, `WorldScene.ts:825`, e combinam com a cor do Hex). Conquista `seal1` → "Primeiro Fragmento"; `seal5`/`seal9` já falam de coroa. Manter "selo" só no Trono e depois dele (`lore.ts:585`, `:1352` em diante, `shamanboss.ts`, `GameScene.ts:3829`, que só aparece no final). Atualizar as 11 línguas (as chaves mudam).   Dono sugerido: dinamica

### N15 — Sobras da ordem fixa que o R1-12 não pegou (beats, voo e resumos) (NOVO, resto do N1)
- Lente: Curiosidade / P4   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Reino das Asas (2 fases), Duelo no Céu, mapa do mundo (Maré), Céu de Brasa, Fuga da Forja   Custo estimado: P
- Evidência: o teste `src/test/lore-ordem.test.ts:16-25` só varre `CHAPTER_BY_ID`. Ficaram de fora:
  - `beats.ts:408` (wingwinds) "Falta um só. Um só, Ossian, e..." e `beats.ts:426` (flight) "Depois dele, as contas estão quase fechadas." O Reino abre com o acordo dos Príncipes (`areas.ts:137`, `:222-225`), que pode vir logo depois da Pradaria: o Reino pode ser o 3º ou 4º rei.
  - `lore.ts:425` (plane, chefe do Céu): "Comeu as brasas da forja... O Príncipe dos Morcegos te leva até ele." Céu e Forja abrem juntos (`areas.ts:91`, `:126`), e os Príncipes estão nas Teias (`areas.ts:76`, fase `princes`). Quem faz o Céu primeiro voa num príncipe que ainda não conheceu e que depois pode ter de derrubar.
  - `areas.ts:39` (Maré): "A praia onde a caveira desperta." Ainda visível na captura `validacao/qualidade/rodada-2/capturas/telas/world_paisagem.jpg` (painel de baixo), enquanto `areas.ts:163` diz que Ossian desperta na Vila dos Ossos.
  - `lore.ts:260` (sky): o capítulo foi reescrito, mas o título continua "**Santuário** das Nuvens", nome quase igual ao "Santuário do Xamã" da ilha central (`areas.ts:144`) — e a fala de `lore.ts:264` ("uma fila de coroas quebradas no altar") era do santuário do Xamã.
  - `lore.ts:249` (chase, texto novo do R1-12): "A montanha **sente** o fragmento e **acordou**" mistura presente e passado.
- Por quê: o mesmo do N1 — erro de continuidade parece pista falsa. "Falta um só" com cinco reis de pé ensina o jogador a não confiar no texto, e o P4 depende de confiar nele.
- Proposta: `beats.ts:408` → "Deixa que soprem. Cada um que cai, Ossian, me deixa mais perto..."; `beats.ts:426` → "Derruba-o. As contas vão fechando."; `plane` → "Comeu brasa demais. Agora quer o céu. Um morcego das cavernas te leva até ele." (e um `plane_bat` com o príncipe só quando `hasPact()`); Maré → "Primeiro reino de verdade. O Tubarão-Arpão guarda o primeiro fragmento."; sky → título "Nuvens do Diabrete"; chase → "A montanha sentiu o fragmento e acordou.". Estender `lore-ordem.test.ts` para varrer também `BEATS` e `AREAS[].blurb`, com o regex ganhando "falta um só|quase fechad".   Dono sugerido: dinamica

### N2 — A regra dos nomes riscados ainda se contradiz (reavaliado: sem mudança)
- Lente: Curiosidade / P4   Camada MDA: estética
- Gravidade: S3   Alcance: Teias, Santuário, final secreto   Custo estimado: P
- Evidência: igual à rodada 1. `lore.ts:199-201` "Dezenas... Este aqui... 'Ossian'. Riscado." contra `finale.ts:43` "Os nomes riscados na pedra... **eram todos Ossian**." e `lore.ts:1411` (final secreto) "Eu conheço todos" — o final pede nomes distintos. A biblioteca segue dizendo as duas coisas: `lore.ts:345` "Todos os livros têm o mesmo título na lombada: 'Ossian'" contra `beats.ts:445` "Livros com nomes na lombada. Todos riscados. Menos o último." A rachadura das Teias (`lore.ts:1452`, "Eu estive aqui. Eles também.") também supõe pessoas diferentes.
- Por quê: o final secreto (`canFreeChosen`) é a maior recompensa de quem seguiu as pistas, e a fala que o fecha perde o sentido se todos se chamavam Ossian.
- Proposta: a da rodada 1: cada escolhido tinha o próprio nome e o Xamã rebatizou todos de "Ossian". `finale.ts:43` → "Os nomes riscados na pedra... todos viraram Ossian. Tu és só o último."; `lore.ts:345` → "Livros com nomes na lombada. Todos riscados, e 'Ossian' escrito por cima."   Dono sugerido: dinamica

### N4 — O Xamã continua escorregando 9 vezes, duas com "selo" (reavaliado: sem mudança)
- Lente: Curiosidade / P4   Camada MDA: estética
- Gravidade: S3   Alcance: todos os mundos   Custo estimado: P
- Evidência: as mesmas 9 ocorrências: `lore.ts:743`, `:967` ("Quem guarda um selo... quer dizer, um fragmento"), `:1017` ("Quanto mais selos caem... quer dizer"), `:1163`, `:1171`, `:1498`, `beats.ts:239`, `:316`, mais `lore.ts:281` ("desde que eu cheguei aqui"). `:967` (swampedge) e `:1017` (deeplagoon) estão na mesma área, a Lagoa. Com o N14, a palavra "selo" fica ainda mais gasta.
- Por quê: nove escorregões viram muleta, e o jogador adivinha a virada antes do Trono.
- Proposta: no máximo 3, um por terço (`beats.ts:239`, `lore.ts:743`, `lore.ts:1163`). `:967` → "Quem guarda o que eu... o que todos querem, não dorme."; `:1017` → "Quanto mais fragmentos juntas, mais eu posso. Mais nós podemos."; nos outros, silêncio ou mudança de assunto ("Pula, Ossian.").   Dono sugerido: dinamica

### N3 — A rachadura ainda corta pergunta e resposta (reavaliado: sem mudança)
- Lente: Lemarchand (atenção) / P4   Camada MDA: dinâmica
- Gravidade: S3   Alcance: wreck, boneyard, treetops, firewinds   Custo estimado: P
- Evidência: `GameScene.ts:464` põe a rachadura no fim de `beatsLeft` com `crack.screen`, que é 2 em todas (`lore.ts:1449-1457`). wreck: `beats.ts:37` (cenário 2) "Ninguém sai destas ilhas de navio..." → rachadura (cenário 2) → `beats.ts:38` (cenário 3) "...Era para ser um consolo?". boneyard: `beats.ts:88` "São de quem veio antes" → rachadura → `beats.ts:89` "Antes de quem, Hex? ...Hex?". treetops e firewinds: lampejo 'f' e rachadura no mesmo cenário, duas telas sépia seguidas (`GameScene.ts:1496`).
- Por quê: o par pergunta–resposta é o que faz rir ou desconfiar; uma tela cheia no meio o desmonta.
- Proposta: `screen: 4` nessas quatro (cenário sem beat; todas as fases têm 5 cenários, ver `dados.json`) e um teste em `integrity.test.ts`: rachadura nunca no cenário de um 'f' nem entre um 'x' e um 's' seguidos.   Dono sugerido: dinamica

### N5 — Paredões de diálogo antes de algumas fases (reavaliado: sem mudança)
- Lente: P4 / Fluxo   Camada MDA: dinâmica
- Gravidade: S3   Alcance: volcano, sky, stairs, cave, shore, p_vila, doors   Custo estimado: P
- Evidência: contagem refeita nesta rodada em `CHAPTER_BY_ID`: volcano **11 falas / 708 caracteres** (`lore.ts:230-245`), sky 9/532, stairs 9/528, cave 8/526, p_vila 8/495, shore 8/489, doors 8/474. Falas acima de 100 caracteres: `dark` 113, `plane_bee` 108, `p_vila` 102. Dentro das fases o ritmo é bom e uniforme (`dados.json`: 2–3 beats por fase em todas as 90 fases de área, maior beat 109 em `cloudcastle`), o que deixa o contraste com o capítulo de 11 falas ainda mais forte.
- Por quê: GDD §2 P4 pede "falas curtas"; onze cliques antes do chefe esfriam a ansiedade boa.
- Proposta: limite de 7 falas e 90 caracteres por fala no capítulo, com teste em `integrity.test.ts`. Em volcano, levar o rosto no reflexo e o "Eu levo quem cai" (`lore.ts:237-242`) para beats dos cenários 1 e 3 de `volcano` (hoje só 2 beats).   Dono sugerido: dinamica

### N6 — Morador fala piada fora do mundo; chefes prometidos falantes são mudos (reavaliado: sem mudança)
- Lente: P4 / coerência da lore   Camada MDA: estética
- Gravidade: S3   Alcance: casas trancadas, Covil da Rainha, Rei Tubarão   Custo estimado: P
- Evidência: `GameScene.ts:2808` abre balão com o nome "Morador"; `houses.ts:101` "Se é a **vacina**, eu já tomei. Se é o fim do mundo, já sei." (`lore.ts:7`: "Só dois personagens falam"). Hex promete falas que não vêm: `beats.ts:198` "A Rainha... Ela vai falar. Elas sempre falam.", `:202` "antes que ela te enrole em palavras", `:64` "Não escutes nada do que ele disser" (Rei Tubarão). Os únicos `SpeechBubble` são Ossian, Hex, Morador e o `say` do final/príncipes (`GameScene.ts:1474-1475, 2808, 2945, 2989, 3053, 3664`).
- Por quê: promessa sem entrega frustra a curiosidade; "vacina" quebra o tom do reino dos mortos.
- Proposta: tirar "vacina" (manter "Se for o Hex de novo, diz que eu não estou!", ótima pista) e trocar o nome do balão por "…" ou "Voz atrás da porta". `beats.ts:198` → "A Rainha está logo ali. Ela vai te olhar como se soubesse. Não olhes de volta."; `:202` → "Corta os fios antes que ela te enrole."; `:64` → "Não olhes para os olhos dele. Reis guardam o que é dos outros."   Dono sugerido: dinamica

### N7 — Parentesco e gênero dos Príncipes ainda se contradizem (reavaliado: sem mudança)
- Lente: coerência da lore   Camada MDA: estética
- Gravidade: S3   Alcance: flight_bee, conquistas   Custo estimado: P
- Evidência: `lore.ts:303` "quer vingança pelo **sobrinho**" e `lore.ts:306` "Agora derruba o **pai**." no mesmo capítulo; `achievements.ts:36` "Faça o acordo com a **Princesa** Abelha" contra "Príncipe das Abelhas" em todo o resto (`lore.ts:301`, `princes.ts`). `achievements.ts:35` diz "Príncipe Morcego" e o jogo diz "Príncipe dos Morcegos" (`lore.ts:422`).
- Por quê: erro visível numa tela lida com calma tira a confiança no texto que carrega as pistas.
- Proposta: `lore.ts:306` → "Agora derruba o tio."; `achievements.ts:35-36` → "Príncipe dos Morcegos" / "Príncipe das Abelhas" (e as chaves nas 11 línguas).   Dono sugerido: dinamica

### N9 — A voz do Xamã mistura "tu" com imperativo de "você"; lusitanismos (reavaliado: sem mudança)
- Lente: tom / PT   Camada MDA: estética
- Gravidade: S4   Alcance: 13 falas   Custo estimado: P
- Evidência: `lore.ts:481` "Não deixa", `:568` "Não encosta", `:641` "não para de atirar", `:691` "Não encosta", `:701` "não para de atirar", `:763` "Não para.", `:813` "Não olha", `:935` "Não deixa encostar", `:1095` "não pousa", `:373` "Pega, se quiser"; lusitanismos `lore.ts:1410` "Estás a jogar fora" e `beats.ts:156` "Faz-lhe esse favor".
- Por quê: o "tu" arcaico é a marca do Xamã; quando ele escorrega de registro, parece outro personagem (e não de propósito, como em N4).
- Proposta: "não deixes / não encostes / não pares / não olhes / não pouses / se quiseres"; "Estás jogando fora"; "Faz esse favor a ele".   Dono sugerido: dinamica

### N10 — EN perde o duplo sentido de "nada" e traduz uma expressão que não existe (reavaliado: sem mudança)
- Lente: tradução coerente com o tom   Camada MDA: estética
- Gravidade: S4   Alcance: 2 falas-chave   Custo estimado: P
- Evidência: `en.json:1339` "Não penses nisso. Nada, Ossian. Só nada." → "Don't think about it. Swim, Ossian. Just swim." (some o "nada" = vazio). `finale.ts:58` "Isso não estava na barca" (não é expressão do PT) → `en.json:1348` "That wasn't on the ferry", sem sentido.
- Por quê: o humor seco do Hex (P5) vive desses duplos sentidos.
- Proposta: EN → "Don't think. Swim, Ossian. Think of nothing."; PT `finale.ts:58` → "Isso não estava no trato com o barqueiro. NÃO estava no trato!"; EN → "That was not the bargain. That was NOT the bargain!".   Dono sugerido: dinamica

### N11 — Texto morto da história antiga, e um boato que só faz sentido nela (reavaliado + novo item)
- Lente: coerência da lore   Camada MDA: mecânica
- Gravidade: S4   Alcance: lore.ts, tips.ts (telas de carregamento), GDD   Custo estimado: P
- Evidência: `EPILOGUE` (`lore.ts:1421`) segue sem uso (grep: só a definição) e conta a história antiga — `:1430` "Faz tanto tempo que esqueci o meu nome" —, como o cabeçalho `lore.ts:20-24` ("ficar e reinar no lugar de Hex"). **Novo**: o boato `tips.ts:59` "O Xamã conhece o nome de cada rei. Mas nunca diz o próprio." contradiz o jogo atual, em que ele é "Xamã Hex" em todo balão (`lore.ts:40`) e o nome é pista ("fogem só de ouvir o nome dele", `lore.ts:1456`). O GDD §5 (`docs/qualidade/GDD.md:53`) ainda diz "dois finais" (são três).
- Por quê: boato de tela de carregamento é pista (`tips.ts:2`); um que contradiz o que se vê vira pista falsa. O texto morto convida a reintroduzir a versão antiga.
- Proposta: apagar `EPILOGUE` e atualizar o cabeçalho; trocar `tips.ts:59` por "O Xamã conhece o nome de cada rei. E o de cada caveira que já passou por aqui."; GDD → "três finais (dois abertos e um secreto)".   Dono sugerido: dinamica

---

## O que está bom (não estragar)

1. **Pistas em camadas que não falam com todas as letras**: os boatos das telas de carregamento (`tips.ts:55-61`, ex.: "Toda vez que um rei cai, alguém jura ouvir uma corrente arrebentando ao longe", "'Fragmento' é uma palavra estranha para algo que pulsa como um coração") e as correntes roxas do santuário até cada área, que partem quando o rei cai e escurecem o céu (`WorldScene.ts:825-870`). É o P4 exato; o N14 só pede que o *menu* não diga a palavra.
2. **O R1-12 funcionou onde mexeu**: os capítulos das áreas livres dizem "um dos fragmentos"/"mais um fragmento" (`lore.ts:193, 723, 1139`), a fala do machado virou pergunta boa ("Um machado? De onde você tirou isso, Hex?", `lore.ts:448`) e o capítulo `sky` ganhou a melhor troca do jogo: "Eu jurei que ele abriria. Não jurei para que lado." (`lore.ts:269`). Há teste protegendo.
3. **Ritmo dentro das fases**: 2–3 beats por fase, maior ~80 caracteres, em todas as 90 fases de área (`dados.json`, campos `falas`/`falaMaior`). Nenhuma fase muda e nenhuma tagarela.
4. **As nove rachaduras** (`lore.ts:1448-1458`): cada sonho planta uma lembrança falsa e um mundo depois a desmente com um detalhe concreto (o estilingue de cabo rachado, a menina com a vela). Página Sonhos do Diário guarda as duas metades (`JournalScene.ts:180-189`).
5. **Tradução completa**: toda fala de `lore.ts`, `beats.ts`, `finale.ts`, `houses.ts`, `princes.ts`, `shamanboss.ts` e `achievements.ts` tem chave no `en.json` (varredura desta rodada: 0 faltando), inclusive os textos novos do R1-12.
