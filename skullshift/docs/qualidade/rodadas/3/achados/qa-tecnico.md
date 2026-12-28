# Achados — qa-tecnico (rodada 3)

Lente: Playcentric (estabilidade antes de tudo), com olhar de desempenho no celular, memória, saves e, nesta
rodada, o **modo coop** (local e online). Evidência: `validacao/qualidade/rodada-3/` (coleta no commit 7212a3c) e o
código **atual** (working tree, com coop v1.1/online 34ff4c9 e as rodadas 2 de arte e multiplayer 40ddceb). O jogo
não foi rodado: tudo sai do pacote e do código.

Situação da evidência: **0 erros de página** em 396 percursos de robô (132 fases × 3 perfis,
`robos/resumo.txt`); as 21 fases capturadas saíram `ok` (`fases_log.txt`); `erros.txt` tem 1 erro distinto,
`[console] Failed to load resource: ... 404`, ainda sem a URL (ver TEC-08). As telas de menu voltaram a ter
conteúdo (`capturas/telas/menu_paisagem.jpg`, `menu_retrato.jpg`): essa parte do TEC-08 está fechada.

Conferência da rodada 2 no código atual: **TEC-10 (parte principal) corrigido** (`src/game/Fighter.ts:863` agora
confere `s.tintTopLeft !== WARN_TINT`). **TEC-02, TEC-03, TEC-04, TEC-06, TEC-08 e TEC-09 continuam abertos**
(estão no backlog da rodada 3, `docs/qualidade/rodadas/2/PRIORIDADES.md:72,85,87`). Achados novos: TEC-11 a TEC-14,
todos sobre o coop.

---

### TEC-02 — Folhas de 5120 e 4608 px ainda baixadas inteiras; o chefe do coop também depende da de 4608 (continua aberto)
- Lente: Playcentric (desempenho no celular)   Camada MDA: mecânica
- Gravidade: S2   Alcance: o jogo todo (Minotauro na abertura); Minotauro Rubro (`volcano`); fases com troll e agora o chefe do coop (`coop_boss`, `troll_swamp`)   Custo estimado: M
- Evidência: cabeçalhos PNG lidos agora: `public/assets/chars/minotaur_idle.png` **5120×320** e
  `troll_idle.png` **4608×384** (as duas únicas acima de 4096). `src/scenes/BootScene.ts:59-63` ainda carrega todos
  os `minotaur_raw_*` na abertura (o Minotauro não está em `BEASTS`, `src/game/lazytex.ts:230`). `dropRaw`
  (`lazytex.ts:167-170`) só libera o original do Troll. O chefe do coop usa `troll_swamp`
  (`src/game/coopLevels.ts:579`, variação de `troll`, `src/game/variants.ts:180`), puxado por `coopCast`
  (`src/game/coopslot.ts:31-35`): a folha de 4608 px passa a ser baixada também no coop. Nenhuma consulta a
  `MAX_TEXTURE_SIZE` em `src/` (busca vazia).
- Por quê: GDD §3 (celular é alvo) e P5. Em GPU de 4096 o envio da textura original falha; e os ~18 MB fixos de GPU
  aproximam a perda de contexto que o jogo já avisa (`src/game/health.ts`).
- Proposta: igual à rodada 2: no `scripts/optimize-assets.py`, reempacotar as duas folhas em 2 linhas (≤ 4096) e
  ajustar o `frame` em `CHARS`; pôr `minotaur` em `BEASTS` e liberar o original depois de gerar o encolhido e o
  `boss_mino`.   Dono sugerido: estetica

### TEC-11 — O coop não tem nenhuma evidência de verdade: os robôs jogam as fases do coop como história, com a caveira sozinha (NOVO)
- Lente: Playcentric (testar com o objetivo certo)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: as 4 fases do coop (`coop_1`, `coop_2`, `coop_3`, `coop_boss`), local e online   Custo estimado: P
- Evidência: `scripts/bots/bot.cjs:97` inicia **toda** fase com `{ mode: 'story', devices: ['kb-full'], level: lv }`,
  inclusive os índices 128–131 do coop (`robos/rel_agressivo.json`: `coop_1` lv 128 ... `coop_boss` lv 131, todos com
  `forma: 'skull'`). Sem `mode: 'coop'` a `GameScene` não cria o diretor (`src/scenes/GameScene.ts:401-403`,
  `:868`): nada de troll, de placa da dupla nem de vidas da dupla. Resultado: o robô agressivo "vence" o
  `coop_boss` com **progresso 128%** (`rel_agressivo.json`, lv 131, `terminou: true`), número acima de 100% porque o
  progresso é medido só pelo `x` (`bot.cjs:120`). O `resumo.txt` ainda lista `coop_1` e `coop_3` como "pouco
  progresso e parado" do cauteloso, o que não diz nada sobre o coop. Em `capturas/telas/` não há nenhuma tela do
  coop (28 imagens, nenhuma `coop_*`), nem do mapa do coop nem da sala online em modo COOP.
- Por quê: Playcentric: a meta "Erros de página = 0" (PLANO §6) não está medida no modo novo, que é o que mais mudou
  desde a coleta (34ff4c9, 40ddceb). Os testadores de coop leem números falsos.
- Proposta: no robô, para ids `coop_*`, abrir `game` com `{ mode: 'coop', devices: ['kb-full', 'cpu'], coop: { level: id, diff: 'normal' } }`
  e medir o progresso pelo líder (`players[0]` e `[1]`, o maior `x`), limitado a 100%. No coletor, capturar `coop`
  nos estágios `team`, `map` e `intro` e `online` com `{ mode: 'coop' }`. Os scripts de `scripts/coop/` já sabem
  abrir o modo; dá para reaproveitar.   Dono sugerido: dinamica

### TEC-03 — Cada abate, contra e troca ainda relê e reanalisa o save centenas de vezes (continua aberto)
- Lente: Playcentric (desempenho) / Game Feel   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases do modo história   Custo estimado: P
- Evidência: código igual, linhas novas. `src/scenes/GameScene.ts:4324-4327` (`stat()` → `addStat` +
  `announceAchievements`), chamado em `:1510` (contra), `:2400` (abate) e `:3482` (troca).
  `src/game/achievements.ts:69` ainda roda `a.check()` nas conquistas **antes** de saber se já foram ganhas;
  `seal5`/`seal9` (`:41-42`), `memall`, `giftall`, `bonusall`, `shopall` percorrem listas inteiras. Cada consulta passa
  por `current()` → `loadSlot` (`src/game/progress.ts:201`, `:142-182`): `migrate()`, `getItem`, `JSON.parse`,
  `LEVELS.filter` e o saneamento todo; depois `addStat` grava o save inteiro (`:376-381`). Tudo no quadro do golpe.
- Por quê: GDD §6 (Sensação), Swink: o engasgo cai na parada do golpe; no celular o `localStorage` é lento.
- Proposta: `ACHIEVEMENTS.filter((a) => !hasAch(a.id) && a.check() && unlockAch(a.id))` e guardar o `SaveData`
  analisado em memória no `progress.ts` (invalidar no `write` e no evento `storage`).   Dono sugerido: mecanica

### TEC-04 — Saneamento do save da história ainda aceita fases inexistentes, ferreiro negativo e ouro infinito (continua aberto)
- Lente: Playcentric (estabilidade de saves)   Camada MDA: mecânica
- Gravidade: S3   Alcance: saves antigos, editados ou corrompidos; Vila (ferreiro), Empório, contagem de fases   Custo estimado: P
- Evidência: `src/game/progress.ts:147-149`: `done` aceita qualquer texto e `completed: done.length` não confere com
  `LEVELS`; `secretDone` idem (`:155`). `smith: nums(d.smith)` (`:165`) aceita negativo e fração, que vão a
  `smithLevel` (`:519`). `coins`, `xp`, `ngPlus` (`:159`, `:163`, `:166`) usam `Math.max(0, Number(x) || 0)`:
  `JSON.parse('{"coins":1e999}')` dá `Infinity`, que passa. Contraste: o save do coop novo faz certo
  (`src/game/coopsave.ts:68-84`: só ids conhecidos, `Number.isFinite`, `v > 0`).
- Por quê: GDD §4 (Meta) e S1 ("perde progresso"): save inconsistente libera/esconde fases e quebra a economia.
- Proposta: copiar o jeito do `sanitizeCoop`: `done` filtrado pelos ids não secretos de `LEVELS`, `secretDone` pelos
  secretos; `smith` com `Math.max(0, Math.floor(x))`; `coins/xp/ngPlus` com `Number.isFinite` + `Math.floor`. Somar
  o caso corrompido ao `progress.fuzz.test.ts`.   Dono sugerido: mecanica

### TEC-09 — Vinhetas ainda baixam e decodificam harpa, flauta e piano uma segunda vez (continua aberto)
- Lente: Playcentric (memória e carga no celular)   Camada MDA: estética
- Gravidade: S3   Alcance: o jogo todo, no primeiro toque   Custo estimado: P
- Evidência: `src/game/music.ts:586-593` cria três `Soundfont` (`harp`, `flute`, `piano`) no `jingleGain`, e
  `music.ts:595` pede os mesmos três de novo por `want` (`:513`, no `duckGain`). O `smplr` não compartilha amostras
  entre instâncias: ≈ 49 s de áudio, ≈ 8,6 MB de PCM e 45 `decodeAudioData` a mais (contas da rodada 2, arquivos
  iguais em `public/assets/sf/`).
- Por quê: GDD §3 (celular): pico de CPU e memória no primeiro toque, com o menu animando.
- Proposta: criar `jinst[i]` só na primeira vinheta que pedir aquele instrumento (em `playNotes`), ou tocar a vinheta
  nos `inst` da trilha.   Dono sugerido: estetica

### TEC-13 — Coop/Versus online: o resumo de cada meio segundo fica guardado para sempre na sessão (NOVO)
- Lente: Playcentric (memória no celular)   Camada MDA: mecânica
- Gravidade: S4   Alcance: toda partida online (Versus e coop), crescendo com a duração e com os recomeços do coop   Custo estimado: P
- Evidência: `src/net/session.ts:89-90` (`sums`, `detail`) recebem uma entrada a cada `SUM_EVERY = 30` passos
  (`:40`, `:250-253`) e nada as apaga. `detail` é o objeto inteiro de `netState()` (`src/scenes/GameScene.ts:4310-4322`:
  dois lutadores, todos os itens, `misc` com quebra-cabeça e mar). O único uso é o rastro da divergência no quadro `f`
  (`session.ts:172`) e as ferramentas de depuração (`src/net/devtools.ts:43`); o `Lockstep` já poda os dele
  (`src/net/lockstep.ts:189`, `prune(f - SUM_KEEP)`). No coop a mesma sessão continua depois de cada morte da dupla
  (`hold`/`attach`, `session.ts:205-214`), então uma fase longa acumula milhares de objetos.
- Por quê: GDD §3 (celular): memória que só sobe durante a partida, junto com TEC-02 e TEC-09.
- Proposta: guardar só os últimos N (ex.: `SUM_KEEP` do lockstep, ou 16) em `sums`/`detail`, apagando
  `f - N * SUM_EVERY` a cada novo; manter tudo só com `debugEvery` ligado (ferramentas).   Dono sugerido: mecanica

### TEC-12 — Coop online: avisos de "saiu", "fase diferente" e "caiu" se acumulam a cada fase e a cada recomeço (NOVO)
- Lente: Playcentric (memória e trabalho repetido)   Camada MDA: mecânica
- Gravidade: S4   Alcance: coop online jogado em sequência na mesma sala (PRÓXIMA FASE) e com mortes da dupla; revanche do Versus   Custo estimado: P
- Evidência: `src/net/match.ts:395` (`mismatchCbs.push`), `:516` (`transport().onClose` → `leftCbs.push`) e
  `:521` (`onPeerLeft`) nunca removem; `begin` (`:495-508`) só zera `doneCbs`. A cada fim de fase do coop,
  `GameScene.ts:1067` soma um `onMismatch`; a cada `NetSession` nova, `session.ts:127` soma um `leftCbs`; a cada
  recomeço da dupla, `startNet` soma `net.onClose` (`GameScene.ts:4248`) e `net.onDesync` (`:4276`) em listas que
  também não esvaziam (`session.ts:138`, `:183`). `UIScene.ts:1243` soma um `onPeerLeft` a cada tela de fim. Os
  guardas (`mine()`, `mineNow()`, `netGen`) evitam efeito visível, mas cada closure segura a cena, o `NetSession`
  velho (com o `detail` do TEC-13) e textos já destruídos; quando o amigo sai, todas rodam.
- Por quê: vazamento lento e trabalho repetido justamente na sessão longa de coop que o GDD do coop quer (jogar as
  fases em sequência na mesma sala).
- Proposta: os `on*` devolverem uma função de desligar (como `coopart.ts:109-128` já faz) e a `GameScene`/`UIScene`
  chamarem no `once('shutdown')` que já existe (`GameScene.ts:1079-1087`, `:4306`); em `begin`, também zerar as
  listas que são "desta partida".   Dono sugerido: mecanica

### TEC-06 — Ouvintes em `this.events` que sobrevivem à saída da tela (continua aberto)
- Lente: Playcentric (memória)   Camada MDA: mecânica
- Gravidade: S4   Alcance: Créditos, Oficina, replay de vitória   Custo estimado: P
- Evidência: `src/scenes/CreditsScene.ts:154` (`this.events.on('update', ...)` sem `off`, um a mais por visita);
  `src/scenes/MakerScene.ts:142-147` (`pause`/`resume` a cada `create`; o `once('shutdown')` em `:148-153` não os
  tira: depois de N visitas, voltar do editor chama `render()` N vezes); `src/scenes/GameScene.ts:5035` (o `tick` do
  replay só sai em `finish`, `:5021`; cena reiniciada no meio do replay deixa o `tick` velho mexer na câmera nova).
  O `shutdown` do Phaser não limpa `this.events` (o teclado sim: `node_modules/phaser/src/input/keyboard/KeyboardPlugin.js:880-883`).
- Por quê: vazamento lento; a Oficina é a estética Expressão (GDD §6.5).
- Proposta: o padrão do projeto, `once('shutdown', () => off(...))`, nos três pontos.   Dono sugerido: mecanica

### TEC-08 — Instrumentos: voo medido por `x`, 404 sem endereço, herói no cenário errado nas fases de água (continua aberto)
- Lente: Playcentric (qualidade do instrumento)   Camada MDA: dinâmica
- Gravidade: S4   Alcance: métricas do PLANO §6 e as capturas que os testadores leem   Custo estimado: P
- Evidência: (1) as 5 fases de voo (`plane`, `flight`, `skyroute`, `stormflight`, `duskflight`) saem "paradas" nos
  3 perfis (`robos/resumo.txt`), porque `scripts/bots/bot.cjs:120` mede pelo `x`. (2) `erros.txt` traz um 404 sem a
  URL; `scripts/qualidade/coletar.cjs` não tem ouvinte de `response` (busca vazia por `status()`). (3)
  `fases/dossie/hightide.md:39` ("c4: o herói ficou no cenário 2, não no 3") e `fases/dossie/lilypads.md:36` ("c5:
  ficou no 3, não no 4"): as mesmas duas fases de água da rodada 2. A parte do menu vazio está fechada.
- Por quê: métrica falsa e foto errada levam os outros testadores a comentar o que não existe.
- Proposta: progresso do voo por `shmup.camX / maxCam`; `page.on('response', r => r.status() >= 400 && erros.push(`[${r.status()}] ${r.url()}`))`;
  no capturador, recusar chão de água e tentar a próxima posição se `onde !== k`.   Dono sugerido: dinamica

### TEC-10 — O clarão de dano ainda apaga a cor lilás dos inimigos assombrados (resto da rodada 2)
- Lente: Game Feel / Playcentric   Camada MDA: estética
- Gravidade: S4   Alcance: fases `haunted` com inimigos assombrados   Custo estimado: P
- Evidência: a parte do aviso foi corrigida (`src/game/Fighter.ts:863`). Continua: `src/scenes/GameScene.ts:849`
  tinge o assombrado de `0xc8b8ff`, e o acerto faz `setTintFill(0xffffff)` + `clearTint()` 90 ms depois
  (`:2375-2376`), tirando a cor para sempre no primeiro golpe. Os chefes já guardam a cor de base (`src/game/boss.ts:138`, `:418`).
- Por quê: P2/leitura: o lilás é o que separa o assombrado do comum.
- Proposta: guardar `baseTint` no lutador ao criar e, no fim do clarão, `setTint(baseTint)` em vez de `clearTint()`.   Dono sugerido: estetica

### TEC-14 — Comentário do save do coop diz o contrário do código online (NOVO)
- Lente: Playcentric (manutenção)   Camada MDA: mecânica
- Gravidade: S4   Alcance: coop online (quem mexer no save)   Custo estimado: P
- Evidência: `src/game/coopsave.ts:14` diz "Online: só quem criou a sala chama markCoopDone", mas
  `src/net/match.ts:80-82` (`coopSeatArgs`) devolve `save: true` para os dois assentos e `src/net/online.ts:70`
  comenta "os dois salvam (V3)"; `src/game/coopscene.ts:575` grava quando `this.save`.
- Por quê: quem for corrigir um bug de save no coop online pode "consertar" o código para bater com o comentário e
  tirar o progresso do convidado.
- Proposta: trocar o comentário por "Online: os dois assentos salvam (V3, `coopSeatArgs`)".   Dono sugerido: mecanica

---

## O que está bom

1. **O coop isola a regra do Phaser e do relógio**: `coop.ts`, `coopboss.ts` e `coopscene.ts` não usam
   `Math.random`, `Date.now` nem `scene.time` (busca vazia; regra declarada em `coopscene.ts:15-17`), e o diretor
   roda em teste sem navegador. O `NetSession` congela tweens e relógio no passo fixo (`session.ts:221-224`) e
   desfaz tudo no `shutdown` (`:259-263`). Não colocar sorteio visual em `rand()`.
2. **Save do coop separado e bem saneado** (`coopsave.ts:68-84`, reserva em memória e `storageFailed` em
   `:41-65`); e o quebra-cabeça do coop não grava presentes nem ouro no save da história (`GameScene.ts:889-890`).
   É o modelo para o TEC-04.
3. **Limpeza do coop no lugar certo**: `coop?.dispose()` no `shutdown` da `GameScene` (`:489-496`), o troll destrói
   cada peça (`coopboss.ts:661-680`), o gancho de pós-update desliga sozinho (`coopart.ts:124-128`), e o fim online
   tira teclado, controle e temporizador (`GameScene.ts:1079-1087`, `:4306`).
4. **Zero erros de página** em 396 percursos e nas 21 fases capturadas (`robos/resumo.txt`, `fases_log.txt`); as
   telas de menu voltaram a sair com conteúdo.
5. **Online à prova de tentativa velha**: `OnlineScene` usa `attempt`/`stale()` em cada `await`
   (`OnlineScene.ts:210-218`, `:455-462`, `:482`) e fecha a sala no `shutdown` (`:112-117`); `bindOnline` sai da
   sala em vez de travar se a fase não existe aqui (`src/net/online.ts:62`).
