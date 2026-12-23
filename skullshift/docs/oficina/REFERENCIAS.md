# Oficina de fases: auditoria de Super Mario Maker 2 e LittleBigPlanet

Este documento é a fonte do sistema multiagente `evoluir-oficina` (ver
`.claude/skills/evoluir-oficina/SKILL.md`). Ele diz o que cada jogo faz bem, o que a Oficina do
Skullshift já tem, o que falta e em que ordem fazer. Os agentes atualizam a coluna **Estado** do
backlog (seção 4) ao terminar cada item.

## 1. O que cada jogo faz bem (e por que importa)

### Super Mario Maker 2 (SMM2): criar rápido, testar na hora, compartilhar com confiança

| Força | Por que funciona | Vale para o Skullshift? |
|---|---|---|
| Paleta por roda, peças comuns à mão | quase nada fica a mais de 2 cliques | sim: atalhos e "recentes" na paleta |
| Testar na hora, com o rastro do último teste | o ciclo editar → jogar → editar dura segundos | sim: já temos "Testar daqui"; falta o rastro |
| Combinações (asas em inimigo, inimigo dentro de bloco) | poucas peças, muitas ideias | sim, só com o que o jogo já sabe fazer (variantes, itens) |
| Condições de vitória ("vença sem pular", "derrote 5") | uma fase vira um desafio novo | sim: encaixa no `clearToAdvance` e nas mortes já contadas |
| Limite de tempo | dá ritmo e mede o speedrun | sim |
| Liga/desliga (ON/OFF) | lógica simples que vira quebra-cabeça | já existe: blocos de cor + alavanca (`puzzle.color`) |
| Subárea | a fase "respira" (cano para outro lugar) | parcial: portas da casa assombrada levam a outro ponto |
| Rolagem automática | fase de fuga | já existe na Fuga da Forja (`chase`) e no voo (`shmup`) |
| Prova de conclusão (Clear Check) | ninguém publica fase impossível | **já existe**: `cleared` no `store.ts` |
| Código curto, nome, descrição, etiquetas | achar e passar adiante | parcial: código `SKS1-` longo; sem descrição nem etiquetas |
| Taxa de vitória, recorde, primeira vitória | a fase tem história | parcial: jogadas, vitórias e melhor tempo locais |
| Desafio infinito com vidas | consome fases dos outros sem escolher | não existe; dá para fazer com as baixadas |
| Mundos (8 mundos × 5 fases) | campanha feita por jogador | não existe; dá para fazer com uma lista de uids |
| Fantasma do melhor tempo | corrida contra si mesmo | não existe; o jogo já grava replays curtos (cuidado com o tamanho) |

### LittleBigPlanet (LBP): liberdade de forma, lógica e personalidade

| Força | Por que funciona | Vale para o Skullshift? |
|---|---|---|
| Material livre, com física | cada criador tem estilo próprio | pouco: o jogo é de grade (tiles). Usar "pincel de chão" e alturas |
| Camadas de profundidade | cenário com frente e fundo | **já existe**: fundo editável (`backdrop`) e camada de fundo dos prédios |
| Adesivos, luz e música por fase | personalidade sem programar | parcial: tema, tiles, céu; falta escolher a música e um filtro de luz |
| Objetos salvos (bolsa de criações) | reaproveitar um trecho bom | parcial: copiar/colar entre fases; falta "guardar trecho" |
| Lógica: sensor, porta lógica, contador, temporizador | fases que reagem ao jogador | pouco: alavancas, portas e chaves. Um "gatilho de área" que dispara ação cobre a maior parte |
| Pontos de controle com vidas | fase longa sem frustração | **já existe**: checkpoints por cenário |
| Placar e prêmios no fim | motivo para rejogar | parcial: tempo e mortes na vitória |
| Atualizar depois de publicar | o criador melhora a fase | sim: o código novo substitui o antigo (manter o uid) |
| Sem Clear Check | mais liberdade, mais fase quebrada | **não**: manter a prova do SMM2 |
| Corações e avaliação | curadoria pela comunidade | só local por enquanto (sem servidor): "favoritar" e nota própria |
| Criar junto, online | criação social | fora de escopo (sem servidor) |

## 2. O que a Oficina já tem

- Hub com "Minhas fases" e "Baixadas" (`src/scenes/MakerScene.ts`), até 60 fases no navegador.
- Estilos para começar (`MAKER_STYLES` em `src/maker/store.ts`).
- Editor completo (`src/editor/`): paleta, pincel, borracha, seleção em caixa, copiar/colar,
  desfazer, cenários (inserir, duplicar, trocar), propriedades, verificação de alcance, minimapa,
  testar daqui/do início, fundo editável, código `SKS1-`.
- Prova de conclusão para compartilhar; melhor tempo, jogadas e vitórias.

## 3. Limites que todo item respeita

1. **Sem servidor.** Tudo fica no navegador (`localStorage`) ou passa por código/arquivo. Nada de
   "mundo online", curtidas globais nem multiplayer em rede (o Versus local já existe).
2. **Só o que o motor já sabe fazer**, com peças do próprio jogo. Arte nova em pixel art no
   código (`Px`), nunca sprites de outro jogo. Não copiar nomes, ícones ou peças de Mario/LBP.
3. **Código curto**: o `Editable` cresce pouco; campos novos são opcionais e o `saneEditable`
   (`src/editor/sane.ts`) limpa o que vier de fora.
4. **Textos** do jogo em PT-BR com as 11 traduções (`scripts/i18n/retext.py`). O editor é
   ferramenta e fica em português.
5. **Testes**: `npx tsc --noEmit` e `npx vitest run` passando antes de cada commit; lógica nova em
   módulo puro com teste.

## 4. Backlog priorizado

Prioridade: **P1** = muda a experiência, custo baixo/médio; **P2** = bom, custo médio; **P3** = depois.
Dono = agente responsável pela implementação. Estado: `a fazer`, `em andamento`, `feito (commit)`.

| # | Item | Inspiração | Prioridade | Dono | Estado |
|---|---|---|---|---|---|
| 1 | Condições de vitória opcionais: sem morrer, sem pular, derrotar N, pegar N moedas, tempo limite | SMM2 | P1 | oficina-jogo | feito (onda 1) |
| 2 | Descrição (até 140 letras) e até 2 etiquetas por fase; filtro por etiqueta no hub | SMM2/LBP | P1 | oficina-hub | feito (onda 1) |
| 3 | Código curto de 9 caracteres para fases guardadas no navegador (o longo continua para levar a outro computador) | SMM2 | P2 | oficina-hub | feito (onda 3) |
| 4 | Rastro do último teste no editor (linha pontilhada por onde o herói passou e onde morreu) | SMM2 | P1 | oficina-editor | feito (onda 2) |
| 5 | Desafio sem fim: fases baixadas em sequência, com vidas, recorde de fases vencidas | SMM2 | P1 | oficina-hub | feito (onda 2) |
| 6 | Mundos do criador: até 4 mundos × 5 fases, mapa simples com as fases em ordem | SMM2 | P2 | oficina-hub | feito (onda 3) |
| 7 | Estatísticas por fase: taxa de vitória, recorde, mortes por cenário (onde o jogador mais morre) | SMM2 | P1 | oficina-jogo | feito (onda 1) |
| 8 | Música e luz por fase (escolher a trilha de uma área, filtro dia/entardecer/noite) | LBP | P2 | oficina-editor | feito (onda 3) |
| 9 | Bolsa de trechos: guardar um trecho selecionado e colar em qualquer fase | LBP | P2 | oficina-editor | feito (onda 3) |
| 10 | Gatilho de área: ao entrar, abre porta / liga ponte / solta inimigos / mostra placa | LBP | P2 | oficina-jogo | feito (onda 3) |
| 11 | Peças recentes e favoritas no topo da paleta; atalhos 1–9 | SMM2 | P1 | oficina-editor | feito (onda 1) |
| 12 | Combinações: inimigo com asas (voa), inimigo carregando item, baú que solta inimigo | SMM2 | P3 | oficina-jogo | feito (onda 4) |
| 13 | Fantasma do melhor tempo (posições a cada 100 ms, comprimidas) | SMM2 | P3 | oficina-jogo | feito (onda 4) |
| 14 | Favoritar e dar nota (1–3 caveiras) às baixadas; ordenar por nota | LBP | P2 | oficina-hub | feito (onda 2) |
| 15 | Atualizar fase compartilhada mantendo o uid (a baixada antiga é substituída, com aviso) | LBP | P2 | oficina-hub | feito (onda 2) |
| 16 | Prova de conclusão também com a condição de vitória cumprida | SMM2 | P1 | oficina-jogo | feito (onda 1) |

Ordem das ondas (o orquestrador segue): **onda 1** = 1, 16, 2, 11, 7; **onda 2** = 4, 5, 14, 15;
**onda 3** = 3, 6, 8, 9, 10; **onda 4** = 12, 13.

## 5. Critérios de pronto (cada item)

- Funciona na Oficina de ponta a ponta (criar → testar → vencer → compartilhar → baixar → jogar).
- Código que vem de fora com o campo novo malformado não quebra o jogo (`saneEditable` testado).
- Fases antigas (sem o campo) continuam iguais.
- Teste unitário da lógica nova; `tsc` e `vitest` passando.
- Capturas do hub/editor/jogo conferidas pelo `oficina-revisor` (1280×720 e 1080×1920 em pé).
