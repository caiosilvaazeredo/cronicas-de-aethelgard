# Skullshift — manual para continuar o desenvolvimento

Este arquivo existe para que outra sessão (ou outro agente) retome o trabalho de onde parou.
Mantenha-o atualizado a cada etapa concluída (seção "Estado atual" e "Próximos passos").

## Como rodar e testar

- Projeto: `skullshift/` (Phaser 3.90 + TypeScript + Vite). `npm install`, `npx vite --port 5173`.
- Typecheck: `npx tsc --noEmit`. Build: `npm run build` (gera `dist/`).
- Sprites do Tiny Swords **não vão para o git** (licença). Importe com
  `scripts/import-assets.sh <Enemy_Pack.zip> <Free_Pack.zip> [fonte.zip]`. Sem eles o jogo não carrega.
- Testes: scripts Playwright (Chromium já instalado: `require('playwright')`). O jogo expõe
  `window.__skullshift` (Phaser.Game). Padrão usado:
  ```js
  await p.evaluate(() => window.__skullshift.scene.getScenes(true)[0].scene.start('game', { mode: 'story', devices: ['kb-full'], level: 31 }));
  const G = (f) => p.evaluate(`(()=>{const s=window.__skullshift.scene.getScene('game');${f}})()`);
  await G(`s.players[0].invulnUntil=1e12; s.players[0].body.reset(2*1280+230, 200); return 1`);
  ```
  O navegador headless é lento: use esperas generosas. Screenshots sempre fora do repositório.
- Testes de unidade e de dados (sem navegador): `npx vitest run`. Plano em níveis em
  `tests/PLANO_DE_TESTES.md`; o que cada rodada achou e corrigiu em `tests/LOG_DE_TESTES.md`.
  Testes que leem os dados do jogo no Node usam `import './setup-node'` e
  `vi.mock('phaser', async () => await import('./phaser-stub'))` (ver `src/test/`).
- Publicação: o build vai para o artifact `https://claude.ai/artifact/96uAumw96ztrwHyGgi2pLh`
  (publicar `dist/index.html` com `files: {"assets/index-XXXX.js": "dist/assets/index-XXXX.js", "<js antigo>": null}`).
- Branch de trabalho: `claude/gallant-ride-fznqjf`.

## Pedidos do usuário que guiam tudo (resumo)

- Mundo dividido em **9 áreas** + **ilha central** (Santuário do Xamã), estilo mapa do Super Mario Wonder.
  Cada área: **pelo menos 10 fases**, um **rei** (personagem do Enemy Pack) com luta de estilo próprio,
  **variantes de inimigos** (paleta à mão, elite maior com armadura, acessórios em pixel art, habilidades).
- Ordem: Ilhas da Maré → Pradaria dos Ossos (fixas), depois as outras em qualquer ordem. O reino
  das asas (Colmeia Real / Reino da Noite) só abre depois do acordo dos Príncipes.
- **Lore estilo Shadow of the Colossus**: o Xamã Hex diz que cada rei guarda um fragmento da Coroa dos
  Ossos; na verdade cada rei é um **selo** da prisão dele. Pistas **sutis** (correntes partindo no mapa,
  céu escurecendo sobre o santuário, falas ambíguas). Só a caveira (Ossian) e o Xamã conversam na história
  (exceção: falas de chefes durante a luta, como os Príncipes).
- **Memórias**: além dos fragmentos, a caveira recupera a memória aos poucos (uma memória por rei).
- **Final**: a caveira vira o **aldeão (Pawn do Free Pack)**. Escolha: **enfrentar o Xamã** (se vencer,
  volta a ser a caveira — preso, mas o mundo livre) ou **voltar para casa com a ajuda do Xamã**
  (e o mundo todo fica dominado por ele).
- Arte: sempre o mais próximo possível da estética do Tiny Swords. Se algo gerado ficar ruim,
  não forçar: trocar por recolor de uma arte existente ou algo mais simples.
- O usuário pediu para **não fazer perguntas por enquanto** e construir os mundos completos.

## Arquitetura (onde está cada coisa)

| Arquivo | O quê |
|---|---|
| `src/game/level.ts` | `LevelDef` e todas as fases (`LEVELS`). Secretas sempre no fim. `levelFor()` troca o último cenário pela arena do chefe no modo história. |
| `src/game/areas.ts` | As 9 áreas + centro: fases (ids), rei, posição no mapa do mundo, regra de liberação. `AREA_GOAL = 10`. |
| `src/scenes/WorldScene.ts` | Mapa do mundo (ilha central, áreas, correntes/selos). |
| `src/scenes/MapScene.ts` | Mapa de uma área (faixa rolando com as fases; vagas vazias "em construção"). |
| `src/game/progress.ts` | Saves (3 slots, `done` = ids concluídos, `pact`, `gifts`, `secrets`). |
| `src/game/variants.ts` | Variantes de inimigos (paleta, elite, acessórios, habilidade). Ids em `VariantId` (`characters.ts`). |
| `src/game/ai.ts` | IA dos inimigos (habilidades `charge`, `burrow`; nado livre). |
| `src/game/sea.ts` | Maré (automática/alavancas/manual), caixotes, tábuas, canhões, águas-vivas, corais, casco, mastro, farol; tilesets `tiles_sand` e `tiles_ship` (recolor do `tilemap`). |
| `src/game/boss.ts` | Base dos chefes (entrada Mega Man, barra, padrões, perigos, derrota). |
| `src/game/sharkking.ts` | Rei Tubarão-Arpão (arena da maré). |
| `src/game/princes.ts` | Luta dos Príncipes + acordo. |
| `src/game/puzzle.ts` | Chave e porta (escadas, molas, blocos de cor, pedras, árvores, ovelhas, placas, portões, **caranguejos**). |
| `src/game/shmup.ts` | Regras das fases de voo (montaria e poderes conforme o acordo); as partes ficam em `src/game/flight/`. |
| `src/data/lore.ts` | Capítulos (`CHAPTER_BY_ID`), variantes por acordo (`<id>_bee`), epílogo. |
| `src/scenes/GameScene.ts` | Junta tudo (fase, inimigos, sistemas, chefes, maré `this.level.waterY`). |

Convenções: água tem altura dinâmica (`level.tide`, `level.waterY`, `level.deathY`); nunca usar
`WATER_Y`/`DEATH_Y` direto no `GameScene`. Pixel art em código usa `Px` (`src/ui/pixelart.ts`)
com escala 2 ou 3 e contorno `0x1d1a2b`. Recolor à mão: `recolorSheet` com a tabela de cores
originais (extraídas com PIL do PNG).

## Estado atual

- **Todas as 9 áreas completas** (10 fases + rei cada) e o centro (6 fases, final com o Xamã). 96 fases + 1 secreta.
- Reis: Tubarão (`sharkking.ts`), Gnoll (`gnollking.ts`), Gnomo/Goblin/Lagarto (`kings.ts`), Aranha-Rainha e
  Minotauro (`boss.ts`), Príncipes (`princes.ts`), Diabrete e reis das asas (voo, `shmup.ts`), Xamã (`shamanboss.ts`).
- Variantes: ~30 em `variants.ts` (todas as áreas). Inimigos 'wing' dependem do acordo (`GameScene.resolveWing`).
- Mecânicas genéricas: `FieldSystem` (manada, rochas/toras, gêiseres, cogumelos, desabamento/meteoros),
  `SeaSystem` (maré de água/lava, caixotes, tábuas, canhões, casulos/águas-vivas, corais/espinhos),
  escuridão com tochas (`haunt.torches`), submerso (`undersea` + `underseaAs`), pântano (`swamp`), céu de brasa (`ember`).
- Memórias (`MemoryScene`) e final (`StoryScene` + `REVELATION`/`ENDING_FREE`/`ENDING_HOME`).
- Varredura automática: todas as fases carregam sem erro.
- `scripts/check-reach.cjs`: verificador de alcance (pulo/pulo duplo/molas/cogumelos/vento/escadas/caixotes) em
  todas as fases de plataforma. Com pique, todas passam; sem pique, só a Escadaria (exige pique, de propósito)
  e a Biblioteca (pontes-fantasma de alavanca, que o verificador não simula). Rode depois de mexer em fases.
- Fundos por área em parallax (`Level.areaBackdrop`, escolhido pelo tileset).
- Defesa sem escudo: **meia-lua** (`guard_arc`, `BootScene.makeGuardArc`) que só protege a frente.
  **Contra-golpe**: apertar ATAQUE até 170 ms antes do golpe (`Fighter.parries`, `PARRY_MS`) quebra a
  defesa do atacante corpo a corpo (`GameScene.resolveMelee` → `guardBreak`) e devolve projéteis
  (laço de projéteis em `GameScene`). Efeito em `GameScene.parryFx`. Placa de dica na fase 1.
- **Caixa de reserva** (como no Mario): `GameScene.reserves/dropReserve/updateReserve`, HUD em `Hud.setReserve`
  (caixa tocável no topo), tecla em `controls.ts` (`reserve`: R/Tab, vírgula, SELECT), salva em `progress.reserve`.
  Agachar + pegar guarda; pegar item já transformado manda a forma atual para a caixa (se vazia); ao renascer
  o item cai sozinho. Desligada em voo, submerso, final e secreta (`reserveOn`).
- **Carregamento**: `PreloadScene` (carrega o mínimo) → `BootScene` (cena animada + dica + barra) → menu.
  `LoadingScene` é a tela de entrada de fase (MapScene/HowTo → `loading` → `vn`/`game`). Cenas em
  `ui/loading.ts` (`loadingVignette`: perseguição, fuga, transformação, voo, desfile, ovelha, rei) e textos em
  `data/tips.ts` (DICA / CURIOSIDADE / BOATO, gerais ou por área). A tela inicial reutiliza `loadingVignette`.
- **Transformação**: `GameScene.shiftSpin` (clone do corpo gira e acelera, três raios roxos em espiral, clarão
  no meio com a troca, anel e faíscas no fim). O corpo real fica com `Fighter.shiftHide`.
- **Água**: textura `waves` = reflexos retos de pixel (nada de arcos); duas camadas correm devagar em sentidos opostos e cintilam em contratempo; texturas `water_top` (espuma ondulada) e `water_grad` (profundidade) em `BootScene`; camadas e
  brilhos em `Level.water`. **Farol**: `SeaSystem.drawLighthouse` empilha duas `bld_red_tower` + fogueira.
- **Equipe de música**: rodada 1 aprovada (`docs/musica/rodadas/1/RELATORIO.md`); rodada 2 (sete escolas) em `rodadas/2/`.
- **Instrumentos da trilha** (vale sobre o que segue): a partitura é a duas vozes, mas cada música toca com o conjunto dela
  (`ensembles.ts` -> `vestir` em `ensemble.ts`), por pedido do dono. Amostras em `public/assets/sf`, baixadas só quando a música
  usa (`learn`/`prepareMusic` em `music.ts`; sem internet o duo cobre). Só o menu é fixo em ocarina e violão.
- **Música** (`music.ts` + `score.ts` + `themes/`): só OCARINA e VIOLÃO clássico (amostras FluidR3_GM em
  `public/assets/sf`, essa pasta VAI para o git), mais a batida na caixa do violão (`golpe`, sintetizada).
  Nada mais é gerado por família de arranjo: cada área/chefe/voo tem uma **partitura escrita** em `src/game/themes/`
  (guia em `docs/musica/GUIA.md`). `niveis.ts` diz que fases cada tema cobre; `score.test.ts` é o contrato.
  A do menu (`themes/menu.ts`) é a aprovada pelo dono: um teste compara nota por nota.
  **Troca sem corte**: `playMusic` agenda a música nova para o próximo compasso; `setMusicStage` muda a etapa
  no próximo par de compassos (voo: decolagem, ondas, auge, chefe; chefes: partes da barra, `bossMusicHp`).
  Medir: `scripts/musica/analisar.mjs`; ouvir fora do jogo: `scripts/musica/gravar.cjs`.
- **Defesa**: só no botão (o jogador NÃO defende andando para trás; a IA sim). Contra: toque NOVO de ATAQUE
  no tempo certo (`Fighter.parries`, `attackPressAt`, janela `PARRY_MS` + aprimoramento). Recuar ou defender não conta;
  apertar sem parar (toques a menos de 0,3 s) não abre a janela. Nas fases de tiro, `noteAttack` registra o disparo.
- **Versus** (`GameScene.updateChaos`): itens caem do céu a cada ~10 s; eventos aleatórios a cada 20–30 s
  (VENTANIA, CHUVA DE OSSOS com sombra no chão, CHUVA DE ITENS, GRAVIDADE BAIXA, AJUDANTES); orbe roxo
  chama um ajudante (criatura do time de quem pegou, 12 s, `summonAssist`). P1 (WASD) também pula no Espaço.
- **Luta final pelos 9 mundos** (`game/finale.ts`): o Xamã tem uma barra (6 golpes) por mundo. Cada mundo é uma
  arena própria (`finaleWorldDef`: chão/céu/clima do mundo); a caveira vira um lacaio daquele mundo
  (`GameScene.becomeMinion`) e o rei daquele mundo luta ao lado (`spawnFinaleAlly`, personagens `ally_*` feitos
  com a arte dos reis por `makeFinaleAllies`; o alvo da IA é um "fantasma" invisível que segue o Xamã; os golpes
  dos aliados acertam o chefe via `BossHost.allies`). Barra derrubada: `ShamanBoss.defeat` fala a linha do
  mundo, abre um vórtice e chama `host.teleport` → `GameScene.finaleTeleport` reinicia a cena com
  `finalePhase + 1` (vidas cheias a cada mundo; se as vidas acabam, recomeça no MESMO mundo). Golpes por barra:
  Fácil 4, Padrão 6, Difícil 8. No 9º mundo a derrota é a normal (epílogo livre).
  Reis aliados em tamanho de chefe (`FinaleWorld.size`: um boneco maior copia o desenho; o corpo real fica
  invisível) e com golpe especial a cada 7 s (salto que cai sobre o Xamã: `FinaleWorld.special`). Chegam
  depois da fala de entrada (`BossHost.onFightStart`).
- **Diário de Ossian** (`JournalScene`, botão DIÁRIO ou tecla L no mapa do mundo): rever memórias vistas
  (`memory-N` em `seen`), progresso por mundo (fases, presentes, bônus, rei) e ouro/habilidades/aprimoramentos.
- **Conquistas** (`achievements.ts`): 24, conferidas pelo save (`check`); contadores em `progress.stats`
  (`addStat`: kills, parries, shifts) e lista em `progress.ach`. `announceAchievements(scene)` mostra o aviso
  (fases, Empório, mapa do mundo). Página 2 do Diário. No modo livre nada é marcado.
- **Créditos** (`CreditsScene`): depois de qualquer final (StoryScene → credits → world) e pelo botão CRÉDITOS na
  tela inicial. Lista arte (Tiny Swords/Pixel Frog), fontes, Phaser, soundfont FluidR3 e inspirações.
- **Empório no mapa**: casinha amarela com a ovelha entre a Maré e a Pradaria (`WorldScene.drawShop`).
  Cada mundo tem um 5º padrão do Xamã (`ShamanBoss.worldPower`): chuva marcada (água, veneno, teia, bolotas,
  pedras, meteoros na diagonal), toras rolando, gêiseres de fogo ou rajadas em duas alturas (ondas/ferrões).
- **Poderes por jogador** (`GameScene.perks`, `hasPerk`, `applyPerks`): na história vêm do save (habilidades
  liberadas + aprimoramentos comprados); no versus vêm da `LoadoutScene` (HowTo → loadout → loading → game,
  `data.loadouts`), até 3 por jogador entre as habilidades e os aprimoramentos de luta já conquistados.
  PODERES: MEUS/TODOS (tecla T / botão, Y no controle): TODOS mostra também os não conquistados, com o mesmo limite de 3.
- **Espada Rebatedora** (`deflect`, Empório, 70 ouro): o golpe de espada rebate qualquer projétil de volta
  para quem atirou (laço de projéteis em `updateProjectiles`).
- **HUD**: caixa de reserva é uma moldura de madeira logo depois do nome do jogador (em pé: entre o MENU e as
  vidas), com "RESERVA" em cima e a tecla embaixo.
- **Dificuldade**: Fácil (10 vidas), Padrão (6), Difícil (3) — `deathLimit`. Tela de saves responsiva em pé.
- **Teclado no celular**: `config.hasKeyboard()` — só aparece depois de uma tecla física ser apertada.
- **Mapa do mundo**: áreas trancadas no escuro; o Santuário fica numa ilha num mar interno (LAND), coberto
  por tempestade com relâmpagos até ser liberado.
- **Áreas bônus (uma por mundo)**: fases `secret` com `bonus: { area, after, landmark, scale }` (Árvore Oca + `BONUS_LEVELS`
  feitas por `bonusLevel` a partir de 3 plantas em `BONUS_PLANS`). Aparecem no mapa da área depois da fase `after`
  (`MapScene`, trilha dourada + desenho do lugar); `areaOfLevel` devolve a área do bônus. Presentes = ouro.
- **Área bônus**: `LEVEL_HOLLOW` ('hollowtree', secret) — Árvore Oca, no mapa da Maré depois da Maré Alta.
  ATENÇÃO: código antigo usa `LEVELS.findIndex(l => l.secret)` para a fase 'retro'; ela tem de continuar
  sendo a primeira secreta da lista.
- **Tela inicial**: vila só de casinhas; o Xamã escolhe um morador e o transforma de longe. A chama da mão dele foi recortada do próprio sprite (`sheets.makeShamanOrb`: folha `shaman_orb` + `shaman_idle_noorb` com a mão vazia); na animação de ataque ela sai da mão e voa até o alvo (`MenuScene.zap`:
  raio roxo, giro de raios, mesmo sprite troca de forma).
- **História dentro das fases** (`data/beats.ts`): `BEATS[idDaFase] = [[cenário, 's'|'x'|'f', texto], ...]`.
  's' caveira (balão), 'x' Xamã de longe (balão no alto), 'f' lampejo de memória (tela sépia, vulto do aldeão,
  `GameScene.memoryFlash`). Dispara ao chegar ao cenário (`GameScene.updateBeats`; no voo, por tempo).
  Toda fase nova precisa de: capítulo em `lore.ts` (≥4 falas) + entradas em `beats.ts`.

## Ideias para continuar

- Balancear dificuldade jogando de verdade (os testes automatizados tiram vida dos chefes direto).
- Mais variedade visual por área (decorações próprias), mais segredos/presentes nas fases.

## Robôs de teste (scripts/bots)
- `node scripts/bots/bot.cjs <perfil> <segundos> <offset> [quantas] [tag]` com o servidor `npx vite --port 5173` no ar.
  Perfis: agressivo, cauteloso (defende e tenta o contra com um ataque isolado), explorador (pulo duplo, itens, reserva), caotico (teclas aleatórias), retrato (iPhone em pé).
- `scripts/bots/run.sh` roda os 5 em duas levas (no máx. 3 navegadores juntos: cada um usa ~1,6 GB). `python3 scripts/bots/resumo.py` junta os `rel_*.json`.
- Nas fases de voo o "progresso" sai 0 e "parado" alto: o robô lê `players[0]`, mas quem voa é o `shmup` (artefato da medição, não trava).
- Achado da rodada: nas fases de voo densas dava para morrer no primeiro segundo; agora o voo começa com 2 s de invencibilidade.

## Idiomas (src/i18n)
- 12 idiomas: pt-BR (origem), pt-PT, en, es, fr, de, it, pl, tr, ru, ja, zh-CN. Tela `language` (botão com o nome do idioma no menu, sem bandeiras). `?lang=xx` força um idioma. Trocar idioma recarrega a página.
- As cenas continuam escritas em português: `hookText()` faz todo `Text.setText` passar por `tr()` (dicionário "texto pt → tradução", moldes `{0}` para textos com `${...}`, pedaços separados por ` · `, ` — `, `: `, `, `). Texto digitado aos poucos (StoryScene/MemoryScene) usa `tr()` + `noTr()`.
- Fontes: a Anak Manja só cobre pt/en. es/fr/de/it usam Lilita One; pl/tr/ru usam Rubik; ja/zh usam a fonte do aparelho (mesmo nome de família, arquivo trocado em `main.ts`).
- Fluxo: `python3 scripts/i18n/extract.py` (novos textos entram no fim de `strings.json`) → traduções numeradas em `scripts/i18n/tr/<idioma>/*.txt` → `python3 scripts/i18n/merge.py` gera `src/i18n/locales/*.json`. `node scripts/i18n/check.cjs <idioma> [pasta]` percorre telas e fases e lista o que ficou sem tradução. `ptpt_rules.py` gera o pt-PT dos textos de interface por regras.
- Estado: os 12 idiomas estão completos (interface, fases, história e memórias). O pt-PT só lista o que difere do pt-BR (o resto usa o texto-fonte). Ficam sem tradução de propósito: nomes próprios de fontes/créditos e "IDIOMA · LANGUAGE". Japonês e chinês usam fonte do sistema e quebra de linha por caractere (`cjkWrap` em `src/i18n/index.ts`, sem pontuação no começo da linha). Textos com moldes ambíguos (`{1}{2}` colados) devem ser montados no código com `tr()` por partes, como o aviso de pegar item em `GameScene.pickPrompt`.
- Não editar arquivos do projeto enquanto grava vídeo pelo servidor de desenvolvimento (a página recarrega).

## Transições e carregamento

- `src/ui/transition.ts`: todo `this.scene.start(...)` passa por uma cortina (cena `fade`, sempre por cima). Ela escurece (170 ms), a próxima tela é criada por trás e a cortina só abre (280 ms) depois de 3 quadros desenhados — o "tranco" de montar a tela fica escondido. Se a tela de origem já escureceu a própria câmera, a cortina assume na mesma cor. Pedido duplo no meio da troca é ignorado (vale o primeiro); redirecionamento feito pela tela que está abrindo segue com a cortina fechada. `game.scene.start` (do SceneManager, usado pelos scripts de teste) não passa pela cortina.
- `BootScene.create` gera as artes em etapas (`runTasks`, ~12 ms por quadro), e a barra mostra 75% download + 25% preparo. Variantes, agachados e nado dos tubarões são uma etapa por personagem (`variantTasks`, `crouchTasks`). Antes era um bloco único de ~2 s que congelava a animação.

## Fim de fase e tradução por partes

- Fases que terminam no fim do mapa (modo história): a nuvem do Hex espera em `level.width - 240` (`GameScene.makeGoalCloud`). Perto dela, `goalFinale` congela a fase, some com inimigos próximos, faz a caveira comemorar, andar, subir na nuvem e sair voando com o Hex; só então chama `storyWin(..., quiet)`. Chefes, portas/chaves, mausoléu, casas e voos seguem com a vitória própria.
- `tr()` traduz textos montados por partes em níveis: primeiro corta em ` — `, ` · ` e quebras de linha; o que não sair inteiro é cortado em `: ` e, por último, em `, `. Assim uma frase com vírgula ao lado de "· 5/6 fases" continua inteira.

## Nível, dungeons e a Vila

- **Nível/XP** (`progress.ts`): `xp` no save; nível = `levelOf(xp)` com curva `30·(L−1)·L` (máx. 30). XP: fases da história (`GameScene.storyWin`: 20 + 8×ordem da área, chefe ×3, repetição 25%), dungeons e minigames. `ui/levelup.ts` mostra a faixa de "subiu de nível".
- **Dungeons** (`game/dungeon.ts` + `scenes/DungeonScene.ts`), estilo For the King: mapa de colunas com caminhos (luta, elite, baú, evento com dados, armadilha, acampamento, santuário com bênçãos Vigor/Fúria/Sorte, guardião). As salas de luta são fases geradas na hora (`prepareRoom`) com tileset/tema e inimigos da própria área, escritas em `LEVELS[DUNGEON_SLOT]` (marcada `secret` e `dungeon`). Dificuldade: nível sugerido da área `1 + 2×ordem` (+1 a cada 3 colunas); diferença para o nível do jogador vira armadura extra dos inimigos (`ceil(gap/3)`, até 4), 2 corações por golpe se gap ≥ 6 e golpes que tiram 2 camadas se o jogador estiver 6+ níveis acima (ou com Fúria). Corações da run: `5 + nível/3`; cada sala de luta vencida devolve 1 coração. Robô de calibração: `node scripts/bots/dungeon-bot.cjs mare,pradaria,forja 50` (joga abaixo, no e acima do nível sugerido). Morrer zera a run (perde ouro e XP juntados); vencer o guardião entrega tudo + bônus e marca `dungeons` no save. A run fica só na memória (fechar a página = perder a run).
- **Selo de área** (`areas.kingSealed`): a última fase (rei) de cada área só abre com a dungeon da área limpa; saves com o rei já vencido ficam livres. No mapa da área: correntes roxas no medalhão, aviso e botão `DUNGEON · NV n`.
- **Vila** (`scenes/VillageScene.ts`): andável (setas/pulo/E; no toque, botões grandes e toque-para-ir). Placa do mundo, Empório (`shop` com `from: 'village'`), Mestre Rufo (nível/XP/corações), Portal das Dungeons (lista as áreas abertas mais próximas do nível), lago, alvos, curral, estalagem e moradores. No mapa-múndi o Empório virou a Vila; depois da 1ª fase o modo história começa nela.
- **Jogos da vila**: fazem parte do jogo de verdade.
  - **Arena do Mestre Rufo** (no Treino) e **Corrida do Goblin** (na barraca): fases geradas como as salas da dungeon (`game/villagegames.ts`, `LevelDef.village`, mesmo espaço `DUNGEON_SLOT`). Sem vidas: morrer encerra a tentativa. A arena paga por inimigo derrotado (`GameScene.kills`) e a corrida pelo tempo. `finishVillageGame` paga, e a vila mostra o resultado ao voltar (`takeVillageResult`).
  - **Pega-ovelha** (`scenes/MinigameScene.ts`), no curral.
  - A recompensa cai 25% a cada partida do mesmo jogo no mesmo dia (contador `mg_<tipo>_<data>` nas estatísticas).
  - Em pé, o pega-ovelha usa uma câmera com zoom e outra para a interface. Os botões de toque são o `TouchPad` das fases com o preset `walk`/`walk-jump`.
  - Pega-ovelha em pé: o pasto tem 760 px de largura em vez de 1280. A câmera fica mais próxima (cerca de 460 px de mundo visíveis) e segue a caveira. Com os botões na tela, as instruções falam dos botões e não do teclado.
  - No topo aparece um placar (`UIScene.setVillageInfo`): inimigos derrotados/total na arena e o cronômetro na corrida.
  - Em pé, a câmera desses jogos fica 20% mais afastada (`GameScene.viewZoom`) para mostrar mais da arena e do percurso.
- **Faixa de abertura em pé** (`UIScene.bannerFace`): letras maiores, texto quebrado na largura da tela e título reduzido se não couber.
- **Dispositivo fora do menu de controles**: `soloDevices(scene)` (controle, toque ou teclado), usado ao entrar numa sala de dungeon ou num jogo da vila.
- Verificador de alcance com salas geradas: `DUNGEON=90 node scripts/check-reach.cjs`.
- Tradução: moldes com pelo menos 2 letras fixas (antes 3) para pegar "{0}/{1} XP" e "NV {0}"; `trf(modelo, ...)` traduz e preenche direto.

- **Ferreiro** (Vila, `SMITH` em `dungeon.ts`, níveis em `save.smith`): Coração de Ferro (+1 coração), Lâmina Afiada (−1 camada de armadura dos inimigos), Dado Viciado (+4%/dado), Fôlego (+1 coração por sala vencida), Bolsa Costurada (guarda mais 15% do ouro se cair; sem ela já se guarda 40%). Preço = base × (nível+1).
- **Run salva**: a dungeon em andamento fica em `localStorage` (`skullshift.run.<save>`); `getRun()` recarrega. Se a página fechar no meio de uma luta (`run.fighting`), a luta reabre obrigatória.
- **Mapa-múndi em duas regiões** (estilo Super Mario World): o continente e as **Terras de Fogo** (`AreaDef.region = 'fire'`: Forja e Céu de Brasa). `WorldScene` recebe `region` (ou deduz pela área) e usa `this.list` (áreas da região + uma passagem `LINK_FIRE`/`LINK_BACK`). No continente, a fenda vermelha leva às Terras de Fogo; lá, o mar inteiro é lava (o mesmo `waves` tingido), grade `FIRE_LAND`, trilhas pontilhadas e o arco azul de volta. A corrente do Santuário vai até a passagem.

## Objetos de cenário desenhados (src/ui/props.ts)
- Estilo Tiny Swords: contorno de tinta grosso, três tons, brilho e detalhes. `makeProps` gera as texturas no carregamento (junto do vulcão do mapa).
- Texturas: `prop_pond`, `prop_dock`, `prop_portal` + `prop_swirl` (redemoinho que gira num contêiner achatado), `prop_fence`/`prop_fencepost` (emendam a cada 64 px), `prop_sign`, `prop_anvil`, `prop_cave` e `prop_arch_blue` + `prop_swirl_blue` (passagens do mapa), `prop_lava`, `dn_floor` (lajotas que repetem), `dn_ring` + `dn_disc` (medalhão; o disco é cinza e a cena tinge com a cor da sala).
- Funções para tamanhos livres: `drawPond`, `drawDock`, `drawArch`, `drawHills`, `drawMountains`.
- **Empório em pé** (`ShopScene.createPortrait`): cena maior no alto, cartões em grade de 4 colunas (escala 1,62, ícone e prateleira mais altos) e painel largo com COMPRAR grande. Deitado continua igual.
- **Ferreiro** (`VillageScene.smith`): painel próprio com uma linha por melhoria (nome, bolinhas de nível, descrição e botão com o preço). ↑ ↓ escolhem, Enter compra e tocar no botão também compra. Em pé as linhas crescem até ocupar a altura livre. Os botões de toque da vila somem enquanto qualquer janela está aberta.
- **Painel de lista da vila** (`VillageScene.listPanel`, linhas `PanelRow`): usado pelo Ferreiro e pelo Portal das Dungeons. O Portal lista a dungeon em andamento (CONTINUAR) e as mais próximas do seu nível (5 deitado, 6 em pé). O botão ENTRAR fica amarelo no seu nível, laranja até 3 níveis acima e vermelho além disso. O painel sempre tem SAIR; antes, o portal não tinha como fechar no toque.
- **Mapa do mundo em pé** (`WorldScene.createPortraitUI`): o mapa ocupa a altura menos ~680 px, com zoom de até 1,8. No alto, MENU, DIÁRIO e VILA ficam sem sobreposição e o título encolhe se não couber. Embaixo vêm o painel de informação com letra grande e os botões ◀ ENTRAR ▶. A altura que sobra é dividida entre esses blocos.
- **Diário em pé** (`JournalScene`): letras 2x, memórias em cartões maiores, cada mundo em duas linhas (nome e números) com a altura dividida pela tela, conquistas com cartões que ocupam a altura e CONQUISTAS/MAPA lado a lado no rodapé. Nada de "✓" no Diário (palavras no lugar).
- **Aviso de conquista** (`achievements.ts`, `toast`): a caixa cresce com o texto, dobra de tamanho em pé e fica logo abaixo do cabeçalho. Em cenas com câmera de interface separada (como o mapa em pé), só a última câmera mostra o aviso.
- **Configurações em pé** (`SettingsScene`): abas maiores (3 + 2, nome traduzido sem o encaixe automático na largura do original), setas ◀ ▶ sempre dentro do painel e botões RESTAURAR/VOLTAR maiores.
- **Tela de controles em pé** (`ControlsScene.layout`): painéis (1 ou 2 empilhados), dica e bandeja de dispositivos centralizados entre o título e os botões. A escala garante que as setas ◀ ▶ fiquem dentro da tela.
- **Saves em pé** (`SlotsScene`): fichas largas com letra e botões maiores, sem a dica de teclado (mais altura para as fichas), título "SAVE n" traduzido sem encolher.
- **Menu inicial em pé** (`MenuScene`): CRÉDITOS, idioma e AJUSTES numa linha só no topo, abaixo da folga do celular; JOGAR, as opções de modo e o texto de ajuda maiores. O nome do idioma vai em maiúsculas, porque a fonte do título não tem minúsculas.

## Juice e plussing (sensação, sem mudar regras)
- **Opções** (`settings.ts`): `vibrate` (aba Controles), `motionFx` e `simpleTransition` (aba Acessibilidade). `buzz(ms)` faz a vibração do celular; `sfx(kind, pitch)` aceita uma altura, e cada som varia ±4% sozinho. Sons novos: `click`, `clack`, `coin` e `step`.
- **Interface**:
  - `pillButton` afunda e achata ao apertar e volta com um quique e um clique.
  - Transição em íris de caveira (`transition.ts`, textura `iris_skull` feita em canvas em `props.ts`, máscara invertida; só com WebGL).
  - Corações da dungeon (`UIScene.setHearts`): o coração perdido racha e cai, e o último pulsa.
  - Contadores que rolam (`ui/juice.ts`: `rollNumber`, `flyCoins`). Nas fases, as moedas voam até um contador de ouro (`UIScene.flyCoins`, chamado em `GameScene.earn`).
- **Movimento** (`Fighter`):
  - `squash(sx, sy, ms)` para esticar e achatar, só no visual e só nos jogadores.
  - Cuidado: a física move o desenho depois do `update`, então `applySquash` põe o sprite em "pés − dy" e não mexe no corpo. Mexer no corpo fazia a caveira afundar no chão.
  - Ganchos `onStep` (passo, derrapada, pouso), `onHurt` e `onSwing`, ligados em `GameScene.addPlayer`.
  - Rastro na corrida e "clac" da mandíbula no pulo e nas quedas grandes.
- **Combate** (`GameScene`):
  - `swingWind`: o vento da espadada empurra as partículas vivas por perto, balança arbustos, árvores e tochas e solta folhas.
  - `comboPitch`: golpes seguidos (até 1,2 s entre eles) sobem pela escala maior.
  - `hurtFx`: um ossinho solto quica no chão.
- **Mundo**:
  - Na vila (`VillageScene.plussing`): moradores e ovelhas olham para a caveira, pássaros levantam voo, tufos de grama se abrem e as tochas inclinam quando ela passa correndo.
  - O bardo solta uma nota (♪) para cada nota do violão da música, e o ferreiro martela nas notas graves (`music.ts`: `musicNotesSince`).
- **Segredos**:
  - Cochilo depois de 20 s parada (fase e vila).
  - A ovelha do Empório morde a placa depois de 25 s parado (`ShopScene.biteSign`).
  - Estrela cadente rara no mapa (`WorldScene.shootingStars`).
  - Depois de 10 min parado no menu inicial, a ovelha come o menu inteiro em 1 min, a câmera dá um super zoom na cara dela e aparece um dizer. Qualquer comando devolve o menu (`MenuScene.munch`; `MenuScene.IDLE_MS`/`EAT_MS`).

## Correções de jogabilidade (rodada de bugs)
- **Porta trancada** (`puzzle.ts`): cadeado desenhado no lugar da chave translúcida, que parecia uma segunda chave por cima da verdadeira. O cadeado abre e cai quando a porta destranca.
- **Caranguejo** (`puzzle.ts`):
  - `crabKnockDown`: o golpe joga o caranguejo para o alto girando; ele cai de barriga para cima com poeira e estrelas, e `crabRecover` o desvira com um pulo.
  - `crabAttack`: com a caveira perto no mesmo chão, ele levanta as garras piscando vermelho (aviso) e avança de lado.
  - Fora de pulos e quiques, o y do caranguejo é sempre o do chão (antes ele podia ficar flutuando).
- **Maré**: `GameScene.safeSpawnX` faz a caveira renascer num chão que fica acima da água mesmo com a maré no máximo. Nessas fases, as construções ficam sobre um patamar de fundo acima da maré (`Level.backLedge`, com `lift`).
- **Segunda camada de piso**: toda construção ganha `backLedge`, um patamar mais escuro atrás do chão jogável e inacessível, do tamanho do prédio, para nada ficar flutuando. Casas só usam `house1`.
- **Tiros**: `shotBox` usa a altura do corpo desenhado (antes, a caixa de 50 px fazia o osso em arco passar por cima do lagarto).
- **Reviver**: `Fighter.reviveGraceUntil` dá 1 s imune a tudo, e `killFighter` também respeita esse tempo. No início da fase, `clearSpawnArea` afasta inimigos e aranhas penduradas colados na caveira, e os inimigos só agem depois de 2 s.
- **Vida implícita**: as barras dos chefes não aparecem (só o nome, que some depois de alguns segundos), e o número de golpes que faltam nos inimigos de elite saiu. No último golpe, o clarão do acerto é vermelho.
- **Variantes**:
  - Soltam o item do personagem base recolorido no tom delas (`variantTexture`, troca de matiz em canvas; `variantColor`).
  - Pegar o item transforma a caveira na própria variante (`Item.form`), com o ataque dela (o lagarto azul cospe água, por exemplo).
  - O retrato do HUD também é recolorido.
  - As passivas de aranha e morcego valem para as variantes delas (`def.base`).
- **Menu inicial**:
  - A vila tem casas de quatro cores, uma torre, montanhas e um castelo ao longe, uma ovelha num quintal com cerca, tufos de grama e pedras no mar.
  - Árvores e arbustos só entram nos vãos entre as construções (`taken`/`free`).
  - Em pé, a escala é 2,2.

## Toque e mapa (correções)
- **Leitura dos dedos** (`touch.ts`): `TouchPad` lê os dedos direto dos eventos do navegador (`liveTouches`, a partir de `TouchEvent.touches`) e não mais do `isDown` dos ponteiros do Phaser, que podia ficar preso.
  - Um "soltar" perdido (dedo que sai da página, gesto do sistema, app em segundo plano) se corrige no toque seguinte.
  - Ao perder o foco (`blur`/`visibilitychange`), a lista de dedos é limpa.
  - O mouse só conta enquanto não houve toque de dedo.
- **Um botão por dedo**: cada dedo aperta só o botão mais próximo. Antes, um dedo entre PULA e ATQ apertava os dois.
- **Botões sem sobreposição**: `fitRadii` encolhe os pares de botões que se sobreporiam (tela baixa com botões grandes).
- **Mapa, Praia dos Caranguejos**:
  - Só uma chave: a decoração genérica de fase de porta trancada já desenha uma.
  - O quadrado preto era a textura `crab` faltando, porque ela só era criada dentro da fase. Agora o mapa chama `makeCrabArt`.

## Chefes em 3 partes, teia da aranha, aranha pendurada
- **Barra dos chefes visível** (`UIScene.showBossBar`):
  - Fica no alto da tela: em pé, logo abaixo do HUD; deitado, em y=88.
  - São 30 gomos em 3 partes (I, II, III). A última parte fica vermelha.
  - Quando uma parte acaba, os gomos dela caem num clarão e a barra treme.
  - O parâmetro `parts` (padrão 3) muda a divisão; a Urna do Mausoléu usa 1, porque conta ondas.
  - A segunda barra (Príncipe Abelha) também aparece, abaixo da primeira.
  - Os inimigos de elite continuam com vida implícita.
- **Ataques por parte** (`boss.ts`):
  - `stageOf(hp, max)` dá a parte da vida (0/1/2).
  - `stagePool(n, stage)`: a parte I usa a primeira metade dos padrões, a parte II a segunda metade (ataques novos), e a parte III todos, mais rápidos e combinados (`phase2` agora é a parte III).
  - Ao mudar de parte, o chefe pisca vermelho (`enrage`) e, antes do próximo padrão, para e ruge (`stageRoar`).
  - O chefe das fases de voo (`shmup.ts`) segue a mesma divisão.
  - Para trocar a divisão de um chefe, sobrescreva `stagePatterns(stage)`.
- **Aranha pendurada** (`addHanger`/`unflipHanger`):
  - De cabeça para baixo, o corpo físico agora acompanha o desenho virado (antes ficava ~70 px abaixo).
  - Ao soltar do fio, desvira sem o desenho pular. Era o "teletransporte" ao bater nela.
  - `clearSpawnArea` não mexe mais nas aranhas penduradas (antes podia jogá-las para o chão).

## Teia desfeita e renascimento na maré
- A teia da forma de aranha (▼ + ATAQUE) foi removida a pedido: a aranha volta a ter só o golpe.
  - A string "▼ + ATAQUE: TEIA" ficou sem uso em `strings.json`.
- **`safeSpawnX`** (maré):
  - Se o ponto de volta está seco agora (`deathY - 20`) ou mesmo com a maré cheia, renasce nele.
  - Senão, procura só no cenário atual: o chão seco mais perto, com andar para a frente custando o dobro de voltar. Sem chão seco, usa o chão mais alto do cenário.
  - Antes a busca ia para a fase inteira e jogava a caveira até ~400 px para a frente sem precisar.
- **`updateCheckpoint`**: em fase de maré, o checkpoint só avança para chão que fica seco com a maré cheia.

## Escadas, mapa até a área bônus, Maré Alta sem arquearia
- A cabana de arquearia saiu da fase Maré Alta (`EXTRA_BUILDINGS`).
- **Subir escada é uma ação própria**, separada do pulo:
  - Novo `Intent.climb`: ↑/W no teclado (`KeyLayout.up`), direcional para cima ou analógico no controle, e o botão ▲ do toque.
  - O botão ▲ (`TouchPad.showClimb`) só aparece perto de uma escada.
  - Perto de uma escada, ↑/W não pula: o `GameScene` zera o pulo desse quadro. Longe dela, ↑/W continua pulando, e ESPAÇO e PULA sempre pulam.
- **Na escada** (`puzzle.ts`):
  - `ladderFor(p)` diz se dá para subir (no pé) ou descer (no alto), e uma seta ▲/▼ amarela pisca sobre a escada.
  - Agarrada, a caveira só sai no pé, no alto ou pulando: apertar para o lado não solta mais no meio.
  - No alto, ela procura a plataforma mais perto (até 180 px de cada lado) e passa para ela num passo em arco animado. Antes caía no vão da Árvore Oca.
- **Mapa** (`MapScene`):
  - Na fase de onde sai a trilha dourada da área bônus aparece uma seta grande (▲/▼), que se pode tocar.
  - ↑/↓ (W/S, direcional) levam o esqueleto até a área bônus e de volta; ENTRAR entra nela.
  - ◀ ▶ a partir da área bônus voltam à trilha principal.
  - O painel mostra o nome da área bônus.

## Prólogo na Vila dos Ossos (tutorial + história)
- **Área nova `PROLOGUE`** (`areas.ts`), fora de `AREAS` como o Santuário (não tem rei nem fragmento). `areaTier` = 0.
  - `unlock: 'start'`, e as Ilhas da Maré passaram a `after-prologo`. Saves antigos que já têm fase da Maré vencida continuam com ela aberta.
  - Sem selo de rei e sem botão de dungeon no mapa.
  - No mapa do mundo, o nó fica na própria vila (`pos` [360,392]): a plaquinha "VILA DOS OSSOS", cercas com caveiras e ossos. A vila em si continua no botão VILA do alto.
  - Jogo novo (`HowToScene`) vai direto para o mapa do prólogo.
- **10 fases** `p_vila … p_asas` (`PROLOGUE_LEVELS` em `level.ts`, no fim de `LEVELS` para não mudar índices de saves):
  - Feitas com `dream()`: 4 cenários curtos, a aparência do mundo, poucos inimigos fracos e o objeto da criatura no caminho.
  - Novo campo `LevelDef.prologue = { world, char }`: `world` escolhe a música, `char` é a forma ensinada.
  - Mundos e formas: Vila (caveira), Maré (tubarão), Pradaria (gnoll), Lagoa (lagarto), Teias (aranha), Forja (minotauro), Bosque (gnomo), Minas (goblin da tocha), Terras de Fogo (diabrete), Asas (morcego).
- **Cena dentro da fase** (`GameScene.prologueScene`, textos em `PROLOGUE_SCENES` no `lore.ts`):
  - O Xamã desce na nuvem e fala do mundo (`before`).
  - Num estalo de fumaça roxa ele vira a criatura e mostra o que ela faz (`self`).
  - Um raio roxo transforma o Ossian (`ossian`: como jogar e a piada da forma). Depois Hex volta a ser Hex e vai embora.
  - A cena marca `first-shift` como visto, para a explicação genérica da 1ª transformação não aparecer depois.
  - No prólogo, ao renascer, o Ossian volta direto para a forma da lição.
  - Em `p_vila`, cinco esqueletos coloridos da vila assistem à cena.
- **Narrativa** (capítulos `p_*` em `CHAPTER_BY_ID`, na visual novel antes de cada fase):
  - Hex trata Ossian como o escolhido nascido na Vila dos Ossos e planta memórias falsas: o pai pescador, o avô contra o Rei Gnoll, a mãe da vela, o estilingue feito por Hex, "tu és filho único".
  - As memórias falsas falham de leve: o estilingue que a irmã deu, quem deixava a vela acesa, o medo de água "como se tivesse afundado".
  - A fala da praia (`shore`) foi reescrita para depois do prólogo, já que o nome Ossian é dado na vila.
- **Vila dos Ossos** (`VillageScene`):
  - Todo morador virou esqueleto, cada um de uma cor (`npc()` sempre usa `skull`; o "gnominho" virou Pipo, o ossinho, menor).
  - Título "VILA DOS OSSOS". Estacas com caveiras, montinhos de ossos e um varal de lanternas.
  - Falas novas com pistas sutis: "o último que o Hex trouxe também se chamava Ossian", "ninguém aqui lembra de ter nascido", a ponte com lanternas do bardo, "o Hex nunca atrasa".
- Traduções em `scripts/i18n/tr/*/027.txt` (159 textos).

## Prólogo mais longo, com desafios do poder
- Cada sonho tem 6 cenários (`dream()` em `level.ts`):
  - o cenário 0 é a conversa com o Xamã (rochas no lugar de árvores fora da praia);
  - os cenários 1 a 4 são desafios do poder ensinado;
  - o 5 é a chegada.
  - O objeto da criatura aparece no 2º cenário.
- **Movimento (obrigatório):**
  - Lagoa: canais de 7 a 8 tiles, só a nado.
  - Teias: paredes de 4 a 6 tiles, só escalando.
  - Asas: abismos de 6 a 8 tiles, só voando.
  - Minas: galeria escura (`haunt.dark`) com 2 tochas grandes que abrem a porta de saída. A tocha do Goblin da Tocha ilumina 300 px, contra 140 da caveira.
- **Combate (`clearToAdvance`):** a barreira de fogo só abre limpando o cenário.
  - Maré: inimigos no alto e tubarões arpoando.
  - Pradaria: inimigos atrás de muros e morros, para o osso em arco.
  - Forja: inimigos com armadura e minotauros.
  - Bosque: gnomos em morros e pirâmides, para a bolota.
  - Terras de Fogo: ilhas no céu e abelhas.
- O Despertar ensina, como caveira: pulos, defesa contra osso, contra-ataque, degraus e vãos largos.
- A aranha do jogador também gruda andando contra a parede (`Fighter.updateClimb`, só jogador). Antes precisava pular na parede.
- Durante a conversa do prólogo, a escuridão das Minas some (`HauntSystem.setDarkVisible`).
- `scripts/check-reach.cjs` simula a forma ensinada nas fases do prólogo:
  - escalar sobe qualquer parede colada;
  - voar cruza até 540 px;
  - nadar liga chãos baixos numa fase com água.
- As placas do prólogo agora têm quebra de linha real (antes mostravam "\n"). Traduções em `028.txt`.

## Nado: sair pela margem sem pular
- `Fighter.updateSwim`: o jogador que nada contra uma parede/margem (`body.blocked` na direção do movimento) perto da superfície salta para fora sozinho, como se apertasse PULAR. Só vale para jogadores; inimigos nadadores não mudam.
- Testado no sonho da Lagoa: segurando só ➡ o lagarto cruza os dois canais e sobe nas margens.

## Steam, PWA, desempenho, fases mistas, provas, rachaduras e revelação
- **Steam / computador** (`desktop/`, ver `desktop/README.md`): Electron serve o build por `app://skullshift/` (módulos e fetch funcionam como na web) e liga a Steam com `steamworks.js` (App ID em `steam_appid.txt`, 480 = teste). O `preload.cjs` expõe `window.skullshiftSteam` (nome da conta, conquista, resolução, sair); o jogo só fala com ela por `src/game/platform.ts`. Conquistas viram `ACH_<ID>` (lista em `desktop/achievements.csv`, gerada por `node scripts/steam-achievements.cjs`) e são repassadas uma vez por sessão. Ajustes → Tela → **Resolução da janela** e o botão **✕ SAIR** do menu só aparecem no computador. Créditos finais rolando depois do fim da história (`CreditsScene.roll`, com seções e "Obrigado por jogar!").
- **PWA**: `public/manifest.webmanifest`, ícones gerados por `python3 scripts/build-icons.py` (em `public/icons/`, fora do git como `public/assets`), service worker gerado no build (plugin em `vite.config.ts` + `src/sw-template.js`, cache versionado pelo hash dos arquivos; `ignoreVary` porque os módulos vêm com `crossorigin`). `src/game/pwa.ts` registra (só no build, https ou localhost, nunca no Electron) e mostra **⬇ INSTALAR** no menu quando o navegador oferece; no iPhone mostra a dica do Compartilhar. Testado: depois da primeira visita, o jogo abre sem internet.
- **Desempenho**: Phaser trocado pelo build só com física Arcade (`resolve.alias` em `vite.config.ts`) e separado em `phaser-*.js` (fica no cache entre versões); total de JS de 2,31 MB para 1,91 MB. Tela de carregamento em HTML (caveira pulsando) até o canvas aparecer.
- **Fases que misturam poderes** (objeto de cada forma logo antes do desafio; a caixa de reserva guarda a anterior): Musgo Traiçoeiro (canal de 11 tiles a nado + paredão a aranha), Castelo nas Nuvens (abismo de 11 tiles voando + muralha a aranha), Guarda Real (voar, escalar a torre, voar de novo). `check-reach.cjs` agora dá o poder dos objetos do caminho (`storyItems`) e tem `NOPOWER=1` para provar que o desafio é obrigatório; nomes na linha de comando checam só essas fases.
- **Provas de domínio** (`TRIAL_LEVELS`, ids `t_<forma>`): geradas de cada sonho (`trialOf`): ida pelos 4 desafios e volta espelhada (`mirrorScreen`), 10 cenários, sem placas, já transformado, renasce na forma. Meta de tempo (`trial.par`) dá medalha (`medal-<id>` em `seen`): 60 de ouro na 1ª vez, +40 pela medalha. Abrem na **Pedra das Provas** da Vila dos Ossos (painel com páginas de 5) depois do sonho correspondente; vencer volta à vila. Conquistas `trial1`, `trialall`, `medalall`.
- **Rachaduras** (`CRACKS` em `lore.ts`): uma por mundo, no cenário 2 de uma fase, desmente uma memória plantada no sonho (pai pescador, avô, medo de água, nomes na pedra, minotauro, irmã/estilingue, vela, "todos me conhecem", Portão da Maré). Só aparece para quem viu o sonho, uma vez (`crack-<fase>`), com o lampejo "ALGO NÃO BATE" e a tela trincando. Conquista `cracks`.
- **Revelação no Trono** (`dreamReveal` + `revelation()` em `chapterFor`): depois de "Eu precisava de alguém sem medo de cair", o Xamã confessa que plantou os sonhos (com 5+ rachaduras, o aldeão acusa primeiro), que a irmã existe e espera na ponte e que os esqueletos coloridos da vila são outros escolhidos que caíram. Saves sem prólogo continuam com a cena antiga.
- **Testes**: alcance 123 fases ok (inclui as 10 provas); `NOPOWER` bloqueia as 3 fases mistas no desafio novo. Toque emulado (Pixel 7, em pé e deitado, eventos de toque reais via CDP): aranha escala segurando ▶, lagarto atravessa o canal, morcego cruza o abismo segurando ▶ + PULAR, ▲ aparece perto da escada da Árvore Oca e sobe.
- Traduções em `scripts/i18n/tr/*/029.txt` (numeração começa em 0, igual ao índice de `strings.json`).

## Computador testado, objetos que voltam, Diário dos sonhos, final secreto, botões nas placas e bichos novos
- **Versão de computador testada de verdade**: `desktop/` instalada (Electron 33 + steamworks.js) e aberta com Playwright (`_electron`) sob Xvfb: abre em `app://skullshift/`, chega ao menu, a ponte existe, a resolução muda a janela (1600×900), o save persiste entre aberturas e uma fase roda sem erro. Sem a Steam aberta, `steamworks.init` falha e o jogo segue sem ela. `electron-builder --linux dir` gera o executável (`skullshift`), que também abre o jogo. `build.publish: null` (sem aviso de repositório).
- **Objetos de forma voltam ao renascer** (`restoreStoryItems`): no modo história, os objetos fixos da fase reaparecem quando o jogador renasce. Antes, quem morria depois de usar o objeto de um desafio obrigatório (canal, paredão, abismo) ficava sem como passar. Testado no Musgo (morrer nadando e no alto do paredão).
- **Guarda Real**: último abismo agora é de 9 tiles subindo para a altura 6 (o pulo comum alcança 8 tiles subindo 1; o morcego sobe voando). Teste do voo isolado: pousou com folga decolando a 160px da borda. O Castelo nas Nuvens e o Musgo foram jogados de ponta a ponta pelo robô (pegar objeto, atravessar, trocar pela reserva).
- **Diário → SONHOS** (página do meio): cada memória plantada (`CRACKS[].said`) ao lado do que o mundo mostrou (a rachadura), com "???" até encontrar. A página de conquistas encolhe os cartões para caber (31 conquistas).
- **Final secreto**: com as 9 rachaduras e todas as memórias, o Trono oferece **LIBERTAR OS ESCOLHIDOS** (`canFreeChosen`). É a mesma luta final; marca `ending-chosen-path` e o epílogo vira `ENDING_CHOSEN` (a coroa devolve os nomes dos esqueletos da vila, não o corpo de Ossian). `ending = 'chosen'` (o mundo fica livre: `worldFree()`), conquista `freechosen` (antes `chosen`, o mesmo id de "O Escolhido"; corrigido na rodada 9 de testes), e os moradores da vila contam o nome verdadeiro (`CHOSEN_LINES`). Escolher ENFRENTAR depois desmarca o caminho secreto.
- **Botões nas placas** (`src/game/buttons.ts`): placas, balões de fala e a frase de abertura trocam o nome da ação pelo botão do controle do jogador 1 (teclado [ESPAÇO]/[F]/[Q]/[E], controle [A]/[X]/[B]/[Y], toque [PULA]/[ATQ]/[DEF]/[PEGA]). Funciona no texto já traduzido, com as palavras que cada idioma usa (`WORDS`). No versus fica o nome da ação.
- **Bichos novos do Enemy Pack** (só inimigos): Urso, Peixe-Bomba, Tubarão do Remo, Panda, Cobra, Ladrão, Troll (encolhido para 62%, `TROLL_SCALE`), Tartaruga, Gnomo de Brasa, Porco e Goblin no Porco, mais 16 variações (paletas medidas nas folhas): Urso Negro/Polar, Baiacu, Tubarão Pirata do Remo, Panda-Vermelho, Mestre Panda, Cobra-Coral (veneno), Cobra da Areia (enterrada), Ladrão das Sombras, Trolls do Pântano/Cavernas/Lava (4 golpes; o de lava cospe fogo), Tartaruga Marinha (cospe água) e Couraçada (4 golpes), Gnomo de Gelo, Javali. Porco, goblin montado e ladrão investem (`abilityOf`). Distribuição em `NEW_BEASTS` (level.ts): cada mundo recebe os que combinam (42 fases); `placeBeasts` escolhe o meio de um chão livre do cenário. As dungeons sorteiam inimigos das fases, então eles aparecem lá também. `scripts/import-assets.sh` copia as folhas (o porco e o goblin montado ganham avatar do 1º quadro).
- **Animações extras do pacote** (`CharDef.guard/guardHold/dead/hit`, carregadas como `<id>_guard|dead|hit` e recoloridas para as variantes em `makeVariant`): o Troll cai (`troll_dead`, o corpo fica 1,8 s: `Fighter.deathMs`); a Tartaruga entra no casco ao defender (para no último quadro); Panda e Minotauro têm pose de defesa própria (no lugar do arco azul); Gnoll e Lagarto mostram o quadro de golpe sofrido (`hitUntil` segura a animação).
- **Construções do Extra como decoração** (`NEW_DECO` + `placeDeco`, tipos `fish_hut`, `pirate_tower`, `goblin_hut`, `gnome_hut`, `gnome_tower`, `cave_mouth`): cabanas de pescador e torres piratas na Maré e na Lagoa, vila goblin (folha de 4 quadros de 768 px) na Pradaria e nas Minas, casas e torres de gnomo no Bosque, entradas de caverna na Caverna e nas Minas. 19 peças em 15 fases.
- Ainda não usados: golpe forte do goblin, barcos (cavalo-marinho e o do tubarão remando), canhão e cerca do Extra.
- Traduções em `scripts/i18n/tr/*/030.txt`.

## Casas de verdade, moita-mola e prédios no chão
- **Prédios inteiros no chão**: `Level.groundSpan` acha o trecho de chão contínuo; o prédio se encaixa nele (ou encolhe se o trecho for estreito). A **arquearia** (desenhada vista de cima: o pátio com cerca e alvos parecia pendurado no ar) agora é desenhada como casa comum.
- **Casas na proporção do Ossian** (`src/game/houses.ts`): casa e quartel com a porta do tamanho dele (casa ×2, quartel ×1,75; porta medida nos pixels do desenho, `HOUSE_SPECS`). `Level.houses` guarda cada porta.
- **Casas trancadas**: na porta aparece "▲ bater"; ↑/W, ▲ do toque ou PEGAR bate (perto da porta, "para cima" não pula). A casa treme e o morador responde num balão com uma das 12 desculpas (`GRUMPY_LINES`, sem repetir a anterior).
- **Casa de saída**: numa fase comum, a casa no fim (último 60% de tela) vira a saída — "▲ entrar", a porta abre escura por dentro e o Ossian entra; a nuvem do Hex não aparece nessas fases. Nas **fases de chave**, a porta trancada é a porta de uma casa de verdade (`Level.drawExitHouse`), com o cadeado nela; a casa de enfeite que ficava atrás é pulada.
- **Moita-mola** no lugar do trampolim (`bush_pink`, recolorida pixel a pixel em `pinkSheet`): amassa e devolve o pulo, soltando folhinhas. Placas e textos falam em "moita rosa".
- O estado das casas é zerado em `create()` (a cena é reaproveitada; um texto destruído quebrava a fase seguinte).
- Traduções em `scripts/i18n/tr/*/031.txt`.
- **Teste de profundidade das casas** (`houseStyle()` em level.ts; Ajustes → Tela → "Casas (teste)", padrão CAMADAS; `window.__houseStyle` força nos testes): ATUAL (base na linha dos pés, por cima da grama), NA BORDA (base na borda de trás da grama, atrás do terreno), CAMADAS (estilo LittleBigPlanet: um patamar de fundo mais alto com a frente visível, casa a 90% em cima dele) e PÁTIO (na borda + caminho de terra em perspectiva da porta até a frente, `yardPath`). A casa de saída das fases de chave segue o mesmo estilo. Escolhido o estilo, tirar a opção dos Ajustes.

## Xamã dentro da nuvem e menu sem sobreposição

- `src/game/cloudrider.ts`: `cloudRider()` monta o Xamã na nuvem como o Lakitu: nuvem de fundo, Xamã afundado até a cintura e `cloud_05_front` (a metade de baixo da nuvem, com a borda em montinhos, gerada uma vez em canvas) na frente das pernas. Usado no renascer, nas conversas de transformação, na nuvem de chegada das fases, na Vila e no menu. Para animar, use `parts` (as três peças juntas).
- Menu deitado: idioma e instalar/sair desceram para y 124 (antes cobriam CRÉDITOS/AJUSTES).
- Mapa das áreas (`MapScene.drawIsland`): fases do céu (Céu de Brasa, Reino das Asas e os sonhos 9 e 10 do prólogo) agora ficam em ilhas feitas com as nuvens em pixel do Tiny Swords (`cloud_02/03/05`, tom de brasa no Céu de Brasa, torre roxa na primeira), no lugar das nuvens desenhadas por código.
- Modo livre não começa mais no prólogo: `HowToScene.play` vai direto ao mapa do mundo e `WorldScene.firstOpen` pula a Vila dos Ossos (cursor nas Ilhas da Maré). No modo história continua igual (jogo novo → prólogo).
- Mapa do mundo: `cloudIsland` (Reino das Asas e Céu de Brasa) também usa as nuvens em pixel.
- `cloudIsland(cx, cy, ember, castle)`: o castelo do Reino das Asas e do Céu de Brasa fica afundado na nuvem (como o Xamã), com `FRONT` (exportado de `cloudrider.ts`) cobrindo a base, e balança junto com as nuvens.
- Terras de Fogo: a Forja Vulcânica no mapa é só o poço de lava (sem o vulcão).

## Memórias (Diário) como cenas de filme antigo

- `MemoryScene` refeita: faixas de cinema (texto na de baixo), cartão de título que sobe, grão/riscos/tremulação de projetor, câmera lenta (o container `world` aproxima e desliza), fundo com cordilheira achatada + morros (`drawMountains`/`drawHills`), céu noturno com lua e estrelas (ou nuvens pesadas na chuva).
- `beat(scene, i)`: cada fala dispara uma ação. Casa: a janela acende e ele vai até a porta. Lenha: golpes com lascas, depois o cheiro subindo. Ovelhas: a irmã segue, o sol se põe e eles voltam. Vila: ele atravessa e a câmera vai até a ponte. Lanternas: soltam lanternas, a luz quente enche a tela. Chuva: escorrega e o raio mostra a irmã. Roxo: a figura surge, estende a mão, clarão e queda. Água: afunda e a nuvem roxa desce. Nome: as letras de OSSIAN caem e fica a "?".

## Avisos de problemas (sem espaço, save bloqueado, download, memória)

- `index.html` tem um script próprio (fora do bundle) com `window.__ssHealth`: `panel(tipo)` (tela de aviso com "Tentar de novo" e "Limpar cache (mantém o progresso)": apaga só os caches `skullshift-*` e o service worker, não o localStorage) e `toast(tipo)` (aviso pequeno, some em 12 s, uma vez por tipo). Mensagens nos 12 idiomas ali mesmo (não dependem do dicionário do jogo, que pode não ter baixado). Pega script/estilo que não baixou, erro antes do jogo abrir e demora de 45 s.
- `src/game/health.ts`: `storageFailed` (save/ajustes que falham: "espaço insuficiente" se for QuotaExceeded, senão "navegador não deixa salvar"), `checkStorage` ao abrir (teste de gravação + `navigator.storage.estimate`, aviso abaixo de 25 MB livres), `watchLoader` (Preload/Boot: arquivos que não carregaram), `watchCanvas` (WebGL perdido = falta de memória), `watchErrors` (import dinâmico que falhou, aviso do service worker).
- Service worker: se não couber o jogo offline (QuotaExceeded no cache), avisa as abas (`sw-quota`).
- Testado (build): abertura normal sem avisos; localStorage com cota estourada; imagem 404; JS do jogo 404.

## Casas na camada de fundo (estilo LittleBigPlanet) — definitivo

- Protótipos removidos (`houseStyle`, pátio, opção "Casas (teste)" dos Ajustes). Toda construção (casas, quartel, torre, castelo, mosteiro, casa de saída das fases de chave) fica em cima de uma camada de fundo: `backLayer` desenha um patamar `BACK_DY` (52 px) mais alto e mais escuro SÓ embaixo da construção (36 px a mais de cada lado), cortado 14 px antes das pontas do trecho de chão (nunca sobre buraco). A base do prédio fica na frente dessa camada, quase na borda do chão da frente (`backFoot`), e o chão da frente cobre a parte de baixo dela. Construções em `BACK_SCALE` (62%) do tamanho com a porta do Ossian.
- Prédio sem chão embaixo (sobre buraco) não é desenhado. Bater/entrar continua pelo chão da frente (`door.ground`).
- Placas desviam dos prédios (`blds`, inclusive a casa de saída das fases de chave, reservada antes): vão para o lado mais perto, no mesmo chão. As placas são desenhadas por último.

## Otimização (celular): carregar e gerar só o que é usado

Medido no celular simulado (Pixel 7, processador 4x mais lento), build de produção:
antes 45,9 s até o menu e 654 MB de textura; agora 16,5 s e 122 MB (depois de passar pelas 127 fases: 148 MB).

- `src/game/lazytex.ts`: o TextureManager e o AnimationManager são interceptados (`installLazy`, no fim da BootScene). Pedir uma chave que falta e que sabemos gerar a gera na hora: variações de cor (`variantTextures`), poses agachadas (`*_c_*` / `*_crouch_*`, `crouchOne`), nado dos tubarões (`*_swim`), chefes recoloridos (`boss_mino`, `boss_spider`, `prince_*`, `king_bat/bee`) e Minotauro/Troll encolhidos (saem de `*_raw_*`). Nada disso é feito ao abrir.
- `prepareLazy(ids)` no início de cada fase (GameScene): libera o que a fase nova não cita (variações, poses, nado, chefes, bichos) e já gera o que ela cita (`charsIn(def)` procura os ids de CHARS dentro da definição da fase).
- Bichos só de algumas fases (`BEASTS`: urso, peixe-bomba, tubarão do remo, panda, cobra, ladrão, troll, tartaruga, gnomo, porco, goblin montado): não são baixados ao abrir (só o retrato); `GameScene.preload` baixa os que a fase cita (`queueBeasts`) e `finishBeasts` cria as animações. A dungeon grava a fase gerada em `LEVELS[DUNGEON_SLOT]` antes, então entra no mesmo caminho.
- Minotauro: o desenho original (`minotaur_raw_*`) fica carregado (o Minotauro Rubro é gerado dele quando a fase do chefe volta). Troll: o original some depois de encolhido.
- Variantes: os dados (CHARS) continuam registrados ao abrir (`registerVariant`); só as folhas são sob demanda.
- Logo em 1200×640 (antes 2400×1280 = 11,7 MB). `render.powerPreference: 'high-performance'`.
- Service worker: a instalação guarda só o jogo; os 11 idiomas e os instrumentos da música (~5 MB) entram no cache na primeira vez que são usados.
- Testes: as 127 fases abertas e percorridas sem textura faltando nem erro; menu, mapas de todas as áreas, mundo (e Terras de Fogo), vila, diário, loja, créditos, memórias, saves, escolha do versus e partidas de versus sem textura faltando.
- `registerLazy(id, chaves, animações, gerar, sticky)`: artes que a BootScene registra em vez de gerar ao abrir (fundos caverna/céu alto/vulcão/casa assombrada, onda de lava, blocos de chão do mar e da pradaria/mina/bosque/pântano, reis tubarão/gnoll/gnomo/goblin da tocha/lagarto). O céu comum é `sticky` (não é liberado). Na troca de fase, ficam as que a fase cita (`lazyKeysIn(def)`) e o fundo do tema dela.
- `src/game/cull.ts` (`Culler`, chamado no update do GameScene): a cada 6 quadros, o cenário fora de todas as câmeras do mundo (sem corpo físico, scrollFactor 1, tamanho conhecido) sai do desenho pelo bit da câmera no `cameraFilter` (não mexe em `visible`) e a animação pausa; volta a 320 px da borda. Bosque: 507 → 222 objetos desenhados e 225 → 120 animações por quadro. `window.__noCull = true` desliga para comparar; `obj.noCull = true` deixa um objeto de fora.
- Música: `scripts/trim-soundfonts.py` (já aplicado; marca os arquivos como otimizados) deixa só a faixa de notas usada (medida com `__notesUsed` em music.ts), uma nota a cada tom inteiro, mono, 22 kHz, até 2,5 s com esmaecimento. 3,2 MB → 0,9 MB de download e 135,8 → 22,2 MB de áudio decodificado na memória; todas as notas usadas continuam com amostra.

## Carregamento mais curto: construções por tela e etapas maiores
- **Construções (`src/game/bld.ts`)**: o Boot só baixa as 6 do menu (`MENU_BLD`). Cada tela que usa
  construções baixa as suas no próprio `preload()` com `loadBld` (Mundo, Mapa, Vila, Loja, Memória,
  Menu). A fase baixa as 8 da cor do reino da área + as fixas (`bldKeysForLevel` em level.ts). O Mapa
  também baixa os marcos das áreas bônus (`bldKeysIn(LEVELS)`). **Ao usar uma construção nova numa
  tela, ponha a chave na lista do `preload` dela.**
- **BootScene.runTasks**: 40 ms de trabalho por quadro (antes 12). Menos quadros desperdiçados no
  celular; a animação de carregamento fica a ~25 quadros/s só nesse trecho.
- Medido (Pixel 7 simulado, CPU ×4, build de produção, mesma máquina): até o menu 14,7 s → 12,9 s;
  memória de texturas no menu 122 → 116 MB.

## Otimização, rodada 3: ataques depois do menu, arquivos menores, Phaser enxuto, memória entre áreas
- **Ataques depois do menu** (`lazytex.ts`: `deferActions`, `queueActions`, `finishActions`): as
  folhas de ataque/defesa/queda/golpe das criaturas principais não vêm no carregamento inicial (o
  menu só usa parado/correndo). O menu baixa em segundo plano; a fase confere no `preload` (caso o
  jogador saia logo do menu). Ficam no início: caveira, aldeão, Minotauro/Troll (desenho original) e
  os bichos do Enemy Pack (já por fase). Ao criar as animações, descarta o que foi gerado antes delas.
- **Arquivos menores**: `scripts/optimize-assets.py` (chamado no fim do `import-assets.sh`) recomprime
  os PNGs sem perda (oxipng; 2,0 → 0,9 MB, conferido pixel a pixel) e converte as fontes para
  **woff2** (489 → 159 KB; o jogo pede `.woff2`). Rodar de novo depois de `build-font.py`/`build-icons.py`.
  O logo (SVG pesado) só é baixado na tela de créditos (`CreditsScene.preload`).
- **Phaser enxuto**: `vendor/phaser-lite.js`, gerado por `node scripts/build-phaser.mjs` a partir de
  `scripts/phaser-lite/*.cjs` (só física Arcade; objetos: image, sprite, text, graphics, container,
  group, partículas, render texture, tile sprite, zone e formas arc/ellipse/line/rectangle/triangle;
  arquivos: image, spritesheet, svg; **sem o som do Phaser**, a música/efeitos são próprios). O
  `vite.config.ts` aponta `phaser` para ele. 282 → 234 KB compactado. **Ao usar um objeto ou tipo de
  arquivo novo do Phaser, acrescente nos .cjs e rode o script.** (`META=1` mostra o que mais pesa.)
- **Memória entre áreas**: menu, mundo, mapa e vila chamam `releaseLevelArt()` (variações, agachados,
  chefes, fundos, bichos e o ataque/defesa do Minotauro, agora num grupo à parte `minoact:`) e
  `releaseBld(this, lista)` (construções que a tela não usa). Depois de jogar todas as fases e voltar
  ao menu: 144 → 119 MB de textura.
- Medido (Pixel 7 simulado, CPU ×4, produção): até o menu 14,4 s (v108) → 10,9 s; memória de textura
  no menu 122 → 100 MB; download na 1ª visita até o menu 6,4 → 3,7 MB.

## Otimização, rodada 4: modo offline por partes, código da fase à parte, fase pronta no mapa
- **Modo offline** (`vite.config.ts` → `dist/sw.js`, modelo em `src/sw-template.js`): cada arquivo do
  build leva uma marca de conteúdo (`MARKS`). Numa versão nova, o service worker copia do cache antigo
  tudo o que tem a mesma marca (e todo arquivo com hash no nome) e **só baixa o que mudou** (antes,
  ~220 arquivos a cada versão). Arquivos sem hash no nome são conferidos com `no-cache` (304 se não
  mudaram). O registro (`registerOffline` em `pwa.ts`) é chamado pelo **menu** depois que ele termina os
  downloads em segundo plano (ou ao sair do menu), não mais no `load` da página; `update()` confere se
  saiu versão nova a cada abertura.
- **Código da fase à parte** (`src/game/gamechunk.ts`): `GameScene` + `UIScene` e tudo que só elas usam
  (chefes, mar, nave, quebra-cabeça, fuga, mausoléu...) vão num arquivo separado (~92 KB compactado),
  baixado em segundo plano quando o menu aparece (`prefetchGame`). `installLazyGame()` (em `main.ts`)
  faz `scene.start/launch/run/switch('game' | 'ui')` esperarem o arquivo, se ainda não chegou (só vale o
  último pedido), e as cenas entram na mesma ordem de desenho (logo abaixo de `settings`). Código
  principal: 283 → 195 KB compactado. **Não importe `GameScene`/`UIScene` (nem os sistemas das fases)
  em outras telas**: só `import type`. As artes geradas que a BootScene/o mapa usam saíram dos
  sistemas para módulos próprios: `seaart.ts`, `fieldart.ts`, `crabart.ts`, `sharkart.ts`,
  `gnollart.ts`, `kingsart.ts`.
- **Fase pronta no mapa** (`src/game/warm.ts`, `warmLevel`): o mapa (fase onde a caveira está, de novo
  a cada parada), o mundo (próxima fase da área selecionada, 0,7 s depois de parar) e a vila (próxima
  fase da história) baixam o que a fase usa (bichos, ataques, construções) e geram as texturas dela
  um pouco a cada quadro (`postupdate`, ~6 ms por quadro; um temporizador do Phaser dispararia várias
  vezes num quadro lento). As pesadas (Minotauro, Troll, Tartaruga — quadro ≥ 320 — e o fundo do
  vulcão: até 1,6 s cada no celular) ficam para a **tela de carregamento** e a **cena de história**
  (`warmLevel(..., true)`), onde um tranco não aparece. O que foi preparado fica protegido das limpezas
  das telas de navegação (`setWarmKeep`, `setWarmBld`); a fase que começar decide o que fica
  (`prepareLazy`). A conta do que uma fase gera é uma só: `levelArt(def)` (usada também pelo GameScene).
- Medido (Pixel 7 simulado, CPU ×4, produção): fase aberta direto do mapa depois de preparar: Bosque
  1,9 → 0,9 s, Maré 1,45 → 1,0 s, Minas 1,46 → 1,1 s; pela tela de carregamento, a fase fica jogável
  0,6–0,9 s depois da barra (antes 1,9–3,0 s). Até o menu: ~11,1 → ~10,6 s (média de 5). Pior quadro
  do mapa enquanto prepara: ~0,3 s (sem preparar, ~0,15 s).
- **Música**: os instrumentos já estavam cortados (`scripts/trim-soundfonts.py`: só as notas usadas,
  mono, 22 kHz, 2,5 s); tirar o base64 economizaria só ~12 KB compactado. Reduzir mais mudaria o som.

## Leitura de pixels sem travar e imagens desenhadas sem cópia
- Todo canvas que usa `getImageData` é criado com `willReadFrequently: true` (`sheets.ts`: `toCanvas`,
  nado, chama do Xamã; `BootScene`: folhas rosa). O canvas fica na memória comum e ler os pixels não
  precisa trazê-los da placa de vídeo (no celular, cada leitura assim parava tudo). Some o aviso
  "Multiple readback operations..." do navegador. **Canvas novo que lê pixels: use a mesma opção.**
- `CanvasTexture` do Phaser (toda `textures.createCanvas`) guardava, ao nascer, uma cópia dos pixels
  (`imageData`) que o jogo nunca usa. O `scripts/build-phaser.mjs` agora gera o Phaser sem essa cópia
  (`getPixel` copia na hora, se um dia for usado). Memória do JavaScript: menu 24 → 15 MB, numa fase
  89 → 76 MB. (Se o Phaser for atualizado e o trecho mudar, o script para com erro: revisar.)

## Desenhos vetoriais parados viram imagem (céu, mundo, vila, mapas)
- O Phaser refaz os triângulos de todo `Graphics` a cada quadro. Desenho que não muda agora vira
  imagem com `bakeGfx(g, x, y, w, h)` (`src/game/bake.ts`): a própria placa de vídeo desenha o Graphics
  numa textura (`DynamicTexture`), então a aparência é a mesma. Área larga (> 2048 px) vira um
  Container com pedaços lado a lado (textura muito larga não cabe em todo celular). As texturas somem
  junto com a cena.
- Onde: nuvens encantadas e cristais da fase do céu (`level.ts`; as runas, que pulsam, continuam
  Graphics com `cullRect`), correntes do mapa do mundo (16 mil comandos), morros e montanhas da vila
  (o parallax move a imagem), trilha do mapa de cada área.
- Névoa das áreas trancadas no mundo: cada elipse é uma imagem (`ellipseImage`, textura compartilhada
  por cor e tamanho) dentro de um Container que pulsa. Assar a névoa inteira numa imagem mudaria a
  mistura das camadas transparentes; elipse por elipse fica igual ao Graphics.
- `src/game/cull.ts` também corta Graphics fora da tela quando eles informam a área (`cullRect`).
- Céus em degradê (`sky`, `sky_high`): o degradê só muda de cima para baixo, então a textura tem 1 px
  de largura e quem usa estica (`setDisplaySize`). Imagem nova que use esses céus: **esticar sempre**.
- Comparado pixel a pixel antes/depois: sem diferença (céu: no máximo 1 nível de cor, arredondamento
  do degradê). Comandos de desenho vetorial por quadro: mundo 25,6 mil → 3 mil, vila 9,5 mil → 1 mil,
  mapa 2,3 mil → 0,1 mil. Quadros por segundo no teste sem placa de vídeo: céu ~10–12 → ~15–16,
  vila 16 → 25 (o mundo e o mapa ficaram iguais nesse teste: lá o gargalo é a pintura da tela, que o
  teste faz no processador; no celular, quem refaz os triângulos é o processador).

## Cenário: paredão sem emenda, arbustos, pedras, árvores por mundo e efeitos novos
- **Paredão alto** (`level.ts`, `buildTerrain`, `cliffFrames`): bloco com altura ≥ 1 não empilha mais
  tiles de rocha (cada um tinha borda de baixo e topo claro, e aparecia um "rejunte"). Agora: pontas
  dos pilares (6 px do tile de rocha), miolo repetido (`TileSprite` com 44 px do meio do tile) e a
  base com espuma. Bloco de altura 0 continua igual.
- **Arbustos no lugar do tufo de grama**: `prop_tuft` (tufo vetorial de 3 folhas) saiu do jogo; menu e
  vila usam `bush2`/`bush4` animados (na vila eles ainda balançam quando a caveira passa). Portal,
  cerca e placa perderam os tufos desenhados neles. (O arquivo Bushes.aseprite é igual a
  `bush1–4`, que o jogo já tinha.)
- **Pedras** (Water_Rocks_01–04.aseprite): `stone1–4` agora são a rocha nova (só a pedra, para usar em
  terra). Na água, as 4 pedras animadas com espuma são sorteadas (`waterRock(n)`: `water_rocks`,
  `water_rocks2..4`) nas fases, no mapa da área e no mapa do mundo; o mar do menu também usa elas.
- **Árvores por mundo** (Trees.aseprite; `setDecoArea`, `areaTree` em `level.ts`): Bosque = pinheiro
  claro (`tree2`), Pradaria (e o sonho dela no prólogo) = árvore redonda (`tree3`), Lagoa = árvore de
  outono (`tree4`), Maré e o resto = pinheiro escuro (`tree`). Os tocos acompanham (`stump2..4`).
  O GameScene avisa o mundo antes de montar a fase (mesma conta da música). Reino das Asas não tem
  árvores nas fases, por isso a de outono foi para a Lagoa.
- **Efeitos** (Particle_FX.aseprite → `public/assets/fx/fx_*.png`, `src/game/fx.ts`, `playFx`):
  poeira pequena nos passos e derrapadas, poeira grande nos pousos e marteladas, chaminha no pouso
  no vulcão/céu de brasa, labareda ao cair na lava, respingo novo na água (queda, mergulho, nado),
  explosão grande nas bombas e na derrota dos chefes, explosão pequena na nave (tiros e inimigos) e
  explosão + fogo no chão onde cai meteoro.

## Goblin Marujo, ovelha solta e mais desempenho
- **Goblin Marujo** (antes "Goblin Pirata", id `goblin_pirate` mantido): sem bandana e sem tapa-olho (a
  bandana reta vermelha parecia barra de vida). Ele não é pirata: é marujo de aluguel no navio do Rei
  Tubarão (lore do Convés ajustada em `src/data/lore.ts` e nos 11 idiomas). O Goblin Bombardeiro também
  perdeu a bandana. O acessório `bandana` saiu de `variants.ts` (o tapa-olho segue no Capitão Goblin).
- **Ovelha do menu** sem cercado: pasta, anda até outro ponto do gramado e pasta de novo (MenuScene).
  O curral da vila continua (é o minijogo Pega-Ovelha).
- **Mais vetores parados viram imagem** (`bakeGfx`, comparados pixel a pixel com a versão anterior):
  casco, amurada e mastro do navio (`sea.ts`), boca dos gêiseres (`field.ts`), colinas da Pradaria e
  velas no horizonte da Maré (`level.ts`, `areaBackdrop`). As escoras da mina são um desenho só repetido
  (`__mine_brace`). `bakeGfx` agora copia o `scrollFactor` do desenho e tem `window.__noBake = true`
  para comparar. Os pilares da caverna ficaram vetoriais: viravam imagem com 1 px de diferença na borda.
  O céu (nuvens) não foi mexido.
- **Fora da tela pausa** (`Culler`, `cull.ts`): agora também no mapa da área (~90 animações paradas
  longe da câmera) e na vila (~34). Emissores de partículas com área informada (`cullArea(obj, x, y,
  w, h)`, relativa à posição) pausam fora da tela: faíscas das plataformas encantadas, fumaças/vento/
  bolhas do mapa da área e o portal da vila.

## Música mais viva: respiração, contracanto, intensidade, tema da memória (v119)

Tudo em `src/game/music.ts` (sem textos novos para traduzir):

- **Melodia humana**: cada nota com força e início levemente diferentes (sorteio próprio, `hum`), tempo forte um pouco mais acentuado.
- **Respiração**: no 4º compasso de cada frase a melodia para 2 colcheias antes (a harpa faz o glissando no respiro); a cadência final solta antes do fim.
- **Contracanto**: na 2ª passada da seção A, quando a melodia segura uma nota longa, a harpa (ou o piano, onde há piano) responde uma terça abaixo.
- **Introdução e respiro**: toda música nova começa com 2 compassos só de violão (`introOf`); o 4º compasso da seção B é só harpa e piano.
- **Baixo dobrado** (`bassDouble`) na Forja e na Pradaria: violão uma oitava abaixo do baixo, no 1 e no meio do compasso (desligado na vila e no empório).
- **Intensidade** (`setMusicIntensity`): eventos têm camada (`layer`). 'tense' (chefe lutando, fuga — ligado no `update` da GameScene) liga o rasgueado cheio, violão +15% e andamento +8%; 'calm' (pausa na UIScene, conversas nas fases e na vila) toca só a camada calma: piano segurando o acorde + harpa lenta, baixinho. `playMusic` volta ao normal em cada cena nova.
- **Tema da memória** (`memoryTheme`): frase fixa de piano (8 notas), no tom da música. Toca no lampejo de memória (`jingle('flash')`), na MemoryScene, no final (StoryScene do finale/epílogo) e nos créditos.
- **Vinhetas no tom** (`jingleNotes`): vitória/selo/derrota transpostas para a tônica da música atual (tríade menor em tom menor).
- **Solista por mundo**: flauta de Pã (mare), clarinete (minas), celesta uma oitava abaixo (ceu). Baixam só quando o mundo toca (`want`); até chegar, a flauta canta no lugar.
- **Variação a cada volta**: `compose(st, true)` gera a versão alternativa (outras notas de passagem e inversões de violão e piano); as voltas ímpares usam ela (`barOf`).
- Soundfonts novos/recortados (`scripts/trim-soundfonts.py`): pan_flute, clarinet, celesta; violão agora 29–76 (baixo dobrado), piano 50–73, ocarina 55–74.

## Tudo sem clicar, ocarina no menu e créditos da Lumia Studio

- **Teclado e controle em todas as telas de fora da fase** (`src/ui/hotkey.ts`). `hotkey(scene, botão, tecla, botãoDoControle, ação?, { padOnly })`
  põe um selo no canto do botão com a tecla (teclado), o botão do controle (A/B/X/Y/LB/RB/START/SELECT) ou nada (toque).
  O modo segue o último dispositivo usado (`inputMode()`; `setInputMode()` para testes). Com `ação`, liga o atalho
  (e desliga quando o botão some); sem ela, só mostra o selo de uma tecla que a cena já trata.
  - Menu inicial: JOGAR Enter/A, AJUSTES O/Y (volta para a tela inicial), idioma L/X, CRÉDITOS C/LB,
    SAIR Q/SELECT (computador), INSTALAR I/RB. Na tela de modos, B volta.
  - Saves: num save vazio, 1/X fácil, Enter/A (ou 2) padrão, 3/Y difícil.
  - Idioma: controle (direcional, A, B). Controles: X troca o nome. Ajustes: R/Y restaura o padrão.
  - Versus (habilidades): B volta, Y poderes (meus/todos). Mundo: Y vila, X diário. Mapa: M/Y dungeon.
  - Vila: ↑ ↓ do controle nas listas (Ferreiro, Portal, Provas). Diário: ↑ ↓ escolhe a memória e Enter/A a revê;
    LB/RB ou ◀ ▶ trocam de página.
  - Dungeon: os painéis têm opção marcada (setas trocam, Enter/A escolhe; antes só dava a primeira, e DESISTIR
    exigia clique) e a cena ganhou controle. História: ↑ ↓ do controle na escolha. Minijogo: R/X de novo.
    Fim de fase: A continua/joga de novo, B vai ao menu.
- **Música do menu**: a melodia passou da flauta para a **ocarina** (`public/assets/sf/ocarina-mp3.js`, FluidR3_GM,
  aparada para 64–74), uma oitava abaixo (`shift: -12`, mesmo desenho) e com passa-baixa de 2400 Hz só nessa música
  (`Style.lead`, `shift`, `lp`; o filtro desliza na troca de música). As outras músicas seguem com a flauta.
- **Créditos**: só "Lumia Studio" (sem nome de autor; "Criação, roteiro e programação" credita o estúdio). Ovelha da tela de carregamento com os pés na grama (origem 84/128).
- **Piano macio na música do menu**: piano elétrico (Rhodes, `public/assets/sf/electric_piano_1-mp3.js`, FluidR3_GM,
  aparado para 52–67) em acordes fechados abaixo da melodia (Lá3–Sol4), dedilhados de leve no 1º tempo e segurados o
  compasso; na valsa, um toque mais fraco no 3º tempo a cada 2 compassos (`Style.piano` = força, 54 no menu; ~8,5 dB
  abaixo da ocarina). A harpa do menu baixou de 0,5 para 0,3 para não embolar. Medido: o piano de cauda do FluidR3 tem
  10–12% da energia acima de 2 kHz; o Rhodes, ~0%.

## Online amigável com um amigo (v120), feito com TDD

Só partidas amigáveis de Versus entre 2 jogadores. Não há ranking. Os dois jogam com as mesmas habilidades.

- **Como funciona.** A partida vai direto de um computador para o outro (WebRTC). O Firebase só apresenta os dois: cria a sala com um código de 5 letras e troca os dados da ligação. Assim ninguém vira servidor e a partida é justa.
  - Cada aparelho simula o jogo inteiro e só envia os comandos do jogador (16 bits por quadro). Esse modelo se chama *lockstep*.
  - O atraso dos comandos é igual para os dois: `delayFor(ping)` dá entre 3 e 12 quadros.
  - A cada 30 quadros os dois comparam um resumo do estado. Se os resumos diferirem, aparece "os dois jogos ficaram diferentes" e a partida volta ao menu.
- **Por que os dois jogos ficam iguais:**
  - os sorteios usam uma semente comum (`src/net/random.ts`, que entra no lugar de `Math.random`);
  - o passo é fixo, 1000/60 ms (`sys.step` é trocado);
  - as animações (tweens) usam esse passo, e não `Date.now()`;
  - no online a simulação é sempre "deitada", mesmo num celular em pé.
- **Código:** a pasta `src/net/` (cada arquivo tem um `.test.ts` ao lado), mais `src/scenes/OnlineScene.ts`, que é a tela da sala.
  - O jogo liga o online pelos campos `net`/`netLocal`/`netEvents` em `GameScene`.
  - Durante a partida online, a pausa e o fim de partida no `UIScene` mostram SAIR DA PARTIDA, REVANCHE e "esperando o amigo…".
- **Menu:** a opção "ONLINE · com um amigo" abre a tela da sala.
  - Quem cria a sala recebe o código, escolhe a fase com ◀ ▶ e aperta COMEÇAR quando o amigo entra.
  - Quem entra digita o código: pelo teclado, pela grade de letras (controle) ou por toque.
  - A tela inteira funciona sem clicar.
- **Testes:**
  - `npm test` roda os testes de unidade (61, todos passando).
  - Com `npx vite --port 5173` rodando:
    - `node tests/e2e/online-determinism.cjs 150` coloca duas abas jogando com robôs, uma delas com o processador 2 a 4 vezes mais lento. Resultado: 3.425 quadros, 0 diferenças.
    - `node tests/e2e/online-lobby.cjs` faz o caminho de um jogador de verdade: cria a sala, digita o código, liga, começa e o amigo sai.
- **Testar sem Firebase:** abra o jogo com `?online=local` em duas abas do mesmo navegador. Um "banco" falso no localStorage faz o papel do Firebase.
- **Ligar de verdade (falta só isto). Enquanto não for feito, o jogo mostra "O online ainda não foi ligado nesta versão do jogo.":**
  siga `docs/online/LIGAR.md` (criar o projeto Firebase, colar as regras, rodar `node scripts/online/ligar.cjs trecho.txt`).
  Há também o banco de teste com o SDK real: `?online=emulador` (só em desenvolvimento).
- **Limites conhecidos:**
  - Só há servidor STUN, sem TURN. Em algumas redes (certas redes 4G ou de empresa) a ligação direta falha e o jogo diz para tentar no wi-fi. Há o campo `TURN_SERVERS` em `firebase-config.ts`, vazio.
  - Os dois jogos precisam estar na mesma versão. A sala recusa versões diferentes, comparando `GAME_BUILD`.
  - Na tela de jogo, os nomes no placar ainda são os nomes locais (Player 1 e Player 2).

### Online mais fluido (v121) e a decisão sobre rollback

- **O que mudou:**
  - **Atraso de comando menor:** agora é `ceil((ping + oscilação) / 2 / quadro) + 1`, com mínimo de 3 e máximo de 10 quadros. Antes a folga era +2 e o teto, 12. Na maioria das conexões isso ganha 1 quadro.
  - **Oscilação da rede:** `OnlineMatch.jitter` (pior ping medido menos o melhor) entra na conta do atraso.
- **Por que o mínimo é 3:** no teste de ponta a ponta, num aparelho que só dá conta de uns 30 quadros por segundo, os comandos saem em rajadas de 2 passos. Com 2 de atraso, a partida travou 221 vezes em 40 s; com 3, foram 97.
- **Ritmo combinado (como no GGPO):** cada pacote leva o quadro de quem mandou (`f`) e a vantagem dele (`adv`). O motor calcula `drift = (minha vantagem − a dele) / 2`; a latência entra igual nas duas medidas e se cancela.
  - Quem está adiantado 1 quadro ou mais espera um passo a cada 6 (`Pacer` em `stepper.ts`), em vez de correr e travar depois.
  - O efeito dele quase não aparece no teste daqui, porque o processador desta máquina é o gargalo. Fica ligado por ser o padrão do gênero.
- **Para medir:** `NetSession.stats` conta as travadas (`stalls`) e os passos de ritmo (`paced`). O teste `online-determinism.cjs` aceita `DELAY=n` e `PACING=0|1` e mostra esses contadores.
- **Rollback (o que Nidhogg, Rivals of Aether e Samurai Gunn 2 acabaram adotando): adiado de propósito.**
  - O estado do Versus está espalhado em cerca de 150 tweens e temporizadores do Phaser, com estado escondido em funções. Para voltar quadros seria preciso separar a simulação do Versus do Phaser: dados puros, que se copiam e restauram, mais desenho à parte.
  - É um projeto próprio. A base determinística (semente, passo fixo, comandos, resumos) já serve para ele.
  - Vale fazer se, em testes com amigos de verdade, o atraso incomodar.

## Pacote de melhorias (v122)

Todos os módulos novos são puros (sem Phaser nem `window`) e testados com Vitest: `npx vitest run` passa 121 testes.

- **Piano em dueto com a flauta** (`music.ts`): cada frase de 4 compassos sorteia um jeito de acompanhar (`answer` responde nos silêncios da melodia, `thirds` canta em terças, `echo` repete atrasado, `contrary` vai na direção oposta). A voz fica sempre 3 semitons ou mais abaixo da melodia, nas notas 50–73, e cai em nota do acorde no tempo forte. A mão esquerda toca a fundamental (e a quinta nos compassos pares). Teste: `__composeForTest`.
- **Menu inicial:**
  - um pedaço do mundo (praia, vila, fogueira, mina, gnomos, canto do Xamã);
  - botões de volume e música (V/M);
  - digitar "ovelha" nos créditos chama a ovelha;
  - quando a ovelha come a tela, o Xamã para de transformar (`cast`, `onFrame` e o raio checam `munching`).
- **Versus em série** (`series.ts`):
  - melhor de 1/3/5 (botão R na escolha de poderes, salvo em `settings.bestOf`);
  - "PRÓXIMA RODADA" no meio da série;
  - no fim, tabela com rodadas, derrubadas, contra-golpes, transformações e itens.
- **Versus contra a CPU** (`cpu.ts`):
  - escolha "Computador (CPU)" como P2;
  - ela corre para o gol, luta quando o rival está no caminho, contra-golpeia com chance de 45% e atraso humano, pula buracos e pega itens;
  - sem poderes marcados, sorteia alguns.
- **Replay** (`replay.ts`):
  - guarda os últimos 6 s;
  - na vitória do Versus, "REPLAY ⟲" (V / Y) mostra fantasmas com faixas de cinema e câmera lenta (0,25×) perto da derrubada final;
  - qualquer botão pula.
- **Contra-relógio** (`timetrial.ts`):
  - opção em Configurações → JOGO;
  - na história, cronômetro e o fantasma do recorde (amostra a cada 100 ms, até 25 fantasmas);
  - medalha de ouro, prata ou bronze pela largura da fase;
  - fica fora de chefes, voo, dungeon e vila.
- **Desafio do dia** (`daily.ts`):
  - na vila, linha "Desafio do dia" com uma dungeon de semente da data, igual para todos no mesmo dia;
  - conta tentativas, melhor campanha e dias seguidos;
  - a primeira vitória do dia paga ouro em dobro e não marca a dungeon como feita.
- **Novo Jogo+** (`progress.ts`):
  - depois de um final, na tela do mundo: G / LB, apertar duas vezes;
  - a história recomeça, mas nível, ouro e poderes ficam (`wasDone`);
  - inimigos de dungeon com até +2 de armadura e ouro ×1,5.
- **Mapa de mortes** (`deathmap.ts`):
  - cada morte na história é guardada por fase (até 300);
  - `?mortes=1` desenha X coloridos onde mais se morre;
  - `__skullshiftDeaths()` no console dá o relatório em faixas de 320 px.
- **Trocar botões** (`remap.ts`, `RemapScene`):
  - Configurações → TROCAR BOTÕES;
  - vale para os teclados da história, do P1 e do P2 e para o controle;
  - tecla já usada troca com a outra ação;
  - só a diferença para o padrão é salva (`settings.keys` / `settings.pad`), e as placas de botão mostram a tecla nova.
- **Modo foto** (pausa → MODO FOTO):
  - a interface some e a câmera anda livre com o jogo parado: setas/WASD, controle ou arrastar;
  - zoom de 50% a 300% (+/−, LB/RB);
  - filtros: sépia, preto e branco, polaroid, kodachrome e noite (F / X);
  - H esconde as dicas; Enter / A salva um PNG (`renderer.snapshot`);
  - Esc volta com a câmera e o zoom como estavam;
  - não aparece no online, que não pausa.
- **Correção:**
  - texturas de chão sumiam no mapa da área depois de preparar a fase;
  - `finishActions` agora mantém os grupos `reg:` ao liberar memória.

## Enfeites que pareciam voar (v123)

- **Causa:** várias imagens de cenário têm uma faixa transparente embaixo. A estaca de caveira tem 33 px vazios; pedras, ossos e tocos têm de 10 a 15 px. Com a origem na borda da imagem, elas ficavam acima do chão.
- **Correção:** `seat()` em `src/game/foot.ts` acha a última linha visível do quadro (guardada em cache) e põe essa linha no chão, afundando um pouco.
  - A parte pura (`opaqueBottom`, `seatY`) tem testes.
  - Usado em `Level.addDeco` (estacas, pedras, ossos, tocos, pedrinhas, árvores), na árvore-ponte das fases de chave, no mundo, na vila e no menu.
- **Enfeite pequeno em cima de buraco:** anda até o chão mais perto (até 96 px). Se não houver chão por perto, não aparece.
- **Casa de saída das fases de chave:** usa a altura real do chão na porta. No "fisherman" a porta ficava num paredão alto e a casa aparecia enterrada atrás dele, com o cadeado no meio da pedra.
- **Verificador:** `scripts/check-floaters.cjs` (com o `npx vite --port 5173` rodando) abre as 127 fases e lista tudo que está a mais de 6 px do chão ou em cima de buraco.
  - Prédios em +44 estão em cima da camada de fundo, de propósito.
  - Prédios em +108/+172/+236 estão em patamares acima da maré, também de propósito.
- **Patamar de fundo sem pedaço na água:** a camada de fundo (atrás das casas) descia até o fundo da tela, e a parte de baixo aparecia escura dentro da água, embaixo do chão.
  - Agora `backLayer` só desce até ficar atrás do chão da frente (`floor + 24`).
  - Nos patamares erguidos pela maré, a camada desce até o chão de verdade (`ground + lift`).
- **Escada nova** (`makePuzzleArt` em `pixelart.ts`):
  - os montantes têm 5 px, com luz, meio e sombra, e nós na madeira;
  - as travessas são grossas, a cada 32 px, com luz embaixo e em cima e veio da madeira;
  - há amarrações de corda nas juntas e contorno escuro, como o resto da arte;
  - a primeira peça (`ladder_top`) tem pontas arredondadas e uma corda prendendo na borda de cima.
  - **Versão rústica (v126):**
    - os montantes são galhos um pouco tortos, que continuam retos nas emendas;
    - as tábuas ficam inclinadas e as pontas passam dos montantes;
    - o cipó se enrola no montante da esquerda e tem folhas; ele se repete a cada 32 px, então emenda sem corte entre as peças;
    - um raminho sobe pelo montante da direita.
- **Escadas só embaixo de plataforma (v127):** nenhuma escada fica mais encostada ou por cima de paredão.
  - Fazenda, ovos, bigorna, veio de ouro, chave do céu, chave das asas e key5 ganharam uma plataforma flutuante (`floats`) na altura do bloco, com um vão de 1 tile até ele. A escada sobe do chão até ela.
  - Na fazenda, a casa daquela tela foi para o tile 14.
  - No pescador, a escada vai até a plataforma flutuante de altura 4; dali se pula para o paredão.
  - Nas áreas bônus (hollowtree e as variantes), a escada foi para baixo do meio da plataforma que ela alcança, em vez de ficar solta ao lado.
  - Cipó mais grosso (4 px, com brilho), enrolado nos dois montantes, com folhas a cada 5 px.

## Escadas por mundo, segredos e animais soltos (v128)

- **Sem grades**: os portões e placas de pressão saíram de key4 e da fazenda (as ovelhas pastam
  soltas); na Vila o curral virou **PASTO** sem cerca e o minigame das ovelhas perdeu a cerca do
  fundo. O código de `gates`/`plates` do `PuzzleSystem` continua, mas nenhuma fase usa.
- **Escadas** (`src/game/climb.ts`, classe `Climb`): mecânica de subir tirada do puzzle e reusada.
  - Cor por mundo: `ladderPalette(def.tiles)` (`secrets.ts`) + `makeLadder(scene, pal)`
    (`pixelart.ts`) criam `ladder_<id>`/`ladder_top_<id>` (grama, floresta, caverna/mina,
    pradaria, areia, navio, céu com flores, pântano, vulcão com cipó em brasa).
  - O desenho vai do chão até a parte de baixo da plataforma de cima (`Level.undersideAt`),
    encostando 12 px; a escada lógica continua até o alto dela.
  - A plataforma onde a escada chega fica 1 tile mais larga de cada lado (`widenLadderFloats`,
    no construtor do `Level`), sem entrar em paredão nem encostar em outra plataforma.
- **Segredos** (`src/game/secretfx.ts`, `SecretSystem`; lugares em `findSecretSpot`):
  metade das fases comuns da história (índice par, sem voo/chefe/puzzle/fuga/campo/mar/dungeon/
  mausoléu/casa assombrada/bônus) escondem um de dois segredos, num chão plano e livre dentro de
  um cenário só, longe de casas e placas:
  - **Pé de feijão**: o chão brilha (✦) de vez em quando; golpeado, brota um pé de feijão
    (`beanstalk`, escalável com ▲) até uma plataforma escondida (`Level.addSecretFloat`) com 5 moedas.
  - **Passagem**: monte de terreno falso (`Level.drawFakeMound`, desenhado na frente dos
    lutadores, só o topo segura); dentro dele a caveira vira uma **bola de luz** e aparecem 4 moedas.
  - Se o preferido não cabe, tenta o outro. Céu e casa assombrada só usam pé de feijão.
  - ~21 fases ganharam segredo. Moedas voltam a cada vez que a fase é jogada (não há save de segredo).
- Falas atualizadas: fazenda ("Ovelhas soltas, pasto aberto") e key4 ("Machado e ponte").
- Testes: `secrets.test.ts` (11).

## Tela inicial limpa e música em dueto (v129)

- **Cenário do menu enxuto** (`MenuScene.create`): saíram as folhas voando, a magia do Xamã
  (`zap`/`setForm`, que soltava chama, raios e clarão), a fogueira, a mina com ouro e picareta, a
  torre pirata, a cabana de pesca, a casinha dos gnomos, a árvore morta com caveiras, as pedras
  soltas e os arbustinhos miúdos (alguns ficavam meio enterrados). Ficou: céu, nuvens, montanhas ao longe,
  duas casas, três árvores, quatro arbustos, a ovelha pastando no meio, uma
  caveira passeando e o Xamã na nuvem só flutuando. O segredo da ovelha que come o menu continua.
- **Música do menu = dueto** (`Style.duo` em `music.ts`): só a ocarina e o violão clássico
  dedilhado (fingerstyle, `fingerstyle()`): polegar no baixo do 1º tempo (e a quinta no meio dos
  compassos pares), dedos i-m-a subindo e descendo (p-a-m-i na volta seguinte), acorde arpejado
  devagar no fim de cada frase. Sem piano nem harpa (nem na camada calma). Nenhuma nota do violão
  soa por cima da ocarina no mesmo instante. As notas ficam dentro das amostras já aparadas.
  Testes em `music.test.ts` (o menu saiu dos testes do piano).

## Editor de fases com arrastar e soltar (v130)

- **Como abrir**: botão **✎ EDITOR** na tela inicial (tecla E) ou o link com `?editor`. Abre por
  cima do jogo (HTML, `src/editor/editor.ts`, carregado só quando pedido) e pausa a tela de baixo.
- **O que dá para editar** (todas as 127 fases de `LEVELS`, inclusive a arena do chefe, que aparece
  como o cenário depois do último): chão e plataformas (mover, mudar altura e puxar as pontas para
  mudar o tamanho), inimigos (todas as criaturas, variantes e as do Reino das Asas), itens da
  história e do versus, enfeites, aranhas penduradas, placas (texto), vento, item secreto, início da
  história e do versus; quebra-cabeça (chave, porta, presentes, escadas, molas, alavancas e blocos de
  cor, pedras de ouro, árvores, ovelhas, caranguejos) e casa assombrada (portas e destino, chave,
  alavancas, pisos-fantasma, pisos falsos, velas).
- **Uso**: arrastar da paleta (com busca) cria; arrastar no mapa move; painel da direita muda
  posição, tipo, texto, apaga e duplica. Setas movem, Delete apaga, Ctrl+D duplica, Ctrl+Z/Ctrl+Y,
  Ctrl+roda dá zoom, camadas mostram/escondem grupos. **Testar fase** abre a fase editada no modo
  livre.
- **Onde fica salvo**: na hora, no `localStorage` (`skullshift.leveledits.v1`, por id de fase, só a
  parte editável: cenários, inícios, vento, item secreto, quebra-cabeça, casa assombrada, arena).
  Na abertura do jogo, `main.ts` chama `applyStoredEdits(LEVELS)`: primeiro as edições que vêm com
  o jogo (`src/data/leveledits.json`), depois as do navegador. **Exportar** baixa (e copia) o
  `leveledits.json`; para valer para todo mundo, é só pôr o conteúdo em `src/data/leveledits.json`.
  **Restaurar fase** volta ao original (guardado antes de aplicar as edições).
- **Núcleo puro** (`src/editor/model.ts`, testes em `model.test.ts`): `listElements` /
  `writeElements` (lista plana de elementos ↔ fase; ida e volta sem perda conferida nas 127 fases),
  `moveElement`, `resizeElement`, `addElement`, `removeElement`, `setField`, `applyEdits`. Trechos
  ficam dentro de um cenário, uma placa por cenário, os inícios não somem.
- O editor é uma ferramenta de criação e está só em português (o botão do menu está nos 11 idiomas).
- Edições congelam as listas da fase: se `placeBeasts`/`placeDeco` mudarem no código, a fase
  editada continua como foi salva (restaurar volta ao novo original).

## Editor de fases completo (v131): benchmarking e ferramentas

**Benchmarking (editores de referência):**
- *Super Mario Maker 2*: paleta para arrastar, borracha, "multigrab" (seleção em caixa), copiar/colar, alternar na hora entre editar e jogar, código do nível.
- *Lönn* (editor de Celeste): salas que se inserem/duplicam/apagam, painel de propriedades da sala e da entidade, camadas.
- *LDtk* / *Tiled*: pintar o terreno com pincel em vez de montar blocos, camadas que se escondem, verificação de problemas.

**O que entrou** (`src/editor/editor.ts` = interface; `tools.ts` e `check.ts` = lógica pura com testes):
- Ferramentas: Mover/selecionar (V), Pincel de chão (B, altura 1–6 ou campo), Abrir buraco (G), Borracha (X), Arrastar a vista (H ou Espaço/botão do meio).
- Seleção em caixa (arrastar no vazio), Shift+clique, mover em grupo (mouse ou setas, Shift = 5 tiles), Ctrl+C/X/V (cola onde o mouse está, vale entre fases), Ctrl+D, Ctrl+A, Delete; troca em massa do tipo de inimigo.
- Botões em cada cenário: trocar com vizinho, duplicar, inserir vazio, esvaziar, apagar (mínimo 3). Mudar o número de cenários zera o desfazer.
- Propriedades da fase (nada selecionado): nome, frases de abertura/vitória, tema, tiles, limpar para avançar, pântano, brasa.
- Verificação (`checkLevel`): alcance com pulo/duplo/molas/escadas/vento/pontes + poderes de forma (prólogo, prova, objetos de forma no caminho); início em buraco, inimigos em buraco, itens enterrados, chave/porta, portas da casa assombrada, cenário sem inimigos em "limpar", duplicados, excesso de inimigos. Pula fases de voo, fundo do mar, perseguição, `sea`, `haunt` e `field`. Nas 127 fases originais: 0 erros, 0 avisos (só dicas).
- Plataformas fora de alcance ficam tracejadas em vermelho; clique num aviso leva até o lugar.
- Minimapa clicável; figuras do jogo (`textures.getBase64`) na paleta e no mapa, com emoji de reserva.
- "▶ Testar daqui" (T) começa no cenário da tela (troca `storyStart` só durante o teste); "⏮ Testar do início" (Shift+T); botão "✎ Voltar ao editor (F2)" durante o teste.
- "🔗 Código": `SKS1-…` (deflate-raw + base64url); Importar aceita código ou JSON.
- Esc não fecha mais o editor (só tira a seleção/volta a mover); sair é "✕ Fechar".

## Editor no menu e textos mais nítidos (v132)

- **Editor de fases no menu:** a opção "EDITOR DE FASES" fica na lista de modos (depois de JOGAR), entre LIVRE e CONFIGURAÇÕES. Ela está traduzida nos 11 idiomas. O botão ✎ EDITOR (tecla E) da tela inicial e o link `?editor` continuam funcionando. Para caber a opção nova, o espaço entre as linhas diminuiu: 38 px no computador e 100 px em pé.
- **Textos nítidos** (`src/ui/sharptext.ts`, chamado em `main.ts`):
  - Todo `Text` do Phaser é desenhado em resolução 2× a 3×, conforme o devicePixelRatio. O padrão era 1×.
  - A textura do texto usa filtro LINEAR. O resto do jogo continua com pixelArt/NEAREST.
  - Assim, o texto não fica mais serrilhado nem manchado quando é encolhido ou aumentado (botões a 0,85×, opção selecionada a 1,08×).
- **Limite que sobra:** o jogo inteiro é desenhado numa tela de 1280×720, que o navegador estica. Para ficar mais nítido em monitores grandes, seria preciso desenhar a tela inteira em resolução maior. Isso afeta o motor gráfico todo e o desempenho no celular, então fica para depois e só com o aval do usuário.

## Edições do editor valendo no jogo (GitHub) e alta resolução no computador (v133)

### Editor → GitHub → jogo
- **Arquivo das fases editadas:** `skullshift/src/data/leveledits.json`. O jogo o importa (vale em cada versão gerada) e também o lê do GitHub ao abrir.
- **Botão ⇪ GitHub no editor** (`src/editor/github.ts` e `githubDialog` em `editor.ts`):
  - Mostra o que muda: fases editadas e fases que voltam ao original.
  - Pede um token do GitHub de quem edita. Precisa ser um token fine-grained, só neste repositório, com Contents: Read and write. Ele fica salvo só no navegador e tem o botão "Esquecer token".
  - Lê o arquivo atual pela API, junta com os rascunhos e grava um commit no ramo. Se o arquivo mudou no meio, tenta mais uma vez.
- **Ramo e repositório padrão:** vêm do git na hora do build (`__EDITS_SRC__` em `vite.config.ts`). Dá para trocar por `EDITS_REPO`/`EDITS_BRANCH` ou na própria janela.
- **Três camadas de edição** (`src/editor/store.ts`):
  1. o arquivo que veio com a versão, ou o lido do GitHub se foi lido depois desta versão;
  2. os rascunhos deste navegador (`skullshift.leveledits.v1`). Rascunho `null` = "volta ao original" (o ⟲ Restaurar de uma fase que já está editada no jogo);
  3. depois de enviar, os rascunhos são apagados e o arquivo enviado vira a cópia guardada (`skullshift.leveledits.published.v1`).
- **Ao abrir o jogo:** `refreshPublished` busca o arquivo em raw.githubusercontent.com (repositório público, sem token), em paralelo com o idioma, por até 2,5 s. Se mudou, reaplica nas fases. Uma fase que perdeu a edição volta ao original. Sem internet, vale a última cópia guardada.
- **Na lista de fases:** ● = rascunho para enviar; ☁ = editada no jogo. O rodapé diz em qual estado a fase está.
- **Atenção:** o editor grava no ramo de onde o jogo foi gerado. Antes de enviar um commit seu, faça `git fetch` + merge desse ramo, porque pode haver commits do editor lá.
- **Não verificado:** se a página publicada (artifact) consegue acessar `api.github.com` e `raw.githubusercontent.com`. Se ela bloquear, o envio mostra "Sem conexão…". Nesse caso, use ⇩ Exportar e coloque o arquivo em `src/data/leveledits.json`.

### Alta resolução no computador (`src/ui/hires.ts`)
- **Onde vale:** só com mouse como ponteiro principal (`pointer: fine`) ou na versão Steam. No celular nada muda.
- **O que muda:**
  - O canvas passa a ter o tamanho real da janela, até 2× (2560×1440). O jogo continua em 1280×720 por dentro: coordenadas, câmeras e toque.
  - `gl.viewport`/`gl.scissor` são multiplicados pelo fator quando o desenho vai para a tela. Quando vai para texturas internas, não.
  - `drawingBufferWidth/Height` devolvem o tamanho "do jogo".
  - `readPixels` da tela reduz a imagem (a foto da pausa continua 1280×720).
- **Quando recalcula:** ao mudar a janela ou entrar em tela cheia, e pelo ajuste **Alta resolução** (TELA, só no computador; `settings.hires`, ligado por padrão).
- **Testado:** menu, mapa do mundo, versus em jogo, memória (efeitos de câmera), janela pequena (volta a 1×) e celular (continua 1280).
- **Linhas finas nas emendas** da cena de memória: já existiam antes, em 1×. Não foram causadas por esta mudança.

## Bateria de testes de 24h (dezembro de 2026)

Rodadas registradas em `tests/LOG_DE_TESTES.md`; plano em `tests/PLANO_DE_TESTES.md`. Nesta máquina
não foi possível baixar o Chromium, então os níveis com navegador (`tests/e2e/harness.cjs`) ficaram
para depois. O que entrou:
- **Integridade dos dados** (`src/test/integrity.test.ts`): ids únicos, cenários, falas do Xamã
  ligadas a fases que existem e que disparam, códigos de fase que vão e voltam iguais.
- **Dados guardados no navegador**: save, ajustes, teclas trocadas, recordes, mapa de mortes,
  desafio do dia e run da dungeon estragados não quebram mais o jogo (cada um confere o formato
  ao ler e volta ao padrão).
- **Editor**: `src/editor/sane.ts` limpa edições estranhas antes de aplicar; códigos de fase com
  bomba de descompressão são recusados; arquivo de fases acima de 1 MB no GitHub não é apagado.
- **Online**: teste de propriedade do lockstep com redes sorteadas; pacotes e 'start' estragados
  do outro lado são ignorados (antes, uma confirmação absurda congelava a partida).
- **Progressão, masmorras, conquistas e idiomas**: testes próprios em `src/test/`.
- **Steam**: a conquista do final secreto mudou de `chosen` para `freechosen` (o id repetia o de
  "O Escolhido"). Falta cadastrar `ACH_FREECHOSEN` no painel do Steamworks.
- **Habilidade emprestada** (`levelNeeds` em `game/abilities.ts`): fase com pedras pede o martelo e
  fase com árvores pede o machado. Se o jogador chega nela sem a habilidade (o Veio de Ouro das
  Minas abre antes da Forja), o `GameScene` empresta só para aquela fase e mostra o aviso.
  `src/test/abilitygate.test.ts` joga a história sem cada habilidade e confere.
- **Memória dos selos**: a memória de um selo quebrado aparece de novo no mapa se o jogo fechou
  antes dela (`memoryDue` em `game/areas.ts`); o final fica gravado no começo do epílogo.
- **Saneamento de entradas**: nome do outro jogador online (`sanePeerName`, até 12 letras, uma
  linha), movimento vindo da rede (fica entre -1 e 1), configurações (só valores que o menu deixa
  escolher, ver `RANGES` em `game/settings.ts`) e recordes do contra-relógio (tempo maior que 0).
- **Save**: a migração do save antigo só marca feita depois de gravar o slot 1; contadores diários
  dos jogos da vila (`mg_*`) de dias passados saem ao contar uma partida (`dropStats`). O pega-ovelha
  usa a mesma regra de recompensa da arena e da corrida (`game/villagegames.ts`).
- **Verificador do editor**: escalar só sobe parede de chão (plataforma solta no ar se alcança
  pulando); as fases do jogo passam sem erro e sem aviso.
- **Testes de mutação** (rodadas 17 a 28): erros plantados de propósito, um por vez, nas regras
  do jogo; cada um que passava sem teste ganhou o seu. Para repetir: trocar uma condição, rodar
  `npx vitest run`, desfazer.
- **Rodadas 29 a 37** (achados 27 a 35, detalhes no log):
  - nomes de jogador passam por `cleanName` (`game/names.ts`), que nunca corta emoji ao meio;
  - `errorKind` (`game/health.ts`) e o `kindOf` do `index.html` usam as mesmas regras para dizer
    se o erro é de espaço, de navegador bloqueado ou de download;
  - `buttonize` (`game/buttons.ts`) troca as palavras de ação numa passada só (antes saía
    `[[ガード]]` no toque em japonês e chinês);
  - `touchLayout` (`game/touch.ts`) mantém cada botão de toque dentro da faixa do painel em
    qualquer tela (`src/test/touchlayout.test.ts` cobre 13 aparelhos);
  - o `sw.js` só troca de versão se baixou tudo e só guarda página boa como cópia sem internet;
  - a versão de computador só serve arquivos de dentro de `game/` e ignora resolução inválida;
  - gestos: toque do trackpad (aperta e solta entre dois quadros) ataca, e defender com o
    segundo dedo não pega item ao segurar.
- **Rodadas 38 a 44** (achados 36 a 39, detalhes no log):
  - o extrator de textos (`scripts/i18n/extract.py`) ignora testes e o editor (só português);
  - Trocar botões: Pular e Subir (escada) podem dividir a mesma tecla (`SHARED` em
    `game/remap.ts`); pôr Pular no W não tira mais o W de subir escada;
  - `Fighter.respawn` solta a caveira (`zipping` e `body.moves`): quem morria na tirolesa ou na
    escada renascia parado no ar e não pegava outra tirolesa;
  - pedras do teto e rochas que rolam (`game/field.ts`) esperam fora da tela do jogador: ao
    chegar, a primeira pedra tem o aviso inteiro e o ritmo da fase continua (igual aos canhões
    de `game/sea.ts`);
  - testes novos com peças de mentira: teclado e controle (`controls.test.ts`), toque
    (`touchread.test.ts`), IA dos inimigos (`ai.test.ts`), escadas (`climb.test.ts`), Fuga da
    Forja (`escape.test.ts`), perigos do campo (`field.test.ts`) e renascer (`respawn.test.ts`).
- Pendente de quem tem acesso: registrar `ACH_FREECHOSEN` no Steamworks; rodar os testes de
  navegador (`tests/e2e`) numa máquina com Chromium; testar no emulador do Firebase a mudança
  sugerida na Rodada 36 (convidado escreve só o campo `guest`).

## Pacote de dezembro de 2026: navio, Mercador, Empório, Steam e editor em camadas

- **Fundo como dados** (`src/game/backdrop.ts`): nuvens, colinas, casas, árvores, navios ao longe,
  escoras da mina e teias são uma lista `BackdropItem {k, x, y, f, s?, v?}`. `defaultBackdrop` gera
  a lista padrão (determinística por fase); `def.backdrop` (gravado pelo editor) a substitui.
  `x`/`y` são de tela com a câmera no começo da fase e `f` é o scroll factor. `level.areaBackdrop`
  desenha. Artes em pixel art no `src/game/backdropart.ts` (escora/lampião, santuário, portão de
  paliçada `lock_gate`, tablado `fplank_*`).
- **Nada de chão de terra voando**: plataformas flutuantes (`floats`) viram tablado de madeira
  com esteios até o chão ou afundando atrás da água (`Level.woodFloat`). Céu usa nuvem encantada,
  casarão usa `hplank`, navio usa verga. `undersideAt` devolve a base do tablado.
- **Navio** (`src/game/sea.ts`, `seaart.ts`): casco com tileSprite, mastros com vela, vergas,
  cesto de gávea e mastaréu com a bandeira pirata presa na ponta. Navios do horizonte usam a mesma arte.
- **Bichos**: tabela `MORE_BEASTS` em `level.ts` espalha tartaruga, cobra, urso, peixe-bomba e
  ladrão (cerca de 60 lugares) além de `NEW_BEASTS`.
- **Chefe Mercador** (`src/game/merchantboss.ts`): o ladrão como mercador estilo RE4, do tamanho do
  Ossian, no Tesouro dos Goblins (`boss.kind 'merchant'`, `cast` carrega os sprites). Golpes:
  investida, adagas alta/baixa, fumaça (some e volta atrás do herói), bolsas que explodem,
  assobio (sombras), "LIQUIDAÇÃO!". Não fala (regra da lore): só gestos e textos de efeito.
- **Empório** (`ShopScene` + `src/ui/shopart.ts`): interior estilo Cuphead, Mercador atrás do
  balcão, ovelha dormindo no balcão, lousa com as falas.
- **Barreira "limpe a área"**: portão de paliçada com cadeado de caveira (`updateLockWall`), que
  afunda quando a área fica limpa.
- **Steam** (`desktop/`): ponte nativa C++ (`desktop/native`, SDK 1.65, Node-API) com conquistas,
  Steam Cloud (sincroniza as chaves `skullshift.*` no preload) e Rich Presence (`#Status`); o
  steamworks.js fica de reserva. Compilar com `npm run native -- <pasta ou zip do SDK>` (Windows
  precisa de Build Tools, macOS de Xcode). O jogo chama `steamPresence`/`steamSaveNow` (`platform.ts`).
- **Validação multiagente** (`.claude/agents`, `.claude/skills/validar-fases`,
  `scripts/validar/capturar.cjs`): captura um quadro por cenário e 7 agentes avaliam cenário,
  personagens, interface, narrativa, level design etc. Relatório em `validacao/` (fora do git).
- **Editor em camadas** (`src/editor/editor.ts`): camadas com mostrar/esconder e cadeado; camada
  **Fundo** com as peças do parallax arrastáveis (posição no cenário onde a peça "mora", igual à
  câmera), duplicar/apagar/trocar tipo, profundidade e tamanho, "⟲ Fundo padrão"; botão
  **📷 Prévia do jogo** (tecla P) que abre a fase por trás do editor, fotografa cada cenário com
  a câmera do jogo (sem herói e interface) e mostra a foto por baixo dos elementos, com
  transparência ajustável. `def.backdrop` passa por `editableOf`/`applyEditable` e `sane.ts`.

## Oficina de fases (dezembro de 2026)

Modo no menu ("OFICINA DE FASES"), cena `maker` (`src/scenes/MakerScene.ts`). O hub é DOM (como o editor), com abas Minhas fases / Baixadas.

- **Gravação**: `src/maker/store.ts`, chave `skullshift.maker.v1`, até 60 fases. Cada `MakerLevel` guarda o `Editable` do editor, estilo, `cleared` (prova de conclusão), melhor tempo, jogadas e vitórias. `editMaker` zera `cleared` quando a fase muda de verdade.
- **Slot**: `src/maker/slot.ts` empurra um nível `secret` no fim de `LEVELS` (`MAKER_SLOT`), como a dungeon. `mountMaker` aplica o `Editable` nele. `makerReturn(scene)` volta para a Oficina, ou para o editor quando a partida é um teste (`setMakerReturn`).
- **Jogo**: `GameScene.makerUid` liga o modo; a vitória chama `clearMaker` e mostra tempo e mortes, sem XP nem moedas, com `setFreePlay(true)`. A pausa e a vitória do `UIScene` voltam pela `makerReturn`.
- **Editor**: `openEditor(game, idx, { maker: uid })` esconde a troca de fase, salva por `persist()` → `editMaker` e troca o arquivo de fases por "Compartilhar (código)" / "Voltar à Oficina".
- **Código**: `encodeLevel('maker', ed)` (SKS1-); "Jogar código" passa por `saneEditable` e entra como baixada.
- Testes em `src/maker/store.test.ts`.

### Evoluir a Oficina (sistema multiagente)

- Auditoria de Super Mario Maker 2 e LittleBigPlanet, limites e backlog priorizado em
  `docs/oficina/REFERENCIAS.md` (16 itens, 4 ondas; a coluna Estado é atualizada a cada onda).
- Orquestração: skill `.claude/skills/evoluir-oficina/SKILL.md` (na raiz do repositório). Agentes:
  `oficina-arquiteto` (plano + contrato em model/sane/store), `oficina-editor`, `oficina-jogo`,
  `oficina-hub` (um dono por arquivo, em paralelo), `oficina-traducao`, `oficina-testador`
  (unitários + e2e Playwright) e `oficina-revisor` (aprova ou devolve). Planos em `docs/oficina/planos/`.
- Traduções: `scripts/i18n/retext.py` troca/acrescenta um texto PT-BR no código e nos 11 idiomas.
- **Onda 1 (itens 1, 2, 7, 11, 16)**:
  - Condição de vitória opcional (`src/editor/goals.ts`: sem morrer, sem pular, derrotar N, pegar N
    moedas, tempo limite), escolhida nas propriedades da fase no editor da Oficina. Regras puras em
    `src/maker/rules.ts`; o `GameScene` conta mortes, pulos, abates e moedas da Oficina (abates não
    contam como moeda), o `UIScene` mostra a linha do desafio e a tela "DESAFIO PERDIDO/NÃO CUMPRIDO".
  - A prova de conclusão só vale vencendo do início com a condição cumprida (`clearMaker(..., goalOk)`).
  - Descrição (140) e até 2 etiquetas (`MAKER_TAGS`), editadas no diálogo "Detalhes" do hub; filtro por
    etiqueta. `goal/desc/tags` vão no código SKS1 (`PROP_KEYS`); fases antigas seguem iguais.
  - Estatísticas no cartão: jogadas, % de vitórias, recorde e cenário com mais mortes (`deathsBy`).
  - Paleta: favoritas (clique direito ou ☆) e recentes no topo (`.ed-fav`), Shift+1–9; clicar numa peça
    a escolhe e o próximo clique no mapa a coloca (Esc cancela). Arrastar continua funcionando.
  - E2E: `node scripts/oficina/e2e-onda1.cjs` (servidor em 5175), capturas em `validacao/oficina/`.
- **Onda 2 (itens 4, 5, 14, 15)**:
  - Rastro do último teste (`src/editor/trail.ts`): o jogo grava os pés do herói e as mortes quando o
    editor arma o teste; o editor desenha a linha pontilhada, ✖ nas mortes e ⚑ na vitória (menu Ver).
    Fica em memória + sessionStorage; mexer nos cenários apaga.
  - Desafio sem fim (`src/maker/endless.ts`): na aba Baixadas, mínimo de 3 fases, 5 vidas, +1 a cada 5
    fases; morrer, perder o desafio ou PASSAR FASE custa vida. Recorde em `skullshift.maker.endless.v1`.
    Sem ouro nem XP; sair por qualquer caminho encerra; R não recomeça durante o desafio.
  - Favoritar (★) e nota de 1–3 caveiras nas baixadas (só depois de jogar), ordenar por Nota e filtro
    Favoritas. Nota e favorita não vão no código.
  - Atualizar compartilhada: o SKS1 leva `props.share = {o, r}` (autor e versão; a versão só sobe quando
    a fase muda). "Jogar código" compara com `importCheck` e oferece SUBSTITUIR E JOGAR (mantém uid,
    nota, favorita) ou JOGAR A MINHA. Código sem `share` entra como fase nova.
  - E2E: `node scripts/oficina/e2e-onda2.cjs`.
- **Onda 3 (itens 3, 6, 8, 9, 10)**:
  - Código curto (`src/maker/shortcode.ts`): 9 caracteres (XXX-XXX-XXX, sem 0/O/1/I), hash do código
    longo num índice local `skullshift.maker.short.v1`. Só vale no mesmo navegador (os textos avisam);
    "Jogar código" aceita os dois.
  - Mundos do criador (`src/maker/worlds.ts`, `skullshift.maker.worlds.v1`): até 4 mundos × 5 fases, aba
    Mundos no hub com mapa ✓ ▶ 🔒; a partida fica em memória como o desafio sem fim (não se misturam),
    PRÓXIMA FASE na vitória, R não tira do mundo.
  - Música e luz (`src/editor/mood.ts`): `props.music` (trilha de uma área) e `props.light`
    (dia/entardecer/noite); o véu fica abaixo do HUD; só no modo história, fora do voo. Não pede nova prova.
  - Bolsa de trechos (`src/editor/bag.ts`, `skullshift.editor.bag.v1`): Shift+B guarda a seleção (B é o
    pincel de chão), aba 🎒 Bolsa na biblioteca. Colar (inclusive Ctrl+V) descarta peças de sistemas que a
    fase não tem e avisa.
  - Gatilho de área (`src/editor/triggers.ts`, `src/game/areatrigger.ts`): peça `trigger` só na Oficina,
    até 12 por fase, ações portão/ponte/inimigos/placa, alvo relativo à zona; dispara uma vez por partida.
  - E2E: `node scripts/oficina/e2e-onda3.cjs`.
- **Onda 4 (itens 12, 13; backlog completo)**:
  - Combinações (`src/editor/combos.ts`, `src/game/combo.ts`): inimigo `[tile, id, asas?, carrega?]`;
    asas recusadas para quem já voa, bicho de água, quem cava e os grandes (lista fixa em combos.ts —
    variante grande nova entra nela). O voador paira ~1,5 tile sobre o chão onde nasceu, desce perto do
    herói, e o primeiro golpe derruba as asas. O item carregado cai ao derrotá-lo. Baú (`Editable.chests`,
    até 12, só na Oficina) abre ao encostar e solta o inimigo uma vez por partida.
  - Fantasma do recorde (`src/maker/ghost.ts`): amostra a cada 100 ms, até 8000 letras por fase, em
    `MakerLevel.ghost` (fora do SKS1 e das baixadas). Grava na vitória do início com recorde e condição
    cumprida; editar a fase apaga. Selo 👻 no cartão. A Oficina saiu do contra-relógio da campanha.
  - E2E: `node scripts/oficina/e2e-onda4.cjs`.

### Capturador da validação (scripts/validar/capturar.cjs)

- Espera o prólogo acabar (`cutscene`), tira a foto sem o pisca da invencibilidade, espera o chefe
  entrar no último cenário das fases com chefe, nunca teleporta para cima de um vão e dá 90 quadros
  por cenário.


## Qualidade (rodadas, dezembro de 2026)

- Sistema de 20 agentes: skill `.claude/skills/qualidade-jogo/SKILL.md`, agentes `.claude/agents/qa-*.md`
  (15 testadores por lente, coordenador, mecânica, estética, dinâmica, verificador). Base em
  `docs/qualidade/GDD.md` (pilares P1–P5) e `docs/qualidade/PLANO.md` (MDA, lentes, fluxo, game feel, escala S1–S4).
- Evidências: `node scripts/qualidade/coletar.cjs --base <url> --saida validacao/qualidade/rodada-N` (fora do git).
- Rodada 1 (`docs/qualidade/rodadas/1/`): pulo variável + coyote + buffer (`Fighter.ts`), aviso no golpe inimigo,
  capangas que somem quando o jogador cai (`boss.ts dismissMinions`), vidas do HUD (`GameScene.livesLeft`),
  emissores reaproveitados, chefes de voo com aviso e vida pela montaria, vinhetas fora do abafamento
  (`music.ts jingleGain`), faixa do Rei Tubarão, TROCAR BOTÕES em pé, lore coerente com a ordem livre.
  Backlog da rodada 2 no `RELATORIO.md`.

### Rodada 2 de qualidade (aprovada, f3b654b)
14 mudanças S2 (mecânica, estética, dinâmica, roteiro); detalhes e medidas em
`docs/qualidade/rodadas/2/RELATORIO.md`. Pendências para a rodada 3 no fim do relatório.

### Rodada 3 de qualidade (aprovada 11/12, d990d9c + 1e8eb01)
16 testadores sobre a coleta de 7212a3c; 12 mudanças (`docs/qualidade/rodadas/3/`). Coop: botão PASSA no
toque e tecla do passe sob o retrato (`touch.ts`, `buttons.ts actionKey`), forma perdida volta pela fonte
do cenário após 180 passos (no hash), aparar o troll só com toque isolado (`PARRY_GAP` 18), trilha e sons
do coop (`COOP_MUSIC`, `COOP_SFX`), avisos sem cobrir barra/balões, HUD legível, visão do Xamã na
`coop_3`, CPU fora do parceiro (só DEV). Solo: faixas entre a barra do chefe e o balão, Recife c0 no h1,
fala da revelação. Ferramentas: robôs leem o voo e pulam o coop; cauteloso nas Teias; coletor com menu
de modos, pausa e coop. R3-11 (cauteloso ≥ 20% em `cave` em todas as corridas) ficou no backlog.

### Rodada 4 de qualidade (aprovada, 11 de 12)
Perigos do mar ferem no Fácil/Padrão (`wounds`, fora das mortes), vidas cheias no portão do rei, falas do
voo destravadas, golpe de trás no quadro certo, picareta 2 blocos, HUD solo sem "PLAYER 1", 1º vão sem
inimigo no pouso, reef c1, Empório em ondas, tamanho do texto nas placas e lembranças, robôs com semente e
mediana de 3 rodadas (`robos/mediana.txt`). Backlog em `docs/qualidade/rodadas/4/RELATORIO.md`.

### Rodada 5 de qualidade (aprovada, 10 de 12)
Picareta sobe 2 blocos do chão de onde saiu (fecha os paredões da aranha) e `key5` refeita em degraus de 2 com
teste de alcance; coletor com `--anterior` (FASES NOVAS PARADAS); caranguejo fere na história; Pradaria,
`treetops`, reis e arenas ajustados; robô conta vidas gastas; Vela Extra na 1ª onda; cursor do Empório; fala da
separação do coop com gatilho `apart`. Achados do voo e da música para a outra sessão no §4 do PRIORIDADES.
Backlog em `docs/qualidade/rodadas/5/RELATORIO.md`.

### Voo: achados da rodada 5 resolvidos
Quem fica parado não vence mais (leque ±70, atiradores em leque, escudo de 20 s no chefe), atirador com o tiro
armado à vista, colisão = bolha ou brasa no peito, ferrão que atravessa 3, em pé mais lento. Medidor
`scripts/voo/medir.cjs` (parado/desvia, ~1 min). Detalhes e o que ficou de fora (música) em
`docs/qualidade/rodadas/5/VOO.md`.

## Arte (rodadas, dezembro de 2026)
Skill `arte-jogo` (12 agentes: 5 validadores, coordenador, 5 artistas, verificador). Só a arte feita em
código entra; os sprites originais do Tiny Swords ficam fora. Catálogo: `scripts/arte/catalogo.cjs` +
`pranchas.py` → `validacao/arte/rodada-N/` (fora do git).
- Rodada 1 (aprovada, 3d0734b): 15 correções R1-01..R1-15 (`docs/arte/rodadas/1/`). Para a rodada 2:
  paletas dos reis (`sheets.ts`, `kingsart.ts`, `sharkart.ts`), acessório carimbado em cada quadro,
  tint do `mine_brace` e fios da teia (`level.ts:4019`, `sea.ts:126`), escala 3x, `ember_isle`.
- Rodada 2 (aprovada, 97b33e9): arte do coop ligada no jogo (peles, balão, passe, elo, meia-lua e avisos
  do troll), HUD do coop em pixel, paletas dos reis, blocos/placa/portão, escada da mina, cadeado, fios da
  teia; catálogo com 288 texturas e 0 erros. Backlog em `docs/arte/rodadas/2/RELATORIO.md`.
- Rodada 3 (aprovada): anel, aura e etiqueta P1/P2 em pixel na cor real do jogador (`markerTextures` em
  `coopart.ts`), HUD da história e do coop em pixel (disco, pontos, RESERVA, vidas, corações), mapa do coop,
  chão de nuvem, bloco desligado vazado, teia, fumaça, tablados, coral, troncos, voo do morcego; catálogo com 330
  texturas, 0 erros, 0 UUID. Backlog em `docs/arte/rodadas/3/RELATORIO.md`.

## Multiplayer (rodadas, dezembro de 2026)
Skill `multiplayer-jogo` (13 agentes). Rodada 1 (aprovada, 8ab6ebf): Versus V1–V7 (canal `ctrl`
confiável, ping pela mediana, 8 s de tolerância, W.O./partida anulada, ESPERAR/ENCERRAR, cancelar sala,
Osso Teimoso e ventania) e Oficina O1–O5 (fase recusada guardada, limites no `sane.ts`, importação
honesta, `decodeLevelWhy`, prova só da Oficina).
- Rodada 2 (aprovada, 534e301): determinismo de caixotes/águas-vivas/maré (`src/net/detmath.ts`), resumo
  com quebra-cabeça e maré, coop online com os dois salvando, `done` dos dois, PRÓXIMA FASE na mesma sala,
  assinatura da fase; Oficina com saneamento por lista (portão gigante), alturas de 0,25, `cleanLine`, selo
  no SKS1, COLAR, desafio sem fim explicado. e2e novo `scripts/multiplayer/e2e-coop-online.cjs` (17/17,
  com e sem rede lenta). Ainda fora: código de mundo `SKW1-`, sinalização do online (`FIREBASE_CONFIG`).

- Rodada 3 (aprovada, 13 de 13): online desligado avisa já na entrada, saídas e ausência honestas, reconexão
  com `iceRestart`, ritmo suavizado, ping e nomes traduzidos, CPU com níveis, link `#fase=` e ENVIAR, desafio sem
  fim justo, teto no saneamento. Backlog em `docs/multiplayer/rodadas/3/RELATORIO.md`.

## Modo coop "O Elo Partido" (v1, dezembro de 2026)
Skill `modo-coop` (10 agentes). Pico (goblin, P1 azul) e Bolota (gnoma, P2 vermelho), história paralela,
4 fases (`coop_1`, `coop_2`, `coop_3`, `coop_boss` com o Troll do Vau). Docs em `docs/coop/` (GDD-COOP,
HISTORIA, MECANICAS, FASES, ARQUITETURA, TESTES-v1, REVISAO-v1).
- Regras puras em `src/game/coop.ts`; diretor na cena `coopscene.ts`; chefe `coopboss.ts`; fases
  `coopLevels.ts` entram em `LEVELS` por `coopslot.ts`; save próprio `coopsave.ts`
  (`skullshift.coop.v1`); tela `CoopScene.ts`; HUD `src/ui/coophud.ts`; arte `coopart.ts`.
- Kit fixo da dupla: carregar, martelo, machado (sem picareta e sem cambalhota, para o passe valer).
- v1 aprovada com ressalvas (R1–R5 em REVISAO-v1.md); **v1.1 aprovada** (REVISAO-v1.1.md, 0bfad24):
  ressalvas fechadas, coop online pela sala (seletor VERSUS/COOP, `sendRoom`/`onRoom`, `bindOnline` em
  lockstep, `hold` no recomeço), atalho JOGAR ONLINE no mapa, volta 3 dos testes (troll vencido por robôs
  no Fácil e no Padrão; `coop_2` com passe de verdade; online com 0 divergências). Backlog v1.2 B1–B11 na
  revisão (B1: folga real do pulo duplo na investida é ±2–3 quadros, não ±6).
- **v1.2 aprovada** (REVISAO-v1.2.md, produção 41f3bcd): física do pulo da simulação igual à do jogo e
  investida do troll a 160 (toque de ~10 f passa); `coop_2` c2 com vão de 10 tiles que exige o passe e Pico
  sem arrancada no coop (`noDash`); degrau com teste varrido (`feetPrev`); aparar com trava de 24 passos
  (`PARRY_LOCK`); falas com gatilho `pass`/`split` e falante relativo `x`/`f`; caixote da maré carrega quem
  está em cima (`sea.ts` `carry`, vale também na história); sala do convidado traduzida; `startLocalMatch`
  com coop e e2e da campanha online inteira (31/31, 0 divergências). Backlog v1.3 D1–D9 na revisão.
- Servir cópia congelada: copiar `src scripts tests public vendor index.html` antes de subir o Vite
  (pasta criada depois de iniciar não é servida).

## Voo refeito (dezembro de 2026)
`ShmupSystem` (`src/game/shmup.ts`) guarda só as regras (rolagem, tiros, vidas) e implementa `FlightWorld`
(`flight/world.ts`), o contrato que as partes enxergam:
- **Montaria** (`flight/mount.ts`, `riderpose.ts` = contas, `riderart.ts`/`ridersheets.ts` = desenho): Ossian sentado
  segue o dorso quadro a quadro. O tiro **nunca** toca `*_attack`; a reação começa no quadro do tiro.
  `semSombra(scene, key)` dá a folha sem sombra de chão, para quem voa.
- **Ondas** (`flight/scripts.ts` = roteiro de cada fase, `waves.ts` = formações). Fase sem roteiro usa o gerador
  antigo. Os tempos conversam com `scenery-math.ts`: mudou um, reveja o outro.
- **Cenário** (`flight/scenery*.ts`): vento na skyroute, raios na stormflight, pôr do sol na duskflight, palácio na
  flight, sombra do Diabrete na plane. Respeita `flashes` e `motionFx`.
- **Chefes** (`flight/boss.ts`, `beeboss.ts` = Rei das Abelhas, `bossart.ts`): 3 partes, aviso de 450 ms ou mais e
  brecha depois de cada ataque; ficha de geração cancela o padrão em curso. A música muda a cada parte.
- **Rei das Abelhas** (`flight/kingbee.ts`): folhas `king_bee_*` feitas em código, **sem coroa** (decisão do dono).
- Capturas: `scripts/voo/capturar.cjs --base URL --saida PASTA --fases a,b --pactos bat,bee --so tiro,fase,chefe`
  (sirva uma cópia congelada: editar com o Vite aberto recarrega a página).
- Falas do voo esperam os raios (`FlightScenery.quietFor`), para nenhum balao cobrir a coluna avisada.
- `semSombra` tambem aceita animacao de varias folhas (`imp_attack`): limpa cada uma.
- `src/net/match.test.ts` depende de tempo real: com a máquina cheia pode falhar um caso; sozinho passa.
- **Ossian de perfil** (`flight/riderart.ts`): cabeça de um olho só, a mesma no morcego e na abelha; abre a boca no grito.
- **Grito** (`flight/mount.ts`): a carga é uma esfera de som nas garras (azul carregando, dourada pronta). Perto do chefe,
  `boss.ts` `stun()` cancela o ataque e o deixa tonto (`STUN_MS` 1600): tiro vale o dobro e encostar não fere. A vida dos
  chefes não mudou.

## Responsividade (rodadas, dezembro de 2026)
Skill `responsividade-jogo` (15 agentes `resp-*`). Regras em `docs/responsivo/CRITERIOS.md`; rodada em `docs/responsivo/rodadas/N/`.
- **Medir**: `scripts/responsivo/auditar.cjs` (62 telas, 10 aparelhos, idiomas, `--giro`) em px que o olho vê; `pranchas.py` faz
  antes e depois. Tela nova: `telas.cjs`.
- **Tamanho**: `src/ui/fit.ts` (`fpx`, `legible`, `tapSize`, `compact`), `boxtext.ts` (várias linhas numa caixa), `pillscale.ts`
  (botões), `boxTr` do i18n (uma linha). Número solto de letra ou botão não passa na auditoria.
- **Girar**: `src/ui/relayout.ts` refaz a cena guardando a escolha. Com prêmio, dado ou "desistir" abertos, espera fechar.
- **Dicas**: `src/ui/hint.ts` só fala do aparelho em uso (teclado, controle ou toque).
- **Textos**: placa em 3 linhas de 21 letras (12 em ja e zh-CN); abertura e dica até 84 letras. Testes: `locales.test.ts`,
  `explicacoes.test.ts`.
- **Falas do coop**: fila em `GameScene.coopSpeak`, uma por vez.
- Editor de fases fica de fora: é ferramenta de computador.

## Entrada do jogo (rodadas, dezembro de 2026)
Skill `entrada-jogo` (12 agentes `ent-*`): título, modos, escolha de controle e como jogar. Regras em `docs/entrada/CRITERIOS.md`.
Rodada 1 em `docs/entrada/rodadas/1/` (`RELATORIO.md`, `KIT.md` com as peças).
- **Peças** (`src/ui/`): `island` (fundo), `card`, `focus`, `footer`, `icons`, `deviceart`, `inputart`, `entry`. Forma parada nunca fica
  em `Graphics`: use `shape.ts` (cantos em textura, miolo esticado) ou `scenes/stamp.ts` (desenho inteiro, solto ao sair).
- **Como jogar**: `howtoStage.ts` encena cada golpe com o próprio personagem; as teclas vêm do `remap`.
- **Controle**: `setSoloChoice`/`soloDevices` (`controls.ts`) lembram o aparelho entre as cenas; `isRealKey` (`config.ts`) ignora o
  teclado da tela.

## Coop v1.3

Regras, troll, sons, cores, presentes e recordes no save, `coop_3` cen. 3 e 4 e textos: ver `docs/coop/REVISAO-v1.3.md`
(medidas e o que ficou). O online segue desligado fora dos testes até haver `FIREBASE_CONFIG`.

## Coop v1.4 e online pronto para ligar

- Coop: fase `coop_4`, casulo de verdade e falas por personagem. Ver `docs/coop/REVISAO-v1.4.md`. `PROTO` = 4.
- Online: testado com o SDK real no emulador oficial. Banco em `rooms/<código>/info` + `sig`, regras novas
  (`firebase/database.rules.json`; 63 conferências em `scripts/online/regras.cjs`), sala que se refaz se a internet de quem
  criou oscilar, TURN opcional. **Falta só o projeto Firebase do dono do jogo:** `docs/online/LIGAR.md`.
- Ouvintes da partida (`on*`) devolvem a função de desligar; resumos da sessão guardam só os últimos 600 quadros.

## Rodada 6 de qualidade, configurações, anticheat, denúncias e bug bounty (PROTO 5)
- **Relatórios:** `docs/qualidade/rodadas/6/` (um por área), `docs/configuracoes/GRAFICOS.md`, `docs/online/ANTICHEAT.md`, `docs/online/DENUNCIAS.md`, `docs/bounty/BOUNTY.md`.
- **Configurações** (`SettingsScene.ts`, `game/quality.ts`, `game/screenmode.ts`): 8 categorias. Opção nova = uma linha em `TABS`. Nenhuma opção gráfica muda a simulação. Até aqui o jogo abria sempre com os ajustes padrão (`settings.ts` lia o guardado antes de `RANGES` existir); corrigido, com teste.
- **Anticheat** (`src/net/anticheat.ts`): resumo com o estado escondido, semente sorteada pelos dois, `RULES_HASH`, resultado confirmado pelos dois. Sinal fraco nunca pune; prova forte só anula a partida. Selos levam a semente da partida: um selo atrasado da fase anterior anulava a seguinte. `rever-prova.cjs` refaz a partida.
- **Denúncias** (`src/net/report.ts`, `ReportScene.ts`, regras do banco): `scripts/online/denuncias.cjs` é a ferramenta do dono. Nada suspende sozinho. `limpar --valer` uma vez por mês.
- **Bug bounty** (`src/game/bounty.ts`, `BountyScene.ts`, `ossianskin.ts`, `cacafalhas.ts`): prêmio assinado (ECDSA P-256). `src/data/bountykey.json` é `null` até o dono rodar `scripts/bounty/chave.cjs` na máquina dele; a chave privada NUNCA entra no repositório nem numa sessão.
- **Combate:** pausa no acerto (`HIT_STOP`; no online é só visual), pulo guardado durante o golpe, abelha que voa, dicas em `SHIFT_TIP`. Golpes no mesmo quadro: choque (antes o jogador 2 sempre aparava).
- **Assistências** (`game/assist.ts`): rede de segurança e escudo de osso, só na história a pé, sem recorde.
- **Save:** `progress.ts` guarda em memória e relê antes de gravar. Fase desconhecida vai para `lost`, não some.
- **Robô de teste mudou** (`scripts/bots/bot.cjs`): os números não se comparam com os das rodadas 1 a 5.
- **Em aberto:** `chase` e `darkcave` ainda matam demais; nenhum robô vence os reis; o Xamã do mundo 9 derruba mais o robô que antes (5,2 → 7,9 quedas/min); rodada do Versus com mediana de 17,7 s (alongar pede mudar a regra, não a CPU).
