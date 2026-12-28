# Arte · Rodada 3 · Relatório

**Resultado: APROVADA (15 de 15, volta 1).** Catálogo antes no HEAD 0091dcb (`validacao/arte/rodada-3/`, 288
texturas, 19 chaves UUID); depois (`validacao/arte/rodada-3-depois/`, 330 texturas, 0 erros, 0 UUID). Achados em
`achados/`, prioridades em `PRIORIDADES.md`, verificação em `VERIFICACAO.md`. Rodou junto com o coop v1.2 e a
qualidade R4, com arquivos separados (Fighter.ts e GameScene.ts entraram antes das mudanças da qualidade).

## O que mudou

| Item | Mudança | Dono |
|---|---|---|
| R3-01 | Bloco desligado vira molde vazado (`block_*_off`) e fica a 45% (só aparência) | mundos · cenário |
| R3-02 | Teia do teto `web_px` em 2 tons com contorno | efeitos |
| R3-03 | Anel dos pés, aura e etiqueta P1/P2 em pixel (`makeMarkerArt`, `markerTextures`), na cor real do jogador (daltonismo incluído) | personagens |
| R3-04 | Chão de nuvem em peças de pixel `ecloud_*` (sem `Graphics`) | mundos |
| R3-05 | Fumaça do vulcão clara; cinzas em `ash_px` | mundos |
| R3-06 | X dos tablados em pixel (`fplank_brace_<w>x<h>`) | mundos |
| R3-07 | Catálogo sem chaves UUID e com as famílias novas | mundos |
| R3-08 | Retratos `pico_avatar`/`bolota_avatar` no HUD do coop | personagens · interface |
| R3-09 | Disco do avatar, pontos do topo e caixa RESERVA em pixel | interface |
| R3-10 | Vidas `life_skull`, corações e "x ∞" na fonte do HUD | interface |
| R3-11 | Mapa do coop: nós, trilha e caveira do troll em pixel | interface |
| R3-12 | Escudo e medidor do grito do voo em pixel | efeitos |
| R3-13 | `streak`/`streak_sm` e folha em pixel | efeitos |
| R3-14 | Coral sem xadrez | cenário |
| R3-15 | Troncos mortos (queimado e pântano) em pixel 2 | cenário |

Também: poeira em escala inteira (Fighter/GameScene), acessório some no ataque, chifres do Brutamontes no lugar.
Regressão achada pela qualidade R4 (A11Y4-03: anel e etiqueta ignoravam o daltonismo) corrigida antes do commit,
inclusive no fantasma da repetição e no HUD do coop.

## Backlog para a rodada 4

- Teia ainda clara (o tom pedido é quase branco); X dos tablados fino; contorno leve entre pufes da fumaça.
- Ossos ")(" do HUD do coop, opção chapada da sala online, Troll em escala 1 (arquivos do coop travados nesta rodada).
- Retrato do Pico igual ao do goblin (o avatar original só mostra o capacete): precisa de desenho próprio.
- Fundos de caverna/mina e céus em degradê vetoriais, `ember_isle`, lua, vulcão "pirâmide", `haunt_bg` a 3×,
  `tiles_mine` com realce creme, teia que prende o jogador a 6,6× (VIS-21), cabos do navio.
