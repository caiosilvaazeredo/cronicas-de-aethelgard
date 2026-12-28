# Achados: qa-narrativa (rodada 3)

Lentes: Lente da Curiosidade (Schell), pilar P4 (mistério gentil), Lemarchand (atenção), ludonarrativa no coop.
Fontes: `src/data/lore.ts`, `src/data/beats.ts`, `src/data/coop.ts`, `src/game/coopscene.ts`, `src/game/coopLevels.ts`,
`src/game/coopart.ts`, `src/scenes/GameScene.ts`, `src/game/speech.ts`, `src/game/finale.ts`, `src/game/achievements.ts`,
`src/scenes/MapScene.ts`, `src/scenes/DungeonScene.ts`, `src/i18n/locales/en.json`, `docs/coop/HISTORIA.md`, `docs/coop/GDD-COOP.md`,
pacote `validacao/qualidade/rodada-3/` (capturas de fase, `fases/dossie/`).

Ponto de partida: desde o commit da rodada 2 (`f3b654b`) **nenhum texto da história mudou** (`git diff f3b654b HEAD -- src/data`
só mexe em `coop.ts`). Tudo foi conferido na working tree atual (depois de `34ff4c9` e `40ddceb`). O que o R2-12..14 fechou
(prólogo do pacto, nome de Ossian, lampejos sem spoiler, conquistas secretas) não volta aqui. Esta rodada traz 6 achados novos,
5 deles do modo coop (N16 a N21), e reavalia os itens do backlog que continuam no código.
Ficaram de fora por limite, todos **ainda no código**: N5 (paredões: `volcano` 11 falas, `cave` 8, `doors` 8), N6 ("vacina" em
`houses.ts:101`; Rainha e Rei Tubarão prometidos falantes em `beats.ts:64, 198, 202`), N12 (bordões de tutorial).
A tradução está completa: 0 textos sem chave no `en.json` em `lore.ts`, `beats.ts`, `finale.ts`, `houses.ts`, `tips.ts`,
`achievements.ts` e `coop.ts` (98 textos do coop, varredura desta rodada).

Resumo: 1 S2, 9 S3, 2 S4.

---

### N16 — Coop: a única aparição do Xamã é só uma legenda; a figura roxa nunca aparece na tela (NOVO)
- Lente: Curiosidade / P4 (pistas visuais)   Camada MDA: estética
- Gravidade: S2   Alcance: `coop_3` cenário 3, o único ponto em que o coop cruza com a história de Ossian   Custo estimado: P
- Evidência: `coop.ts:85` `[3, 'v', 'Longe, do outro lado da ilha: uma figura roxa. E uma caveira pequena ao lado.']`, e Bolota e
  Pico comentam logo depois (`:86-87`). A arte existe (`coopart.ts:372-406`, textura `coop_vision`) e o lugar também
  (`coopLevels.ts:550` `vision: [3, 14]`), mas ninguém põe a imagem na cena: `grep -rn "vision" src` só acha a criação da textura
  (`coopart.ts:376, 405, 574`) e a declaração do campo (`coopLevels.ts:405, 550`). O mesmo vale para `coop_cocoon_bolota`
  (`coopart.ts:408-442`). A equipe de arte já anotou o buraco (`docs/arte/rodadas/2/achados/arte-val-mundos.md:43`) e o deixou
  para depois (`docs/arte/rodadas/2/RELATORIO.md:31`).
- Por quê: o P4 pede pista visual, e não texto. Aqui o jogo **narra** uma imagem que não está lá. "Uma figura roxa e uma caveira
  pequena" com todas as letras, sem nada no horizonte, vira resumo em vez de descoberta. Também enfraquece as falas seguintes
  ("Você viu? Lá longe."): o jogador não viu. O HISTORIA §6 trata esse momento como o principal ganho do coop para quem joga a
  história.
- Proposta: em `coopscene.ts` (ou onde a fase do coop é montada), pôr `coop_vision` no tile `[3, 14]`, no horizonte (atrás do
  cenário, escala pequena, alpha ~0,85, com parallax leve). A legenda `'v'` só sai quando a imagem estiver dentro da câmera. Texto
  mais curto, que deixa o olho fazer o resto: "Lá longe, do outro lado da ilha..." (EN "Far off, across the island...").
  Dono sugerido: estetica

### N17 — Coop: as falas contam ações que ainda não aconteceram, com papéis fixos que a fase não fixa (NOVO)
- Lente: Ludonarrativa / Lemarchand   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `coop_1`, `coop_2`, `coop_3` (6 falas, entre elas o pagamento central do Pico)   Custo estimado: M
- Evidência: `coopscene.ts:587-596` solta cada fala quando a câmera chega no cenário (`b[0] <= sc`), sem olhar o que a dupla fez.
  As falas contam ações:
  - `coop.ts:57` "Derrubei o bicho e virei ele! Ei... e se eu jogar isso pra tu?" sai ao entrar no cenário 1, antes de qualquer
    bicho cair.
  - `coop.ts:72` "Pegou? Pegou!" e `:82` "Passou, voltou, passou. Três vezes." saem com ou sem passe.
  - `coop.ts:83-84`: "Pico! Fiquei presa no casulo! Vai na frente" / "...goblin volta". O cenário 2 da `coop_3`
    (`coopLevels.ts:254-263`) não tem casulo nenhum (sem `hangers`, e a textura `coop_cocoon_bolota` nunca é usada, ver N16). E
    **qualquer um** dos dois pode ser quem sobe e volta pela alavanca (comentário `:254`, placa `:262` "Ficou alguém embaixo?").
    Se o Pico ficou embaixo e a Bolota voltou, o texto diz o contrário do que o jogador acabou de fazer.
- Por quê: o HISTORIA §5 diz que o passe e o voltar são descobertas dos personagens. Quando a fala chega antes da ação, ou com o
  papel trocado, o "goblin volta" (o pagamento do arco do Pico, HISTORIA §4) soa como roteiro lido por cima do jogo. A mecânica e o
  texto contam histórias diferentes.
- Proposta: um quarto campo opcional no beat, `on?: 'pass' | 'shift' | 'lever'`. O diretor já recebe esses eventos
  (`coopscene.ts:722` passe, `:748` reanimar). `:57` espera o primeiro `shift`, `:72`/`:82` o `pass`, `:83-84` a alavanca do
  cenário 2. No casulo, a fala sai segundo quem ficou embaixo: se for o Pico, "Bolota! Fiquei preso aqui embaixo!" / "Gnomo
  volta. Já anotei." (o arco do Pico continua pago no reanimar, N18). Sem evento em 8 s, a fala é descartada.
  Dono sugerido: dinamica

### N18 — Coop: o reanimar paga "goblin volta" antes de o Pico dizer "goblin não volta" (NOVO)
- Lente: Preparação e pagamento / Curiosidade   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `coop_1` e `coop_2` (o reanimar é ensinado na `coop_1`, HISTORIA §3 ato 1)   Custo estimado: P
- Evidência: `coop.ts:231` `COOP_REVIVE.pico` inclui "De pé! Goblin volta, lembra?". `coopscene.ts:748` sorteia entre as 3 falas
  em qualquer fase (`this.pick(COOP_REVIVE[...])`, sem filtro). A regra é dita em `coop.ts:61` (cenário 3 da `coop_1`: "Goblin não
  volta pra buscar ninguém") e virada em `:84` (`coop_3`: "Regra nova da mina: goblin volta"). O HISTORIA §4 marca o balão como
  pagamento **depois** da `coop_3`.
- Por quê: com 1 chance em 3 por reanimar, a dupla pode ouvir o pagamento no cenário 1 e a regra contrária no cenário 3 da mesma
  fase. A virada do Pico perde o peso, e o jogador aprende a não ler as falas da dupla.
- Proposta: em `coopscene.ts:748`, a fala "Goblin volta, lembra?" só entra no sorteio quando a fase é `coop_boss`, ou depois de
  `coop_3` vencida. Na `coop_1` e na `coop_2`, uma fala que prepara a virada: "De pé! ...Não voltei por tu, tá? Passei por acaso."
  (EN "Up! ...I didn't come back for you, okay? Just passing by.").   Dono sugerido: dinamica

### N19 — Coop online: a fala de abertura cai por cima das falas da fase (NOVO)
- Lente: Lemarchand (texto por cima de texto)   Camada MDA: estética
- Gravidade: S3   Alcance: as 4 fases do coop online, a cada carga (também ao recomeçar)   Custo estimado: P
- Evidência: `GameScene.ts:4287` `this.time.delayedCall(1900, () => this.coopSpeak('both', COOP_ONLINE_LINES.start, 3200))`, fora
  da fila do diretor (`coopscene.ts:588` só segura as falas dele com `beatBusy`). Toda fase do coop tem duas falas no cenário 0
  (`coop.ts:55-56, 67-68, 79-80, 92-93`), e a primeira dura `(90 + 3·35)/60 ≈ 3,3 s` (`coopscene.ts:605`). Aos 1,9 s o balão
  "Pico e Bolota" (posto entre os dois, na altura do mais alto, `GameScene.ts:979-985`) abre sobre o balão do Pico. Depois fica
  3,2 s e cruza a segunda fala, que sai aos ~3,6 s. A fala de "voltou" (`:4303`) também ignora a fila.
- Por quê: a meta do PLANO §6 é 0 telas com texto por cima de texto. Além disso, as primeiras falas de cada fase são as que
  apresentam a dupla.
- Proposta: mandar as falas online pela fila do diretor (`this.coop.say(...)`, que respeita `beatBusy`), com a de abertura **na
  frente** da fila e só na primeira carga da `coop_1` (ou só quando a fase não tem fala no cenário 0). Assim ela abre a partida em
  vez de interromper.   Dono sugerido: mecanica (dono de `GameScene.ts`)

### N20 — Coop: o Troll fala pela legenda "de longe" do Xamã, sem nome e com "Troll:" colado no texto (NOVO)
- Lente: Lemarchand (quem fala?) / coerência   Camada MDA: estética
- Gravidade: S3   Alcance: `coop_boss` (4 falas do troll na luta, `coop.ts:192-204`)   Custo estimado: P
- Evidência: `coopscene.ts:600` manda as falas do troll para `'caption'` com o prefixo `` `Troll: ${l.text}` ``. A legenda é o
  balão `far` (`GameScene.ts:979`), que o `speech.ts:25` descreve como "Fala de longe (o Xamã fora de cena): balão no canto de
  cima, sem rabicho", com o nome vazio (`''`). O troll está em pé na arena, a poucos tiles da dupla. O nome dele já existe
  (`coop.ts:26` "Troll do Vau", cor em `CoopScene.ts:124`), mas só é usado na tela de capítulo. O mesmo canal serve à visão do
  Xamã (`coop.ts:85`).
- Por quê: na história, o canto de cima sem rabicho é a voz do Hex. Pôr o chefe ali mistura as duas vozes e tira o troll do
  corpo dele. Ele é o único chefe falante do jogo (os da história são mudos, N6), e as falas são a tese do modo ("Só passa um" /
  "Dois que não largam um do outro").
- Proposta: um balão sobre o troll, ancorado em `boss.x, sim.top`, com a plaquinha "TROLL DO VAU" na cor `0x5f8a3a` e sem
  prefixo no texto. O canal `'caption'` fica só para a visão (N16).   Dono sugerido: mecanica

### N21 — R2-12 deixou costuras no capítulo da Escadaria (e na Maré), que voltou a 11 falas (NOVO)
- Lente: P4 (falas curtas) / Fluxo   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `stairs` (porta do Santuário), `shore` (primeiro capítulo de verdade)   Custo estimado: P
- Evidência: `lore.ts:317-318` (novas): Ossian "Eu lembrei da ponte, Hex... Vou subir mesmo assim" e Hex "...Então sobe. Lá em cima
  eu te conto tudo". Logo depois vem o texto antigo, sem ajuste: `:319` Hex "Falta só subir a Escadaria da Maré até o Portão" e
  `:320` Ossian "**Escadaria?** São ilhas soltas...", com o espanto de quem ouve pela primeira vez o que ele mesmo acabou de
  decidir. O capítulo foi de 9 para **11 falas** (contagem desta rodada em `CHAPTER_BY_ID`), igual ao `volcano`, o maior do jogo.
  Na Maré (`:186-188`), "E se a minha casa não for a vila?" vem colada numa fala de tutorial ("Toca o objeto de uma
  criatura..."), e por isso a pergunta forte do ato 1 parece resposta à regra da forma.
- Por quê: o R2-12 acertou o conteúdo (desejo e decisão), mas a costura ficou à vista bem no capítulo que abre o clímax. Onze
  cliques antes da fase mais difícil de pulo vão contra o "falas curtas" do P4.
- Proposta: em `stairs`, apagar `:319-320` (a nova fala do Hex já cumpre o papel) e trocar o tutorial `:321` pela placa da fase:
  ficam 8 falas. Em `shore`, subir "Toca o objeto..." para logo depois de `:182`, para que "E se a minha casa não for a vila?" venha
  depois de "Tu é que esqueceste." (a pergunta responde ao "esqueceste"). Estender `lore-ordem.test.ts` com um teto de 9 falas
  por capítulo.   Dono sugerido: dinamica (roteiro)

### N15 — O voo do Céu ainda se contradiz em três linhas, e a fase tem outro nome que o capítulo (reavaliado: metade feita)
- Lente: Coerência da lore / Curiosidade   Camada MDA: estética
- Gravidade: S3   Alcance: Duelo no Céu (`plane`), Nuvens do Diabrete (`sky`)   Custo estimado: P
- Evidência: o R2-13 trocou só uma fala. No mesmo capítulo `plane`: `lore.ts:425` blurb "Montado no **Príncipe dos Morcegos**",
  `:428` Hex "Um **morcego das cavernas** te leva até ele" (a correção), `:430` Hex "**É um príncipe.** O grito apaga os tiros...".
  O Céu pode vir antes das Teias, onde se conhece o príncipe (`areas.ts:76`, fase `princes`). Na `sky`, o capítulo se chama "Nuvens
  do Diabrete" (`lore.ts:261`), mas a fase ainda se chama "Santuário das Nuvens" (`level.ts:384`), e esse nome sai na faixa de
  entrada (`GameScene.ts:743` `${levelTag()} — ${def.name}`). É quase o nome do Santuário do Xamã. (Já estava no RELATORIO da
  rodada 2 como pendência.)
- Por quê: em três falas seguidas a montaria é morcego qualquer e príncipe. Erro de continuidade parece pista falsa, e o P4
  depende de o jogador confiar no texto.
- Proposta: `:425` → "Montado num morcego das cavernas, contra o Diabrete Gigante."; `:430` → "É das cavernas. O grito apaga os
  tiros por perto, e as asas dele seguram um golpe."; `level.ts:384` → "Nuvens do Diabrete". `lore-ordem.test.ts`: o nome da
  fase em `LEVELS` tem de ser igual ao `title` do capítulo nas fases de área.   Dono sugerido: dinamica

### N2 + N7 — Nomes riscados e Príncipes: as contradições antigas continuam (reavaliado: sem mudança real)
- Lente: Coerência da lore   Camada MDA: estética
- Gravidade: S3   Alcance: Teias, Santuário, final secreto, Reino das Asas, Diário (conquistas)   Custo estimado: P
- Evidência: **N2**: `finale.ts:43` ganhou "Tu és só o último", mas mantém "Os nomes riscados na pedra... **eram todos Ossian**",
  e `lore.ts:348` mantém "Todos os livros têm o mesmo título na lombada: 'Ossian'". Os dois contradizem o final secreto
  `lore.ts:1416` ("Eu conheço todos. Estavam riscados na pedra da caverna."), que pede nomes diferentes, e o `beats.ts:445`
  ("Livros com nomes na lombada. Todos riscados."). **N7**: `lore.ts:304` "vingança pelo **sobrinho**" contra `:307` "Agora derruba
  o **pai**"; `achievements.ts:44-45` "Príncipe Morcego" / "**Princesa** Abelha" contra "Príncipe das Abelhas" no resto do jogo.
- Por quê: o final secreto é a maior recompensa de quem segue as pistas, e a fala que o fecha perde o sentido se todos se
  chamavam Ossian. Os erros de parentesco e gênero ficam numa tela lida com calma (o Diário).
- Proposta: a da rodada 2. `finale.ts:43` → "Os nomes riscados na pedra... todos viraram Ossian. Tu és só o último."; `lore.ts:348`
  → "Livros com nomes na lombada. Todos riscados, e 'Ossian' escrito por cima."; `lore.ts:307` → "Agora derruba o tio.";
  `achievements.ts:44-45` → "Príncipe dos Morcegos" / "Príncipe das Abelhas".   Dono sugerido: dinamica (roteiro)

### N14 + N4 — "Selo" continua gasto antes do Trono: no menu e na boca do Hex (reavaliado: sem mudança)
- Lente: Curiosidade / P4   Camada MDA: estética
- Gravidade: S3   Alcance: mapa de toda área, fim de cada dungeon, 1ª conquista de rei, Lagoa   Custo estimado: P
- Evidência: a revelação é `lore.ts:1357` "Não existe portão, Ossian. Existiam **selos**. Nove." Antes dela, a interface já diz
  a palavra ligada a "rei": `MapScene.ts:1003` "SELO DO REI", `:986` "O rei está **selado**", `DungeonScene.ts:775` "O **selo do
  rei** desta área está aberto", `achievements.ts:40` "**Primeiro Selo**" (toast logo depois do Rei Tubarão). Os dois escorregões do
  Hex com a mesma palavra seguem na mesma área: `lore.ts:970` "Quem guarda um selo... quer dizer, um fragmento" e `:1020` "Quanto
  mais selos caem... quer dizer".
- Por quê: um escorregão é pista porque é raro. Quando o menu usa a palavra como termo técnico, "Existiam selos" soa como algo que
  o jogo já tinha dito.
- Proposta: a da rodada 2. "CORRENTES DO REI" / "O rei está acorrentado..." / "As correntes do rei desta área se partiram." (as
  correntes roxas já estão no mapa); `seal1` → "Primeiro Fragmento"; `:970` → "Quem guarda o que eu... o que todos querem, não
  dorme."; `:1020` → "Quanto mais fragmentos juntas, mais eu posso. Mais nós podemos.". Atenção: o coop **não** usa a palavra
  (`coop.ts`, conferido), e deve continuar assim.   Dono sugerido: dinamica

### N8 — Quem é o Ossian na tela: balão solto no prólogo e HUD que o chama de "PLAYER 1" (reavaliado + novo item)
- Lente: Lemarchand (quem fala?) / identidade do protagonista   Camada MDA: estética
- Gravidade: S3   Alcance: `p_vila` (primeira cena do jogo); HUD de todas as fases da história   Custo estimado: P
- Evidência: **balão** (continua): `validacao/qualidade/rodada-3/fases/capturas/p_vila/c0_entrada.jpg` mostra "OSSIAN: Por que
  você luta como um de nós?" (`lore.ts:1542`) sobre o P1. Em `.../p_vila/c1.jpg` a mesma fala está no centro (x≈640), sobre um
  esqueleto morador, e o marcador P1 ficou à esquerda sem corpo visível. Numa cena com cinco esqueletos iguais, o balão aponta
  para o esqueleto errado. **HUD** (novo para esta lente): `.../shore/c1.jpg` e `.../finale/c1.jpg` mostram "PLAYER 1", em inglês, ao
  lado do retrato da caveira. O nome vem de `GameScene.ts:372` → `names.ts:45` `Player ${i + 1}`, também no modo história.
- Por quê: o nome é tema da história (`lore.ts:66` "Ossian? É... é o meu nome?", memória 9 "meu nome não é Ossian", final secreto
  "foi o nome que eu escolhi"). Na primeira cena o jogador precisa saber qual esqueleto ele é, e o maior texto do HUD o chama por um
  rótulo genérico, em outra língua.
- Proposta: no modo história com nome padrão, o HUD mostra "OSSIAN". O nome digitado ou o da Steam continua valendo, e "Player N"
  fica para o Versus. Para o balão, prender a âncora no sprite da caveira durante a cena guiada (`GameScene.ts:3348` em diante) e
  não esconder o corpo enquanto ela fala.   Dono sugerido: estetica

### N3 — A rachadura ainda corta pergunta e resposta (reavaliado: sem mudança)
- Lente: Lemarchand (atenção) / P4   Camada MDA: dinâmica
- Gravidade: S3   Alcance: wreck, boneyard, treetops, firewinds (para quem viu o sonho)   Custo estimado: P
- Evidência: `GameScene.ts:518` põe a rachadura **no fim** de `beatsLeft`, e a fila (`:1786`) solta tudo o que já tem cenário ≤ ao
  atual, na ordem do array. Todas as rachaduras são do cenário 2 (`lore.ts:1454-1462`). Na wreck sai `beats.ts:37` (cenário 2)
  "Ninguém sai destas ilhas de navio...", depois a tela cheia da rachadura, depois `:38` (cenário 3) "...Era para ser um consolo?".
  Na boneyard, `:88` "São de quem veio antes" → rachadura → `:89` "Antes de quem, Hex? ...Hex?".
- Por quê: o par pergunta e resposta é o que faz rir ou desconfiar, e uma tela sépia no meio o desmonta.
- Proposta: `screen: 4` nessas quatro rachaduras (todas as fases têm 5 cenários, `dados.json`), e um teste: rachadura nunca no
  cenário de um `'f'`, nem entre um `'x'` e o `'s'` seguinte.   Dono sugerido: dinamica

### N22 — Texto e tradução: voz do Hex, lusitanismos, duplos sentidos em EN e o motivo do coop (reavaliado N9/N10/N11 + novo)
- Lente: Tom / tradução coerente com o tom   Camada MDA: estética
- Gravidade: S4   Alcance: ~16 falas da história, 3 do coop, `tips.ts`, GDD   Custo estimado: P
- Evidência:
  - **N9** (sem mudança): Hex sai do "tu" em `lore.ts:484` "Não deixa", `:571` e `:694` "Não encosta", `:644` e `:704` "não para
    de atirar", `:766` "Não para.", `:816` "Não olha", `:938` "Não deixa encostar", `:1098` "não pousa", `:376` "Pega, se quiser".
    Lusitanismos: `:1415` "Estás a jogar fora", `beats.ts:156` "Faz-lhe esse favor".
  - **N10** (sem mudança): `en.json:1323` "Nada, Ossian. Só nada." → "Swim, Ossian. Just swim." (some o vazio); `finale.ts:58`
    "Isso não estava na barca" não é expressão do PT.
  - **N11** (sem mudança): `EPILOGUE` (`lore.ts:1426`) sem uso e com a história antiga; `tips.ts:59` "O Xamã... nunca diz o
    próprio [nome]", quando ele é "Xamã Hex" em todo balão; `docs/qualidade/GDD.md:53` "dois finais" (são três).
  - **Coop EN** (novo): `en.json:2945` "Pedágio de quê?" → "Toll with what?" (deve ser "A toll for what?");
    `en.json:3013` "Leve igual." → "Carry it evenly.", que perde o motivo "light for two" (`coop.ts:265`, da regra de
    `coop.ts:129`); "toca" vira "den" ali e "Burrow" no título da `coop_1`.
- Por quê: o "tu" arcaico é a marca do Hex, e o humor seco vive dos duplos sentidos. No coop, "leve" é a regra que amarra
  mecânica e história, e perde-la em EN apaga a ligação.
- Proposta: "não deixes / não encostes / não pares / não olhes / não pouses / se quiseres"; "Estás jogando fora"; "Faz esse favor
  a ele". EN: "Don't think. Swim, Ossian. Think of nothing."; `finale.ts:58` → "Isso não estava no trato!" / EN "That was NOT the
  bargain!". Apagar `EPILOGUE`; `tips.ts:59` → "O Xamã conhece o nome de cada rei. E o de cada caveira que já passou por aqui."; GDD
  → "três finais". Coop EN: "A toll for what? We've got nothing! ...Except the link."; "Each in our own burrow, the link between
  us. Light as ever."   Dono sugerido: dinamica (roteiro, dono do `en.json`)

---

## O que está bom (não estragar)

1. **O coop conta a história de lado sem quebrar o cânone**: não diz que os reis são selos (a palavra "selo" não aparece em
   `coop.ts`), o Xamã não fala com a dupla, Ossian não fala e não é nomeado ("um... esqueleto andando?", `coop.ts:86`). O elo de
   corrente é uma pista que quem jogou a história sabe ler (as correntes roxas do mapa), e quem só jogou o coop fica com um mistério
   gentil. É o P4 na forma certa.
2. **Ludonarrativa do elo e do troll**: "Leve para dois, pedra para um" (`coop.ts:129`) é a regra da dupla vista de dentro, e o
   chefe diz em voz alta a regra contrária ("Só passa um", `:170`) e perde para ela ("Dois que não largam um do outro. Troll nunca
   viu.", `:204`). O final paga o elo ("Pedra! Pedra! Pega de volta!") e as dívidas da Bolota ("Quites. ...Começa do zero?").
3. **As vozes do coop são distintas e curtas**: Pico de "tu" coloquial e exagerado, Bolota de "você" contando tudo ("Noventa e
   oito.", "Vou anotar a data."). Todas as falas têm até ~90 letras, e os capítulos têm 4 falas. O N17 pede só que elas esperem a
   ação, e não que mudem.
4. **O R2-12 e o R2-13 acertaram o conteúdo**: o pacto no prólogo ("O Portão da Maré te leva aonde deves estar" / "Não 'para
   casa'.", `lore.ts:172-174`), o nome pago nos três finais e os lampejos laterais (`beats.ts:412` penas no peitoril, `:421` varal
   com roupa pequena) estão entre os melhores textos do jogo. O N21 pede só para tirar a costura.
5. **O prólogo esconde a pista em plena vista**: o Hex vira esqueleto ("Ninguém desconfia de um esqueleto", `lore.ts:1538`) e
   responde a "Por que você luta como um de nós?" com "Ensinei gerações desta vila" (`:1543`). É preparação limpa para a
   revelação dos escolhidos, e só falta o balão apontar para a caveira certa (N8).
