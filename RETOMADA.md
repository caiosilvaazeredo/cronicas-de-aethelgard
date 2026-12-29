# RETOMADA: estado do trabalho para outro agente continuar

Este arquivo existe para que qualquer agente (ou nova sessão) retome o trabalho
mesmo sem acesso à conversa anterior. **Leia inteiro antes de mexer em código.**
Atualize a seção "Estado" a cada tarefa terminada, faça commit e push.

## Regras do dono do projeto (sempre valem)

- Branch: `claude/gallant-ride-fznqjf`. Push sempre para ela: `git push -u origin claude/gallant-ride-fznqjf`.
- Mensagem de commit em português, **sem acentos no corpo**.
- Não faça merge na main, não use force-push, não apague branches, não abra PR.
- Não commitar: pastas de trabalho de `skullshift/marketing/tools` (clips*, out, seg*, cards, prev,
  music*.wav/webm, t2/frases), sprites Tiny Swords, fontes, capturas de `validacao/`, nem o
  Steamworks SDK (licença). Dos trailers, só entram os arquivos `_leve` em `marketing/trailer`.
- Se faltar algo que o usuário precise instalar, **pergunte antes**.
- Antes de cada commit: `cd skullshift && npx tsc --noEmit && npx vitest run` (último: 58 arquivos, 579 testes ok).
- Lore e convenções: ver `skullshift/HANDOFF.md` (só Ossian e Xamã Hex falam; reis são selos).

## Como rodar

- Jogo: Phaser 3.90 + TS + Vite em `skullshift/`. `npm run dev` (porta 5173). O jogo expõe `window.__skullshift`.
- Playwright global já existe no container (Chromium em `/opt/pw-browsers`); nunca rode `playwright install`.
- Não edite código enquanto grava trailer (o HMR do Vite recarrega e estraga a gravação).
- Validação multiagente: skill `.claude/skills/validar-fases/SKILL.md`, agentes em `.claude/agents/fases-*.md`,
  capturador `skullshift/scripts/validar/capturar.cjs`, critérios em `skullshift/scripts/validar/CRITERIOS.md`.
  Último relatório (não versionado): `skullshift/validacao/RELATORIO.md`; se sumiu, rode a skill de novo.

## Pedidos do usuário (rodada atual) e estado

Legenda: [x] feito e commitado, [~] parcial, [ ] pendente.

1. [x] **Navio (fase deck/masts, nível 27 `t_mare`)**: refazer o fundo estranho e tirar a "torre bicolor com madeira
   em cima" (vela listrada chapada no mastro).
   - Feito: texturas `makeShipArt` em `src/game/seaart.ts` (ship_deck, ship_hull, ship_beam, ship_port, ship_sail,
     ship_nest, ship_flag); `shipSegment` em `level.ts` para terreno `tiles_ship`.
   - Falta: reescrever `drawMast` e `drawHull` em `src/game/sea.ts` (~linhas 379-432) usando essas texturas
     (vela pixel, vergas `ship_beam`, cesto, cordas, bandeira com tween, topo do mastro >= 70px para não cobrir HUD,
     mastro descendo até a água quando não há chão; casco `ship_hull` até WATER_Y+56 com quilha escura);
     chamar `makeShipArt` no SeaSystem. Conferir com
     `node scripts/validar/capturar.cjs --fases deck,masts`.
2. [~] **Voo (shmup)**: (arte e hitbox FEITOS; falta só mais tempo de voo no trailer 1, item 11) melhorar animação da bola de fogo e da bola de mel, corrigir hitbox do projétil, e dar mais
   segundos de voo no trailer 1.
3. [x] **Empório** (interior em pixel art em src/ui/shopart.ts; Mercador = ladrão atrás do balcão, escreve na lousa; ovelha dorme no balcão): ovelha e casa flutuam; redesenhar a loja no estilo Cuphead (balcão, vendedor, cenário fechado).
   O vendedor passa a ser o **ladrão** (mercador estilo Resident Evil 4).
4. [x] **Sobreposição de texto**: balão de fala sobre a intro da fase (feito: `beatBusyUntil` em GameScene após o
   banner; dica do shmup atrasada). Falta: intro em 2 linhas crescendo por cima do título (`UIScene.bannerFace`),
   frase do Xamã no resgate cortada na borda (`REVIVE_LINES`, GameScene ~2117), aviso de maré/lava no mesmo lugar
   do balão de Ossian.
5. [x] **Fundos**: minas (cavein) refeitas no estilo do jogo com poste de luz (feito: `backdropart.ts`), árvores do
   pântano (lilypads) e torres do cloudcastle não flutuam mais (feito: `backdrop.ts` + `areaBackdrop` em level.ts).
   Falta: castelos do santuário translúcidos, velas do horizonte chapadas, vitórias-régias ~20px acima da água,
   nuvem do cloudcastle com triângulos que parecem espinhos. Recapturar para confirmar.
6. [x] **Criaturas pouco usadas** (MORE_BEASTS em level.ts, ~60 aparições; ilhotas de 2 tiles aceitas): tartaruga, cobra, urso, peixe-bomba e ladrão quase não aparecem (1 vez por fase).
   Inserir mais (NEW_BEASTS / placeBeasts em level.ts ~3170). A tartaruga do lilypads nunca nasce (placeBeasts exige
   segmento de 3+ tiles).
7. [x] **Ladrão-mercador como boss** (src/game/merchantboss.ts; arena final de 'treasury' no modo história, 30 de vida, 6 ataques): em algum momento do jogo o jogador precisa derrotar o mercador; boss difícil,
   mas do tamanho do Ossian.
8. [x] **Sistema multiagentes de validação** (7 agentes: cenário, personagens, interface, narrativa, level design,
   direção de arte, coordenador). Rodado em 12 fases. Ver plano de correção no RELATORIO.
9. [x] **Editor de fases em camadas, WYSIWYG** (FEITO: camadas com olho e cadeado, camada Fundo arrastavel gravada em def.backdrop, botao Previa do jogo (P) que fotografa cada cenario no jogo real) (`src/editor/editor.ts`): camada "Fundo" com os itens de
   `backdropOf` arrastáveis (`worldXOf`/`screenXOf` de backdrop.ts), salvando em `def.backdrop`; prévia com
   imagem real do jogo por tela por baixo da camada de edição.
10. [x] **Steamworks** (FEITO: ponte nativa C++ com SDK 1.65 em desktop/native, compilada e testada no Linux sem cliente Steam; Steam Cloud no preload; Rich Presence; steamworks.js como reserva. Falta só compilar no Windows/macOS, o que exige Build Tools/Xcode no computador do usuário): integrar o SDK. Plano: casca Electron + `steamworks.js` (traz as bibliotecas
    redistribuíveis; perguntar ao usuário antes de instalar), App ID 480 para teste e configurável, conquistas de
    `src/game/achievements.ts`, Steam Cloud para saves, overlay, rich presence. O zip do SDK enviado pelo usuário
    (`steamworks_sdk_165.zip`) **não está no repositório**; se precisar dele, peça ao usuário para reenviar.
11. [x] **Regravar trailers** (feito: trailer v4 e trailer 2 regravados, com Oficina e Mercador; ver skullshift/marketing/README.md): trailer 1 (trocar a cena do navio no segundo 3 por outra fase, mais tempo de voo,
    **muito mais foco nas transformações**: bola de espinhos hightide c3/c4, asas + aranha cloudcastle c4/c5,
    morcego skyroute, cogumelo mushrooms c2); trailer 2 sem sobreposição de texto. Ferramentas em
    `skullshift/marketing/tools` (`rec.cjs`, `clips.cjs`, `clips2.cjs`, `audio3.cjs`, `trailer2.py`). PT e EN.
    Revisar 1 quadro por segundo. Commitar só os `_leve` + código.
12. [x] Documentar o novo código no `skullshift/HANDOFF.md`.

Ordem sugerida: 1, 4, 5, 2, 6, 3, 7, 9, 10, 11, 12.

- [x] Barreira das fases "limpe a área": coluna de tochas trocada por portão de paliçada (makeLockGate em backdropart.ts), pedido do usuário.
- [x] Editor no estilo PhotoCraft (pedido do usuario, repo storytold/photocraft): menus, barra de opcoes, ferramentas na vertical, aba do documento, paineis Propriedades e Camadas, barra de status.
- [x] Oficina de fases (modo estilo construtor de fases): src/maker/store.ts (lista no localStorage), src/maker/slot.ts (slot de runtime MAKER_SLOT), src/scenes/MakerScene.ts (hub DOM), editor com opts {maker}. Compartilhar exige vencer a fase (prova de conclusao).
- [x] Antes de regravar os trailers: rodar a validacao multiagente (skill validar-fases) nas 30 fases dos trailers (lista em clips.cjs/clips2.cjs + treasury) e corrigir os achados bloqueantes. Relatorio em skullshift/validacao/RELATORIO.md (fora do git). Os 92 problemas foram corrigidos (commits d177923 a 6f5f2fe e o do capturador); recaptura em ingles conferida.
- [x] Bandeira pirata dos mastros presa num mastaréu; plataformas flutuantes viraram tablados de madeira com esteios (woodFloat em level.ts, makeFloatPlank em backdropart.ts). Regra: nunca desenhar chão de terra flutuando.

- [x] Musica de todas as fases refeita com partituras escritas (so ocarina e violao; `src/game/themes/`, guia em
  `skullshift/docs/musica/GUIA.md`). Medida por script; falta o dono ouvir e dizer o que ajustar.
- [x] Voo refeito: Ossian montado, tiro sem mordida, Rei das Abelhas novo (sem coroa), roteiro e cenario por fase
  (ver "Voo refeito" no HANDOFF.md).

## Continuação automática

Uma tarefa agendada abre uma sessão nova a cada 5 horas com a instrução de ler este arquivo e continuar.
Se o último commit da branch tiver menos de 90 minutos, outra sessão provavelmente está trabalhando: não faça nada.
Quando todos os itens estiverem [x], escreva "TUDO CONCLUIDO" no topo deste arquivo; as próximas execuções param.
- [ ] Oficina: sistema multiagente `evoluir-oficina` (skill em .claude/skills, 7 agentes oficina-* em .claude/agents, backlog em skullshift/docs/oficina/REFERENCIAS.md). Rodar as ondas 1 a 4 e marcar o estado de cada item no backlog.

