# Achados — qa-enredo (rodada 2)

Lentes: Jornada do Herói / três atos (Campbell, Vogler), preparação e pagamento (Chekhov), ludonarrativa
(Hocking), o modelo Shadow of the Colossus, Lente da Curiosidade e Lente da História (Schell). Pilar P4 do GDD.
Fontes: `src/data/lore.ts`, `src/data/beats.ts`, `src/data/tips.ts`, `src/game/areas.ts`, `src/game/finale.ts`,
`src/game/shamanboss.ts`, `src/game/merchantboss.ts`, `src/game/upgrades.ts`, `src/scenes/StoryScene.ts`,
`src/scenes/WorldScene.ts`, `src/scenes/MemoryScene.ts`, `src/scenes/ShopScene.ts`, `src/scenes/GameScene.ts`.
Não rodei o jogo. Os achados da rodada 1 (`qa-narrativa` N1 a N12) não se repetem aqui. N1 foi resolvido
(R1-12), e onde um achado meu encosta num achado aberto, eu cito o número.

Resumo: 4 S2, 6 S3, 2 S4.

---

### E1 — O que o Ossian quer não fecha: a "casa" do prólogo não é a casa da jornada
- Lente: Jornada do Herói (o desejo do herói) / Lente da História   Camada MDA: estética
- Gravidade: S2   Alcance: prólogo, Ilhas da Maré e todo o arco "voltar para casa"   Custo estimado: P
- Evidência: no prólogo, Hex diz que Ossian já está em casa: `lore.ts:67` "Nasceste aqui, na Vila dos Ossos.
  Cresceste correndo entre estas casas." O objetivo prometido é vago: `lore.ts:172` "abres o Portão da Maré, e
  tudo volta a ser como deve." Depois o jogo trata o portão como volta para casa sem que ninguém tenha dito
  isso: `lore.ts:266` "Ninguém nunca voltou para casa, voltou?", `lore.ts:516` "Gente que também queria voltar
  para casa", `lore.ts:906` "Você disse que o Portão da Maré leva para fora." Hex nunca disse isso, e o Ossian
  do prólogo não tem motivo para querer sair da vila onde "nasceu".
- Por quê: sem um desejo claro no ato 1, o jogador não sabe o que está em jogo, e a revelação ("não existe
  portão") perde força, porque derruba uma promessa que o jogo nunca fez. No modelo Shadow of the Colossus, o
  pacto inicial tem de ser explícito: o herói faz isso **para ter X**.
- Proposta: deixar o pacto dito no prólogo e ligá-lo às memórias (a mecânica de "uma memória por rei"). Em
  `p_asas`, trocar `lore.ts:172-174` por:
  - S('Hex... se eu juntar a coroa, eu lembro de quem eu era?')
  - X('Lembras de tudo. E o Portão da Maré te leva aonde deves estar. Prometo.')
  - S('Aonde eu devo estar. Não "para casa".')
  - X('Para todos nós, Ossian. Para todos nós.')

  Em `shore` (`lore.ts:187-188`), trocar "E a vila? Os outros?" por "E se a minha casa não for a vila?", com a
  mesma resposta de Hex. `goldvein:906` então cita uma promessa que existiu.   Dono sugerido: roteiro

### E2 — Os lampejos das fases contam o fim antes das memórias grandes (a ordem livre embaralha a revelação)
- Lente: Curiosidade (ritmo da revelação) / P4   Camada MDA: dinâmica
- Gravidade: S2   Alcance: Reino das Asas, Teias, Céu, Bosque e as memórias 4 a 8   Custo estimado: M
- Evidência: a memória grande sai pela **contagem** de reis (`areas.ts:262-265` `memoryDue` usa `sealsBroken()`).
  Os lampejos 'f' ficam **presos à fase**. O Reino abre logo depois da fase `princes`, antes mesmo da Rainha
  (`areas.ts:214-217`), e pode ser a 3ª área vencida. Os lampejos dele são o clímax:
  - `beats.ts:412` (duskflight) "Alguém na ponte, de roxo. A mão estendida. 'Vem. Eu te levo.'" = memória 7
    (`lore.ts:1330`).
  - `beats.ts:421` (wingguard) "Água gelada. Depois, uma nuvem. E uma voz, calma demais: 'Ainda não.'" = memória 8
    quase palavra por palavra (`lore.ts:1335`).
  - `beats.ts:391` e `:399` (a irmã do outro lado da ponte na chuva) = memória 6. `beats.ts:171` (webbridge) já
    mostra "O pé escorregando".

  Quem fizer Maré → Pradaria → Reino vê o empurrão na ponte e o "Ainda não" e depois ganha a memória 3, "As
  ovelhas". As memórias 7 e 8 chegam horas depois como reprise.
- Por quê: num mistério feito de pistas, o maior pagamento (quem estava na ponte) tem de vir no fim do ato 2.
  Hoje ele vem na ordem em que o jogador escolheu as áreas.
- Proposta: dar aos lampejos "de clímax" um mínimo de selos. O formato fica `[cenário, 'f', texto, minSelos]`, e
  `GameScene` troca o lampejo por um neutro do mesmo mundo enquanto `sealsBroken() < minSelos`. Marcar:
  duskflight e wingguard com 7, skyroute, stormflight e webbridge com 5, gnomevillage e cavein com 3. Lampejos
  neutros para o Reino: "Penas no peitoril de uma janela. Alguém dava migalhas aos pássaros." e "Um varal com
  roupa pequena, batendo ao vento." Acrescentar um teste em `integrity.test.ts` que proíbe trecho de memória
  ≥ 6 sem `minSelos`.   Dono sugerido: dinamica

### E3 — O ato 3 não tem decisão: o Ossian sabe de tudo e continua obedecendo como se não soubesse
- Lente: Jornada do Herói (a provação e a escolha consciente) / Shadow of the Colossus   Camada MDA: estética
- Gravidade: S2   Alcance: Santuário do Xamã (5 fases) e a revelação   Custo estimado: P
- Evidência: o Santuário só abre com as 9 áreas vencidas (`areas.ts:218-219`), então as 9 memórias já foram
  vistas: "Tinha alguém na ponte. De roxo." (`lore.ts:1330`) e "Meu nome não é Ossian. Foi ele quem me deu esse
  nome." (`lore.ts:1340`). Mesmo assim, no Santuário ele continua ingênuo: `lore.ts:333` "Sua casa? Você nunca
  disse que tinha uma casa."; protege a urna de Hex porque ele pediu "por favor" (`lore.ts:480-484`); pergunta
  "É você?" (`lore.ts:349`). Só em `dark` ele diz "Eu não escorreguei" (`beats.ts:451`), e a acusação vem
  inteira na revelação (`lore.ts:1360`).
- Por quê: no Shadow of the Colossus, o herói ajuda o vilão **sem saber**. Aqui o herói já sabe, o jogador também,
  e o texto finge que não. O ato 3 vira um corredor, quando devia ser o herói decidindo ir até o fim por conta
  própria. Isso enfraquece o arco: o Ossian não muda de atitude entre a 1ª e a 9ª memória.
- Proposta: dar ao Ossian um "eu sei, e vou mesmo assim" na entrada do Santuário e manter o tom no resto.
  - `stairs`, nova 1ª fala: S('Eu lembrei da ponte, Hex. Do roxo. Vou subir mesmo assim. Quero ouvir de você.')
    Hex: X('...Então sobe. Lá em cima eu te conto tudo.')
  - `mausoleum` `lore.ts:484`: trocar por S('Eu protejo. Quero você inteiro quando eu perguntar.')
  - `doors` `lore.ts:333`: S('Sua casa. Claro que você tem uma casa. Eu é que não tenho mais a minha.')

  A revelação continua igual. Ela passa a ser um confronto que o herói procurou, e não uma surpresa.   Dono sugerido: roteiro

### E4 — O nome verdadeiro é a maior arma de Chekhov do jogo e nunca dispara
- Lente: preparação e pagamento   Camada MDA: estética
- Gravidade: S2   Alcance: Teias, Minas, Santuário, os três finais   Custo estimado: P
- Evidência: o jogo planta o nome verdadeiro pelo menos 6 vezes. `lore.ts:63` "alguém chama pelo teu nome";
  `lore.ts:195` "Alguém chamava um nome. Acho que era o meu."; `beats.ts:307` "Eu escrevi um nome nela. De
  quem?"; `beats.ts:437` "Alguém gritando um nome na margem do rio. Não era 'Ossian'."; `lore.ts:1193` "Se
  ouvires um nome, não respondas."; e a memória 9, `lore.ts:1340` "Meu nome não é Ossian". Nenhum final paga isso:
  `ENDING_HOME` (`lore.ts:1389-1394`) termina na irmã sem nome; `ENDING_FREE` diz "Agora eu sei quem eu sou"
  (`:1378`) sem dizer o quê; só o final secreto fecha o tema, e de lado ("Ossian. Foi o nome que eu escolhi", `:1416`).
- Por quê: o jogador espera ouvir o nome, ou pelo menos ver o Ossian reagir a ele. Sem isso, o tema
  "nome = identidade" (nomes riscados, livros, "nunca diz o próprio") fica sem desfecho em 2 dos 3 finais.
- Proposta: não é preciso dizer o nome, basta pagar o tema em cada final.
  - `ENDING_HOME`, antes de `:1393`: V('Ela me chamou pelo nome. O de verdade. Eu tinha esquecido como soava.')
  - `ENDING_FREE`, trocar `:1378` por S('Eu volto a ser osso. Tudo bem. O meu nome de verdade eu guardo comigo. Esse, ele não leva.')
  - Manter o fecho do secreto, que fica sendo o contraponto (o nome escolhido).   Dono sugerido: roteiro

### E5 — Falta a virada do meio: seis áreas livres repetem "rei, fragmento, memória" sem mudar o jogo
- Lente: três atos (ponto médio) / Theory of Fun (padrão gasto)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: áreas 3 a 8 e o mapa do mundo   Custo estimado: M
- Evidência: nenhuma fala depende de quantos selos caíram. `sealsBroken()` só é usado no HUD, no céu escuro e
  na corrente (`WorldScene.ts:379, 870, 911`) e para escolher a memória (`areas.ts:263`). Os capítulos são por
  fase (`lore.ts:59`), então Hex fala igual com 2 ou com 7 selos partidos. O único marco de estrutura no meio é
  o acordo dos Príncipes, que muda a montaria e não a relação entre os dois.
- Por quê: o ato 2 precisa de um ponto médio em que a meta ou a relação mudem (Vogler: a "provação" antes da
  "recompensa"). Sem ele, as áreas 3 a 8 ficam intercambiáveis, e o jogador sente repetição e não escalada.
- Proposta: duas cenas curtas no mapa do mundo, disparadas pela contagem (como `memoryDue`), na volta de uma
  área vencida (`WorldScene.sealBreak`). Elas usam o `StoryScene` ou um balão do Hex:
  - **5º selo (virada do meio)**: X('Mais da metade, Ossian.') S('O céu sobre a sua ilha está mais escuro.') X('Coisas grandes fazem sombra. Eu estou ficando... grande.') S('Você disse "eu".') X('Disse "nós". Tu ouviste errado.')
  - **8º selo (véspera)**: S('Falta um, Hex. E eu lembro mais a cada um.') X('Eu sei. Eu também lembro... de ti, cada vez mais leve.')

  Marcar `hasSeen('mid-5')` e `hasSeen('mid-8')` para tocar uma vez só.   Dono sugerido: dinamica

### E6 — O texto diz que Hex não chega perto do fogo nem do fundo; a mecânica mostra a nuvem dele em todo lugar
- Lente: ludonarrativa (Hocking)   Camada MDA: mecânica
- Gravidade: S3   Alcance: Forja (10 fases), fundo das Minas, Casa Sem Luz, e o boato do mapa   Custo estimado: P
- Evidência: o texto planta um limite. `lore.ts:234` "Daqui eu não passo. O fogo... não me suporta. Se caíres
  na lava, terei de esperar a fumaça baixar."; `beats.ts:209` "Eu não entro aí contigo."; `beats.ts:312` "Eu
  não desço tão fundo. Daqui para baixo tu estás só."; `lore.ts:362` "Desta vez eu não vou te buscar se
  caíres."; `tips.ts:55` "o Xamã nunca saiu da ilha central. Nem uma vez." Mas o renascer é o mesmo em toda fase
  da história: Hex chega planando na nuvem e murmura uma frase de `REVIVE_LINES` (`GameScene.ts:2241-2282`),
  sem atraso nem variação no fogo, no fundo ou na Casa Sem Luz.
- Por quê: a nuvem que busca a caveira é a melhor pista ludonarrativa do jogo ("Ainda não"). Quando ela
  contradiz a fala, o jogador aprende que o texto não vale, e os limites de Hex (pista de que ele está preso)
  somem.
- Proposta: (a) nos mundos de fogo, nas fases das Minas marcadas como fundas e em `dark`, usar uma lista
  própria de falas para o renascer, com a nuvem chegando de mais longe e tingida de fumaça: "Fumaça demais...
  mas te achei.", "Quase não passei.", "Não me faças vir aqui de novo." Em `dark`, a nuvem chega **sem** o Hex
  visível, só a voz: "Eu disse que não vinha. Menti." (b) Na revelação, pagar o limite. Depois de `lore.ts:1357`:
  X('Esta nuvem vai até onde a corrente deixa. Nunca passou da lava, nem do fim do caminho. Tu ias.')
  (c) Trocar `tips.ts:55` por "Dizem que a nuvem do Xamã nunca passa da lava. Nem para buscar quem ele mais
  precisa."   Dono sugerido: dinamica

### E7 — "Cadê o Portão da Maré?" depois de o jogador ter atravessado o portão
- Lente: preparação e pagamento (continuidade)   Camada MDA: estética
- Gravidade: S3   Alcance: Santuário e revelação   Custo estimado: P
- Evidência: `level.ts:478` (stairs) "O Portão da Maré está diante de você!"; `lore.ts:331` (doors) "Atravessei
  o portão e... é uma casa?"; `areas.ts:145` "O Portão da Maré espera a coroa inteira." Na revelação:
  `lore.ts:1354` "E agora? Cadê o Portão da Maré?" e `:1355` "Não existe portão, Ossian."
- Por quê: o golpe da revelação depende de o jogador acreditar no portão até ali. Ele acabou de passar por um,
  então "não existe portão" soa como erro, e não como mentira desmascarada.
- Proposta: a revelação diz que o portão existe, mas não leva aonde ele prometeu.
  - `:1354` S('A coroa está inteira, Hex. Passei o portão, a casa, as portas. Onde é o caminho de volta?')
  - `:1355` X('O portão só dava aqui, Ossian. Na minha casa. O que existia eram selos. Nove. E tu quebraste todos para mim.')   Dono sugerido: roteiro

### E8 — O passado de Hex é plantado e nunca pago: o vilão fica plano no fim (contra "amigo… e não é")
- Lente: Lente da História / P4 / preparação e pagamento   Camada MDA: estética
- Gravidade: S3   Alcance: revelação e três finais   Custo estimado: P
- Evidência: o jogo planta que Hex foi gente e foi barqueiro. `lore.ts:1233-1234` (retro) "Minha. De antes do
  barco." / "Você também foi... vivo?"; `lore.ts:349` "O barqueiro que não soltou o remo"; `beats.ts:225-226`
  "histórias de barqueiros" / "Barqueiros? ...Que histórias"; `tips.ts:59` "nunca diz o próprio [nome]". Na
  revelação e nos finais, Hex só explica o plano e é frio: "Ninguém vai sentir falta dele" (`lore.ts:1363`). A
  única fala que dava a ele um passado ("Eu também já estive desse lado da luz. Faz tanto tempo que esqueci o meu
  nome", `lore.ts:1430`) está no `EPILOGUE`, que é texto morto (achado N11 da rodada 1).
- Por quê: o pilar P4 pede um Xamã ambíguo até o fim. Sem a ferida dele, o jogador entende o que Hex fez, mas
  não por quê, e a escolha final vira "bem contra mal" em vez de pena contra justiça.
- Proposta: reaproveitar a fala do `EPILOGUE` antes de apagá-lo. Na revelação, depois de `:1361`: X('Eu também
  caí de uma ponte, um dia. Ninguém me esperava do outro lado. Então eu fiquei com o remo.') No final secreto,
  depois de `:1409`: V('E o teu também, barqueiro. Lá na pedra, embaixo de todos, tinha um nome que não era
  Ossian.') X('...Não diz. Por favor.') Isso paga o "por favor" do mausoléu (`lore.ts:484`) e o boato do nome.   Dono sugerido: roteiro

### E9 — A escolha final pesa pouco: a tela não diz o que se perde, e o final livre esquece a promessa
- Lente: Lente da Escolha / Sid Meier (escolha com troca) / preparação e pagamento   Camada MDA: dinâmica
- Gravidade: S3   Alcance: A Escolha e os finais livre e casa   Custo estimado: P
- Evidência: os subtítulos são abstratos e desiguais. `StoryScene.ts:294` diz "Se vencer, o mundo fica livre...
  e você volta a ser osso." e "Você volta inteiro para casa. O mundo fica com o Xamã." O custo humano do lado
  livre (a irmã esperando, `lore.ts:1477` "E espera na ponte até hoje") não aparece. O custo do lado da casa (o
  ciclo de "escolhidos" continua) também não. A promessa da memória 3, "Eu prometi que sempre voltaria antes de
  anoitecer" (`lore.ts:1310`), é paga no final da casa (`:1393`) e ignorada no livre (`:1375-1380`), que diz "Minha
  irmã tem a vila inteira" (`:1376`). Isso diminui a perda em vez de mostrá-la.
- Por quê: uma escolha só é interessante se as duas perdas doem e se o jogador as vê **antes** de escolher. Hoje
  o "voltar para casa" parece só egoísmo, e o "enfrentar" parece sem custo.
- Proposta:
  - Subtítulos: "Se vencer, o mundo fica livre. Você volta a ser osso, e a sua irmã espera na ponte para
    sempre." e "Você volta inteiro para a sua irmã. O mundo e a Vila dos Ossos ficam com o Xamã."
  - `ENDING_FREE`, trocar `:1376` por V('Prometi voltar antes de anoitecer. Desculpa, pequena. Aqui eu ainda tenho trabalho.')
  - `ENDING_HOME`, nova última fala, que paga o sino de `lore.ts:63-65`: V('E lá na Vila dos Ossos, eu sei, o sino tocou de novo. Por outro.')   Dono sugerido: roteiro

### E10 — Quem prendeu quem? A rachadura da Forja inverte a prisão
- Lente: preparação e pagamento (pista falsa por erro)   Camada MDA: estética
- Gravidade: S3   Alcance: Forja, final secreto (conta como rachadura)   Custo estimado: P
- Evidência: `lore.ts:1453` (crack anvil) "O ferreiro velho falou de um feiticeiro roxo que **prendeu a forja
  inteira**." Mas o cânone diz que os reis eram os carcereiros: `lore.ts:1357` "Guardavam a minha prisão",
  `finale.ts` (Forja) "Ele forjava a minha corrente", `beats.ts:239` "Uma corrente. Digo, uma coroa."
- Por quê: a rachadura é a pista que o jogo mais premia (as 9 abrem o final secreto). Se ela aponta Hex como
  carcereiro, o jogador monta a teoria errada, e a revelação parece trocar de regra.
- Proposta: `lore.ts:1453` → "O ferreiro velho falou de um feiticeiro roxo acorrentado no meio do mar, e da
  forja que fez a corrente. Hex disse que derrubou um minotauro. Não disse que foi um minotauro que o prendeu."
  O `said` continua o mesmo.   Dono sugerido: roteiro

### E11 — A ovelha de orelha preta é plantada e nunca paga, e a dona da loja muda de dono
- Lente: preparação e pagamento / personagens secundários   Camada MDA: estética
- Gravidade: S4   Alcance: Empório, Pradaria, Tesouro dos Goblins, finais   Custo estimado: P
- Evidência: a ovelha é plantada 4 vezes. `beats.ts:79` "Uma sempre fugia, a de orelha preta"; `lore.ts:1238`
  "Uma delas tinha a orelha preta..."; `upgrades.ts:8-9` "É a ovelha que sempre fugia, nas lembranças do
  aldeão"; `tips.ts:40` "apareceu na praia no mesmo dia que a caveira. E que já a conhecia." Nenhum final
  menciona a ovelha. O dono da loja também se contradiz: `tips.ts:39` "A dona do Empório é uma ovelha" contra
  `merchantboss.ts:39` 'Dono do Empório' (subtítulo do chefe) e `ShopScene.ts:16-18` (o Mercador atrás do balcão
  "escreve a giz numa lousa", mas a lousa diz "Béé.", `upgrades.ts:31`).
- Por quê: o jogador que viu o boato espera que a ovelha importe. E a figura de manto roxo (`merchantboss.ts:42`)
  parece uma pista sobre Hex, que não leva a nada.
- Proposta: fixar a regra: a loja é da Orelha-Preta, o Mercador é o ladrão que se escondia no balcão dela.
  Trocar o subtítulo para 'Ladrão do Empório'. Pagar a ovelha num final. No `ENDING_FREE`, antes de `:1380`:
  S('No Empório, a Orelha-Preta acordou e virou a placa: "Béé. (Desta vez, eu fico com você.)"') No
  `ENDING_HOME`: V('Na ponte, uma ovelha de orelha preta. Ela fugiu de novo. Para me buscar.')   Dono sugerido: roteiro

### E12 — Pistas dos reis sem pagamento: a pena da Rainha e a urna do mausoléu
- Lente: Shadow of the Colossus (o vilão é o herói, os "monstros" eram guardas) / preparação e pagamento   Camada MDA: estética
- Gravidade: S4   Alcance: Teias, Santuário, luta final   Custo estimado: P
- Evidência: `beats.ts:201` "Ela me olhou com todos os olhos. E parecia... com pena?" e `lore.ts:1056` "Por que
  ele te olha com tanto ódio?". O Lagarto é pago na luta final ("nunca fechou os olhos porque me vigiava"), mas
  a Rainha não: a fala da Teias na luta final é a dos nomes riscados (N2). A urna "com o seu nome" (`lore.ts:480-483`,
  "O que sobrou de um barqueiro") é protegida numa fase inteira e nunca volta.
- Por quê: no modelo Shadow of the Colossus, a dor do jogador vem de perceber que os "monstros" eram guardas.
  Cada rei com um gesto plantado pede um eco depois da revelação.
- Proposta: (a) Na luta final, a fala da Teias ganha a pena: "A Rainha tinha pena de ti, sabias? Ela já tinha
  visto muitos Ossians." (resolve também a contradição do N2). (b) A urna paga no final livre, depois de
  `:1377`: X('...A urna. Quebra a urna, Ossian. Dentro só tem um remo. Sempre foi só um remo.') No final da casa,
  a urna fica intacta (nenhuma fala nova).   Dono sugerido: roteiro

---

## O que está bom (não estragar)

1. **O pacto do Shadow of the Colossus funciona na mecânica**: o mapa mostra a corrente roxa partindo e o céu
   do santuário escurecendo a cada rei (`WorldScene.ts:825-876`), enquanto o HUD diz "FRAGMENTOS". A mentira e a
   verdade ficam na mesma tela, sem uma palavra a mais. É ludonarrativa bem feita.
2. **Os reis voltam como aliados na luta final** (`finale.ts:7-14`, `shamanboss.ts:63` "voltou para te ajudar?
   Que comovente."), e cada barra que cai paga a pista daquele mundo ("O bosque foi plantado em volta da minha
   prisão. Cada árvore, um guarda."). É o pagamento mais forte do jogo.
3. **Sonho plantado → rachadura → confissão** (`lore.ts:84, 1449, 1469-1480`): três tempos de preparação e
   pagamento, e a confissão muda conforme o jogador achou 5 rachaduras ou não ("Percebeste. Os outros nunca
   percebiam."). O jogador que prestou atenção é premiado.
4. **"Ainda não" como fio da história inteira**: está no renascer (`REVIVE_LINES`), no lampejo, na memória 8
   e na revelação ("Eu precisava de alguém sem medo de cair"). A mecânica de morrer conta o segredo do Xamã.
5. **O gancho dos primeiros minutos**: `p_vila` abre com "O sino da vila tocou por ti", "lanternas sobre um rio"
   e "Aqui não há rio" em menos de cinco falas. Fica plantada uma mentira, uma imagem e uma pergunta antes do
   primeiro pulo.
