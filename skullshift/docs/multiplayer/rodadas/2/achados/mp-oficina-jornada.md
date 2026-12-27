# Achados: mp-oficina-jornada (rodada 2)

Lentes: heurísticas de Nielsen (H1 status, H4 consistência, H5 prevenção de erro, H9 recuperação), PLAY (usabilidade
no celular), PENS (relação) e Fogg (gatilho no pico de motivação). Escopo: o lado social da Oficina (criar → provar →
compartilhar → baixar → jogar fases de outros, mundos, Desafio sem fim) e, como pedido nesta rodada, o desenho do
**coop online pela mesma sala** (`docs/coop/ARQUITETURA.md` §5–6), visto pela jornada de quem convida e de quem é convidado.

Evidência:
- Jogo congelado (7212a3c) em http://localhost:5174, tocado por um script Playwright em **390×844 CSS, `deviceScaleFactor` 2,
  `isMobile`** (o celular real que faltava na rodada 1). Script e capturas: `/tmp/claude-0/s/132445148442/scratchpad/moj2.cjs`
  e `.../scratchpad/moj2/01..05_*_390.png` (temporários; o que importa está medido abaixo). Cenário: 1 fase minha com prova,
  2 baixadas com prova (código da Oficina) e 1 baixada sem prova (código do editor da campanha).
- Capturas da rodada: `validacao/multiplayer/rodada-2/capturas/telas/maker_retrato.jpg`, `online_retrato.jpg`.
- Código: a Oficina não mudou depois de 7212a3c. O coop online ainda está sendo escrito (`OnlineScene.ts`, `GameScene.ts`,
  `match.ts` modificados e não commitados), então os números de linha desses três arquivos são do código de trabalho de hoje
  e podem andar.

**Já resolvido e não repito**: O3 (importação honesta, "Jogar sem guardar"), O4 (`decodeLevelWhy`: conferi no navegador que
"Joga minha fase! SKS1-abc" dá "O código parece cortado", e não mais "Código inválido"), O5 (selo "⚠ Sem prova"), O1/O2.
**Ainda abertos da rodada 1, conferidos no código e sem repetir o texto**: MOJ-01 (editor só em português), MOJ-05 (autor no
código), MOJ-06 (resposta ao criador), MOJ-07 (tempo do autor), MOJ-08 (nota no fim da fase), MOJ-11 (editor diz "Copiado"
antes de copiar, `editor.ts:2333-2337`), MOJ-12 / `SKW1-` (mundos). Os achados abaixo são novos ou trazem medida nova.

## Jornada (o que mudou na leitura desta rodada)

- **Quem cria**: vence a fase → a vitória diz "já dá para compartilhar!" (`GameScene.ts:4485`) e só oferece JOGAR DE NOVO /
  MENU (`UIScene.ts:1231`) → hub → 🔗 CÓDIGO → um diálogo em que o maior texto é o **código curto que não funciona no
  aparelho do amigo** → COPIAR → o amigo recebe um bloco de letras sem nenhuma instrução.
- **Quem recebe**: abre o jogo pelo endereço comum (não existe link de fase) → Menu → Oficina → JOGAR CÓDIGO → cola →
  joga. No celular em pé, a lista de baixadas começa abaixo da metade da tela.
- **Coop online**: quem cria a sala escolhe VERSUS/COOP, fase e dificuldade → CONVIDAR ↗ manda "Bora jogar Skullshift! Sala X"
  → o amigo cai em "quem criou a sala escolhe o modo e a fase…" → jogam → **só quem criou guarda o progresso**.

---

### MOJ2-01: o jogo já tem "CONVIDAR ↗" com link e menu de compartilhar na sala online, mas a Oficina não, e o diálogo destaca o código que não viaja
- Lente: Nielsen H4 (consistência) e H5 / Fogg (gatilho)   Camada MDA: dinâmica
- Gravidade: S2   Alcance: todo compartilhamento de fase (o coração do lado social)   Custo estimado: P–M
- Custo de desempenho: nenhum (só ao abrir o jogo e ao tocar no botão)
- Evidência: a sala online monta o link (`src/net/invite.ts:16` `inviteUrl`), lê `?sala=` uma vez ao abrir (`OnlineScene.ts:23`
  `takeInvite`, `MenuScene.ts:74`) e manda com `navigator.share`, caindo para copiar o link (`OnlineScene.ts:289-301`). O
  compartilhar da Oficina (`MakerScene.ts:1030-1080`) não tem nada disso. Na captura a 390 px (`02_compartilhar_390.png`) o
  código longo é um bloco monoespaçado de 12 px; logo abaixo, "CÓDIGO CURTO" em letra de 26 px com o próprio botão COPIAR
  (`:1042-1058`), e só depois o aviso de que ele "só funciona neste navegador". O código curto ainda aparece como `#NR2-VMX-88J`
  em todo cartão (`:462`). A hierarquia visual convida a mandar justamente o código que vai falhar no aparelho do amigo.
  E a vitória que anuncia "já dá para compartilhar!" (`GameScene.ts:4485`) continua sem botão para isso (MOJ-02, aberto).
- Por quê: o mesmo jogo resolve "mandar para o amigo" de dois jeitos, e o jeito bom fica no modo que não é o da criação. O
  link é o que tira o amigo de "abrir o jogo → menu → Oficina → Jogar código → colar" (5 passos) para 1 toque.
- Proposta: (1) botão "ENVIAR ↗" principal no diálogo, com o mesmo `share()` da sala: `navigator.share({ title, text, url })`,
  e cópia do link quando não houver. (2) `url` = endereço do jogo com `#fase=SKS1-…` (o `#` não vai ao servidor nem a logs;
  `inviteUrl` já limpa o `#`, então os dois não brigam); no boot, `takeLevelLink()` lê o `#` uma vez, como `takeInvite`, apaga o
  `#` com `history.replaceState` e abre a Oficina no fluxo de `codeDialog` já preenchido (passa por `decodeLevelWhy` e
  `importCheck`, sem caminho novo de importação). (3) O código curto desce para uma linha pequena dentro de um "Só neste
  navegador ▸", e sai do cartão. (4) Na vitória com `r.first` em Minhas fases, o terceiro botão "ENVIAR ↗" (MOJ-02) abre esse
  diálogo. Fases muito grandes podem passar do limite prático de URL dos mensageiros (~2–8 KB): nesse caso o botão manda o
  texto com o código (MOJ2-02) em vez do link.   Dono sugerido: mp-melhoria-oficina (boot: pedir ao dono do `MenuScene`)

### MOJ2-02: COPIAR leva só o bloco "SKS1-…", sem uma palavra para o amigo saber o que fazer com ele
- Lente: Nielsen H10 (ajuda no lugar) / PENS (relação)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todo código mandado por mensageiro sem `navigator.share` (computador)   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: `MakerScene.ts:1076` copia `code` puro. Quem recebe vê só `SKS1-dY-9isMwEIRfxZl6Czt_hd4hELj…` (captura
  `02_compartilhar_390.png`), sem o nome da fase, sem dizer que é do Skullshift nem onde colar. A instrução "Ele cola em
  'Jogar código'" fica na tela de quem manda (`:1037`), não na mensagem. Desde o O4, `decodeLevelWhy` acha o `SKS1-` no meio de
  qualquer texto, então mandar o código dentro de uma frase já é seguro.
- Por quê: um bloco de 300+ letras sem contexto parece spam ou erro; o amigo não sabe que precisa abrir a Oficina.
- Proposta: COPIAR (e o `text` do `navigator.share`) leva "Joga minha fase "{nome}" no Skullshift! Abra a Oficina › Jogar
  código e cole: SKS1-…" (traduzido por `trf`). Um botão menor "copiar só o código" para quem quer o bloco puro. Teste: o texto
  copiado passa por `decodeLevelWhy` e dá `ok`.   Dono sugerido: mp-melhoria-oficina

### MOJ2-03: o Desafio sem fim diz "Baixe pelo menos 3 fases" a quem tem 3 baixadas, porque uma é "Sem prova" (efeito do O5)
- Lente: Nielsen H1 (status) e H9 (mensagem que diz a causa)   Camada MDA: dinâmica
- Gravidade: S2   Alcance: todo jogador com alguma baixada sem prova ou com filtro ligado; o modo fica trancado com a dica errada   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: medido no navegador: aba "Baixadas (3)", diálogo "2 fases no sorteio" e "Baixe pelo menos 3 fases para jogar o
  desafio sem fim.", COMEÇAR desligado (`05_sem_fim_390.png`). Causa: `endlessPool` só aceita `l.cleared`
  (`src/maker/endless.ts:47-48`, regra certa do O5), mas o aviso (`MakerScene.ts:356`) só conhece uma causa. Somado ao filtro
  da lista (`:340`, `codeList()`; MOJ-09 da rodada 1, ainda aberto), há três motivos para o sorteio ser menor que a aba e uma
  única frase, que manda baixar o que o jogador já baixou.
- Por quê: o jogador faz o que a tela pede (pede outro código ao amigo), volta e continua trancado.
- Proposta: o diálogo conta e explica: "3 baixadas · 1 ⚠ sem prova não entra · 2 no sorteio" e só então "Falta 1 fase com prova"
  (ou "Tire o filtro" quando o filtro for o motivo, com o botão "Usar todas as baixadas"). No botão da aba, mostrar o número
  do sorteio quando for menor que o mínimo: "∞ DESAFIO SEM FIM (2/3)". `endlessPool` pode devolver também `{ semProva, filtradas }`
  para o teste.   Dono sugerido: mp-melhoria-oficina

### MOJ2-04: no celular, um toque fora do diálogo apaga o código colado; a caixa estoura a borda e o texto dos diálogos sai em fonte de sistema
- Lente: Nielsen H5 / PLAY (usabilidade no celular)   Camada MDA: estética
- Gravidade: S3   Alcance: todos os diálogos da Oficina (Jogar código, Compartilhar, Nova fase, Detalhes, Desafio sem fim)   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência (medida nova sobre o MOJ-10, que continua aberto): a 390 px, depois de colar e tentar abrir, um toque em (5,5) fechou
  o "Jogar código" com o texto dentro (`MakerScene.ts:768`). Na caixa do código: `box-sizing: content-box`, borda direita da
  caixa em 379 px contra 374 px do diálogo (`:23` só alcança `.mk *`; `.mk-modal` vai direto no `body`, `:766`). Novo: o
  `.mk-modal` também não herda a fonte do hub (`.mk{font:… 'Matcha Style'}`, `:22`), então os parágrafos dos diálogos saem em
  serifa do navegador (Times), visível em `02_compartilhar_390.png` e `05_sem_fim_390.png`, enquanto títulos e botões usam a
  fonte do jogo.
- Por quê: perder o que foi colado é o ponto em que quem recebe desiste; a fonte trocada faz o diálogo de compartilhar parecer
  de outro programa.
- Proposta: no CSS, `.mk-modal,.mk-modal *{box-sizing:border-box}` e `.mk-modal{font:16px/1.35 'Matcha Style',system-ui,sans-serif}`.
  No `modal()`, fechar pelo fundo só quando nenhum `input/textarea` do diálogo tem texto digitado (Cancelar e Esc continuam
  fechando).   Dono sugerido: mp-melhoria-oficina

### MOJ2-05: no celular em pé, os filtros ocupam a primeira tela e a primeira fase começa abaixo da metade
- Lente: PLAY (usabilidade) / Nielsen H8 (estética minimalista)   Camada MDA: estética
- Gravidade: S3   Alcance: aba Baixadas e Minhas fases em qualquer celular (a maior parte de quem recebe um código por mensageiro)   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: `04_baixadas_390.png` (390×844 CSS): título, subtítulo em 2 linhas, CRIAR/JOGAR CÓDIGO/MENU empilhados, 3 abas,
  DESAFIO SEM FIM, 9 etiquetas em 3 linhas (`MakerScene.ts:230`), "Ordenar" e "★ Favoritas" em 2 linhas: o primeiro cartão
  começa em ~595 px de 844, e só se vê a miniatura e o nome. O único ajuste de tela pequena é o tamanho do título e a grade de
  estilos (`:92`). A captura em pé da rodada (`maker_retrato.jpg`, 1080×1920 com escala 1) é de largura de tablet e não mostra isso.
- Por quê: quem chega pelo código de um amigo quer ver a fase, não 9 filtros; com 1–3 baixadas, os filtros nem servem.
- Proposta: em `@media (max-width:560px)`: subtítulo numa linha menor, os três botões do topo numa linha com `.sm`, e as
  etiquetas recolhidas num chip "# Filtrar ▾" que abre a lista (mostrar as etiquetas abertas só com 6+ fases na aba). Ordenar e
  Favoritas na mesma linha.   Dono sugerido: mp-melhoria-oficina

### MOJ2-06: Coop online — o convite não diz que é coop nem qual fase, e o amigo só descobre depois de conectar
- Lente: Nielsen H1 / PENS (relação) / Fogg (motivação)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todo convite de coop online (o modo novo depende de chamar alguém)   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: o texto do CONVIDAR é o mesmo para os dois modos, "Bora jogar Skullshift! Sala {0}" (`OnlineScene.ts:293`), e o
  link só leva `?sala=` (`invite.ts:16-21`). O convidado vê "quem criou a sala escolhe o modo e a fase…" (`OnlineScene.ts:428`)
  até chegar o primeiro `RoomInfo`, que só vem depois da ligação direta (`sendRoom`, repetido a cada 1 s). `ARQUITETURA.md` §6
  item 2 prevê o seletor VERSUS/COOP na sala, mas não o que o convite comunica.
- Por quê: coop e versus pedem coisas diferentes do amigo (tempo, disposição de ajudar, saber a história). "Vem jogar o coop,
  fase 2, O Vau da Maré, comigo" é um convite muito mais forte do que um código de sala.
- Proposta: o `text` do `share()` sai de `roomInfo()`: "Bora jogar o COOP de Skullshift comigo! FASE 2 · O Vau da Maré
  (Normal). Sala {0}" / "Bora um VERSUS…". Se o modo mudar depois do convite, nada quebra: a sala continua mandando o
  `RoomInfo`. Opcional: `&modo=coop` no link, só como dica para a tela de entrar ("Seu amigo te chamou para o COOP"), nunca
  como regra (quem criou continua mandando).   Dono sugerido: mp-melhoria-versus (dono do `OnlineScene.ts`)

### MOJ2-07: Coop online — só quem criou a sala guarda o progresso; o amigo que venceu junto volta para casa sem nada
- Lente: PENS (relação e competência) / Nielsen H1   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todo convidado do coop online; e quem quiser, depois, levar outro amigo até a fase em que parou   Custo estimado: P
- Custo de desempenho: nenhum (gravação local, no fim da fase, fora da simulação)
- Evidência: `GameScene.ts:863` liga o save só com `net.seat === 0`; `coopsave.ts:14` e `ARQUITETURA.md` §5 confirmam ("o save
  é de quem criou a sala"; o selo "jogado com amigo" está como opcional e não existe no código). Quem cria a sala só pode
  escolher fases liberadas no **próprio** save (`OnlineScene.ts:41` `coopOpen`). Resultado: Bia entra na sala de Ana e vencem
  as fases 1 a 3; à noite Bia cria uma sala para Caio e só tem a FASE 1; no coop local também tudo trancado. O mesmo vale ao
  contrário: se o convidado já está mais longe, a sala não tem como mostrar isso.
- Por quê: o coop é sobre fazer junto; perder o feito de quem foi convidado diz que ele era só ajudante. É também o caminho
  natural de espalhar o modo (cada convidado vira quem convida).
- Proposta: o convidado também chama `markCoopDone` ao vencer (é local, depois do fim, não entra no lockstep nem no `hash`) e
  guarda `withFriend: true` para o selo "🤝 com amigo" no mapa do coop. Se a equipe quiser manter "só quem criou" por causa da
  história, pelo menos liberar a fase seguinte para os dois, e dizer na tela de fim do convidado "a fase {n} ficou liberada para
  você também".   Dono sugerido: coop-programador-jogo (pedido via orquestrador; `GameScene` é do mp-melhoria-versus no online)

### MOJ2-08: a sala já liga os dois aparelhos, mas não serve para passar uma fase da Oficina, e o teto de mensagem de 4 KB barraria isso em silêncio
- Lente: Expressão (GDD §6.5) / benchmarking (jogar a fase do amigo junto, como o coop do Mario Maker 2)   Camada MDA: dinâmica
- Gravidade: S4   Alcance: duplas que já jogam online e criam fases   Custo estimado: M (enviar a fase) / G (jogar a fase da Oficina em coop)
- Custo de desempenho: nenhum por quadro (uma mensagem fora da partida)
- Evidência: o seletor da sala só conhece `versus` e `coop` com `CoopLevelId` (`match.ts:27-46`, `saneMode`: o que não for coop
  vira Versus). O canal `ctrl` descarta mensagens acima de `MAX_MSG = 4096` (`match.ts:74`, `:169`, do V1), enquanto um código
  SKS1 pode ir até 1 MB descomprimido (`tools.ts:203`) e uma fase decorada passa fácil de 4 KB codificada. Hoje, para dar a fase
  ao amigo com quem acabou de jogar, os dois saem da sala e voltam ao mensageiro.
- Por quê: o melhor momento para mostrar uma fase é com o amigo já conectado, logo depois da revanche.
- Proposta, em duas etapas: (1) agora, só o desenho: reservar no `start`/`ctrl` uma mensagem `{t:'lvl', part, of, data}` em
  pedaços de até 3 KB, com teto de 32 pedaços, e o convidado recebendo pelo mesmo `codeDialog`/`importCheck` (aparece como
  baixada, com prova ou "⚠ Sem prova" como hoje). Botão "🎁 MANDAR UMA FASE MINHA" na sala, fora da partida. (2) Depois:
  "jogar a fase da Oficina em coop" fica fora da v1 (o slot da Oficina é história de 1 jogador e usa sistemas que o
  `CoopDirector` não cobre: gatilhos, baús, combinações), e o `saneMode` deve **recusar** um modo desconhecido em vez de cair
  no Versus quando isso vier.   Dono sugerido: mp-melhoria-versus (canal) + mp-melhoria-oficina (receber)

### MOJ2-09: re-compartilhar uma baixada "⚠ Sem prova" não avisa que ela segue sem prova
- Lente: Nielsen H1 / honestidade com quem recebe   Camada MDA: dinâmica
- Gravidade: S4   Alcance: baixadas sem prova que são repassadas   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: o cartão da baixada sem prova tem o mesmo 🔗 CÓDIGO (`04_baixadas_390.png`); `shareEd` devolve a baixada como veio
  (`store.ts:479`) e o diálogo diz só "Mande este código para um amigo" (`MakerScene.ts:1037`). A prova continua falsa do outro
  lado (`codeProven` exige `id === 'maker'` e `share`, `store.ts:366-367`), então não é falha de regra, só de aviso: quem repassa
  não sabe que o amigo verá "⚠ Sem prova" e que a fase não entra no Desafio sem fim dele.
- Proposta: no diálogo, para `from === 'code' && !cleared`, uma linha `mk-warn`: "Esta fase veio sem prova de conclusão: seu
  amigo também verá ⚠ Sem prova, e ela não entra no Desafio sem fim."   Dono sugerido: mp-melhoria-oficina

---

## O que está bom (não estragar)

- **Mensagens de erro do colar (O4)**: testado no navegador, texto com o código no meio dá "O código parece cortado: faltou o
  fim. Peça para o amigo mandar de novo, inteiro." É a mensagem certa, com o que fazer.
- **Importar com honestidade (O3)**: "Oficina cheia (60 fases)" com "▶ Jogar sem guardar" no mesmo diálogo, e código curto
  desconhecido explica que "só vale onde foi criado" e manda usar o SKS1. Não há mais "código inválido" genérico.
- **Selo "⚠ Sem prova"** claro no cartão, ao lado de "Baixada", e a prova de verdade continua exigida para o Desafio sem fim.
- **O convite da sala online é a referência para a Oficina**: link `?sala=` lido uma vez, `navigator.share` com recuo para copiar,
  e aviso do que fazer quando nem isso dá (`OnlineScene.ts:289-301`). O MOJ2-01 só pede para levar esse mesmo padrão à fase.
- **Coop online bem pensado para quem entra**: o `RoomInfo` mostra ao convidado o modo, a fase e a dificuldade escolhidos,
  repetido a cada segundo e saneado com o mesmo `saneMode` do `start`; versões mistas caem no Versus sem quebrar.
- **Atualizar a fase compartilhada mantendo nota e favorita** e o fluxo da prova ("▶ FAZER A PROVA" no lugar de recusar)
  continuam bem resolvidos.
