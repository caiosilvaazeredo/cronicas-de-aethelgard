# Achados — qa-tecnico (rodada 4)

Lente: Playcentric (estabilidade antes de tudo), olhando desempenho no celular, memória, saves e o coop.
Evidência: `validacao/qualidade/rodada-4/` (coleta no commit 0091dcb) e o código **atual** da árvore de trabalho
(coop v1.2 e arte rodada 3, ainda sem commit: etiquetas/anel em pixel, HUD em pixel, chão de nuvem em peças,
`chargeH` 160, `coop_2` c2 alargado). O jogo não foi rodado.

Situação da evidência: as 21 fases capturadas saíram `ok` (`fases_log.txt`). As 36 telas têm conteúdo, e agora
incluem `coop_dupla_*`, `coop_mapa_*`, `menu_modos_*` e `pausa_*` (parte do R3-11). **Ainda não existem os
relatórios dos robôs nem o `erros.txt`**: os robôs estavam rodando e o coletor só grava o `erros.txt` no fim
(`scripts/qualidade/coletar.cjs:197`). Por isso não confirmo aqui "0 erros de página" nem o progresso do voo
lido pela câmera. `sensacao.json` igual ao da rodada 3 a menos de 1 quadro (pulo duplo 117 → 119 px, ápice do pulo
curto 0,192 → 0,208 s): é ruído da medida, não mudança do jogo (ver TEC-08).

Conferência do backlog no código atual:
- **Fechados:** TEC-14 (`src/game/coopsave.ts:14` diz agora "os dois aparelhos chamam markCoopDone");
  TEC-11, parte das telas (o coletor captura a dupla, o mapa do coop, a escolha de modo e a pausa) e a parte
  "coop fora da varredura solo" (`scripts/bots/bot.cjs:185-192`); TEC-08, parte do voo no robô (falta a confirmação
  dos robôs).
- **Continuam abertos:** TEC-02, TEC-03, TEC-04, TEC-06, TEC-08 (404 e água), TEC-09, TEC-10, TEC-12, TEC-13.
- **Novo:** TEC-15 (arte do coop que nunca é liberada).
- **Código novo conferido, sem problema** (ver "O que está bom"): `Hud.ts` em pixel, `coophud.ts` com desvio dos
  balões, `level.ts` chão de nuvem, `shmup.ts` escudo e anel do grito, `CoopScene.ts` nós do mapa, `OnlineScene.ts`,
  `devtools.ts` (coop local), `localstore.ts` (ponte do e2e, só desenvolvimento).

---

### TEC-02 — Folhas de 5120 e 4608 px ainda baixadas inteiras; o chefe do coop depende da de 4608 (continua aberto)
- Lente: Playcentric (desempenho no celular)   Camada MDA: mecânica
- Gravidade: S2   Alcance: o jogo todo (Minotauro no carregamento inicial); `volcano`; fases com troll e `coop_boss`   Custo estimado: M
- Evidência: cabeçalhos PNG lidos agora: `public/assets/chars/minotaur_idle.png` **5120×320** e
  `public/assets/chars/troll_idle.png` **4608×384**, as duas únicas acima de 4096 em `public/assets/`.
  `src/scenes/BootScene.ts:60-63` ainda baixa todos os `*_raw_*` de `RAW_CHARS` (Minotauro e Troll,
  `src/game/lazytex.ts:40-44`) no boot. `dropRaw` (`lazytex.ts:167-170`) só libera o original do Troll; o do
  Minotauro fica sempre (é a fonte do `boss_mino`, `lazytex.ts:48`). Nenhuma consulta a `MAX_TEXTURE_SIZE` em `src/`
  (busca vazia). O `coop_boss` usa o troll (`src/game/coopslot.ts:31-35`), e a arte rodada 3 deixou o troll do coop
  com investida mais baixa (`coopboss.ts`, `chargeH: 160`), mas não mexeu na folha.
- Por quê: GDD §3 (celular é alvo) e P5. Numa GPU com limite de 4096, a textura original não sobe; e os ~18 MB
  fixos de GPU deixam mais perto a perda de contexto que o jogo já avisa (`src/game/health.ts`).
- Proposta: como nas rodadas 2 e 3: no `scripts/optimize-assets.py`, reempacotar as duas folhas em 2 linhas
  (≤ 4096) e ajustar `frame`/linhas em `CHARS`; gerar o `boss_mino` na primeira entrada no `volcano` e então liberar o
  `minotaur_raw_*`.   Dono sugerido: estetica

### TEC-11 — O coop ainda não tem evidência jogada no pacote (resto)
- Lente: Playcentric (testar com o objetivo certo)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `coop_1`, `coop_2`, `coop_3`, `coop_boss` (local e online)   Custo estimado: P
- Evidência: o pacote da rodada 4 não tem nenhuma captura **jogando** o coop: `fases/fases.txt` lista 21 fases solo
  (de `shore` a `p_vila`), `capturas/telas/` só mostra a dupla, o mapa e a sala online (`coop_mapa_paisagem.jpg`), e
  não há pasta `coop/`. Os robôs de dupla de `scripts/coop/` continuam fora do coletor (backlog do coletor em
  `docs/qualidade/rodadas/3/PRIORIDADES.md`, "Robô de dupla do coop no pacote"). Justo nesta rodada a v1.2 mexeu na
  investida do troll (`chargeH` 170 → 160) e no vão do `coop_2` c2 (`src/game/coopLevels.ts`, `[2, 17, 2]`,
  `segments [[0,5,1],[19,1,1]]`), e nada disso aparece na evidência que os testadores leem.
- Por quê: Playcentric: a meta "Erros de página = 0" (PLANO §6) e as fotos do coop não estão medidas no modo que
  mais mudou.
- Proposta: no `coletar.cjs`, uma etapa `coop`: para cada `coop_*`, abrir `game` com `mode: 'coop'` pelo mesmo
  caminho de `startLocalMatch({ mode: 'coop', coop })` (`src/net/devtools.ts:41-80`, que já existe e já usa
  `save: false`), uma captura por cenário e o resumo do `scripts/coop/` em `rodada-N/coop/`.   Dono sugerido: dinamica

### TEC-03 — Cada abate, contra e troca ainda relê e reanalisa o save centenas de vezes (continua aberto)
- Lente: Playcentric (desempenho) / Game Feel   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases do modo história   Custo estimado: P
- Evidência: igual à rodada 3. `src/game/achievements.ts:69` ainda roda `ACHIEVEMENTS.filter((a) => a.check() && unlockAch(a.id))`,
  ou seja, roda `check()` das conquistas já ganhas. Cada `check` passa por `current()` → `loadSlot`
  (`src/game/progress.ts:140-170`: `JSON.parse`, `LEVELS.filter` e o saneamento todo), e depois `addStat` grava o
  save inteiro. Tudo isso no quadro do golpe (`stat()` na `GameScene`).
- Por quê: GDD §6 (Sensação), Swink: o engasgo cai bem na parada do golpe; no celular o `localStorage` é lento.
- Proposta: `ACHIEVEMENTS.filter((a) => !hasAch(a.id) && a.check() && unlockAch(a.id))` e o `SaveData` já analisado
  guardado em memória no `progress.ts` (invalidar no `write` e no evento `storage`).   Dono sugerido: mecanica

### TEC-04 — Saneamento do save da história aceita fases inexistentes, ferreiro negativo e ouro infinito (continua aberto)
- Lente: Playcentric (estabilidade de saves)   Camada MDA: mecânica
- Gravidade: S3   Alcance: saves antigos, editados ou corrompidos; Vila, Empório, contagem de fases   Custo estimado: P
- Evidência: `src/game/progress.ts:147-149`: `done` aceita qualquer texto (`strs`) e `completed: done.length` não
  confere com `LEVELS`; `secretDone` idem (`:155`). `smith: nums(d.smith)` (`:165`) aceita negativo e fração.
  `coins`, `xp`, `ngPlus` (`:159`, `:163`, `:166`) usam `Math.max(0, Number(x) || 0)`: `{"coins":1e999}` vira
  `Infinity` e passa. O save do coop já faz certo (`src/game/coopsave.ts`, `sanitizeCoop`: só ids conhecidos e
  `Number.isFinite`).
- Por quê: GDD §4 (Meta) e S1 ("perde progresso"): um save inconsistente libera ou esconde fases e quebra a economia.
- Proposta: o mesmo jeito do `sanitizeCoop`: `done` filtrado pelos ids não secretos de `LEVELS`, `secretDone` pelos
  secretos; `smith` com `Math.max(0, Math.floor(x))`; `coins/xp/ngPlus` com `Number.isFinite` + `Math.floor`; e o
  caso corrompido no `progress.fuzz.test.ts`.   Dono sugerido: mecanica

### TEC-09 — Vinhetas ainda baixam e decodificam harpa, flauta e piano duas vezes (continua aberto)
- Lente: Playcentric (memória e carga no celular)   Camada MDA: estética
- Gravidade: S3   Alcance: o jogo todo, no primeiro toque   Custo estimado: P
- Evidência: `src/game/music.ts:586-593` cria três `Soundfont` (`harp`, `flute`, `piano`) no `jingleGain`, e
  `music.ts:595` pede de novo os mesmos três por `want` (trilha). O `smplr` não divide amostras entre instâncias:
  ≈ 8,6 MB de PCM e 45 `decodeAudioData` a mais (contas da rodada 2, arquivos iguais em `public/assets/sf/`).
- Por quê: GDD §3 (celular): pico de CPU e memória no primeiro toque, com o menu animando.
- Proposta: criar `jinst[i]` só na primeira vinheta que usar aquele instrumento, ou tocar a vinheta nos `inst` da
  trilha por um `GainNode` próprio.   Dono sugerido: estetica

### TEC-13 — Online: o resumo de cada meio segundo fica guardado para sempre na sessão (continua aberto)
- Lente: Playcentric (memória no celular)   Camada MDA: mecânica
- Gravidade: S4   Alcance: toda partida online (Versus e coop), crescendo com a duração e os recomeços do coop   Custo estimado: P
- Evidência: `src/net/session.ts:89-90` (`sums`, `detail`) recebem uma entrada a cada `SUM_EVERY = 30` passos
  (`:40`, `:250-253`) e nada as apaga; `detail` é o `netState()` inteiro. O `Lockstep` poda os dele
  (`src/net/lockstep.ts:36`, `SUM_KEEP = 600`; `:189`). O novo `startLocalMatch` do coop (`src/net/devtools.ts:63`)
  também lê `net.sums`/`net.detail`, então a poda precisa guardar tudo só com `debugEvery` ligado.
- Por quê: GDD §3: memória que só sobe durante a partida, junto com TEC-02, TEC-09 e TEC-15.
- Proposta: guardar só os últimos `SUM_KEEP / SUM_EVERY` em `sums`/`detail` quando `debugEvery` não estiver ligado.
  Dono sugerido: mecanica (equipe de multiplayer)

### TEC-12 — Coop online: avisos de "saiu", "fase diferente" e "caiu" se acumulam a cada fase e recomeço (continua aberto)
- Lente: Playcentric (memória e trabalho repetido)   Camada MDA: mecânica
- Gravidade: S4   Alcance: coop online jogado em sequência na mesma sala; revanche do Versus   Custo estimado: P
- Evidência: `src/net/match.ts:395` (`mismatchCbs.push`), `:516` (`onClose` → `leftCbs.push`) e `:521`
  (`onPeerLeft`) continuam sem remoção; `begin` (`:495`) só zera `doneCbs`. Quem soma: `src/scenes/GameScene.ts:1093`
  (`match.onMismatch` a cada fim de fase), `:4279` (`net.onClose`) e `:4305` (`net.onDesync`) a cada recomeço,
  `src/scenes/UIScene.ts:1252` (`onPeerLeft` a cada tela de fim). Os guardas evitam efeito visível, mas cada
  closure segura uma cena e um `NetSession` velhos (com o `detail` do TEC-13).
- Por quê: vazamento lento justo na sessão longa de coop que o GDD-COOP quer (fases em sequência na mesma sala).
- Proposta: os `on*` devolverem a função de desligar (como `coopart.ts` já faz no pós-update) e as cenas chamarem no
  `once('shutdown')`; em `begin`, zerar as listas desta partida.   Dono sugerido: mecanica (equipe de multiplayer)

### TEC-15 — A arte do coop (Pico, Bolota e os retratos novos) nunca é liberada ao voltar ao solo (NOVO)
- Lente: Playcentric (memória no celular)   Camada MDA: mecânica
- Gravidade: S4   Alcance: quem joga o coop uma vez e depois volta à história   Custo estimado: P
- Evidência: `makeCoopSkins` (`src/game/coopart.ts:86-108`) gera `pico_idle/run/attack` e `bolota_idle/run/attack`
  recoloridas de `goblin_*` (2048/1536/1792 × 256) e `gnome_*` (1536/1152/1344 × 192), e a v1.2 soma
  `pico_avatar`/`bolota_avatar` (256×256, `coopart.ts:102-107`). Isso dá ≈ 2,3 Mpx, ≈ 9 MB de GPU, mais o mesmo em
  canvas comum, porque `recolorSheet` sobe um canvas `willReadFrequently` (`src/game/sheets.ts:6-18`). Essas chaves
  não estão no registro do `lazytex` e nenhum código as remove (as únicas chamadas a `textures.remove` são de quem
  gera, busca em `src/`). `releaseLevelArt` (`src/game/lazytex.ts:429-433`) libera os bichos e as variações, não
  estas. A lista `COOP_TEXTURES` (`coopart.ts:680`) existe, mas ninguém a usa (busca: só a declaração).
- Por quê: GDD §3: memória fixa que se soma ao TEC-02 depois da primeira partida do coop.
- Proposta: ao voltar a uma tela de navegação fora do coop (`releaseLevelArt` ou o `shutdown` da `CoopScene` quando o
  destino não é o coop), remover as chaves `pico_*`/`bolota_*` de `COOP_TEXTURES` (texturas e animações) e limpar o
  `made` do `coopart.ts`; `makeCoopArt` já é idempotente e gera de novo na próxima entrada.   Dono sugerido: mecanica

### TEC-06 — Ouvintes em `this.events` que sobrevivem à saída da tela (continua aberto)
- Lente: Playcentric (memória)   Camada MDA: mecânica
- Gravidade: S4   Alcance: Créditos, Oficina, replay de vitória   Custo estimado: P
- Evidência: `src/scenes/CreditsScene.ts:154` (`this.events.on('update', ...)` sem `off`);
  `src/scenes/MakerScene.ts:142-147` (`pause`/`resume` somados a cada `create`; o `once('shutdown')` em `:148-153` não
  os tira: depois de N visitas, voltar do editor chama `render()` N vezes); `src/scenes/GameScene.ts:3635`
  (`events.on('update', tick)` do replay, que só sai em `:3568`, no fim do replay).
- Por quê: vazamento lento; a Oficina é a estética Expressão (GDD §6.5).
- Proposta: `once('shutdown', () => off(...))` nos três pontos.   Dono sugerido: mecanica

### TEC-08 — Instrumentos: 404 sem endereço, herói no cenário errado nas fases de água, sensação com ruído (resto)
- Lente: Playcentric (qualidade do instrumento)   Camada MDA: dinâmica
- Gravidade: S4   Alcance: métricas do PLANO §6 e capturas que os testadores leem   Custo estimado: P
- Evidência: (1) `scripts/qualidade/coletar.cjs:31-32` só ouve `pageerror` e `console`; sem `page.on('response')`, o
  404 da rodada 3 continua sem URL. (2) `fases/dossie/hightide.md:39` ("c4: o herói ficou no cenário 2, não no 3") e
  `fases/dossie/lilypads.md:36` ("c5: ficou no 3, não no 4"): as mesmas duas fases de água pela 3ª rodada seguida.
  (3) `sensacao.json` muda 1 quadro entre rodadas sem mudança no código do pulo (`pulo_curto.apice_s` 0,192 → 0,208,
  `queda_s` 0,224 → 0,208, `pulo_duplo.altura_px` 117 → 119): a medida é por relógio, e não por passo.
- Por quê: número e foto errados levam os outros testadores a comentar o que não existe.
- Proposta: `page.on('response', r => r.status() >= 400 && erros.push(`[${r.status()}] ${r.url()}`))`; no
  capturador, recusar chão de água e tentar a próxima posição se `onde !== k`; na sensação, medir em passos de física
  (ou fazer a média de 3 tentativas) e dar a tolerância de ±1 quadro no relatório.   Dono sugerido: dinamica

### TEC-10 — O clarão de dano ainda apaga o lilás dos inimigos assombrados (continua aberto)
- Lente: Game Feel / Playcentric   Camada MDA: estética
- Gravidade: S4   Alcance: fases `haunted` com inimigos assombrados   Custo estimado: P
- Evidência: `src/scenes/GameScene.ts:854` tinge o assombrado de `0xc8b8ff`; o acerto faz `clearTint()` 90 ms depois
  (`:2402`), e a cor some para sempre no primeiro golpe. Os chefes guardam a cor de base (`src/game/boss.ts`).
- Por quê: P2/leitura: o lilás é o que separa o assombrado do comum.
- Proposta: guardar `baseTint` no lutador e, no fim do clarão, `setTint(baseTint)` no lugar de `clearTint()`.
  Dono sugerido: estetica

---

## O que está bom

1. **A arte nova em pixel é gerada uma vez e reaproveitada**: `ring_p*`, `aura_p*`, `tag_p*` (`coopart.ts`,
   `makeMarkerArt`), `hud_disc_*`/`hud_dot_*`/`hud_reserve_*` (`src/game/Hud.ts`), `life_skull*`/`heart_*`
   (`UIScene.ts`, `makeLifeArt`), nós do mapa (`CoopScene.ts`, `nodeImage`) e o escudo e os anéis do grito
   (`shmup.ts`, `makeMountFx`): tudo com `textures.exists` antes e chave limitada (cor, escala, estado). Ficaram
   **mais leves** que os `Graphics` redesenhados a cada quadro de antes (`shield.clear()`/`meter` no `shmup.ts`, anel do
   grito redesenhado no `onUpdate`). Não voltar a `Graphics` por quadro.
2. **Chão de nuvem em peças** (`src/game/level.ts:35-110`, `enchantedCloud`): 13 texturas pequenas por paleta, com
   `tileSprite` (Phaser 3.90, sem canvas por instância), no lugar de um `bakeGfx` com textura nova por nuvem.
3. **O HUD do coop limpa o que liga**: o ouvinte `textures.on(ADD)` do retrato sai no `SHUTDOWN` (`Hud.ts`, bloco
   `if (coop)`); o pulso do disco usa `scene.time` (some com a cena) e confere `disc.active`.
4. **Coop isolado do Phaser e do relógio**: o simulador novo do pulo (`coopbalance.ts`, `jumpArc`/`chargeSlack`) é
   puro e roda em teste, e o `startLocalMatch` do coop usa `save: false` (`devtools.ts:41-45`), sem mexer no save de
   ninguém.
5. **Save do coop separado e bem saneado** (`coopsave.ts`), e o comentário agora bate com o código (TEC-14 fechado).
   É o modelo para o TEC-04.
