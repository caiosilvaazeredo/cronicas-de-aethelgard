# Rodada 1 — Prioridades (qa-coordenador)

Fontes: 15 arquivos em `rodadas/1/achados/` (≈165 achados). Prioridade = gravidade × alcance ÷ custo.
S1/S2 escolhidos foram conferidos no código (linhas citadas abaixo, todas confirmadas).
Nenhum S1 de jogo nesta rodada (0 erros de página nos robôs; o único erro, `HowToScene`, vem de dados que o coletor
não passou). Problemas do coletor ficam no backlog do coletor, não viram mudança de jogo.

## 1. Mudanças desta rodada (12)

| ID | Título | Achados de origem | Grav. | Dono | Arquivos (exatos) | Critério de aceite |
|---|---|---|---|---|---|---|
| R1-01 | Pulo variável + coyote 100 ms + buffer 120 ms | SEN-01, SEN-02, SEN-03, A11Y-06 | S2 | qa-mecanica | `src/game/Fighter.ts` | `sensacao.json`: `pulo_curto` ≤ 45 px e `pulo_segurado` = 107±5 px; pular até 100 ms após sair da borda dá pulo cheio (`jumps` não gasta o duplo); apertar até 120 ms antes de pousar pula ao tocar o chão. Não mexer em `JUMP_V`, truques (`flip`) nem molas. Pulo duplo também corta. |
| R1-02 | Aviso do golpe inimigo: som grave + brilho de 1–2 quadros | AU-02, C3 (parte de C8) | S2 | qa-mecanica | `src/game/Fighter.ts` (mesmo dono de R1-01) | `startAttack()` de `!isPlayer` toca `sfx('attack', ≈0.7)` (ou som próprio já existente em `settings.ts` sem editar o arquivo) e pisca `setTintFill(0xfff1a8)` ~60 ms; teste/log mostra o som em todo golpe inimigo; nenhum golpe inimigo sem aviso. |
| R1-03 | Capangas do chefe não ficam invisíveis e vivos após a morte do jogador | CH-01 | S2 | qa-mecanica | `src/game/kings.ts`, `src/game/gnollking.ts`, `src/game/boss.ts`, `src/game/princes.ts`, `src/game/merchantboss.ts` | Em `onPlayerDied`, capangas vivos morrem com fumaça e sem item (ou são destruídos); após renascer, 0 capangas com `alive && !visible` (verificar por log/teste); robô não toma dano de capanga invisível. |
| R1-04 | Contador de vidas do HUD desce já na 1ª morte | DIF-01, QI-08 (parte HUD) | S2 | qa-mecanica | `src/scenes/GameScene.ts` (`:679`, `:3235`) | Mesma conta no início e após cada morte (`limit - 1 - this.deaths`); no Padrão a sequência é 5→4→3→2→1→0→recomeça; 0 caveiras = última vida. |
| R1-05 | Emissores de partícula da lava/brasa não vazam | TEC-01 | S2 | qa-mecanica | `src/scenes/GameScene.ts` (`:1276-1281`), `src/game/Fighter.ts` (`:543-546`) | Um emissor de faísca (e um de folha) criado no `create`, reaproveitado com `explode(n, x, y)`; após 60 s andando na lava, a contagem de `ParticleEmitter` na cena fica constante (≤ 5). |
| R1-06 | Voo: sem segunda caveira a pé com marcador P1 | VIS-02 | S2 | qa-mecanica | `src/scenes/GameScene.ts` (`setupShmup :3338`, `revive`/morte `:2087`) | Em fase de voo, `revive()` sai cedo (a morte do voo é do `shmup.ts`); captura `plane/c2` sem a caveira a pé nem o marcador P1. |
| R1-07 | Bolota do gnomo usa `pd.item` e vira item | FOR-07 | S3 | qa-mecanica | `src/scenes/GameScene.ts` (`:1846`) | `kind = pd.item ?? (osso/arpão como hoje)`; bolota ao cair vira item `acorn` (teste ou log); osso e arpão continuam iguais. Quique: opcional, só se não alterar osso. |
| R1-08 | Chefes de voo: vida pela montaria e bote com aviso | VOO-01, VOO-02 | S2 | qa-mecanica | `src/game/shmup.ts` | Bote em duas etapas: 450 ms de aviso (recuo + piscar vermelho + "!") e só então `dashing`; vida do chefe na rota do morcego ≥ ~150 (Diabrete deixa de cair em ~4 s; alvo ≥ 15 s com tiro contínuo, conta registrada no relatório). Rota da abelha sem mudança de vida. |
| R1-09 | Vinhetas (vitória, selo, memória) sem se abafar | AU-01, AU-09 | S2 | qa-estetica | `src/game/music.ts` | Vinhetas tocam por um `jingleGain` fora do `duckGain`, a volume cheio enquanto a trilha abaixa; `duckMusic` nunca encurta um abaixamento maior já em curso (resolve o duplo `duckMusic` do lampejo sem tocar em `GameScene.ts`). |
| R1-10 | Faixa do Rei Tubarão abaixo das marcas I/II/III | CH-06, QI-02, VIS-03 | S2 | qa-estetica | `src/game/sharkking.ts` (`:76` e demais faixas do mesmo arquivo) | Faixas a `cam.scrollY + 205` ou mais; captura `sharkking/c3` sem sobreposição entre texto e marcas da barra (barra termina em ~140 px). |
| R1-11 | Telas fora da fase: "TROCAR BOTÕES" visível em pé; "Como jogar" sem `devices` | A11Y-03, QI-01, TEC-07 | S2 | qa-estetica | `src/scenes/SettingsScene.ts` (`:235`), `src/scenes/HowToScene.ts` (`:30`) | Em pé (`settings_retrato`), botão e selo "T" inteiros e fora do painel em todas as abas (`free = HH - 480 - py - 30`); `HowToScene` com `data.devices ?? ['kb-full']` abre sem erro (0 linhas em `erros.txt`). |
| R1-12 | Textos coerentes com a ordem livre e com as vidas reais | N1, QI-08 (texto), DIF-01 (texto) | S2 | qa-dinamica | `src/data/lore.ts`, `src/game/areas.ts` (só se precisar ler `areaCleared`), `src/scenes/SlotsScene.ts` (`:24-26`) | Nenhum "segundo/último fragmento" em fala ou resumo de área de ordem livre (`grep` em `lore.ts` só acha usos coerentes: rei final/Reino); `sky` deixa de dizer "último fragmento"; tela de save diz "10 / 6 / 3 vidas" (iguais a `progress.ts:417-421`) em PT e EN. |

## 2. Divisão por dono (um arquivo, um dono)

- **qa-mecanica** (R1-01 a R1-08): `src/game/Fighter.ts`, `src/scenes/GameScene.ts`, `src/game/shmup.ts`,
  `src/game/kings.ts`, `src/game/gnollking.ts`, `src/game/boss.ts`, `src/game/princes.ts`, `src/game/merchantboss.ts`.
  Dono único de `GameScene.ts` e de `Fighter.ts` nesta rodada.
- **qa-estetica** (R1-09 a R1-11, mais TEC-05 abaixo): `src/game/music.ts`, `src/game/sharkking.ts`,
  `src/scenes/SettingsScene.ts`, `src/scenes/HowToScene.ts`, `src/scenes/VillageScene.ts`, `src/scenes/ShopScene.ts`,
  `src/scenes/MenuScene.ts`.
  - Extra barato (conta dentro de R1-11, "telas fora da fase"): TEC-05 — um emissor reaproveitado por tela em
    `VillageScene.ts:570`, `ShopScene.ts:303`, `MenuScene.ts:481-484`; contagem de emissores constante após 60 s.
- **qa-dinamica** (R1-12): `src/data/lore.ts`, `src/game/areas.ts`, `src/scenes/SlotsScene.ts`.
- **Ninguém mexe** nesta rodada em: `src/scenes/UIScene.ts`, `src/game/settings.ts`, `src/game/characters.ts`,
  `src/game/ai.ts`, `src/game/progress.ts`, dados de fases. Quem precisar deles anota no relatório para a rodada 2.

## 3. Regras que valem

1. Manter o GDD (pilares P1–P5, números do §5: `JUMP_V`, pulo duplo ×0,88, contra 170 ms, 10/6/3 vidas).
2. Não mexer em fases que o robô marcou como de propósito (paradas listadas em `robos/`, armadilhas "como nos
   clássicos" de `boss.ts:90-91`); nenhuma fase é redesenhada nesta rodada.
3. Mexer só nos arquivos do próprio dono. Precisou de outro arquivo: não mexa, registre no relatório.
4. Cada mudança com teste ou medida: `tsc` e `vitest` verdes; robôs nas fases tocadas; captura antes/depois para R1-06,
   R1-10, R1-11.
5. Textos novos em PT e EN (os outros idiomas: chave nova cai no EN, não quebrar).

## 4. Backlog (para depois)

| Grav. | Itens | Plano em uma frase |
|---|---|---|
| S2 G | LD-01, LD-02, LD-03, LD-09 (≈30 fases repetidas, regra do mundo igual à da Maré, 9 "corrida e tiro" iguais, telas planas) | Rodada própria de level design: um mecanismo exclusivo por mundo (P3) e redesenho das fases copiadas, 1 mundo por rodada. |
| S2 G | FOR-01, FOR-04, FOR-05, FOR-10 (formas sem utilidade de caminho; picareta anula a aranha; tocha fora do escuro) | Dar a cada forma ao menos 2 portas/obstáculos exclusivos ao longo da campanha e mover a tocha para a fase escura. |
| S2 M | A11Y-01 (tamanho de texto) | Opção global de escala de texto lida por um helper de fonte em todas as cenas. |
| S2 M | A11Y-02, DIF-04 (assistências; dificuldade só muda vidas) | Bloco "Ajuda" (dano menor, aviso mais longo, sem queda mortal) desacoplado do save. |
| S2 M | PR-02, PR-04, PR-05, PR-06, PR-08, PR-10 (economia acaba no 2º mundo, nível sem efeito) | Reescrever economia: itens de Empório por mundo, presentes em todas as fases, XP com efeito visível. |
| S2 P | PR-01 (nível sugerido segue a ordem da lista) | Calcular sugestão por número de áreas vencidas, não pelo índice. |
| S2 M | DIF-03, VOO-06, FOR-03 (abelha dominada / sem poder) | Dar poder próprio à abelha (mel que gruda) e equilibrar as 5 fases de voo nas duas rotas. |
| S2 P | DIF-02, LD-07, LD-06 (ameaça dupla no 1º cenário dos mundos 1–2) | Separar buraco, arremessador e item nos cenários 1–2; placa antes da aranha pendurada. |
| S2 P | CH-02, CH-03 (chefe volta cheio após morte; língua do Lagarto sem aviso) | Manter a parte do chefe ao renascer e avisar a altura da língua 400 ms antes. |
| S2 P | C1, C2, C10 (defesa quebra sempre; golpes rápidos demais; troca de golpes) | Revisar janelas de preparo ≥ 300 ms e dano na defesa em `ai.ts`/`characters.ts`. |
| S2 P | FOR-02 (Minotauro dominado) | Subir o dano/empurrão do chifre e reduzir a lentidão. |
| S2 P | VIS-01 (inimigos somem no escuro) | Contorno ou olhos acesos nos inimigos das Minas. |
| S2 P | VOO-03, VOO-04 (tiros sem contraste no céu de brasa; reação em pé) | Núcleo claro + halo escuro nos tiros; campo de voo mais largo em pé. |
| S2 M | TEC-02 (textura de 5120 px do Minotauro) | Carregar sob demanda e liberar ao sair. |
| S2 P | SOC-01, SOC-02 (Online sem funcionar no menu; controle do P1 na coluna do P2) | Esconder Online até funcionar; ler a coluna pelo dono do controle. |
| S3 | C4–C9, C11, C12, SEN-04–SEN-10, CH-04, CH-05, CH-07, CH-08, CH-09, CH-11, CH-12, AU-03–AU-08, AU-10, DIF-05–DIF-09, VOO-05, VOO-07–VOO-11, QI-03–QI-07, QI-09, VIS-04–VIS-09, A11Y-04, A11Y-05, A11Y-07, A11Y-08, N2–N8, PR-03, PR-07, LD-04, LD-05, FOR-06–FOR-09, SOC-03–SOC-11, TEC-03, TEC-04 | Próximas rodadas, começando por queda mais rápida (SEN-04), hitstop (SEN-05), som de defesa/contra (AU-03/AU-04), aviso da investida (C8) e a fala do Xamã sobre o rei (CH-05). |
| S4 | A11Y-09, A11Y-10, AU-09 (resolvido em R1-09), AU-11, C11, C12, DIF-09, QI-10–QI-12, VIS-10–VIS-12, N9–N12, PR-09–PR-11, SOC-12, TEC-06, VOO-12 | Polimento em lote quando os arquivos estiverem livres. |

### Backlog do coletor (não é mudança de jogo; orquestrador)

- Captura do menu falhando; `HowToScene` aberta sem `devices` (TEC-07, lado do coletor).
- Robôs de 6 s por fase e "parado" falso no voo (TEC-08, LD-08); 404 sem endereço.
- Robôs não registram causa de morte, nunca pegam item (FOR-11) e nunca chegam às arenas (CH-10).
- Economia não medida num save real (PR-11).
