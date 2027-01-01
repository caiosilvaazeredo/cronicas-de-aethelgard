# Rodada 6: progresso, ouro e Empório

Já estavam resolvidos na R5: **PR5-02** (Vela na 1ª onda), **VIS-24** (cursor e botão TRANCADO) e a parte dos Créditos do **TEC-06**.

## Save
- **TEC-03**: save analisado uma vez por gravação e guardado em memória (`progress.ts`). Consultas não vão ao navegador; toda
  gravação relê antes, para não apagar o que outra aba fez. O evento `storage`, `focus`, `pageshow` e `visibilitychange` esvaziam
  a memória. Conquista já ganha não é mais conferida. Medido no Chromium, com save de 40 fases e 13 conquistas:

  | por evento | leituras | análises (JSON) | mediana, CPU 1× | mediana, CPU 6× |
  |---|---|---|---|---|
  | abate, antes | 605 | 151 | 12,6 ms | 48,5 ms |
  | abate, depois | 2 | 2 | 3,8 ms | 33,1 ms |
  | contra, antes | 589 | 147 | 3,3 ms | 17,2 ms |
  | contra, depois | 1 | 1 | 0,1 ms | 0,1 ms |

  O resto do tempo do abate não é leitura de save (não investigado). A máquina estava dividida: os ms variam entre lotes.
- **TEC-04**: ouro/XP/voltas finitos, inteiros, de 0 a 999.999.999 (fração sobe; infinito vira 0); Ferreiro de 0 a 99. Fase
  desconhecida não conta, mas vai para o campo novo `lost` e volta a valer se o jogo a conhecer. Nenhum id de fase foi removido
  no histórico do repositório. Prova: 20.000 saves válidos sorteados carregam iguais no código antigo e no novo (teste avulso,
  não guardado), e ficam testes com quatro formatos antigos em `progress.test.ts`.
- **TEC-06**: `pause`/`resume` da Oficina saem no `shutdown` (4 visitas: contagem de ouvintes constante); o replay da vitória
  também solta o seu ao sair da cena (não testado no navegador).

## Ouro
- **PR5-01**: 3 itens novos: Vela Dupla (5 reis, 300), Casca de Osso (5 reis, 360), Bolso Fundo (7 reis, 420). Preços dos antigos:
  Manto 30→60, Ímã 25→50, Osso 60→120, Dente 45→110, Espada 70→170, Reflexo 55→150; Vela segue 40. Quem já comprou não perde.
  "Bolso Pesado" virou "Freguês da Ovelha" (3 compras), com o mesmo id.
- **PR5-03**: os dois reis do voo pagam 15 e XP ×3. **PR5-04**: provas 20 + 15 (eram 60 + 40).
- **PR5-08**: presente 8 e trinca 15. Achado: presente já guardado pagava de novo a cada repetição; agora paga 1, e a trinca é única.
- **PR5-09**: ao cair, voltam 40% do ouro (+15% por Bolsa) e metade do XP. Desistir continua perdendo tudo.
- **PR5-11**: Novo Jogo+ ×1,5 também no fim de fase e no prêmio do guardião; repetir paga 1 (rei 5); a fala da ovelha sai na compra.
- **PR5-06**: a faixa diz o que o nível deu, ou em que nível vem o próximo coração. Nível máximo segue 30: baixar tiraria níveis.

## Economia (1ª volta)
Cada inimigo e fase uma vez, todos os presentes, dungeon vencida na 1ª; sem Dente de Ouro, segredos, Vila ou inimigos do voo.
"Loja" = o que chega à prateleira ali; "mão" = ouro antes de comprar, levando tudo. ½ = metade do ouro vai ao Ferreiro.

| Mundo | rende antes | loja antes | mão antes | rende agora | loja agora | mão agora | mão ½ |
|---|---|---|---|---|---|---|---|
| Prólogo | 127 | — | 127 | 127 | — | 127 | 64 |
| Provas (com medalha) | 1193 | 95 | 1320 | 543 | 150 | 670 | 335 |
| Maré | 226 | 105 | 1451 | 286 | 230 | 806 | 328 |
| Pradaria | 245 | — | 1591 | 335 | — | 911 | 266 |
| Lagoa | 254 | 125 | 1845 | 314 | 320 | 1225 | 423 |
| Teias | 299 | — | 2019 | 389 | — | 1294 | 297 |
| Forja | 302 | — | 2321 | 392 | 660 | 1686 | 493 |
| Bosque | 333 | — | 2654 | 423 | — | 1449 | 212 |
| Minas | 372 | — | 3026 | 432 | 420 | 1881 | 428 |
| Céu | 361 | — | 3387 | 431 | — | 1892 | 223 |
| Asas | 410 | — | 3797 | 480 | — | 2372 | 463 |

Total ganho: 4122 → 4152. Loja: 325 → 1780; Ferreiro 3150 (igual). Loja + Ferreiro passa de 3475 para 4930, mais do que se ganha.
**Limite:** quem faz todas as provas com medalha e ignora o Ferreiro ainda compra cada onda inteira. A escolha aparece para quem
pula as provas (127 contra 150) ou divide com o Ferreiro (493 contra 660 no 5º rei).
Refazer: `ECONOMIA=1 npx vitest run src/test/economia.test.ts` (dungeon sorteada: varia alguns pontos).

## Não verificado
Partida inteira com os itens novos, Casca de Osso nas fases de voo, outros idiomas nas cartas mais estreitas, duas abas reais.
