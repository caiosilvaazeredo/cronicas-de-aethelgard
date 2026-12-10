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
