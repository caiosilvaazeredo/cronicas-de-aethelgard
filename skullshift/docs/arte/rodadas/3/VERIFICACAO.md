# Arte · Rodada 3 · Verificação (arte-verificador)

Jogo: cópia congelada em `http://localhost:5182`. `npx tsc --noEmit` OK · `npx vitest run` 88 arquivos / 920 testes OK.
Catálogo: antes `validacao/arte/rodada-3/` (288 texturas, 19 UUID) → depois `validacao/arte/rodada-3-depois/` (330
texturas, 0 erros, 0 UUID). Capturas novas: `validacao/arte/rodada-3-depois/fases/capturas/<fase>/` (queen, volcano,
reef, windmill, gnollking, webbridge, emberclouds, wingsgate, stormflight) e `validacao/arte/rodada-3-depois/coop/`
(coop_1-c2, coop_2-pares, coop_2-limpo, coop_3-limpo, dupla, mapa-paisagem). Antes: `validacao/qualidade/rodada-3/fases/`
e `validacao/coop/v1/volta3/`. Trechos F-1, F-2, G-1, G-2 e G-3 já estão aplicados no código verificado.

| ID | Resultado | Imagem | Observação |
|----|-----------|--------|------------|
| R3-01 | OK | `coop/coop_1-c2.png` · `texturas/cenario/block_*_off.png` | Molde vazado, miolo transparente, losango na cor da gema; com alpha 0,45 lê como contorno, não como escada. |
| R3-02 | OK | `fases/capturas/webbridge/c1.jpg` · `coop/coop_3-limpo.png` | Fio em 2 tons e contorno turquesa; mais apagada que antes. Ainda clara (o tom `0xd6e6ea` do aceite é quase branco). |
| R3-03 | OK | `coop/coop_2-pares.png` · `fases/capturas/volcano/c2.jpg` | Escudo de pixel "1"/"2" e anel em degraus nos pés; nenhuma pílula ou elipse lisa; aura em pixel. |
| R3-04 | OK | `fases/capturas/wingsgate/c1.jpg`, `emberclouds/c1.jpg` | Peças `ecloud_*` em Px S=2, mesmo pixel e traço do `cloud_plank`; sem bolinhas. Pufes do topo regulares (aceitável). |
| R3-05 | OK | `fases/capturas/volcano/c2.jpg` | Fumaça clara, borda `0x7e6e74`; ainda se vê o contorno entre pufes, mas não lê mais como seixo. |
| R3-06 | OK | `fases/capturas/volcano/c2.jpg`, `windmill/c1.jpg` | `fplank_brace_*` em degraus s=2, 2 tons + INK. Mais fino que o `fplank_post` (fica para gosto, não quebra). |
| R3-07 | OK | `rodada-3-depois/catalogo.json` | 0 UUID, 0 erros; `vsmoke_*`, `aura`, `light_px`, `troll_*`, `dn_*` em efeitos; `ring_p*`, `tag_p*`, `life_skull*`, `hud_*` em interface; avatares em personagens. |
| R3-08 | OK | `coop/coop_1-c2.png`, `coop/coop_2-pares.png` | `bolota_avatar` de gorro vermelho e `pico_avatar` com as cores da fase; placa e contorno intactos. |
| R3-09 | OK | `fases/capturas/volcano/c2.jpg`, `coop/coop_2-pares.png` | Disco do avatar, pontos do topo e caixa RESERVA em pixel; nenhum círculo liso. |
| R3-10 | OK | `fases/capturas/volcano/c2.jpg`, `wingsgate/c1.jpg` | `life_skull` legível no céu, "x ∞" na fonte do jogo com contorno; corações `heart_*` também feitos. |
| R3-11 | OK | `coop/mapa-paisagem.png` (antes: `coop/v1/volta3/online-fim-paisagem-10-mapa-anfitriao.png`) | Nós em pixel com luz/sombra, trilha de quadradinhos com contorno, caveira do Troll 2×: o nó mais forte. |
| R3-12 | OK | `fases/capturas/stormflight/c2.jpg` | 12 gomos de pixel e escudo `bat_shield` de borda dupla; sem o aro liso de 170 px. |
| R3-13 | OK | `texturas/efeitos/streak*.png`, `leaf.png` | `streak` com 3 degraus de alpha e ponta branca; `leaf` em 3 cores, sem borrão. |
| R3-14 | OK | `fases/capturas/reef/c1.jpg` · `texturas/cenario/coral.png` | Galhos legíveis em 3 tons, pontas creme, base de rocha; sem xadrez. |
| R3-15 | OK | `fases/capturas/volcano/c2.jpg` | Tronco com volume, galhos que afinam, raízes e brasa; não é mais garrancho preto. |

Regressão: nenhuma textura faltando nem tamanho trocado nas chaves antigas (mesmas dimensões no catálogo). Os erros de
console vistos num primeiro roteiro (partícula sem textura, `respawn`) vinham de reiniciar a fase pelo próprio roteiro;
cargas limpas de `coop_2` e `coop_3` não deram erro.

Para a qualidade (não é arte): em `stormflight/c2` continua o segundo P1 parado na nuvem enquanto o P1 voa no morcego.

**Resultado: APROVADO (15 de 15).**
