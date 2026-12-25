# Achados — mp-versus-jornada (multiplayer, rodada 1)

Lentes: **heurísticas de Nielsen** (H1 visibilidade do estado, H3 controle e liberdade, H5 prevenção de erro, H9 recuperação
de erro) e **PLAY** (usabilidade e "o jogo explica a si mesmo"). Escopo: Versus local e online, do menu até a revanche.
Fontes: código em `src/` (não rodei o jogo), capturas `validacao/qualidade/rodada-2/capturas/telas/` (`online_*`, `howto_*`,
`loadout_*`, `settings_*`; o menu saiu preto/liso nesta coleta) e os testes `tests/e2e/online-*.cjs`. Não existe ainda
`validacao/multiplayer/rodada-1/`.

**Não repito** o que já está em `docs/qualidade/rodadas/2/achados/qa-social.md`: SOC-01 (online não ligado), SOC-02 (controle
1 na coluna errada do Loadout), SOC-03 (descrição só do P1), SOC-05 (revanche muda e fase invisível para quem entra), SOC-11
(título do fim), SOC-14 (MODO TESTE), SOC-15 (buracos na tela do online em pé). Quando um achado meu encosta num deles, cito.

## Mapa da jornada (cliques contados)

| Caminho | Telas e cliques | Meta (PLANO) |
|---|---|---|
| Online, quem cria | JOGAR → ONLINE → CRIAR SALA → (CONVIDAR, opcional) → COMEÇAR = **4** (5 com convite) | ≤ 4 ✔ |
| Online, quem entra pelo link | abre o link → entra sozinho na sala = **0** | ≤ 3 ✔ |
| Online, quem entra pelo código (teclado) | JOGAR → ONLINE → ENTRAR → 5 letras → Enter = **4 + digitar** | ≤ 3 ✘ |
| Online, quem entra pelo código (toque) | JOGAR → ONLINE → ENTRAR → 5 toques na grade → OK = **9 toques** | ≤ 3 ✘ |
| Versus local | JOGAR → VERSUS → CONFIRMAR (controles) → COMEÇAR (Como jogar, **toda vez**) → LUTAR = **5** | — |
| Revanche online | REVANCHE (os dois) = 1 + espera; sair → menu de modos → +3 para jogar de novo | — |
| Amigo caiu / jogos diferentes | faixa 2,8 s → **menu de modos** (sala perdida, recomeça do zero) | — |

---

### MPJ-01 — Cancelar a sala não cancela nada: a sala fica aberta, "CRIAR SALA" para de responder e o amigo ainda entra
- Lente: Nielsen H3 (controle e liberdade) / H1 (estado visível)   Camada MDA: dinâmica
- Gravidade: S2   Alcance: sala online (quem cria e quem entra)   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `src/scenes/OnlineScene.ts:182` (CANCELAR → `back()` → `home()`, `:323-326`) só limpa a tela; não fecha a sala nem
  interrompe o `host()` que está parado em `await room.waitGuest()` (`:147`), e `busy` continua `true` (só volta no `finally`, `:159`).
  Resultado: (1) apertar CRIAR SALA de novo não faz nada (`:139`, `if (this.busy) return`), sem mensagem; (2) a sala continua no
  banco (`room.close()` só no `shutdown` da cena, `:64-69`), então um amigo que já tinha o código entra; o `host()` acorda, mostra
  "o amigo entrou! ligando direto…" e desenha **COMEÇAR na tela inicial** (`:148-155`, `this.status` e `this.button` já são da tela
  `home`). O mesmo vale para quem entra: VOLTAR (`:241`) durante "procurando a sala…/ligando direto…" deixa o `tryJoin()` seguir e
  `bindOnline` (`:295`) prende o jogador numa partida que o anfitrião pode começar a qualquer hora, estando ele já na tela inicial.
  `tests/e2e/online-lobby.cjs` não testa cancelar (grep "CANCELAR|VOLTAR|Escape": nada).
- Por quê: o jogador acha que saiu e não saiu; "CRIAR SALA" morto parece jogo travado. É o estado sem retorno clássico (H3) no
  primeiro contato com o online.
- Proposta: um `AbortController` (ou um contador `attempt`) por tentativa: `cancelAttempt()` em `back()`/`home()` que fecha a sala
  (`room.close()`), chama `match?.leave()`, limpa `this.room/this.match`, solta `busy` e faz o `host()/tryJoin()` em andamento
  descartar o resultado (`if (attempt !== this.attempt) return`). `waitGuest` ganha um `stop()` exposto. Teste novo no
  `online-lobby.cjs`: criar → cancelar → criar de novo (código novo) e "entrar no código cancelado → Sala não encontrada".
  Dono sugerido: melhoria-versus

### MPJ-02 — Toda saída do online (sair, amigo caiu, jogos diferentes) joga no menu de modos e perde a sala
- Lente: Nielsen H9 (recuperar de erros) / PENS (relação: "vamos de novo")   Camada MDA: dinâmica
- Gravidade: S2   Alcance: fim de partida, pausa e quedas, online   Custo estimado: M   Custo de desempenho: nenhum
- Evidência: `src/net/online.ts:44` (`leaveOnline` padrão `{ key: 'menu', data: { stage: 'modes' } }`); chamado por SAIR no fim
  (`src/scenes/UIScene.ts:1176`), SAIR DA PARTIDA na pausa (`:451`) e pelas quedas (`src/scenes/GameScene.ts:3849`). Nas quedas o
  texto é "CONEXÃO PERDIDA / os dois jogos ficaram diferentes" (`GameScene.ts:3852`) por 2,6 s e pronto. Na dessincronia a ligação
  WebRTC ainda está boa (quem quebrou foi a simulação), mas `leave()` a derruba (`src/net/match.ts:196-200`).
- Por quê: para jogar de novo depois de qualquer problema os dois refazem tudo (JOGAR → ONLINE → CRIAR/ENTRAR → código → COMEÇAR),
  e o texto técnico não diz o que fazer. Erro sem caminho de volta (H9).
- Proposta: (1) depois de "O AMIGO SAIU" e de SAIR, ir para `online` (tela inicial dele) em vez do menu; (2) na dessincronia, **não**
  chamar `leave()`: voltar os dois para uma tela "Sala com {nome}" (a `hostScreen` sem código, com COMEÇAR para o anfitrião e
  "esperando {nome} começar" para o outro), reaproveitando o mesmo `OnlineMatch` (o `rematch()`/`start()` já servem); (3) texto:
  "A partida se perdeu (os dois jogos ficaram diferentes). Dá para começar de novo na mesma sala." Dono sugerido: melhoria-versus

### MPJ-03 — Ping some depois do lobby: quem entra nunca vê, e na partida só aparece "esperando o amigo…" (sem saída)
- Lente: Nielsen H1 (visibilidade do estado do sistema)   Camada MDA: estética
- Gravidade: S3   Alcance: lobby (quem entra) e toda partida online   Custo estimado: P   Custo de desempenho: por 30 quadros
- Evidência: o ping só é mostrado ao anfitrião, uma vez (`src/scenes/OnlineScene.ts:153`, "{0} entrou · ping {1} ms"); quem entra vê
  "conectado com {0}! esperando começar…" (`:277`). Na partida não há indicador; só o aviso depois de 400 ms parado
  (`src/scenes/UIScene.ts:528-535`), que não diz quanto tempo nem oferece sair: se a ligação morrer sem `onClose` (WebRTC pode levar
  dezenas de segundos para declarar a queda), o jogador fica olhando "esperando o amigo…" até achar a pausa. `NetSession.stats`
  (`src/net/session.ts:48`) já conta travadas e o atraso escolhido (`delay`) já existe, mas nada disso chega à tela.
- Por quê: em jogo de luta online o ícone de conexão é o que separa "a rede está ruim" de "o jogo está ruim". Sem ele, a culpa cai no jogo.
- Proposta: (1) mandar o ping medido ao convidado na própria mensagem `start` (campo `rtt`, já saneado como os outros) e mostrar
  "ping N ms" nas duas telas da sala; (2) no HUD online, um ícone de 3 barras no canto (verde/amarelo/vermelho por `delay` ≤4/≤7/>7 e
  por travadas nos últimos 5 s), atualizado a cada 30 quadros junto do resumo — nada por quadro; (3) "esperando o amigo… 6 s" com contador e,
  passados 8 s, a linha "ESC / B: sair da partida". Dono sugerido: melhoria-versus

### MPJ-04 — Pausa online diz "PAUSA", mas a partida continua; e "SAIR DA PARTIDA" sai sem confirmar
- Lente: Nielsen H5 (prevenção de erro) / H2 (correspondência com o mundo real)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: toda partida online   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `src/scenes/UIScene.ts:428` (online não pausa a cena) e `:477` (título fixo "PAUSA"); linhas online em `:451`
  (CONTINUAR, CONFIGURAÇÕES, SAIR DA PARTIDA). Com o menu aberto o personagem fica parado (`src/scenes/GameScene.ts:3841`) e o amigo
  não recebe aviso nenhum. CONFIGURAÇÕES abre a tela cheia por cima (`UIScene.ts:439-442`) com a luta correndo atrás. SAIR DA PARTIDA
  chama `leaveOnline(g)` direto, sem "tem certeza?", e o Start/ESC é o mesmo botão que abre a pausa: dois toques seguidos e a partida
  dos dois acaba.
- Por quê: o jogador acha que está parado e morre; um toque errado encerra a partida do amigo. O nome do menu promete o que não faz.
- Proposta: online, título "MENU (A PARTIDA CONTINUA)" em `#ffb3a8`; tirar CONFIGURAÇÕES da pausa online (ou deixar só volume num
  painel pequeno); SAIR DA PARTIDA pede confirmação ("Sair? O amigo vence a rodada." SIM/NÃO, NÃO selecionado); mandar um aviso curto
  `{t:'menu', open}` pelo canal de controle de `OnlineMatch` e mostrar "{nome} está no menu" para o outro. Dono sugerido: melhoria-versus

### MPJ-05 — Quem joga online nunca passa pelo "Como jogar" nem escolhe o controle
- Lente: PLAY (o jogo ensina a si mesmo) / Nielsen H10 (ajuda)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: primeiro uso do online (sobretudo quem chega pelo link)   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: o caminho local passa por `controls` → `howto` → `loadout` (`src/scenes/ControlsScene.ts:362`, `src/scenes/HowToScene.ts:373`),
  mas o online vai do `onStart` direto para `loading → game` (`src/net/online.ts:39`). O link de convite pula até o menu
  (`src/scenes/MenuScene.ts:71-74`): um amigo que nunca abriu o jogo cai numa luta sem saber que "Matou? Ganhou a vez. Chegue ao seu fim!"
  (regra que só existe em `howto_paisagem.jpg`). O controle é adivinhado pelo último aparelho usado (`online.ts:18-21`, `inputMode()`):
  quem clicou com o mouse e vai jogar no controle começa no teclado.
- Por quê: o Versus tem uma regra que não é óbvia (a vez de avançar); perder sem entender a regra no primeiro contato com o amigo é o
  pior primeiro uso possível.
- Proposta: na espera da sala (os dois lados), mostrar o mesmo painel de dicas do `HowToScene` (exportar o desenho das 6 dicas como
  função e chamar na `hostScreen`/tela de quem entra, ou um botão "COMO JOGAR (H)") e uma linha "Jogando com: Teclado / Controle /
  Toque — toque no seu controle para trocar", que atualiza com `inputMode()`. Dono sugerido: melhoria-versus

### MPJ-06 — Entrar pelo código: não confirma sozinho, e o Enter com código incompleto digita uma letra escondida
- Lente: Nielsen H7 (eficiência) / H5 (prevenção de erro)   Camada MDA: estética
- Gravidade: S3   Alcance: tela "Digite o código" (teclado, controle, toque)   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: com 5 letras o código só leva o foco para OK (`src/scenes/OnlineScene.ts:260-263`); é preciso mais um toque/Enter
  (meta ≤ 3 cliques estourada: 9 toques no celular, ver mapa). Enter com código incompleto "aperta" a tecla selecionada na grade
  (`:340`), que no começo é "2" (`:238`): quem digita 4 letras e dá Enter ganha um "2" que não pediu. O comentário promete
  "X apaga" (`:363`) mas nenhum botão do controle apaga (só navegar até ⌫). Colar o código (Ctrl+V / colar no celular) não funciona:
  `onKey` só aceita uma letra por vez (`:337-338`).
- Por quê: digitar código é o atrito mais alto da jornada de quem entra; cada erro aqui vira "Sala não encontrada".
- Proposta: tentar entrar sozinho ao completar a 5ª letra (o OK fica para quem apagou e corrigiu); Enter com código incompleto não faz
  nada além de piscar o campo; X do controle = ⌫ (`b(2)` em `update()`); ouvir `paste` no `document` enquanto `stage === 'join'` e
  passar por `normalizeCode` (já existe em `src/net/room.ts:57`). Dono sugerido: melhoria-versus

### MPJ-07 — Online sem placar entre revanches: cada partida é uma rodada solta
- Lente: PENS (relação, competência) / Lazzaro (fun social: rivalidade amigável)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: fim de partida e revanche online   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: a série (melhor de 1/3/5) só existe fora do online: `src/scenes/GameScene.ts:379` (`mode === 'versus' && !data.net`).
  O `OnlineMatch` não guarda vitórias (`src/net/match.ts:48-62`); a revanche (`:157-168`) recomeça do zero e a tela de fim online só
  tem REVANCHE/SAIR (`src/scenes/UIScene.ts:1168-1189`). No local a série aparece até na tela de poderes (`loadout_paisagem.jpg`, "MELHOR DE 3").
- Por quê: "mais uma!" entre amigos vive do placar ("tá 3 a 2"). Sem ele, a revanche perde a razão de existir e a sessão acaba cedo.
- Proposta: contar vitórias por assento no `OnlineMatch` (`wins: [n, n]`, somado em `begin()` a partir do vencedor que o `GameScene`
  informa — os dois aparelhos calculam igual, é determinístico) e mostrar "{A} 3 × 2 {B}" na tela de fim e na faixa "VERSUS · fase" do
  começo. Sem mexer na regra de rodada única. Dono sugerido: melhoria-versus

### MPJ-08 — Versus local: "Como jogar" obrigatório toda vez e VOLTAR dos poderes apaga a escolha de controles
- Lente: Nielsen H7 (atalhos para quem já sabe) / H3   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todo Versus local   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `ControlsScene.confirm()` sempre vai para `howto` (`src/scenes/ControlsScene.ts:360-362`), sem lembrar que já foi visto;
  são 5 cliques do menu à luta (mapa acima). Na tela de poderes, VOLTAR e ESC vão para o **menu** (`src/scenes/LoadoutScene.ts:71`, `:91`),
  não para a tela anterior: quem só queria trocar de controle refaz JOGAR → VERSUS → controles → como jogar. Mesmo caso no B do controle (`:208`).
- Por quê: o Versus é o modo de "mais uma partida"; atrito repetido em toda rodada cansa, e voltar dois passos sem querer pune a curiosidade.
- Proposta: guardar `howtoSeen.versus` em `settings` e, a partir da segunda vez, `confirm()` ir direto ao `loadout` (com "COMO JOGAR (H)"
  na tela de poderes para quem quiser rever); VOLTAR/ESC do `loadout` → `controls` com `devices` e `level` preservados. Dono sugerido: melhoria-versus

### MPJ-09 — Anfitrião não fica sabendo do convidado antes do "entrou", e o convidado não tem como pedir para sair
- Lente: Nielsen H1 / PENS (relação)   Camada MDA: estética
- Gravidade: S4   Alcance: sala online   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: depois que o amigo entra e a ligação fecha, o anfitrião vê "{0} entrou · ping N ms" (`src/scenes/OnlineScene.ts:153`) e o
  COMEÇAR pulsando; mas entre "o amigo entrou! ligando direto…" (`:148`) e isso podem passar até 20 s (`timeoutMs: 20000`, `:287`) sem
  progresso nenhum. O convidado, depois de "conectado…", fica numa tela sem nada além de VOLTAR (que hoje não desconecta, ver MPJ-01) e
  nunca vê o nome de quem criou além do texto pequeno.
- Por quê: 20 s sem sinal de vida é quando o jogador desiste e fecha a aba.
- Proposta: reticências animadas e contador "ligando direto… 7 s" (um `time.addEvent` de 1 s só nessa etapa); para os dois, um cartão
  "VOCÊ × {nome}" com as cores de `PLAYER_HEX` assim que o `hello` chega; VOLTAR do convidado vira "SAIR DA SALA" e avisa o anfitrião
  ("{nome} saiu da sala", via `onPeerLeft` que já existe). Dono sugerido: melhoria-versus

### MPJ-10 — Nome no online: ninguém pergunta, e quem chega pelo link aparece como "Player 2"
- Lente: PENS (relação, identidade)   Camada MDA: estética
- Gravidade: S4   Alcance: sala e placar online   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: o nome enviado é `playerName(0)` (`src/scenes/OnlineScene.ts:288`), que só se edita na tela de controles do modo local
  (`src/scenes/ControlsScene.ts:347-358`). O online pula essa tela (MPJ-05) e as configurações não têm o campo (`settings_paisagem.jpg`:
  JOGO/TELA/ÁUDIO/CONTROLES/ACESSIBILIDADE). `seatNames` cai no padrão "Player N" (`src/net/invite.ts:31-38`), então os dois podem ver
  "Player 1 × Player 2" e o texto da sala fica "conectado com Amigo".
- Por quê: jogar "com um amigo" e ver um rótulo genérico tira o tom pessoal que a tela promete.
- Proposta: na tela inicial do online, uma linha "Seu nome: {nome} ✎" que reaproveita `askName` (mesmo filtro `cleanName`), mostrada
  antes do CRIAR/ENTRAR; para quem chega pelo link, perguntar uma vez antes de entrar (pré-preenchido, Enter aceita). Dono sugerido: melhoria-versus

### MPJ-11 — Jornada online sem teste de ponta a ponta para cancelar, revanche e sair do fim
- Lente: método (PLANO, metas "mensagem clara em toda falha")   Camada MDA: —
- Gravidade: S4   Alcance: verificador   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `tests/e2e/online-lobby.cjs:1-5` cobre só criar → entrar → começar → amigo fecha a aba. grep por "REVANCHE|rematch|CANCELAR"
  nos dois e2e: nada. Não há captura da sala criada, do fim online nem da pausa online em `validacao/`.
- Por quê: MPJ-01, MPJ-02 e MPJ-04 nasceram justo nos caminhos sem teste.
- Proposta: três passos novos no `online-lobby.cjs` (com `?online=local`): cancelar e recriar; terminar uma partida (robôs do
  determinism) e pedir REVANCHE nas duas abas → nova partida com a mesma fase; SAIR no fim → a outra aba vê "O AMIGO SAIU". Tirar captura
  de `hostScreen`, fim online e pausa online para a próxima rodada. Dono sugerido: verificador

## O que está bom (não estragar)

- **Convite por link com 0 cliques para quem entra**: `?sala=` lido uma vez (`OnlineScene.ts:17-22`), menu desvia direto para a sala
  (`MenuScene.ts:71-74`) e `navigator.share` com cópia de reserva (`OnlineScene.ts:185-198`). Melhor caminho da jornada; meta batida.
- **Quem cria chega à partida em 4 cliques**, com fase escolhida na própria sala e tudo por teclado, controle ou toque (atalhos visíveis em
  `online_paisagem.jpg`: C, E, ESC).
- **Mensagens de erro em linguagem de gente** e distintas por causa (`OnlineScene.ts:309-317`: não encontrada, cheia, versão, rede bloqueada).
- **Revanche sem renegociar**: um botão, mesma fase e mesmo atraso (`match.ts:157-168`), e quem pediu vê "ESPERANDO O AMIGO…" (`UIScene.ts:1172-1175`).
- **Online honesto sobre o que é**: "Sem ranking: partidas amigáveis, os dois com as mesmas habilidades" (`online_paisagem.jpg`), coerente com
  `loadouts: [[], []]` no online.
- **Aviso "esperando o amigo…" só depois de 400 ms parado** (`UIScene.ts:528`): não pisca em engasgos curtos. MPJ-03 só pede para completá-lo.
