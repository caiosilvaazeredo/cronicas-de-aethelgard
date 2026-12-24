# Achados — qa-social (rodada 1)

Lentes: **PENS (relação)** e **Expressão** (GDD §6, item 5: Expressão na Oficina, Companheirismo no Versus).
Fontes: pacote `validacao/qualidade/rodada-1/` (capturas, `dados.json`, `erros.txt`) e código em `src/`.
Os robôs não jogam Versus, online nem Oficina, e as capturas do online são inválidas (ver "Lacunas de evidência").
Por isso os achados de equilíbrio do Versus são hipóteses tiradas do código e dos números, não de partidas medidas.

### SOC-01 — Modo Online aparece no menu, mas nesta versão não funciona
- Lente: PENS (relação) / Heurísticas PLAY (usabilidade)   Camada MDA: dinâmica
- Gravidade: S2   Alcance: modo Online inteiro (menu → sala)   Custo estimado: P
- Evidência: `src/net/firebase-config.ts:10-16` (`FIREBASE_CONFIG = null`); `src/net/firebase.ts:6` (`onlineConfigured()` é falso);
  `src/scenes/OnlineScene.ts:134` lança `not-configured` só depois de o jogador apertar CRIAR SALA ou digitar o código inteiro;
  a mensagem sai em `OnlineScene.ts:315` ("O online ainda não foi ligado nesta versão do jogo."). Mesmo assim o menu
  mostra "ONLINE · com um amigo" como modo normal (`src/scenes/MenuScene.ts:23`).
- Por quê: o jogador combina com um amigo, os dois entram, um digita 5 letras e só aí descobre que o modo não existe.
  Quebra a confiança e o Companheirismo (GDD §6.5). Na prática o modo não pode ser terminado (é S2 e não S1 porque é configuração, não erro de código).
- Proposta: em `MenuScene`, quando `!onlineConfigured()` e sem `?online=local`, mostrar a linha apagada com "(em breve)"
  e não entrar; ou, no mínimo, avisar já em `OnlineScene.home()` e desligar CRIAR/ENTRAR.   Dono sugerido: dinamica

### SOC-02 — Poderes do Duelo: o controle 1 mexe na coluna do Player 1 mesmo quando ele é do Player 2
- Lente: PENS (relação, justiça entre os dois) / PLAY (controle)   Camada MDA: mecânica
- Gravidade: S2   Alcance: tela `loadout` em todo Versus local com controle   Custo estimado: P
- Evidência: `src/scenes/LoadoutScene.ts:196-197`: `pads.slice(0, 2).forEach((pad, pi) => …)` liga o controle à coluna
  pela ordem em que foi conectado, sem olhar `this.lastData.devices`. A fase usa o dispositivo escolhido
  (`src/game/controls.ts:112`, `pad0 → 0`, `pad1 → 1`). Num caso comum (P1 = teclado, P2 = Controle 1), o P2 marca os poderes
  **do P1**, e o B dele (`LoadoutScene.ts:207-209`) volta ao menu e apaga a escolha dos dois.
- Por quê: um jogador escolhe pelo outro sem perceber, e os dois só descobrem na luta. Fere a justiça do duelo (Habilidade
  vs. Sorte) e a relação entre os jogadores.
- Proposta: achar a coluna de cada controle com `devices.indexOf('pad0' | 'pad1')` (o mesmo `padIndex` dos controles); um controle
  que não pertence a nenhum jogador não faz nada. O B só volta ao menu se as duas colunas estiverem vazias, ou com confirmação.   Dono sugerido: mecanica

### SOC-03 — Poderes do Duelo: a descrição mostra só o que o Player 1 está olhando
- Lente: Lemarchand (atenção) / PENS (autonomia do P2)   Camada MDA: estética
- Gravidade: S3   Alcance: tela `loadout` (deitado e em pé)   Custo estimado: P
- Evidência: `src/scenes/LoadoutScene.ts:176-177` (`const o = OPTS[this.cursor[0]]`, ou seja, sempre o cursor do P1); os avisos de
  "bloqueado" e de "máximo" do P2 (`:118`, `:125`) caem na mesma linha única e somem no próximo `redraw` do P1.
  Capturas `capturas/telas/loadout_paisagem.jpg` e `loadout_retrato.jpg`: uma linha só ("MÃOS DE OSSO: …") para as duas colunas.
  A linha de teclas (`:74`) diz "P2: ↑/↓ escolhe, . marca": o ponto solto parece erro de digitação.
- Por quê: o P2 escolhe poderes no escuro, sem saber o que fazem. Não é uma escolha interessante (Sid Meier).
- Proposta: uma linha de descrição embaixo de cada coluna, na cor do jogador (`PLAYER_HEX`), cada uma seguindo o próprio cursor;
  escrever "tecla ponto (.)" na linha de ajuda.   Dono sugerido: estetica

### SOC-04 — Versus de corrida: a velocidade das formas varia 32% e o voo do morcego atravessa o rival (hipótese)
- Lente: Habilidade vs. Sorte (Schell) / Interesting choices   Camada MDA: mecânica
- Gravidade: S3   Alcance: todo Versus local e online   Custo estimado: M
- Evidência: o Versus é vencido por quem chega à ponta oposta (`src/scenes/GameScene.ts:4169-4170`), então a velocidade decide
  a partida. Em `validacao/qualidade/rodada-1/dados.json` → `formas`: o minotauro anda a 200, o morcego a 265 e voa por 2000 ms (`fly: 2000`), e a abelha anda a 260.
  Os itens caem sorteados por igual entre as 11 formas (`GameScene.ts:1560` `DROP_ITEMS`, `:1668` `pickOne`). Ninguém
  mediu partidas de Versus: os robôs (`robos/resumo.txt`) só jogam a história.
- Por quê: pegar asa ou mel pode decidir a corrida mais do que o combate. Se for assim, a sorte do item que cai
  manda mais que a habilidade (pilar P2), e o minotauro vira uma forma ruim no Versus (pilar P1: "nenhuma forma é inútil").
- Proposta: primeiro medir (um robô de Versus com formas fixas, para ver a taxa de vitória de cada uma). Se a diferença se confirmar,
  apertar a velocidade de corrida no Versus para uma faixa de ±8% e dar ao minotauro uma vantagem própria (por exemplo, a investida
  derruba e empurra o rival para trás).   Dono sugerido: mecanica

### SOC-05 — Online: quem recebe o pedido de revanche não fica sabendo, e a revanche repete a fase sempre
- Lente: PENS (relação) / Fullerton (laço social)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: fim de partida online   Custo estimado: P
- Evidência: `src/net/match.ts:110-113` (recebe `again`, só marca `peerWantsRematch` e não avisa a interface); `src/scenes/UIScene.ts:1171-1176`
  (só o botão de quem pediu muda para "ESPERANDO O AMIGO…"). `match.ts:165-168`: a revanche usa sempre `lastLevel`.
  O online também não tem série melhor de N (`GameScene.ts:368`, `&& !data.net`), e quem entra na sala não vê qual fase o anfitrião escolheu
  (`OnlineScene.ts:277`, só "esperando começar…").
- Por quê: o "vamos de novo?" é o momento mais social do Versus, e aqui ele é mudo. O Versus local tem série, tabela e
  troca de fase; o online, que é o caminho para jogar com amigos de longe, tem menos.
- Proposta: `OnlineMatch.onPeerRematch(cb)` → um selo pulsando "O AMIGO QUER REVANCHE!" no botão; o anfitrião pode trocar a fase
  com ◀ ▶ na tela de fim antes de aceitar; mandar o nome da fase para quem entrou no `hello`/`start`.   Dono sugerido: dinamica

### SOC-06 — Oficina: o "código curto" aparece em destaque, mas não funciona para o amigo
- Lente: Lemarchand (atenção reflexa) / Expressão (compartilhar)   Camada MDA: estética
- Gravidade: S3   Alcance: compartilhar fase (Oficina)   Custo estimado: P
- Evidência: `src/scenes/MakerScene.ts:1001-1021`: o código curto vai em `.mk-big` (26 px, monoespaçado, `:75`, `:78`) com botão COPIAR
  próprio, logo abaixo de "Mande este código para um amigo" (`:996`). O aviso de que "só funciona neste navegador" vem depois e em letra
  pequena (`:1018`). Do outro lado, o amigo vê "Código curto não encontrado neste navegador" (`:899`).
- Por quê: o olho vai direto ao código grande e fácil de copiar, que é justamente o que não funciona para o amigo. Gera frustração no
  primeiro compartilhamento (PENS relação, Expressão).
- Proposta: no diálogo Compartilhar, mostrar só o código longo (e o link, ver SOC-07). O código curto vai para "Informações" da fase com o nome
  "apelido neste aparelho".   Dono sugerido: estetica

### SOC-07 — Oficina: compartilhar só colando texto, sem link nem menu de compartilhar
- Lente: Expressão / PENS (relação)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: compartilhar e receber fases   Custo estimado: M
- Evidência: `src/scenes/MakerScene.ts:992-1037` (só `textarea` e `clipboard.writeText`; sem `navigator.share`); receber é colar em
  "Jogar código" (`:882-899`). Já o online tem convite por link com `navigator.share` e cópia como alternativa (`src/scenes/OnlineScene.ts:180-197`,
  `src/net/invite.ts`), e o menu abre a sala direto pelo link (`MenuScene.ts:73`).
- Por quê: no celular, colar um código SKS1 longo num campo de texto é a parte mais difícil de dividir uma criação.
  O caminho que já funciona no online não foi usado aqui.
- Proposta: `inviteUrl`-like `?fase=SKS1-…` + botão "ENVIAR ↗" com `navigator.share`; ao abrir com `?fase=`, o menu leva à Oficina com o
  diálogo de importar já preenchido.   Dono sugerido: dinamica

### SOC-08 — Oficina no primeiro uso: tudo vazio, e o Desafio sem fim fica preso a fases de amigos
- Lente: Koster (aprender padrões) / PENS (competência no primeiro contato)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: primeira visita à Oficina; Desafio sem fim   Custo estimado: M
- Evidência: `capturas/telas/maker_paisagem.jpg` e `maker_retrato.jpg` mostram 0/0/0 e "Nenhuma fase ainda. Crie a primeira!", com o resto da tela
  vazio. `src/maker/endless.ts:13` (`ENDLESS_MIN = 3`) e `:44-45` (o sorteio só usa `from === 'code'`, as baixadas): quem
  não tem amigos que criam fases nunca joga o desafio sem fim (`MakerScene.ts:342-349`, botão desligado). A fase nova vem com 3 cenários
  planos e uma placa (`src/maker/store.ts:145-152`), sem nenhum exemplo de mecanismo.
- Por quê: o jogador não tem o que jogar nem do que copiar antes de criar. A Expressão começa com a página em branco.
- Proposta: trazer 3 a 5 "fases de exemplo" já em Baixadas, feitas com o próprio editor (código SKS1 embutido), que servem de modelo
  e completam o mínimo do desafio sem fim. Deixar entrar no sorteio as fases próprias já vencidas.   Dono sugerido: dinamica

### SOC-09 — As fases da Oficina não podem ser usadas no Versus
- Lente: Expressão + Companheirismo (GDD §6.5)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Oficina e Versus   Custo estimado: M
- Evidência: toda fase nova já tem `versusStart: [2, 16]` (`src/maker/store.ts:151`), mas `MakerScene.play()` sempre abre `mode: 'story'`
  (`src/scenes/MakerScene.ts:1057-1063`), e não há a palavra "versus" em `MakerScene.ts` (grep: 0). O Versus só oferece `versusLevels()` da campanha
  (`src/game/level.ts:5112-5116`).
- Por quê: criar uma arena e chamar um amigo para duelar nela junta as duas estéticas sociais do GDD. Hoje elas não se encontram.
- Proposta: botão "⚔ DUELAR" no cartão da fase → `controls` com `mode: 'versus'` e a fase montada por `mountMaker` (só fases sem
  peças que o Versus filtra, como casa assombrada e voo).   Dono sugerido: dinamica

### SOC-10 — Oficina e editor não funcionam com controle
- Lente: PLAY (usabilidade) / Game Accessibility Guidelines (dispositivo de entrada)   Camada MDA: mecânica
- Gravidade: S3   Alcance: Oficina inteira (lista, diálogos, editor)   Custo estimado: M
- Evidência: grep por `gamepad` em `src/scenes/MakerScene.ts`, `src/editor/*.ts` e `src/maker/*.ts` não acha nada. A Oficina é um painel HTML que só
  responde a mouse, toque e teclado (ESC em `MakerScene.ts:130-135`). Todas as outras telas sociais leem o controle (`OnlineScene.ts:349-370`,
  `LoadoutScene.ts:195-213`). O GDD §3 promete Steam e controle.
- Por quê: no sofá ou no Steam Deck, o jogador que entra na Oficina com o controle fica preso e precisa de mouse para sair.
- Proposta (pequena): na lista da Oficina, ligar direcional e A/B do controle ao foco dos botões HTML (`focus()` + `click()`), do jeito
  que já se faz com `data-k`. O editor pode continuar só de mouse e teclado, com um aviso "use mouse/teclado" ao abrir com o controle.   Dono sugerido: mecanica

### SOC-11 — Tela de fim do Versus: título sem limite de largura e tabela que some na tela dividida
- Lente: Lemarchand (texto que vaza) / Recompensa   Camada MDA: estética
- Gravidade: S3   Alcance: fim de rodada e de série (local e online), 11 idiomas   Custo estimado: P
- Evidência: `src/scenes/UIScene.ts:1241-1253`: o título vai a 62 px sem `setScale`, numa faixa de 820 px (`:1233-1234`). Só o subtítulo encolhe
  (`:1266`). Com nome de 12 letras (`src/game/names.ts:11`), "{NOME} LEVA A RODADA!" (`GameScene.ts:4180`) passa da faixa, e em idiomas mais longos piora.
  `UIScene.ts:1269`: a tabela da série (`&& !g.split`) não aparece no modo de dois celulares em pé, justo no fim da série.
- Por quê: o momento de glória do vencedor sai cortado ou por cima da borda, e na tela dividida a série acaba sem as estatísticas.
- Proposta: `if (title.width > 800) title.setScale(800 / title.width)` antes do tween (o tween termina em `scale` proporcional); na tela dividida,
  mostrar a tabela compacta (3 linhas) em cada metade.   Dono sugerido: estetica

### SOC-12 — Dois editores no menu: "OFICINA DE FASES" e "EDITOR DE FASES"
- Lente: PLAY (usabilidade, modelo mental) / Expressão   Camada MDA: dinâmica
- Gravidade: S4   Alcance: menu de modos   Custo estimado: P
- Evidência: `src/scenes/MenuScene.ts:25-26` mostra os dois. "EDITOR DE FASES" abre `openEditor` sobre as fases da campanha (`:615-618`), que
  envia para o GitHub com token (`src/editor/github.ts:1-12`). É uma ferramenta de quem desenvolve, ao lado do modo criativo do jogador.
- Por quê: o jogador que quer criar escolhe o errado, mexe na campanha e se confunde. Dilui a Oficina como lugar único da Expressão.
- Proposta: tirar "EDITOR DE FASES" do menu do jogador e deixar só com `?editor` (que já existe em `MenuScene.ts:297`) ou na versão de
  desenvolvimento (`import.meta.env.DEV`).   Dono sugerido: dinamica

## Lacunas de evidência (para o coletor da rodada 2)

- `capturas/telas/online_paisagem.jpg` e `online_retrato.jpg` mostram a tela "COMO JOGAR" vazia, não a sala online. O coletor abre `howto` com
  `{ mode: 'versus' }` sem `devices` (`scripts/qualidade/coletar.cjs:144`), a cena quebra em `HowToScene.ts:38` (`this.devices.length`;
  `erros.txt`: "Cannot read properties of undefined (reading 'length')") e fica presa por cima das telas seguintes. Fora do jogo:
  passar `devices: ['kb-left','kb-right']`. Defesa no jogo (opcional): `this.devices = data.devices ?? []`.
- `capturas/telas/menu_*.jpg` saíram em branco (só o fundo).
- Não há captura do Versus em jogo, da tela de fim, da sala online (CRIAR SALA com `?online=local`) nem de uma fase da Oficina aberta, e nenhum
  robô joga Versus. Sugestão: uma partida de Versus CPU contra CPU de 60 s por forma, com captura da tela de vitória.

## O que está bom (não estragar)

- **Online robusto e honesto**: ação travada com hash do estado (`GameScene.ts:3833-3843`), avisos claros de "O AMIGO SAIU" e
  "CONEXÃO PERDIDA" (`:3828-3829`), e erros da sala em linguagem de gente (`OnlineScene.ts:309-317`).
- **Convite por link** com `navigator.share`, cópia como alternativa e o código sempre na tela (`OnlineScene.ts:180-197`). É o modelo para SOC-07.
- **Caos do Versus legível**: cada evento tem faixa com título e explicação curta ("olhe as sombras no chão", `GameScene.ts:1677-1684`), e o item
  que cai marca o chão com uma elipse pulsando (`:1591-1592`). Respeita o pilar P2.
- **Prova de conclusão e versões** antes de compartilhar (`MakerScene.ts:975-990`, `:927-960`): só sai fase que dá para vencer, e quem já tem a fase é avisado da versão nova.
- **Série melhor de 1/3/5**, tabela de estatísticas com o melhor de cada linha destacado e REPLAY em câmera lenta (`UIScene.ts:1182-1188`, `:1197-1223`).
  A tela de Poderes do Duelo está limpa nas duas orientações (`loadout_paisagem.jpg`, `loadout_retrato.jpg`).
