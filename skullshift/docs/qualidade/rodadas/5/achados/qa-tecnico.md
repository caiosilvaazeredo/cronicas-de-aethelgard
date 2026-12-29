# Achados — qa-tecnico (rodada 5)

Lente: Playcentric (estabilidade antes de tudo): desempenho no celular, memória, saves, determinismo do online.
Evidência: `validacao/qualidade/rodada-5/` (coleta no commit 13c8d8c) e o código da árvore nesse commit. Comparação
com `validacao/qualidade/rodada-4/`, `rodada-4-depois-v2/` e `docs/qualidade/rodadas/4/`. O jogo não foi rodado.

Situação da evidência:
- As 21 fases capturadas saíram `ok` (`fases_log.txt`); as 36 telas existem (mesmo conjunto da R4).
- **Robôs ainda rodando**: `robos/rel_*.json` têm só 8 fases por perfil (shore → volcano), todas com `erros: []`.
  Ainda **não há `erros.txt`** (o coletor só grava no fim). Não confirmo "0 erros de página" na rodada inteira.
  A última medida completa (`rodada-4-depois-v2/robos/resumo.txt`) dava 25 fases × 3 perfis, 0 com erro, 0 travadas,
  e o `rodada-4-depois-v2/erros.txt` está vazio (1 byte): o 404 da R3/R4 não apareceu mais.
- Parcial a acompanhar (dono dinâmica, não é achado meu): `volcano` (`clearToAdvance`) com o cauteloso parado
  **22 turnos** seguidos em 17% (`robos/rel_cauteloso.json`, item `volcano`, `travadoMax: 22`; na R4 era 7). Pela
  regra do resumo (`travou >= 8`), conta como travamento se a rodada fechar assim.
- `sensacao.json` voltou exatamente aos números da R3 (`pulo_curto` 0,192/0,224 s, `pulo_duplo` 117 px), depois de
  ir a 0,208/0,208 e 119 na R4, sem mudança no pulo: confirma que a diferença é ruído de 1 quadro (TEC-08).

Conferência do backlog no código atual:
- **Fechado em parte:** TEC-06 (o fantasma da lembrança e as etiquetas agora saem no `shutdown`,
  `src/scenes/GameScene.ts:1926-1964`, `:2074`, `:4280`, `:4308`; a transformação também, `:3638-3707`).
- **Continuam abertos:** TEC-02, TEC-03, TEC-04, TEC-06 (resto), TEC-08, TEC-09 (piorou com as amostras novas),
  TEC-10, TEC-11, TEC-12, TEC-13, TEC-15.
- **Novos:** TEC-16 (arte do voo refeito nunca liberada), TEC-17 (`Math.random` no chefe do voo).
- **Música nova e voo refeito conferidos pela lente técnica**: ver "O que está bom" (partitura determinística e só de
  escrita para a simulação; voo fora do online; arte do voo gerada uma vez).

---

### TEC-02 — Folhas de 5120 e 4608 px ainda baixadas inteiras no boot (continua aberto, 4ª rodada)
- Lente: Playcentric (desempenho no celular)   Camada MDA: mecânica
- Gravidade: S2   Alcance: o jogo todo (carregamento inicial); `volcano`; fases com troll e `coop_boss`   Custo estimado: M
- Evidência: cabeçalhos PNG lidos agora: `public/assets/chars/minotaur_idle.png` **5120×320** e
  `public/assets/chars/troll_idle.png` **4608×384**, as únicas acima de 4096. `src/scenes/BootScene.ts:59-62`
  continua baixando todos os `*_raw_*` de `RAW_CHARS` no boot; `src/game/lazytex.ts:184` só libera os `troll_raw_*`;
  o `minotaur_raw` fica para sempre (fonte do `boss_mino`, `lazytex.ts:49`). Nenhuma consulta a `MAX_TEXTURE_SIZE`
  em `src/` (busca vazia). Está no backlog da R4 (`RELATORIO.md`, "TEC-02 ... para a arte").
- Por quê: GDD §3 (celular é alvo) e P5: numa GPU com limite de 4096 a textura não sobe, e os ~18 MB fixos aproximam
  a perda de contexto que `src/game/health.ts` já avisa. Agora somados aos ~14 MB de áudio duplicado (TEC-09).
- Proposta: no `scripts/optimize-assets.py`, reempacotar as duas folhas em 2 linhas (≤ 4096) e ajustar
  `frame`/linhas em `CHARS`; gerar o `boss_mino` na primeira entrada no `volcano` e então liberar o `minotaur_raw_*`.
  Dono sugerido: estetica

### TEC-09 — Música nova: as duas amostras (violão e ocarina) são baixadas e decodificadas duas vezes (aberto, maior)
- Lente: Playcentric (memória e carga no celular)   Camada MDA: estética
- Gravidade: S3   Alcance: o jogo todo, no primeiro toque   Custo estimado: P
- Evidência: `src/game/music.ts:167-177`: para `guitar` e `ocarina`, `inst[i] = load(i, duckGain)` **e**
  `jinst[i] = load(i, jingleGain)`, dois `new Soundfont` por instrumento. O comentário (`:172`, "o navegador já tem o
  arquivo") só vale para o download; o `smplr` decodifica as amostras de novo em cada instância. Contas sobre os
  arquivos atuais: `public/assets/sf/acoustic_guitar_nylon-mp3.js` 27 notas, ≈ 50 s a 56 kbps mono;
  `ocarina-mp3.js` 14 notas, ≈ 26 s. Decodificado a 48 kHz em float: ≈ 9,6 + 5,0 ≈ **14,6 MB por cópia**, ou seja
  ≈ 14,6 MB e 41 `decodeAudioData` a mais (na R4 eram ≈ 8,6 MB com harpa/flauta/piano). Também o JS em base64 é
  analisado duas vezes (≈ 714 KB × 2).
- Por quê: GDD §3 (celular): pico de CPU e de memória no primeiro toque, com o menu animando; memória fixa somada ao
  TEC-02.
- Proposta: tocar as vinhetas nos mesmos `inst` da trilha, trocando a saída por nota (o `smplr` aceita `destination`
  por instância; alternativa: um `Soundfont` por instrumento ligado a um `GainNode` comum e a vinheta compensando o
  `duckGain` com o próprio ganho), ou criar `jinst[i]` só na primeira vinheta.   Dono sugerido: estetica

### TEC-11 — O coop continua sem evidência jogada no pacote (aberto)
- Lente: Playcentric (testar com o objetivo certo)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `coop_1`, `coop_2`, `coop_3`, `coop_boss` (local e online)   Custo estimado: P
- Evidência: `validacao/qualidade/rodada-5/` não tem pasta `coop/`; `fases/fases.txt` lista só as 21 fases solo; as
  telas do coop são só `coop_dupla_*` e `coop_mapa_*`. O resumo dos robôs da R4 diz "coop: medido por scripts/coop"
  (`rodada-4-depois-v2/robos/resumo.txt`), fora do pacote que os testadores leem, e o backlog da R4 manda D1–D9 do
  coop para a v1.3.
- Por quê: a meta "Erros de página = 0" (PLANO §6) não é medida no modo com mais código novo.
- Proposta: no `coletar.cjs`, uma etapa `coop` que abre cada `coop_*` por `startLocalMatch({ mode: 'coop', coop })`
  (`src/net/devtools.ts`, já com `save: false`), uma captura por cenário e o resumo de `scripts/coop/` em
  `rodada-N/coop/`.   Dono sugerido: dinamica

### TEC-03 — Cada abate, contra e troca ainda relê e reanalisa o save dezenas de vezes (aberto)
- Lente: Playcentric (desempenho) / Game Feel   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases do modo história   Custo estimado: P
- Evidência: `src/game/achievements.ts:69` ainda é `ACHIEVEMENTS.filter((a) => a.check() && unlockAch(a.id))`:
  roda o `check()` das conquistas já ganhas; cada `check` passa por `getStat`/`isSecretDone` → `current()` →
  `loadSlot` (`src/game/progress.ts:140-170`: `JSON.parse` e saneamento inteiro), no quadro do golpe.
- Por quê: GDD §6 (Sensação), Swink: o engasgo cai na parada do golpe; `localStorage` é lento no celular.
- Proposta: `ACHIEVEMENTS.filter((a) => !hasAch(a.id) && a.check() && unlockAch(a.id))` e o `SaveData` analisado
  guardado em memória no `progress.ts` (invalidar no `write` e no evento `storage`).   Dono sugerido: mecanica

### TEC-04 — Saneamento do save da história aceita fases inexistentes, ferreiro negativo e ouro infinito (aberto)
- Lente: Playcentric (estabilidade de saves)   Camada MDA: mecânica
- Gravidade: S3   Alcance: saves antigos, editados ou corrompidos   Custo estimado: P
- Evidência: `src/game/progress.ts:147` (`done` com qualquer texto via `strs`), `:155` (`secretDone` idem),
  `:159`, `:163`, `:166` (`coins`, `xp`, `ngPlus` com `Math.max(0, Number(x) || 0)`: `1e999` vira `Infinity`),
  `:165` (`smith: nums(d.smith)` aceita negativo e fração). O `sanitizeCoop` (`src/game/coopsave.ts`) já faz certo.
- Por quê: GDD §4 e S1 ("perde progresso"): save inconsistente libera ou esconde fases e quebra a economia.
- Proposta: filtrar `done`/`secretDone` pelos ids de `LEVELS`; `Number.isFinite` + `Math.floor` em `coins/xp/ngPlus`;
  `smith` com `Math.max(0, Math.floor(x))`; caso corrompido no `progress.fuzz.test.ts`.   Dono sugerido: mecanica

### TEC-16 — Voo refeito: montaria, cavaleiro, folhas "sem sombra" e cenário do voo nunca são liberados (NOVO)
- Lente: Playcentric (memória no celular)   Camada MDA: mecânica
- Gravidade: S4   Alcance: quem joga uma fase de voo e volta ao chão (memória até fechar a aba)   Custo estimado: P
- Evidência: `src/game/flight/ridersheets.ts:45-58` (`airSheet`) copia a folha inteira num canvas
  `willReadFrequently` e cria `<key>_ceu`, `mount_bat_*`/`mount_bee_*` (`:96-104`); `riderart`/`sheetTexture` faz
  `rider_*`, `rider_cape`, `rider_reins_*`; `src/game/flight/scenery-art.ts` faz `fly_palace_*` e `fly_shade0..3`
  (`:261-290`); `bossart.ts:26` (`fb_*`) e `art.ts:48` (`sonic_wave`). Nenhuma dessas chaves está no registro do
  `lazytex` (`registerLazy` só em `BootScene.ts:192-202`) e nenhum código as remove; `releaseLevelArt`
  (`lazytex.ts:444-448`) só libera os grupos registrados. Pior caso: `prince_bat_*` é recolorido e **liberado** pelo
  `lazytex`, mas o `mount_bat_*` feito dele fica. Fontes medidas: `bee_attack` 2112×192, `bee_idle`/`imp_idle`
  1536×192, `bat_attack` 1344×192, cada uma com cópia `_ceu` + canvas comum. A exceção certa é o Rei das Abelhas
  (`lazytex.ts:108-119`: registrado e liberado na troca de fase).
- Por quê: GDD §3: memória que só sobe, no mesmo padrão do TEC-15, somada ao TEC-02/TEC-09.
- Proposta: registrar a arte do voo como um grupo `flight:<pacto>` em `registerLazy` (como o `king_bee_*`), com as
  chaves `*_ceu`, `mount_*`, `rider_*`, `fly_*`, `fb_*`, para sair no `releaseLevelArt`; todas as funções já
  conferem `textures.exists` e geram de novo.   Dono sugerido: mecanica

### TEC-17 — `Math.random` no ataque "Eco" do chefe do voo (NOVO)
- Lente: Playcentric (instrumento reproduzível)   Camada MDA: mecânica
- Gravidade: S4   Alcance: chefe morcego do voo (história)   Custo estimado: P
- Evidência: `src/game/flight/boss.ts:558` `const side = Math.random() < 0.5 ? 1 : -1;` é o único `Math.random` do
  voo refeito; as ondas já usam `Phaser.Math.RandomDataGenerator` com semente (`src/game/flight/waves.ts:77`). O voo
  não passa pelo online (`src/game/shmup.ts:238`, "Versus e online nunca passam por aqui"), então não dessincroniza;
  mas o backlog da R4 pede robôs reproduzíveis com semente (R4-12) e este lado muda o vão do anel a cada tentativa.
- Por quê: com a semente igual, a mediana do robô no chefe do voo ainda varia por sorte; e se o voo um dia for ao
  coop/online, esta linha é a primeira dessincronia.
- Proposta: tirar o lado do mesmo gerador com semente das ondas (passar o `rng` ao `FlightBoss`) ou alternar
  `side = -side` a cada eco.   Dono sugerido: mecanica

### TEC-13 — Online: os resumos de cada meio segundo ficam guardados para sempre na sessão (aberto)
- Lente: Playcentric (memória no celular)   Camada MDA: mecânica
- Gravidade: S4   Alcance: toda partida online (Versus e coop), crescendo com a duração   Custo estimado: P
- Evidência: `src/net/session.ts:105-106` (`sums`, `detail`, agora objetos por quadro) recebem uma entrada a cada
  `SUM_EVERY = 30` passos (`:56`, `:283-286`) e nada as apaga; `detail` é o `netState()` inteiro. O `Lockstep` poda os
  dele (`src/net/lockstep.ts`, `SUM_KEEP`).
- Por quê: GDD §3: memória que só sobe durante a partida.
- Proposta: sem `debugEvery`, apagar `sums[f - SUM_KEEP]`/`detail[f - SUM_KEEP]` ao gravar `f` (o rastro de divergência
  em `:192` só precisa do quadro recente).   Dono sugerido: mecanica (equipe de multiplayer)

### TEC-12 — Coop online: avisos de "saiu", "fase diferente" e "caiu" se acumulam a cada fase e recomeço (aberto)
- Lente: Playcentric (memória e trabalho repetido)   Camada MDA: mecânica
- Gravidade: S4   Alcance: coop online jogado em sequência na mesma sala; revanche do Versus   Custo estimado: P
- Evidência: `src/net/match.ts:533` (`mismatchCbs.push`), `:654` e `:659` (`leftCbs.push`) sem remoção; o `begin`
  (`:641`) só zera `doneCbs`. Quem soma: `src/scenes/GameScene.ts:1118` (`match.onMismatch`), `:4363` (`net.onClose`),
  `:4391` (`net.onDesync`), `src/scenes/UIScene.ts:1350` (`onPeerLeft`). Cada closure segura uma cena e um
  `NetSession` velhos (com o `detail` do TEC-13).
- Por quê: vazamento lento justo na sessão longa de coop que o GDD-COOP quer.
- Proposta: os `on*` devolverem a função de desligar e as cenas chamarem no `once('shutdown')`; em `begin`, zerar as
  listas da partida.   Dono sugerido: mecanica (equipe de multiplayer)

### TEC-15 — A arte do coop (Pico, Bolota e retratos) nunca é liberada ao voltar ao solo (aberto)
- Lente: Playcentric (memória no celular)   Camada MDA: mecânica
- Gravidade: S4   Alcance: quem joga o coop uma vez e volta à história   Custo estimado: P
- Evidência: `makeCoopSkins` (`src/game/coopart.ts:91`) gera `pico_*`/`bolota_*` recoloridos (≈ 2,3 Mpx, ≈ 9 MB de
  GPU + canvas comum de `recolorSheet`); a lista `COOP_TEXTURES` (`coopart.ts:731`) continua sem nenhum uso (busca:
  só a declaração) e `releaseLevelArt` (`lazytex.ts:444`) não a alcança.
- Por quê: GDD §3: memória fixa somada ao TEC-02 e ao TEC-16.
- Proposta: o mesmo do TEC-16: registrar `COOP_TEXTURES` como grupo do `lazytex` (ou removê-las no `shutdown` da
  `CoopScene` quando o destino não é o coop) e limpar o `made` do `coopart.ts`.   Dono sugerido: mecanica

### TEC-06 — Ouvintes em `this.events` que sobrevivem à saída da tela (resto)
- Lente: Playcentric (memória)   Camada MDA: mecânica
- Gravidade: S4   Alcance: Créditos, Oficina, replay de vitória do Versus   Custo estimado: P
- Evidência: `src/scenes/CreditsScene.ts:154` (`events.on('update', ...)` sem `off`); `src/scenes/MakerScene.ts:175-180`
  (`pause`/`resume` somados a cada `create`; o `once('shutdown')` em `:181` não os tira: depois de N visitas, voltar
  do editor chama `render()` N vezes); `src/scenes/GameScene.ts:5158` (`events.on(UPDATE, tick)` do replay, que só
  sai no fim do replay, `:5144`; sem `once('shutdown')`). O resto da `GameScene` já foi corrigido (ver acima).
- Por quê: vazamento lento; a Oficina é a estética Expressão (GDD §6.5).
- Proposta: `once('shutdown', () => off(...))` nos três pontos, como já feito em `GameScene.ts:2074`.   Dono sugerido: mecanica

### TEC-08 — Instrumentos: fases de água no cenário errado (4ª rodada) e sensação com ruído de 1 quadro (resto)
- Lente: Playcentric (qualidade do instrumento)   Camada MDA: dinâmica
- Gravidade: S4   Alcance: capturas e métricas que os testadores leem   Custo estimado: P
- Evidência: (1) `rodada-5/fases/dossie/hightide.md:39` ("c4: o herói ficou no cenário 2, não no 3") e
  `rodada-5/fases/dossie/lilypads.md:36` ("c5: ficou no 3, não no 4"): as mesmas duas fases, pela 4ª rodada.
  (2) `rodada-5/sensacao.json` vs `rodada-4/sensacao.json`: `pulo_curto` 0,208/0,208 → 0,192/0,224 s, `pulo_duplo`
  119 → 117 px, sem mudança no pulo (vai e volta entre rodadas). (3) O 404 sem endereço não reapareceu na R4-v2
  (`erros.txt` vazio), mas `coletar.cjs` continua sem `page.on('response')`: se voltar, volta sem URL.
- Por quê: foto e número errados levam os outros testadores a comentar o que não existe.
- Proposta: no capturador, recusar chão de água e tentar a próxima posição se `onde !== k`; na sensação, média de 3
  tentativas e tolerância de ±1 quadro (16,7 ms, 2 px) no relatório; `page.on('response')` para status ≥ 400.
  Dono sugerido: dinamica

Também aberto, sem mudança desde a R4: TEC-10 (o clarão de dano faz `clearTint()` e apaga o lilás do assombrado,
`src/scenes/GameScene.ts:877` tinge, `:2472` limpa; dono estetica).

---

## O que está bom

1. **A partitura nova é determinística e só de escrita para o jogo**: `src/game/score.ts` não tem `Math.random`
   nem relógio (busca vazia, também em `themes/`); as variações vêm de `seed + hash(key)` (`score.ts:449-460`). A
   simulação só *manda* na música (`setMusicStage`, `bossMusicHp`, `setMusicIntensity`); a única leitura do relógio
   de áudio é a Vila (`VillageScene.ts:505`, `musicNotesSince`), fora do online. Não pôr leitura de `musicBeat` em
   nada que rode no lockstep.
2. **O tocador não cresce**: `played` fica em 64 notas (`music.ts:249-250`), um `setInterval` só, liberado em
   `stopMusic`, e a aba escondida retoma do compasso seguinte sem despejar notas (`schedule`). As amostras foram
   cortadas às notas usadas (`scripts/trim-soundfonts.py`): 714 KB no total, menos que as três de antes.
3. **Arte do voo gerada uma vez, com chave limitada**: `sonic_wave`, `fb_*`, `fly_palace_*`, `fly_shade*`, `rider_*`
   conferem `textures.exists` antes de desenhar; o Rei das Abelhas (`flight/kingbee.ts:609-623`, folhas de 192 px,
   no máximo 11 quadros = 2112 px) entra no `lazytex` e sai na troca de fase. É o modelo para o TEC-16.
4. **Voo isolado do online e limpo na saída**: `shmup.ts:238` deixa o voo só na história; as ondas usam gerador com
   semente (`flight/waves.ts:77`); a dica e o seguidor do Rei das Abelhas tiram o ouvinte de `update` no `destroy`
   (`shmup.ts:475-476`, `flight/beeboss.ts:471-472`); os atrasos do chefe usam `scene.time` e uma geração (`gen`) que
   ignora o que sobrou de um ataque cancelado (`flight/boss.ts:174`, `:221-225`).
5. **Correções da R4 que ajudam o online**: `spiderSense` no relógio da cena (`RELATORIO.md` R4) e os ouvintes
   de `update` da `GameScene` com `once('shutdown')` (fantasma da lembrança, etiquetas, transformação). Não voltar a
   `Date.now`/`performance.now` dentro da simulação.
