# Achados: qa-enredo (rodada 4)

Lentes: Jornada do Herói e três atos (Campbell, Vogler), preparação e pagamento (Chekhov), ludonarrativa (Hocking),
o modelo Shadow of the Colossus, Lente da Curiosidade e Lente da História (Schell). Pilar P4 do GDD.
Fontes: o código **atual** (árvore de trabalho sobre 0091dcb, já com o coop v1.2 e a arte rodada 3):
`src/data/lore.ts`, `src/data/coop.ts`, `src/data/beats.ts`, `src/data/tips.ts`, `src/game/coopscene.ts`,
`src/game/coopLevels.ts`, `src/game/merchantboss.ts`, `src/scenes/StoryScene.ts`, `src/scenes/GameScene.ts`,
`docs/coop/HISTORIA.md`, `docs/coop/FASES.md` (diff da v1.2) e a coleta `validacao/qualidade/rodada-4/`. Não rodei o jogo.

O que a rodada 3 fechou não volta aqui: **E13** (R3-10, a revelação já começa sabendo da ponte, `lore.ts:1357-1358`,
`:1363`) e **C2** (R3-08, a visão `coop_vision` aparece com a legenda, `coopscene.ts:680`). Nenhum arquivo de texto
(`lore.ts`, `coop.ts`, `beats.ts`, `tips.ts`, `StoryScene.ts`) mudou desde a aprovação da rodada 3. Por isso os itens
do backlog de roteiro (PRIORIDADES §4: E10, E15 a E18, C3, E11, E12, E14, C4) continuam abertos com o mesmo texto. Eles
aparecem aqui em forma curta ("aberto R3"), com a evidência conferida de novo. A única evidência nova vem do coop v1.2
(`coop_2` c2, C5) e do mecanismo de falas do coop, que afeta C1 e C5 ao mesmo tempo.

Resumo: 1 S2, 7 S3, 4 S4. São 4 achados do coop (C1, C3, C4, C5) e 8 do modo história.

---

### C1 (coop): O casulo continua só no texto, e o gatilho das falas não deixa corrigir sem mudar o mecanismo (aberto R3, evidência nova)
- Lente: ludonarrativa (Hocking) / preparação e pagamento   Camada MDA: mecânica
- Gravidade: S2   Alcance: `coop_3` c2, o pagamento do arco do Pico   Custo estimado: P (gatilho + texto) ou M (casulo de verdade)
- Evidência: o texto é o mesmo. `coop.ts:83` "Pico! Fiquei presa no casulo! Vai na frente, eu..." A v1.2 não mexeu no
  `coop_3` (o diff de `coopLevels.ts` só toca o `coop_2`), e o `coop_cocoon_bolota` ainda não é usado fora de
  `coopart.ts` (`:528`, `:560`, `:699`). O dado novo é o mecanismo: `coopscene.ts:672-681` `updateBeats()` solta toda
  fala "quando a câmera chega no cenário" (`b[0] <= sc`), e o falante é fixo pela letra (`'b'` → 1). Ou seja, a
  proposta (a) da rodada 3 ("a fala sai quando o primeiro passa do paredão e depende de quem ficou") não cabe no formato
  `[cenário, quem, texto]` de hoje. Foi por isso que ela ficou parada.
- Por quê: o HISTORIA §4 apoia o arco do Pico nessa cena ("goblin não volta" vira "goblin volta"). Se a fala sai na
  chegada, antes de alguém subir, e sempre com a Bolota presa, o centro emocional do coop descreve uma cena que não
  aconteceu.
- Proposta (estrutura, serve também para o C5): `CoopBeat` ganha um 4º campo opcional, o gatilho:
  `'chega'` (padrão, como hoje), `'separou'` (um jogador passou do `exitLine` ou do paredão do cenário e o outro não) ou
  `'passe'` (o 1º passe recebido no cenário). Com `'separou'`, o falante vira **relativo**: `'f'` = quem ficou embaixo e
  `'x'` = quem foi na frente (não `'v'`, que já é a legenda). Só apresentação: fora do `hash()`, sem
  sorteio. Texto:
  - [2, 'f', 'separou'] Bolota: "Pico! Fiquei pra trás! Vai na frente, eu..." / Pico: "Bolota! Fiquei pra trás! Vai, eu..."
  - [2, 'x', 'separou'] Pico: "Cala a boca que eu tô voltando. Regra nova da mina: goblin volta." / Bolota: "Gnomo
    volta, lembra? E goblin aprende. Anotei."
  - Se foi o Pico que ficou, o pagamento dele vai para o próximo reanimar ("De pé! Goblin volta, lembra?",
    `coop.ts:231`), que já existe. Depois disso, a camada (b) da rodada 3 (o casulo cai sobre quem ficou) volta a deixar
    "presa no casulo" verdadeiro.   Dono sugerido: roteiro (texto) + coop-mecanicas (gatilho)

### C5 (coop): No vau, o "Pegou? Pegou!" sai antes do passe, e o pedido da forma vem do lado errado
- Lente: ludonarrativa (Hocking) / "show, don't tell"   Camada MDA: mecânica
- Gravidade: S3   Alcance: `coop_2` c2, a cena-tese do ato 2 do coop ("um segura, o outro passa")   Custo estimado: P
- Evidência: a v1.2 abriu o vão entre os caixotes para 10 tiles. Agora o passe é a única saída: `coopLevels.ts`
  (c2) "o vão entre os caixotes é de 10 tiles (640 px): o pique + pulo duplo leva o centro a 582 px e pede 612". No meta:
  "Quem é lagarto nada até o caixote do tile 17 e passa a forma para o outro no caixote do tile 5". As duas falas saem
  juntas na chegada (`coopscene.ts:676-681`): `coop.ts:71` [2,'b'] "A maré está voltando! Me passa a forma, eu estou do
  lado de lá!" e `coop.ts:72` [2,'p'] "Pegou? Pegou! Somos bons nisso." Quem pede a forma é quem está no caixote 5,
  **do lado de cá**. Quem está "do lado de lá" (caixote 17) é o lagarto, que dá a forma. E o "Pegou?" sai antes de
  alguém pegar. Há uma exceção que pesa no texto: a arrancada do Pico passa de qualquer vão (`FASES.md` §6.10). Nesse
  caso não há passe nenhum, e mesmo assim a dupla comemora.
- Por quê: a v1.2 acertou na mecânica, porque o vau agora **obriga** a cooperação que o texto anuncia. Falta o texto
  acompanhar. Comemorar um passe que ainda não houve, e com os lados trocados, ensina que a fala do coop é decoração.
- Proposta (com o gatilho do C1):
  - [2, 'b', 'chega'] "A maré está voltando! Quem é lagarto nada até lá e me joga a forma."
  - [2, 'p', 'chega'] "E quem fica espera quieto. ...Tá. Eu espero."
  - [2, 'x', 'passe'] (quem jogou) "Pegou? Pegou! Somos bons nisso. Não conta pra ninguém."
  - Se o Pico atravessar com arrancada, sem passe: Bolota "Você pulou o rio inteiro? Isso não estava no plano." (gatilho
    `'separou'` sem passe). O melhor é seguir a sugestão do FASES §6.10 (Pico sem `dash` no coop). Aí essa fala nem é
    necessária.   Dono sugerido: roteiro + coop-mecanicas

### E15: A escolha final ainda não diz o que se perde (aberto R3)
- Lente: Lente da Escolha / Sid Meier   Camada MDA: dinâmica
- Gravidade: S3   Alcance: A Escolha e os três finais   Custo estimado: P
- Evidência: `StoryScene.ts:296` "Se vencer, o mundo fica livre... e você volta a ser osso." / "Você volta inteiro para
  casa. O mundo fica com o Xamã." e `:300` "Vença o Xamã e use a coroa para devolver os nomes a todos da vila." No final
  secreto, porém, ele volta a ser osso (`lore.ts:1416` "...Os ossos de novo.").
- Por quê: é o mesmo da rodada 3. A 3ª opção esconde o próprio custo, e a 1ª não diz quem fica esperando.
- Proposta (igual à rodada 3): "Se vencer, o mundo fica livre. Você volta a ser osso, e a sua irmã espera na ponte." /
  "Você volta inteiro para a sua irmã. O mundo e a Vila dos Ossos ficam com o Xamã." / "Vença o Xamã e devolva os nomes a
  todos da vila. Você volta a ser osso."   Dono sugerido: roteiro

### E16: O ato 2 ainda não tem ponto médio (aberto R3, E5 da R2)
- Lente: três atos (ponto médio)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: áreas 3 a 8   Custo estimado: P
- Evidência: nenhuma fala depende de `sealsBroken()`. Pelo grep, `lore.ts` não usa `sealsBroken` nem `mid-5`. As falas
  de virada continuam presas à fase (`beats.ts:408` "Cada um que cai, Ossian, me deixa mais perto...").
- Proposta (igual à rodada 3, toda em `lore.ts`): em `chapterFor`, com 5 selos caídos e `!hasSeen('mid-5')`, pôr à frente
  X('Mais da metade, Ossian.') S('O céu sobre a sua ilha está mais escuro.') X('Eu estou ficando... grande.') S('Você
  disse "eu".'). Com 8: S('Falta um, Hex. E eu lembro mais a cada um.') X('Eu sei. E tu ficas mais leve a cada um.')   Dono sugerido: roteiro

### E17: Hex diz que não vem ao fogo nem ao escuro, e a nuvem vem igual (aberto R3)
- Lente: ludonarrativa   Camada MDA: mecânica
- Gravidade: S3   Alcance: Forja, fundo das Minas, Casa Sem Luz   Custo estimado: P
- Evidência: `GameScene.ts:2666` `GetRandom(REVIVE_LINES)` com uma lista só (`lore.ts:1489-1496`, "Eu te seguro."),
  contra `lore.ts:235` "Daqui eu não passo. O fogo... não me suporta.", `beats.ts:312` "Eu não desço tão fundo." e
  `lore.ts:365` "Desta vez eu não vou te buscar se caíres."
- Proposta: `REVIVE_LINES` por tema (base, fogo, fundo, dark). Fogo: "Fumaça demais... mas te achei." Fundo: "Eu disse
  que não descia. Menti." Dark: "Eu disse que não vinha. ...Não conta para ninguém."   Dono sugerido: dinamica (escolha da lista) + roteiro

### E18: O vilão ainda não tem ferida, e a fala dela continua em texto morto (aberto R3)
- Lente: Lente da História / Shadow of the Colossus   Camada MDA: estética
- Gravidade: S3   Alcance: revelação e finais   Custo estimado: P
- Evidência: a revelação nova (`lore.ts:1364` "Um morto não tem medo de nada", `:1366` "Ninguém vai sentir falta dele")
  só traz o plano. `EPILOGUE` (`lore.ts:1426`, `:1435` "Eu também já estive desse lado da luz...") continua sem uso, e
  segue traduzido em 10 idiomas (`en.json:30` e outros), o que é tradução gasta em texto que ninguém vê.
- Proposta: depois de `:1364`, X('Eu também caí de uma ponte, um dia. Ninguém me esperava do outro lado. Então fiquei
  com o remo.') Depois apagar o `EPILOGUE` e as chaves dele (N11 do `qa-narrativa`).   Dono sugerido: roteiro

### E10: A rachadura da Forja ainda diz que Hex prendeu a forja (aberto R3)
- Lente: preparação e pagamento (pista falsa por erro)   Camada MDA: estética
- Gravidade: S3   Alcance: Forja, pista do final secreto   Custo estimado: P
- Evidência: `lore.ts:1458` "O ferreiro velho falou de um feiticeiro roxo que prendeu a forja inteira." Isso contradiz
  `lore.ts:1360` "Guardavam a minha prisão." e `beats.ts:239` "Uma corrente. Digo, uma coroa."
- Proposta: "O ferreiro velho falou de um feiticeiro roxo acorrentado no meio do mar, e da forja que fez a corrente.
  Hex disse que derrubou um minotauro. Não disse por quê."   Dono sugerido: roteiro

### C3 (coop): A conta da Bolota fecha no zero, contra o próprio arco (aberto R3)
- Lente: arco de personagem / ludonarrativa   Camada MDA: estética
- Gravidade: S3   Alcance: final do coop   Custo estimado: P
- Evidência: `coop.ts:224` "Você me deve três. Eu te devo três. Quites. ...Começa do zero?" e `:225` "Do zero. Junto.",
  contra `HISTORIA.md:24` "amizade não fecha no zero". O "três" ainda não vem de contador nenhum.
- Proposta: B('Você me deve {a}. Eu te devo {b}. ...Quer saber? Não vou fechar essa conta.') D('Deixa aberta. Junto.')
  Os números saem dos reanimar somados em `coopsave`. Se o contador demorar, a versão sem número já resolve o arco:
  B('Eu ia fechar a conta. ...Deixa aberta.')   Dono sugerido: roteiro (+ dinamica para o contador)

### E13 (resto): A 2ª fala da revelação quebra em 3 linhas em pé (ressalva da R3-10)
- Lente: P4 (falas curtas)   Camada MDA: estética
- Gravidade: S4   Alcance: Trono do Xamã, em retrato   Custo estimado: P
- Evidência: `lore.ts:1358` "O portão só dava aqui, na minha casa. O que existia eram selos. Nove. E tu quebraste todos
  para mim." A VERIFICACAO da rodada 3 registra que, em pé, a fala ocupa 3 linhas.
- Proposta: X('O portão só dava aqui, em casa. Eram nove selos. E tu quebraste todos para mim.') O sentido é o mesmo,
  com 20 caracteres a menos. Também atualizar a chave nos idiomas.   Dono sugerido: roteiro

### E14: "E se a minha casa não for a vila?" fica sem resposta (aberto R3)
- Lente: preparação e pagamento (continuidade)   Camada MDA: estética
- Gravidade: S4   Alcance: Ilhas da Maré   Custo estimado: P
- Evidência: `lore.ts:188` "E se a minha casa não for a vila?" é respondida por `:189` "Esperam o escolhido voltar com
  a coroa."
- Proposta: `:189` → X('Então a coroa te mostra qual é. Vai. O primeiro fragmento está no fim das ilhas.')   Dono sugerido: roteiro

### E11+E12: A ovelha, a urna e a Rainha continuam sem pagamento, e o dono da loja ainda se contradiz (aberto R3)
- Lente: preparação e pagamento / personagens secundários   Camada MDA: estética
- Gravidade: S4   Alcance: Empório, finais   Custo estimado: P
- Evidência: `tips.ts:39` "A dona do Empório é uma ovelha de orelha preta" contra `merchantboss.ts:50` 'Dono do
  Empório'. A ovelha aparece em `beats.ts:79`, `lore.ts:1241` e `tips.ts:40`, e nenhum final fala dela.
- Proposta (igual à rodada 3): `merchantboss.ts:50` → 'Ladrão do Empório'. No `ENDING_HOME`: V('Na ponte, uma ovelha de
  orelha preta. Fugiu de novo. Para me buscar.') No `ENDING_FREE`: S('No Empório, a Orelha-Preta virou a placa: "Béé.
  (Eu fico.)"')   Dono sugerido: roteiro

### C4 (coop): O elo "esquenta e esfria", e isso nunca quer dizer nada (aberto R3)
- Lente: preparação e pagamento / Curiosidade   Camada MDA: estética
- Gravidade: S4   Alcance: as 4 fases do coop   Custo estimado: P
- Evidência: `coop.ts:79` "O elo esfriou aqui." e `:80`. A visão agora aparece de verdade (R3-08), mas nenhuma fala
  liga o calor do elo a ela (`coop.ts:85-87`), e o `COOP_ENDING` não fala de calor.
- Proposta: a visão já está na tela, então o pagamento ficou mais barato. Depois de `coop.ts:86`: B('E o elo esquentou.
  Bem na hora.') P('Coincidência. ...Tá quente mesmo.') No `COOP_ENDING`, depois de "aponta reto pro meio da ilha":
  B('E está quente de novo.')   Dono sugerido: roteiro

---

## O que está bom (não estragar)

1. **A revelação agora acompanha o ato 3** (R3-10): `lore.ts:1357` "Agora conta: o portão, a ponte, tudo." e `:1363`
   "Foi você na ponte. Estendeu a mão... e soltou." O herói sobe para cobrar e recebe a resposta. A escadaria
   (`lore.ts:317`) e o trono contam a mesma decisão.
2. **A visão do coop mostra antes de dizer** (R3-08): a nuvem roxa com a caveira aparece junto da legenda e some com
   ela (`coopscene.ts:680`, `:700`). O "esqueleto andando?" da Bolota e o "Não vi nada" do Pico (`coop.ts:86-87`)
   guardam o mistério sem inventar cânone (`HISTORIA.md:85`).
3. **O vau da v1.2 faz a mecânica obedecer à tese do ato** ("um segura, o outro passa"): o vão de 10 tiles
   (`coopLevels.ts`, c2) obriga o passe. Só falta a fala do C5 seguir a mecânica.
4. **O troll ecoa a ponte do Ossian sem citar o modo história**: "A ponte caiu porque todo mundo brigava em cima dela.
   Troll ficou pra cobrar." (`coop.ts`, `phase3`). É uma rima temática para quem jogou os dois modos.
5. **Os finais pagam o "antes de anoitecer", o sino e o "Ainda não"** (`lore.ts:1379`, `:1397`, `:1399`, `:1412`). O
   final secreto continua sendo o melhor pagamento do jogo (os nomes riscados na caverna, `lore.ts:1413`).
