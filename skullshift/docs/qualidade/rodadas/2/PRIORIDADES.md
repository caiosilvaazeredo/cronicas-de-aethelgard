# Rodada 2 — Prioridades (qa-coordenador)

Fontes: 16 arquivos em `rodadas/2/achados/` (≈170 achados, incluindo o novo `qa-enredo`). Prioridade = gravidade × alcance ÷ custo.
Todos os S2 escolhidos foram conferidos no código nesta rodada (linhas abaixo confirmadas):
`shamanboss.ts:424` (ecos só ficam invisíveis), `kings.ts:312-316` (`exclaim()` antes do sorteio da altura),
`GameScene.ts:1148` (`POINT_BLANK`) e `:1189` (`stun(950)`), `GameScene.ts:2705-2712` (queda da aranha no mesmo quadro do "!"),
`GameScene.ts:4635` (fumaça `DEPTH.fighters + 2`, alpha 0,95), `boss.ts:400` (`hp = maxHp`), `boss.ts:471-482` (avisos mudos),
`areas.ts:241-245` (tier = índice da lista), `level.ts:307` e `:1850` (1º cenário de `shore` e `forgegate`), `shmup.ts:301-302`.
Nenhum S1 nesta rodada.

**Arquivos proibidos nesta rodada** (outras equipes trabalham neles agora): `src/game/variants.ts`, `crabart.ts`, `seaart.ts`,
`backdropart.ts`, `fieldart.ts`, `src/scenes/BootScene.ts`, `src/game/secretfx.ts`, `src/game/upgrades.ts`, `src/scenes/ShopScene.ts`,
`src/ui/hotkey.ts`, `src/scenes/ControlsScene.ts`, `src/scenes/WorldScene.ts`, `src/ui/props.ts`, `src/ui/pixelart.ts` (arte);
`src/scenes/MakerScene.ts`, `src/maker/*`, `src/editor/*` (Oficina); `src/game/coop.ts`, `coopLevels.ts`, `src/data/coop.ts` (coop);
`src/net/*`, `OnlineScene.ts`, `LoadoutScene.ts`, `src/game/cpu.ts` (Versus). Por isso SOC-01, SOC-02, TEC-02, PR2-02 e
VIS-04/QI2-08 (mapa do mundo) foram para o backlog, mesmo sendo S2 ou baratos.

## 1. Mudanças desta rodada (14)

| ID | Título | Achados de origem | Grav. | Dono | Arquivos (exatos) | Critério de aceite |
|---|---|---|---|---|---|---|
| R2-01 | Defesa contra inimigo de golpe curto deixa de quebrar sempre; atordoamento mais curto | C1 | S2 | qa-mecanica | `src/scenes/GameScene.ts` (`:1148`, `guardBreak :1188`) | Raio de quebra = `a.isPlayer ? POINT_BLANK : Math.min(POINT_BLANK, a.def.melee!.reach * 0.5)`; teste/log: goblin-tocha, abelha, porco e morcego da IA golpeando a `reach×0.85` **não** quebram a defesa. Atordoamento de 600 ms só quando o atacante é a IA e a vítima é jogador (`guardBreak` recebe o atacante ou um `ms`); Versus jogador × jogador continua 58 px e 950 ms. |
| R2-02 | Preparo mínimo de 300 ms nos golpes inimigos; aviso sem apagar o clarão de dano | C2, C13, TEC-10, A11Y-10 | S2 | qa-mecanica | `src/game/Fighter.ts` (`startAttack :825-844`) | Só para `!isPlayer`: `extra = max(0, 0.3 − melee.from/fps)`, animação pausada no quadro 0 por `extra`, caixa de golpe sem ligar antes (quadro negativo). Medido em teste/log: porco ≥ 300 ms do aviso ao acerto (hoje 71), goblin ≥ 300 (hoje 125), minotauro igual (429). Formas do jogador **sem** mudança (`characters.ts` intocado). Brilho de aviso com cor própria (`0xfff1a8`, não o branco do dano) e que não cancela um clarão de dano já em curso (TEC-10); som repetido mais agudo ao soltar. |
| R2-03 | Aranha pendurada avisa antes de cair e o contra vale contra a queda | C9, LD2-04 (parte) | S2 | qa-mecanica | `src/scenes/GameScene.ts` (`updateHangers :2700-2720`) | Estado `warn` de 350 ms entre o gatilho e o `drop`: fio treme, "!" e sombra elíptica no chão sob a aranha. Do "!" ao impacto ≥ 650 ms (log). Se `p.parries(f.x)` no impacto → `parryFx` e a aranha toma `guardBreak`, o jogador vive. Robôs em `cave`: mortes `hit` nas faixas das penduradas (x 320–640, 2880–3520) caem de 4 para ≤ 2. |
| R2-04 | Chefes: ecos do Xamã somem de verdade; língua do Rei Lagarto avisa a altura e a alta acerta quem está em pé | CH-13, CH-03 | S2 | qa-mecanica | `src/game/shamanboss.ts` (`:423-424`), `src/game/kings.ts` (`:309-341`) | `onPlayerDied` do Xamã chama `this.dismissMinions(this.echoes); this.echoes = []`: após renascer, 0 ecos com `alive && !sprite.visible` e o padrão "ecos" volta a sair. Língua: altura sorteada **antes** do `exclaim()`, "!" (ou linha pontilhada) desenhado na altura dela durante a espera; língua alta em `floor-44`, h 16: acerta em pé, erra agachado (topo agachado em floor-33). A dica de `lore.ts:1055` passa a ser verdade sem mudar o texto. |
| R2-05 | Fumaça atrás dos lutadores e lampejo de memória legível | VIS-13, VIS-08 | S2 | qa-mecanica (dono de `GameScene.ts`) | `src/scenes/GameScene.ts` (`smokeBurst :4630-4650`, lampejo `:1483-1502`) | Fumaça: `DEPTH.fighters - 1`, alpha inicial 0,7, escala máx. 1,0, baforadas misturadas 40% com `tint` (Xamã roxo); faíscas continuam por cima. Captura `queen/c3` com caveira e inimigo visíveis. Lampejo: plaquinha `backgroundColor '#2a1a0ccc'`, `padding {x:16,y:8}`, cor `#fff7dc`, véu ≥ 0,45 enquanto o texto está na tela; captura `emberclouds/c4` com contraste ≥ 4,5:1. |
| R2-06 | Inimigos visíveis no escuro | VIS-01 | S2 | qa-estetica | `src/game/haunt.ts` (`updateDark :365-385`) | Furo `hole(e.x, e.feet - 40, 34)` para cada inimigo vivo a < 520 px do jogador (ou olhos de 2 px acima do escuro) e furo r≈20 em projétil inimigo. Capturas `darkmine/c2` e `c4`: troll e ladrão com contraste ≥ 1,5:1 (hoje 1,03 e 1,01). Escuro continua escondendo o cenário. |
| R2-07 | Voo: tiros inimigos legíveis, atirador fora da lua e bote do chefe com som | VOO-03, AU2-01 (parte do voo), AU-08 (tiro inimigo) | S2 | qa-estetica | `src/game/shmup.ts` (`:65-94`, `:327`, `:454-457`) | Todo tiro inimigo com halo escuro 2 px (`0x1d1a2b`) e miolo claro `0xfff2a0`; no céu de brasa, tiro frio (violeta `0xb07aff` + núcleo branco). Medido nas capturas `plane/c5` e `stormflight/c5`: tiro ≥ 3:1 contra o fundo (hoje 1,00–1,64). Atirador de cima para em `right − 260` (fora do halo da lua, sem tocar em `GameScene.ts`). `sfx('boss', 1.8)` no início do `windup` do bote; disparo inimigo com som curto. |
| R2-08 | Aba AJUDA: tamanho do texto das falas e tiro automático no voo | A11Y-01, A11Y-02 (parte: `autoFire`) | S2 | qa-estetica | `src/game/settings.ts`, `src/scenes/SettingsScene.ts`, `src/game/speech.ts`, `src/scenes/StoryScene.ts`, `src/game/shmup.ts` (`:302`, mesmo dono de R2-07) | `textSize` 0/1/2 (100/125/150%) e `autoFire` em `Settings` com `clean()` validando; helpers `textScale()`/`textPx()`. Balões (`speech.ts:27,46-49`) e visual novel (`StoryScene.ts:139`, teto 1,25) usam `textPx`. `settings.test.ts`: lixo volta ao padrão. Com 100% nada muda (mesmos px). Aba AJUDA em pé sem cobrir "TROCAR BOTÕES". Voo com `autoFire` atira sem entrada; Versus e online não leem `autoFire`. Lembrança (`GameScene`) fica fora: o R2-05 cuida da leitura dela. |
| R2-09 | Primeiras telas justas: Maré, Pradaria e Forja; robô cauteloso que pula andando | LD2-01, DIF2-02, DIF2-03, DIF2-01, DIF2-04 (parte) | S2 | qa-dinamica | `src/game/level.ts` (`shore :307`, `road :1479`, `wreck` c0, `forgegate :1850`), `scripts/bots/bot.cjs` | `shore` c0 = `segments [[0,10,0],[12,8,0]]`, gnoll no tile 18 (deco e `storyItems` iguais); `road` c0 gnoll 15 → 18; `wreck` c0 vão −1 tile e `gnoll_wreck` 17 → 19; `forgegate` c0 = `[[0,7,0],[9,5,1],[16,4,0]]`, sem `floats`, `enemies: []`, gêiser mantido. Robô: `state()` devolve `gap`, cauteloso e agressivo pulam **segurando** a direita quando há vão. `check-reach` verde nas 4 fases. Robôs: agressivo na Maré ≤ 40 mortes (hoje 50), explorador ≤ 22 (hoje 26); `forgegate` agressivo ≤ 3 mortes de água em x < 1280. Pradaria ≤ Maré + 20%. |
| R2-10 | Chefe guarda a parte da barra ao renascer (Fácil e Padrão) e os avisos dos chefes têm som | CH-02, AU2-01 (chefes a pé) | S2 | qa-dinamica | `src/game/boss.ts` (`refill :399-410`, `warnMark :471`, `exclaim :476`) | `hp = getDifficulty() === 'hard' ? maxHp : floor(maxHp·(3−stage)/3)`, barra enche até `round(SEGMENTS·hp/maxHp)`, sem rugido repetido. Teste: `stageOf(floor(max·(3−s)/3), max) === s` para max 18–24. Difícil continua enchendo tudo. `exclaim()` e `warnMark()` tocam `sfx('boss', 1.8)` (ou outro `Sfx` existente; **não** editar `settings.ts`), com trava de 120 ms para não empilhar. Cobre os 34 usos. |
| R2-11 | Nível sugerido segue a ordem em que o jogador entra nas áreas livres | PR2-01, N15 (parte de `areas.ts`) | S2 | qa-dinamica | `src/game/areas.ts`, `src/game/progress.ts`, `src/game/dungeon.ts` | Save ganha `tiers` (vazio por padrão, saneado). `areaTier` de área `after-pradaria`: tier gravado, ou o próximo livre (`2 + nº gravados`); grava na 1ª fase concluída ou na 1ª dungeon iniciada da área (sem tocar em `GameScene.ts`: o XP de `:4148` já chama `areaTier`). Migração: save com fase da área concluída e sem tier recebe o índice atual. `progress.test.ts`: Céu como 3ª área → nível 5; Lagoa como 8ª → 15; Reino 17. Fórmula `1 + tier*2` sem mudança. Junto: `areas.ts:39` (Maré) → "Primeiro reino de verdade. O Tubarão-Arpão guarda o primeiro fragmento." |
| R2-12 | O desejo, a decisão e o nome de Ossian (atos 1, 3 e finais) | E1, E3, E4, E9 (parte) | S2 | qa-roteiro | `src/data/lore.ts` | Prólogo `p_asas` (`:172-174`) diz o pacto (lembrar + o Portão leva "aonde deves estar"); `shore` (`:187-188`) "E se a minha casa não for a vila?"; `goldvein:906` passa a citar uma promessa que existe (grep). Santuário: 1ª fala de `stairs` "Eu lembrei da ponte… vou subir mesmo assim", `mausoleum :484` e `doors :333` trocados (texto da proposta E3). Finais: `ENDING_HOME` ganha a fala do nome verdadeiro; `ENDING_FREE :1378` troca pela fala do nome guardado. Revelação (`:1355-1360`) igual. Falas ≤ 2 linhas no balão (P4); `vitest` (incl. `lore-ordem.test.ts`) verde. |
| R2-13 | Lampejos das fases não contam o fim antes das memórias; sobras da ordem fixa | E2 (versão só de texto), N15 (beats e `lore.ts`) | S2 | qa-roteiro | `src/data/beats.ts`, `src/data/lore.ts` (mesmo dono de R2-12), `src/test/lore-ordem.test.ts` | Sem mexer em `GameScene.ts`: os lampejos 'f' de `duskflight :412`, `wingguard :421`, das fases da ponte na chuva (`:391`, `:399`) e `webbridge :171` são reescritos como pistas laterais que não repetem as memórias 6–8 (sugestões de E2: penas no peitoril, varal com roupa pequena). `beats.ts:408` e `:426`, `plane :425`, título de `sky :260` e `chase :249` como em N15. `lore-ordem.test.ts` passa a varrer `BEATS` e proíbe "falta um só\|quase fechad"; teste novo: nenhum texto de `BEATS` contém trecho das memórias 6–9 (`lore.ts:1325-1340`). |
| R2-14 | Conquistas de história secretas até destravar | N13, N14 (parte) | S2 | qa-roteiro | `src/game/achievements.ts` (só textos e campo `secret`), `src/scenes/JournalScene.ts` (`:223-225`) | Campo `secret: true` em `free`, `freechosen`, `home`; trancada mostra desc neutra ("Chegue ao fim da história." / "Escolha outro caminho no fim." / "Há algo a devolver na Vila dos Ossos."). Captura do Diário num save novo sem "Xamã" nem "ajuda do Xamã". Steam: anotar no relatório que essas 3 devem ser ocultas (sem mexer em `steam*`). |

## 2. Divisão por dono (um arquivo, um dono)

- **qa-mecanica** (R2-01 a R2-05): `src/scenes/GameScene.ts`, `src/game/Fighter.ts`, `src/game/shamanboss.ts`, `src/game/kings.ts`.
  Dono único de `GameScene.ts` e `Fighter.ts`. Ordem sugerida: R2-04, R2-01, R2-03, R2-05, R2-02 (a mais delicada por último).
- **qa-estetica** (R2-06 a R2-08): `src/game/haunt.ts`, `src/game/shmup.ts`, `src/game/settings.ts`, `src/scenes/SettingsScene.ts`,
  `src/game/speech.ts`, `src/scenes/StoryScene.ts`.
- **qa-dinamica** (R2-09 a R2-11): `src/game/level.ts`, `scripts/bots/bot.cjs`, `src/game/boss.ts`, `src/game/areas.ts`,
  `src/game/progress.ts`, `src/game/dungeon.ts`.
- **qa-roteiro** (R2-12 a R2-14): `src/data/lore.ts`, `src/data/beats.ts`, `src/test/lore-ordem.test.ts`, `src/game/achievements.ts`,
  `src/scenes/JournalScene.ts`, `src/i18n/locales/en.json` (dono único do EN nesta rodada).
- **Traduções dos outros donos**: mecânica, estética e dinâmica **não** editam `en.json`. Cada um escreve seus textos novos
  em `rodadas/2/i18n-<dono>.json` (`{"texto PT": "EN"}`); o verificador junta no `en.json` depois que o roteiro terminar.
- **Ninguém mexe** nesta rodada em: `src/game/characters.ts`, `src/game/ai.ts`, `src/scenes/UIScene.ts`, `src/game/music.ts`,
  `src/data/tips.ts`, `src/game/abilities.ts`, `src/game/puzzle.ts`, `src/game/sea.ts`, `src/game/field.ts`, `src/game/sharkking.ts`,
  `src/game/gnollking.ts`, `src/game/princes.ts`, `src/game/merchantboss.ts`, `src/scenes/MapScene.ts`, `src/scenes/VillageScene.ts`,
  `src/scenes/DungeonScene.ts`, nem nos arquivos proibidos acima. Precisou: não mexa, anote no relatório.

## 3. Regras que valem

1. Manter o GDD: pilares P1–P5 e os números do §5 (`JUMP_V`, pulo duplo ×0,88, pique ×1,6, investida 900 px/s, contra 170 ms,
   vidas 10/6/3). R2-01/R2-02 mexem só no lado da IA; formas do jogador e Versus jogador × jogador ficam iguais.
2. Não mexer em fases que o robô marcou como de propósito (paradas listadas em `robos/`, armadilhas "como nos clássicos" de
   `boss.ts:90-91`) nem no que os achados listam em "O que está bom (não estragar)". A única mudança de fase é o 1º cenário de
   `shore`, `road`, `wreck` e `forgegate` (R2-09).
3. Mexer só nos arquivos do próprio dono. Nenhum arquivo proibido.
4. Cada mudança com teste ou medida: `npx tsc --noEmit` e `vitest` verdes; robôs nas fases tocadas (`shore`, `road`, `wreck`,
   `forgegate`, `cave`); capturas antes/depois para R2-05, R2-06, R2-07, R2-08 e R2-14.
5. Textos novos em PT e EN (EN pelo dono do `en.json` ou pelo arquivo `i18n-<dono>.json`); falas curtas (P4).
6. A Picareta (FOR2-02) e as formas (FOR2-01/FOR2-04) não mudam nesta rodada: `characters.ts` e `abilities.ts` ficam congelados.

## 4. Backlog (para depois)

| Grav. | Itens | Plano em uma frase |
|---|---|---|
| S2 P | SOC-01 (Online convida sem estar ligado), SOC-02 (controle 1 na coluna do P2) | Equipe de multiplayer: `OnlineScene.home()` com aviso e botões desligados; coluna por `devices.indexOf('padN')` em `LoadoutScene`. |
| S2 M | TEC-02 (folha de 5120 px do Minotauro) | Reempacotar folhas > 4096 px em 2 linhas e pôr o Minotauro em `BEASTS` quando `BootScene.ts` estiver livre. |
| S2 M | PR2-02 (Empório em 5 ondas presas aos selos), PR2-04, PR2-06, PR2-07 | Rodada de economia quando `upgrades.ts`/`ShopScene.ts` estiverem livres; tabela de ondas e preços do PR2-02 já fechada. |
| S2 M | FOR2-01, FOR2-02, FOR2-04, FOR2-05, FOR2-06 (8 formas sem caminho; picareta sobe tudo; abelha sem poder) | Rodada das formas: um obstáculo por forma (tabela de FOR2-01), picareta limitada a 2 tiles, abelha com `fly: 1000` conferindo a abelha inimiga (que usa a mesma definição). |
| S2 M | LD2-02, LD2-03, LD2-05 (Mina Alagada e Cheia = Maré Alta; tábuas iguais em todo mundo) | Rodada de level design: redesenho exato de `flooded`/`swamptide` com `field.rockfall` e troncos×folhas, e `plankSink` por textura em `sea.ts`. |
| S2 M | A11Y-02 restante (rede de segurança, escudo de osso), DIF-04 | Depois do R2-08: `safetyNet` e `boneShield` na aba AJUDA (GameScene, Fighter, shmup), sem mexer nos números do GDD. |
| S2 M | VOO-04 (voo em pé com metade do tempo de reação) | Escalar velocidades e posições pelo `halfView()` em `shmup.ts`; incluir `plane` em retrato no coletor. |
| S3 | CH-14, CH-15, CH-04, CH-07, CH-05, CH-16, CH-17, CH-09, CH-08, QI2-07 | Rodada de chefes: perigos de chão que o pulinho passa, capangas do Tubarão no renascer, ataques "altos" que acertam em pé, barra com contraste, faixa e título da luta final. |
| S3 | C4, C5, C6, C7, C8, C10, SEN2-01–SEN2-06, AU-03, AU-04, AU-05, AU-07 | Combate e game feel: queda mais rápida, hitstop, som de defesa/contra/transformação, aviso da investida, caixa de golpe ligada ao desenho. |
| S3 | VOO-05, VOO-06, VOO-07, VOO-08, VOO-09, VOO-10, VOO-13, VOO-14, VOO-15 | Rodada do voo: roteiros de onda por fase, tempestade, grito útil contra o chefe, capangas mortos na explosão. |
| S3 | DIF2-05, DIF2-06, DIF2-07, LD2-06, LD2-07, LD2-08, LD2-09 | Arena do rei sem voltar ao cenário 1, portões mais curtos, segredos na Pradaria/Forja/Bosque, placas nas "corrida e tiro". |
| S3 | E5–E10, N2–N7, N14 (resto), N15 (voo `plane_bat`) | Roteiro: virada do meio, Hex longe do fogo, "Cadê o Portão?", passado de Hex, peso da escolha final, rachadura da Forja, nomes riscados. |
| S3 | PR2-03, PR2-05, PR2-08, PR2-09, PR2-10 | Economia: reis finais pagando como rei, teto de nível, dungeon guardando parte do ouro, NG+ consistente. |
| S3 | QI2-01–QI2-06, QI2-08, VIS-04, VIS-05, VIS-06, VIS-07, VIS-09, A11Y-03–A11Y-06 | Interface: pausar ao perder o foco, HUD menor, dicas pelo dispositivo, mapa em pé (WorldScene, quando livre), contraste do HUD, clarões. |
| S3 | AU2-05, AU-06/AU2-06, AU2-09, TEC-03, TEC-04, TEC-09, TEC-06 | Áudio e técnico: música para fora de foco, barramento de efeitos, som na visual novel, save sem releituras, saneamento do save. |
| S3 | SOC-03–SOC-05, SOC-07, SOC-08, SOC-11, SOC-13, SOC-14 | Equipe de multiplayer (Versus/Oficina). |
| S4 | A11Y-07–A11Y-09, AU2-10, AU-10, AU-11, C11, C12, DIF2-08, E11, E12, N9–N11, PR2-11, PR2-12, QI2-09–QI2-12, SEN2-07–SEN2-09, SOC-15, SOC-16, TEC-08, VIS-10, VIS-12, VIS-14, VOO-12 | Polimento em lote. |

### Backlog do coletor (não é mudança de jogo; orquestrador)

- Robôs chegam só a 2–7 fases e nunca às arenas (CH-02, FOR2-09); causa "golpe" mistura inimigo com gêiser/pedra (DIF2-08).
- Sem captura do menu, do Versus jogando e do voo em retrato (SOC-16, VOO-04); economia medida no save do modo livre (PR2-12).
- `check-reach` não conhece arrancada, salto do tubarão, lava do diabrete nem ponte-fantasma (FOR2-05).
