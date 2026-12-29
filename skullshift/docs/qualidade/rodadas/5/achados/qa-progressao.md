# Rodada 5 — qa-progressao (ouro, XP, Empório, recompensas, desbloqueios, coop)

Lentes: **Recompensa** (Schell) e **PENS — autonomia** (Ryan, Rigby, Przybylski), com apoio de **Interesting choices** (Meier).
Fontes: `validacao/qualidade/rodada-5/` (coleta no commit 13c8d8c: `dados.json`, `capturas/telas/`, `robos/`) e o código em `src/`.
Não abri o navegador nem rodei o jogo.

**O que mudou desde a R4:** entrou o **R4-08 (Empório em ondas)**, verificado OK na R4 (`rodadas/4/VERIFICACAO.md:38`).
`src/game/upgrades.ts:27` ganhou `after?: number`; onda 0 = Manto, Ímã, Dente de Ouro; onda 1 = Osso Teimoso e Vela
(`:35`, `:51`); onda 3 = Reflexo (55, era 35) e Espada (`:44`, `:58-61`). `KING_LEVELS`/`kingsBeaten()` (`:105-110`) contam a
última fase de cada área, **incluindo `plane` e `flight`**. `buyUpgrade` recusa item trancado (`:122`). A carta trancada se lê bem
(`capturas/telas/shop_paisagem.jpg`). Nada mais da economia mudou: PR4-02…PR4-12 continuam abertos (conferido linha a linha abaixo,
números de hoje). O cursor e o botão do Empório com carta trancada já estão em **VIS-24** (qa-visual) e em qa-interface; não repito.

Contas de referência (R4, sem mudança de fonte de ouro): prólogo + provas ≈ **1320 de ouro** antes da 1ª fase da Maré. Onda 0 custa
**100**, onda 1 mais **100**, onda 3 mais **125** — total ainda **305**. A Ferraria (`src/game/dungeon.ts:165-172`) soma ≈ 3150 em
todos os níveis e é o único ralo de longo prazo.

---

### PR5-01 — Ondas sem escassez: o Empório agora acaba no 3º rei, e cada onda é comprada inteira no mesmo segundo (novo, consequência do R4-08)
- Lente: Interesting choices / Recompensa   Camada MDA: dinâmica
- Gravidade: S2   Alcance: Empório, mundos 3–9, Novo Jogo+   Custo estimado: M
- Evidência: `upgrades.ts:35,44,51,61` — o maior `after` é 3; `KING_LEVELS` tem 9 reis (`dados.json → areas`, 9 áreas). Com ≈ 1320 de
  ouro na chegada à Maré e 100 por onda, nunca há "este ou aquele": a onda chega e tudo é comprado. `shop_paisagem.jpg`: 300 de ouro
  (save do modo livre) contra 100 da prateleira aberta — mesmo esse save compra a onda 0 três vezes. `achievements.ts:55` "Bolso
  Pesado — Junte 100 de ouro de uma vez" segue premiando **não** comprar. Os itens das ondas 4–5 da PR2-02 foram ao backlog
  (`rodadas/4/PRIORIDADES.md:138`).
- Por quê: o R4-08 trocou "acaba no 1º mundo" por "acaba no 3º de 9"; continua sem escolha nem antecipação depois da Lagoa (GDD §4,
  meta-laço ouro → Empório).
- Proposta: entrar agora com a metade de trás da tabela da PR2-02, já no formato `after`: `after: 5` Bolso Fundo (150) e Vela Extra II
  (180); `after: 7` Chapéu da Ovelha (250). Trocar "Bolso Pesado" por "Freguês da Ovelha — compre 3 aprimoramentos". Junto com PR5-04
  (provas pagam menos), a 1ª onda volta a pedir escolha. Teste em `upgrades.test.ts`: com 5 reis, 9 itens; com 7, 10.
  Dono sugerido: mecanica

### PR5-02 — A Vela Extra (a ajuda de quem morre) ficou trancada justo na Maré, o mundo que mais mata (novo)
- Lente: PENS (competência e autonomia) / Recompensa   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Ilhas da Maré (10 fases), jogador iniciante   Custo estimado: P
- Evidência: `upgrades.ts:51` `candle` com `after: 1` (só depois do Rei Tubarão). A onda 0 ficou com Manto e Ímã (as duas compras
  "quase inúteis" da PR4-06) e o Dente de Ouro (`:88-93`, dobra o ouro dos abates quando o ouro já sobra). A Maré é o mundo das
  mortes por perigo (R4-02 existe por isso). Robôs R5 (`robos/resumo.txt`): cauteloso 186 mortes, 32% de progresso médio.
- Por quê: a primeira ida ao Empório oferece só o que não muda o jogo, e a única compra que ajuda quem trava está atrás do rei que
  trava. Compra sentida no momento em que mais importa é a recompensa que ensina a voltar à loja.
- Proposta: trocar as ondas de `candle` e `goldtooth` (Vela `after` sem campo, Dente de Ouro `after: 1`). Atualizar o teste
  (`upgrades.test.ts`: onda 0 = `candle, cloak, magnet`).   Dono sugerido: mecanica

### PR5-03 — Os dois últimos reis pagam como fase comum, e agora o próprio Empório já os conta como reis (era PR4-03)
- Lente: Recompensa   Camada MDA: mecânica
- Gravidade: S3   Alcance: `plane` e `flight`   Custo estimado: P
- Evidência: `src/scenes/GameScene.ts:4726` `xp = … * (def.boss ? 3 : 1)` e `:4751` `addCoins(LEVELS[…].boss ? 15 : 5)`;
  `plane`/`flight` têm só `shmupBoss` (`:3865`). Já `upgrades.ts:105` (`KING_LEVELS`) os conta como reis: duas regras para "rei".
- Por quê: a maior vitória do jogo tem a menor recompensa de rei.
- Proposta: nas duas linhas, `KING_LEVELS.includes(def.id)` (de `upgrades.ts`) em vez de `def.boss`. Teste: `plane` e `flight`
  pagam 15 e XP ×3.   Dono sugerido: mecanica

### PR5-04 — Provas pagam 1000 de ouro antes da 1ª fase de verdade (era PR4-04)
- Lente: Recompensa   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Pedra das Provas, ritmo das primeiras compras   Custo estimado: P
- Evidência: `GameScene.ts:4734` `if (first) addCoins(60)`, `:4737` `addCoins(40)`; texto em `src/scenes/VillageScene.ts:755`.
  Com o R4-08, esse ouro fica parado: a prateleira aberta custa 100.
- Por quê: sem escassez no começo, as ondas da PR5-01 não viram escolha.
- Proposta: 20 na 1ª vez e 15 na medalha (350 nas 10); texto de `VillageScene.ts:755`.   Dono sugerido: dinamica

### PR5-05 — Coop: os presentes "só da dupla" contam "n/3" e são esquecidos (era PR4-02)
- Lente: Recompensa / PENS (relação)   Camada MDA: mecânica
- Gravidade: S3   Alcance: `coop_1`, `coop_2`, `coop_3`   Custo estimado: P
- Evidência: `GameScene.ts:917-918` `giftsBefore: []`, `gift: () => undefined`; `src/game/coopscene.ts:678` grava só o tempo;
  `src/game/coopsave.ts:23` o save tem `best` e nenhum campo de presentes (`grep gift coopsave.ts coopscene.ts`: vazio).
- Por quê: meta mostrada e nunca paga ensina a ignorá-la (pilar C1).
- Proposta: igual à PR4-02: `CoopSave.gifts` saneado como `best` (`coopsave.ts:77-81`), `markCoopGift(id, i)`, ligar em
  `GameScene.ts:917-918`; faixa "Passaram os dois. · Presentes 2/3 · 84,2 s".   Dono sugerido: mecanica

### PR5-06 — Subir de nível promete "mais corações e mais força" que em 2 de 3 níveis não vêm (era PR4-05)
- Lente: Recompensa / PENS (competência)   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases, Vila, dungeons   Custo estimado: P
- Evidência: `src/ui/levelup.ts:19` texto fixo; `src/game/dungeon.ts:189` `heartsFor = 5 + floor(level/3) + …`;
  `src/game/progress.ts:466` `MAX_LEVEL = 30` com `dados.json → xp` (R5) só até o 20.
- Proposta: a da PR4-05 (`MAX_LEVEL = 20`, 2ª linha pelo efeito real, "Próximo coração no nível X").   Dono sugerido: mecanica

### PR5-07 — Reflexo de Osso ficou mais caro e mais tarde, mas continua com 280 ms (era PR4-06, parte resolvida)
- Lente: Interesting choices / Habilidade vs. Sorte   Camada MDA: mecânica
- Gravidade: S3   Alcance: campanha e Versus   Custo estimado: P
- Evidência: o R4-08 levou o preço a 55 e a onda 3 (`upgrades.ts:58-61`), mas `GameScene.ts:1976` mantém `parryBonus = 110` sobre
  `contra_janela_ms` (`sensacao.json`, R5) = 280 ms, fora da meta 150–200 ms (PLANO §6). Ímã e Manto sem mudança (`:79-93`).
- Proposta: `parryBonus = 50`; Ímã e Manto como na PR4-06 (guardar a forma sem agachar; 500 ms de proteção ao trocar).
  Dono sugerido: mecanica

### PR5-08 — Presentes da história pagam 3 de ouro: explorar paga menos que lutar (era PR4-07)
- Lente: Recompensa / Curiosidade   Camada MDA: dinâmica
- Gravidade: S3   Alcance: 22 fases com presentes   Custo estimado: P
- Evidência: `GameScene.ts:621-624` `giftsBefore: giftsOf(levelId)` … `this.earn(3, …)`.
- Proposta: `earn(8)` e trinca = `earn(15)` + "TRINCA DE PRESENTES!" (mesmo nome da PR5-05).   Dono sugerido: dinamica

### PR5-09 — Cair na dungeon obrigatória perde todo o XP e quase todo o ouro (era PR4-08)
- Lente: PENS (autonomia)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: 9 dungeons   Custo estimado: P
- Evidência: `src/scenes/DungeonScene.ts:784` `kept = floor(rn.gold × 0.15 × smithLevel('purse'))`; `:787` "Experiência perdida".
- Proposta: `kept = floor(gold × (0.40 + 0.15 × purse))` e `addXp(floor(rn.xp × 0.5))`.   Dono sugerido: dinamica

### PR5-10 — Coop: melhor tempo gravado e nunca mostrado (era PR4-09)
- Lente: Recompensa / PENS (competência)   Camada MDA: estética
- Gravidade: S4   Alcance: mapa do coop, faixa de vitória   Custo estimado: P
- Evidência: `coopsave.ts:105-107` grava `best`; `grep "\.best"` em `src/scenes/CoopScene.ts`, `src/game/coopscene.ts`,
  `src/ui/coophud.ts`: zero leituras. `capturas/telas/coop_mapa_paisagem.jpg` (R5): painel sem recorde.
- Proposta: a da PR4-09 ("Melhor tempo 84,2 s" no painel; `NOVO RECORDE!` lendo `best` antes de `coopscene.ts:678`).
  Dono sugerido: estetica

### PR5-11 — Novo Jogo+ e repetição: regras pela metade; a placa da ovelha não aparece na compra (era PR4-10 + PR4-11)
- Lente: Recompensa / Juice   Camada MDA: mecânica
- Gravidade: S4   Alcance: Novo Jogo+, fases repetidas, Empório   Custo estimado: P
- Evidência: o ×1,5 só em `earn()` (`GameScene.ts:1813`); conclusão `:4751` paga cheio sempre, enquanto o XP de repetição cai a 25%
  (`:4727`). `ShopScene.ts:373` sempre "Negócio fechado"; `biteSign()` (`:393`) só após 25 s parado (`:435`).
- Proposta: `storyGold(n)` na conclusão e no `clearReward`; repetição paga 1 (rei 5); em `buy()`, 1200 ms depois, `biteSign()` +
  `say(u.sign)`.   Dono sugerido: mecanica

### PR5-12 — O pacote ainda não mede a economia (era PR4-12; o R4-12 trouxe semente e `vidasNaArena`, não ouro)
- Lente: Playcentric (evidência)   Camada MDA: dinâmica
- Gravidade: S4   Alcance: coletor   Custo estimado: P
- Evidência: `dados.json` (R5) só com `config, formas, fases, areas, empório, xp` — sem `after` no `empório` (só id/nome/preço),
  embora o R4-08 tenha entrado. `robos/rel_cauteloso.json` tem `semente`, `vidasNaArena`, `feridas`, mas nenhum ouro/XP.
  `shop_paisagem.jpg` com 0 reis e 300 de ouro do modo livre: não dá para ver uma onda chegando. 5ª rodada com contas à mão.
- Proposta: `empório[].after` e bloco `economia` (por fase: `ouroConclusao`, `presentes`, `xpPrimeira`, `rei`); captura do Empório
  com save de "1 rei vencido" e de "3 reis".   Dono sugerido: dinamica

---

## O que está bom (não estragar)

1. **Carta trancada clara** (`capturas/telas/shop_paisagem.jpg`): cadeado, ícone apagado, "CHEGA DEPOIS DE N REIS" dentro da carta e
   preço cinza. As ondas novas da PR5-01 usam o mesmo cartão (o ajuste de cursor/botão é do VIS-24).
2. **Quem já comprou não perde nada** (`ShopScene.ts:340-342`, `upgrades.ts:117`): mexer nas ondas (PR5-01/02) não tira item de save
   antigo. Manter.
3. **`KING_LEVELS` derivado de `AREAS`** (`upgrades.ts:105`) e testado (`upgrades.test.ts`): é a fonte única certa para "rei" — usar
   na PR5-03 em vez de criar outra.
4. **Save do coop separado e saneado por lista** (`coopsave.ts:77-81`): PR5-05/PR5-10 só acrescentam campos do mesmo jeito.
5. **Ferraria como ralo de longo prazo** (`dungeon.ts:165-172`, ≈ 3150 de ouro no total, custo crescente) e o nível sugerido pela
   ordem real das áreas (`areas.ts`): não mexer ao aplicar PR5-06/PR5-09.
