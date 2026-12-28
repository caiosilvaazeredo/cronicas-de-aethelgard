# Skullshift — Documento de Design do Jogo (GDD)

Versão de referência para testes e melhorias (dezembro de 2026). O que está aqui foi tirado do jogo como ele
existe hoje (código, `HANDOFF.md`, lore em `src/data/lore.ts`). Quando o jogo e o GDD divergirem, o
coordenador de qualidade decide: ou o jogo volta ao GDD, ou o GDD é atualizado com o motivo.

## 1. Visão em uma frase

Um plataforma 2D de ação em pixel art em que uma caveira esquecida, Ossian, **vira o inimigo que derrota**
(pega o item dele e ganha o corpo e o golpe), atravessando nove mundos guardados por reis que são, sem que
ela saiba, os selos da prisão do Xamã que a guia.

## 2. Pilares (o que nunca pode se perder)

| Pilar | O que significa no jogo | Como se testa |
|---|---|---|
| **P1. Virar o inimigo** | Cada criatura derrotada é uma ferramenta nova. A forma certa abre o caminho. | Toda fase com item tem um uso claro para a forma; nenhuma forma é inútil. |
| **P2. Ler e reagir** | Golpes avisados, meia-lua de defesa, contra-ataque no tempo certo. Morrer é culpa do jogador. | Toda ameaça tem aviso (pose, som, brilho) antes do dano. |
| **P3. Cada mundo, uma regra** | Maré, manada, lava, teias, vento, escuridão: um mecanismo novo por mundo, ensinado e depois torcido. | Ensinar → testar → torcer → concluir (kishōtenketsu) dentro de cada fase. |
| **P4. Mistério gentil** | A história é contada por pistas, não por textos longos. O Xamã é amigo… e não é. | Falas curtas, nunca por cima de outra; pistas visuais no mapa. |
| **P5. Pequeno e caloroso** | Estética Tiny Swords, música de flauta, violão e harpa, humor leve. | Consistência de paleta, contorno, escala; nenhum elemento "de outro jogo". |

## 3. Público e plataforma

- Jogadores de plataforma 2D (10+ anos), sessões curtas (fases de 1–3 min) e longas (mundos, versus).
- Computador (teclado/controle), celular (toque, em pé e deitado), Steam. 11 idiomas.
- Três dificuldades (Fácil 10 vidas, Padrão 6, Difícil 3) Fácil e Padrão: perigos do mar ferem; Difícil: matam (R4-02, só na história).

## 4. Laços de jogo

- **Momento a momento (segundos)**: correr, pular (pulo duplo), golpear, defender com a meia-lua,
  contra-atacar (janela de 170 ms), pegar item → transformar, usar o golpe da forma.
- **Fase (minutos)**: atravessar 5 cenários com o mecanismo do mundo; presentes escondidos; placa que ensina;
  falas curtas; chegada na nuvem do Xamã.
- **Mundo (dezenas de minutos)**: 10 fases + área bônus + rei (luta em 3 partes) → memória recuperada.
- **Meta (horas)**: ouro → Empório (aprimoramentos), XP e nível, Vila dos Ossos (dungeons), provas de domínio,
  conquistas, Diário, final com escolha.
- **Social**: Versus 1x1 local e online (itens, eventos, ajudantes), Oficina de fases (criar, provar, compartilhar,
  mundos do criador, desafio sem fim).

## 5. Sistemas

| Sistema | Onde | Regras-chave |
|---|---|---|
| Lutador | `src/game/Fighter.ts` | Pulo `JUMP_V`, pulo duplo ×0,88, pique ×1,6, investida 900 px/s por 200 ms, contra 170 ms. |
| Formas (11) | `src/game/characters.ts` | gnoll (osso), tubarão (arpão), goblin (lança), lagarto (crista), aranha (teia), morcego (asa), goblin-tocha (tocha), abelha (mel), diabrete (brasa), gnomo (bolota), minotauro (chifre). |
| Reserva | `GameScene.reserves` | Guarda uma forma; agachar + pegar guarda; ao renascer cai sozinha. |
| Inimigos | `ai.ts`, `variants.ts` | ~30 variantes por mundo (paleta, elite com armadura, acessórios, habilidades). |
| Mecanismos | `sea.ts`, `field.ts`, `puzzle.ts`, `haunt` | maré, caixotes, tábuas, manada, gêiseres, cogumelos, vento, escuridão, chave e porta. |
| Chefes | `boss.ts`, `kings.ts`, `sharkking.ts`, `gnollking.ts`, `princes.ts`, `shamanboss.ts` | Entrada, barra em 3 partes, padrões com aviso, fala do Xamã de longe. |
| Voo | `shmup.ts` | Montaria do acordo (morcego ou abelha), tiro contínuo, grito/ferrão. |
| Economia | `progress.ts`, `ShopScene.ts` | Ouro por inimigo e presente; Empório do Mercador; XP por fase. |
| História | `lore.ts`, `beats.ts`, `MemoryScene`, `StoryScene` | Falas por cenário, lampejos de memória, revelação e dois finais. |
| Oficina | `src/editor/`, `src/maker/`, `MakerScene` | Editor em camadas, condições, prova de conclusão, mundos, código SKS1. |

## 6. Estética (MDA: o que o jogador deve sentir)

Ordem de prioridade das estéticas (as "8 formas de diversão" de Hunicke, LeBlanc e Zubek):

1. **Desafio** (dominar o movimento, o contra e os chefes).
2. **Descoberta** (cada mundo e cada forma muda o que é possível).
3. **Fantasia** (ser a caveira que vira monstro).
4. **Narrativa** (o mistério do Xamã e das memórias).
5. **Expressão** (Oficina) e **Companheirismo** (Versus).
6. Sensação (juice: tremidas, faíscas, música que respira) sustenta tudo, sem atrapalhar a leitura.

## 7. Curva de dificuldade desejada

- Mundo 1–2: ensino (mortes por fase no robô cauteloso ≤ 2).
- Mundos 3–7 em qualquer ordem: cada um sozinho é justo; picos só no rei.
- Reino das Asas e Santuário: domínio (combinar formas, contra, voo).
- Nenhuma fase "trava" o robô explorador sem saída (bloqueio = defeito de alcance).

## 8. Fora do escopo

Servidor próprio (a Oficina e o online são sem servidor), compras dentro do jogo, geração procedural das fases
da campanha.
