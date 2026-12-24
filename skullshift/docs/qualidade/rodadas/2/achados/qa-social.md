# Achados — qa-social (rodada 2)

Lentes: **PENS (relação)** e **Expressão** (GDD §6, item 5: Expressão na Oficina, Companheirismo no Versus).
Fontes: pacote `validacao/qualidade/rodada-2/` (28 capturas, `dados.json`, `sensacao.json`; não há `robos/` nem `erros.txt`
nesta coleta) e código em `src/`.

Contexto: a rodada 1 corrigiu, no meu escopo, só a quebra do "Como jogar" sem controles (R1-11), e isso está confirmado:
`capturas/telas/howto_paisagem.jpg` e `howto_retrato.jpg` mostram as duas predefinições de teclado e as dicas do Versus.
As telas do online agora saíram certas (`online_paisagem.jpg`, `online_retrato.jpg`). Nenhum achado SOC da rodada 1 foi
mexido (SOC-01 e SOC-02 estavam no backlog S2). Repito aqui só os que ganharam evidência nova ou continuam sendo os mais
importantes. Os outros continuam abertos e vão listados no fim, sem repetir o texto. Achados novos: SOC-13 a SOC-16.

### SOC-01 — Online: a tela inicial convida a criar sala, mas o modo não está ligado (confirmado pela captura)
- Lente: PENS (relação) / Heurísticas PLAY (usabilidade)   Camada MDA: dinâmica
- Gravidade: S2   Alcance: modo Online inteiro (menu → sala)   Custo estimado: P
- Evidência: **nova**: `capturas/telas/online_paisagem.jpg` e `online_retrato.jpg` mostram "CRIAR SALA" em amarelo, "ENTRAR COM
  CÓDIGO" e nenhum aviso. O código não mudou: `src/net/firebase.ts:6` (`onlineConfigured()` falso porque `FIREBASE_CONFIG = null`),
  `src/scenes/OnlineScene.ts:134` (só lança `not-configured` depois do clique ou do código completo), mensagem em `OnlineScene.ts:315`,
  menu com "ONLINE · com um amigo" em `src/scenes/MenuScene.ts:23`.
- Por quê: os dois amigos combinam, um passa o código e só aí descobrem que o modo não existe. Fere o Companheirismo (GDD §6.5)
  e a confiança no menu.
- Proposta: em `OnlineScene.home()` (`:119-127`), quando `!onlineConfigured()` e sem `?online=local`, trocar o subtítulo por
  "O online ainda não foi ligado nesta versão do jogo." em `#ffb3a8` e desligar CRIAR/ENTRAR (cinza, sem ação). No menu, "(em breve)"
  ao lado do nome.   Dono sugerido: dinamica

### SOC-02 — Poderes do Duelo: o controle 1 mexe na coluna do Player 1 mesmo quando ele é do Player 2 (continua)
- Lente: PENS (relação, justiça) / PLAY (controle)   Camada MDA: mecânica
- Gravidade: S2   Alcance: tela `loadout` em todo Versus local com controle   Custo estimado: P
- Evidência: `src/scenes/LoadoutScene.ts:197` (`pads.slice(0, 2).forEach((pad, pi) => …)`, coluna pela ordem de conexão, sem olhar
  `this.lastData.devices`); B do controle em `:206-209` volta ao menu e apaga as escolhas dos dois. O padrão do Versus com um controle é
  justamente `['kb-left', 'pad0']` (`src/scenes/ControlsScene.ts`, `defaults()`), ou seja, P2 no Controle 1: o caso comum é o caso quebrado.
- Por quê: o P2 marca os poderes do P1 sem perceber, e um B dele joga fora a escolha dos dois. Fere a justiça do duelo (Habilidade vs. Sorte).
- Proposta: coluna = `devices.indexOf(pi === 0 ? 'pad0' : 'pad1')` (o mesmo `padIndex` de `src/game/controls.ts`); controle sem dono não
  faz nada; B só sai se as duas colunas estiverem vazias.   Dono sugerido: mecanica

### SOC-13 — CPU do Versus nunca defende e, com forma de tiro, só atira colado (novo)
- Lente: PENS (competência e relação) / Koster (o adversário ensina o padrão)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Versus contra o computador (o único Versus de quem joga sozinho)   Custo estimado: P
- Evidência: `src/game/cpu.ts:23`: `guard` nasce `false` e nenhuma linha do arquivo o liga (grep "guard" em `cpu.ts`: só a linha 23); também
  nunca agacha (`crouch` só em `:23`). `cpu.ts:56`: `reach = (me.def.melee?.reach ?? 70) + 10` e o ataque só sai com `dist <= reach` (`:80`).
  Em `validacao/qualidade/rodada-2/dados.json` → `formas`, gnoll, tubarão e gnomo não têm `melee` (são formas de arremesso: osso, arpão, bolota),
  então a CPU com elas só ataca a 80 px, onde o tiro perde a razão de ser. Não há escolha de dificuldade (grep por nível/dificuldade da CPU em
  `src/`: nada). A tela de controle promete "luta, contra-golpeia e pega itens" (`ControlsScene.ts`, texto do `cpu`).
- Por quê: o "Como jogar" ensina defesa e agachar (`howto_paisagem.jpg`: "Defesa: segure o botão", "Agachado: desvia de tiros"), mas o adversário
  nunca usa nada disso, então o jogador não vê esses padrões no Versus e a CPU fica fácil e sempre igual. Sem dificuldade, não serve nem para
  uma criança nem para quem já domina o contra (Companheirismo: jogar com alguém de nível diferente).
- Proposta: (1) `rangedReach` = 360 quando a forma não tem `melee`, com `move = 0` e ataque quando alinhado; (2) quando `foe.state === 'attack'`
  e não for contra-golpear, segurar `guard` por 0,3 s em parte das vezes; agachar quando houver projétil vindo na altura da cabeça;
  (3) três níveis (Fácil/Normal/Difícil) que mudam só as chances de `:71-72` e o `cool` de `:82`, escolhidos no cartão da CPU em `ControlsScene`.
  Dono sugerido: mecanica

### SOC-14 — Poderes do Duelo: "MODO TESTE" na tela do jogador libera tudo e tira o limite (novo)
- Lente: Recompensa e progressão (Schell, Lentes da Recompensa) / Expressão da escolha (Sid Meier)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: tela `loadout`, todo Versus local   Custo estimado: P
- Evidência: `capturas/telas/loadout_paisagem.jpg` e `loadout_retrato.jpg`: botão roxo "MODO TESTE: DESLIGADO" com atalho T, do mesmo tamanho
  de "MELHOR DE 3". `src/scenes/LoadoutScene.ts:61` (botão), `:95-96` (`available = this.test || o.unlocked()`), `:124-125` ("no MODO TESTE não há
  limite"), `:188` (a CPU também ganha os bloqueados). A própria mensagem de bloqueio manda ligar o teste (`:118`: "Libere no modo história (ou
  ligue o MODO TESTE)").
- Por quê: metade da lista vem com cadeado num save novo (5 de 10 nas capturas), e o jogo ensina a pular o desbloqueio com uma tecla. A
  recompensa do modo história perde valor, e o limite de 3, que é o que torna a escolha interessante, some com um T. É ferramenta de quem
  desenvolve na tela do jogador (o mesmo problema do SOC-12).
- Proposta: mostrar o botão só com `import.meta.env.DEV` ou `?teste`; tirar "(ou ligue o MODO TESTE)" da mensagem de bloqueio e trocar por onde se
  libera ("ganhe no mundo X" a partir de `ABILITIES`/`UPGRADES`). Se quiser manter algo para festas, um "TODOS OS PODERES" que libera, mas **mantém o
  limite de 3**.   Dono sugerido: dinamica

### SOC-03 — Poderes do Duelo: a descrição mostra só o que o Player 1 está olhando (continua, com evidência nova)
- Lente: Lemarchand (atenção) / PENS (autonomia do P2)   Camada MDA: estética
- Gravidade: S3   Alcance: tela `loadout` (deitado e em pé)   Custo estimado: P
- Evidência: `src/scenes/LoadoutScene.ts:176-177` (`OPTS[this.cursor[0]]`, só o cursor do P1). **Novo**: em `capturas/telas/loadout_retrato.jpg`
  há uma faixa vazia de ~400 px entre a lista (termina em y≈1055) e a linha de teclas (y≈1490): cabe uma descrição por coluna sem mexer no resto.
  A linha de teclas em pé (`:74`) fala de "W/S", "↑/↓" e "tecla ." num aparelho que normalmente é celular; o "." solto continua parecendo erro.
- Por quê: o P2 escolhe poderes sem saber o que fazem. Não é uma escolha interessante.
- Proposta: um texto de descrição embaixo de cada coluna, na cor do jogador (`PLAYER_HEX`), seguindo o próprio cursor; em pé, usar a faixa vazia.
  Linha de ajuda: "tecla ponto (.)" e, em pé com toque, só "toque para marcar".   Dono sugerido: estetica

### SOC-05 — Online: quem recebe o pedido de revanche não fica sabendo, e quem entra não vê a fase (continua)
- Lente: PENS (relação) / Fullerton (laço social)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: sala e fim de partida online   Custo estimado: P
- Evidência: `src/net/match.ts:111` só marca `peerWantsRematch`, sem avisar a interface; `:166-167` repete sempre `lastLevel`. Do lado de quem entra,
  `src/scenes/OnlineScene.ts:277` diz só "conectado com {0}! esperando começar…": a fase escolhida pelo anfitrião (`:170-178`, `refreshLevel`) nunca
  aparece para ele.
- Por quê: o "vamos de novo?" é o momento mais social do Versus e aqui ele é mudo; quem entrou fica olhando uma tela parada sem saber onde vai jogar.
- Proposta: `OnlineMatch.onPeerRematch(cb)` → selo pulsando "O AMIGO QUER REVANCHE!"; mandar o índice da fase a cada `shiftLevel` (mensagem pequena
  pelo canal já aberto) e mostrar "FASE N · nome" para quem entrou.   Dono sugerido: dinamica

### SOC-04 — Versus de corrida: velocidade das formas varia 32% e ninguém mediu (continua; hipótese)
- Lente: Habilidade vs. Sorte (Schell)   Camada MDA: mecânica
- Gravidade: S3   Alcance: todo Versus local e online   Custo estimado: M
- Evidência: `validacao/qualidade/rodada-2/dados.json` → `formas`: minotauro 200, morcego 265 com `fly: 2000`, abelha 260 (iguais à rodada 1).
  O Versus é vencido por quem chega ao fim do lado oposto ("Matou? Ganhou a vez. Chegue ao seu fim!", `howto_paisagem.jpg`). O pacote da rodada 2
  continua sem robô de Versus e sem captura de partida.
- Por quê: se a forma que cai decide a corrida, a sorte manda mais que a habilidade (P2) e o minotauro vira forma ruim no Versus (P1).
- Proposta: primeiro medir. A CPU já existe (`src/game/cpu.ts`): CPU contra CPU com forma fixa, 20 partidas por par, taxa de vitória por forma.
  Só então apertar a velocidade de corrida no Versus para ±8%.   Dono sugerido: mecanica (medição: coletor)

### SOC-08 — Oficina no primeiro uso: tela vazia e Desafio sem fim preso a fases de amigos (continua, confirmado)
- Lente: Koster (aprender padrões) / PENS (competência no primeiro contato)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: primeira visita à Oficina; Desafio sem fim   Custo estimado: M
- Evidência: `capturas/telas/maker_retrato.jpg`: "MINHAS FASES (0) · BAIXADAS (0) · MUNDOS (0)", "Nenhuma fase ainda. Crie a primeira!" e ~85% da
  tela vazia abaixo. `src/maker/endless.ts:13` (`ENDLESS_MIN = 3`, só fases baixadas).
- Por quê: o jogador não tem o que jogar nem do que copiar; a Expressão começa na página em branco.
- Proposta: 3 a 5 fases de exemplo em Baixadas (código SKS1 embutido), que servem de modelo e completam o mínimo do Desafio sem fim; aceitar no
  sorteio as próprias fases já vencidas.   Dono sugerido: dinamica

### SOC-07 — Oficina: compartilhar só colando texto, e o código curto em destaque não funciona para o amigo (continua; junta SOC-06)
- Lente: Expressão / Lemarchand (atenção reflexa)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: compartilhar e receber fases   Custo estimado: M
- Evidência: `src/scenes/MakerScene.ts:975` (`share`): só `textarea` e área de transferência, sem `navigator.share` nem link; o código curto vai em
  `.mk-big` monoespaçado (`:75`, `:78`), mas só existe neste navegador. O online já tem o modelo pronto: `OnlineScene.ts:185-198` (`navigator.share`
  com link e cópia como alternativa) e `src/net/invite.ts`.
- Por quê: no celular, colar um SKS1 longo é a parte mais difícil de dividir uma criação, e o primeiro código que o amigo tenta é o que não funciona.
- Proposta: `?fase=SKS1-…` + botão "ENVIAR ↗" igual ao CONVIDAR do online; código curto sai do diálogo e vai para "Informações" como "apelido neste
  aparelho".   Dono sugerido: dinamica

### SOC-11 — Tela de fim do Versus: título sem limite de largura (continua)
- Lente: Lemarchand (texto que vaza) / Recompensa   Camada MDA: estética
- Gravidade: S3   Alcance: fim de rodada e de série, local e online, 11 idiomas   Custo estimado: P
- Evidência: `src/scenes/UIScene.ts:1241-1253`: título a 62 px, sem `setScale`, só o subtítulo encolhe (`:1266`). Texto em `src/scenes/GameScene.ts:4225`
  (`'{0} LEVA A RODADA!'`) com nome de até 12 letras. `UIScene.ts:1269`: a tabela da série não aparece com `g.split`.
- Por quê: o momento de glória sai cortado, e na tela dividida a série termina sem estatísticas.
- Proposta: `if (title.width > W - 120) title.setScale((W - 120) / title.width)` e o tween até essa escala; tabela compacta em cada metade.   Dono sugerido: estetica

### SOC-15 — Telas de entrada do Versus e do online em pé: buracos e encostos (novo)
- Lente: Lemarchand (atenção, leitura) / PLAY (layout)   Camada MDA: estética
- Gravidade: S4   Alcance: `online` (em pé), `howto` (em pé), `controls` (deitado)   Custo estimado: P
- Evidência: `capturas/telas/online_retrato.jpg`: ~380 px vazios entre o título e o texto (y≈150→560) e ~600 px vazios embaixo do VOLTAR; posições fixas em
  `src/scenes/OnlineScene.ts:122-127` (`mid - 420`, `mid - 270`, botões em `mid - 40`). `howto_retrato.jpg`: o título "COMO JOGAR" encosta no cartão 1,
  os cartões 1 e 2 se tocam sem espaço, e o desenho do item (3ª dica, à esquerda) sai da caixa escura pela borda esquerda. `controls_paisagem.jpg`: a etiqueta
  "ENTER" do CONFIRMAR fica meio escondida atrás da faixa de dispositivos.
- Por quê: são as telas pelas quais todo Versus e todo online passam; parecem inacabadas justo no primeiro contato com o modo social.
- Proposta: online em pé: subir o bloco de textos para logo abaixo do título e centralizar o grupo textos+botões na altura; howto em pé: 20 px entre título e cartão
  e entre os cartões, e o desenho do item com escala limitada à coluna; controls: profundidade da etiqueta acima da faixa (ou a faixa 20 px mais curta).
  Dono sugerido: estetica

### SOC-16 — Menu: terceira rodada seguida sem captura do menu nem do Versus jogando (lacuna de evidência)
- Lente: método (PLANO §4)   Camada MDA: —
- Gravidade: S4   Alcance: coletor   Custo estimado: P
- Evidência: `capturas/telas/menu_paisagem.jpg` e `menu_retrato.jpg` continuam só com o fundo azul liso. Não há captura do Versus em jogo, da tela de fim, da sala
  criada (`?online=local`) nem de fase da Oficina aberta; `robos/` e `erros.txt` não vieram neste pacote.
- Por quê: SOC-01 (rótulo no menu), SOC-04 (equilíbrio), SOC-11 (título da vitória) e SOC-13 (CPU) seguem medidos só pelo código.
- Proposta (coletor, fora do jogo): esperar o texto do menu aparecer antes da captura; uma partida CPU contra CPU de 60 s com captura da vitória; sala com
  `?online=local`.   Dono sugerido: coletor

## Continuam abertos sem mudança (texto na rodada 1)

- **SOC-09** fases da Oficina não vão para o Versus (`src/maker/store.ts:151` tem `versusStart`; `MakerScene.ts:1062` abre sempre `mode: 'story'`).
- **SOC-10** Oficina e editor sem controle (grep `gamepad` em `MakerScene.ts`, `src/editor/`, `src/maker/`: nada).
- **SOC-12** "EDITOR DE FASES" ao lado de "OFICINA DE FASES" no menu do jogador (`src/scenes/MenuScene.ts:25-26`).

## O que está bom (não estragar)

- **"Como jogar" agora funciona e ensina o Versus** em uma tela: as duas predefinições com o teclado aceso na cor de cada ação e seis dicas com desenho,
  incluindo a regra "Matou? Ganhou a vez. Chegue ao seu fim!" (`howto_paisagem.jpg`). Correção R1-11 confirmada.
- **Online honesto e claro**: "Sem ranking: partidas amigáveis, os dois com as mesmas habilidades" (`online_paisagem.jpg`), erros em linguagem de gente
  (`OnlineScene.ts:309-317`) e convite por link com `navigator.share` e cópia (`:185-198`). É o modelo para SOC-07.
- **CPU que corre, pula buracos e contra-golpeia** (`src/game/cpu.ts:66-71`, `:94-111`): já é a base boa para dar um Versus a quem joga sozinho; SOC-13
  só pede para ela usar o resto do kit.
- **Escolha de controle bem explicada**: cartão grande por jogador, faixa com os dispositivos, aviso "Controle não aparece? Conecte e aperte qualquer
  botão" e nome editável (`controls_paisagem.jpg`).
- **Série melhor de 1/3/5 guardada** entre partidas e visível na tela de poderes (`loadout_*.jpg`, `LoadoutScene.ts:62-68`).
