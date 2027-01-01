# Verificação da rodada 1: DEVOLVER

Versão: commit 58b8066, em http://127.0.0.1:5191. "Antes" é o commit anterior a b1fc602, servido à parte.
Os caminhos funcionam, os saves estão seguros e as telas estão mais claras e bonitas. Dois pontos ficaram piores que antes e
contrariam os critérios. Por isso volta.

## Impede publicar

### 1. Letra dos botões de toque em como jogar (ent-kit: `src/ui/inputart.ts`; conferir com ent-explicacoes)
O nome dentro dos botões redondos (PULA, PEGA) encolhe para caber e encosta na borda do círculo. É a informação principal da
primeira tela de quem joga no celular. O mínimo é 11 px; abaixo de 9 é grave.

| Celular pequeno em pé | Antes | Depois |
|---|---|---|
| pt-BR | sem achado | 9,5 |
| alemão, SPRUNG | 10,3 | 7,6 |
| russo, ВЗЯТЬ | 10,4 | 7,6 |
| japonês, ジャンプ | 9,0 | 6,6 |

Também graves: francês 7,9 e turco 8,7 no celular pequeno; no dobrável em pé, japonês 7,1, alemão 8,1, russo 8,2, francês 8,5.
No celular comum em pé o japonês fica em 8,1. Sobra espaço no cartão: botão maior ou nome fora do círculo.
**Aceite:** nenhuma letra abaixo de 11 px em `comojogar_toque`, nos aparelhos de toque e em todos os idiomas, sem encostar na borda.

### 2. Telas mais pesadas no celular (ent-kit: `src/ui/card.ts` e demais peças desenhadas com `Graphics`)
O critério diz "nenhuma tela mais pesada que hoje no celular" e "textura desenhada uma vez e guardada". Tempo mediano de CPU por
quadro, 390x844, processador 4x mais lento, duas passadas de cada versão com resultado quase igual:

| Tela | Antes (ms) | Depois (ms) |
|---|---|---|
| Título | 16 | 17–18 |
| Modos | 6 | 23–24 |
| Saves | 23–24 | 25 |
| Controle, 1 jogador | 18 | 17 |
| Controle, 2 jogadores | 21–22 | 41–42 |
| Como jogar | 16–17 | 22 |
| Poderes | 30 | 41–42 |

Escondendo os objetos `Graphics`, todas caem para 2–3 ms: o custo está neles (versus: 18 antes, 43 agora; modos: 3 e 33).
Provável causa: cada cartão refaz os cantos redondos a cada quadro. Guardar o desenho em textura deve resolver sem mudar o visual.
**Aceite:** nenhuma tela acima do antes na mesma medida. As texturas não vazam: em 4 visitas a 8 telas, a memória ficou estável.

## Consertar junto (não impede sozinho)
- **ent-controles, `ControlsScene`:** no versus com dois controles, desligar e religar o do jogador 2 faz ele tomar o lugar do
  jogador 1. Sugestão: em `padsChanged`, deixar ativo o lugar de quem desligou.
- **ent-controles, `LoadoutScene`:** com teclado (jogador 1) e controle (jogador 2), o controle move o cursor e marca os poderes do
  jogador 1. Já era assim.

## Melhorias
- **ent-controles:** "Gestos usam a tela toda" fica em 8,9 px (alemão, francês, russo) no celular pequeno deitado; "Cambalhota e
  Parada de Mão" fica em 8,5 px nos poderes, em pé. O ícone de GESTOS no botão CONTROLES é muito pequeno deitado.
- **ent-menu:** РЕДАКТОР fica em 8,6 px nos modos, deitado. A data do save é sempre dd/mm/aaaa (já era).
- **ent-explicacoes:** a placa da fase 1 encosta no item e a da Vila cobre parte da árvore. ANDAR e ATACAR têm um vazio embaixo.
- **coordenador, `config.ts`:** digitar o nome no celular faz a tela mostrar opções de teclado e mouse (`hasKeyboard` já existia).
- **coordenador, `controls.ts` (`PICK_LABEL`):** o aviso azul sobre o item mostra PEGA e SEGURE em português nos outros idiomas
  (visto em japonês, russo e turco; o arquivo não mudou nesta rodada).

## Item por item

| Item | Resultado |
|---|---|
| E1 Ilha | Passa. Céu igual, nada atrás das letras |
| E2 Cartão, foco, rodapé | Funciona; devolve pelo peso (ponto 2) |
| E3 Ícones | Passa nas telas vistas |
| E4 Aparelho e tecla | Devolve pela letra (ponto 1). Tecla trocada aparece; texturas estáveis |
| E5 Aparelho em uso | Passa nos testes e percursos |
| E6 Título | Passa. Um botão amarelo, ovelha, segredo dos créditos, `?editor`, convite e link de fase. Instalar: não testado |
| E7 Modos | Visual e caminhos passam. As 63 colisões de antes são 0 |
| E8 Saves | Passa. Save antigo intacto byte a byte, apagar seguro |
| E9 Controle, 1 jogador | Passa |
| E10 Controle, 2 jogadores | Passa, menos religar o controle do jogador 2 |
| E11 Fase nos poderes | Passa. A fase escolhida abre e VOLTAR guarda dupla e fase |
| E12 Como jogar | Conteúdo e cenas passam; devolve pela letra no toque |
| E13 Placas | Textos cabem e batem com o código; ressalva da placa sobre o item |
| E14 Dicas | Passa nos testes |

## O que rodou
- `tsc --noEmit` sem erro; vitest com 113 arquivos e 1242 testes, todos passando. Nenhum erro de página nos percursos.
- História (save novo e antigo), livre, coop, versus e versus contra o computador até a partida andar. Teclado, controle simulado,
  mouse e toque foram usados, mas nem toda combinação de modo e aparelho.
- Online local: criar sala e entrar por convite. Oficina e Editor abrem.
- Melhor de 3 até 2 a 1 e JOGAR DE NOVO com a mesma dupla e fase (vitórias forçadas por código).
- Voltar das telas e giro em cada uma, inclusive com a caixa de nome aberta e a pergunta de apagar (o giro cancela, não apaga).
- Como jogar com tecla trocada (aparece e dispara a cena), "Efeitos de movimento" desligado e CORRER ausente sem toque duplo.
- Link `#fase=` com código válido: abre a Oficina com o código preenchido. Não cliquei em GUARDAR E JOGAR.
- Auditoria de 252 fotos (de, ru, ja, zh-CN, fr, tr; celular pequeno em pé e deitado, computador): 0 cortado, dedo, estouro ou
  erro; 104 letras pequenas, 16 graves. As 6 colisões acusadas nos poderes são falsas (nome colorido sobre o próprio texto).
- Li também as 220 fotos em pt-BR do coordenador: 0 dedo, cortado, estouro ou erro.
- Placas da Vila, fase 1, Oficina da Chave e Escadaria fotografadas em parte dos idiomas e aparelhos; as de fr, tr e zh-CN só
  nas três primeiras fases, e em um tamanho de tela por idioma.
- O 404 do console é `leveledits.json` do GitHub, recurso antigo do Editor. O "antes" pede o mesmo endereço: não é novo.

## Como quem vê pela primeira vez
- **Mais bonito:** sim, em todas as telas refeitas. Online e Oficina seguem no visual antigo e destoam (fora do escopo).
- **Mais claro:** sim, com uma ação principal por tela e golpes mostrados em cena. Não é nos botões de toque de como jogar.
- **Mais rápido:** no caminho, sim (4 toques até o mapa no celular). No desenho, não: ver o ponto 2.

## Não deu para conferir
- Aparelho e controle reais, Safari, Steam, instalar o app e partida online pela internet. Tudo foi em Chromium, com entradas
  simuladas e vídeo por software: os tempos servem para comparar, não como quadros por segundo de um celular.
- Inglês, espanhol, italiano, polonês e português de Portugal: não olhei as telas nem medi.
- Comparação de fotos de antes em de, ru e ja: só título e como jogar por toque, no celular pequeno em pé.
- A saída da Vila para o mundo foi feita por código, não andando até o portal.
- Efeito na partida de desligar o controle ainda em como jogar (a tela segue com `pad0`).

---

# Rodada 2: APROVADO

Versão: commit 63c5673. "Antes" é o mesmo da rodada 1; "devolvido" é o 58b8066. Nada impede publicar.

## Os dois pontos devolvidos
**1. Letra em como jogar por toque: resolvido.** 168 fotos de `comojogar_toque` e `golpes_toque`, em 7 aparelhos de toque e nos 12
idiomas (com pt-BR): nenhum achado, tudo com 11 px ou mais. O botão cresce ou estica, e o nome não encosta mais na borda.

**2. Peso: resolvido, e mais leve que antes em todas as telas medidas.** Mesma medida da rodada 1 (390x844, processador 4x mais lento),
duas passadas:

| Tela | Antes (ms) | Devolvido (ms) | Agora (ms) |
|---|---|---|---|
| Título | 16 | 17–18 | 3–4 |
| Modos | 6 | 23–24 | 5 |
| Saves | 24 | 25 | 3 |
| Controle, 1 jogador | 18 | 17 | 3 |
| Controle, 2 jogadores | 22 | 41–42 | 4 |
| Como jogar | 16 | 22 | 3 |
| Como jogar, 2 jogadores | 26 | não medido | 6 |
| Mais golpes, gestos | 17 | não medido | 3 |
| Poderes | 30 | 41–42 | 3–4 |

Texturas: 8 voltas por 9 telas, girando em cada uma. Param de crescer na 2ª volta (414 texturas, 32,5 milhões de pontos) e não
sobem mais. É um pouco acima do antes (335 e 29,6), cerca de 11 MB, sem vazamento.

## O resto da lista
- **Visual:** comparei 9 telas com o devolvido, ponto a ponto, em 5 tamanhos (1280x720, 1920x1080, 1920x1080 em alta resolução,
  celular em pé e deitado). Fora das mudanças pedidas, a diferença fica abaixo de 0,5%, em contornos e figuras animadas. Bordas nítidas.
- **Nada sumiu** ao mudar o tamanho da janela, girar ou trocar o idioma (de, ja, pt-BR). Perdendo e recuperando o WebGL em saves,
  controle, como jogar e poderes, a imagem voltou idêntica (o jogo mostra o aviso "Ops!", que se fecha).
- **Dois controles:** desligar e religar o 1, o 2 e os dois, em qualquer ordem, devolve cada um ao seu lugar, inclusive girando no meio.
- **Poderes:** cada um marca só os seus em teclado+controle, controle+teclado, controle+controle e controle+CPU.
- **Nome no celular:** não oferece mais TECLADO. Tecla de verdade, fora da caixa, passa a oferecer. Ver a ressalva abaixo.
- **Aviso de pegar item:** traduzido em alemão e japonês, no toque e nos gestos.
- **Regressão:** história nova até a fase andar (teclado, toque, controle), volta com save, versus, contra a CPU, coop, livre, nomes, giros,
  convite, ovelha e Editor: tudo passou. Nenhum erro de página. Uma falha do meu teste na fase 3 (o jogador 1 morreu durante a medida)
  passou quando refiz na fase padrão.
- As outras telas que usam cartão, foco ou ilha são só as da entrada (título, modos, saves, controle, como jogar, poderes).

## Melhorias (não impedem)
- **coordenador, `src/ui/hotkey.ts`:** logo depois de digitar o nome no celular, a tela mostra ESC, H, ENTER, A/D e troca GESTOS por MOUSE,
  até o próximo toque. O ouvinte de `keydown` ali não usa `isRealKey`.
- **ent-menu:** РЕДАКТОР em 8,6 px nos modos, celular pequeno deitado (é a única letra grave que restou na auditoria);
  УДАЛИТЬ e SUPPRIMER em 10,3 nos saves.
- **ent-explicacoes:** no como jogar de dois teclados visto em celular, PONTO fica entre 9,4 e 10,3 px conforme o idioma, e os números
  1 e 2 em 10,8. Caso raro: exige teclado ligado ao celular.
- **ent-controles:** nos poderes, celular pequeno em pé, o título quase encosta no botão FASE.
- Seguem abertas da rodada 1: placas da fase 1 e da Vila, vazio em ANDAR e ATACAR, data do save.

## O que não deu para conferir
- Aparelhos e controles reais, Safari, Steam, instalar o app e partida online pela internet. Entradas simuladas e vídeo por software.
- Memória total do navegador: a medida disponível é arredondada demais; comparei só as texturas.
- As demais telas (fora de como jogar por toque) foram auditadas em pt-BR, de, ru, ja e fr, em 4 aparelhos.
- Não repeti `tsc` nem a suíte (1249 testes), a pedido.
