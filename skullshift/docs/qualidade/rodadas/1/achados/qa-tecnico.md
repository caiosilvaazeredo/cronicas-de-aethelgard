# Achados — qa-tecnico (rodada 1)

Lente: Playcentric (estabilidade antes de tudo), com olhar de desempenho no celular, memória e saves.
Evidência: `validacao/qualidade/rodada-1/` (erros.txt, robos/, fases_log.txt, capturas) e código em `src/`.
O jogo não foi rodado: as contas abaixo saem do código.

Resumo da rodada: **0 erros de página** nos 3 × 128 percursos dos robôs (`robos/resumo.txt`) e nas 21 fases
capturadas (`fases_log.txt`). Os 3 erros de `erros.txt` são 1 recurso 404 sem endereço e 2 falhas do coletor
na tela `howto` (TEC-07). Os problemas reais estão em memória/desempenho e no saneamento do save.

---

### TEC-01 — Cada passo na lava cria um emissor de partículas que nunca é destruído
- Lente: Playcentric (estabilidade) / Juice   Camada MDA: mecânica
- Gravidade: S2   Alcance: todas as fases com `ember: true` (5 em `level.ts`) e tema `volcano` (4): Forja Vulcânica e Céu de Brasa; folhas: toda fase com arbusto/árvore   Custo estimado: P
- Evidência: `src/scenes/GameScene.ts:1276-1281` — `this.add.particles(..., { emitting: false }).explode(n)` a
  cada `step`/`skid`/`land`; o emissor (um GameObject) fica na cena até ela sair. `src/game/Fighter.ts:543-546`:
  um passo a cada 300 ms andando e 170 ms no pique → 3,3 a 5,9 emissores novos por segundo; numa fase de 1–3 min
  (GDD §3) são **200 a 1000 emissores vivos**, todos na lista de atualização e de desenho. Mesmo padrão nas
  folhas do golpe perto de arbustos: `GameScene.ts:1352-1357` (2–3 emissores por golpe). Compare com `playFx`,
  que se destrói no fim (`src/game/fx.ts:39`), e com as bolhas, destruídas em `GameScene.ts:2641`.
- Por quê: GDD §3 (celular é plataforma-alvo) e §6 (a sensação "sustenta tudo, sem atrapalhar"): o custo cresce
  com o tempo dentro da fase e derruba quadros justamente no mundo de lava, onde o Desafio é maior.
- Proposta: criar **um** emissor de faísca e **um** de folha por cena no `create` (`emitting: false`) e chamar
  `emitter.explode(n, x, y)` neles; ou, no mínimo, `this.time.delayedCall(lifespan + 50, () => e.destroy())`
  logo após o `explode`.   Dono sugerido: estetica

### TEC-02 — Textura de 5120 px do Minotauro carregada no início e guardada para sempre
- Lente: Playcentric (desempenho no celular)   Camada MDA: mecânica
- Gravidade: S2   Alcance: o jogo todo (memória desde a abertura); `volcano` (chefe Minotauro Rubro) e fases com minotauro/troll em celulares com `MAX_TEXTURE_SIZE` 4096   Custo estimado: M
- Evidência: tamanhos lidos dos PNG: `public/assets/chars/minotaur_idle.png` **5120×320**, `troll_idle.png`
  **4608×384** (os dois acima de 4096); `minotaur_attack` 3840, `minotaur_guard` 3520, `troll_run`/`troll_dead`
  3840. `src/scenes/BootScene.ts:60-61` carrega os `minotaur_raw_*` já na abertura (≈ 18 MB de GPU em RGBA:
  6,2 + 4,7 + 4,3 + 3,1). `src/game/lazytex.ts:163-170`: o original do Minotauro **nunca** é liberado (só o do
  Troll), e `lazytex.ts:47` gera o chefe `boss_mino` do desenho grande, na largura original. O Phaser não divide
  texturas maiores que o limite da GPU (`node_modules/phaser/src/renderer/webgl/WebGLRenderer.js:842-844` só lê o
  limite). O próprio jogo já trata perda de contexto WebGL "quase sempre por falta de memória no celular"
  (`src/game/health.ts:101-106`).
- Por quê: GDD §3 (celular) e P5 (o chefe precisa aparecer). Numa GPU de 4096, a folha de 5120 px vira textura
  vazia (Minotauro Rubro invisível) e os 18 MB fixos aproximam a perda de contexto.
- Proposta: reempacotar as folhas grandes em grade (ex.: 2 linhas, ≤ 4096 px de largura) no
  `scripts/optimize-assets.py`, ou já gravar em disco as versões encolhidas do inimigo comum; carregar
  `minotaur_raw_*` só nas fases que usam o chefe (como os BEASTS) e liberar depois.   Dono sugerido: estetica

### TEC-03 — Cada abate, contra e troca relê e reanalisa o save centenas de vezes
- Lente: Playcentric (desempenho) / Game Feel   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases do modo história (cada abate, contra e transformação)   Custo estimado: P
- Evidência: `src/scenes/GameScene.ts:3846-3848` (`stat()` → `addStat` + `announceAchievements`), chamado em
  `GameScene.ts:2027` (abate), `:1159` (contra), `:3072` (troca). `src/game/achievements.ts:60` testa **todas**
  as ~40 conquistas, inclusive as já ganhas; várias percorrem listas inteiras (`AREAS.every(areaCleared)`,
  `puzzleLevels().every(giftsOf...)`, `TRIAL_LEVELS.every(...)`, `achievements.ts:25-48`), e cada consulta chama
  `current()` (`src/game/progress.ts:188-190`) → `loadSlot` → `migrate()` + `localStorage.getItem` +
  `JSON.parse` + saneamento completo (`progress.ts:126-161`). Num save adiantado são centenas de leituras e
  análises do save inteiro no quadro do golpe, mais uma gravação completa (`progress.ts:337-342`).
- Por quê: GDD §6 (Sensação/juice) e Swink: o engasgo cai no quadro do impacto, onde ficam a tremida e a parada
  do golpe; no celular, `localStorage` síncrono é lento.
- Proposta: guardar o `SaveData` analisado em memória (invalidar no `write` e no evento `storage`) e, em
  `checkAchievements`, testar só as que faltam: `ACHIEVEMENTS.filter((a) => !hasAch(a.id) && a.check() && unlockAch(a.id))`.   Dono sugerido: mecanica

### TEC-04 — Saneamento do save deixa passar fases inexistentes, ferreiro negativo e ouro infinito
- Lente: Playcentric (estabilidade de saves)   Camada MDA: mecânica
- Gravidade: S3   Alcance: saves antigos (fase renomeada), editados à mão ou corrompidos; Vila (ferreiro), Empório, contagem de fases   Custo estimado: P
- Evidência: `src/game/progress.ts:135` aceita qualquer texto em `done` e `completed = done.length` não é
  conferido com `LEVELS` (um id renomeado ou de fase secreta conta como fase principal; `completedCount()` decide
  ir para a Vila em `HowToScene.ts:368`); `secretDone` idem (`:143`). `nums()` (`:110-114`) aceita `smith`
  negativo ou fracionado, que vai direto para `heartsFor` e `smithCost` (`src/game/dungeon.ts:189`, `:172`).
  `coins`, `xp`, `ngPlus` usam `Math.max(0, Number(x) || 0)` (`:147`, `:151`, `:154`): `JSON.parse('1e999')`
  dá `Infinity`, que passa. O teste `src/test/progress.fuzz.test.ts:20-29` exige exatamente essas regras, mas
  só gera ações válidas, nunca um save estragado.
- Por quê: GDD §4 (Meta: horas de progresso) e escala S1 ("perde progresso"): um save inconsistente libera ou
  esconde fases e quebra a economia sem aviso.
- Proposta: em `loadSlot`, filtrar `done` pelos ids não secretos de `LEVELS` e `secretDone` pelos secretos;
  `smith` com `Math.max(0, Math.floor(x))`; `coins/xp/ngPlus` com `Number.isFinite` e `Math.floor`; acrescentar
  ao teste um caso com JSON corrompido.   Dono sugerido: mecanica

### TEC-05 — Emissores "de uma explosão só" acumulam na Vila, no Empório e no Menu
- Lente: Playcentric (memória)   Camada MDA: estética
- Gravidade: S3   Alcance: Vila dos Ossos (tela de longa permanência), Empório, Menu   Custo estimado: P
- Evidência: `src/scenes/VillageScene.ts:570` cria um emissor a cada martelada do ferreiro, disparada por toda
  nota grave de violão da música (`VillageScene.ts:510`) — cresce sem limite enquanto o jogador está na Vila;
  `src/scenes/ShopScene.ts:303` (3 por mordida da ovelha); `src/scenes/MenuScene.ts:481-484` (1 por mastigada).
  Nenhum é destruído depois do `explode`.
- Por quê: GDD §3 (celular, sessões longas na Vila) e P5 (Vila calorosa e fluida).
- Proposta: o mesmo de TEC-01 — um emissor reaproveitado por tela (`explode(n, x, y)`), ou `delayedCall` com
  `destroy`.   Dono sugerido: estetica

### TEC-06 — Ouvintes em `this.events` que sobrevivem à saída da tela
- Lente: Playcentric (memória)   Camada MDA: mecânica
- Gravidade: S4   Alcance: Créditos, Oficina, replay de vitória   Custo estimado: P
- Evidência: no Phaser, `shutdown` da cena **não** limpa os eventos da cena (só os de transição;
  `removeAllListeners` só no `destroy`: `node_modules/phaser/src/scene/Systems.js`, função `shutdown`).
  `src/scenes/CreditsScene.ts:154`: `this.events.on('update', ...)` sem remoção (soma um ouvinte por visita).
  `src/scenes/MakerScene.ts:139-144`: `pause`/`resume` registrados a cada `create`; depois de N visitas, voltar
  do editor chama `this.render()` N vezes. `src/scenes/GameScene.ts:4530`: o `tick` do replay só sai no
  `finish` (`:4516`), sem `once('shutdown')`.
- Por quê: vazamento lento e trabalho repetido (Oficina = estética Expressão, GDD §6.5).
- Proposta: usar o padrão que o projeto já tem (`MenuScene.ts:647-650`, `onUpdate` com
  `once('shutdown', off)`) nos três pontos; na Oficina, registrar `pause`/`resume` com `off` no `shutdown`.   Dono sugerido: mecanica

### TEC-07 — Tela "Como jogar" quebra sem `devices`; coletor deixou a rodada sem as capturas dela
- Lente: Playcentric (evidência gravada)   Camada MDA: mecânica
- Gravidade: S4   Alcance: `HowToScene` (paisagem e retrato) e todos os testadores de interface   Custo estimado: P
- Evidência: `validacao/qualidade/rodada-1/erros.txt:2-3` (`TypeError: Cannot read properties of undefined
  (reading 'length')`); `src/scenes/HowToScene.ts:30` guarda `data.devices` sem padrão e `:37` lê
  `this.devices.length`; o coletor abre a tela com `{ mode: 'versus' }` (`scripts/qualidade/coletar.cjs:144`).
  Por isso não há `howto_*.jpg` em `capturas/telas/` (26 imagens, 13 telas). No jogo o caminho normal passa
  `devices` (`ControlsScene.ts:362`), então o jogador não vê o erro.
- Por quê: Playcentric — rodada sem evidência de uma tela de ensino (PLAY: usabilidade).
- Proposta: `this.devices = data.devices ?? ['kb-full']` em `HowToScene.init`; e o coletor passar
  `devices: ['kb-left', 'kb-right']` para `howto`.   Dono sugerido: mecanica

### TEC-08 — Robôs: "parado" no voo é falso positivo; 404 sem endereço; 6 s por fase
- Lente: Playcentric (qualidade do instrumento)   Camada MDA: dinâmica
- Gravidade: S4   Alcance: métricas do PLANO §6 (parado ≥ 8, erros de página) em todas as rodadas   Custo estimado: P
- Evidência: `scripts/bots/bot.cjs:93,108` medem progresso por `x` do lutador; no voo a câmera rola sozinha
  (`src/game/shmup.ts:274`), então `plane`, `flight`, `skyroute`, `stormflight`, `duskflight` saem com 0% e
  "travado" 7–14 nos 3 perfis (`robos/rel_*.json`, `robos/resumo.txt`) sem haver trava. Com 6 s por fase,
  só 1 de 384 percursos termina (`terminou`), e o prólogo `p_*` fica com 0–2% (ex.: `rel_cauteloso.json`,
  lv 106–115). `erros.txt:1` traz um 404 sem o endereço (o coletor só grava a mensagem do console), então não dá
  para dizer qual arquivo falta.
- Por quê: Playcentric — a meta "0 fases paradas" do PLANO §6 fica falsa a cada rodada e tira atenção do que é real.
- Proposta: no voo, medir `shmup.camX / maxCam`; listar no resumo as fases de voo como "rolagem automática";
  gravar a URL dos 404 com `page.on('response', r => r.status() === 404 && erros.push(r.url()))`.   Dono sugerido: dinamica

---

## O que está bom

1. **Nenhum erro de página** em 384 percursos de robô (3 perfis × 128 fases) nem nas 21 fases capturadas
   (`robos/resumo.txt`, `fases_log.txt`). Não mexer na ordem de carga das fases (`gamechunk.ts`, `lazytex.ts`).
2. **Gravação resistente**: `write()` com reserva em memória e marca de falha (`src/game/progress.ts:63-87`),
   migração marcada uma vez só (`:93-109`), run da dungeon (`src/game/dungeon.ts:131`) e desafio do dia
   (`src/game/daily.ts:53`) saneados, reserva conferida com `ITEM_TO_CHAR` (`GameScene.ts:458-459`).
3. **Memória de texturas por fase**: `prepareLazy`/`releaseLazy` liberam o que a fase nova não usa
   (`GameScene.ts:441-444`, `lazytex.ts:350-358`) e o original do Troll é descartado (`lazytex.ts:169`).
4. **Padrão de limpeza certo** na maior parte do código: `on('update')` + `once('shutdown', off)`
   (`MenuScene.ts:647-650`, `MinigameScene.ts:248-251`, `speech.ts:89-91`, `sea.ts:155-156`,
   `shamanboss.ts:115-116`), ouvintes globais instalados uma vez só (`touch.ts:126`) e aviso de perda de
   contexto WebGL (`health.ts:101-106`). Os ouvintes de `this.input`/`keyboard`/`gamepad` são limpos pelo
   próprio Phaser no `shutdown`.
5. **Partículas contínuas com teto natural** (`frequency` × `lifespan` limitados em `level.ts`, `WorldScene`,
   `MapScene`), e `playFx` se destrói no fim da animação (`fx.ts:39`).
