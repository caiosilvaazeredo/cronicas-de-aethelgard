# Achados — qa-tecnico (rodada 2)

Lente: Playcentric (estabilidade antes de tudo), com olhar de desempenho no celular, memória e saves.
Evidência: `validacao/qualidade/rodada-2/` (capturas, fases, robôs) e código em `src/` (incluindo o que a rodada 1
mudou: `git show b36e657 -- skullshift/src`). O jogo não foi rodado: as contas abaixo saem do código.

Situação da evidência ao escrever: `erros.txt` **ainda não foi gerado** (os robôs seguem rodando). Os robôs
tinham 10 de 128 fases por perfil (`robos/rel_*.json`), **0 erros de página** em todas. As 21 fases capturadas
saíram `ok` (`fases_log.txt`). Se `erros.txt` trouxer algo novo, ele vale mais que esta lista.

Conferência da rodada 1: **TEC-01, TEC-05 e TEC-07 corrigidos e confirmados.** Hoje não há mais nenhum
`add.particles(...).explode()` solto em `src/` (os `explode` restantes usam emissor reaproveitado:
`GameScene.ts:1294`, `:1376`, `VillageScene.ts:576`, `MenuScene.ts:489`, `ShopScene.ts:306`, `UIScene.ts:1151`), e
"Como jogar" agora tem capturas (`capturas/telas/howto_paisagem.jpg`, `howto_retrato.jpg`). **TEC-02, TEC-03, TEC-04,
TEC-06 e TEC-08 continuam abertos** (o código é o mesmo). Há 2 achados novos no código da rodada 1 (TEC-09 e TEC-10).

---

### TEC-02 — Folha de 5120 px do Minotauro baixada na abertura e guardada para sempre (continua aberto)
- Lente: Playcentric (desempenho no celular)   Camada MDA: mecânica
- Gravidade: S2   Alcance: o jogo todo (memória desde a abertura); chefe Minotauro Rubro (`volcano`) e fases com minotauro/troll em GPU com `MAX_TEXTURE_SIZE` 4096   Custo estimado: M
- Evidência: nada mudou desde a rodada 1. PNG acima de 4096 px hoje: `public/assets/chars/minotaur_idle.png`
  **5120×320** e `troll_idle.png` **4608×384** (lidos do cabeçalho dos arquivos). `src/scenes/BootScene.ts:60-61`
  ainda carrega todos os `minotaur_raw_*` na abertura (o Minotauro não está em `BEASTS`, `src/game/lazytex.ts:230`).
  `lazytex.ts:163-170` (`dropRaw`) só libera o original do Troll, e o comentário confirma que o do Minotauro fica
  para gerar o `boss_mino` (`lazytex.ts:48`). Não há nenhuma consulta a `MAX_TEXTURE_SIZE` em `src/`
  (busca vazia), e o Phaser não divide texturas grandes.
- Por quê: GDD §3 (celular é plataforma-alvo) e P5 (o chefe precisa aparecer). Numa GPU de 4096 a folha de
  5120 px não sobe (Minotauro Rubro invisível ou preto), e os cerca de 18 MB fixos de GPU aproximam a perda de contexto
  que o próprio jogo já avisa (`src/game/health.ts:101-106`).
- Proposta: no `scripts/optimize-assets.py`, reempacotar as folhas de mais de 4096 px em 2 linhas (largura ≤ 4096) e
  ajustar o `frame` em `CHARS`. Também: pôr `minotaur` em `BEASTS` (baixado só pelas fases que o citam,
  `queueBeasts`), e liberar o original depois de gerar o encolhido e o `boss_mino`.   Dono sugerido: estetica

### TEC-09 — Vinhetas da rodada 1 baixam e decodificam harpa, flauta e piano uma segunda vez (NOVO)
- Lente: Playcentric (memória e carga no celular)   Camada MDA: estética
- Gravidade: S3   Alcance: o jogo todo, a partir do primeiro toque (quando o áudio liga)   Custo estimado: P
- Evidência: `src/game/music.ts:586-593` (R1-09) cria em `setup` três `Soundfont` novos (`harp`, `flute`, `piano`)
  ligados ao `jingleGain`. As mesmas três amostras já são criadas por `want` (`music.ts:508-518`), chamado no mesmo
  `setup` em `music.ts:595`. O `smplr` não reaproveita nada entre instâncias:
  `node_modules/smplr/dist/index.mjs:1759-1779` busca o `.js` e faz `decodeAudioData` de cada nota em cada
  instância. Contas dos arquivos (`public/assets/sf/`): harpa 17 notas / 15,1 s, flauta 15 / 15,6 s, piano elétrico
  15 / 18,0 s, ou seja **cerca de 49 s de áudio, ≈ 8,6 MB de PCM (float32 a 44,1 kHz) a mais na memória**, mais
  45 decodificações extras e até 600 KB de download repetido (as duas buscas saem juntas, então o cache HTTP pode não ajudar), tudo no
  primeiro toque, junto com as 5 amostras da trilha.
- Por quê: GDD §3 (celular) e §6 (o som acompanha sem atrapalhar): o pico de CPU e memória cai no primeiro toque,
  quando o menu está animando, e a memória de áudio se soma aos 18 MB de TEC-02.
- Proposta: criar `jinst` sob demanda, só na primeira vinheta (`playNotes`), e só para o instrumento pedido (a flauta
  já é o substituto). Ou, mais barato: tocar a vinheta nos `inst` da trilha e, em vez de abaixar o `duckGain` inteiro,
  abaixar só a densidade/velocidade da trilha durante a vinheta. Medir: número de `decodeAudioData` no primeiro
  minuto (hoje 8 instrumentos com as 3 cópias, deveria ser 5).   Dono sugerido: estetica

### TEC-03 — Cada abate, contra e troca ainda relê e reanalisa o save centenas de vezes (continua aberto)
- Lente: Playcentric (desempenho) / Game Feel   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases do modo história (cada abate, contra e transformação)   Custo estimado: P
- Evidência: igual à rodada 1, com linhas novas. `src/scenes/GameScene.ts:3869-3871` (`stat()` → `addStat` +
  `announceAchievements`), chamado em `:2047` (abate), `:1170` (contra) e `:3094` (troca).
  `src/game/achievements.ts:60` ainda roda `a.check()` nas 32 conquistas **antes** de olhar se já foram ganhas.
  `seal5`/`seal9` (`achievements.ts:32-33`) percorrem 11 áreas × até 10 fases com `isDone`, e há também `giftall`,
  `memall`, `trialall`, `medalall` e `shopall` (`ownedUpgrades()` dentro de `every`). Cada consulta chama
  `current()` → `loadSlot` (`src/game/progress.ts:188-190`, `:126-161`): `migrate()` (1 `localStorage.getItem`),
  outro `getItem`, `JSON.parse`, `LEVELS.filter` (`:131`) e o saneamento inteiro. Num save adiantado são
  algumas centenas dessas leituras, mais a gravação completa de `addStat` (`progress.ts:337-342`), tudo no quadro do golpe.
- Por quê: GDD §6 (Sensação) e Swink: o engasgo cai no quadro do impacto (parada do golpe e tremida), e no
  celular o `localStorage` síncrono é lento.
- Proposta: em `checkAchievements`, `ACHIEVEMENTS.filter((a) => !hasAch(a.id) && a.check() && unlockAch(a.id))`
  (corta já as ganhas). E guardar o `SaveData` analisado em memória no `progress.ts`, invalidando no `write` e
  no evento `storage`. O `achievements.test.ts` já existe para conferir.   Dono sugerido: mecanica

### TEC-04 — Saneamento do save ainda aceita fases inexistentes, ferreiro negativo e ouro infinito (continua aberto)
- Lente: Playcentric (estabilidade de saves)   Camada MDA: mecânica
- Gravidade: S3   Alcance: saves antigos (fase renomeada), editados ou corrompidos; Vila (ferreiro), Empório, contagem de fases   Custo estimado: P
- Evidência: `src/game/progress.ts:135`: `done` aceita qualquer texto e `completed: done.length` (`:137`) não é
  conferido com `LEVELS`. `secretDone` idem (`:143`). `smith: nums(d.smith)` (`:153`, `nums` em `:110-114`) aceita
  negativo e fração, que vão direto para `smithLevel` (`:480-482`) → `heartsFor` (`src/game/dungeon.ts:189`),
  `smithCost` (`:172`), sorte (`:296`) e armadura (`:408`). `coins`, `xp` e `ngPlus` usam `Math.max(0, Number(x) || 0)`
  (`:147`, `:151`, `:154`): `JSON.parse('1e999')` dá `Infinity`, que passa e trava a economia.
  `src/test/progress.fuzz.test.ts` só gera ações válidas, nunca um save estragado.
- Por quê: GDD §4 (Meta: horas de progresso) e escala S1 ("perde progresso"): um save inconsistente libera ou
  esconde fases e quebra a economia sem avisar.
- Proposta: filtrar `done` pelos ids não secretos de `LEVELS` e `secretDone` pelos secretos; em `smith`,
  `Math.max(0, Math.floor(x))`; em `coins/xp/ngPlus`, `Number.isFinite` + `Math.floor`. Somar ao teste um caso com
  JSON corrompido (`"coins": 1e999`, `"smith": {"heart": -3}`, `"done": ["fase_que_nao_existe"]`).   Dono sugerido: mecanica

### TEC-10 — Brilho de aviso do golpe inimigo (R1-02) apaga o clarão de dano antes da hora (NOVO)
- Lente: Game Feel (retorno do acerto) / Playcentric   Camada MDA: estética
- Gravidade: S4   Alcance: todo combate contra inimigos com armadura (Dungeon, chefes, elites); inimigos com cor própria (fases `haunt`, `retro`)   Custo estimado: P
- Evidência: `src/game/Fighter.ts:839-846`. O comentário diz "Só desfaz se o brilho ainda é o nosso", mas o teste é
  `if (!s.active || !s.tintFill) return`, que vale para **qualquer** `setTintFill`. Se o jogador acerta o inimigo
  nos 60 ms do aviso, `GameScene.ts:2026`/`:2031` põe o clarão branco ou vermelho (a "vida implícita": vermelho =
  último golpe), e o `delayedCall` do aviso o apaga em menos de 60 ms, em vez dos 90 ms previstos (`:2027`).
  Isso cai bem na troca de golpes, quando o contra-ataque é mais provável. Problema que já existia, no mesmo
  lugar: `GameScene.ts:2027` faz `clearTint()` e tira para sempre a cor lilás dos inimigos assombrados
  (`GameScene.ts:508`) depois do primeiro acerto.
- Por quê: GDD P2 (ler o golpe) e §6 (juice): o clarão vermelho é o único aviso de "falta um golpe" e some
  justamente na troca.
- Proposta: em `Fighter.ts:843`, só desfazer se o brilho ainda for o do aviso:
  `if (!s.active || !s.tintFill || s.tintTopLeft !== 0xfff1a8) return`. Em `GameScene.ts:2027`, devolver a cor de
  base do inimigo (guardar `baseTint` ao criar) em vez de `clearTint()`.   Dono sugerido: estetica

### TEC-06 — Ouvintes em `this.events` que sobrevivem à saída da tela (continua aberto)
- Lente: Playcentric (memória)   Camada MDA: mecânica
- Gravidade: S4   Alcance: Créditos, Oficina, replay de vitória   Custo estimado: P
- Evidência: o `shutdown` do Phaser não limpa `this.events` (só o `destroy`). Os três pontos continuam iguais:
  `src/scenes/CreditsScene.ts:154` (`this.events.on('update', ...)` sem `off`; soma um ouvinte por visita);
  `src/scenes/MakerScene.ts:139-144` (`pause`/`resume` registrados a cada `create`, e o `once('shutdown')` em `:145`
  não os remove: depois de N visitas, voltar do editor chama `render()` N vezes); `src/scenes/GameScene.ts:4575`
  (o `tick` do replay só sai em `finish`, `:4561`). Se a cena reinicia durante o replay, o `tick` velho chega a
  `finish()` na partida nova e mexe na câmera (`cam.setScroll(keep...)`), em `ui` e em `replaying` (`:4566-4572`).
- Por quê: vazamento lento e trabalho repetido; a Oficina é a estética Expressão (GDD §6.5).
- Proposta: o padrão que o projeto já usa (`GameScene.ts:1660`, `:3776`: `once('shutdown', () => off(...))`) nos três
  pontos; na Oficina, `this.events.off('pause')`/`off('resume')` dentro do `once('shutdown')` em `:145`.   Dono sugerido: mecanica

### TEC-08 — Instrumentos: voo medido por `x`, 404 sem endereço, menu vazio e capturas fora do lugar (continua aberto e ampliado)
- Lente: Playcentric (qualidade do instrumento)   Camada MDA: dinâmica
- Gravidade: S4   Alcance: métricas do PLANO §6 e as capturas que os testadores leem   Custo estimado: P
- Evidência: (1) `scripts/bots/bot.cjs:35,97-113` ainda mede progresso e "travado" pelo `x` do lutador; no voo a
  câmera rola sozinha, então as fases de voo vão sair outra vez com 0% e "travado" falso. (2) `coletar.cjs:31-32`
  ainda grava só o texto do console, sem a URL dos 404. (3) Nesta rodada `capturas/telas/menu_paisagem.jpg` (6 KB)
  e `menu_retrato.jpg` (13 KB) estão **vazias** (fundo azul liso). A correção do coletor (não parar a cena que vai
  abrir) entrou no commit 1aa7519, depois da captura (20:56); esta rodada não tem a tela de menu. (4) O
  capturador de fases deixou o herói no cenário errado: `fases/dossie/hightide.md:37-38` ("c4: o herói ficou no
  cenário 2, não no 3") e `fases/dossie/lilypads.md:34-35` ("c5: ficou no 3, não no 4"). As duas são fases de água.
  `scripts/validar/capturar.cjs:93-96` só aceita chão "firme" pelo `groundY`, mas não olha água ou plataforma
  móvel; o herói provavelmente cai e volta ao ponto de controle. (5) Com 20 s por fase, 10 fases por perfil levaram
  ~15 min: a rodada fica horas esperando `erros.txt`.
- Por quê: Playcentric: métrica falsa (fases de voo "paradas") e foto errada fazem os testadores de visual e
  level design comentarem o cenário errado.
- Proposta: no robô, usar `shmup.camX / maxCam` como progresso das fases com `shmup`; no coletor,
  `page.on('response', r => r.status() >= 400 && erros.push(`[${r.status()}] ${r.url()}`))`; no capturador,
  recusar chão de água (`level.isWater?.(x)` ou tile de água) e, se `onde !== k`, tentar a próxima posição antes de
  fotografar; rodar os robôs em fases sorteadas (ex.: 40 por perfil), com as 128 só na rodada final.   Dono sugerido: dinamica

---

## O que está bom

1. **As correções da rodada 1 estão limpas**: emissores reaproveitados que se recriam sozinhos quando a cena
   reinicia (`if (!this.sparkFx?.scene)`, `GameScene.ts:1290-1294`; folhas por lado do vento, `:1367-1376`; bigorna,
   `VillageScene.ts:574-576`), e farelos do Menu e do Empório destruídos no fim (`MenuScene.ts:461-466`,
   `ShopScene.ts:298`). Não voltar ao `add.particles(...).explode()` por evento.
2. **`dismissEnemy` (R1-03) segue o mesmo caminho da morte normal** (`GameScene.ts:3972-3988` × `:2092-2101`):
   tira acessórios, asas e carga, sai de `this.enemies` e chama `destroy`. Os chefes zeram as próprias listas
   (`boss.ts:984-985`, `kings.ts:127-128`). Não sobra capanga invisível na física.
3. **Nenhum erro de página** nos percursos de robô já feitos (30, 0 erros) nem nas 21 fases capturadas
   (`fases_log.txt`). "Como jogar" sem `devices` não quebra mais (`HowToScene.ts:31`).
4. **Gravação resistente** continua: `write()` com reserva em memória e marca de falha (`progress.ts:63-87`),
   migração marcada uma vez só (`:93-109`), contadores só finitos (`nums`, `:110-114`).
5. **Padrão de limpeza certo** na maior parte do código: `on('update')` + `once('shutdown', off)`
   (`GameScene.ts:1659-1660`, `:3775-3776`, `:3803-3804`, `:3216-3217`), e a memória de texturas por fase
   (`prepareLazy`/`releaseLazy`, `releaseBeasts` em `lazytex.ts:276-293`).
