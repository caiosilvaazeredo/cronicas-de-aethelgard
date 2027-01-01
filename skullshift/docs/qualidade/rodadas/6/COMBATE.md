# Rodada 6: combate e sensação (agente COMBATE)

Medidas em cópia congelada, com `headlessStep` a 30, 60 e 144 quadros por segundo, antes e depois.
Testes novos: `src/test/combate-r6.test.ts` (14).

## Pulo: nada mudou de altura nem de alcance (antes = depois)

| 60 q/s (30 q/s) | altura px | distância px |
|---|---|---|
| cheio, andando | 107,3 (107,3) | 184 (184) |
| duplo, andando | 189,6 (187,7) | 300 (304) |
| duplo, no pique | 189,6 (187,7) | 480 (486) |
| dois toques rápidos | 91,3 (91,2) | 168 (168) |
| médio (130 ms) | 78,1 (78,0) | 148 (152) |
| parede com picareta | 143,9 (147,3) | – |
| **toque curto (30 ms)** | 33,8 (33,8) | **96 → 88** (96 → 88) |

## Por item
- **SEN5-03 (feito)**: pausa de 50 ms no golpe que acerta, 40 no chefe, 30 na defesa, 70 na quebra e no contra. Medido:
  3 quadros no acerto; dois inimigos no mesmo golpe = os mesmos 3. Entre duas pausas passam 200 ms (menos contra e quebra).
  PULAR apertado durante a pausa sai depois dela. Na história e no Versus local param a física e os lutadores (cronômetro
  também). **No coop e no online é só visual** (segura a animação): a regra não muda. Desliga com "Efeitos de movimento".
  Tiro não pausa. O troll do coop (`coopboss.ts`/`coopscene.ts`) ficou de fora, por ser de outro agente.
- **SEN5-06 (feito)**: PULAR durante o golpe (24 instantes): toque de 100 ms 0/24 → 8/24; segurado 0/24 → 24/24, no
  primeiro quadro livre. PULAR + ATACAR no mesmo quadro: pula e golpeia no ar.
- **SEN5-09 (feito)**: deslize no golpe a 30/60/144: 38,6/20/10,2 → 26,3/20/18,2 px. Tonto: 49,4/26,5/11,8 → 28,7/26,5/25,8.
  A 30 quadros ainda sobra diferença no golpe. A 60 é idêntico (sem `Math.pow`, seguro no online).
- **SEN5-02 (em parte)**: só o pulinho de até 60 px cai com 1,5× a gravidade, e só até a altura de onde saiu. Queda
  217 → 183 ms (sobe em 183): igual à subida, não mais rápida como pedia a referência. O resto não mudou, de propósito.
- **SEN5-11 (feito)**: pisão 4 nuvens (±40 e ±70), pulo duplo 2 pequenas, corrida a cada 200 ms (era 130) e mais rala.
- **FOR5-03 (feito)**: a abelha do jogador voa 1,1 s (morcego: 2 s) no lugar do pulo duplo; alcance 58 → 72, acerto um quadro
  antes. Sobe 203 px (pulo duplo: 190) e fica 1,78 s no ar (era 1,25). A abelha inimiga não muda. O verificador da
  Oficina segue contando a abelha como pulo comum (conservador).
- **FOR5-06 (texto)**: o arco alto passaria por cima de quem está perto e piorava gnoll e gnomo. Mudei placas e falas.
- **FOR5-07 (feito)**: o golpe do minotauro tira 2 camadas de armadura. Chefes seguem com dano igual.
- **FOR5-05 (feito)**: as 11 formas têm dica ao transformar; a placa do lagarto fala do mergulho.
- **C17 (feito)**: janela sem contra trava a próxima por 400 ms. Janela aberta batendo a cada 310/350/420/520 ms:
  38/53/45/37% → 26/28/23/18%. Com o Reflexo de Osso chega a uns 41% no pior ritmo (acima da meta de 35%). Toque 100 ms
  antes do golpe segue valendo.
- **C10 (feito)**: acertar o elite no preparo corta o golpe ("INTERROMPEU!" uma vez por inimigo), no máximo a cada 1,5 s. O
  aviso que caía em cima do clarão de dano agora aparece logo depois. **Deixa os elites mais fáceis**; não medi com robôs.
- **C16 (feito)**: no preparo o inimigo segura o quadro logo antes do acerto (não o de parado) e o brilho é laranja, 90 ms (era
  amarelo-claro, 60). O instante do acerto não muda. Não fiz o pisca triplo (10 Hz, ruim para fotossensíveis).
- **C7 (em parte)**: "CEDO!" quando o jogador cai até 0,23 s depois de a janela fechar. Os textos já dizem para soltar a defesa.
- **C6 (feito)**: defender recuando perto do inimigo mantém a meia-lua virada para ele.

## Regras compartilhadas que mudaram (PROTO precisa subir)
- **Versus e coop**: SEN5-02, SEN5-06, C17, C6. (SEN5-09 é igual no passo de 1/60 do online.)
- **Só Versus**: abelha do jogador (FOR5-03).
- **Só coop, com inimigos de armadura**: C10 e FOR5-07.

## Conferência
- `tests/e2e/online-determinism.cjs` (duas abas, CPU sem freio, telas pequenas): 12 794 quadros, 12 801 resumos, 0 diferenças, com
  itens e eventos do caos. Com o freio de 4× do padrão, a máquina cheia só simulou ~110 quadros: 0 diferenças, mas é pouco.
- `scripts/multiplayer/e2e-coop-online.cjs --devtools coop_1` (sem freio): 1196 quadros, 0 diferenças. A campanha inteira não rodou.
- Coop na mesma máquina, 1200 quadros, com e sem "Efeitos de movimento": mesmo estado (3 pausas visuais contra 0).
- Passaram: `src/net`, `coop`, `coopscene`, `coophooks`, `cpu`, `hitbox`, `mecanica-r1/r2`. Falham em
  `locales.test.ts` as placas ainda sem tradução (destas e de outro agente), até o retext.
- Não verificado: sensação em aparelho de verdade, robôs de dificuldade com C10/C17/FOR5-07, `check-reach`.
