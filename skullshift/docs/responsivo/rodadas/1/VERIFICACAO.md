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

# Volta 2: APROVADO
Conferido no commit 3fdb5ed (cópia da 5191 igual ao `src`, menos arquivos de teste). Fotos em `/tmp/claude-0/s/541257890113/scratchpad/ver/s`. Zero erro de página.
- **H4 OK**: 1ª fase em 667×375 e 844×390, as 6 falas medidas e nenhuma toca o HUD; o balão para à direita da RESERVA. `v2_h667_27.jpg`, `v2_h844_11.jpg`.
- **Chefe e falas "de longe" OK** (Covil da Rainha): nada sobre avatar, vidas ou RESERVA. Fala e barra do chefe foram disparadas por código. `v2_l844_s1.jpg`, `v2_l844_x0.jpg`.
- **Em pé e computador OK**: o desvio fica desligado (canto 0,0) e o balão segue o caminho de antes. `v2_hpe_31.jpg`, `v2_hpc_29.jpg`.
- **Loja OK**: depois da compra o botão diz COMPRADO em cinza, também após girar; tocar nele não gasta ouro. `v2_loja_844.jpg`.
- **Vila, mapa, fase OK** em pé e deitado: os botões de toque aparecem e o herói anda. `v2_vilafase_pe.jpg`, `v2_vilafase_deit.jpg`.
- **Melhoria nova** (hud): no celular deitado, a marca III da barra do chefe fica sobre o nome "XAMÃ HEX (DE LONGE)"; o texto da fala se lê. `v2_l667_x1.jpg`.
- **Não verifiquei**: celular de verdade, controle ligado ou desligado no meio, outros idiomas, fase de voo. As melhorias da volta 1 seguem abertas, menos a da loja.
