# Achados — qa-narrativa (rodada 1)

Lentes: Lente da Curiosidade (Schell), pilar P4 (mistério gentil), Lemarchand (atenção).
Fontes: `src/data/lore.ts`, `src/data/beats.ts`, `src/game/areas.ts`, `src/game/princes.ts`,
`src/game/houses.ts`, `src/game/finale.ts`, `src/scenes/GameScene.ts`, `src/i18n/locales/en.json`,
pacote `validacao/qualidade/rodada-1/` (dados.json, fases/dossie, fases/capturas, capturas/telas).

Resumo: 1 S2, 7 S3, 4 S4.

---

### N1 — Textos da campanha linear antiga quebram o mapa de ordem livre
- Lente: Curiosidade / P4   Camada MDA: dinâmica
- Gravidade: S2   Alcance: Teias, Forja, Céu de Brasa, Reino das Asas, Bosque e o mapa do mundo (cerca de 10 telas de capítulo)   Custo estimado: P
- Evidência: `src/game/areas.ts:8-10` e `:204-218`: depois da Pradaria, as áreas 3–8 abrem **em qualquer ordem**, e o Reino abre com o acordo (`:217`). O `StoryScene.ts` já sabe disso ("as áreas têm ordem livre"). Mesmo assim, o texto supõe uma ordem fixa:
  - `lore.ts:193` (cave, 1ª fase das Teias): "O **segundo** fragmento está lá no fundo". `lore.ts:657` (gnollking) também diz "segundo".
  - `lore.ts:723` (forgegate): "Guardando o **quinto** fragmento".
  - `lore.ts:260-271` (sky, 1ª fase do Céu de Brasa): "O lar do Xamã. O **último** fragmento espera no altar", "Bem-vindo ao meu santuário", "Quando eu pegar o último fragmento, o portão abre". O Santuário do Xamã é outra área (`areas.ts:146-157`, `CENTER`).
  - `lore.ts:1139` (wingsgate): "O último fragmento. Depois dele, a coroa está inteira." `beats.ts:408` "Falta um só", `beats.ts:426` "as contas estão quase fechadas" e `lore.ts:1183` "quase a última". O Reino pode ser a 3ª área vencida.
  - `lore.ts:425` (plane, chefe do Céu): "Teu novo aliado te leva até ele". O Céu pode vir antes das Teias, que é onde se faz o acordo (`princes`). Sem acordo, o mapa usa `bat_idle` (`MapScene.ts:419`).
  - `lore.ts:448` (key4, Bosque): "Um machado? No Santuário só tinha nuvem."; `lore.ts:249` (chase, 2ª fase da Forja): "O Minotauro martelou fundo demais e a montanha acordou", que é a fuga **depois** do chefe, mas o chefe é a última fase (`volcano`).
  - `areas.ts:39` (Maré): "A praia onde a caveira desperta". Com o prólogo, ela desperta na Vila dos Ossos (`areas.ts:163`, `lore.ts:61-66`). A captura `capturas/telas/world_paisagem.jpg` mostra essa frase no painel.
- Por quê: num mistério feito de pistas, um erro de continuidade parece uma pista falsa. O jogador desconfia do texto, e não do Xamã. Isso fere o P4 e a estética Narrativa (GDD §6.4).
- Proposta: trocar os ordinais por frases sem ordem ("um dos fragmentos", "mais um fragmento"). Onde a contagem importa (sky, wingsgate, wingwinds, flight), usar `chapterFor` com uma variante que leia quantas áreas já caíram (`areaCleared`), como já se faz com `_bee`. Reescrever o capítulo `sky` como "ilhas de nuvem do Diabrete" (sem santuário nem último fragmento). Em `plane`, usar uma variante sem aliado ("um morcego selvagem te leva") quando `!hasPact()`. Mover a fala da fuga para depois do chefe ou trocar o motivo dela ("a montanha sente o fragmento"). Trocar o blurb da Maré para "Primeiro reino de verdade".   Dono sugerido: dinamica

### N2 — A regra dos nomes riscados se contradiz (a pista central do final secreto)
- Lente: Curiosidade / P4   Camada MDA: estética
- Gravidade: S3   Alcance: Teias, Santuário, final secreto   Custo estimado: P
- Evidência: `lore.ts:199-201` (cave): "nomes riscados... Dezenas... Este aqui... 'Ossian'. Riscado." (um entre vários). `beats.ts:165-167` (nest): "Aranha escreve 'Ossian', Hex?". `finale.ts:43` (fala do Xamã na luta): "Os nomes riscados na pedra... **eram todos Ossian**." `lore.ts:1411` (ENDING_CHOSEN): "Eu conheço todos. Estavam riscados na pedra da caverna." O final pede **nomes distintos** para devolver. `lore.ts:345` (library): "Todos os livros têm o mesmo título: 'Ossian'", contra `beats.ts:445-447`: "Livros com nomes na lombada. Todos riscados. Menos o último... Está em branco."
- Por quê: o final secreto depende de o jogador ter lido os nomes verdadeiros dos outros escolhidos. Se eram todos "Ossian", a fala que liberta os nomes perde o sentido. A biblioteca diz duas coisas opostas na mesma fase.
- Proposta: fixar uma regra só: cada escolhido tinha o próprio nome, e o Xamã batizou todos de "Ossian". Na pedra, então, há o nome verdadeiro riscado e "Ossian" escrito por cima. Reescrever `finale.ts:43` ("todos viraram Ossian. Tu és só o último"), `lore.ts:345` ("Livros com nomes na lombada, todos riscados e trocados por 'Ossian'") e manter o beat do último livro em branco.   Dono sugerido: dinamica

### N3 — A rachadura corta o diálogo no meio e gruda em outro lampejo
- Lente: Lemarchand (atenção) / P4   Camada MDA: dinâmica
- Gravidade: S3   Alcance: wreck, boneyard, treetops, firewinds (4 das 9 rachaduras)   Custo estimado: P
- Evidência: `GameScene.ts:453` põe a rachadura no fim de `beatsLeft`, no cenário `crack.screen` (2 em todas, `lore.ts:1449-1458`). A fila (`GameScene.ts:1426-1431`) dispara em ordem:
  - wreck: `beats.ts:37` Hex "Ninguém sai destas ilhas de navio..." → **rachadura** → `beats.ts:38` Ossian "...Era para ser um consolo?" (a resposta perde o gancho).
  - boneyard: `beats.ts:88` Hex "São de quem veio antes" → **rachadura** → `beats.ts:89` "Antes de quem, Hex? ...Hex?".
  - treetops `beats.ts:266` e firewinds `beats.ts:365`: um lampejo 'f' no cenário 2 e a rachadura logo depois. São duas telas sépia seguidas ("· LEMBRANÇA ·" e "· ALGO NÃO BATE ·", `GameScene.ts:1474`).
- Por quê: o par pergunta–resposta é o que faz rir ou desconfiar. Separá-lo com uma tela cheia de texto quebra o ritmo, e dois lampejos colados se anulam.
- Proposta: dar a cada rachadura um cenário próprio (`screen: 4` nessas quatro, onde não há beat) ou inserir a rachadura **antes** dos beats do mesmo cenário. Acrescentar um teste em `integrity.test.ts`: nenhuma rachadura no mesmo cenário de um beat 'f' ou entre um 'x' e um 's' seguidos.   Dono sugerido: dinamica

### N4 — O Xamã escorrega demais nas palavras e diz "selo" cedo
- Lente: Curiosidade / P4 ("o Xamã é amigo… e não é")   Camada MDA: estética
- Gravidade: S3   Alcance: todos os mundos (9 ocorrências)   Custo estimado: P
- Evidência: o recurso "quer dizer… / digo…" aparece em `lore.ts:743` ("prisões. Quer dizer..."), `:967` ("Quem guarda um **selo**... quer dizer, um fragmento"), `:1017` ("Quanto mais **selos** caem... quer dizer"), `:1129` ("...E prisões"), `:1163` ("comigo. Digo: com o reino"), `:1171` ("desde que eu... desde que o reino existe"), `:1498` (primeira transformação), `beats.ts:239` ("Uma corrente. Digo, uma coroa") e `beats.ts:316` ("...É um ditado. Esquece."). As duas de "selo" estão na mesma área (Lagoa, fases 1 e 6). "Selos" é a palavra exata da revelação (`lore.ts:1355` "Não existe portão... Existiam selos. Nove.").
- Por quê: um escorregão é pista; nove viram muleta, e o jogador adivinha a virada antes do Trono. O mistério deixa de ser gentil e fica óbvio (Lente da Curiosidade: a pergunta precisa durar).
- Proposta: deixar no máximo 3 escorregões, um por terço da campanha (manter `beats.ts:239`, `lore.ts:743`, `lore.ts:1163`). Trocar os de "selo" por desvios sem a palavra (ex.: `:967` "Quem guarda o que eu... o que todos querem, não dorme."). Nos outros, trocar o escorregão por silêncio ou mudança de assunto, que já funciona bem (ex.: `lore.ts:518` "Pula, Ossian.").   Dono sugerido: dinamica

### N5 — Paredões de diálogo antes de algumas fases (contra "falas curtas")
- Lente: P4 / Fluxo   Camada MDA: dinâmica
- Gravidade: S3   Alcance: volcano, sky, stairs, cave, shore, p_vila, doors   Custo estimado: P
- Evidência: contagem de `CHAPTER_BY_ID` (`lore.ts:59-1255`): volcano tem **11 falas / 708 caracteres** (`:230-246`); sky 9/532, stairs 9/528, cave 8/526, p_vila 8/495, shore 8/489, doors 8/474. A média é 4,7 falas. O chefe da Forja ainda soma 2 beats (`beats.ts:245-248`) e o intro da fase (dados.json `volcano.intro = 80`). A fala mais longa tem 113 caracteres (`lore.ts:360`, dark).
- Por quê: o GDD §2 P4 pede "falas curtas". Onze cliques antes de um chefe esfriam a vontade de jogar (a ansiedade boa vira espera). Ao mesmo tempo, as fases bônus têm 2 falas, e o ritmo entre fases fica desigual.
- Proposta: limite de 7 falas e 90 caracteres por fala no capítulo, com teste em `integrity.test.ts` (já existe o mínimo de 4, `:83-86`). Em volcano, mover as falas sobre o rosto no reflexo e o "Eu levo quem cai" (`:237-242`) para beats dentro da fase (`beats.ts` volcano, cenários 1 e 3).   Dono sugerido: dinamica

### N6 — Personagens que falam fora da regra, e chefes que deviam falar e não falam
- Lente: P4 / coerência da lore   Camada MDA: estética
- Gravidade: S3   Alcance: casas trancadas, Ninho dos Príncipes, Covil da Rainha, Arena do Tubarão   Custo estimado: P
- Evidência: `lore.ts:7` e `:27` dizem "Só dois personagens falam". Mas:
  - `houses.ts:89-102` + `GameScene.ts:2786`: balão com o nome "Morador" e 12 falas de piada, entre elas "Se é a **vacina**, eu já tomei" (referência moderna, fora do mundo).
  - `princes.ts:80-159`: os Príncipes têm cerca de 15 falas. Hex marca isso como exceção ("Os príncipes falam... Coisa rara", `lore.ts:415`), e funciona.
  - O contrário também acontece: Hex promete chefes falantes que ficam mudos. `beats.ts:198` "A Rainha... Ela vai falar. Elas sempre falam.", `beats.ts:202` "antes que ela te enrole em palavras", `beats.ts:64` "Não escutes nada do que ele disser" (Rei Tubarão). Só `princes.ts`, `merchantboss.ts:68` (fala do Ossian) e `shamanboss.ts` chamam `host.say`.
- Por quê: a promessa sem entrega frustra a curiosidade. Um morador que fala piada de vacina quebra o tom do Reino dos mortos, que é calado.
- Proposta: tirar o nome "Morador" do balão e trocar as falas por sons e onomatopeias ("Toc toc... *silêncio*", "Xô!"), ou dar a elas o tom do mundo (tirar "vacina"; manter "Se for o Hex de novo, diz que eu não estou!", que é uma ótima pista). Reescrever `beats.ts:64/198/202` sem prometer fala ("Ela vai te olhar como se soubesse. Não olhes de volta.").   Dono sugerido: dinamica

### N7 — Parentesco e gênero dos Príncipes se contradizem
- Lente: coerência da lore   Camada MDA: estética
- Gravidade: S3   Alcance: flight_bee, conquistas   Custo estimado: P
- Evidência: no mesmo capítulo, `lore.ts:303` diz "o Rei dos Morcegos quer vingança pelo **sobrinho**" e `lore.ts:306` diz "Tu quiseste derrubar o príncipe. Agora derruba o **pai**." Em `achievements.ts:36` aparece "Faça o acordo com a **Princesa** Abelha" (EN "Bee Princess"), mas todo o resto chama de "Príncipe das Abelhas" (`princes.ts:16,130,178`, `lore.ts:302,433`, `shmup.ts:32`).
- Por quê: são erros pequenos, mas visíveis numa tela que se lê com calma. Eles tiram a confiança no texto, e no P4 o texto é a fonte das pistas.
- Proposta: escolher "sobrinho" nos dois capítulos (`lore.ts:291` já usa sobrinho) e trocar `:306` por "Agora derruba o tio". Trocar "Princesa Abelha" por "Príncipe das Abelhas" em `achievements.ts:36` e na chave do EN.   Dono sugerido: dinamica

### N8 — Balão do Ossian solto do Ossian no prólogo
- Lente: Lemarchand (quem fala?)   Camada MDA: estética
- Gravidade: S3   Alcance: p_vila (primeira cena do jogo), possivelmente todos os sonhos do prólogo   Custo estimado: P
- Evidência: `validacao/qualidade/rodada-1/fases/capturas/p_vila/c0_entrada.jpg`: o balão "OSSIAN: Por que você luta como um de nós?" está sobre o Ossian (x≈220). Em `.../p_vila/c1.jpg`, a mesma fala aparece no centro (x≈640) e aponta para um esqueleto morador, enquanto o marcador P1 continua à esquerda, sem o corpo do Ossian visível. O código ancora em `p.x` (`GameScene.ts:2968`), e o balão parece seguir outra coisa (talvez o `p.x` durante a troca de forma, ou um clamp do `SpeechBubble`).
- Por quê: na primeira cena, com vários esqueletos iguais, o jogador precisa saber quem é ele e quem fala. Um balão que aponta para outro esqueleto confunde a identidade do protagonista.
- Proposta: verificar o anchor do balão durante a cena guiada (`GameScene.ts:2940-2975`). Prender o rabo do balão no sprite do Ossian (`p.sprite.x`) e não esconder o sprite enquanto ele fala.   Dono sugerido: estetica

### N9 — A voz do Xamã mistura "tu" com imperativo de "você", e há lusitanismos soltos
- Lente: tom / PT   Camada MDA: estética
- Gravidade: S4   Alcance: cerca de 12 falas em vários mundos   Custo estimado: P
- Evidência: Hex trata Ossian por "tu" (marca do personagem) e acerta em 16 falas ("não pares", "não sigas", "não encostes"). Erra em `lore.ts:481` "Não deixa", `:568` "Não encosta", `:641` "não para de atirar", `:691` "Não encosta", `:701` "não para de atirar", `:763` "Não para.", `:813` "Não olha", `:935` "Não deixa encostar", `:1067` "Não para em cima", `:1095` "não pousa", e em `:373` "Pega, se quiser" (o certo é "se quiseres"). Lusitanismos isolados no texto pt-BR: `lore.ts:1410` "Estás **a jogar** fora" e `beats.ts:156` "Faz-lhe esse favor".
- Por quê: o "tu" arcaico é o que faz o Xamã soar antigo. Quando ele muda de registro, soa como outro personagem.
- Proposta: padronizar em "não pares / não encostes / não olhes / não deixes / não pouses / se quiseres". Trocar "Estás a jogar fora" por "Estás jogando fora" e "Faz-lhe esse favor" por "Faz esse favor a ele".   Dono sugerido: dinamica

### N10 — EN perde duplos sentidos, e uma expressão PT não existe
- Lente: tradução coerente com o tom   Camada MDA: estética
- Gravidade: S4   Alcance: 3 falas-chave   Custo estimado: P
- Evidência: `en.json`: "Não penses nisso. Nada, Ossian. Só nada." (`beats.ts:47`, o trocadilho nadar/nada) virou "Don't think about it. **Swim**, Ossian. Just swim." e o sentido de "nada" (vazio) se perdeu. Em `finale.ts:58`, "Isso não estava na barca" não é expressão do português (o comum é "não estava no combinado"), e no EN virou "That wasn't **on the ferry**", que não faz sentido.
- Por quê: o humor seco e os duplos sentidos do Hex são o tom (P5 "humor leve"). Uma tradução literal deixa o jogador EN com falas sem graça ou sem sentido.
- Proposta: PT `finale.ts:58` → "Isso não estava no trato com o barqueiro. NÃO estava no trato!"; EN → "That was not the bargain!". EN de `beats.ts:47` → "Don't think. Swim, Ossian. Think of nothing." (guarda o duplo sentido).   Dono sugerido: dinamica

### N11 — Texto morto e documentação de finais desatualizada
- Lente: coerência da lore   Camada MDA: mecânica
- Gravidade: S4   Alcance: lore.ts, GDD   Custo estimado: P
- Evidência: `EPILOGUE` (`lore.ts:1421-1435`) não é importado em lugar nenhum (só `ENDING_FREE`, `ENDING_HOME` e `ENDING_CHOSEN` são, em `StoryScene.ts:5`). Ele conta outra história (atravessar a luz × reinar, "esqueci o meu nome"), a mesma do cabeçalho `lore.ts:23-24`, que já não é a do jogo (Hex quer ser libertado, `lore.ts:1355-1365`). O GDD §5 (`docs/qualidade/GDD.md:53`) fala em "dois finais", mas o código tem três (livre, casa e o secreto dos nomes).
- Por quê: o próximo escritor ou melhorador pode reaproveitar o texto morto e reintroduzir a versão antiga.
- Proposta: apagar `EPILOGUE` (ou mover para um comentário "versão antiga"), atualizar o cabeçalho de `lore.ts` e corrigir o GDD para "três finais (dois abertos e um secreto)".   Dono sugerido: dinamica

### N12 — Bordões de tutorial repetidos esvaziam a voz do Hex
- Lente: Theory of Fun (padrão gasto) / tom   Camada MDA: estética
- Gravidade: S4   Alcance: 17 falas em 8 mundos   Custo estimado: P
- Evidência: "Cada portão só abre quando todos caírem" aparece quase igual 4 vezes (`lore.ts:853, 945, 1045, 1159`). "Segura ATACAR" e "Nada passa sem lutar" somam 17 linhas nos capítulos e blurbs (grep em `lore.ts`/`beats.ts`). Ex.: `lore.ts:1025` "Segura ATACAR e avança." e `:1211` "Segura ATACAR e atravessa." são a fala inteira do Hex no capítulo.
- Por quê: a fala de tutorial repetida ensina o jogador a pular o diálogo, e ele pula também as pistas.
- Proposta: deixar a regra mecânica para a placa (que já existe na fase) e dar ao Hex, nessas fases, uma frase de personagem ligada ao lugar (ex.: lizardvillage, que já tem "Eles não são de verdade, Ossian. Nada aqui é. Só tu.").   Dono sugerido: dinamica

---

## O que está bom (não estragar)

1. **A fila de falas nunca sobrepõe texto**: `GameScene.ts:1419-1460` dispara um beat por vez, espera o tempo de leitura (`max(2800, len*58)`), pausa na faixa PERIGO do chefe e não abre balão do Ossian fora do quadro. Isso cumpre o P4 "nunca por cima de outra" (captura `fases/capturas/shore/c3.jpg`: balão limpo, legível, sem conflito com a placa).
2. **Rachaduras ligadas aos sonhos do prólogo** (`lore.ts:1448-1458` + `beats.ts`): cada sonho planta uma "lembrança" falsa e, num mundo depois, um detalhe a desmente. É a Lente da Curiosidade bem aplicada, com recompensa no final secreto (`canFreeChosen`).
3. **Lampejos curtos e sensoriais** (`beats.ts` 'f'): cheiro, som, uma mão, uma cor. Eles revelam a irmã, a ponte e o roxo aos poucos, sem nomear, e combinam com as 9 memórias grandes (`lore.ts:1296-1342`).
4. **O tom do Hex quando ele acerta**: mudança de assunto seca ("Pula, Ossian.", `lore.ts:518`; "Desvia dos espinhos.", `:997`) e as falas de busca na nuvem (`REVIVE_LINES`, `lore.ts:1484-1491`: "Ainda não."). É sutil, funciona, e o "Ainda não" ecoa na memória 8.
5. **As piadas do Ossian em cada forma nova** (`SHIFT_QUIPS`, `lore.ts:1504-1516`) e o glossário EN consistente (Tide Gate, Village of Bones, Harpoon Shark, Crimson Minotaur sem variantes em `en.json`).
