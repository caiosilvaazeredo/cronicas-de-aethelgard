# Rodada 2 — mp-oficina-partidas (jogar fases de outros + desenho do coop online)

Lentes: justiça da prova, curadoria sem servidor, desafio sem fim, fantasma/meta, mundos do criador, e (novo) o
desenho do **coop online pela mesma sala** (`docs/coop/ARQUITETURA.md` §6). Base: jogo congelado `7212a3c`
(`src/maker/` e `MakerScene.ts` iguais no código de trabalho); o coop online é lido no plano e no código de
trabalho ainda em andamento (`git diff`: `online.ts`, `match.ts`, `OnlineScene.ts`, `GameScene.ts`), então as
linhas dele podem mudar. Comparação: Super Mario Maker 2 (100 Mario/Sem Fim com pulo grátis, tempo do autor,
"curti" na saída, coop online na fase de outro), LittleBigPlanet (coração e autor no cartão), It Takes Two e
Mario 3D World (os dois guardam o progresso no coop online).

Já resolvido na rodada 1 e **não repetido**: O1 (fase recusada guardada), O2 (limites), O3 (importação honesta),
O4 (motivo do código), O5 (prova só da Oficina, "⚠ Sem prova" fora do sem fim). Backlog conhecido e não repetido:
botão COLAR, `SKW1-`, link `#fase=`, aviso de corte MPOA-02. Da rodada 1 continuam abertos e **não repetidos
aqui** (valem como estão): OP-03 recorde por faixa (a parte do filtro entra no MOP2-06), OP-07 código de
resposta, OP-09 HUD do sem fim, OP-10 miniaturas, OP-11 "Jogadas".

Escala S1–S4 e formato de `docs/qualidade/PLANO.md` §2–3, com **Custo de desempenho**.

## Coop online (desenho, ARQUITETURA §6)

### MOP2-01 — Venceu a fase no coop online: a sala fecha e a dupla tem de criar outra para a próxima
- Lente: Relação (PENS) / Fluxo   Camada MDA: dinâmica
- Gravidade: S2   Alcance: as 4 fases do coop online   Custo estimado: P–M
- Custo de desempenho: nenhum (duas mensagens `room`/`start` no canal `ctrl`)
- Evidência: `GameScene.ts:990-1000` (trabalho): na vitória coop online, cada um vai sozinho para o mapa do
  coop por `leaveOnline(this, { key: 'coop', data })`, ou seja, a conexão cai. ARQUITETURA §6 só prevê o
  `start`, sem continuação. A meta do PLANO para entrar é ≤ 4/≤ 3 cliques **por partida**: uma campanha de 4
  fases custa 4 salas, 4 códigos ditados e 4 esperas de ligação.
- Por quê: o pilar do coop é "um segura a barra do outro" (GDD-COOP:15). Separar a dupla bem na hora da
  vitória corta o laço, e é ali que se decide "mais uma". Nos jogos de referência, depois da fase vem o mapa
  **juntos**.
- Proposta: na vitória coop online, a faixa "PASSARAM OS DOIS!" ganha **[PRÓXIMA FASE] [SAIR]** (anfitrião) e
  "esperando <anfitrião> escolher…" (convidado). PRÓXIMA reaproveita o que já existe: `OnlineMatch` volta para
  `lobby` como na revanche (`again`), o anfitrião manda `sendRoom({mode:'coop', coop:{level: próxima liberada,
  diff}})` e depois `start`. SAIR segue como hoje. Se o convidado sair, o anfitrião vai para o mapa dele.
  Dono sugerido: `coop-programador-jogo` (`GameScene` coop) + `mp-melhoria-versus` (`match.ts`, `OnlineScene`)

### MOP2-02 — Só o anfitrião guarda o progresso; o convidado joga a campanha e não libera nada
- Lente: Competência / Recompensa (PENS)   Camada MDA: dinâmica
- Gravidade: S2   Alcance: metade dos jogadores de todo coop online   Custo estimado: P
- Custo de desempenho: nenhum (uma gravação no fim da fase)
- Evidência: `src/net/online.ts:58-60` (trabalho): "só o assento 0 salva" (`save: m.seat === 0`);
  `GameScene.ts:996-998`: o assento 1 "só volta ao mapa dele", sem `justDone`. `OnlineScene.ts:41` (`coopOpen`):
  só aparecem as fases que **o anfitrião** liberou no save dele.
- Por quê: o convidado vence o Troll com o amigo, volta ao mapa e vê tudo trancado. Se depois ele for o
  anfitrião, a dupla tem de jogar tudo de novo. Lockstep dá o mesmo resultado nos dois aparelhos, então não há
  o que "roubar": os dois venceram a mesma partida.
- Proposta: o assento 1 também grava a vitória no **próprio** `coopsave` (mesma chamada, com o `diff` da sala)
  e recebe o `justDone`. Na sala, o anfitrião escolhe entre as fases liberadas por **qualquer um** dos dois: o
  convidado manda a lista dele (até 4 ids, já validados por `COOP_LEVEL_IDS`) no `hello` ou num `room`
  de resposta. Teste: depois de `coop_1` online, os dois saves têm `coop_1` vencida.
  Dono sugerido: `coop-programador-jogo` (`coopsave`/fim da fase) + `mp-melhoria-versus` (`OnlineScene`)

### MOP2-03 — Quem cria a sala é sempre Pico; o amigo não escolhe o personagem
- Lente: Autonomia (PENS) / Justiça   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todo coop online   Custo estimado: P
- Custo de desempenho: nenhum (um campo no `start`)
- Evidência: `src/net/online.ts:58` (trabalho): "Pico é o assento 0 (quem criou a sala), Bolota o 1".
  `MECANICAS.md:483`: Pico tem lança curta (~70 px) e Bolota tem bolota em arco, ou seja, os papéis são
  diferentes. No local, cada um escolhe o controle e, com isso, o personagem.
- Por quê: na dupla, um prefere ficar perto e o outro de longe. Fixar pelo "quem criou a sala" decide o
  papel por um detalhe técnico. Quem quer ser Bolota tem de pedir ao amigo para criar a sala.
- Proposta: uma linha "VOCÊ É: PICO / BOLOTA" na sala do anfitrião, mostrada ao convidado pelo `room`. O
  `start` leva `swap?: true` (saneado como booleano) e a cena troca `COOP_BASES[seat]` dos dois **igualmente**
  (a regra toda já usa o índice `Pi`, então só muda o mapa assento → base). `online-determinism`, versão coop,
  com `swap` ligado.   Dono sugerido: `mp-melhoria-versus` (`match.ts`, `OnlineScene`) + `coop-programador-jogo`
- Nota para o dono (rede, fora da minha lente): o `OnlineScene.ts:383-387` (trabalho) repete o aviso da sala a
  cada 1 s pelo canal do **jogo**, enquanto `match.ts` já ganhou `sendRoom/onRoom` pelo `ctrl` confiável, com
  teste. São dois caminhos para a mesma coisa: fique só com o do `ctrl`.

### MOP2-04 — Divergência no coop online anula a fase no meio e manda os dois para o menu
- Lente: Justiça / Tolerância a erro (Nielsen)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: coop online (raro, mas acontece no pior momento: chefe)   Custo estimado: M
- Custo de desempenho: nenhum (só no aviso)
- Evidência: `GameScene.ts:4179` (trabalho): no coop, `onDesync` cai no mesmo `end('PARTIDA ANULADA', …)` do
  Versus, que vai para o menu em 2,8 s. Já existe `restartMatch` com `net.hold()` para recomeçar a fase com a
  mesma sessão (`GameScene.ts:1092-1099`, `session.ts:124-133`).
- Por quê: no Versus, anular protege o resultado. No coop não há vencedor a proteger: perder 5 minutos do Troll
  e ter de refazer a sala é castigo sem culpa de ninguém (fere o "morrer é culpa do jogador", P2, levado ao coop).
- Proposta: no coop, a **1ª** divergência mostra "OS JOGOS SE DESENCONTRARAM — recomeçando a fase" e chama o
  mesmo `restartMatch` dos dois lados. Para isso, o anfitrião manda pelo `ctrl` um `{t:'redo', frame}` e os dois
  recomeçam no quadro combinado. A 2ª divergência na mesma fase vai para o menu como hoje. Com vidas da dupla
  resetadas, não dá vantagem. Se o custo do `redo` for alto, ao menos o texto: "a fase não conta; criem a sala
  de novo para tentar".   Dono sugerido: `mp-melhoria-versus` (`match.ts`) + `coop-programador-jogo`

### MOP2-05 — Online sem a Oficina: não dá para jogar a fase do amigo junto com ele
- Lente: Relação / Expressão   Camada MDA: estética (Companheirismo)
- Gravidade: S4   Alcance: Oficina × online   Custo estimado: G (não fazer agora)
- Custo de desempenho: nenhum por quadro; um código SKS1 (~1–8 KB) uma vez no `start`
- Evidência: `saneRoom`/`saneMode` (`match.ts`, trabalho) só aceitam `versus` + índice ou `coop` + 4 ids fixos.
  `bindOnline` sai se a fase não existe (`online.ts:49-50`). O Mario Maker 2 tem coop/versus online justamente
  nas fases dos jogadores.
- Por quê: "jogar a fase que eu fiz, com quem eu fiz para" é o laço social mais forte de um jogo de criação, e
  aqui a sala já liga os dois.
- Proposta: **agora**, só deixar o desenho aberto: `RoomChoice` com espaço para `maker?: { sig }` e `saneRoom`
  ignorando o que não conhece, como já faz. **Depois** (rodada própria): o anfitrião escolhe uma das Minhas
  fases ou das Baixadas *provadas*, manda o SKS1 pelo `ctrl` em partes ≤ 4 KB (o V1 descarta mais que isso),
  e os dois montam o `MAKER_SLOT` pelo `saneEditable`. Riscos de determinismo: gatilhos, baús e
  `combo.ts` precisam do `online-determinism` numa fase da Oficina.   Dono sugerido: coordenador (planejar)

## Oficina: jogar fases de outros

### MOP2-06 — O sorteio do sem fim encolhe em silêncio (sem prova e filtros), e o aviso culpa o jogador
- Lente: Visibilidade do estado (Nielsen) / Clareza   Camada MDA: dinâmica
- Gravidade: S2   Alcance: desafio sem fim (toda abertura)   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: `MakerScene.ts:339-358`: `endlessPool(this.codeList())`, e `codeList` (`:266-269`) já aplica
  etiqueta e "★ Favoritas". `endless.ts:47`: depois do O5, a lista também tira as "Sem prova". O diálogo diz só
  "{0} fases no sorteio" e, abaixo de 3, "Baixe pelo menos 3 fases…", mesmo para quem tem 6 baixadas (3 sem
  prova, ou o filtro #Difícil ligado).
- Por quê: o jogador **baixou** as fases, lê "baixe mais" e não acha o motivo. É consequência direta do O5
  (certo), mas sem explicação o recurso parece quebrado. O recorde também passa a misturar sorteios diferentes
  sem avisar (OP-03).
- Proposta: o diálogo mostra a conta inteira: "6 baixadas · 3 no sorteio · 2 sem prova (vença-as para
  entrarem) · 1 fora do filtro #Difícil". Com filtro ligado, aparece o botão "Usar todas as baixadas". O texto
  de "poucas" passa a dizer o motivo real. Isso dá 3 textos novos (`retext.py`, 11 idiomas).
  Dono sugerido: `mp-melhoria-oficina` (`MakerScene.ts`)

### MOP2-07 — "Prova de conclusão feita: já dá para compartilhar!" ao vencer uma baixada sem prova
- Lente: Feedback honesto / Confiança   Camada MDA: dinâmica
- Gravidade: S3   Alcance: toda baixada "⚠ Sem prova" vencida   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: `GameScene.ts:4430` (congelado): a mensagem vale para qualquer `r.first`, e numa baixada sem prova
  `cleared` era falso. `store.ts:479`: `shareEd` passa a baixada adiante **como veio**, sem `props.share`, então
  o próximo amigo continua vendo "⚠ Sem prova" (`store.ts:366`, `codeProven`).
- Por quê: o jogo promete uma coisa que não acontece. E quem venceu, que é o mais interessado em vouchar a fase,
  não ganha nada por isso, a não ser entrar no sorteio dele.
- Proposta: para `from === 'code'`, trocar o texto por "Você venceu! Agora ela entra no seu desafio sem fim."
  e deixar "já dá para compartilhar" só para `from === 'me'`. Fica para o `mp-oficina-anticheat` decidir se o
  repasse de quem venceu vira um selo "✓ vencida por quem te mandou" (sem virar prova do autor).
  Dono sugerido: `mp-melhoria-oficina` (texto) / dono do trecho Oficina do `GameScene`

### MOP2-08 — Pular continua custando vida: uma fase troll ou chata ainda derruba o sem fim (OP-02 aberto)
- Lente: Fluxo / Justiça   Camada MDA: dinâmica
- Gravidade: S2   Alcance: desafio sem fim   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: `endless.ts:112-117` (`endlessSkip` → `endlessLose`), "PASSAR FASE (−1 VIDA)" em `UIScene.ts:464`.
  A prova (O5) garante que **dá** para vencer, mas não que é justo. Uma fase de 40 cenários com armadilha
  sem aviso perto da chegada continua no sorteio para sempre (`endless.ts:47`, sem lista de ocultas).
- Por quê: no sem fim ninguém escolheu a fase. O 100 Mario do SMM deixa pular de graça. Hoje, pagar para sair
  de uma fase ruim fere o P2 ("morrer é culpa do jogador").
- Proposta (igual à R1, ainda a menor que resolve): pular é de graça antes da 1ª morte na fase e depois de 3
  mortes nela; no meio, custa 1 vida. "PASSAR E TIRAR DO SORTEIO" grava o uid em `skullshift.maker.endless.v1`
  (`hide: uid[]`, até 60, saneado) e o `endlessPool` filtra. Teste em `endless.test.ts`.
  Dono sugerido: `mp-melhoria-oficina` (`endless.ts`) + `UIScene` (rótulo)

### MOP2-09 — A nota só existe no cartão; vitória, falha e fim do sem fim não pedem nota (OP-04 aberto)
- Lente: Curadoria / Recompensa   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Baixadas, sem fim, mundos   Custo estimado: M
- Custo de desempenho: nenhum
- Evidência: `MakerScene.ts:298-335` (`rating` só no cartão, desligado até jogar: `:329`); `MakerScene.ts:378-391`
  (o resumo do sem fim mostra só o número). Sem nota, a ordem "Nota" (`store.ts`, `sortMakers`), que é a única
  curadoria local, fica vazia. Também não existe o "tirar do sorteio" do MOP2-08.
- Por quê: avaliar logo na saída é o padrão (curti/vaia do SMM, coração do LBP). Depois de 12 fases sorteadas,
  ninguém lembra qual foi a boa.
- Proposta: o resumo do sem fim lista as fases da partida (nome, ✓/✖/⏭) com 💀💀💀 e ★ em cada uma, chamando
  `setMakerStars`/`setMakerFav`. `EndlessRun` guarda `played: {uid, r}[]` (até 60). Nota 1 sai do sorteio
  (junta com o `hide`). A vitória de uma baixada fora do sem fim ganha a mesma linha.
  Dono sugerido: `mp-melhoria-oficina` (`endless.ts`, `MakerScene.ts`)

### MOP2-10 — Primeira visita: Baixadas vazia e o desafio sem fim é invisível para quem não tem um amigo criador
- Lente: Descoberta / Onboarding (PLAY)   Camada MDA: estética (Descoberta)
- Gravidade: S3   Alcance: todo jogador novo na Oficina   Custo estimado: P–M (fazer 4 fases boas)
- Custo de desempenho: nenhum (≈ 4–8 KB de códigos no pacote, lidos só ao clicar)
- Evidência: captura `validacao/multiplayer/rodada-2/capturas/telas/maker_paisagem.jpg` ("BAIXADAS (0)",
  "MUNDOS (0)"); `MakerScene.ts:224` ("Peça um código a um amigo."); `endless.ts` pede `ENDLESS_MIN = 3`
  baixadas **provadas**. Sem servidor, quem joga sozinho nunca vê o sem fim, a nota nem o fantasma.
- Por quê: o SMM abre com fases do jogo para mostrar o que dá para fazer. Aqui, sem fases de outros, metade da
  Oficina (o que esta lente avalia) não existe para o jogador solo.
- Proposta: um botão "▶ Experimentar 4 fases da Lumia" no estado vazio da aba Baixadas. Ele importa 4 códigos
  `SKS1` feitos e provados pela equipe (`src/maker/house.ts`, uma lista de textos) pelo mesmo `importMakerWhy`,
  com uma marca `house` só para o selo "Da casa". Contam no `MAKER_MAX` e dá para apagar. Isso libera o sem fim
  na hora, ensina etiquetas e notas e serve de exemplo de fase justa.
  Dono sugerido: `mp-melhoria-oficina` (+ alguém faz as 4 fases no editor)

### MOP2-11 — Baixada sem meta nem crédito: nem tempo do autor, nem nome (OP-05 + OP-06 abertos)
- Lente: Desafio / Relação (PENS)   Camada MDA: estética (Desafio, Companheirismo)
- Gravidade: S3   Alcance: toda baixada   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: `store.ts:476-494` (`shareEd` põe só `share = {o, r}`); `MakerScene.ts:398-456` (o cartão não tem
  autor nem tempo de referência); o fantasma só aparece depois do 1º recorde próprio (`ghost.ts`, fora do SKS1).
- Por quê: a 1ª jogada de uma fase de amigo não tem alvo nem rosto. "Bati o tempo do Fulano" é o motivo mais
  barato para jogar de novo, e o crédito é a recompensa de quem cria.
- Proposta: o `shareEd` grava `share.t = bestMs` (inteiro, teto de 30 min) e `share.a` = apelido do criador
  (até 16 letras, pedido uma vez no hub). O `sane.ts` limpa os dois e o filtro de texto fica com o
  `mp-oficina-anticheat`. O cartão mostra "por Fulano · ⏱ 42,3 s" e a vitória "Você 39,8 s · Fulano 42,3 s".
  Um tempo forjado só cria um alvo impossível e não dá prova, então o risco é baixo. O fantasma do autor no
  código continua para depois (tamanho: `mp-oficina-rede`).   Dono sugerido: `mp-melhoria-oficina`

### MOP2-12 — Mundos aceitam fase "Sem prova"/"Falta vencer" e travam no meio (OP-08 parte 1, agora mais comum)
- Lente: Justiça / Coerência   Camada MDA: dinâmica
- Gravidade: S3   Alcance: aba Mundos (e o futuro `SKW1-`)   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: `MakerScene.ts:660-668`: o seletor lista `makerLevels()` inteiro com ＋ para todas e mostra só
  "estilo · Baixada", sem selo de prova. `worlds.ts:91-93`: a fase seguinte só abre vencendo a da frente. Com o
  O5, há mais baixadas "⚠ Sem prova" para cair num mundo.
- Por quê: um mundo é a obra do criador. Se a fase 2 for impossível, o resto fica trancado para sempre. Quando o
  `SKW1-` chegar, isso passa a atingir os amigos.
- Proposta: no seletor, o ＋ fica desligado para `!lv.cleared`, com a dica "vença antes" e o selo ✓/⚠ na linha.
  Uma fase que perde a prova (editada) e já está num mundo ganha um aviso no cartão do mundo. Essa mesma regra
  vale depois para exportar `SKW1-`: só fases provadas.   Dono sugerido: `mp-melhoria-oficina` (`MakerScene.ts`)

## O que está bom

- O5 ficou certo e barato: `codeProven` (`store.ts:366`) mais o selo "⚠ Sem prova" (`MakerScene.ts:430`) e o
  `endlessPool` só com fases provadas. Vencer você mesmo uma baixada sem prova a põe no seu sorteio, o que é justo.
- Importar com honestidade (O3): o mesmo código abre a baixada que já existe (`sameCode`); "Jogar sem guardar"
  não conta nada nem grava (`MakerScene.ts:957-965`).
- O sem fim tem base sólida: sorteio sem repetir, a falha que veio de morte não cobra duas vezes
  (`rules.ts:114-116`), recorde com teto e saneado.
- Coop online: o desenho respeita o determinismo. Fase pelo id e não pelo índice (`online.ts:49-52`),
  `saneMode`/`saneRoom` com coop estragado virando Versus, a sala mostra ao convidado modo, fase, dificuldade e
  "vidas da dupla" antes de começar, sair no meio não dá vencedor ("O AMIGO SAIU", nada de W.O.), e o
  `hold()` recomeça a fase no mesmo quadro nos dois. As falas "sumiu/voltou" ficam fora da regra.
- Nenhuma proposta acima mexe na simulação, exceto o `swap` do MOP2-03, que é só o mapa assento → base no
  `start` e precisa do `online-determinism`.
