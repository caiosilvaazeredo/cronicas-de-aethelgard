# Achados — mp-versus-partidas (rodada 1)

Lentes: PENS (competência e relação), Habilidade vs. Sorte e Escolhas Interessantes (Schell), cabo de guerra do Nidhogg (benchmark do gênero).
Fontes: só código e dados. Não rodei o jogo. Não há `validacao/multiplayer/` e o pacote `validacao/qualidade/rodada-2/` não traz nenhuma captura
do Versus jogando (lista de `capturas/telas/`: só menus). Por isso os números de duração e de virada abaixo são **contas feitas a partir das constantes**,
não medições.
Para não repetir `docs/qualidade/rodadas/2/achados/qa-social.md`: SOC-13 (CPU nunca defende, tiro só colado, sem dificuldade), SOC-04 (velocidade das
formas sem medição), SOC-14 (MODO TESTE) e SOC-02 (coluna do controle) continuam valendo e **não** estão repetidos aqui. VP-01 é um defeito novo da CPU,
diferente do SOC-13.

Regra do Versus, para ler os achados: golpe mata de uma vez (`armor` 0); quem mata ganha a vez (`GameScene.ts:2113`); quem tem a vez empurra a tela;
quem não tem fica preso na parte visível (`GameScene.ts:1063-1080`) e renasce 460 px à frente de quem tem a vez (`versusSpawnX`, `:1085-1094`).
Conta da corrida limpa na fase 1 (5 cenários de 1280 px, começo no cenário do meio, tile 3): 6400 − 70 − 2784 = 3546 px; caveira em pique
240 × 1,6 (`Fighter.ts:39`) = 384 px/s → **~9 s sem luta**. Cada troca de vez custa ~2,7 s ao renascido (600 ms de espera + 750 ms do Xamã + 320 ms + 1 s de
graça, `GameScene.ts:2115`, `:2266-2275`, `:2209`).

### VP-01 — CPU sem a vez não persegue quem passou por ela: fica empurrando a borda e pulando
- Lente: PENS (competência) / Koster (o adversário precisa jogar o mesmo jogo)   Camada MDA: dinâmica
- Gravidade: S2   Alcance: todo Versus contra o computador   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `src/game/cpu.ts:59-65`: a CPU sempre anda para o **próprio** objetivo e só luta se o rival estiver "no caminho"
  (`Math.sign(dx) === goal`) ou colado (`dist < reach`). `CpuWorld` (`cpu.ts:11-21`) não sabe quem tem a vez. Quando o humano tem a vez e pula por cima
  dela, `dx` troca de sinal e `fight` vira falso; a CPU corre contra a borda da tela onde `updateVersusScreens` a prende (`GameScene.ts:1077-1079`,
  `max = vb - 22` para quem não tem a vez) e o destravador pula a cada 0,25 s (`cpu.ts:105-112`, só quando `!fight`). Ela só volta a jogar quando o humano
  troca de cenário e ela é reposta à frente (`GameScene.ts:1041-1045`). O teste `src/game/cpu.test.ts` não tem caso de "rival passou por mim".
- Por quê: no cabo de guerra, quem não tem a vez **tem de perseguir e matar**. Sem isso, um único pulo por cima da CPU vale um cenário inteiro de graça:
  a CPU vira obstáculo, não adversária, e o Versus para quem joga sozinho não ensina nada (competência, PENS).
- Proposta: acrescentar `leader: () => number` e `index` ao `CpuWorld` (passar `() => this.leader` em `GameScene.ts:~818`). Em `read()`: se o rival tem a vez,
  o alvo é ele: `move = Math.sign(dx)`, `fight = level && dist < 600` (sem exigir `sign === goal`), sprint enquanto `dist > reach`. Se não há vez (`leader === -1`),
  manter o comportamento atual. Teste novo em `cpu.test.ts`: rival com a vez a +200 px atrás → `move` aponta para ele.   Dono sugerido: mecanica

### VP-02 — Osso Teimoso aparece na escolha do Versus, mas só funciona na história
- Lente: Escolhas Interessantes (Schell) / Confiança na regra   Camada MDA: mecânica
- Gravidade: S2   Alcance: tela `loadout` + todo Versus local   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `src/scenes/LoadoutScene.ts:27` põe `'stubborn'` em `COMBAT`; o efeito está em `src/scenes/GameScene.ts:2038`, que começa por
  `if (story && …)` (`story = this.mode === 'story'`, `:2035`). No Versus o poder ocupa uma das 3 vagas e não faz nada.
- Por quê: o jogador gasta 1/3 do seu loadout num poder morto e não tem como saber. Fere a justiça da escolha e a confiança no texto ("o golpe que te mataria só
  desfaz a transformação", `upgrades.ts:30`).
- Proposta: valer no Versus, mas com limite, porque num jogo de um golpe ele dobra a vida: trocar `story &&` por `(story || this.mode === 'versus') &&` e, no Versus,
  **uma vez por vida** (flag `stubbornUsed` no `Fighter`, zerada no `revive`) e proteção de 800 ms em vez de 1500 (`:2041`). Quem mata assim **não** ganha a vez.
  Alternativa mínima: tirar `'stubborn'` de `COMBAT`.   Dono sugerido: mecanica

### VP-03 — Martelada não atordoa o rival no Versus e atordoa o próprio ajudante
- Lente: Escolhas Interessantes / Habilidade vs. Sorte   Camada MDA: mecânica
- Gravidade: S3   Alcance: Versus com o poder Martelo   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `src/scenes/GameScene.ts:3270-3278` (`pound`) só percorre `this.enemies`; os jogadores ficam de fora. No Versus, `this.enemies` são os ajudantes
  (`summonAssist`, `:1652`), e não há teste de time: a martelada atordoa por 1,4 s o ajudante **de quem martelou**. A descrição promete "atordoa quem estiver perto"
  (`abilities.ts:41`).
- Por quê: o Martelo no Versus é poder de escolha sem efeito contra quem importa, e pune quem o usa perto do próprio ajudante.
- Proposta: no Versus, `pound` pula quem for do mesmo `team` e, no rival a menos de 150 px, aplica `knockback(dir, 420)` + `stun(350)` (não 1400: com golpe único,
  1,4 s de atordoamento é morte certa). Ajudante inimigo continua com 1400.   Dono sugerido: mecanica

### VP-04 — VENTANIA empurra 95 px/s sempre para um lado: um jogador fica ~1,7× mais rápido que o outro por 8 s
- Lente: Habilidade vs. Sorte (Schell)   Camada MDA: dinâmica
- Gravidade: S2   Alcance: todo Versus local e online (1 em 5 eventos)   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `src/scenes/GameScene.ts:1693-1700` (sorteio do evento e de `windDir`), `:1715-1716` (`f.body.x += c.windDir * 95 * dt` em todos), duração 8000 ms (`:1697`).
  Os objetivos são opostos (P1 → direita, P2 → esquerda, `checkGoal` `:4214-4215`). Em pique: 384 + 95 = 479 contra 384 − 95 = 289 px/s (1,66×); andando:
  335 contra 145 (2,3×). Em 8 s o favorecido ganha ~1500 px, quase meia fase (3546 px).
- Por quê: o sorteio decide quem avança, e o aviso ("o vento empurra para a direita") não dá ao prejudicado nada para fazer. É sorte que decide a corrida, não
  sorte que cria situações (Schell: a sorte deve dar "o que fazer", não "quem ganha").
- Proposta (escolher uma): (a) o vento sopra **contra quem tem a vez** (`windDir = leader === 0 ? -1 : leader === 1 ? 1 : sorteio`): vira um freio de recuperação
  e um momento de drama; (b) força 50 px/s e troca de lado a cada 2 s (seta piscando antes). Recomendo (a) com 70 px/s. Determinismo: só usa `leader`, que já está
  no resumo (`:3863`).   Dono sugerido: dinamica

### VP-05 — CHUVA DE OSSOS mata de uma vez e entrega a vez: ~24 ossos em 8 s
- Lente: Mortes injustas / Habilidade vs. Sorte   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todo Versus (1 em 5 eventos)   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `GameScene.ts:1719` (`chance(dt * 3)` → ~3 ossos/s), duração 8 s (`:1697`), aviso de 650 ms (`:1730`), área de 68 px (`:1734`, `|f.x - h.x| < 34`),
  morte direta com `killFighter(f, null, 'hit')` (`:1735`), que troca a vez (`:2113`). A sombra é boa, mas com 3 por segundo na tela inteira a sombra seguinte
  pode nascer em cima de quem acabou de desviar.
- Por quê: quem tem a vez e está correndo (o lado que já ganhou a disputa) perde tudo para um sorteio. A chuva fica mais punitiva para quem está à frente, mas de
  forma aleatória, não por mérito do outro.
- Proposta: 2 ossos/s (`chance(dt * 2)`), aviso 800 ms, e nunca duas sombras a menos de 140 px uma da outra no mesmo segundo. No Versus, osso tira a
  transformação (volta a caveira, `knockback` 380) e só mata a caveira; morte por osso não troca a vez se quem morreu **não** tinha a vez.   Dono sugerido: dinamica

### VP-06 — Fase e item do meio não são simétricos, e os lados nunca trocam na série
- Lente: Justiça (PENS relação) / Equilíbrio simétrico   Camada MDA: mecânica
- Gravidade: S2   Alcance: Versus em série (melhor de 3 é o padrão, `settings.ts:70`)   Custo estimado: M   Custo de desempenho: nenhum
- Evidência: começo simétrico (`versusStart: [3, 16]` em 49 fases, `level.ts`; espelho de 3 é 16 com 20 tiles), mas o item fixo do cenário do meio fica no
  tile 9 em várias fases (fase 1 `level.ts:315` osso = forma de tiro; Caverna `:357` tocha; `:492` osso): P1 a 6 tiles, P2 a 7 (64 px, ~0,17 s em pique,
  o bastante para pegar primeiro num jogo de golpe único). Em outras fica no tile 10 e favorece o P2 (`:398`, `:444`). No cenário do meio da fase 1
  (`level.ts:309`, `segments: [[0, 13], [15, 3], [18, 2]]`) o P1 nasce num chão de 13 tiles e o P2 numa ilha de 3 entre dois buracos. Só 11 usos de `mirror(`
  no arquivo. `PRÓXIMA RODADA` reinicia com os mesmos `devices` (`GameScene.ts:866`), então o mesmo jogador fica com a vantagem a série inteira.
- Por quê: um lado leva vantagem estrutural repetida em todas as rodadas; em "melhor de 3" isso pesa mais que a habilidade.
- Proposta: (1) item do meio no tile 9,5 (x = `tileX(s, 9) + TILE/2`) ou dois itens espelhados (9 e 10); (2) na série, trocar os lados a cada rodada (P1 nasce no
  tile 16 e corre para a esquerda), trocando só `team`/objetivo, sem trocar cores nem controles; (3) teste de unidade que confere, para cada fase de
  `versusLevels()`, que o cenário do meio é espelhado (`segments` e `versusItems`).   Dono sugerido: mecanica

### VP-07 — Formas de tiro: um projétil de 520–680 px/s mata do outro lado da tela
- Lente: Habilidade vs. Sorte / Escolhas Interessantes   Camada MDA: mecânica
- Gravidade: S3 (hipótese até medir)   Alcance: 3 dos 11 itens que caem do céu (`GameScene.ts:1579`) + itens fixos   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `characters.ts:156` (gnoll, osso 520 px/s), `:169` (tubarão, arpão 680 px/s), `:433` (gnomo, bolota 560 px/s) contra golpes de perto de 58–120 px
  (`:141-421`). O golpe único vale para projéteis. Defesa existe (`Fighter.blocksFrom`, `Fighter.ts:297`) e agachar desvia (`GameScene.ts:4696`), mas a 1280 px
  de tela um arpão a 680 px/s chega em ~1,1 s e o ataque recarrega em 0,2 s (`Fighter.ts:945`).
- Por quê: se a forma de tiro ganha sempre, pegar o osso decide a partida (liga com VP-06: o osso é justamente o item do meio da fase 1).
- Proposta: medir primeiro (CPU × CPU com VP-01 corrigido, 20 partidas por par de formas, como pede SOC-04). Se a forma de tiro vencer > 60%: no Versus,
  projétil de jogador some a 700 px do lançamento (`life`), recarga mínima de 0,6 s entre tiros e o **contra** (ataque no tempo certo) rebate o projétil, como a
  Espada Rebatedora faz hoje para quem a tem.   Dono sugerido: mecanica

### VP-08 — Ajudante: 25% dos itens que caem viram uma criatura com IA por 12 s, e a morte que ela causa vale a vez
- Lente: Habilidade vs. Sorte / Legibilidade do caos   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todo Versus   Custo estimado: P   Custo de desempenho: por partida (1 IA a mais por 12 s)
- Evidência: `GameScene.ts:1686` (`chance(0.25)` → orbe), evento AJUDANTES solta mais 2 (`:1706`); `summonAssist` (`:1641-1673`) sorteia entre 8 criaturas,
  inclusive tubarão (tiro) e minotauro, e usa `EnemyAI` com o rival como alvo; o golpe dela passa por `killFighter`, que troca a vez (`:2113`).
- Por quê: o ajudante sorteado pode ser decisivo (tubarão atira de longe) ou quase nada; e a vez passa a depender de quem pegou o orbe, não de quem lutou.
- Proposta: orbe a 15% (`chance(0.15)`); ajudante só de golpe de perto (tirar `shark`, `gnoll`, `sgnome` da lista); 8 s em vez de 12; morte causada pelo ajudante dá a
  vez ao dono **só se o dono estiver vivo e a menos de 640 px** (meia tela), senão a vez não muda.   Dono sugerido: dinamica

### VP-09 — Capa do Renascer: 2,4 s intocável a 460 px de quem tem a vez
- Lente: Equilíbrio de poderes / Virada (comeback)   Camada MDA: mecânica
- Gravidade: S3 (hipótese)   Alcance: Versus com o poder Capa   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: renascer acontece 460 px **à frente** de quem tem a vez (`GameScene.ts:1091`), com 1 s de graça (`:2209`); com a Capa, `protect(INVULN_TIME * 2)`
  (`:2326`) = 2400 ms (`config.ts:20`). Em pique (384 px/s) 460 px se cobrem em 1,2 s: com a Capa o renascido chega intocável e golpeia sem risco.
  Nada impede atacar estando protegido (`Fighter.invulnerable`, `Fighter.ts:207-209`, só bloqueia receber).
- Por quê: o renascer à frente já é a ferramenta de virada do cabo de guerra; a Capa a transforma em morte grátis de quem estava ganhando, e o líder não tem o que fazer.
- Proposta: no Versus, a Capa dá 1,6 s (`INVULN_TIME * 1.33`) e o efeito **acaba no primeiro ataque** do protegido (zerar `invulnUntil` em `startAttack`). Mostrar a aura
  piscando enquanto vale, para o líder saber quando não adianta golpear.   Dono sugerido: mecanica

### VP-10 — Poderes do loadout desiguais: 3 dos 10 quase não servem no Versus
- Lente: Escolhas Interessantes (Schell: "escolha óbvia não é escolha")   Camada MDA: mecânica
- Gravidade: S3   Alcance: tela `loadout`   Custo estimado: M   Custo de desempenho: nenhum
- Evidência: `LoadoutScene.ts:27-31`: 5 habilidades + 5 aprimoramentos. Machado precisa de árvore (`abilities.ts:48`, derruba árvore como ponte; no Versus o caminho
  já está aberto), Carregar levanta "chaves, ovelhas" (`:27`), sem uso contra o rival; Osso Teimoso está morto (VP-02); Martelo não atinge o rival (VP-03). Do outro lado,
  Reflexo (+110 ms na janela de 170 ms do contra, `GameScene.ts:1562`, `Fighter.ts:37`: janela 65% maior) e Capa (VP-09) são fortes. A CPU sorteia 3 sem olhar isso
  (`LoadoutScene.ts:184-187`).
- Por quê: com 3 vagas, a escolha boa é sempre a mesma; e quem escolhe pelo texto erra.
- Proposta: no Versus, Machado arremessa a lâmina uma vez por vida (300 px, mata); Carregar permite agarrar e arremessar o **item do chão** como projétil curto; Reflexo
  cai para +70 ms. A CPU prefere Reflexo/Rebatedora/Cambalhota. Sem medir não mexer em mais nada.   Dono sugerido: mecanica

### VP-11 — Sem limite de tempo nem regra de desempate; a série termina sem "ponto decisivo"
- Lente: Ritmo (curva de tensão) / Recompensa   Camada MDA: dinâmica
- Gravidade: S4   Alcance: todo Versus   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `checkGoal` (`GameScene.ts:4214-4215`) só termina por chegada; `series.ts` não tem tempo nem empate; `versusWin` (`:4219-4226`) mostra a mesma faixa
  "{0} LEVA A RODADA!" em qualquer rodada, inclusive em 1–1 no melhor de 3. Caos: primeiro item aos 6 s, primeiro evento aos 18 s (`:1679-1680`), contra ~9 s
  de corrida limpa: numa rodada sem luta o caos nem aparece; numa rodada travada ele aparece a cada 20–30 s sem fim.
- Por quê: falta o pico de tensão do ponto decisivo e um teto para partidas que empacam (dois jogadores que só defendem).
- Proposta: (1) faixa "PONTO DECISIVO!" quando os dois estão a uma vitória (`wins` = `needed − 1` para ambos), com a música subindo (já existe `duckMusic`/`jingle`);
  (2) depois de 90 s de rodada, "MORTE SÚBITA": a vez não troca mais por morte do ambiente e os eventos param, só luta; (3) primeiro evento aos 12 s.   Dono sugerido: dinamica

### VP-12 — Lacuna de medição: nenhuma partida de Versus foi gravada ou medida
- Lente: método (PLANO, "Evidência")   Camada MDA: —
- Gravidade: S4   Alcance: coletor / verificador   Custo estimado: M   Custo de desempenho: nenhum (só em teste)
- Evidência: `validacao/qualidade/rodada-2/capturas/telas/` só tem menus; não há `validacao/multiplayer/`. `src/game/series.ts` já soma `kos`, `counters`,
  `shifts`, `items`, mas nada exporta duração da rodada, número de trocas de vez nem causa da morte.
- Por quê: VP-04 a VP-10 estão baseados em contas a partir das constantes. Sem números não dá para saber se o ajuste piora a partida.
- Proposta: no modo DEV, `window.__versusLog` com, por rodada: duração, trocas de vez, mortes por causa (golpe, tiro, osso, ajudante, queda) e forma do matador;
  e um teste e2e `tests/e2e/versus-cpu.cjs` que roda CPU × CPU (depois do VP-01) 20 vezes por fase em velocidade acelerada e grava a taxa de vitória por lado
  (meta: 45–55%) e por forma.   Dono sugerido: verificador (coleta) / mecanica (log)

## O que está bom (não estragar)

- **O cabo de guerra está certo na base**: matar dá a vez, o renascido volta à frente de quem tem a vez (`versusSpawnX`), quem tem a vez empurra a tela e o HUD pinta a
  seta na cor do líder (`GameScene.ts:1007`, `:1022`). É a fórmula do Nidhogg, com virada natural e partidas curtas (~9 s de corrida limpa por fase).
- **Começo simétrico** (`versusStart: [3, 16]` em 49 fases) e **graça de 1 s ao renascer** (`:2209`) contra morte na hora de reaparecer.
- **Chuva de ossos com sombra e pausa no alto** antes de cair (`:1720-1730`): o aviso existe e é legível; só a frequência e a punição precisam de ajuste.
- **Caos determinístico**: evento, `nextDrop`, `nextEvent`, `windDir`, perigos e orbes entram no resumo do estado (`:3863`), e os sorteios passam pela semente comum.
  Nenhuma proposta acima mexe nisso: todas usam estado que já está no resumo.
- **CPU com atraso humano no contra** (0,12–0,20 s, `cpu.ts:71`) e que pula buracos: boa base para VP-01 e SOC-13.
- **Série melhor de 1/3/5 com tabela** de derrubadas, contra-golpes, transformações e itens (`series.ts`): já é a estrutura para VP-11 e VP-12.
