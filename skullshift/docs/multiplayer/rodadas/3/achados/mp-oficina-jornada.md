# Achados: mp-oficina-jornada (rodada 3)

Lentes: Nielsen (H1 status, H4 consistência, H5 prevenção de erro, H8 minimalismo, H10 ajuda), PLAY (celular), PENS
(relação), Fogg (gatilho no pico de motivação). Escopo: criar → provar → compartilhar → baixar → jogar fases de outros,
mundos, Desafio sem fim.

Evidência:
- Jogo congelado em http://localhost:5182, tocado por Playwright em **390×844 CSS, `deviceScaleFactor` 2, `isMobile`**, com
  o mesmo cenário da rodada 2 (1 fase minha com prova, 2 baixadas com prova, 1 baixada sem prova). Script e capturas
  (temporários): `/tmp/claude-0/s/132445148442/scratchpad/moj3.cjs` e `/tmp/claude-0/s/132445148442/scratchpad/moj3/0*_390.png`.
  Saída medida citada abaixo; 0 erros de página.
- Capturas da rodada: `validacao/multiplayer/rodada-3/capturas/telas/maker_retrato.jpg` e `maker_paisagem.jpg` (hub vazio).

**Conferido e resolvido desde a rodada 2 (não repito)**:
- MOJ2-02: COPIAR leva `SHARE_TEXT` com nome e instrução (`store.ts:57`, `MakerScene.ts:1134-1141`); "Copiar só o código" ao lado.
- MOJ2-03: o Desafio sem fim explica o sorteio. Medido: "3 baixadas · 1 ⚠ sem prova não entra · 2 fases no sorteio · Falta 1
  fase com prova", e o botão da aba já diz "∞ DESAFIO SEM FIM (2/3)" (`MakerScene.ts:221-223`, `endless.ts:70`).
- MOJ2-04: `.mk-modal` com `border-box` e a fonte do jogo (`:46-47`); caixa do código em 351 px dentro do diálogo (374 px);
  depois de digitar, o toque fora **não** fecha mais o "Jogar código" (`:798`).
- MOJ2-07: o convidado do coop online também salva (V3 da rodada 2).
- MOJ2-09: aviso de "sem prova" ao repassar uma baixada (`:1090-1096`).
- MOJ2-08 etapa 1 do desenho: `saneMode` agora devolve `mode: 'unknown'` em vez de cair calado no Versus (`match.ts:62-68`).

**Ainda abertos da rodada 1, sem repetir o texto**: MOJ-01 (editor só em português: `editor.ts` tem 2 chamadas a `tr(`),
MOJ-05 (autor no código), MOJ-06 (resposta ao criador), MOJ-07 (tempo do autor), MOJ-08 (nota no fim da fase: `setMakerStars`
só é chamado no cartão, `MakerScene.ts:336`).

## Jornada nesta rodada

- **Quem cria**: vence → "Prova de conclusão feita: já dá para compartilhar!" (`GameScene.ts:4615`) → só JOGAR DE NOVO / MENU →
  hub → 🔗 CÓDIGO → diálogo com **dois botões "⎘ COPIAR"** → manda a frase com o código longo (bom) → o amigo abre o jogo pelo
  endereço comum, Oficina, Jogar código, cola (5 passos; não há link de fase).
- **Quem recebe**: no celular em pé, a primeira fase da lista começa em **593 px de 844**.

---

### MOJ3-01: o diálogo de compartilhar ainda não tem link nem "ENVIAR ↗", e tem dois "⎘ COPIAR" iguais, o primeiro para o código que não viaja
- Lente: Nielsen H4 (consistência) e H5 / Fogg (gatilho)   Camada MDA: dinâmica
- Gravidade: S2   Alcance: todo compartilhamento de fase   Custo estimado: P–M
- Custo de desempenho: nenhum (só no boot e no toque)
- Evidência: MOJ2-01 continua aberto, com medida nova. Na captura `02_compartilhar_390.png`, a ordem e os tamanhos medidos são:
  instrução 14 px → caixa do código longo 12 px → "Código curto" 18 px → `N7U-22F-M3B` em **26 px** → **"⎘ COPIAR"** (copia o
  código curto, `MakerScene.ts:1109-1111`) → aviso "só funciona neste navegador" 14 px → Fechar → Copiar só o código →
  **"⎘ COPIAR"** (a frase com o código longo, `:1135`). O primeiro COPIAR que o olho encontra é o errado; e na largura do celular
  os três botões do fim ficam empilhados com **Fechar em cima** do principal. Nenhum `navigator.share` nem `#fase=` em `src/`
  (`grep "#fase\|takeLevel\|location.hash"` vazio), enquanto a sala online tem os dois (`OnlineScene.ts:299-312`, `net/invite.ts`).
  O cartão ainda mostra o código curto como `#JU9-DQ5-35E` (`:488-489`).
- Por quê: o caminho mais fácil na tela continua sendo o que falha no aparelho do amigo, e mandar a fase ainda pede que ele
  faça 5 passos em vez de 1 toque.
- Proposta: (1) botão principal "ENVIAR ↗" com o mesmo `share()` da sala: `navigator.share({ title, text: SHARE_TEXT, url })`,
  recuo para COPIAR (frase + link). (2) `url` com `#fase=SKS1-…`; no boot, `takeLevelLink()` lê o `#` uma vez (como `takeInvite`),
  limpa com `history.replaceState` e abre o `codeDialog` preenchido (mesmo `decodeLevelWhy`/`importCheck`). Fase grande demais
  para URL (> ~2 KB): só o texto. (3) O código curto vai para um `<details>` "Só neste navegador ▸" com rótulo
  "Copiar código curto", sai do cartão. (4) Ordem dos botões no celular: principal primeiro, Fechar por último.
  Dono sugerido: mp-melhoria-oficina (boot: pedir ao dono do `MenuScene`)

### MOJ3-02: a vitória anuncia "já dá para compartilhar!" e não oferece o botão
- Lente: Fogg (gatilho no pico) / Nielsen H7 (atalho)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: toda primeira prova de uma fase da Oficina   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: `GameScene.ts:4615` (`r.first` → "Prova de conclusão feita: já dá para compartilhar!"); os botões da vitória são só
  JOGAR DE NOVO / MENU (`UIScene.ts:1254-1266`, `menu` = `leaveMaker()` na `:1240`). MOJ-02 da rodada 1, ainda aberto.
- Por quê: é o momento de maior orgulho do criador; daqui ao diálogo são MENU → achar o cartão → 🔗 CÓDIGO.
- Proposta: com `g.makerUid && r.first` (fora do Desafio sem fim e do mundo), o botão do meio vira "ENVIAR ↗": `leaveMaker()`
  com `{ share: uid }`, e o `MakerScene` abre `share(lv)` ao entrar.   Dono sugerido: mp-melhoria-oficina (+ dono do `UIScene`)

### MOJ3-03: compartilhar pelo editor ainda copia o código puro, diz "Copiado" antes de copiar e não usa a frase nova
- Lente: Nielsen H4 (dois jeitos para a mesma ação) e H1   Camada MDA: dinâmica
- Gravidade: S3   Alcance: quem compartilha de dentro do editor (o caminho natural logo depois de testar)   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: `editor.ts:2333` `navigator.clipboard?.writeText(code).catch(() => undefined)` e, sem esperar, `:2337` "Copiado
  ({n} letras). O amigo abre a Oficina…", em português fixo. O hub, desde o MOJ2-02, copia `trf(SHARE_TEXT, nome, código)`
  e só mostra ✓ COPIADO depois do `then`. MOJ-11 da rodada 1 continua aberto e agora também diverge do hub.
- Proposta: o editor chama o mesmo diálogo do hub (exportar `share(lv)` do `MakerScene` ou uma função `shareDialog(lv)` em
  `src/maker/`), em vez de manter um segundo. Assim ENVIAR/COPIAR/aviso de sem prova ficam iguais nos dois lugares.
  Dono sugerido: mp-melhoria-oficina

### MOJ3-04: no celular em pé, filtros e ordenação ainda ocupam a primeira tela; a primeira fase começa em 593 de 844 px
- Lente: PLAY (celular) / Nielsen H8   Camada MDA: estética
- Gravidade: S3   Alcance: Baixadas e Minhas fases em todo celular   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: MOJ2-05 aberto, medido de novo: `.mk-card` em `top = 593` com 3 baixadas, **12** pílulas `.mk-ft` (Todas + 8
  etiquetas em 3 linhas, Recentes/Nota, ★ Favoritas em outra linha), botões do topo empilhados um por linha e abas em duas
  linhas cada (`04_baixadas_390.png`). O único ajuste de tela pequena continua `MakerScene.ts:94` (título e grade de estilos).
  Os filtros aparecem com qualquer número de fases (`:232-246`).
- Proposta: em `@media (max-width:560px)`: CRIAR/JOGAR CÓDIGO/MENU numa linha com `.sm`; etiquetas recolhidas num chip
  "# Filtrar ▾" e só mostradas abertas com 6+ fases na aba; Ordenar e Favoritas na mesma linha. Meta: primeiro cartão acima de
  ~400 px.   Dono sugerido: mp-melhoria-oficina

### MOJ3-05: o Desafio sem fim diz "Vença aqui uma fase Sem prova", mas não diz qual nem leva até ela
- Lente: Nielsen H10 (ajuda que leva à ação)   Camada MDA: dinâmica
- Gravidade: S4   Alcance: quem tem baixadas sem prova e menos de 3 no sorteio   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: texto medido "Falta 1 fase com prova. Vença aqui uma fase "Sem prova" e ela entra no sorteio." com só Cancelar /
  COMEÇAR (desligado) (`MakerScene.ts:373-377`, `05_sem_fim_390.png`). O jogador precisa fechar, achar o cartão com ⚠ e jogar.
- Proposta: quando `semProva > 0`, um botão "▶ Jogar {nome}" (a primeira baixada sem prova, por `makerLevels()`) no diálogo;
  ao vencer, a volta para a Oficina já reabre o diálogo do sem fim com o número novo.   Dono sugerido: mp-melhoria-oficina

### MOJ3-06: mundos não viajam: "Mundos ficam só neste navegador" e nenhum código de mundo
- Lente: PENS (relação) / Expressão (GDD)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todo criador que monta uma campanha   Custo estimado: M
- Custo de desempenho: nenhum
- Evidência: aba Mundos medida: "＋ NOVO MUNDO · Mundos ficam só neste navegador. Nenhum mundo ainda…" (`06_mundos_390.png`,
  `MakerScene.ts:537`); `grep "SKW1\|shareWorld\|encodeWorld" src` vazio. MOJ-12 da rodada 1, ainda aberto. O aviso é honesto
  (bom), mas a campanha, o maior trabalho de um criador, é a única coisa da Oficina que não chega ao amigo.
- Proposta: "🔗 CÓDIGO" no cartão do mundo: um texto com o nome do mundo e até 5 códigos SKS1 (as fases já com prova), que o
  "Jogar código" reconhece em lote (cada um pelo `decodeLevelWhy`/`importCheck` de hoje) e monta o mundo do lado de lá. Sem
  formato novo de fase; só uma linha de cabeçalho `SKW1:{nome}` saneada por `cleanLine`. Com MOJ3-01, vira um link único se
  couber.   Dono sugerido: mp-melhoria-oficina (formato: combinar com mp-oficina-rede)

### MOJ3-07: primeiro uso: a Oficina vazia só sugere criar; quem chegou com um código de amigo não é guiado
- Lente: Nielsen H10 / PLAY (primeira sessão)   Camada MDA: dinâmica
- Gravidade: S4   Alcance: primeira visita à Oficina (as duas jornadas)   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: `maker_retrato.jpg` e `maker_paisagem.jpg`: "Nenhuma fase ainda. Crie a primeira!" e mais nada abaixo
  (`MakerScene.ts:229`); a aba Baixadas vazia diz "Peça um código a um amigo." sem botão, e acima dela já aparece
  "∞ DESAFIO SEM FIM (0/3)" (`:217-224`), um modo que ainda não dá para entender.
- Proposta: no vazio, dois cartões de ação: "＋ Criar a primeira fase (3 min)" e "⌨ Recebeu um código? Cole aqui" (abre
  `codeDialog`). Na aba Baixadas vazia, esconder o botão do sem fim e mostrar "⌨ Jogar código".   Dono sugerido: mp-melhoria-oficina

### MOJ3-08: o convite do coop online ainda é o mesmo do Versus e não diz o modo nem a fase
- Lente: PENS (relação) / Nielsen H1   Camada MDA: dinâmica
- Gravidade: S4   Alcance: todo convite de sala   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: `OnlineScene.ts:312` `text: trf('Bora jogar Skullshift! Sala {0}', …)` para os dois modos (MOJ2-06, aberto); o
  modo, a fase e a dificuldade já existem no momento do convite (`:286`, `:368`, `:398`).
- Proposta: o `text` sai da escolha atual: "Bora jogar o COOP de Skullshift comigo! FASE 2 · {título} ({dificuldade}). Sala {0}"
  / "Bora um VERSUS…". Só texto; quem criou continua mandando pelo `RoomInfo`.   Dono sugerido: mp-melhoria-versus

---

## O que está bom (não estragar)

- **COPIAR com frase pronta** (MOJ2-02): o amigo recebe nome, jogo e onde colar; `decodeLevelWhy` acha o `SKS1-` no meio do texto.
- **Diálogos que não perdem o que foi colado** (MOJ2-04): medido no celular, o toque fora não fecha mais depois de digitar,
  a caixa cabe na largura e a fonte é a do jogo.
- **Desafio sem fim explicado** (MOJ2-03/O5): conta baixadas, sem prova e sorteio, diz quanto falta, e o botão da aba mostra (2/3).
- **Aviso honesto ao repassar uma baixada sem prova** e "Mundos ficam só neste navegador": a tela não promete o que não faz.
- **Erros do colar continuam bons**: "O código parece cortado: faltou o fim. Peça para o amigo mandar de novo, inteiro."
- **Prova de conclusão** ("▶ FAZER A PROVA" em vez de recusar) e **atualizar a fase mantendo nota e favorita** seguem bem resolvidos.
