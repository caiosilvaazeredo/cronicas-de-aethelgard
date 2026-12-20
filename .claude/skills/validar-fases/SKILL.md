---
name: validar-fases
description: Validação multiagente das fases do Skullshift do ponto de vista artístico e narrativo. Captura um dossiê e telas de cada fase, roda seis agentes especialistas em paralelo (cenário, personagens, interface, narrativa, level design, direção de arte) e um coordenador que gera validacao/RELATORIO.md. Use quando pedirem para validar, revisar ou auditar fases, áreas ou o jogo todo.
---

# Validar fases (multiagente)

Argumentos: uma área (`mare`, `pradaria`, `lagoa`, ...), uma lista de ids de fase (`deck,masts`) ou
`todas`. Sem argumento, pergunte qual área.

## 1. Jogo rodando

Na pasta `skullshift/`, com sprites e fontes importados (ver HANDOFF.md). Se nada responde em
`http://localhost:5173`, suba: `npx vite --port 5173 --strictPort` em segundo plano.

## 2. Dossiê e capturas

```bash
cd skullshift && node scripts/validar/capturar.cjs --area <area>      # ou --fases a,b  ou --todas
```

Para conferir texto em inglês também (o agente de interface compara):

```bash
cd skullshift && node scripts/validar/capturar.cjs --area <area> --lang en --saida validacao-en
```

Confira `validacao/fases.txt` e se os dossiês têm "Erros do jogo durante a captura" (isso já é
achado bloqueante: anote).

## 3. Seis especialistas em paralelo

Lance numa única mensagem, em paralelo, os seis agentes (ferramenta Agent, `subagent_type` com o
nome do agente), passando a mesma lista de fases e os caminhos:

| Agente | Foco |
|---|---|
| `fases-cenario` | fundos, parallax, chão, coisas flutuando, água/horizonte |
| `fases-personagens` | escala, leitura, projéteis, efeitos, fauna do mundo |
| `fases-interface` | texto sobreposto ou cortado, HUD, inglês x português |
| `fases-narrativa` | falas, lore, tom, coerência da introdução com a fase |
| `fases-level-design` | mecânica ensinada, caminho, ritmo, melhores momentos |
| `fases-direcao-arte` | fidelidade ao Tiny Swords, paleta, composição |

Mensagem para cada um: "Valide as fases <lista> (dossiês em skullshift/validacao/dossie, capturas em
skullshift/validacao/capturas[, inglês em skullshift/validacao-en]). Siga
skullshift/scripts/validar/CRITERIOS.md e grave seus achados em
skullshift/validacao/achados/<seu-nome>.md."

Com muitas fases (mais de 12), divida por área: um conjunto de seis agentes por área, cada um
gravando `achados/<nome>-<area>.md`.

## 4. Coordenador

Depois que os seis terminarem, rode `fases-coordenador`. Ele gera `skullshift/validacao/RELATORIO.md`.

## 5. Entrega

Mostre ao usuário o resumo do relatório e o caminho. Não corrija nada sem o usuário pedir; se ele
pedir, siga o "Plano de correção" do relatório e rode a validação de novo nas fases mexidas.

`validacao/` e `validacao-en/` ficam fora do git (capturas usam a arte licenciada do Tiny Swords).
