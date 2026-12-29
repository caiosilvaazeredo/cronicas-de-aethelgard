# Rodada 5: achados de qa-visual (leitura da cena e direção de arte)

Lentes: Lemarchand (atenção reflexa e executiva) e pilar P5 (pequeno e caloroso).
Evidência: `validacao/qualidade/rodada-5/` (commit 13c8d8c: 36 telas e 21 fases). Os caminhos abaixo são relativos
a `validacao/qualidade/rodada-5/`. Os robôs (`robos/`) ainda não estavam prontos, e o coop continua fora do pacote.
Comparei com `rodada-4/` e com o meu `docs/qualidade/rodadas/4/achados/qa-visual.md`. Não rodei o jogo. Conferi cada
achado no código atual.

**Fechados e conferidos (não voltam):**
- VIS-09, "PLAYER 1": o HUD solo mostra "OSSIAN" pequeno, com as vidas coladas ao disco, em todas as 21 fases (`fases/capturas/p_vila/c4.jpg`, `stormflight/c2.jpg`, `capturas/telas/pausa_retrato.jpg`). O Loadout usa o nome padrão traduzido (`src/scenes/LoadoutScene.ts:164`).
- VIS-20, selo "PASSA: .": os sinais agora têm nome (`src/ui/coophud.ts:50-53`, `SIGN_NAME`).
- VIS-22, maior parte: em pé, as setas ◀▶ ficam dentro dos cartões, o bicho está em 3× (`CoopScene.ts:376`), e no mapa a lança e "O TROLL DO VAU" cabem na tela (`capturas/telas/coop_dupla_retrato.jpg`, `coop_mapa_retrato.jpg`). Continuam a sombra `ellipse` lisa (`CoopScene.ts:386`) e o cartão ainda meio vazio (y 330-640).
- VIS-06, placa do voo: com o voo refeito, a placa (y 14-115) fica a ≈90 px do gomo de cima da montaria (y≈205) e não tapa mais quem entra (`plane/c3.jpg`, `stormflight/c4.jpg`; `src/game/shmup.ts:470`).

**Música nova (`src/game/score.ts`, `src/game/themes/`):** não tem nenhum elemento na tela (nenhum `add.text`/`add.image`, nenhum aviso de faixa). Pela minha lente não há o que avaliar.
**Voo refeito (`src/game/flight/`):** a arte segue o Tiny Swords (cavaleiro, manto, rédeas, bolha do escudo e palácios em pixel com contorno). O problema novo é o medidor do grito (VIS-23), e há um detalhe na abertura (VIS-26).

São 10 achados: **6 S3 e 4 S4**. Cinco são novos (VIS-23 a VIS-26 e VIS-28).

### VIS-23 (novo, voo) — O medidor do grito é uma coroa de 12 gomos dourados, o ponto mais forte da tela, da cor das abelhas
- Lente: Lemarchand (atenção reflexa) / P5   Camada MDA: estética
- Gravidade: S3   Alcance: todas as fases de voo com o morcego (`plane`, `stormflight`, `emberclouds`/`wingsgate` no trecho de voo)   Custo estimado: P
- Evidência: em `fases/capturas/plane/c0_entrada.jpg`, `c3.jpg`, `c5.jpg` e `stormflight/c2.jpg`, `c4.jpg`, há 12 quadrados `0xffe066` de ≈18 px num anel de raio 86 em volta do morcego (x 130-310, y 200-385). Estão acesos o tempo todo, porque o grito fica cheio quando não é usado. Com o aro do escudo, o conjunto ocupa ≈180×180 px e cobre a montaria mais do que ela própria. Em `stormflight/c4.jpg`, as abelhas inimigas (x 450-640) são douradas no mesmo tom, e a moeda do jogo também é dessa cor. O olho sai da ação para o medidor. Código: `src/game/flight/mount.ts:50` (`scr_pip_on` = `0xffe066`), `:155-160` (12 imagens a 86 px) e `:197-198` (`lit = 12` quando cheio, sem outro estado).
- Por quê: o que tem de ler de relance no voo são os tiros e os inimigos vindo da direita. Um enfeite sempre aceso e dourado compete com eles e esconde a silhueta do morcego, que já é azul-escuro no céu escuro da tempestade.
- Proposta: gomos acesos na cor do grito e do escudo (`0xbfe9ff`, com luz `0xffffff`) em vez de ouro. Com o medidor cheio, alpha 0,55 e uma piscada só (escala 1→1,3→1, 200 ms) na hora em que enche. Gomo apagado com alpha 0,35. Só `mount.ts` muda.   Dono sugerido: estetica

### VIS-24 (novo, Empório) — O cursor abre numa carta trancada e o COMPRAR continua aceso para ela
- Lente: Lemarchand (atenção executiva) / P5   Camada MDA: estética
- Gravidade: S3   Alcance: Empório, deitado e em pé, até vencer o 1º rei (4 de 7 cartas trancadas)   Custo estimado: P
- Evidência: em `capturas/telas/shop_retrato.jpg`, a 1ª carta, "OSSO TEIMOSO" (trancada, "CHEGA DEPOIS DE 1 REI"), está escolhida. A descrição fala do item como se ele estivesse à venda, e o COMPRAR amarelo grande (y 1605-1700) convida a apertar. A carta escolhida cresce para 1,08 e passa por cima da borda da "ESPADA REBATEDORA" (x≈285). Na carta trancada, o cadeado e a faixa cobrem o ícone, então não se vê o que é o item. Código: `src/scenes/ShopScene.ts:340-357` (`select` não muda o botão e põe a carta escolhida em 1,08) e `:300` (o botão é fixo, `0xffe066`). O `buy()` (`:361-368`) só responde com uma fala.
- Por quê: a primeira coisa que a tela mostra é uma ação que não dá para fazer. O R4-08 queria a carta trancada como promessa ("vem depois"), não como botão quebrado.
- Proposta: em `select`, cursor inicial na primeira carta disponível. Com `wait > 0`, botão em cinza `0x9a8f80` com o texto `tr('TRANCADO')` e a descrição terminando em "Chega depois de N reis". Na carta trancada, o cadeado em `iy - 30`, para deixar a metade de baixo do ícone apagado à mostra. A carta escolhida cresce para 1,04 em pé.   Dono sugerido: estetica

### VIS-05 — Primeira fase: o figurante rosa continua tapando "[F] GOLPEIA" (5ª rodada)
- Lente: Lemarchand (atenção reflexa) / P2   Camada MDA: estética
- Gravidade: S3   Alcance: `p_vila`, a primeira fase do jogo   Custo estimado: P
- Evidência: em `fases/capturas/p_vila/c4.jpg`, o esqueleto rosa (x 60-130, y 405-470) fica na frente da placa e corta "[Q] SEGURA O GOLPE." no meio. Ele tem espada e escudo, como o Ossian. O código não mudou: `src/scenes/GameScene.ts:582` (tons, com `0xa0d8ff`, quase o azul do P1), alpha 0,95, acima das placas.
- Por quê: na fase que ensina os botões, a regra fica tapada e há mais de um "eu" na tela.
- Proposta (a mesma): `DEPTH.deco - 0.5`, alpha 0,6, sem o `0xa0d8ff`, e não pôr figurante a menos de 2 tiles de `level.signSpots`.   Dono sugerido: estetica

### VIS-04 — Mapa do mundo em pé: o anel continua tapando "ILHAS DA MARÉ" e as áreas da direita saem da tela (5ª rodada)
- Lente: Lemarchand (atenção executiva) / PLAY   Camada MDA: estética
- Gravidade: S3   Alcance: mundo em pé, em toda visita   Custo estimado: P
- Evidência: em `capturas/telas/world_retrato.jpg`, o anel amarelo corta "ILHAS DA MARÉ" (y≈1090), e "REINO DAS ASAS" (x→1080) e "SANTUÁRIO DO XA…" saem pela borda direita. O código é o mesmo: `src/scenes/WorldScene.ts:184` (anel na profundidade 18) e `:153` (zoom que só olha a altura).
- Por quê: o nome da área escolhida fica tapado, na tela que mais se vê depois do menu.
- Proposta (a mesma): anel na profundidade 10,5, atrás das plaquinhas; em pé, `zoom = Math.min(band / MH, this.scale.width / MW)`.   Dono sugerido: estetica

### VIS-21 — A teia que prende o jogador continua uma bola branca 6,6× por cima dele (2ª rodada)
- Lente: Lemarchand (efeito que esconde a ação) / P5   Camada MDA: estética
- Gravidade: S3   Alcance: Caverna das Teias (`web_ball`) e rede (`net_ball`)   Custo estimado: P
- Evidência: o código não mudou: `src/scenes/GameScene.ts:4228` (`setScale(tex === 'web_ball' ? 2.2 : 1.6)`, alpha 0,85, `DEPTH.fighters + 0.5`), sobre uma textura que já vem em 3×. Esta coleta não pegou ninguém preso (`fases/capturas/queen/c3.jpg` mostra a aranha encostada no Ossian, sem teia), então a evidência visual continua sendo a da R4 (`validacao/arte/rodada-3-depois/fases/capturas/queen/c3.jpg`: mancha de ≈135×115 px cobrindo o Ossian e o rosto da Rainha).
- Por quê: preso, o jogador precisa ver a própria pose e o golpe chegando, para defender assim que soltar (P2).
- Proposta (a mesma): escala 1, alpha 0,6, `DEPTH.fighters - 0.5`, em `p.feet - 24`.   Dono sugerido: estetica

### VIS-25 (novo) — Menu principal deitado: 8 opções coladas, sem respiro, as últimas em cima da grama e da rocha
- Lente: Lemarchand (atenção executiva) / P5   Camada MDA: estética
- Gravidade: S3   Alcance: menu principal deitado, a primeira tela de toda sessão   Custo estimado: P
- Evidência: em `capturas/telas/menu_modos_paisagem.jpg`, as 8 linhas (y 256-508) se tocam: o passo é igual à fonte. "OFICINA DE FASES", "EDITOR DE FASES" e "CONFIGURAÇÕES" ficam em cima da faixa de grama e rocha (y 440-540), e o contorno delas se mistura ao contorno do cenário. A ajuda de 3 linhas, escura sobre o mar claro (y 570-670), fica com o pior contraste da tela. Código: `src/scenes/MenuScene.ts:32` (`OPT_GAP = 36`) e `:341-347` (fonte 36 px, contorno 8). Liga-se ao SOC-18/QI4-04 do backlog (menu de modos).
- Por quê: oito linhas iguais e sem respiro não dão a hierarquia "História primeiro" e cansam a leitura.
- Proposta: deitado, fonte 30 px e passo 40 (vai até y 536). Atrás da lista, um painel de pixel `0x10223a` com alpha 0,55 e borda creme 2 px, de y 232 a 552. Atrás da ajuda, uma faixa `0x10223a` com alpha 0,6. Se o SOC-18 agrupar os modos, vale o painel do mesmo jeito.   Dono sugerido: estetica

### VIS-10 — As teias do teto continuam atrás dos pontos de cenário (3ª rodada)
- Lente: Lemarchand / PLAY   Camada MDA: estética
- Gravidade: S4   Alcance: Caverna das Teias   Custo estimado: P
- Evidência: em `fases/capturas/webbridge/c2.jpg`, a teia (x 445-640, y 0-150) cruza os pontos de cenário (x 575-705, y 26), e o 1º e o 2º ponto quase somem no branco. Em `queen/c3.jpg`, a teia do meio (x 640-830) fica logo abaixo dos pontos. `src/game/Hud.ts:111-118`: os pontos não têm fundo.
- Por quê: o HUD de relance perde o contraste para o enfeite.
- Proposta (a mesma): uma pílula de pixel `0x10223a` com alpha 0,6 atrás da fileira de pontos.   Dono sugerido: estetica

### VIS-12 — Acabamento: "100%" fora do painel e COMPRAR na borda do painel (4ª rodada)
- Lente: P5 (acabamento)   Camada MDA: estética
- Gravidade: S4   Alcance: Configurações (deitado) e Empório (em pé)   Custo estimado: P
- Evidência: em `capturas/telas/settings_paisagem.jpg`, "100%" (x 1095-1145, y≈580) fica em cima da borda de baixo do painel. Em `shop_retrato.jpg`, o COMPRAR em 1,7× (y 1605-1700) passa pela borda de baixo do painel de descrição (y≈1700). Código: `src/scenes/ShopScene.ts:296-300` (painel com 340 de altura e botão em `py + 280`).
- Por quê: é nos menus e no Empório que o acabamento aparece.
- Proposta (a mesma): valor do slider na linha do título; no Empório em pé, painel de 380 de altura (centro em `py + 190`).   Dono sugerido: estetica

### VIS-26 (novo, voo) — O título da fase de voo passa por cima do cavaleiro
- Lente: Lemarchand (atenção reflexa)   Camada MDA: estética
- Gravidade: S4   Alcance: abertura de todas as fases de voo (1,6 s)   Custo estimado: P
- Evidência: em `fases/capturas/plane/c0_entrada.jpg`, a faixa do subtítulo ("MONTADO NO PRÍNCIPE ALIADO…", x 80-1200, y 212-255) cruza a cabeça do Ossian e as asas do morcego (x 140-300, y 200-380). O título "CÉU DE BRASA 10 — DUELO NO CÉU" fica logo acima. A montaria nasce no meio da altura (`src/game/shmup.ts:431-432`), na mesma faixa do banner (`src/scenes/GameScene.ts:770`, `ui.banner(title, 1600, def.intro)`).
- Por quê: nos primeiros segundos, o jogador procura a si mesmo, e a montaria aparece atrás do texto.
- Proposta: no voo, descer o banner para 70% da altura (abaixo da montaria), ou dar `banner` uma posição `y` opcional e passar `H * 0.72` quando `def.shmup`.   Dono sugerido: estetica

### VIS-28 (novo, coop) — Mapa do coop em pé: o cadeado tapa o número do nó
- Lente: P5 (acabamento) / Lemarchand   Camada MDA: estética
- Gravidade: S4   Alcance: mapa do coop em pé   Custo estimado: P
- Evidência: em `capturas/telas/coop_mapa_retrato.jpg`, o cadeado em 2× cobre quase todo o "2" (x 410-485, y 625-720) e metade do "3" (x 655-735). Deitado (`coop_mapa_paisagem.jpg`), o número se lê ao lado do cadeado. Código: `src/scenes/CoopScene.ts:525` (`isc = P ? 2 : 1`) e `:531` (cadeado em `r * 0.55`, o mesmo nos dois modos).
- Por quê: o número é o que diz a ordem das fases, e o cadeado já diz "fechado" sem precisar tapá-lo.
- Proposta: em pé, cadeado em `r * 0.75` com `isc = 1.5`, ou no canto de baixo à direita, fora do disco.   Dono sugerido: estetica

## Lacunas da evidência (para o coletor, não são achados)
- **O coop continua fora do pacote** (`fases/` não tem `coop_*`). Não dá para conferir no jogo VIS-18 e VIS-19 (placa do degrau e placas de pressão), que a R4 deu como tratados no v1.2, nem a luta do troll.
- **Voo parado**: nas 11 capturas de voo, a montaria está sempre no mesmo lugar (x≈220, y≈290) e não atira. Não se vê o tiro, o grito, o escudo levando golpe nem o chefe do voo (`flight/boss.ts`, `beeboss.ts`, `kingbee.ts`). Peço capturas com o robô voando e atirando e uma do chefe.
- O segundo Ossian parado na nuvem, com marcador "1" e aura (`fases/capturas/stormflight/c2.jpg`, x≈1180, y 90-270), continua com o voo novo. Deve ser o teleporte do coletor acionando o resgate da nuvem (lacuna da R4). Peço uma captura sem teleporte.
- Em `fases/capturas/hightide/c3.jpg`, o balão do Ossian (x 482-797, y 245-330) cobre a placa inteira, mas a ponta aponta para x 640, e o Ossian está em x≈320, sob o Xamã. O balão segue `p.x` (`GameScene.ts:1876-1879`), então deve ser efeito do teleporte. Se não for, é um achado S3 (balão longe de quem fala e tapando a placa).
- O jogador continua translúcido nas capturas de fase (`invulnUntil` do coletor), e por isso não dá para medir o contraste do Ossian contra cada fundo.

## O que está bom
- **HUD solo novo**: "OSSIAN" pequeno, caveira ×∞ e RESERVA num bloco só, junto do disco, e nada sobre o chão onde se pisa (`p_vila/c4.jpg`, `webbridge/c2.jpg`). Não voltar para o nome grande.
- **Arte do voo refeito**: cavaleiro com manto e rédeas, bolha do escudo com reflexo e palácios flutuantes, tudo em pixel com contorno escuro, no mesmo estilo do Tiny Swords. A chuva e a lua da tempestade dão clima sem tapar os inimigos (`stormflight/c4.jpg`).
- **Telas do coop em pé**: setas dentro dos cartões, bichos em 3×, nome na cor do jogador e mapa que cabe na tela (`coop_dupla_retrato.jpg`, `coop_mapa_retrato.jpg`).
- **Balões de fala**: creme, com etiqueta na cor de quem fala e ponta para baixo. Eles ficam acima da cabeça sem tapar o personagem (`queen/c3.jpg`, `webbridge/c2.jpg`).
- **Carta trancada do Empório**: cadeado de pixel, ícone apagado e faixa escura dentro da carta (`shop_retrato.jpg`). É boa base, só falta o botão e o cursor acompanharem (VIS-24).
