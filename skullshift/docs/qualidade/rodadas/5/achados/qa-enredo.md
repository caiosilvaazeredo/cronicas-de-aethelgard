# Achados: qa-enredo (rodada 5)

Lentes: Jornada do Herói e três atos (Campbell, Vogler), preparação e pagamento (Chekhov), "show, don't tell",
ludonarrativa (Hocking), o modelo Shadow of the Colossus, Lente da Curiosidade e Lente da História (Schell). Pilar P4.
Fontes: o código em 13c8d8c (`src/data/lore.ts`, `beats.ts`, `coop.ts`, `tips.ts`, `src/scenes/StoryScene.ts`,
`src/game/coopscene.ts`, `coopLevels.ts`, `src/game/flight/*`, `src/game/score.ts`, `src/game/themes/*`) e a coleta
`validacao/qualidade/rodada-5/` (dossiê e capturas das fases; os robôs não entram aqui). Não rodei o jogo.

O que mudou no texto desde a R4: só `beats.ts` (as falas do voo, R4-07) e `coop.ts` (os gatilhos `'split'`/`'pass'`
e o falante relativo `'x'`/`'f'` do coop v1.2). `lore.ts`, `tips.ts` e `StoryScene.ts` não mudaram desde 0091dcb, então
as linhas da R4 continuam valendo. **Fechado e fora daqui:** o C5 da R4 (vau do `coop_2`): `coop.ts:83-84` agora usa
`'split'` e `'pass'`, e `coopscene.ts:716-727` escolhe quem fala na hora. O "Pegou? Pegou!" só sai depois do passe.

Resumo: 1 S2, 7 S3, 4 S4. São 3 achados novos do voo refeito (V1 a V3). O resto é backlog da R4, agora mais barato
(o C1 ganhou o mecanismo que faltava).

---

### C1 (coop): O casulo continua só no texto, e o gatilho novo não alcança a cena (aberto R3/R4, evidência nova)
- Lente: ludonarrativa (Hocking) / preparação e pagamento   Camada MDA: mecânica
- Gravidade: S2   Alcance: `coop_3` c2, o pagamento do arco do Pico   Custo estimado: P
- Evidência: o texto não mudou e o gatilho é o de chegada: `coop.ts:95` [2, 'b'] "Pico! Fiquei presa no casulo! Vai na
  frente, eu..." e `:96` [2, 'p'] "Cala a boca que eu tô voltando. Regra nova da mina: goblin volta." A cena real é outra:
  `coopLevels.ts:264-265` "um sobe no outro e quem subiu **volta** pelos galhos até a alavanca [...] para acender a
  escada azul de quem ficou". O mecanismo pedido na R4 já existe (`CoopBeat[3]`, `coop.ts:36-45`), mas o `'split'` só
  vale com o da frente **numa forma** (`coopscene.ts:703` `return f.def.id !== f.baseChar ? front : undefined`). No
  casulo ninguém precisa de forma para subir no outro, então trocar só o gatilho faria a fala ser descartada
  (`coopscene.ts:714`).
- Por quê: o HISTORIA §4 apoia a virada do Pico nesta cena ("goblin não volta" vira "goblin volta",
  `HISTORIA.md:56`). Hoje a fala sai na chegada, antes de alguém subir, e sempre com a Bolota presa. Agora que o vau
  (`coop_2`) fala na hora certa, o casulo é a única cena-tese do coop em que o texto vem antes do que ele descreve.
- Proposta: um 4º gatilho `'apart'` (igual ao `'split'`, mas sem exigir forma; o mesmo `COOP_SPLIT_PX`). E texto por
  personagem para `'x'`/`'f'`, porque "goblin volta" só cabe na boca do Pico. O 3º campo aceita
  `string | { pico: string; bolota: string }`:
  - [2, 'f', { bolota: 'Pico! Fiquei pra trás! Vai na frente, eu...', pico: 'Bolota! Fiquei pra trás! Vai, eu me viro.' }, 'apart']
  - [2, 'x', { pico: 'Cala a boca que eu tô voltando. Regra nova da mina: goblin volta.', bolota: 'Gnomo volta, lembra? E goblin aprende. Anotei.' }, 'apart']
  - Se foi a Bolota que subiu, o pagamento do Pico passa para o próximo reanimar ("De pé! Goblin volta, lembra?",
    `coop.ts:243`), que já existe. A palavra "casulo" sai da fala até um casulo de verdade cair sobre quem ficou.
  Dono sugerido: coop (gatilho) + roteiro (texto)

### V1 (voo, novo): O Rei dos Morcegos quer vingar o sobrinho e, duas falas depois, o príncipe vira filho dele
- Lente: continuidade / personagens secundários   Camada MDA: estética
- Gravidade: S3   Alcance: capítulo `flight_bee` (Voo Noturno com o pacto da abelha)   Custo estimado: P
- Evidência: `lore.ts:304` S('A abelha disse que o Rei dos Morcegos quer vingança pelo sobrinho.') e `lore.ts:307`
  X('Tu quiseste derrubar o príncipe. Agora derruba o pai.') No outro lado do pacto, `lore.ts:292` também diz
  "sobrinho". O voo refeito deu a cada reino um rei próprio (`areas.ts:177-180`, `kingbee.ts:5`), e isso deixa o
  parentesco mais visível.
- Por quê: o par de príncipe e rei é o único laço de família fora de Ossian. A contradição aparece no mesmo capítulo,
  com três linhas entre uma fala e outra, e enfraquece a ideia de "escolher um lado" (`lore.ts:294`).
- Proposta: `lore.ts:307` → X('Tu quiseste derrubar o príncipe. Agora derruba o tio.') Atualizar a chave nos idiomas.
  Dono sugerido: roteiro

### V2 (voo, novo): Na fala da fase, o rei do último voo ainda se chama "Rei das Asas", e o 9º selo não aparece
- Lente: preparação e pagamento / "show, don't tell"   Camada MDA: estética
- Gravidade: S4   Alcance: `flight`, a luta do 9º rei   Custo estimado: P (texto) / M (arte)
- Evidência: `beats.ts:425` [1, 's'] "O Rei das Asas. O céu fica pequeno com ele dentro." O capítulo e o mapa já dão o
  nome certo pelo pacto: `lore.ts:289` "até o Rei das Abelhas", `lore.ts:302` "até o Rei dos Morcegos" e `areas.ts:179-180`.
  "Rei das Asas" é só o nome de antes do pacto (`areas.ts:132`). O Rei das Abelhas novo é "sem coroa: a realeza vem da
  massa e da armadura" (`kingbee.ts:5`). Ele é o último dos nove que "guardavam a minha prisão" (`lore.ts:1360`), e o
  desenho não mostra nada do que ele guarda.
- Por quê: o nome errado aparece num balão, logo antes da luta, num rei que acabou de ganhar cara própria. A revelação
  se apoia em "os reis guardavam fragmentos" (`lore.ts:1359`). O último rei é o que tem mais espaço para mostrar isso.
- Proposta: tirar o nome da fala, que assim serve para os dois pactos: [1, 's', 'O rei deles. O céu fica pequeno com
  ele dentro.']. Na arte (opcional, M): um elo de corrente roxa preso no ferrão-lança ou numa placa de favo do ombro,
  que some quando ele cai. Assim o 9º selo fica à vista sem coroa.   Dono sugerido: roteiro (+ arte)

### V3 (voo, novo): No Duelo no Céu, Ossian dá nome ao Diabrete 2 s antes de a sombra dele aparecer
- Lente: "show, don't tell" / Lente da Curiosidade   Camada MDA: dinâmica
- Gravidade: S4   Alcance: `plane` (chefe do Céu de Brasa)   Custo estimado: P
- Evidência: o roteiro novo põe a tropa fugindo de uma sombra: `scripts.ts:49` "Os diabretes fogem de algo maior, que
  cruza o fundo" e `:56` "Fogem na frente da sombra do Diabrete (scenery.ts, de 13,7 a 18,7 s)". No voo, a fala do
  cenário 1 sai aos 12 s (`GameScene.ts:1847` `4000 + b[0] * 8000`). É `beats.ts:380` "O Diabrete Gigante. Ele quer o céu
  todo para ele.", que estraga a surpresa da sombra.
- Por quê: a sombra é a melhor preparação de chefe do voo, porque mostra o tamanho dele pela fuga dos outros. Dizer o
  nome antes troca a pergunta ("do que eles fogem?") pela resposta.
- Proposta: `beats.ts:379-382` → [2, 's', 'Tudo foge daquela sombra. E eu estou voando na direção dela.'] e
  [3, 'x', 'O céu é de quem chega primeiro. E eu cheguei muito antes dele.']. A fala sai aos 20 s, depois da 1ª
  travessia. A de Hex sai aos 28 s. As duas têm ≤ 70 letras (o critério do R4-07).   Dono sugerido: roteiro

### E15: A escolha final ainda não diz o que se perde (aberto R3/R4)
- Lente: Lente da Escolha / Sid Meier   Camada MDA: dinâmica
- Gravidade: S3   Alcance: A Escolha e os três finais   Custo estimado: P
- Evidência: `StoryScene.ts:296` "Se vencer, o mundo fica livre... e você volta a ser osso." / "Você volta inteiro para
  casa. O mundo fica com o Xamã." e `:300` "Vença o Xamã e use a coroa para devolver os nomes a todos da vila." No final
  secreto ele volta a ser osso (`lore.ts:1416` "...Os ossos de novo.").
- Por quê: a 3ª opção esconde o próprio custo, e a 1ª não diz quem fica esperando.
- Proposta (igual à R4): "Se vencer, o mundo fica livre. Você volta a ser osso, e a sua irmã espera na ponte." / "Você
  volta inteiro para a sua irmã. O mundo e a Vila dos Ossos ficam com o Xamã." / "Vença o Xamã e devolva os nomes a
  todos da vila. Você volta a ser osso."   Dono sugerido: roteiro

### E16: O ato 2 ainda não tem ponto médio (aberto desde a R2)
- Lente: três atos (ponto médio)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: áreas 3 a 8   Custo estimado: P
- Evidência: `sealsBroken()` existe (`areas.ts:300`), mas `lore.ts` não o usa (o grep de `sealsBroken` e `mid-5` não
  acha nada). A virada continua presa à fase (`beats.ts:408` "Cada um que cai, Ossian, me deixa mais perto...").
- Proposta (igual à R4, toda em `lore.ts`): em `chapterFor`, com 5 selos e `!hasSeen('mid-5')`, pôr na frente
  X('Mais da metade, Ossian.') S('O céu sobre a sua ilha está mais escuro.') X('Eu estou ficando... grande.') S('Você
  disse "eu".'). Com 8: S('Falta um, Hex. E eu lembro mais a cada um.') X('Eu sei. E tu ficas mais leve a cada um.')
  Dono sugerido: roteiro

### E17: Hex diz que não vem ao fogo nem ao escuro, e a nuvem vem igual (aberto R3/R4)
- Lente: ludonarrativa   Camada MDA: mecânica
- Gravidade: S3   Alcance: Forja, fundo das Minas, Casa Sem Luz   Custo estimado: P
- Evidência: `GameScene.ts:2736` `GetRandom(REVIVE_LINES)` com uma lista só (`lore.ts:1489-1496`), contra `lore.ts:235`
  "Daqui eu não passo. O fogo... não me suporta.", `beats.ts:312` "Eu não desço tão fundo." e `lore.ts:365` "Desta vez
  eu não vou te buscar se caíres."
- Proposta: `REVIVE_LINES` por tema (base, fogo, fundo, dark). Fogo: "Fumaça demais... mas te achei." Fundo: "Eu disse
  que não descia. Menti." Dark: "Eu disse que não vinha. ...Não conta para ninguém."
  Dono sugerido: mecanica (escolha da lista) + roteiro

### E18: O vilão ainda não tem ferida, e a fala dela continua em texto morto (aberto R3/R4)
- Lente: Lente da História / Shadow of the Colossus   Camada MDA: estética
- Gravidade: S3   Alcance: revelação e finais   Custo estimado: P
- Evidência: a revelação só traz o plano (`lore.ts:1364` "Um morto não tem medo de nada", `:1366` "Ninguém vai sentir
  falta dele"). `EPILOGUE` (`lore.ts:1426`, `:1435` "Eu também já estive desse lado da luz...") segue sem uso. A música
  nova já dá a Hex um lamento ("assombrado e triste", `themes/centro.ts:3-4`) que toca na revelação
  (`StoryScene.ts:87`). Ou seja, a trilha conta a ferida e o texto não conta.
- Proposta: depois de `:1364`, X('Eu também caí de uma ponte, um dia. Ninguém me esperava do outro lado. Então fiquei
  com o remo.') Depois apagar o `EPILOGUE` e as chaves dele nos 10 idiomas.   Dono sugerido: roteiro

### E10: A rachadura da Forja ainda diz que Hex prendeu a forja (aberto R3/R4)
- Lente: preparação e pagamento (pista falsa por erro)   Camada MDA: estética
- Gravidade: S3   Alcance: Forja, pista do final secreto   Custo estimado: P
- Evidência: `lore.ts:1458` "O ferreiro velho falou de um feiticeiro roxo que prendeu a forja inteira." Isso contradiz
  `lore.ts:1360` "Guardavam a minha prisão." e `finale.ts:44` "Ele forjava a minha corrente."
- Proposta: "O ferreiro velho falou de um feiticeiro roxo acorrentado no meio do mar, e da forja que fez a corrente.
  Hex disse que derrubou um minotauro. Não disse por quê."   Dono sugerido: roteiro

### C3 (coop): A conta da Bolota fecha no zero, contra o próprio arco (aberto R3/R4)
- Lente: arco de personagem / ludonarrativa   Camada MDA: estética
- Gravidade: S3   Alcance: final do coop   Custo estimado: P
- Evidência: `coop.ts:236` "Você me deve três. Eu te devo três. Quites. ...Começa do zero?" e `:237` "Do zero. Junto.",
  contra `HISTORIA.md:25` "amizade não fecha no zero". O "três" não vem de contador nenhum.
- Proposta: B('Eu ia fechar a conta. ...Deixa aberta.') D('Aberta. Junto.') Com contador de reanimar em `coopsave`:
  B('Você me deve {a}. Eu te devo {b}. ...Não vou fechar essa conta.')   Dono sugerido: roteiro (+ coop)

### C4 (coop): O elo "esquenta e esfria", e isso nunca quer dizer nada (aberto R3/R4)
- Lente: preparação e pagamento / Curiosidade   Camada MDA: estética
- Gravidade: S4   Alcance: as 4 fases do coop   Custo estimado: P
- Evidência: `coop.ts:91` "O elo esfriou aqui." e `:92`. A visão aparece de verdade (`coop.ts:97`), mas nenhuma fala
  liga o calor do elo a ela (`:98-99`), e o `COOP_ENDING` (`:231`) não fala de calor.
- Proposta: depois de `coop.ts:98`: B('E o elo esquentou. Bem na hora.') P('Coincidência. ...Tá quente mesmo.') Depois
  de `:231`: B('E está quente de novo.')   Dono sugerido: roteiro

### E11-E14: Polimento de lore em aberto (ovelha, dono da loja, casa, fala longa) (aberto R3/R4)
- Lente: preparação e pagamento / P4 (falas curtas)   Camada MDA: estética
- Gravidade: S4   Alcance: Empório, Ilhas da Maré, Trono, finais   Custo estimado: P
- Evidência: `tips.ts:39` "A dona do Empório é uma ovelha de orelha preta" contra `merchantboss.ts:50` 'Dono do
  Empório'. Nenhum final fala da ovelha, que está nos créditos ("e a ovelha de orelha preta"). `lore.ts:188` "E se a
  minha casa não for a vila?" é respondida por `:189` "Esperam o escolhido voltar com a coroa." `lore.ts:1358` ocupa 3
  linhas em pé.
- Proposta: `merchantboss.ts:50` → 'Ladrão do Empório'. `ENDING_HOME`: V('Na ponte, uma ovelha de orelha preta. Fugiu
  de novo. Para me buscar.') `ENDING_FREE`: S('No Empório, a Orelha-Preta virou a placa: "Béé. (Eu fico.)"') `:189` →
  X('Então a coroa te mostra qual é. Vai. O primeiro fragmento está no fim das ilhas.') `:1358` → X('O portão só dava
  aqui, em casa. Eram nove selos. E tu quebraste todos para mim.')   Dono sugerido: roteiro

---

## O que está bom (não estragar)

1. **A música conta o duelo de Hex com a memória.** O motivo de Hex é "o avesso do motivo da memória"
   (`themes/centro.ts:3-4`). Na luta final os dois "brigam" e "a memória vence em Ré MAIOR" (`themes/final.ts:2-7`). Nas
   conversas, o tema de Ossian "ainda não lembra inteiro" e o Lá sustenido de Hex "estraga a certeza"
   (`themes/story.ts:4-6`, `:40`). Na escolha, sem querer, a trilha também acerta: o final de casa é trocado dentro da
   cena do trono (`StoryScene.ts:369-372`) e toca sobre o lamento de Hex (`'centro'`, `:87`). Os finais livre e
   secreto tocam a memória. Quem vai para casa sai com o Xamã na trilha.
2. **As pipas da Rota do Vento pagam a lembrança do papagaio.** `scripts.ts:63` "As Pipas: o papagaio de papel, do pequeno
   ao grande" põe pipas aos 5, 16 e 23 s e o "pipão" com cauda aos 26 s, em volta da lembrança dos 20 s
   (`beats.ts:391` "Um papagaio de papel sobre a casa azul."). A fase mostra antes e depois de dizer.
3. **"Não olhes para a lua" é uma pista boa e honesta.** `beats.ts:400` tem a lua na tela (captura
   `fases/capturas/stormflight/c3.jpg`, `GameScene.ts:3887-3890`) e rima com a Casa Sem Luz: "a lua pintada [...] sempre
   aponta para fora" (`lore.ts:337`) e com o "Não olhes para a luz" do reviver (`lore.ts:1492`). Hex manda Ossian não
   olhar para a saída.
4. **O vau do coop agora fala na hora certa** (C5 fechado): "Me passa a forma, eu fiquei pra trás!" sai de quem ficou e
   "Pegou?" de quem jogou, só depois do passe (`coop.ts:83-84`, `coopscene.ts:716-727`). É a ponte para fechar o C1.
5. **O Voo ao Entardecer cumpre o que promete**: o sol desce atrás do jogador (`flight/scenery.ts:178`) e a vitória diz
   "O sol se pôs atrás de você!" (`level.ts`, `duskflight`). A fala "a noite é do rei" (`beats.ts:411`) prepara o voo
   noturno seguinte. A fala falsa da R4 ("aqui nunca tinha anoitecido") não volta.
