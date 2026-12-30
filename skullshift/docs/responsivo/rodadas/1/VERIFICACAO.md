# Verificação da rodada 1: DEVOLVER (1 item impede publicar)
Conferido no commit 9ace01a (o 896d773, posterior, ficou de fora). Fotos: V = `/tmp/claude-0/s/541257890113/scratchpad/ver`; R = `validacao/responsivo/rodada-1-depois/capturas`.

**Impede publicar**
- **H4 FALHOU** (resp-fix-hud): celular deitado, 1ª fase da história. A caixa RESERVA (cresceu de 3 para 5 e a etiqueta foi para baixo) fica sobre o balão do Xamã: tapa o nome dele e o começo de "SEGURA [DEF] PARA BLOQUEAR", a instrução do tutorial. 667×375 e 844×390. Foto `V/s/balao_depois_667_3.jpg`, `balao_depois_844_0.jpg`. O balão só reserva 44 px no alto (`HUD_TOP`, `src/game/speech.ts`).

**Melhorias**
- **W6 parcial** (mundo/base): girar com painel da dungeon aberto fica no formato antigo até fechar; minúsculo ou, às vezes, cortado dos lados. Dá para tocar e, ao fechar, a tela se arruma. `V/s/dung_deit_dados_1.jpg`, `dung_pe_sair_1.jpg`.
- **W3 parcial** (mundo): diário 667×375 em alemão e russo, a dica do rodapé invade a moldura; em alemão encosta na borda. **W4** em russo: título colado no botão da dungeon. `V/j5.jpg`.
- **Loja** (mundo): depois de comprar, a carta diz COMPRADO e o botão continua COMPRAR amarelo. `V/s/loja_comprou.jpg`.
- **Vitória do versus** (hud): placar escrito sobre a placa do mundo. `V/s/vit_0.jpg`. **E3 parcial** (explicações): no computador a abelha passa sobre o nome na tela de carregamento. **Coop história** (modos): no tablet em pé a lança cobre o começo do subtítulo.

**OK**: os demais itens de B, M, E, H, W e O, pelas fotos em pt-BR dos 10 aparelhos; computador sem mudança fora do pedido. Os 3 "cortado" são a barra do editor (aceito).
**OK com toque real, zero erro de página**: título até a fase em 390×844 e 844×390, andar, pular, atacar, pausa, configurações, foto, e giros nos modos, na fase, na pausa e na foto (volta à pausa); versus em pé, 6 rodadas seguidas com 2 JOGAR DE NOVO, o jogador 2 sempre vê o mundo; coop em pé e deitado, um balão por vez, também depois de REINICIAR; loja; giro da derrota e da vitória.

**Não verifiquei**: celular de verdade; Safari; fases além da 1ª jogadas à mão; online com dois aparelhos; idiomas além de de, ja e ru; `comojogar_controle` e editor nos idiomas; giro do dobrável. Vitória e derrota foram disparadas por código. O jogo de antes não abriu na minha cópia: a regressão da H4 sai da foto de antes e do diff.
