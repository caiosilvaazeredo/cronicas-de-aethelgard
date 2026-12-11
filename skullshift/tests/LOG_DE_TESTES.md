# Registro das rodadas de teste

Cada rodada: o que rodou, o que achou e o que foi corrigido. O plano está em `PLANO_DE_TESTES.md`.
Horários em UTC.

## Rodada 0 (2026-12-10 20:50) · leitura e preparação

- Máquina de teste sem os sprites do Tiny Swords: criado `tests/e2e/harness.cjs`, que gera
  imagens de reserva no tamanho certo para tudo o que falta em `public/assets`.
- Base: 175 testes de unidade existentes; `leveledits.json` vazio.
- Idiomas: 2679 textos de origem; nos 10 idiomas traduzidos faltam só nomes de teclas, fontes e
  créditos (de propósito). `strings.json` tem 3 textos antigos do Goblin Pirata que o código já
  trocou por Goblin Marujo (as traduções novas existem).
- Achados na leitura do código:
  1. **Save que volta atrás sem espaço** (`progress.ts`): quando o `localStorage` recusa a gravação,
     o valor novo ia para a memória, mas a leitura continuava pegando o valor velho do
     `localStorage`. Fase concluída, ouro e conquistas da sessão sumiam na hora. Corrigido: chave
     cuja última gravação falhou é lida da memória.
  2. **Save com campo de tipo errado derrubava** (`progress.ts`): por exemplo, um presente salvo
     como número quebrava `markGift` ("not iterable"). Corrigido: o save é limpo ao ler (listas só
     de textos, contadores só de números, presentes só de índices).
  3. **Editor apagaria as fases dos outros com arquivo acima de 1 MB** (`editor/github.ts`): a API de
     conteúdo do GitHub não manda o conteúdo de arquivos acima de 1 MB; o editor tratava isso como
     arquivo vazio e gravava só os próprios rascunhos. Corrigido: lê o arquivo cru e, se não
     conseguir, não envia.

## Rodada 1 (2026-12-10 21:20) · N2 integridade dos dados

- Novo `src/test/integrity.test.ts` (17 testes) com um Phaser falso (`src/test/phaser-stub.ts`)
  para importar os dados do jogo no Node: ids únicos, inimigos e variantes existentes, áreas com
  10 fases e bônus válidos, capítulos da história, rachaduras, memórias, ida e volta no editor
  (todas as fases que não são masmorra), `checkLevel` sem erro, códigos SKS1 e códigos corrompidos.
- Achado:
  4. **Falas do Xamã que nunca apareciam** (`data/beats.ts`): 12 fases de enigma de 2 ou 3 cenários
     (caranguejos, chave 1 a 5, fazenda, pescador, ovos, bigorna, veio de ouro, chave das asas)
     tinham fala marcada para o cenário 3, que não existe. O mausoléu, de uma tela só, também não
     soltava as falas de cenário 1. Corrigido nos dados (fala vai para o último cenário) e no
     `GameScene.updateBeats`: fala marcada além do fim sai no último cenário, e fase de uma tela só
     solta as falas por tempo, como o voo.
- Resultado: 28 arquivos, 214 testes passando; `tsc` limpo.

## Rodada 2 (2026-12-10 21:26) · N7 propriedade e fuzz (sem navegador)

- Chromium do Playwright: o Caio autorizou, mas o computador de teste bloqueia o download de
  navegadores. Os níveis N3 a N6 no navegador ficam com o roteiro pronto em `tests/e2e/harness.cjs`
  para rodar numa máquina com os sprites.
- `src/net/lockstep.fuzz.test.ts`: 300 redes sorteadas (atraso de comando 1 a 8, latência até 12
  ticks, variação até 10, perda até 50%, duplicação até 30%, troca de ordem, cada lado pulando até
  30% dos ticks, comandos com bits acima de 16). Em todas os dois lados simulam os mesmos comandos
  no quadro certo e o pacote nunca passa de 64 comandos. Depois que a rede volta ao normal, ninguém
  trava de novo. Nenhum problema achado.
- Achado:
  5. **Código de fase estragado travava o jogo para sempre** (`editor/model.ts`, `editor.ts`): o
     importador só conferia se `screens` era uma lista. Um código SKS1 ou arquivo com um cenário
     `null`, um trecho de chão com texto no lugar de número ou uma lista da casa assombrada que não
     é lista entrava nos rascunhos e quebrava a fase em toda abertura do jogo. Corrigido com
     `editor/sane.ts`: item estragado sai da lista; edição sem o que a fase precisa (cenários,
     chave, porta, presentes) é recusada. Vale no importador e em toda edição aplicada no jogo
     (rascunho, publicada, a que veio com o jogo). Na fase, inimigo ou item desconhecido fica de
     fora em vez de quebrar.
- `src/test/sane.test.ts`: as edições de todas as fases do jogo passam sem mudar nada; 5000
  edições estragadas ao acaso nunca derrubam e o que passa abre no editor e no conferidor.
- Resultado: 30 arquivos, 224 testes passando; `tsc` e `build` limpos.

## Rodada 3 (2026-12-10 21:27) · progressão do modo história

- `src/test/progression.test.ts`: um jogador que sempre joga a próxima fase liberada, a partir de um
  save novo, com as regras de liberação de verdade. Chega ao fim com os dois acordos; o prólogo vem
  primeiro, a Maré antes da Pradaria, a ilha central só depois de todos os reis; sem masmorras
  nenhum rei libera e nada mais trava; toda fase comum está numa área.
- Achado:
  6. **Fim do jogo inalcançável sem acordo gravado** (`game/areas.ts`): o Reino das Asas só abria
     com o acordo dos Príncipes salvo, e a ilha central exige todas as áreas. Um save com os
     Príncipes vencidos e sem acordo (jogo fechado entre a fala e o salvamento, save antigo) nunca
     chegava ao fim. Corrigido: Príncipes vencidos valem como acordo padrão para abrir o reino.
- Resultado: 31 arquivos, 231 testes passando.

## Rodada 4 (2026-12-10 21:28) · masmorras geradas

- `src/test/dungeon.test.ts`: 9 áreas × 25 datas do desafio do dia. Mapa sempre liga o começo ao
  guardião, sem sala sem entrada ou saída, sem elite na primeira coluna, acampamento antes do
  guardião. Mesma data gera a mesma masmorra. Mais de 1000 salas de luta geradas: chão dentro do
  cenário, só inimigos que existem, e o conferidor do editor não acha erro nem aviso em nenhuma.
  Chance dos eventos sempre entre 20% e 95%.
- O Phaser de mentira dos testes agora faz as contas de `Phaser.Math` de verdade (a geração usa).
- Nenhum problema achado. 32 arquivos, 235 testes.

## Rodada 5 (2026-12-10 21:29) · códigos de fase hostis

- Achado:
  7. **Código de fase podia travar a aba** (`editor/tools.ts`): o código SKS1 é comprimido, e um
     código de poucos KB pode descomprimir em dezenas de MB (bomba de compressão). O leitor
     descomprimia tudo na memória antes de conferir. Corrigido: a leitura para em 1 MB (as fases do
     jogo têm menos de 30 KB) e o código é recusado.
- Testes novos em `editor/tools.test.ts`: bomba de 64 MB recusada; base64 quebrado, código vazio e
  JSON que não é fase recusados. 32 arquivos, 237 testes.

## Rodada 6 (2026-12-10 21:31) · dados guardados no navegador e idiomas

- `src/test/locales.test.ts`: nos 11 dicionários, toda tradução tem os mesmos espaços {0}, {1}...
  do texto de origem, nenhuma está vazia e as quebras de linha das pontas batem. Nada achado.
  (Os 3 textos antigos do Goblin Pirata em `strings.json` ficam: a numeração das traduções depende
  da posição de cada texto.)
- Achados (mesmo tipo do achado 2, em outros arquivos guardados):
  8. **Recorde do contra-relógio estragado quebrava o fim da fase** (`game/timetrial.ts`): um
     recorde `null` ou um número no lugar do objeto fazia o fim da fase dar erro ao gravar o tempo.
     Corrigido: ao ler, só fica recorde com tempo numérico; fantasma só se for lista.
  9. **Mapa de mortes com lista estragada quebrava ao morrer** (`game/deathmap.ts`). Corrigido do
     mesmo jeito.
  10. **Configurações e desafio do dia com tipo errado** (`game/settings.ts`, `game/daily.ts`): uma
      tabela de teclas `null` quebrava os controles; tentativas guardadas como texto viravam "31".
      Corrigido: cada opção só vale com o tipo certo, senão volta ao padrão.
- 34 arquivos, 255 testes; `tsc` limpo.

## Rodada 7 (2026-12-10 21:32) · camadas do editor e teclas trocadas

- `src/editor/store.test.ts`: rascunho vale por cima do publicado; apagar o rascunho volta ao
  publicado e depois ao original (chão e começo inclusive); rascunho null volta ao original;
  rascunhos e arquivo publicado estragados no navegador não quebram. Nada achado.
- Achado:
  11. **Tecla trocada estragada quebrava os controles** (`game/remap.ts`): uma troca guardada que
      não é lista de teclas (por exemplo `jump: 5`) entrava no mapa de teclas e quebrava a leitura
      do teclado e a tela de trocar teclas. Corrigido: só entra troca que é lista de códigos.
- 35 arquivos, 259 testes.

## Rodada 8 (2026-12-10 21:37) · mensagens da partida online vindas do outro lado

- O outro computador pode estar numa versão diferente ou com defeito. Testado o que acontece quando
  chegam mensagens de controle e pacotes do jogo com números absurdos ou no formato errado.
- Achados:
  12. **Pacote do jogo com confirmação absurda congelava a partida** (`net/lockstep.ts`): um pacote
      dizendo que confirmou o quadro 10^12 fazia um laço de 10^12 voltas (o jogo para de responder)
      e depois deixava de mandar os próprios comandos. Comandos muito à frente enchiam a memória, e
      um quadro absurdo estragava o ritmo combinado até o fim da partida. Corrigido: o pacote só
      vale se os números estiverem no alcance possível do outro lado; o laço vai só até o quadro
      atual. Pacote bom não muda em nada (os testes de propriedade com 300 redes continuam passando).
  13. **'start' estragado do outro lado** (`net/match.ts`, `net/online.ts`): atraso 0 ou fracionado,
      fase que não existe nesta versão ou um 'start' recebido por quem criou a sala começavam uma
      partida quebrada. JSON `null` derrubava a leitura das mensagens. Corrigido: só quem entrou
      aceita 'start', com fase inteira e atraso de 1 a 20; fase que este jogo não tem para o modo
      versus faz sair da sala (o amigo recebe o aviso de saída) em vez de abrir uma cena quebrada.
- 35 arquivos, 267 testes; `tsc` limpo.

## Rodada 9 (2026-12-10 21:45) · conquistas e dungeon guardada

- `src/test/achievements.test.ts`: ids únicos e no formato da Steam, lista da Steam em dia, cada
  conquista ganha pelo que diz e avisada uma vez só.
- Achados:
  14. **Duas conquistas com o mesmo id `chosen`** (`game/achievements.ts`): "O Escolhido" (terminar
      o prólogo) e "Os Nomes de Volta" (final secreto) usavam o mesmo id. Quem terminava o prólogo
      via as duas como ganhas no Diário, e o final secreto nunca avisava nem chegava à Steam.
      Corrigido: a do final secreto agora é `freechosen`; quem já tem o final secreto no save ganha
      a conquista na próxima conferência. `desktop/achievements.csv` refeito (31 conquistas).
      **No painel do Steamworks falta cadastrar `ACH_FREECHOSEN`.**
  15. **Run da dungeon guardada estragada quebrava o mapa ao voltar** (`game/dungeon.ts`): só se
      conferia se havia lista de salas. Corrigido: `saneRun` confere salas, sala atual, visitadas,
      corações, ouro e o resto; run estragada é descartada. Toda run nova de todas as áreas passa.
- 36 arquivos, 273 testes; `tsc` limpo.

## Rodada 10 (2026-12-10 21:55) · idiomas na hora do jogo

- Varredura estática dos textos do jogo (fora o editor e os testes) contra os 11 dicionários: 90
  textos ficam sem tradução em todos, e todos de propósito (nomes de teclas, rótulos dos botões já
  escritos em cada idioma, créditos, consultas de CSS). O pt-PT só guarda o que muda.
- `src/test/i18n-runtime.test.ts`: liga o inglês de verdade e traduz frases montadas do jogo; todo
  molde do dicionário inglês, preenchido com números, sai em inglês. Moldes que ganharam pedaços no
  fim (barra do mapa com Novo Jogo+) continuam traduzidos.
- `src/test/integrity.test.ts`: ids únicos também em aprimoramentos, habilidades, variantes,
  ferreiro, áreas e mundos do final. Nada achado.
- Achado:
  16. **Linha "A Bolsa Costurada guardou" ficava em português** (`i18n/index.ts`): no fim de uma
      dungeon perdida, em qualquer idioma, essa linha não era traduzida. A tradução existe, mas a
      chave começa com quebra de linha, e dentro de outro molde a quebra fica de fora. Corrigido:
      chaves com espaço ou quebra nas pontas também valem sem elas (vale para todas as chaves assim).
- 37 arquivos, 279 testes; `tsc` e `npm run build` limpos.

## Rodada 11 (2026-12-11 17:23) · save sob uso sorteado

- `src/test/progress.fuzz.test.ts`: 5 sementes x 3000 ações sorteadas do jogo (concluir fase,
  ouro, XP, presentes, segredos, acordo, final, conquistas, ferreiro, Novo Jogo+, trocar, apagar e
  criar save, ligar e desligar o modo livre). Depois de cada ação o save continua coerente (ouro e
  XP válidos, fases sem repetir e na lista certa, conquistas sem repetir), e nada feito no modo
  livre muda um save gravado.
- Achados:
  17. **Save 1 apagado voltava do save antigo** (`game/progress.ts`): quem tinha jogado antes dos
      saves por slot e apagava o save 1 via o progresso antigo reaparecer na hora. Corrigido: a
      cópia do save antigo acontece uma vez só (marca `skullshift.migrated.v1`, gravada só depois
      de o save 1 ficar gravado).
  18. **Concluir fase com índice fora da lista quebrava** (`completeLevel`): agora é ignorado. Hoje
      nenhuma tela chama assim; o teste sorteado achou.
- 38 arquivos, 285 testes; `tsc` limpo.

## Rodada 12 (2026-12-11 17:26) · habilidades na ordem das áreas

- `src/test/abilitygate.test.ts`: para cada habilidade, joga o modo história inteiro sem nunca
  concluir a fase que a libera e vê quais fases que precisam dela (pedras de ouro: Martelo; árvores:
  Machado; chave: Mãos de Osso) ficam abertas mesmo assim.
- Achado:
  19. **Veio de Ouro sem o Martelo** (`game/areas.ts`, `scenes/GameScene.ts`): as Minas e a Forja
      abrem juntas depois da Pradaria. Quem fazia as Minas primeiro chegava ao Veio de Ouro (pedras
      de ouro de 2 blocos entre a chave e a porta) sem o Martelo, que só vem na Perseguição, na
      Forja, e sem nenhum aviso. Corrigido: a fase que pede uma habilidade ainda não liberada a
      recebe emprestada só nela, e logo depois do nome da fase aparece o nome e o "como usar" da
      habilidade (textos que já existem em todos os idiomas). O teste confere que, hoje, só o Veio
      de Ouro cai nesse caso.
- 39 arquivos, 291 testes; `tsc` limpo; build ok.

## Rodada 13 (2026-12-11 17:27) · verificador do editor, regra por regra (N1) e tamanho do build (N0)

- `src/editor/check.test.ts`: uma fase pequena montada à mão para cada regra do verificador (fim
  alcançável, plataforma fora de alcance, início em buraco, inimigo e enfeite em buraco, item
  enterrado, quebra-cabeça sem chave ou porta, porta da casa assombrada para lugar nenhum, cenário
  sem inimigos numa fase de limpar, elementos repetidos, excesso de inimigos, ordem erro, aviso,
  dica) e os limites do pulo (parede de 3 blocos sim, de 4 não; vão de 4 sim, de 10 não). Tudo bate
  com o jogo; nenhum problema novo.
- Placas de pressão e portões existem no código do quebra-cabeça, mas nenhuma fase usa e o editor
  não cria: nada a conferir.
- Tamanho do build (para comparar nas próximas rodadas): `phaser` 885,8 kB (233,9 kB gzip),
  `index` 660,3 kB (224,6 kB), `GameScene` 282,1 kB (89,5 kB), `editor` 73,9 kB (25,6 kB),
  `UIScene` 34,4 kB (12,0 kB); pasta `dist` 6,7 MB; `sw.js` gerado.
- 40 arquivos, 306 testes; `tsc` limpo.

## Rodada 14 (2026-12-11 17:29) · conquistas e o que as libera

- Para cada conquista, procurei onde o jogo grava o que ela confere (medalhas, rachaduras,
  memórias, contadores). Todas têm quem grave.
- Achado:
  20. **Memória de um selo podia sumir para sempre** (`scenes/WorldScene.ts`, `game/areas.ts`): a
      memória aparecia só na volta ao mapa logo depois de vencer o rei, e era escolhida pelo número
      de selos quebrados. Se o jogo fechava antes (na tela de vitória ou no escurecer), essa memória
      nunca mais vinha: o selo seguinte já trazia a memória seguinte. Sem todas as memórias, a
      conquista "Meu Nome" e o final secreto ficavam impossíveis. Corrigido: vem sempre a primeira
      memória ganha e ainda não vista, e o mapa do mundo, ao abrir, mostra a que ficou para trás.
      Teste em `src/test/progression.test.ts`.
- Melhoria do mesmo tipo: o final (livre ou secreto) era gravado só na última fala do epílogo.
  Quem fechava o jogo no meio dele voltava com o Xamã vencido, mas sem final: o mundo não ficava
  livre e era preciso lutar de novo. Agora o final é gravado quando o epílogo começa
  (`scenes/StoryScene.ts`).
- 40 arquivos, 309 testes; `tsc` limpo; build ok.

## Rodada 15 (2026-12-11 17:32) · textos montados, em todos os idiomas

- Varredura de todo texto montado com `${...}` no código do jogo (fora do editor): preenchido com
  números e passado pelo tradutor em inglês, nenhum sai com português. A única sobra é um texto
  com outro texto dentro (`LoadingScene`), conferido à mão para as 11 áreas.
- `src/test/i18n-village.test.ts`: os resultados da Arena do Mestre Rufo e da Corrida do Goblin
  (vitória, derrota e recompensa reduzida) nos 10 idiomas além do português, sem sobrar português
  e, fora do inglês, sem cair no inglês de reserva. Os textos estão todos traduzidos.
- Ajuste no tradutor (`i18n/index.ts`), que não muda nada para o jogador (trocar de idioma recarrega
  a página), mas fazia os testes de vários idiomas passarem sem conferir nada: o tradutor guardava
  as traduções do idioma anterior e, depois de carregar o inglês, as chaves aparadas da rodada 10
  ficavam grudadas no dicionário inglês e venciam as de outros idiomas. Agora o carregamento limpa
  o que guardou e não mexe no dicionário original.
- Com o tradutor limpo, o teste "todo molde pega o texto montado" (rodada 10, só inglês) passou a
  rodar nos outros 10 idiomas: todos os moldes batem.
- 41 arquivos, 330 testes; `tsc` limpo.

## Rodada 16 (2026-12-11 17:34) · versus em série e nome do outro jogador

- Série do versus (`game/series.ts`) e o fim de rodada no `GameScene`: a rodada só termina com um
  vencedor de verdade (0 ou 1), então o placar nunca ganha posição estranha. Sem problema.
- Achado:
  21. **Nome do outro jogador sem limpeza** (`net/match.ts`): o nome que chega na partida online
      era só cortado em 24 letras. Aqui os nomes têm no máximo 12 (nome temporário e o da Steam), e
      um nome com quebra de linha ou caractere invisível entrava no placar como veio. Agora fica
      igual aos daqui: uma linha só, sem invisíveis, até 12 letras (emoji não é cortado ao meio).
- 41 arquivos, 331 testes; `tsc` limpo.

## Rodada 17 (2026-12-11 17:42) · testes de mutação

- Para ver se os testes de fato pegam erro, estraguei de propósito uma linha de cada vez nas
  regras do jogo e rodei a bateria inteira (uma "mutação" por vez, desfeita logo depois). Foram 16
  mutações: área liberada sem a Maré, curva de XP, sequência do desafio diário, prêmio reduzido nos
  jogos da vila, melhor de N no versus, compra na loja e no ferreiro, ritmo e espera do lockstep,
  câmera lenta do replay, medalhas do contra-relógio, alargar plataformas de escada e habilidades
  emprestadas.
- 11 foram pegas pelos testes que já existiam. 5 passavam sem nenhum teste falhar, e agora cada uma
  tem o seu teste (as 16 são pegas):
  - comprar o mesmo aprimoramento duas vezes na loja da ovelha;
  - ferreiro aceitando a compra com 1 de ouro a menos;
  - bits a mais num comando vindo do outro jogador chegando ao jogo;
  - plataforma da escada alargando até encostar na vizinha;
  - a fase com árvores pedindo o machado (`levelNeeds`).
- O código do jogo estava certo nos 5 casos: faltava só o teste que garante que continue certo.
- 41 arquivos, 336 testes; `tsc` limpo.

## Rodada 18 (2026-12-11 17:44) · mais mutações: áreas, teclas, verificador do editor

- Mais 12 mutações, agora nas regras das áreas, nos nomes de tecla, no desafio diário, no
  verificador do editor e nos ajustes de tremor e volume. 2 foram pegas; 10 passavam.
- 6 das 10 mostravam regra sem teste, e cada uma ganhou o seu (todas pegas agora):
  - área sem fase contando como limpa (e como selo quebrado);
  - modo livre deixando de liberar todas as fases;
  - a ilha central perdendo o lugar de mais difícil (nível sugerido da masmorra);
  - tecla 9 do teclado numérico com nome errado (pontas de cada faixa de teclas);
  - escalar subindo de longe demais no verificador do editor;
  - vento levando a qualquer altura no verificador (ele sobe até 5 blocos).
- As outras 4 não mudam nada que se veja: contar 0 como 0 no desafio diário, tremor zero e som
  com volume zero (dá no mesmo que não tocar) e plataformas depois do fim da fase (não existem
  numa fase feita no editor). Ficaram sem teste.
- O código do jogo estava certo em todas: faltava o teste.
- 41 arquivos, 341 testes; `tsc` limpo.

## Rodada 19 (2026-12-11 17:47) · mutações no online

- 10 mutações no código da partida online: comando empacotado, relógio de passo fixo, ritmo
  combinado, convite por link, entrada na sala e gravação na sala. 6 foram pegas.
- Achado:
  22. **Comando mexido deixava andar mais rápido** (`net/input.ts`): o movimento vai pela rede em
      4 bits, de -7 a 7. O valor -8 nunca sai do jogo, mas um pacote mexido com ele virava andar
      14% mais rápido para a esquerda (o jogo multiplica a velocidade pelo movimento). Os dois
      computadores calculavam o mesmo, então não dessincronizava, mas era vantagem para quem
      mexesse no pacote. Agora fica em -1. Teste: todos os 65.536 comandos possíveis dão
      movimento entre -1 e 1.
- Sem teste antes, com teste agora: código de sala com 6 letras no convite e o ritmo combinado
  esperando exatamente a cada 6 passos.
- 2 mutações não mudam nada (o limite de 8 passos no laço já vem do acúmulo, e a linha que tira o
  -0 nunca recebe -0).
- 41 arquivos, 343 testes; `tsc` limpo.

## Rodada 20 (2026-12-11 17:48) · configurações guardadas no navegador

- Mutações em conquistas, mapa de mortes e configurações. A leitura das configurações aceitava
  qualquer número de verdade em cada opção.
- Achado:
  23. **Configuração com número fora da faixa** (`game/settings.ts`): se o arquivo de
      configurações vier estragado ou de uma versão antiga, um número fora do que o menu deixa
      escolher entrava como veio. Brilho 0 deixa a tela toda preta, e aí não dá para chegar ao
      menu para consertar; velocidade de texto 9 cai na velocidade padrão, mas o menu mostra uma
      opção vazia; melhor de 4 no versus terminava em 3 vitórias. Agora cada opção de número só
      vale com um valor que o menu deixa escolher (inteiro e dentro da faixa; versus melhor de 1,
      3 ou 5). Fora disso volta ao padrão, como já acontecia com o tipo errado.
- Testes: cada faixa com valores de fora e as pontas de dentro, e os padrões passando na própria
  limpeza.
- Das 7 mutações em conquistas e no mapa de mortes, 3 foram pegas. As 4 que passavam ganharam
  teste: Metade da Coroa com 4 reis em vez de 5, Cacos de Lembrança com 2 memórias em vez de 3, e
  no relatório do mapa de mortes a fase com mais mortes vindo primeiro mesmo quando morreu depois,
  e trechos empatados na ordem da fase.
- 41 arquivos, 347 testes; `tsc` limpo.

## Rodada 21 (2026-12-11 17:51) · tudo que o jogo guarda no navegador, de novo

- Revisão de cada coisa guardada no navegador e de como volta: saves (rodadas 1, 11 e 14),
  configurações (rodada 20), mapa de mortes, desafio diário, rascunhos do editor e recordes do
  contra-relógio. Só os recordes ainda aceitavam valor que o jogo nunca grava.
- Achado:
  24. **Recorde com tempo 0** (`game/timetrial.ts`): um recorde guardado estragado com tempo 0 ou
      negativo entrava, e aí nenhum tempo de verdade o batia (a fase mostrava "recorde 0.0s" para
      sempre, sem fantasma novo). Agora é descartado. O fantasma também só entra se cada amostra
      tiver posição em números e textura em texto; se não, fica o tempo sem o fantasma.
- 41 arquivos, 349 testes; `tsc` limpo.

## Rodada 22 (2026-12-11 17:53) · verificador do editor contra as fases do jogo

- As fases do jogo agora passam pelo verificador sem nenhum aviso, não só sem erro (teste novo em
  `integrity.test.ts`). Hoje são zero avisos em todas.
- Para ver se o verificador acha o que deve, pus uma plataforma impossível (14 blocos de altura,
  no ar) no começo de cada fase que ele confere. Ele achou em 67 de 72.
- Achado:
  25. **Escalar contava como subir até qualquer plataforma** (`editor/check.ts`): com a forma de
      aranha (que escala), o verificador dava como alcançável toda plataforma a até um tile de
      distância na horizontal, de qualquer altura, mesmo solta no ar. No jogo a aranha só escala
      parede. Agora escalar vale só para subir a parede de um chão mais alto; plataforma solta no
      ar tem de ser alcançada pulando. Com isso a plataforma impossível é achada nas 72 fases, e as
      fases do jogo continuam sem aviso.
- Teste novo: aranha sobe paredão de 8 blocos (sem ela, não dá), mas não chega a uma plataforma
  no ar a 9 blocos. Falha sem a correção.
- As fases de voo, mar, perseguição, casa assombrada e cogumelos continuam fora da conferência de
  alcance, como antes (não são de pulo comum).
- 41 arquivos, 351 testes; `tsc` limpo.

## Rodada 23 (2026-12-11 17:55) · build de produção e fusos horários

- Build de produção depois das rodadas 11 a 22: ok, tamanhos iguais aos da rodada 13 (index
  661,0 kB, GameScene 282,2 kB, editor 74,0 kB, UIScene 34,4 kB, phaser 885,8 kB; dist 6,7 MB).
  O `sw.js` lista todos os 22 arquivos de `dist/assets` para guardar offline, e todo arquivo que
  ele lista existe.
- A bateria inteira rodada em 5 fusos diferentes (São Paulo, Kiritimati +14, Pago Pago -11,
  Kolkata +5:30 e Lord Howe, que muda meia hora no horário de verão): 351 de 351 em todos.
- Teste novo no desafio do dia: vencer todos os dias de 2025 a 2027 nunca quebra a sequência,
  passando pelas mudanças de horário de verão. Rodado em 7 fusos (UTC, São Paulo, Nova York,
  Londres, Lord Howe, Apia e Santiago): passa em todos.
- Nenhum problema novo.
- 41 arquivos, 352 testes; `tsc` limpo.

## Rodada 24 (2026-12-11 17:56) · jogos da vila e contadores do dia

- A recompensa da arena, da corrida e do pega-ovelha cai 25% a cada partida no mesmo dia. Cada
  jogo guardava um contador por dia no save (`mg_arena_20261211` e assim por diante).
- Achado:
  26. **Save crescendo todo dia** (`game/villagegames.ts`): os contadores de dias passados nunca
      saíam. Quem joga todo dia ganhava até 3 contadores novos por dia no save, para sempre, sem
      uso nenhum depois do dia. Agora, ao contar uma partida, os contadores de outros dias saem
      (saves antigos se limpam na primeira partida). O resto das estatísticas não é tocado.
- O pega-ovelha (`MinigameScene`) tinha a própria cópia da regra do contador e da recompensa;
  agora usa a mesma dos outros dois jogos (mesmo resultado, um lugar só para mudar).
- `src/test/villagegames.test.ts`: recompensa 100%, 75%, 50%, 25% e para em 25%; no dia
  seguinte volta a 100%; um ano jogando todo dia deixa só os contadores de hoje; outros contadores
  intactos.
- 42 arquivos, 355 testes; `tsc` limpo.

## Rodada 25 (2026-12-11 17:57) · o que mais pode crescer no navegador

- Depois do achado 26, conferi cada coisa que o jogo guarda e se tem limite: rascunhos do editor
  (um por fase, e só entram no jogo depois de `saneEditable`), edições publicadas (um arquivo),
  mapa de mortes (limite por fase), recordes (25 fantasmas), desafio do dia (um estado), marcas de
  "já visto" e conquistas (nomes fixos: memórias, rachaduras, medalhas e formas, um por fase ou
  forma) e os contadores do save (só nomes fixos, fora os dos jogos da vila, já resolvidos).
- Um save com o jogo inteiro feito (todas as fases, masmorras, memórias, rachaduras, medalhas e
  conquistas) ocupa uns 5,9 KB.
- Nenhum problema novo.
- 42 arquivos, 355 testes.

## Rodada 26 (2026-12-11 18:01) · balanço das salas da masmorra

- 8 mutações nas contas das salas geradas da masmorra (dano, XP, força do golpe, armadura,
  inimigos por tela, chance dos dados, elite do guardião). Nenhuma era pega: a bateria conferia
  que toda sala é passável e que a chance fica entre 20% e 95%, mas não os números do balanço.
- Testes novos em `dungeon.test.ts` (5), com as contas do jeito que o jogo faz hoje:
  - sala 6 ou mais níveis acima: dano dobrado, XP 30% maior, golpe normal;
  - caveira 6 ou mais níveis acima: golpe mais forte, dano normal, metade do XP;
  - repetir a masmorra: 60% do XP;
  - Força do ferreiro tira uma camada de armadura, Sorte soma 4% nos dados;
  - até 5 inimigos por tela, e a última tela do guardião com 3 da elite.
- 7 das 8 são pegas agora. A que sobra (limite de 5 inimigos por tela) não muda nada hoje: a conta
  dá no máximo 5 na área mais difícil.
- O código estava certo; agora uma mudança no balanço aparece na bateria.
- 42 arquivos, 360 testes; `tsc` limpo.

## Rodada 27 (2026-12-11 18:03) · CPU do versus

- 8 mutações nas decisões da CPU. 3 eram pegas (morto não faz nada, tempo entre golpes, pegar
  item). As 5 que passavam ganharam teste em `cpu.test.ts`:
  - degrau mais alto à frente faz pular (chão plano ou descida, não);
  - o outro numa plataforma de cima não é briga: a CPU segue para o objetivo;
  - brigando, só corre quando o outro está longe;
  - colada no outro, às vezes para e espera;
  - parada no meio da briga não conta como presa (não sai pulando); sem briga, presa, pula.
- O código da CPU estava certo nos 5 casos. Nenhum problema novo.
- 42 arquivos, 365 testes; `tsc` limpo.

## Rodada 28 (2026-12-11 18:06) · tradutor, série do versus e segredos

- 8 mutações. Série do versus (vencedor e melhor jogador de cada linha) e alargar plataformas de
  escada: pegas. As 4 do tradutor passavam, porque a escolha do idioma na primeira abertura não
  tinha teste.
- `src/test/i18n-detect.test.ts` (novo): pelo idioma do aparelho (português de Angola vai para o
  do Brasil, português de Portugal fica, chinês de Taiwan vai para o simplificado, espanhol do
  México vai para o espanhol, suaíli vai para o inglês); o idioma escolhido antes vence o do
  aparelho e o do endereço (`?lang=`) vence os dois; idioma que não existe é ignorado; em japonês,
  fala entre aspas vira 「」. As 4 mutações agora são pegas.
- Nenhum problema novo.
- 43 arquivos, 368 testes; `tsc` limpo.

## Rodada 29 (2026-12-11 18:08) · nomes dos jogadores

- `game/names.ts` não tinha teste. Li a seleção de nome (padrão, Steam, temporário).
- Achado:
  27. **Emoji cortado ao meio no nome** (`game/names.ts`): o nome da Steam e o temporário eram
      cortados em 12 posições de texto, e um emoji ocupa 2. Um nome da Steam como
      "Caveira😀Muito Comprida" virava "Caveira😀Mui", mas com o emoji na posição 12 sobrava
      meio emoji (um quadradinho com "?"). O nome da Steam também podia trazer quebra de linha.
      Agora os três nomes (Steam, temporário e o do outro jogador online) passam pela mesma
      limpeza, `cleanName`: sem quebras nem invisíveis, 12 letras contando o emoji inteiro.
- `src/test/names.test.ts` (novo): limpeza, emoji inteiro, nome temporário vazio volta ao padrão,
  trocar de modo guarda o nome digitado, opção Steam só com conta e nome da Steam limpo.
- Um comentário fora do lugar em `net/match.ts` (o de `saneStart` estava em cima de outra
  função) voltou para a função certa.
- 44 arquivos, 373 testes; `tsc` limpo.

## Rodada 30 (2026-12-11 18:10) · avisos do aparelho

- `game/health.ts` (avisos de sem espaço, save bloqueado, arquivo que não baixou) não tinha teste.
- Achado:
  28. **Aviso de "sem espaço" no lugar errado** (`game/health.ts` e o script do `index.html`):
      qualquer erro cuja mensagem tivesse a palavra "storage" virava o aviso "Espaço insuficiente:
      o progresso NÃO está sendo salvo". Isso pegava erros comuns do código e, pior, o caso do
      Chrome com dados de sites bloqueados ("Failed to read the 'localStorage' property... Access
      is denied"), que é save bloqueado, não falta de espaço, e pede outra solução. E na
      gravação, "exceeded" sozinho também contava como falta de espaço ("Maximum call stack size
      exceeded"). Agora só "quota" é falta de espaço; acesso negado aos dados do site é "bloqueado";
      o resto não gera aviso. A mesma regra vale antes de o jogo abrir (script do `index.html`).
- `src/test/health.test.ts` (novo): falta de espaço pelo nome, código e mensagem; outras falhas
  viram "bloqueado"; erros soltos; o script do `index.html` usa a mesma regra; aviso de pouco
  espaço com o tamanho (e sem aviso com 4 GB livres); sem o script de avisos nada quebra.
- Build de produção ok; o script embutido do `index.html` continua válido.
- 45 arquivos, 380 testes; `tsc` limpo.

## Rodada 31 (2026-12-11 18:12) · nome da ação virando botão, em todos os idiomas

- Placas e falas dizem "segure ATACAR"; com um controle definido, `game/buttons.ts` troca o nome
  pelo botão ([X] no controle, [F] no teclado, [ATQ] na tela de toque). Não tinha teste. Passei
  todos os textos do jogo que citam uma ação, nos 12 idiomas, em 4 controles.
- Achados:
  29. **Colchete dobrado em japonês e chinês na tela de toque** (`game/buttons.ts`): "「ガード」"
      virava "[ガード]" e, na passada seguinte, "[[ガード]]" (o nome do botão de toque é a própria
      palavra). Agora a troca é numa passada só, e o que entrou não é trocado de novo.
  30. **Ação sem botão em 6 idiomas**: textos que usam outra forma da palavra ficavam com o nome
      da ação. Japonês: 9 dicas de "segure ATACAR" (fases de tiro) usavam 攻撃 sem as aspas 「」 de
      todas as outras; agora usam. Inglês: uma dica dizia PICK UP (as outras dizem GRAB). Espanhol
      DEFENDER, italiano DIFENDI, turco SAVUN, russo АТАКУ e ЗАЩИТУ, polonês GARDĘ: entraram na
      lista de palavras.
- `src/test/buttons.test.ts` (novo): cada texto real com ação mostra um botão e nunca "[[", em
  todos os idiomas e controles; colchete único em japonês e chinês; palavra colada em outra não
  troca; formas flexionadas. 4 dos testes falham sem a correção.
- Um comentário fora do lugar em `i18n/index.ts` voltou para a função certa.
- 46 arquivos, 396 testes; `tsc` limpo.

## Rodada 32 (2026-12-11 18:15) · dados das fases de chave, porta e casas assombradas

- Conferi as 30 fases de quebra-cabeça e as 8 casas assombradas: tudo dentro da fase; cada placa
  com o seu portão e cada portão com a sua placa; alavancas de cor com blocos; cada alavanca
  da casa com a sua ponte-fantasma; portas que levam a portas que existem, sem id repetido, e
  sempre uma saída; alavancas, ovelhas, placas, portões, caranguejos e árvores em cima de chão
  de verdade; pedras no chão ou em cima de outra pedra.
- Nada errado. Três fases bônus têm uma moita-mola na beira de um buraco (tela 2, tile 8): o
  pulo dela é a travessia, não mexi.
- As dicas da tela de carregamento também batem com o jogo (11 formas, R ou SELECT para a
  reserva, 3 presentes por fase de chave) e estão traduzidas nos 10 idiomas (o português de
  Portugal usa o do Brasil onde falta).
- `src/test/puzzledata.test.ts` (novo), com um teste que confere que ele mesmo acha um portão
  sem placa e uma pedra no ar.
- 47 arquivos, 436 testes; `tsc` limpo.

## Rodada 33 (2026-12-11 18:18) · botões de toque em 13 aparelhos

- A posição dos botões de toque saiu do desenho para uma função própria (`touchLayout` em
  `game/touch.ts`), para dar para medir sem abrir o jogo. Medi 13 telas (iPhone SE ao iPad Pro,
  Galaxy, Pixel, Fold, notebook, monitor), os 3 tamanhos de botão e todos os modos (1 jogador,
  versus, vila, minijogo, voo, voo com grito, mesa de 2 jogadores no mesmo celular).
- Achado:
  31. **Botões cortados ou por cima do jogo** (`game/touch.ts`): o tamanho do botão vem da largura
      da tela e a posição vem da altura do painel. Em tela em pé mais larga (iPad, Fold aberto,
      janela quase quadrada) o painel é baixo, e no voo o botão do grito saía pela borda de baixo
      (até 20 px cortados) e, no tamanho grande, o manche também. O botão ▲ da escada (aparece
      perto de escadas) entrava na faixa do jogo, em 1 jogador e nos dois lados da mesa. Agora
      cada botão é puxado para dentro do painel e, se encostar em outro, os dois diminuem um
      pouco. Num celular comum os botões continuam no mesmo lugar.
- `src/test/touchlayout.test.ts` (novo): nenhum botão fora da tela, fora do painel ou por cima
  de outro, ◀ sempre à esquerda de ▶, em todos os aparelhos, tamanhos e modos; sem a correção,
  10 dos 13 aparelhos falham.
- 48 arquivos, 450 testes; `tsc` limpo.

## Rodada 34 (2026-12-11 18:20) · jogo sem internet (service worker)

- `src/sw-template.js` (vira o `sw.js` no build) não tinha teste. Agora roda no Node com caches e
  rede de mentira: primeira visita, versão nova, internet caindo no meio, sem espaço, erro do
  servidor.
- Achados:
  32. **Versão incompleta no lugar da completa** (`sw-template.js`): se a internet caísse no meio
      da atualização, o arquivo que faltou era ignorado, a versão nova assumia e a anterior
      (completa) era apagada. Sem internet depois disso, o jogo não abria (a página nova pede um
      arquivo que não foi guardado). Agora a versão nova só assume se baixou tudo; senão a
      anterior continua, e o navegador tenta de novo na próxima visita. Falta de espaço continua
      como antes (avisa e segue com o que coube).
  33. **Página de erro guardada como o jogo** (`sw-template.js`): toda resposta de navegação era
      guardada como a cópia sem internet, até um erro 500 do servidor ou a página 404 de um
      endereço errado. Depois disso, sem internet, aparecia a página de erro. Agora só uma página
      boa é guardada.
- `src/test/sw.test.ts` (novo): 5 casos; os 2 dos achados falham sem a correção. O build gera o
  `sw.js` normalmente.
- Comentário fora do lugar em `config.ts` corrigido.
- 49 arquivos, 455 testes; `tsc` limpo.

## Rodada 35 (2026-12-11 18:21) · versão de computador (Electron)

- Li `desktop/main.cjs`, `preload.cjs` e `copy-game.cjs`. Não dá para abrir o Electron aqui;
  conferi com `node --check` e com a regra de caminho isolada.
- A lista de conquistas para o Steamworks (`desktop/achievements.csv`) está em dia: rodei de novo
  `scripts/steam-achievements.cjs` e saiu igual (31 conquistas, com `ACH_FREECHOSEN`).
- Melhorias, sem problema visto em uso:
  - o servidor interno `app://` só entrega arquivos de dentro de `game/`; antes, uma pasta vizinha
    com o nome começando igual (`game-velho/`) também passava. Hoje não existe pasta assim no
    pacote, então é só prevenção;
  - trocar a resolução da janela ignora tamanho inválido ou menor que 640x360 (um tamanho
    inválido derrubaria o processo principal).
- 49 arquivos, 455 testes; `tsc` limpo.

## Rodada 36 (2026-12-11 18:23) · regras do Firebase (online)

- `firebase/database.rules.json` contra o código da sala (`net/room.ts`): o alfabeto do código é
  o mesmo (31 letras, sem 0, O, 1, I, L), cada campo da sala tem regra, campo a mais é recusado,
  e a versão do jogo cabe no limite de 40 letras. Tudo certo.
- `src/test/firebaserules.test.ts` (novo), para as duas partes não se separarem.
- Observação, sem mudança (não dá para testar regras do Firebase aqui, o emulador precisa de
  download): enquanto ninguém entrou na sala, qualquer pessoa logada que acerte o código de 5
  letras pode escrever na sala inteira, inclusive apagar. Acertar um código ao acaso é difícil
  (31⁵, quase 29 milhões), então o risco é baixo. Para fechar de vez, o jeito é a entrada do
  convidado escrever só o campo `guest` (regra própria nele) em vez da sala toda; isso muda o
  `joinRoom` e as regras juntos, e vale testar no emulador antes de publicar.
- 50 arquivos, 458 testes; `tsc` limpo.

## Rodada 37 (2026-12-11 18:26) · gestos e mouse (`game/gesture.ts`)

- O modo "Gestos/Mouse" não tinha teste. Agora roda no Node com ponteiros de mentira (dedos e
  mouse), quadro a quadro: toque, arrasto, deslizada para cima, segurar, segundo dedo.
- Achados:
  34. **Toque do trackpad não atacava** (`gesture.ts`): o jogo só via o botão apertado se ele
      ainda estivesse apertado no quadro seguinte. O "tocar para clicar" do trackpad (e um toque
      muito rápido na tela) aperta e solta em poucos milissegundos, entre dois quadros, e o
      ataque se perdia. Agora um toque curto e parado que começou e acabou entre dois quadros
      também ataca. Não conta clique direito, toque arrastado, toque em botão da interface nem
      clique feito com o jogo parado (menu, pausa).
  35. **Defender em cima de um item transformava** (`gesture.ts`): com o primeiro dedo parado e
      o segundo na tela para defender (ou o botão direito do mouse), depois de 0,4 s o jogo
      entendia "segurar para pegar" e o personagem pegava o item do chão ou batia na porta.
      Agora, enquanto defende, segurar não pega; vale até soltar o primeiro dedo.
- `src/test/gesture.test.ts` (novo): 11 casos; 4 falham sem a correção.
- 51 arquivos, 469 testes; `tsc` limpo.

## Fim da bateria (2026-12-11 20:40)

- 38 rodadas (0 a 37), 35 achados, todos corrigidos com teste que falha sem a correção.
- Ao final: 51 arquivos, 469 testes; `tsc` limpo; build do Vite ok.
- Não deu para fazer aqui: testes com navegador (o Chromium não pôde ser baixado nesta máquina)
  e regras do Firebase no emulador (também precisa de download).
- Pendências para quem tem acesso estão no fim da seção "Bateria de testes de 24h" do
  `HANDOFF.md`.

## Rodada 38 (2026-12-11 21:02) · textos para tradução e escadas

Caio pediu mais testes depois do fim da bateria; as rodadas seguem daqui.

- Rodei o extrator de textos (`scripts/i18n/extract.py`) numa cópia para ver o que entraria de
  novo na lista de tradução. Todo texto que aparece no jogo já tem tradução nos 11 idiomas
  (inclusive o navio do Rei Tubarão e o Goblin Marujo, e os textos montados da dungeon e do mapa
  do mundo, que o teste de moldes já cobre).
- Achado:
  36. **Extrator mandaria 940 textos à toa para tradução** (`scripts/i18n/extract.py`): ele lia
      também os arquivos de teste (cerca de 600 frases) e o editor de fases (cerca de 300), que é
      só em português de propósito. Na próxima vez que alguém rodasse o extrator, essas frases
      entrariam em `strings.json` e iriam para os tradutores. Agora ele pula `src/test/`,
      `*.test.ts` e `src/editor/`: de 988 textos novos, sobram 48, quase todos nomes de tecla e
      palavras internas que o filtro já deixa como estão. `strings.json` não mudou.
- Escadas (`game/climb.ts`): li o código de subir, descer, sair no alto e pular da escada.
  Só existe um jogador nas fases que têm escada, então o estado único da escada está certo.
  Nada a corrigir.
- 51 arquivos, 469 testes; `tsc` limpo.

## Rodada 39 (2026-12-11 21:13) · erros plantados nos testes das correções de hoje

- Mesmo método das rodadas 17 a 28, agora automático (um script troca um operador por vez:
  `<` por `<=`, `===` por `!==`, `&&` por `||`, `max` por `min`, e roda o teste do arquivo),
  aplicado aos arquivos corrigidos nas rodadas 29 a 37. Trocas só de limite (`<` por `<=`) não
  contam: não mudam o jogo de forma que um teste consiga ver.
- Antes / depois (erros que passavam sem nenhum teste falhar):
  - `game/gesture.ts`: 31 → 7 (o que sobrou é desenho do manche e casos que o Phaser não
    produz). Testes novos: andar, pique, agachar, "para cima", subida lenta não pula, arrastar e
    voltar não ataca, dedo que encostou e continua na tela, botão do meio, deslizada depois de
    descer o dedo.
  - `game/buttons.ts`: 3 → 0. Teste novo: botão trocado pelo jogador aparece no texto (controle
    1 e 2, teclado, toque).
  - `sw-template.js`: 5 → 0. Testes novos: ativar apaga só versões antigas do jogo (cache de
    outro app no mesmo site fica), falta de espaço reconhecida pela mensagem, pedidos que não
    são GET ou de outro site passam direto, página nova vista com internet vira a cópia sem
    internet, `index.html` como reserva, e nunca copiar arquivo de cache de outro app.
  - `game/names.ts` e `game/health.ts`: os que sobram são da janela de nome e dos avisos na
    tela (precisam de navegador).
  - `game/touch.ts`: o posicionamento (Rodada 33) não deixa nenhum vivo; a leitura dos botões
    de toque (dedo no botão, manche, aperto) não tem teste. Fica para a Rodada 40.
- Nenhum erro novo no jogo nesta rodada; só testes.
- 51 arquivos, 481 testes; `tsc` limpo.

## Rodada 40 (2026-12-11 21:20) · leitura dos botões de toque (`game/touch.ts`)

- `src/test/touchread.test.ts` (novo, 12 casos): o `TouchPad` de verdade com dedos de mentira
  (eventos `touchstart`/`touchmove`/`touchend` com a lista de dedos, como o navegador manda).
  Confere: "apertou" só no primeiro quadro; vários dedos ao mesmo tempo; dedo na área de dois
  botões aperta só o mais perto; dedo longe não aperta nada; ▲ escondido não conta; "soltar"
  perdido se corrige no toque seguinte; sair do app solta tudo; menu aberto não aperta; mouse
  só antes do primeiro toque; manche de voo nas 8 direções e com o dedo escorregando para fora;
  no versus, o dedo no botão do outro não aperta o meu; e os botões de cada modo (história,
  versus, voo com e sem grito, vila e minijogos), deitado e em pé.
- Erros plantados em `touch.ts`: a leitura dos dedos ficou sem nenhum vivo. Os que sobram são de
  desenho (texto e cor dos botões), que precisam de navegador.
- Observação, sem mudança: entre ◀ e ▶ (deitado) há uma faixa de uns 20 px que não aperta
  nenhum dos dois. Passando o dedo de um para o outro, o personagem para por um instante.
  É o desenho atual e não atrapalha a virada; se incomodar em teste no celular, dá para fazer
  os dois dividirem a faixa ao meio.
- Nenhum erro no jogo nesta rodada.
- 52 arquivos, 493 testes; `tsc` limpo.

## Rodada 41 (2026-12-11 21:24) · teclado, controle físico e trocar botões

- `src/test/controls.test.ts` (novo, 19 casos): o `PlayerController` de verdade com teclas e
  controles de mentira (códigos de tecla reais do navegador). Confere: direções e anular;
  "apertou" só no primeiro quadro e "segurando" depois; W pula e sobe, espaço só pula; as duas
  metades do teclado no versus não se misturam; pique com toque duplo (rápido, devagar,
  direções diferentes, só segurar) e com Shift; opção de toque duplo desligada; tecla e botão
  trocados nas configurações; troca estragada não tira as teclas padrão; zona morta do
  analógico; direcional para cima pula e sobe; controle sem analógico; controle 2 lê o
  segundo conectado e pula o desconectado; quem joga sozinho usa o controle se houver; botões
  de toque e tela girando.
- Erros plantados em `controls.ts`: 13 vivos → só os de limite exato (0,4 / 0,5 / 0,6 do
  analógico, 300 ms) e a leitura de gestos (já coberta em `gesture.test.ts`).
- **Achado 37 (corrigido):** em Configurações → Trocar botões, o teclado da história usa W e ↑
  para pular e também para subir escada. Pôr Pular no W tirava o W de Subir (o W parava de
  subir escada), e pôr Subir no espaço tirava o espaço de Pular. A troca tratava o W dividido
  como conflito. Agora Pular e Subir podem dividir tecla; outra ação que pega o W ainda tira o W
  das duas. Teste novo em `remap.test.ts` (falha sem a correção).
- 53 arquivos, 513 testes; `tsc` limpo.

## Rodada 42 (2026-12-11 21:33) · IA dos inimigos e escadas

- `src/test/ai.test.ts` (novo, 16 casos): a `EnemyAI` de verdade com lutadores de mentira e
  sorteios controlados. Confere: sem alvo ou alvo morto fica parado; jogador longe ou bem mais
  alto não é perseguido; tempo de reação ao avistar; anda até o jogador e golpeia; não golpeia
  no meio do próprio golpe; não anda para buraco nem degrau; colado no jogador recua um passo a
  cada 0,8 s (não todo quadro), e não recua sem chão atrás; quem arremessa recua, se aproxima e
  arremessa parado, e não arremessa em outra altura; defende o golpe do jogador uma vez por
  golpe e só ao alcance (arremesso de longe conta); investida do Tubarão-Martelo; Lagarto de
  Areia enterrado sai pulando e volta para a areia depois de 3,5 s longe; nadando segue o
  jogador para cima e para baixo.
- `src/test/climb.test.ts` (novo, 14 casos): escadas com uma caveira de mentira. Confere: ▲ no
  pé e ▼ no alto; morto ou escada bloqueada não agarra; pular perto não agarra; andar no meio
  não solta; chegar no alto passa em arco para a plataforma do lado certo, ou dá impulso para
  cima se não há plataforma; ▼ do alto desce até o pé e solta; andar no pé solta; pular solta
  com impulso, também segurando ▲ no meio; morrer agarrado solta; agachar no pé não agarra;
  longe ou no meio do passo em arco não agarra; animação parada quando a caveira para.
- Erros plantados: `ai.ts` e `climb.ts` só com vivos de limite exato e de desenho (monte de
  areia, seta ▲/▼). O script de erros plantados agora conta como morto o erro que trava os
  testes (laço sem fim), em vez de parar.
- Observação, sem mudança: inimigo longe (mais de 520 px) só se vira para a esquerda quando
  está virado para a direita; virado para a esquerda, fica assim. Como os inimigos só agem na
  tela do jogador, isso quase não aparece. Fica anotado caso algum inimigo apareça de costas.
- Nenhum erro no jogo nesta rodada.
- 55 arquivos, 543 testes; `tsc` limpo.

## Rodada 43 (2026-12-11 21:38) · Fuga da Forja e renascer

- `src/test/escape.test.ts` (novo, 19 casos): a `EscapeSystem` de verdade com cena e caveira de
  mentira. Onda: espera a largada, não anda pausada, nunca fica longe demais, ritmo medido
  (corre ~200 px/s, cresce quase parada com o aviso "A ONDA ESTÁ CRESCENDO!" uma vez, dispara a
  ~310 px/s, volta a correr), pega quem ficou para trás, não pega quem está renascendo, e recua
  para trás do checkpoint (com o chão de volta) quando a caveira renasce. Tirolesas: agarra no
  ar perto do começo; parada no chão só agarra apertando pular; longe do começo não agarra;
  presa por outra coisa não agarra; corda da direita para a esquerda vira a caveira; chega ao
  fim e segue com o embalo; pular no meio solta mais alto; velocidade com limite. Meteoros: caem
  à frente com aviso, queimam quem está embaixo, não queimam quem pisca, somem no chão, e não
  caem antes da largada nem com a caveira na tirolesa.
- **Achado 38 (corrigido):** quem morria agarrado (na tirolesa da Fuga da Forja, pego pela onda
  ou por um meteoro, ou na escada) renascia ainda marcado como agarrado: parado no ar, sem
  poder pegar outra tirolesa (a fase travava no primeiro lago de lava) e sem cair. O renascer
  (`Fighter.respawn`) não soltava a caveira. Agora solta. Testes novos em `respawn.test.ts` e no
  caso "morrer na corda e renascer" de `escape.test.ts` (os dois falham sem a correção).
- Erros plantados em `escape.ts`: 34 vivos → só limite exato e desenho (tremor da tela, tamanho
  da onda).
- 57 arquivos, 563 testes; `tsc` limpo.

## Rodada 44 (2026-12-11 21:42) · perigos do campo (`game/field.ts`)

- `src/test/field.test.ts` (novo, 16 casos): a `FieldSystem` de verdade com cena e caveira de
  mentira. Pedras do teto: poeira 0,7 s antes, cai no ponto, acerta quem está embaixo, não mata
  quem pisca, some no chão, não cai com o jogador em outra tela. Rochas que rolam: nascem 1,2 s
  depois da largada, rolam no chão na direção certa, matam ao encostar, quebram com um golpe,
  passam por quem pisca ou está em outra altura, caem no buraco. Gêiseres: borbulham 0,8 s
  antes, a coluna mata só em cima dela e não quem pula alto, intervalo entre erupções, atraso
  que desencontra dois gêiseres. Manada: aviso 1,8 s antes, 6 bois, atropela no chão baixo,
  passa por baixo de quem está no alto, sai da tela. Cogumelos: quicam quem cai em cima; não
  quicam subindo, ao lado, alto demais, preso ou morto.
- **Achado 39 (corrigido):** pedras do teto e rochas que rolam só contam o tempo na tela do
  jogador. Ao chegar numa tela nova (com o relógio delas vencido há muito tempo), as pedras do
  teto caíam todas no mesmo quadro, sem a poeira de aviso, e depois seguiam caindo juntas (o
  "uma depois da outra" da fase se perdia). A primeira rocha rolando também nascia no instante
  da chegada. Agora, fora da tela, as pedras esperam: ao chegar, a primeira ainda tem o aviso
  inteiro e o ritmo da fase continua; a primeira rocha demora 1,2 s, como na largada. Dois
  testes novos falham sem a correção.
- Erros plantados em `field.ts`: os que sobram são de limite exato e de desenho.
- 58 arquivos, 579 testes; `tsc` limpo.
