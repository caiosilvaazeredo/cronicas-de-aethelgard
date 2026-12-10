# Registro das rodadas de teste

Cada rodada: o que rodou, o que achou e o que foi corrigido. O plano está em `PLANO_DE_TESTES.md`.
Horários em UTC.

## Rodada 0 (2026-12-10 20:50) · leitura e preparação

- Máquina de teste sem os sprites do Tiny Swords: criado `tests/e2e/harness.cjs`, que gera
  imagens de reserva no tamanho certo para tudo o que falta em `public/assets`.
- Base: 175 testes de unidade existentes; `leveledits.json` vazio.
- Idiomas: 2679 textos de origem; nos 10 idiomas traduzidos faltam só nomes de teclas, fontes e
  créditos (de propósito). `strings.json` tem 3 textos antigos do Goblin Pirata que o código já
  trocou por Goblin Marujo (as traduções novas existem).
- Achados na leitura do código:
  1. **Save que volta atrás sem espaço** (`progress.ts`): quando o `localStorage` recusa a gravação,
     o valor novo ia para a memória, mas a leitura continuava pegando o valor velho do
     `localStorage`. Fase concluída, ouro e conquistas da sessão sumiam na hora. Corrigido: chave
     cuja última gravação falhou é lida da memória.
  2. **Save com campo de tipo errado derrubava** (`progress.ts`): por exemplo, um presente salvo
     como número quebrava `markGift` ("not iterable"). Corrigido: o save é limpo ao ler (listas só
     de textos, contadores só de números, presentes só de índices).
  3. **Editor apagaria as fases dos outros com arquivo acima de 1 MB** (`editor/github.ts`): a API de
     conteúdo do GitHub não manda o conteúdo de arquivos acima de 1 MB; o editor tratava isso como
     arquivo vazio e gravava só os próprios rascunhos. Corrigido: lê o arquivo cru e, se não
     conseguir, não envia.

## Rodada 1 (2026-12-10 22:10) · N2 integridade dos dados

- Novo `src/test/integrity.test.ts` (17 testes) com um Phaser falso (`src/test/phaser-stub.ts`)
  para importar os dados do jogo no Node: ids únicos, inimigos e variantes existentes, áreas com
  10 fases e bônus válidos, capítulos da história, rachaduras, memórias, ida e volta no editor
  (todas as fases que não são masmorra), `checkLevel` sem erro, códigos SKS1 e códigos corrompidos.
- Achado:
  4. **Falas do Xamã que nunca apareciam** (`data/beats.ts`): 12 fases de enigma de 2 ou 3 cenários
     (caranguejos, chave 1 a 5, fazenda, pescador, ovos, bigorna, veio de ouro, chave das asas)
     tinham fala marcada para o cenário 3, que não existe. O mausoléu, de uma tela só, também não
     soltava as falas de cenário 1. Corrigido nos dados (fala vai para o último cenário) e no
     `GameScene.updateBeats`: fala marcada além do fim sai no último cenário, e fase de uma tela só
     solta as falas por tempo, como o voo.
- Resultado: 28 arquivos, 214 testes passando; `tsc` limpo.
