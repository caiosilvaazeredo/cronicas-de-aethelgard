# Plano de testes do Skullshift

Bateria em níveis, do mais simples ao mais elaborado. Cada rodada sobe um nível ou aprofunda um
nível já coberto. O que cada rodada achou e corrigiu fica em `tests/LOG_DE_TESTES.md`.

Regra geral: quem acha um defeito escreve primeiro o teste que falha, depois a correção, e o teste
fica na bateria.

## Como rodar

| Nível | Comando | Precisa do servidor? |
|---|---|---|
| N0 | `npx tsc --noEmit` e `npm run build` | não |
| N1, N2, N7 | `npm test` (Vitest) | não |
| N3 a N6 | `npx vite --port 5173` em outro terminal, depois `node tests/e2e/<script>.cjs` | sim |

Os testes de navegador usam `tests/e2e/harness.cjs`:
- imagem que falta em `public/assets` (os sprites do Tiny Swords não vão para o git) vira uma
  imagem de reserva gerada na hora, com o tamanho de quadro e o número de quadros lidos do código
  (`characters.ts`, `fx.ts`). Assim a bateria roda numa máquina sem os sprites. Com os sprites
  importados, só o que der 404 é trocado. `STUB=0` desliga;
- a busca das fases editadas no GitHub e o Firebase ficam bloqueados (o teste não depende da
  internet). `NET=1` libera;
- erros da página, erros do console e chaves de textura pedidas que não existem são coletados.

Limite: com imagens de reserva, os testes de navegador acham travamentos, erros de código,
texturas que faltam e problemas de fluxo, mas não dizem nada sobre a aparência.

## N0. Estático

- Typecheck sem erros (`tsc --noEmit`, `strict`).
- Build de produção sem erros e com o `sw.js` gerado.
- Tamanho dos pedaços do build registrado a cada rodada (alerta se crescer mais de 10%).

## N1. Unidade (módulos puros)

Já existem testes para: rede (`src/net/*`), editor (`model`, `tools`, `github`), música, replay,
série, CPU, desafio do dia, mapa de mortes, segredos, trocar botões, contra-relógio, alta resolução,
`foot`.

A cobrir:
- `editor/check.ts` (verificação de fase): casos pequenos montados à mão, um por regra.
- `editor/store.ts` (três camadas de edição): ordem das camadas, rascunho `null`, publicado mais
  novo que a versão.
- `game/progress.ts`: saves antigos convertidos, slots, Novo Jogo+, save corrompido.
- `game/areas.ts`: regra de liberação (Maré, Pradaria, ordem livre, Reino das Asas pelo acordo,
  Santuário no fim).
- `game/achievements.ts`: cada conquista a partir de um save montado.
- `game/dungeon.ts`: mesma semente, mesma dungeon; nós ligados; sala de chefe no fim.
- `i18n`: moldes `{0}` e pedaços separados.

## N2. Integridade dos dados

Varre os dados reais, sem navegador:
- ids de fase únicos; toda fase citada em `areas.ts` existe; cada área tem 10 fases e um rei;
- toda fase da história tem capítulo em `lore.ts` e falas em `beats.ts` (regra do HANDOFF);
- a primeira fase secreta continua sendo a `retro` (código antigo depende disso);
- `checkLevel` em todas as fases: 0 erros;
- editor: ida e volta `listElements`/`writeElements` sem perda em todas as fases, e código
  `SKS1-` que volta igual;
- `leveledits.json` válido e aplicável;
- idiomas: toda chave de `strings.json` tem tradução nos 11 idiomas, e os moldes `{0}` batem.

## N3. Fumaça no navegador

- O jogo abre até o menu sem erro.
- Cada cena abre e fecha sem erro: menu, saves, mapa do mundo, mapa de cada área, vila, diário,
  loja, créditos, configurações, trocar botões, idioma, controles, como jogar, escolha do versus,
  online (`?online=local`), editor de fases (`?editor`).
- Nenhuma textura pedida que não existe.

## N4. Varredura de fases

- As 127 fases abertas no modo história e no versus, rodando alguns segundos cada: sem erro de
  página, sem textura faltando, sem queda de quadros absurda.
- Dungeons: salas geradas para as 9 áreas, de todos os tipos.
- Chefes: cada luta chega ao fim tirando a vida do chefe pelo código.

## N5. Jogabilidade com robôs

- Robôs do `scripts/bots` (agressivo, cauteloso, explorador, caótico, retrato) jogando fases.
- Versus CPU contra CPU em todas as fases de versus, melhor de 3, até o fim da série.
- Dungeon completa com o `dungeon-bot`.
- Online: `online-determinism.cjs` (duas abas, uma mais lenta, 0 diferenças) e `online-lobby.cjs`.

## N6. Robustez

- Save corrompido, save de versão antiga, `localStorage` cheio ou bloqueado.
- Troca rápida de cenas (cortina pedida duas vezes, voltar no meio da transição).
- Janela mudando de tamanho e de deitado para em pé no meio da fase.
- Troca dos 12 idiomas: cada tela principal sem erro e sem texto estourando a tela.
- Entrada aleatória (teclas e toques) por vários minutos.
- Sessão longa: muitas fases seguidas, medindo memória (heap e texturas) para achar vazamento.

## N7. Propriedades e fuzz (módulos puros)

- Lockstep e sessão online com perda, atraso e reordenação aleatórios de pacotes: os dois lados
  terminam iguais ou acusam a diferença, nunca travam calados.
- Editor: sequências aleatórias de operações (mover, redimensionar, apagar, colar, desfazer)
  mantêm as invariantes (trechos dentro do cenário, inícios presentes, ida e volta sem perda).
- Código `SKS1-` com dados aleatórios e códigos estragados: nunca derruba o editor.
- Sorteio com semente: mesma semente, mesma sequência, em qualquer ordem de uso.
