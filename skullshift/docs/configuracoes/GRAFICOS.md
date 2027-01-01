# Configurações: gráficos, tela e som

Oito categorias (GRÁFICOS, TELA, SOM, JOGO, CONTROLES, ACESSIBILIDADE, AJUDA, ONLINE), lista rolável, explicação da opção em foco com o peso e uma prévia, e restaurar por categoria. Referência de organização: menu do EA SPORTS FC 26/27 no PC; nenhuma arte, ícone ou marca copiada (as páginas da EA não abriram daqui, só os resumos da busca).

| Arquivo | O que faz |
|---|---|
| `src/scenes/SettingsScene.ts` | a tela; uma opção nova é uma linha em `TABS` |
| `src/game/quality.ts` | predefinições, automática, limite de quadros, o que cada opção esconde |
| `src/game/screenmode.ts` | janela no computador e a confirmação de 15 s |
| `src/ui/meter.ts`, `src/ui/gfxpreview.ts` | medidor de desempenho e prévia |
| `desktop/main.cjs` | `janela.json`: modo, monitor, tamanho e sincronia |

## Regras que não podem quebrar
- **Qualidade nunca muda a partida.** `trackScenery` só pega o que a fase criou SEM corpo físico. Aviso (faixa de vento, sombra de perigo), escuridão e mar ficam de fora; emissor que avisa algo passa por `solid()`.
- **Limite de quadros só pula o desenho.** A simulação anda em todo quadro do monitor.
- **ALTA é o jogo de sempre** e igual aos padrões: ajustes antigos abrem como ALTA. A predefinição não é guardada, sai dos valores (`presetOf`); só a automática é.

## Predefinições
Tempo de quadro em % da ALTA em 5 fases (shore, sky, cave, floodgates, farm), monitor de 1920 × 1080.

| | BAIXA | MÉDIA | ALTA | ULTRA |
|---|---|---|---|---|
| Escala / alta resolução | 75% / não | 100% / não | 100% / sim | 150% / sim |
| Partículas | poucas | metade | todas | extra |
| Sombras | não | cenário | cenário | completas |
| Camadas do fundo | só o céu | metade | todas | todas |
| Clima | não | leve | completo | completo |
| Brilhos, rastros, decoração | não | sim | sim | sim |
| Suavização / texto | sim / simples | não / nítida | não / nítida | sim / máxima |
| Tela de desenho | 960 × 540 | 1280 × 720 | 1920 × 1080 | 2880 × 1620 |
| **Tempo de quadro** | **18 a 41%** | **35 a 60%** | **100%** | **189 a 226%** |
| Objetos desenhados | 31 a 53 | 38 a 72 | 42 a 88 | 42 a 89 |
| Memória das letras | 0,3 a 0,5 MB | 1,2 a 2,2 MB | 1,2 a 2,2 MB | 2,8 a 4,9 MB |

**Automática**: mede janelas de 120 quadros, só na fase. Desce um degrau depois de 2 janelas ruins (1 se abaixo de 30 quadros) e sobe depois de 5 com folga. Subida que deu errado dobra a espera; em 10 minutos simulados, no máximo 5 tentativas.

## Prova de cada opção
A e B no mesmo quadro parado, intercalados (`scripts/graficos/medir.cjs`). Sem placa de vídeo: o desenho é feito pelo processador e a máquina estava cheia, então **ms vale como proporção** e menos de uns 30% é ruído.

| Opção | Efeito medido |
|---|---|
| Escala 50 / 75 / 150% | tempo de quadro 22-36% / 50-69% / 150-245% |
| Alta resolução desligada | 46-54% do tempo |
| Partículas poucas / metade / extra | objetos criados em 2 s de golpes: 64 → 39 / 45 / 78 |
| Sombras não / completas | casa da fazenda e farol somem (0,11-0,25% da imagem) / +1 por personagem no chão |
| Camadas metade / só o céu | 88 → 72 / 55 objetos (floodgates); 1-7% / 3-8% da imagem |
| Clima leve / não | partículas em 2 s: 72 → 28 / 0 (sky) |
| Brilhos não | luz do farol: 1,36% da imagem. A maioria das fases não tem luz fixa (só itens e tiros) |
| Rastros não | objetos criados: 64 → 44 |
| Decoração parada | trocas de quadro em 2 s: 720 → 0 (shore) |
| Texto simples / máximo | memória das letras ¼ / 2,2 vezes; 1-2% da imagem |
| Limite de quadros | em 30: 60 passos da simulação e 30 desenhos por segundo (sem limite: 60 e 60) |
| Sincronia (Electron) | 61 → 382 quadros por segundo numa página leve |
| Menus / golpes / passos | pico do som cai pela metade em 50% e a 0 em 0%, sem mexer nas outras partes |
| Som em segundo plano | pico 0,054 → 0 sem foco, e volta ao focar |

Só a resolução pesa de verdade; enfeite quase não muda o tempo, e o PESO na tela (opção no máximo; na predefinição, a escolhida) diz isso. Suavização, brilho, contraste e cor são filtros da página, sem custo medido aqui.

## A partida não muda
- `scripts/graficos/determinismo.cjs`: mesma semente, mesmas teclas; posição e velocidade de todos os corpos comparadas passo a passo. Shore (900 passos, 12 corpos) e winds (900, 5 corpos): IGUAL em todos os passos em BAIXA, MÉDIA, ALTA, ULTRA e com limite de 30, mesmo desenhando 1 em cada 20 passos ou menos. No shore o personagem cai no meio do trajeto; winds cobre o resto.
- `GRAFICOS=1 tests/e2e/online-determinism.cjs`: uma aba em BAIXA com 30 quadros, outra em ULTRA. Versus: 4291 quadros, 144 resumos, 0 diferentes. Coop: 4204, 141, 0. (Escala em 50% nas duas abas, para a máquina sem placa dar conta.)

## Computador
Testado no Electron 33 sob Linux com tela virtual: janela, 1600 × 900, tela cheia e volta, sem borda e sincronia ao reabrir, `janela.json` estragado. Sem borda no Linux fica 1 ponto menor que o monitor (ajuste do Chromium). **Falta ver** em Windows, com dois monitores e com o overlay da Steam. Fechou o jogo à força no meio dos 15 s: ele abre na tela de antes.

## Defeito antigo consertado
`settings.ts` lia os ajustes guardados antes de a tabela de limites existir; o erro era engolido e **o jogo abria sempre no padrão** (desde a rodada 20). Teste em `quality.test.ts`.

## Limites
- Monitor de 30 Hz: a automática acha que é lentidão e desce até BAIXA.
- No navegador não há como escolher sincronia, monitor ou sem borda: as opções não aparecem.
- Fantasmas: não houve teste próprio; gravam a mesma simulação comparada acima.

Conferir: `gelar.sh` ou `npx vite --port 5351`, depois `telas.cjs`, `interacao.cjs`, `som.cjs`, `quadros.cjs`, `enfeites.cjs` em `scripts/graficos`.
