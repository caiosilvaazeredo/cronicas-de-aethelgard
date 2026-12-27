# Skullshift — Modo Coop: "O Elo Partido" (GDD-COOP)

Documento do diretor do modo coop (dezembro de 2026). Todos os agentes `coop-*` seguem este texto; quando algo
aqui conflitar com o GDD principal (`docs/qualidade/GDD.md`), vale este documento **só dentro do modo coop**. O modo
história não muda de comportamento.

## 1. Conceito em uma frase

Dois lacaios de reinos rivais — **Pico**, um goblin batedor de lança, e **Bolota**, uma gnoma de funda — acham, na
mesma noite em que a caveira acorda, um **elo de corrente que caiu do céu**, e precisam atravessar juntos as terras
entre os dois reinos para devolvê-lo, passando um para o outro as formas dos bichos que derrotam.

## 2. Fantasia de jogador

"Eu e meu amigo somos dois zé-ninguém de lados opostos que só chegam lá porque um segura a barra do outro."
Não é ser herói: é ser **dupla**. Um abre, o outro passa; um cai, o outro levanta.

## 3. Cânone e história paralela (regras para o roteirista)

- **Quando**: começa na noite do prólogo (a caveira acorda nas Ilhas da Maré) e corre em paralelo aos dois primeiros
  mundos. **Onde**: a fronteira entre o reino dos goblins e o dos gnomos (terra que o jogo principal não mostra).
- **O elo** é, sem que ninguém diga, um pedaço das correntes que partem no mapa do mundo quando um rei cai. A dupla
  não sabe o que é; o jogador do modo história vai reconhecer. **Nunca** dizer que os reis são selos.
- **Xamã Hex**: não fala com a dupla. Aparece só de longe, uma vez, como figura roxa no horizonte, ao lado de uma
  caveira pequena (Ossian). Ossian não fala no coop. Os dois de Pico e Bolota conversam entre si (permitido aqui).
- **Proibido**: personagens do jogo principal mudarem de destino, memórias de Ossian, a Vila/a ponte das memórias,
  os finais. Arte só de Tiny Swords (recolor/variação de `goblin` e `gnome`), nunca de outros jogos.
- Tom: P4 (mistério gentil) + P5 (pequeno e caloroso), com mais humor — a briga dos dois é o charme.

## 4. Pilares do coop

| Pilar | O que significa | Como se testa |
|---|---|---|
| **C1. Um precisa do outro** | Cada fase tem pontos que só a dupla passa (botão duplo, um segura a porta, um é degrau). | Robô sozinho não termina nenhuma fase; dupla forte+fraca termina todas. |
| **C2. A forma passa de mão** | A forma derrotada não é de quem pegou: é da dupla. Passar a forma é a mecânica central. | Toda fase tem um trecho em que a forma precisa estar com o jogador "do outro lado". |
| **C3. Cair junto, levantar junto** | Vidas da dupla, reanimar o parceiro. Errar custa, mas não expulsa ninguém. | Jogador fraco nunca fica >10 s sem jogar; nenhum "game over" por culpa só de um sem chance de ajuda. |
| **C4. Sem carona e sem trava** | O forte não arrasta o fraco à força nem o fraco trava o forte. Alternativas mais lentas em todo ponto de dupla. | Robô fraco + robô forte: diferença de mortes aceitável, sem bloqueio. |
| **C5. Mesmo mundo, outro olhar** | Arte, música e regras do Skullshift; a história só vê de lado o que Ossian vive. | Revisor: nada contradiz `lore.ts`/`beats.ts`; nada de arte fora do estilo. |

## 5. O que muda em relação ao jogo principal

| Jogo principal | Coop |
|---|---|
| 1 jogador, a caveira vira o inimigo. | 2 jogadores, Pico e Bolota (formas-base fixas, golpes complementares: lança curta x bolota à distância). |
| Item de forma é de quem pega. | **Passe de forma** (mecânica nova central): botão RESERVA arremessa a forma atual ao parceiro em arco; quem passa volta à forma-base; quem recebe vira a forma. Sem caixa de reserva no coop (a tecla é o passe). |
| Vidas por jogador (Fácil 10/Padrão 6/Difícil 3). | **Vidas da dupla**: Fácil 12, Padrão 8, Difícil 4. Morrer deixa um **osso-balão**; o parceiro segura ATAQUE perto dele por 1 s e o reanima (sem gastar vida). Vida só é gasta se os dois caem ou se o balão some (8 s). |
| Câmera presa ao cenário, avança com o jogador. | Câmera do cenário inteiro (deitado já mostra tudo). Avança quando os dois chegam à borda; se só um chegou, o outro é puxado depois de 4 s (com aviso). |
| Pulo duplo. | Mantido, mais **degrau**: pular na cabeça do parceiro dá um pulo extra (×1,1). |
| Chefe enfrenta um. | Chefe com defesa de frente (meia-lua): um prende a atenção (contra-golpe), o outro bate nas costas. |

Números são sugestões do diretor; o `coop-mecanicas` fecha os valores em `MECANICAS.md`.

## 6. Laços

- **Momento (segundos)**: correr, golpear, passar a forma em arco, ser degrau, contra-golpe para o parceiro bater.
- **Fase (1–3 min)**: 4–5 cenários; ensina → testa → torce → conclui um uso de dupla; falas curtas da dupla;
  presentes que só a dupla alcança.
- **Campanha v1 (~15 min)**: 3 fases + chefe → cena final com o gancho.
- **Social**: conversa dos jogadores no sofá ("passa a aranha!"); online amigável com o mesmo código de sala.

## 7. Escopo da primeira versão jogável (v1)

1. **Três fases + arena do chefe** (`coop_1`..`coop_3`, `coop_boss`), só com peças e mecanismos que já existem
   (`puzzle.ts`: chave e porta, molas, blocos, portões, placas; `sea.ts`: caixotes, maré; `field.ts`).
   - `coop_1` A Toca da Fronteira: ensina passe de forma, degrau e reanimar.
   - `coop_2` O Vau da Maré: caixotes e portão que um segura enquanto o outro passa; torção com a maré.
   - `coop_3` A Mata das Teias: a forma aranha tem que mudar de lado várias vezes (passe sob pressão).
   - `coop_boss` **Troll do Vau** (`troll_swamp`, base de `boss.ts`): defende a frente; 3 partes da barra.
2. **Uma mecânica nova central**: passe de forma. Infra de dupla (vidas da dupla, osso-balão, degrau, câmera) é
   necessária mas não conta como mecânica de vitrine.
3. **Local** primeiro (teclado dividido `kb-left`/`kb-right`, dois controles, teclado + controle, CPU parceira
   simples só para testes). **Online amigável** pelo lockstep existente: entra na v1 se o arquiteto mostrar que
   `NetSession`/sala aceitam `mode: 'coop'` sem mudar o versus; senão fica para a v1.1, mas o código já nasce
   determinístico.
4. **Entrada no menu**: item novo `COOP  ·  2 jogadores` logo abaixo de VERSUS → tela da dupla (quem é Pico,
   quem é Bolota, dispositivos, dificuldade) → mapa simples das 4 fases (faixa como a `MapScene`) → fase.
5. Save próprio (`progress.ts`, chave do coop: fases concluídas, dificuldade), sem mexer nos 3 slots da história.
6. Celular: deitado com dois controles/toque dividido; em pé mostra o cenário inteiro (como o online).
7. Textos em PT-BR por `tr()`, traduzidos nos 11 idiomas no fechamento.

**Fica para depois**: mais mundos da fronteira, ataques combinados (um lança, o outro rebate), corda/elo de
distância, divisão de ouro e Empório do coop, 3–4 jogadores, coop nas fases da Oficina, conquistas do coop,
continuação da história até o Santuário.

## 8. Estéticas MDA alvo (ordem)

1. **Companheirismo** (tudo nasce de dois juntos). 2. **Desafio** (de dupla: tempo do passe, degrau, contra).
3. **Narrativa** (a briga e a amizade de Pico e Bolota; o elo misterioso). 4. **Descoberta** (formas em dupla
abrem usos que sozinho não existem). 5. **Fantasia**. Sensação (juice) sustenta, sem esconder de quem é cada coisa:
P1 azul `0x2f86e0`, P2 vermelho `0xe5463a` (`PLAYER_TINT`), marcador sobre a cabeça sempre visível.

## 9. Local x online (determinismo)

O versus já roda por lockstep (`src/net/lockstep.ts`, `session.ts`): os dois aparelhos simulam a mesma coisa com os
mesmos comandos. Por isso **toda regra do coop** vale no quadro fixo da simulação, sem `Math.random`, sem
`Date.now()`, sem depender de FPS ou do tamanho da tela; sorteios pelo `rng` do jogo; timers em quadros/ms da
simulação. As regras puras ficam em `src/game/coop.ts` com testes Vitest (dá para testar o determinismo rodando duas
simulações iguais). O resumo de estado (`hash.ts`) inclui o estado do coop.

## 10. Viabilidade (o que o código já tem)

- `GameScene` já cria 2 jogadores com `devices` (`addPlayer`, `PlayerController`/`CpuController`), cores de
  jogador (`ui/devices.ts`), câmera com segunda vista para tela dividida e `nearestPlayer` para a IA mirar em quem
  estiver perto — a IA já serve para dois alvos.
- Risco principal: o modo história usa `this.players[0]` ~60 vezes (falas, itens, metas, reserva, chefes). O
  arquiteto define um `mode: 'coop'` que reusa o caminho da história e troca esses pontos por "um dos jogadores"
  ou "os dois" só quando `mode === 'coop'`, sem alterar o caminho de `story`.
- Chefe: `boss.ts` e a defesa de frente (`guard_arc`) já existem; o troll já tem animação de morte.

## 11. Quem faz o quê (10 agentes, arquivos exclusivos)

Ninguém edita arquivo de outro; pedido de mudança vai ao dono por meio do orquestrador.

| Agente | Entrega | Arquivos exclusivos |
|---|---|---|
| `coop-diretor` | Visão, pilares, escopo, decisões de conflito | `docs/coop/GDD-COOP.md` |
| `coop-roteirista` | História paralela, falas da dupla e do chefe | `docs/coop/HISTORIA.md`, `src/data/coop.ts` |
| `coop-mecanicas` | Regras novas com números (passe, vidas, degrau, câmera, chefe) | `docs/coop/MECANICAS.md` |
| `coop-level-designer` | 3 fases + arena | `docs/coop/FASES.md`, `src/game/coopLevels.ts` |
| `coop-arquiteto` | Contrato técnico, tipos, esqueleto, divisão fina de arquivos | `docs/coop/ARQUITETURA.md`, tipos/esqueleto que criar (ex.: `src/game/coop.types.ts`) |
| `coop-programador-jogo` | Regras e partida | `src/game/coop.ts`, `src/game/coop.test.ts`, `src/game/coopboss.ts`, trechos `mode === 'coop'` de `src/scenes/GameScene.ts`, chave coop em `src/game/progress.ts`, `src/net/*` se o online entrar |
| `coop-programador-ui` | Menu, tela da dupla, mapa, HUD, telas de história/fim | `src/scenes/CoopScene.ts` (nova), item no `src/scenes/MenuScene.ts`, HUD da dupla em `src/game/Hud.ts`/`src/scenes/UIScene.ts` (só blocos do coop) |
| `coop-artista` | Pico e Bolota (recolor), marcadores P1/P2, osso-balão, peças novas | `src/game/coopart.ts` |
| `coop-testador` | Robôs em dupla, e2e, capturas, métricas | `scripts/coop/*`, `validacao/coop/`, `docs/coop/TESTES.md` |
| `coop-revisor` | APROVADO ou DEVOLVER | `docs/coop/REVISAO.md` |

Se o arquiteto precisar redistribuir arquivos, `ARQUITETURA.md` prevalece sobre esta tabela para a divisão de
arquivos (não para escopo ou pilares).

## 12. Critério de pronto da v1

- Dupla humana (ou dois robôs, forte+fraco) conclui `coop_1`..`coop_boss` sem travar; nenhum robô sozinho conclui.
- Cada fase tem pelo menos um passe de forma obrigatório e um ponto de dupla com alternativa lenta.
- Zero mudança de comportamento no modo história e no versus (testes existentes verdes, varredura de fases ok).
- Simulação do coop determinística (teste de duas simulações iguais com os mesmos comandos).
- Revisor: APROVADO.
