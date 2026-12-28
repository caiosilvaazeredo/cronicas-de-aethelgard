# Achados: qa-enredo (rodada 3)

Lentes: Jornada do Herói e três atos (Campbell, Vogler), preparação e pagamento (Chekhov), ludonarrativa
(Hocking), o modelo Shadow of the Colossus, Lente da Curiosidade e Lente da História (Schell). Pilar P4 do GDD.
Fontes, todas do código atual (working tree, depois de 40ddceb): `src/data/lore.ts`, `src/data/beats.ts`,
`src/data/tips.ts`, `src/data/coop.ts`, `src/game/finale.ts`, `src/game/areas.ts`, `src/game/coopscene.ts`,
`src/game/coopart.ts`, `src/game/coopLevels.ts`, `src/game/merchantboss.ts`, `src/scenes/StoryScene.ts`,
`src/scenes/GameScene.ts` e `docs/coop/HISTORIA.md`. Não rodei o jogo.

O que a rodada 2 fechou não volta aqui: E1, E3 e E4 (R2-12: desejo, decisão e nome), E2 (R2-13: lampejos) e
as conquistas secretas (R2-14). Conferi cada achado no código atual. Os itens do backlog da rodada 2 que continuam
abertos (E5 a E12) aparecem só quando há evidência nova ou uma proposta mais barata, e são marcados "aberto R2".
Os itens de coerência que são do `qa-narrativa` (N2, nomes riscados; N4; N11) ficam com ele.

Resumo: 3 S2, 6 S3, 3 S4. São 4 achados do modo coop (C1 a C4) e 8 do modo história.

---

### E13: A revelação começa ingênua de novo e desfaz o ato 3 que o R2-12 escreveu
- Lente: Jornada do Herói (a escolha consciente) / preparação e pagamento   Camada MDA: estética
- Gravidade: S2   Alcance: Trono do Xamã (clímax do jogo), nos três finais   Custo estimado: P
- Evidência: o R2-12 deu ao Ossian um "eu sei e vou mesmo assim". `lore.ts:317` "Eu lembrei da ponte, Hex. Do
  roxo. Vou subir mesmo assim. Quero ouvir de você.", `lore.ts:318` "...Então sobe. Lá em cima eu te conto
  tudo.", `lore.ts:487` "Quero você inteiro quando eu perguntar.", `beats.ts:451` "Eu não escorreguei." Mas a
  primeira fala da revelação continua a da versão antiga: `lore.ts:1357` "A coroa está inteira, Hex. E agora?
  Cadê o Portão da Maré?" e `lore.ts:1358` "Não existe portão, Ossian." Além disso o jogador acabou de passar pelo
  portão (`level.ts:479` "O Portão da Maré está diante de você!", `lore.ts:334` "Atravessei o portão e... é uma
  casa?"). Esse último ponto é o E7, aberto desde a rodada 2.
- Por quê: o herói sobe a escadaria para cobrar a verdade e, no topo, pergunta pelo portão como se não soubesse de
  nada. O clímax repete a ingenuidade que o ato 3 acabou de tirar. E "não existe portão" logo depois de passar por
  um soa como erro de roteiro, e não como mentira desmascarada.
- Proposta: trocar só as duas primeiras falas da `REVELATION`. O resto fica igual.
  - `:1357` S('Estou aqui, Hex. Coroa inteira. Agora conta: o portão, a ponte, tudo.')
  - `:1358` X('O portão só dava aqui, na minha casa. O que existia eram selos. Nove. E tu quebraste todos para mim.')
  - `:1363` (ele já sabia da ponte) V('Agora eu vejo inteiro. Foi você na ponte. Estendeu a mão... e soltou.')
  - `lore-ordem.test.ts`: proibir "Cadê o Portão" em `REVELATION`.   Dono sugerido: roteiro

### C1 (coop): O casulo prende a Bolota no texto, mas na fase qualquer um dos dois pode ficar para trás
- Lente: ludonarrativa (Hocking) / preparação e pagamento   Camada MDA: mecânica
- Gravidade: S2   Alcance: `coop_3` cenário 2, o pagamento do arco do Pico (o centro da história do coop)   Custo estimado: P (texto) ou M (casulo de verdade)
- Evidência: a fala dispara pelo cenário, seja quem for que ficou. `coop.ts:83` [2,'b'] "Pico! Fiquei presa no
  casulo! Vai na frente, eu..." e `coop.ts:84` [2,'p'] "Cala a boca que eu tô voltando. Regra nova da mina:
  goblin volta." Na fase, ninguém fica preso: `coopLevels.ts:254-255` "um sobe no outro e quem subiu **volta**
  pelos galhos até a alavanca [...] para acender a escada azul de quem ficou", e `coopLevels.ts:528` "quem subiu
  volta pelos galhos (tile 9) e golpeia a alavanca". A textura da Bolota no casulo existe, mas nunca é usada:
  `coopart.ts:557` `makeCocoonBolota(scene)`. Pelo grep, `coop_cocoon_bolota` só aparece em `coopart.ts`.
- Por quê: o HISTORIA §4 apoia o arco do Pico nessa cena ("goblin não volta" → "goblin volta"). Se foi a Bolota
  quem subiu e voltou, ou se as duas estão de pé lado a lado, o balão afirma o contrário da tela e o pagamento
  principal do modo some. O pilar C2 do coop diz que a mecânica conta a história. Aqui ela desmente o texto.
- Proposta, em duas camadas:
  - (a) Barata, só texto e escolha de fala no `coopscene.ts`: a fala do cenário 2 sai quando o primeiro jogador
    passa do paredão, e depende de **quem** ficou embaixo. Se ficou a Bolota, as falas atuais ("Fiquei
    *embaixo*" no lugar de "presa no casulo"). Se ficou o Pico: Pico "Bolota! Fiquei pra trás! Vai, eu..." e
    Bolota "Gnomo volta, lembra? E goblin aprende. Anotei." Nesse caso o pagamento do Pico vai para o reanimar
    seguinte ("De pé! Goblin volta, lembra?", `coop.ts:231`), que já existe.
  - (b) Melhor: usar a `coop_cocoon_bolota`. Quando a Bolota fica embaixo, um casulo cai sobre ela até o outro
    golpear a alavanca. Com isso o texto atual passa a ser verdade.   Dono sugerido: dinamica (a) / mecanica (b)

### C2 (coop): A única ponte com o modo história é uma legenda que descreve uma imagem que não aparece
- Lente: Curiosidade (pista visual) / P4 ("pistas visuais no mapa")   Camada MDA: estética
- Gravidade: S2   Alcance: `coop_3` cenário 3, o elo entre os dois modos   Custo estimado: P
- Evidência: `coop.ts:85` [3,'v'] "Longe, do outro lado da ilha: uma figura roxa. E uma caveira pequena ao lado.",
  seguida de `coop.ts:86` "Você viu? Lá longe. Alguém de roxo." O `coopscene.ts:593` mostra o 'v' como legenda
  ('caption'). A arte existe (`coopart.ts:372-405` `makeVision`), e a fase marca onde ela fica
  (`coopLevels.ts:550` `vision: [3, 14]`). Mas nenhum arquivo lê `vision` nem põe `coop_vision` na cena. Pelo
  grep, só `coopart.ts` e a definição em `coopLevels.ts` citam o nome.
- Por quê: o HISTORIA §6 diz que essa é a única aparição do Xamã no coop e o "mistério gentil" de quem só jogou o
  coop. Uma legenda que narra o que não está na tela é o "tell, don't show" ao contrário. Também tem um detalhe de
  cânone: a arte põe Hex **a pé** ao lado da caveira. No modo história, ele só aparece na nuvem, e
  `tips.ts:55` diz "o Xamã nunca saiu da ilha central".
- Proposta: no cenário 3 de `coop_3`, pôr o `coop_vision` no horizonte, no tile 14 (camada de fundo, sem colisão),
  ao mesmo tempo que a legenda, e apagar devagar quando ela fechar. Na arte, desenhar Hex sobre uma nuvenzinha
  roxa baixa (2 a 3 linhas de pixel), e não em pé. Ajustar a legenda para "Longe, do outro lado da ilha: uma nuvem
  roxa baixa. E uma caveira pequena embaixo dela." A fala da Bolota fica igual.   Dono sugerido: estetica

### E15: A escolha final continua sem dizer o que se perde (aberto R2, parte de E9)
- Lente: Sid Meier (escolha com troca) / Lente da Escolha   Camada MDA: dinâmica
- Gravidade: S3   Alcance: A Escolha e os três finais   Custo estimado: P
- Evidência: o R2-12 pagou a promessa no `ENDING_FREE` (`lore.ts:1379` "Prometi voltar antes de anoitecer.
  Desculpa, pequena.") e o sino no `ENDING_HOME` (`lore.ts:1399`). Os subtítulos não mudaram:
  `StoryScene.ts:296` "Se vencer, o mundo fica livre... e você volta a ser osso." / "Você volta inteiro para
  casa. O mundo fica com o Xamã." E a 3ª opção esconde o próprio custo: `StoryScene.ts:301` "Vença o Xamã e use a
  coroa para devolver os nomes a todos da vila." No final dela, o Ossian volta a ser osso
  (`lore.ts:1417` "...Os ossos de novo.") e a irmã fica sem ele. O RELATORIO da rodada 2 já lista isso como
  pendência ("subtítulos da escolha final (StoryScene:294)").
- Por quê: o jogador só sente o peso de uma escolha se vê as duas perdas **antes** de escolher. Hoje, o
  "enfrentar" parece não custar nada a ninguém, e o "libertar" parece só ganho.
- Proposta (`StoryScene.ts:296` e `:301`):
  - "Se vencer, o mundo fica livre. Você volta a ser osso, e a sua irmã espera na ponte."
  - "Você volta inteiro para a sua irmã. O mundo e a Vila dos Ossos ficam com o Xamã."
  - "Vença o Xamã e devolva os nomes a todos da vila. Você volta a ser osso."   Dono sugerido: roteiro

### E16: O ato 2 continua sem ponto médio, e dá para fazer só com texto (aberto R2, E5, proposta mais barata)
- Lente: três atos (ponto médio) / Theory of Fun (padrão gasto)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: áreas 3 a 8 (a maior parte das horas do jogo)   Custo estimado: P
- Evidência: nenhuma fala depende de quantos selos caíram. `chapterFor` (`lore.ts:1268-1273`) só olha o pacto. O
  `sealsBroken()` (`areas.ts:300`) só alimenta o HUD, o céu, a corrente e o `memoryDue` (`areas.ts:309`). Com 2
  ou com 7 selos partidos, Hex fala igual. As falas que soam como virada estão presas à fase, e não ao progresso:
  `beats.ts:408` "Cada um que cai, Ossian, me deixa mais perto...", `lore.ts:1206` "Coisas grandes fazem sombra."
- Por quê: sem um momento em que a relação mude no meio, as seis áreas livres viram "rei, fragmento, memória"
  em série. A proposta da rodada 2 pedia cena no `WorldScene`, e por isso ficou para depois. Esta cabe toda em
  `lore.ts`, com o dono de sempre.
- Proposta: em `chapterFor`, se `sealsBroken() >= 5 && !hasSeen('mid-5')`, pôr 4 falas no começo do capítulo da
  próxima fase e marcar `markSeen('mid-5')` quando o capítulo for mostrado (o mesmo para `mid-8`). `areas.ts` não
  importa `lore.ts`, então não cria ciclo.
  - mid-5: X('Mais da metade, Ossian.') S('O céu sobre a sua ilha está mais escuro.') X('Eu estou ficando... grande.') S('Você disse "eu".')
  - mid-8: S('Falta um, Hex. E eu lembro mais a cada um.') X('Eu sei. E tu ficas mais leve a cada um.')   Dono sugerido: roteiro

### E17: Hex diz que não vem ao fogo nem ao escuro, e a nuvem vem igual (aberto R2, E6, evidência nova)
- Lente: ludonarrativa (Hocking)   Camada MDA: mecânica
- Gravidade: S3   Alcance: Forja, fundo das Minas, Casa Sem Luz   Custo estimado: P
- Evidência: o renascer usa uma lista só, sorteada em toda fase da história (`GameScene.ts:2640`
  `GetRandom(REVIVE_LINES)`, `lore.ts:1489-1496`). Isso vale também para `lore.ts:235` "Daqui eu não passo. O
  fogo... não me suporta.", `beats.ts:312` "Eu não desço tão fundo. Daqui para baixo tu estás só." e, agora
  mais forte, a última fase antes do Trono: `lore.ts:365` "Desta vez eu não vou te buscar se caíres." Na
  `dark`, a nuvem chega na primeira queda e murmura "Eu te seguro."
- Por quê: a nuvem que busca o Ossian é a melhor pista mecânica do jogo. Se ela desmente a fala, o jogador
  aprende que o texto não vale, e o limite do Hex (a prova de que ele também está preso) se perde.
- Proposta barata, sem mexer no movimento da nuvem: `REVIVE_LINES` passa a ser `Record<'base'|'fogo'|'fundo'|'dark', string[]>`,
  e `GameScene` escolhe a lista pelo tema da fase. Fogo: "Fumaça demais... mas te achei.", "Quase não passei."
  Fundo: "Eu disse que não descia. Menti." Dark: "Eu disse que não vinha. ...Não conta para ninguém."   Dono sugerido: dinamica

### E18: O vilão continua sem ferida, e a única fala que dava isso a ele está em texto morto (aberto R2, E8)
- Lente: Lente da História / P4 ("amigo… e não é")   Camada MDA: estética
- Gravidade: S3   Alcance: revelação e os três finais   Custo estimado: P
- Evidência: o passado de Hex é plantado (`lore.ts:1236` "Minha. De antes do barco.", `lore.ts:352` "O barqueiro
  que não soltou o remo", `beats.ts:225-226` "histórias de barqueiros"), mas a revelação só traz o plano:
  `lore.ts:1364` "Um morto não tem medo de nada", `lore.ts:1366` "Ninguém vai sentir falta dele." A fala da ferida
  continua no `EPILOGUE`, que nada usa (`lore.ts:1435` "Eu também já estive desse lado da luz. Faz tanto tempo
  que esqueci o meu nome."). Pelo grep, o `EPILOGUE` só tem a definição.
- Por quê: sem o porquê, a escolha final vira "bem contra mal" e perde a "pena contra justiça" que o modelo
  Shadow of the Colossus pede.
- Proposta: na `REVELATION`, depois de `:1364`, pôr X('Eu também caí de uma ponte, um dia. Ninguém me esperava do
  outro lado. Então fiquei com o remo.') Depois apagar o `EPILOGUE` (é o N11 do `qa-narrativa`, ver com ele).   Dono sugerido: roteiro

### E10: A rachadura da Forja ainda diz que Hex prendeu a forja (aberto R2, sem mudança)
- Lente: preparação e pagamento (pista falsa por erro)   Camada MDA: estética
- Gravidade: S3   Alcance: Forja, contagem do final secreto   Custo estimado: P
- Evidência: `lore.ts:1458` "O ferreiro velho falou de um feiticeiro roxo que prendeu a forja inteira. [...] Não
  disse que prendeu todos." O cânone diz o contrário, que a forja fez a corrente **dele**: `finale.ts` (Forja) "Ele
  forjava a minha corrente", `beats.ts:239` "Uma corrente. Digo, uma coroa.", `lore.ts:1360` "Guardavam a minha
  prisão."
- Por quê: é uma das 9 pistas que abrem o final secreto. Se ela aponta Hex como carcereiro, a revelação parece
  mudar de regra.
- Proposta: `lore.ts:1458` → "O ferreiro velho falou de um feiticeiro roxo acorrentado no meio do mar, e da forja
  que fez a corrente. Hex disse que derrubou um minotauro. Não disse por quê." O `said` fica igual.   Dono sugerido: roteiro

### C3 (coop): A conta da Bolota fecha no zero, contra o próprio arco, e os números são inventados
- Lente: arco de personagem (o que ela precisa) / ludonarrativa   Camada MDA: estética
- Gravidade: S3   Alcance: final do coop (o pagamento do arco da Bolota)   Custo estimado: P
- Evidência: o arco escrito é `docs/coop/HISTORIA.md:24` "Aprender a deixar uma conta em aberto: amizade não
  fecha no zero." O final faz o contrário: `coop.ts:224` "Você me deve três. Eu te devo três. Quites. ...Começa do
  zero?" e `coop.ts:225` "Do zero. Junto." O "três" não vem de nenhuma conta. Os reanimar existem
  (`coopscene.ts:748`, e a Bolota diz "Mais uma na conta.", `coop.ts:232`), mas ninguém os soma.
- Por quê: a personagem que "conta tudo" termina fechando a conta, ou seja, não muda. E o jogador que reanimou o
  amigo nove vezes ouve "três": a mecânica tinha o número certo e o texto o ignora.
- Proposta: o diretor do coop soma quantas vezes cada um reanimou o outro na campanha (`coopsave`), e o final usa
  os números reais. As duas falas finais viram:
  - B('Você me deve {a}. Eu te devo {b}. ...Quer saber? Não vou fechar essa conta.')
  - D('Deixa aberta. Junto.')   Dono sugerido: roteiro (texto) + dinamica (contador)

### E14: "E se a minha casa não for a vila?" fica sem resposta (sobra do R2-12)
- Lente: preparação e pagamento (continuidade do diálogo)   Camada MDA: estética
- Gravidade: S4   Alcance: Ilhas da Maré, a primeira fase "de verdade"   Custo estimado: P
- Evidência: o R2-12 trocou a pergunta e manteve a resposta antiga. `lore.ts:188` "E se a minha casa não for a
  vila?" é respondida por `lore.ts:189` "Esperam o escolhido voltar com a coroa." A resposta era para "E a vila?
  Os outros?".
- Por quê: é a primeira dúvida do herói sobre o desejo dele, e Hex responde outra coisa. Do jeito que está, isso
  não parece esquiva de propósito: parece descuido.
- Proposta: `lore.ts:189` → X('Então a coroa te mostra qual é. Vai. O primeiro fragmento está no fim das ilhas.')
  Isso também prepara o "aonde deves estar" de `goldvein:909-910`.   Dono sugerido: roteiro

### E11+E12: Ovelha, urna e Rainha continuam plantadas sem pagamento (aberto R2, juntos)
- Lente: preparação e pagamento / personagens secundários   Camada MDA: estética
- Gravidade: S4   Alcance: Empório, Teias, Santuário, finais   Custo estimado: P
- Evidência: a ovelha de orelha preta aparece em `beats.ts:79`, `lore.ts:1241`, `tips.ts:39-40` ("apareceu na
  praia no mesmo dia que a caveira. E que já a conhecia."), e nenhum final fala dela. O dono da loja ainda se
  contradiz: `tips.ts:39` "A dona do Empório é uma ovelha" contra `merchantboss.ts:50` 'Dono do Empório'. A urna
  "com o seu nome" (`lore.ts:483-486`, "O que sobrou de um barqueiro") e a pena da Rainha (`beats.ts:201`
  "parecia... com pena?") não voltam. A fala da Teias na luta final é outra (`finale.ts:43`).
- Por quê: o mesmo motivo da rodada 2. São pistas premiadas com curiosidade e nunca pagas.
- Proposta (todas em uma linha):
  - `merchantboss.ts:50` 'Dono do Empório' → 'Ladrão do Empório'.
  - `ENDING_HOME`, antes de `:1397`: V('Na ponte, uma ovelha de orelha preta. Fugiu de novo. Para me buscar.')
  - `ENDING_FREE`, depois de `:1383`: S('No Empório, a Orelha-Preta virou a placa: "Béé. (Eu fico.)"')
  - A urna paga no E18: o remo do "fiquei com o remo" é o que sobrou dele.   Dono sugerido: roteiro

### C4 (coop): O elo "esquenta e esfria", e isso nunca quer dizer nada
- Lente: preparação e pagamento / Curiosidade   Camada MDA: estética
- Gravidade: S4   Alcance: as 4 fases do coop   Custo estimado: P
- Evidência: o HISTORIA §1 planta "O elo esquenta e esfria conforme o caminho". No texto: `coop.ts:126` "Quente.",
  `coop.ts:79` "O elo esfriou aqui. Ele não gosta deste lugar.", `coop.ts:80` "...Esfriou mesmo." O comentário do
  final diz "o elo esfria" (`coop.ts:210`), mas nenhuma fala do `COOP_ENDING` paga o quente e o frio. O elo só
  aparece na tela no reanimar (`coopscene.ts:745`, `coop_link`).
- Por quê: os dois personagens notam o quente e o frio, mas o jogador não aprende a regra. A pista que liga o elo
  ao Xamã fica sem efeito.
- Proposta: a regra é que o elo esquenta perto do roxo. Na visão do C2, depois de `coop.ts:86`, pôr
  B('E o elo esquentou. Bem na hora.') P('Coincidência. ...Tá quente mesmo.') No `COOP_ENDING`, depois de `:219`,
  pôr B('E está quente de novo.') Sem regra nova e sem dizer o que o elo é.   Dono sugerido: roteiro

---

## O que está bom (não estragar)

1. **O R2-12 deu certo no ato 1 e no ato 3**: o pacto é dito em voz alta (`lore.ts:172-175`, "Aonde eu devo
   estar. Não 'para casa'.") e cobrado em `goldvein` (`lore.ts:909-910`). E a escadaria abre com o herói
   escolhendo subir (`lore.ts:317`). Só falta a revelação acompanhar (E13).
2. **Os lampejos sem spoiler (R2-13) mantêm o mistério gentil**: penas no peitoril, varal com roupa pequena, o
   papagaio de papel (`beats.ts:391, 412, 421`). São cacos da vida de antes que não contam a ponte. Essa é a
   dose certa para o P4.
3. **Os finais pagam o "antes de anoitecer" e o sino nos dois lados** (`lore.ts:1379`, `:1397`, `:1399`), e o
   final secreto paga o "Ainda não" com a voz do próprio Ossian (`lore.ts:1412`). É preparação e pagamento de
   ponta a ponta.
4. **O chefe do coop é a tese do modo em forma de regra**: o troll diz "Só passa um" (`coop.ts:170`) e só cai para
   dois (um prende a atenção, o outro bate nas costas), e cede com "Dois que não largam um do outro. Troll nunca
   viu." (`coop.ts:204`). Ludonarrativa limpa.
5. **O coop online usa a ficção para explicar a queda de conexão** (`coop.ts:267-272`, "O elo tá virando
   pedra... Eu espero."): o "pedra para um, leve para dois" vira a explicação do amigo que caiu, sem mecânica nova.
