# Achados: mp-oficina-jornada (rodada 1)

Lentes: heurísticas de Nielsen (H1 status, H4 consistência, H5 prevenção de erro, H9 recuperação de erro), PLAY
(usabilidade e jogabilidade), PENS (relação) e Expressão (GDD §6.5). Escopo: o lado social da Oficina, ou seja, criar,
provar, compartilhar, baixar, jogar fases de outros, mundos e Desafio sem fim.
Evidência: código em `src/` e capturas em `validacao/oficina/` (ondas 1 a 4) e em `validacao/qualidade/rodada-2/capturas/telas/maker_*.jpg`.
Não rodei o jogo.

**O que já está aberto e não repito aqui** (ver `docs/qualidade/rodadas/2/achados/qa-social.md`): SOC-07 junta o código curto
que só vale no mesmo navegador e a falta de link e de `navigator.share`; SOC-08 trata do primeiro uso vazio e do Desafio sem fim
que exige 3 baixadas; SOC-09 trata de levar as fases para o Versus; SOC-10 trata da Oficina com controle; SOC-12 trata dos dois
editores no menu. Os achados abaixo são novos e não dependem desses.

## Jornada mapeada (passos e atritos)

- **Quem cria**: Menu → Oficina → CRIAR FASE → CRIAR E EDITAR → editor → Testar do início → vence ("Prova de conclusão feita: já
  dá para compartilhar!") → MENU (que volta à Oficina) → achar o cartão → 🔗 CÓDIGO → COPIAR → trocar para o mensageiro. Entre a
  vitória e a cópia são **4 ações**, e o caminho todo, no editor, está só em português (MOJ-01, MOJ-02).
- **Quem recebe**: abre o jogo → Menu → Oficina → JOGAR CÓDIGO → colar → GUARDAR E JOGAR → vence ou perde → volta ao hub → nota e
  favorita (se lembrar). O colar falha com texto em volta (MOJ-03), a falha de armazenamento aparece como "código inválido" (MOJ-04)
  e não aparece quem fez a fase (MOJ-05).
- **De volta ao criador**: nada volta. A jornada termina no silêncio (MOJ-06).

---

### MOJ-01: o editor da Oficina só fala português, mas o hub está traduzido em 11 idiomas
- Lente: PLAY (usabilidade) / Nielsen H4 (consistência)   Camada MDA: estética
- Gravidade: S2   Alcance: todo jogador fora do PT-BR que cria uma fase (menus, atalhos, ajuda, verificação, prova)   Custo estimado: M
- Custo de desempenho: nenhum
- Evidência: `src/editor/editor.ts` tem 3877 linhas e só 3 chamadas de `tr`/`trf` (`:3369`, `:3386`, `:3391`, música e condição de vitória).
  Textos do caminho principal ficam fixos em português: `'Voltar à Oficina'` (`:590`), `'Compartilhar (código)…'` (`:588`), `'Testar do início'`
  (`:624`), o aviso da prova (`:2320`), "Copiado (… letras)" (`:2337`) e a barra de status "vença a fase (Testar do início) para poder
  compartilhar" (`:3807`). Nenhum deles está em `src/i18n/strings.json` (grep por "Testar do início" e "Voltar à Oficina": 0). O hub tem
  capturas em inglês (`validacao/oficina/14-favoritar-e-nota/05_hub_en_1280x720.png`, `3-codigo-curto/04_compartilhar_en_1280x720.png`,
  `13-fantasma-do-recorde/04_cartao_fantasma_en_1280x720.png`), mas o editor não tem nenhuma.
- Por quê: o jogador escolhe inglês, entra na Oficina traduzida, clica CRIAR E EDITAR e cai num painel de profissional ("Camadas",
  "Opacidade da prévia", "Tiles do chão", 115 inimigos: `11-paleta-recentes-favoritas/03_favoritas_recentes_1080x1920.png`) em outra língua.
  Para essa pessoa, a Expressão (GDD §6.5) para na primeira tela.
- Proposta: passar por `tr()` primeiro os cerca de 40 textos da jornada: menus Arquivo/Fase/Ver, os botões Testar daqui/Do início/Compartilhar,
  o bloco "COMO USAR", os rótulos das propriedades da Oficina, os avisos da prova e a barra de status. Depois, `scripts/i18n/retext.py` para os
  11 idiomas. Os textos das ferramentas de desenvolvedor (Exportar, Camadas, Prévia do jogo) podem ficar para uma segunda passada.
  Dono sugerido: mp-melhoria-oficina

### MOJ-02: a vitória que libera o compartilhamento não oferece compartilhar, e o botão "MENU" leva à Oficina
- Lente: PENS (relação) / Fogg (gatilho no pico de motivação) / Nielsen H4   Camada MDA: dinâmica
- Gravidade: S3   Alcance: toda primeira prova de conclusão (o momento em que a fase fica pronta para os amigos)   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: `src/scenes/GameScene.ts:4126` monta a frase "Prova de conclusão feita: já dá para compartilhar!", mas os botões da vitória
  são só JOGAR DE NOVO e MENU (`src/scenes/UIScene.ts:1178-1194`). O "MENU" chama `g.leaveMaker()` (`:1167`), que volta à Oficina, enquanto a
  pausa chama o mesmo destino de "SAIR PARA A OFICINA" (`:446`). Depois o jogador ainda precisa achar o cartão, abrir 🔗 CÓDIGO e clicar
  COPIAR (`src/scenes/MakerScene.ts:975`).
- Por quê: o orgulho de ter vencido a própria fase é o melhor momento para chamar um amigo. Hoje o jogo anuncia que dá para compartilhar e
  não oferece o botão. Além disso, "MENU" promete um destino e entrega outro.
- Proposta: quando `makerUid` estiver ligado, `r.first` for verdadeiro e a fase for das Minhas fases, mostrar um terceiro botão,
  "🔗 COMPARTILHAR". Ele volta à Oficina com um pedido guardado, no mesmo padrão de `endlessTakeResult()`, e o hub abre `share(uid)` ao
  montar. Em qualquer partida da Oficina, trocar o rótulo "MENU" por "OFICINA".   Dono sugerido: mp-melhoria-oficina

### MOJ-03: colar o código falha quando a mensagem traz texto em volta, e o erro não diz o que houve
- Lente: Nielsen H5 e H9 / PLAY (usabilidade no celular)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todo código recebido por mensageiro (WhatsApp, Discord, e-mail)   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: `src/editor/tools.ts:233-235`: `decodeLevel` faz `trim()` e recusa tudo o que não começa com `SKS1-`. Uma mensagem copiada
  inteira ("Joga minha fase! SKS1-…") falha. O erro é sempre o mesmo, "Código inválido. Confira se copiou tudo." (`src/scenes/MakerScene.ts:915`),
  seja porque o texto não tem SKS1, porque o código veio cortado ou porque o JSON está estragado. O diálogo também não tem botão de colar,
  só a caixa de texto (`:882-890`).
- Por quê: no celular, selecionar só o código dentro de uma mensagem é difícil. É exatamente o ponto em que quem recebe desiste, e a mensagem
  de erro não ajuda a consertar.
- Proposta: em `codeDialog`, antes de decodificar, extrair `/SKS1-[A-Za-z0-9_\-+/=\s]+/` e tirar os espaços. Separar três mensagens: "Não achei
  um código SKS1- no texto", "O código parece cortado: falta o fim" (quando a descompressão falha) e "Código de uma versão mais nova do jogo"
  (quando houver versão no prefixo). Botão "📋 COLAR" com `navigator.clipboard.readText()`, que só aparece quando a função existe.
  Dono sugerido: mp-melhoria-oficina

### MOJ-04: armazenamento cheio ao baixar aparece como "Código inválido", e as baixadas não têm limite
- Lente: Nielsen H9 (mensagem de erro honesta)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: quem baixa muitas fases (e passa a não conseguir criar)   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: `src/maker/store.ts:295-303`: `importMaker` devolve `null` tanto para um código ruim quanto para `putMaker` recusado
  (localStorage cheio). O hub trata os dois casos como "Código inválido. Confira se copiou tudo." (`MakerScene.ts:913-915`). O limite
  `MAKER_MAX = 60` (`store.ts:45`) só é conferido em `createDialog` (`MakerScene.ts:761`). Importar não confere nada, então as baixadas podem
  crescer até a cota do navegador e, aí, CRIAR FASE também falha.
- Por quê: o amigo manda um código bom e o jogo diz que ele está errado. Os dois concluem que o compartilhamento não funciona.
- Proposta: `importMaker` passa a devolver `{ lv } | { err: 'invalid' | 'full' }`. Para `full`, mostrar "A Oficina está cheia (60 fases).
  Apague uma baixada para guardar esta." com um botão que abre a aba Baixadas ordenada por Recentes. Aplicar o mesmo `MAKER_MAX` ao importar.
  Dono sugerido: mp-melhoria-oficina

### MOJ-05: fase baixada não diz quem a fez, e a repassada parece ser do amigo que repassou
- Lente: PENS (relação) / Expressão (autoria, GDD §6.5)   Camada MDA: estética
- Gravidade: S3   Alcance: toda baixada (cartão, aviso de versão, Desafio sem fim, mundos)   Custo estimado: P
- Custo de desempenho: nenhum (cerca de 20 bytes a mais no código)
- Evidência: o código leva `props.share = { o: uid, r: versão }` (`store.ts:363-377`), mas nenhum nome. O cartão da baixada mostra só o chip
  "Baixada" (`MakerScene.ts:418`, captura `14-favoritar-e-nota/01_hub_ordem_nota_1080x1920.png`: quatro cartões e nenhum autor). O aviso de
  versão diz "Você já tem 'Praia dos Piratas'" sem dizer de quem (`15-atualizar-compartilhada/04_aviso_versao_nova_1280x720.png`). Uma baixada
  repassada vai "como veio" (`store.ts:364`), então quem recebe de B uma fase de A não tem como saber que ela é de A. O jogo já tem nome de
  jogador (`src/game/names.ts`, usado em `ControlsScene.ts:353`).
- Por quê: a fase é uma assinatura. Sem autor, a criação não leva o nome de quem a fez, e quem recebe não sabe a quem agradecer nem a quem
  pedir a próxima.
- Proposta: `share.a` com o nome do jogador 1 (até 16 letras), saneado em `src/editor/sane.ts` com o mesmo filtro de texto dos nomes
  (alinhar com mp-oficina-anticheat), e fora da assinatura `sig`, para que trocar de nome não suba a versão. Mostrar "por Ana" no cartão, no
  aviso de versão e no seletor de fases do mundo.   Dono sugerido: mp-melhoria-oficina

### MOJ-06: o criador nunca recebe nada de volta, porque jogadas, nota e tempo ficam no navegador do amigo
- Lente: PENS (relação) / benchmarking (corações do LittleBigPlanet, curtidas e comentários do Mario Maker 2)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: o ciclo social inteiro da Oficina   Custo estimado: M
- Custo de desempenho: nenhum (sem servidor, um código de cerca de 40 letras)
- Evidência: nota e favorita "não vão no código" (HANDOFF, Onda 2). `setMakerStars` e `makerStats` só gravam localmente
  (`store.ts:241-266`, `:317-325`). O cartão das Minhas fases mostra as jogadas do próprio criador (`MakerScene.ts:430-437`; captura
  `7-estatisticas/01_hub_cartao_estatisticas_1280x720.png`). Não existe nenhum caminho do amigo para o autor.
- Por quê: a jornada criar → compartilhar termina no silêncio. O jogador cria uma vez e não volta, porque não sabe se alguém jogou
  (PLANO, princípio "sem servidor próprio").
- Proposta: um "código de resposta" `RSP1-` com `{o, r, venceu, tempo, mortes, nota}`, oferecido na vitória ou na derrota de uma baixada e
  no cartão ("↩ MANDAR MEU RESULTADO", com `navigator.share` e cópia). O criador cola o código em JOGAR CÓDIGO (`looksResponse`), e o cartão da
  fase dele ganha a linha "Respostas: Ana 42,3 s 💀💀💀 · Beto ✖ cenário 3". Até 20 respostas por fase, guardadas na própria `MakerLevel`, com
  saneamento e testes. A resposta não prova nada sobre o tempo (é social, não ranking), e o texto diz isso.   Dono sugerido: mp-melhoria-oficina

### MOJ-07: quem joga a fase de um amigo não tem meta, porque o tempo do autor não vai no código
- Lente: Koster (objetivo claro) / benchmarking (medalha do autor no Trackmania)   Camada MDA: dinâmica
- Gravidade: S4   Alcance: toda baixada vencida   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: `bestMs` e o fantasma só existem na `MakerLevel` local (`store.ts:24-26`). O fantasma fica fora do SKS1 por tamanho (HANDOFF,
  Onda 4), mas o tempo, um número, também não vai. A vitória mostra só "Tempo: Xs · Mortes: N" (`GameScene.ts:4141`).
- Por quê: "termine a fase" é uma meta fraca para quem já venceu. "Bata os 9,0 s da Ana" dá um motivo para repetir e conversar.
- Proposta: `share.t` = `bestMs` do autor no momento de compartilhar (inteiro de 0 a 3 600 000, saneado). Mostrar "⏱ Autor: 9,0 s" no cartão
  da baixada e, na vitória, "Você 8,4 s · Autor 9,0 s: VENCEU O AUTOR!". Fica natural junto com MOJ-05 e MOJ-06.   Dono sugerido: mp-melhoria-oficina

### MOJ-08: a nota só existe no cartão, depois de voltar ao hub, e ninguém convida a dar
- Lente: PENS (relação) / benchmarking (curtida no fim da fase do Mario Maker 2)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: toda baixada jogada; alimenta a ordem "Nota" e o MOJ-06   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: as caveiras ficam em `rating()` no cartão (`MakerScene.ts:285-323`). A vitória e a derrota não falam de nota
  (`GameScene.ts:4141`, `UIScene.ts:1178-1194`). Captura `14-favoritar-e-nota/01_hub_ordem_nota_1080x1920.png`: das 4 baixadas, todas jogadas,
  3 estão sem nota. É uma cena montada pelo e2e, então serve só de indício.
- Por quê: a ordem "Nota" só funciona se as pessoas derem nota. A opinião se forma quando a fase termina, não depois de voltar ao hub e
  procurar o cartão.
- Proposta: ao voltar de uma baixada ainda sem nota, rolar até o cartão dela e mostrar uma faixa de 4 s acima das caveiras ("Gostou de
  'Praia dos Piratas'? Dê sua nota"), sem bloquear a tela. Uma alternativa é pôr as 3 caveiras na tela de fim da baixada (Phaser, P).
  Dono sugerido: mp-melhoria-oficina

### MOJ-09: o Desafio sem fim usa os filtros da lista sem avisar
- Lente: Nielsen H1 (status visível)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Desafio sem fim com algum filtro ligado   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: `MakerScene.ts:331`: `endlessPool(this.codeList())`, e `codeList()` aplica a etiqueta escolhida e "★ Favoritas" (`:254-257`).
  O diálogo diz "Fases baixadas em sequência, sorteadas" e "N fases no sorteio" (`:334-342`), sem citar filtro. Com 10 baixadas e só 2
  favoritas, o jogador lê "2 fases no sorteio. Baixe pelo menos 3 fases para jogar o desafio sem fim." e o COMEÇAR fica desligado, o que
  contradiz o "BAIXADAS (10)" da aba. O recorde é um só (`endless.ts:11`), seja o sorteio de 3 fases fáceis ou de 20.
- Por quê: o sistema muda as regras por um estado que o jogador não vê, e o aviso o manda baixar fases que ele já tem.
- Proposta: quando houver filtro, uma linha "Sorteio: só ★ Favoritas · # Combate" e um botão "Usar todas as baixadas". Se o sorteio tiver
  menos fases que o mínimo por causa do filtro, trocar o aviso por "Tire o filtro ou favorite mais fases". Recorde guardado com o tamanho do
  sorteio ("12 fases, sorteio de 20").   Dono sugerido: mp-melhoria-oficina

### MOJ-10: os modais do hub estouram a borda e um toque fora apaga o código colado
- Lente: PLAY (usabilidade) / Nielsen H5   Camada MDA: estética
- Gravidade: S3   Alcance: todos os modais da Oficina (Nova fase, Jogar código, Compartilhar, Detalhes, Renomear)   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: `3-codigo-curto/01_compartilhar_1080x1920.png`: a caixa do código passa da borda direita do diálogo e a moldura fica cortada.
  A causa é que `.mk *{box-sizing:border-box}` (`MakerScene.ts:22`) não alcança `.mk-modal`, que é posto direto no `body` (`:746-757`).
  Assim, `width:100%` mais `padding` e a borda de 3 px estouram, e o mesmo acontece com o `input` de Nova fase e Renomear. Além disso,
  `pointerdown` no fundo fecha qualquer modal (`:755`). No celular, um toque fora depois de colar um código longo ou de escrever a descrição
  joga tudo fora, sem perguntar.
- Por quê: o diálogo de compartilhar é a vitrine da criação e está visivelmente quebrado. Perder o que foi colado é o tipo de erro que faz
  a pessoa desistir de receber a fase.
- Proposta: acrescentar `.mk-modal *{box-sizing:border-box}` ao CSS. No `modal()`, receber `{ sticky: true }` para Jogar código, Nova fase e
  Detalhes, que só fecham por Cancelar ou Esc, ou só fecham pelo fundo quando o campo está vazio.   Dono sugerido: mp-melhoria-oficina

### MOJ-11: há dois diálogos de compartilhar diferentes, e o do editor diz "Copiado" mesmo quando a cópia falha
- Lente: Nielsen H1 e H4   Camada MDA: estética
- Gravidade: S4   Alcance: compartilhar pelo editor e pelo hub   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: o editor copia sozinho e escreve "Copiado (N letras)" antes de saber se deu certo (`src/editor/editor.ts:2333-2337`:
  `writeText(code).catch(() => undefined)`), sem botão COPIAR e sem código curto. O hub não copia sozinho e tem COPIAR com "✓ COPIADO"
  só quando a cópia funciona (`MakerScene.ts:1042-1046`). Os textos também são diferentes ("Ele cola em 'Jogar código'" e "O amigo abre a
  Oficina, clica em…").
- Por quê: são dois jeitos de fazer a mesma coisa, e um deles mente sobre o resultado (num navegador sem permissão de área de
  transferência, o jogador manda uma mensagem vazia).
- Proposta: um único `shareDialog(uid)` em `src/maker/`, usado pelo hub e pelo editor, que também recebe o ENVIAR ↗ de SOC-07 e o MOJ-05.
  "Copiado" só no `then()`.   Dono sugerido: mp-melhoria-oficina

### MOJ-12: mundos não se compartilham, e a aba inteira é só para quem criou
- Lente: Expressão / benchmarking (Super Mundo do Mario Maker 2)   Camada MDA: dinâmica
- Gravidade: S4   Alcance: aba Mundos   Custo estimado: M
- Custo de desempenho: nenhum
- Evidência: "Mundos ficam só neste navegador." (`MakerScene.ts:492`). `src/maker/worlds.ts` não tem nada para codificar nem decodificar
  (grep por `encode`: 0). Capturas `6-mundos-do-criador/03_mundos_dois_1280x720.png` e `12_quatro_mundos_1280x720.png`: mapa bem feito,
  que ninguém mais vê.
- Por quê: um mundo de 5 fases é a maior obra que a Oficina permite, e é a única que não sai do aparelho.
- Proposta: "código de mundo" = SKS1 com `{ id:'world', name, levels:[ed…] }`. Só sai se todas as fases forem minhas e tiverem prova
  (baixadas entram com a identidade delas). Ao importar, as fases entram como baixadas, com `importCheck` em cada uma, e o mundo é criado.
  São 5 fases dentro de `MAX_CODE_BYTES` (1 MB, `tools.ts:203`). O código fica longo, então depende do link de SOC-07.
  Dono sugerido: mp-melhoria-oficina

---

**Falta de evidência (para o coletor, fora da contagem)**: todas as capturas em pé são de 1080×1920 com `deviceScaleFactor: 1`
(`scripts/oficina/e2e-onda1.cjs:400`), ou seja, uma largura CSS de tablet. Não há captura do hub nem do editor a 360–430 px de largura CSS,
que é o celular real. Por isso o layout do editor para telas pequenas (`@media (max-width:820px)`, `editor.ts:303`) nunca foi visto.
Também falta uma captura do editor em inglês (MOJ-01).

## O que está bom (não estragar)

- **Prova de conclusão bem comunicada**: o subtítulo do hub avisa ("Para compartilhar, vença a fase antes"), o cartão mostra
  "⚠ Falta vencer" e o compartilhar sem prova oferece "▶ FAZER A PROVA" em vez de só recusar (`MakerScene.ts:977-993`). A prova também
  respeita a condição de vitória (`16-prova-com-condicao/`).
- **Atualizar a fase compartilhada mantendo a identidade**: o aviso de versão diz o que muda ("o recorde sai; a nota e a favorita ficam")
  e trata os casos é minha, mesma versão e versão mais antiga (`MakerScene.ts:924-971`, `15-atualizar-compartilhada/`). É raro ver isso
  tão bem resolvido sem servidor.
- **Erros de armazenamento em linguagem de gente** em mundos, detalhes e criação ("armazenamento cheio ou bloqueado"). O MOJ-04 só pede
  que o importar use a mesma mensagem.
- **Foco preservado e acessibilidade nos botões**: `data-k` mantém o foco depois de redesenhar, e as caveiras e a estrela têm `aria-label`
  e `aria-pressed` (`MakerScene.ts:166-169`, `:290-317`). É uma base pronta para SOC-10 (controle).
- **Mapa dos mundos claro** (✓ ▶ 🔒 com trilha), com aviso antes de reordenar fases já vencidas (`6-mundos-do-criador/10_aviso_reordenar_1280x720.png`).
- **Desafio sem fim com regras explicadas em uma frase** e resumo no fim com "NOVO RECORDE!" (`5-desafio-sem-fim/05_fim_do_desafio_*.png`).
