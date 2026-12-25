# Rodada 1 — mp-oficina-partidas (jogar fases de outros)

Lentes: justiça da prova de conclusão, curadoria sem servidor, desafio sem fim, fantasma, mundos do criador.
Para comparar: Super Mario Maker 1/2 (prova de conclusão, tempo do autor e recorde mundial, "curti"/"vaia" no
fim da fase, 100 Mario/Sem Fim, Supermundos compartilháveis, crédito ao autor) e LittleBigPlanet (coração e
etiquetas na saída da fase, nome do autor no cartão). Evidência só de código e capturas (o jogo não foi rodado).
Escala S1–S4 e formato de `docs/qualidade/PLANO.md` §2–3, com o campo **Custo de desempenho**.

### OP-01 — Código do editor da campanha entra como "Baixada" com prova de conclusão
- Lente: Justiça / Confiança   Camada MDA: dinâmica
- Gravidade: S2   Alcance: Jogar código, aba Baixadas, desafio sem fim, mundos   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: `src/editor/editor.ts:2577-2580` (`shareCode` gera `SKS1` com `id = this.def.id` e não pede
  prova); `src/scenes/MakerScene.ts:906-913` ("Jogar código" usa `decodeLevel` e importa sem olhar o `id`);
  `src/maker/store.ts:301` (`importMaker` grava `cleared: true` sempre). A Oficina promete o contrário em
  `MakerScene.ts:981`: "Assim todo mundo sabe que dá para chegar ao fim."
- Por quê: a prova é a única garantia de justiça sem servidor (como no Mario Maker). Basta mexer numa fase da
  campanha no editor, ou num código editado à mão, para chegar uma fase sem prova que parece provada e entra no
  sorteio do desafio sem fim. Isso fere o P2 ("morrer é culpa do jogador").
- Proposta: em `codeDialog`, `id === 'maker'` com `props.share` vale como "provada". Qualquer outro código
  entra com `cleared: false` e o selo `⚠ Sem prova`. `endlessPool` deixa de fora quem não tem prova, e o
  seletor de mundos avisa. Integridade mais forte (hash ou assinatura da prova) fica com `mp-oficina-anticheat`.
  Dono sugerido: dinamica (`store.ts`, `endless.ts`, `MakerScene.ts`)

### OP-02 — "Passar fase" sempre custa vida: uma fase troll ou chata derruba o desafio sem fim
- Lente: Fluxo / Justiça   Camada MDA: dinâmica
- Gravidade: S2   Alcance: desafio sem fim   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: `src/maker/endless.ts:108-114` (`endlessSkip` chama `endlessLose`); `src/scenes/UIScene.ts:449`
  "PASSAR FASE (−1 VIDA)"; captura `validacao/oficina/5-desafio-sem-fim/04_pausa_passar_fase_1280x720.png`.
  Não existe "não mostrar de novo": a fase volta na próxima volta do sorteio (`endless.ts:81-89`).
- Por quê: no sem fim a fase é sorteada, ninguém escolheu jogar aquela. A prova mostra que dá para vencer,
  não que a fase é justa ou divertida. Uma armadilha invisível perto da chegada ou uma fase de 40 cenários
  vazios custa vida ao jogador sem que ele tenha errado. O 100 Mario Challenge (SMM1) deixava pular de graça.
- Proposta: pular é de graça antes de qualquer morte na fase, ou depois de 3 mortes nela; nos outros casos
  custa 1 vida, como hoje. Na pausa, "PASSAR E TIRAR DO SORTEIO" põe a fase numa lista local de ocultas
  (`skullshift.maker.endless.v1` ganha `hide: uid[]`, com até 60), e `endlessPool` filtra essa lista.
  Dono sugerido: dinamica

### OP-03 — Recorde do sem fim junta partidas que não dá para comparar
- Lente: Competência (PENS) / Clareza   Camada MDA: dinâmica
- Gravidade: S3   Alcance: desafio sem fim   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: `endless.ts:128-136` (um único `best`, seja qual for o sorteio); `endless.ts:81-89` (com 3 fases o
  sorteio repete sem fim); `MakerScene.ts:258-259` + `331` (o sorteio respeita em silêncio o filtro de
  etiqueta e de favoritas); captura `01_hub_caixa_desafio_1280x720.png` (mostra só "4 fases no sorteio").
- Por quê: 30 fases vencidas num sorteio de 3 fases decoradas valem o mesmo que 30 fases diferentes. E o
  jogador não vê que o filtro "Difícil" mudou o sorteio. O recorde perde o sentido como meta.
- Proposta: guardar o recorde por faixa de sorteio (3–5, 6–14, 15+ fases) e na caixa escrever "Recorde
  (sorteio de 6–14): N". Mostrar o filtro ativo ("Só #Difícil · ★ Favoritas"). Quando o sorteio der uma volta
  completa, avisar "Volta completa!" no fim da fase.   Dono sugerido: dinamica

### OP-04 — Nota e favorita só no cartão; as fases do sem fim nunca recebem nota
- Lente: Recompensa / Curadoria   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Baixadas, sem fim, mundos   Custo estimado: M
- Custo de desempenho: nenhum
- Evidência: `MakerScene.ts:292-327` (nota só em `rating()` do cartão); `MakerScene.ts:369-383` (o resumo do
  sem fim mostra só o número de fases, não quais foram); `GameScene.ts:4142` (a vitória da Oficina não tem
  nota).
- Por quê: o melhor momento para avaliar é logo depois de jogar, como o "curti/vaia" do Mario Maker e o coração
  do LBP na saída da fase. Hoje, depois de 12 fases no sem fim, o jogador não sabe qual era aquela fase boa,
  e a ordem por Nota (a única curadoria local) fica vazia.
- Proposta: na tela de vitória ou falha de uma baixada (fora do teste do editor), mostrar uma linha com 💀💀💀 e
  ★, que chama `setMakerStars`/`setMakerFav`. O resumo do sem fim lista as fases jogadas (nome, ✓/✖) com o
  mesmo botão. Fase com nota 1 sai do sorteio do sem fim por padrão.   Dono sugerido: dinamica

### OP-05 — Baixada sem meta: nem tempo nem fantasma do autor
- Lente: Desafio / Objetivos claros (fluxo)   Camada MDA: estética (Desafio)
- Gravidade: S3   Alcance: toda baixada   Custo estimado: P (tempo) / M (fantasma)
- Custo de desempenho: nenhum (tempo) / por partida (fantasma, que já existe para o recorde próprio)
- Evidência: `store.ts:377` (`props.share` leva só `{o, r}`); `store.ts:25-26` e HANDOFF (o fantasma fica
  "fora do SKS1 e das baixadas"); `GameScene.ts:4427-4440` (o fantasma só aparece depois de o jogador
  vencer a fase uma vez); `MakerScene.ts:442` (o cartão mostra só o recorde próprio).
- Por quê: o Mario Maker mostra o tempo de quem fez a prova e o recorde. Isso dá uma meta logo na primeira
  jogada e mostra que a prova foi de verdade. Hoje a primeira partida de uma baixada não tem referência.
- Proposta: `shareEd` grava `props.share.t = bestMs` (inteiro, com teto; `sane.ts` limpa o valor). O cartão
  mostra "⏱ Autor: 42,3s" e a vitória mostra "Você: 39,8s · Autor: 42,3s". O fantasma do autor no código fica
  opcional ("Levar meu fantasma", até 8000 letras), decidido junto com `mp-oficina-rede` por causa do tamanho
  do código.   Dono sugerido: dinamica

### OP-06 — O autor não aparece em lugar nenhum
- Lente: Relação (PENS) / Expressão   Camada MDA: estética (Expressão, Companheirismo)
- Gravidade: S3   Alcance: cartão, partida, sem fim, mundos   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: `store.ts:377` (`share.o` é o uid da fase, não um nome); `MakerScene.ts:385-460` (o cartão não tem
  autor); captura `5-desafio-sem-fim/02_jogo_linha_vidas_1280x720.png` (título da fase sem "por …").
- Por quê: em jogos de criação, o crédito é a principal recompensa de quem cria (Mario Maker e LBP mostram o
  autor em todo lugar). Sem nome, receber uma fase de um amigo é igual a receber de qualquer pessoa.
- Proposta: um apelido de criador (até 16 letras, guardado uma vez no hub) vai em `props.share.a`. O cartão e a
  faixa do título mostram "por Fulano". O texto passa pelo mesmo saneamento de `desc`, e o filtro de texto
  ofensivo fica com `mp-oficina-anticheat`.   Dono sugerido: dinamica

### OP-07 — O criador não recebe nenhum retorno de quem jogou
- Lente: Feedback / Laço social   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Minhas fases   Custo estimado: M
- Custo de desempenho: nenhum
- Evidência: `store.ts:248-267` (`deathsBy`, jogadas e vitórias são só deste navegador); para o autor, o
  cartão (`MakerScene.ts:434-448`) mostra só as próprias mortes de teste.
- Por quê: o "cenário mais mortal" e a % de vitórias são justamente o que um criador quer saber dos amigos
  (no Mario Maker há taxa de conclusão e mapa de mortes). Sem servidor, esse laço nunca fecha.
- Proposta: um "código de resposta" curto que o jogador copia no fim de uma baixada: `SKR1-` + uid/versão da
  fase + venceu? + tempo + mortes por cenário + nota (cerca de 40 letras). O autor cola o código em "Jogar
  código". `store.ts` soma em `MakerLevel.feedback` (contadores com teto, um por código repetido) e o cartão
  mostra "Amigos: 3 jogaram, 1 venceu, ☠ cenário 4".   Dono sugerido: dinamica

### OP-08 — Mundos do criador não dá para compartilhar e aceitam fase sem prova
- Lente: Expressão / Coerência   Camada MDA: dinâmica
- Gravidade: S3   Alcance: aba Mundos   Custo estimado: P (prova) / G (compartilhar)
- Custo de desempenho: nenhum
- Evidência: `src/maker/worlds.ts:3-4` ("fica só aqui … sem código"); `MakerScene.ts:647-655` (o seletor lista
  todas as fases, inclusive Minhas fases com "⚠ Falta vencer").
- Por quê: um mundo é a obra completa do criador (como os Supermundos do Mario Maker 2), mas hoje só quem
  criou consegue jogar. E um mundo pode travar na fase 2 se ela não tiver prova.
- Proposta: (1) agora: no seletor, desligar o ＋ para fases sem prova, com a dica "vença antes". (2) depois:
  "Código do mundo" = nome + até 5 códigos `SKS1` provados num só pacote. Importar cria as baixadas e o
  mundo de uma vez. O tamanho do pacote fica com `mp-oficina-rede`.   Dono sugerido: dinamica

### OP-09 — No sem fim aparecem duas vidas na tela e a linha nasce por cima do título
- Lente: Clareza do HUD (Nielsen: visibilidade do estado)   Camada MDA: estética
- Gravidade: S3   Alcance: toda fase do sem fim e dos mundos   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: captura `5-desafio-sem-fim/02_jogo_linha_vidas_1280x720.png`: "♥ 5 · FASE 1" no centro, por cima
  da faixa "OFICINA", e "x ∞" no canto ao mesmo tempo. Código: `UIScene.ts:334-345` (y = 58) e
  `UIScene.ts:1013-1020` (∞ quando as vidas da fase são infinitas).
- Por quê: ♥5 e ∞ juntos deixam a dúvida: "morrer custa ou não?". E logo no primeiro segundo, que é quando o
  jogador lê a regra, o texto aparece sobreposto.
- Proposta: durante o sem fim, `setLives(r.lives, ENDLESS_LIVES_MAX)` troca o ∞ pelas vidas do desafio, e a
  linha central mostra só "Fase N". A linha do desafio espera o título da fase sumir (ou desce 40 px enquanto
  o título está na tela).   Dono sugerido: estetica

### OP-10 — As miniaturas são quase iguais e não ajudam a escolher
- Lente: Descoberta / Curiosidade   Camada MDA: estética (Descoberta)
- Gravidade: S4   Alcance: todos os cartões   Custo estimado: P
- Custo de desempenho: nenhum (canvas pequeno, desenhado uma vez por render)
- Evidência: `MakerScene.ts:1074-1100` (só céu, água e chão); captura
  `14-favoritar-e-nota/04_hub_baixadas_notas_1280x720.png` (quatro faixas lisas). O cartão também não diz
  quantos cenários a fase tem.
- Por quê: sem servidor, a miniatura e o cartão são tudo o que o jogador tem para decidir o que jogar.
- Proposta: na miniatura, pontos coloridos para inimigos (vermelho), itens/formas (amarelo), perigos
  (laranja) e a chegada (⚑). No cartão, o selo automático "N cenários" (e o tempo do autor, OP-05).
  Dono sugerido: estetica

### OP-11 — "Jogadas" conta cada recomeço, e a % de vitórias fica baixa demais
- Lente: Feedback honesto   Camada MDA: dinâmica
- Gravidade: S4   Alcance: cartão das baixadas e das minhas fases   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: `GameScene.ts:363` (`playedMaker` em todo `create` que começa do início); `GameScene.ts:873-876`
  (`restartMatch` recria a cena) e `GameScene.ts:4024-4026` (a falha do desafio recomeça a fase sozinha).
  Por isso, 1 vitória depois de 9 recomeços aparece como "Vitórias: 10%".
- Por quê: o número parece "a fase é injusta" quando, na verdade, é "eu tentei muito". Isso distorce a nota e
  o "cenário mais mortal".
- Proposta: chamar o rótulo de "Tentativas" (11 idiomas, com `retext.py`), ou contar uma jogada por entrada
  vinda do hub ou do sorteio e deixar de contar os recomeços.   Dono sugerido: dinamica

## O que está bom

- Prova de conclusão bem amarrada no fluxo normal: só vale do início, com a condição cumprida
  (`store.ts:220-239`, `rules.ts:102-105`), e qualquer mudança de jogo pede a prova de novo (`store.ts:193-211`).
  Nome, descrição, música e luz não pedem prova, e isso está certo.
- O sem fim é sólido como base: sorteio sem repetir até acabar a lista, sem repetir a última fase na virada
  (`endless.ts:48-57`), vida extra com teto, a morte que já falhou o desafio não cobra duas vezes
  (`rules.ts:114`), e o sorteio já respeita os filtros (curadoria grátis).
- O fantasma do recorde é barato e bem pensado: 100 ms, varint, teto de 8000 letras, decimação, saneado na
  leitura, desligado no sem fim (`ghost.ts`, `GameScene.ts:4427-4440`). Custo por quadro desprezível.
- Atualizar uma compartilhada mantém nota, favorita e jogadas, e o recorde sai junto com a fase que mudou
  (`store.ts:405-425`). É o comportamento esperado.
- Mundos: progresso em sequência, reordenar avisa antes de apagar o progresso, fases apagadas saem sem
  quebrar nada (`worlds.ts:41-60`, `MakerScene.ts:664-666`).
- Tudo funciona sem rede, e cada valor que vem de fora passa por saneamento (`saneMaker`, `saneWorlds`,
  `saneGhost`).
