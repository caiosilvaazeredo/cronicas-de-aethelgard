# Experimentos da tese (branch tese/estudos-2-3)

| estudo | o que é | como reproduzir | resultado |
|---|---|---|---|
| Estudo 1 | artigo "Narrative Attractors" (44 sessões, métodos 1, 7, 8 e 9) | `python analise/atratores.py experimentos/validacao` | `experimentos/validacao/analise-atratores/` |
| Estudo 2 | reanálise em grafo das mesmas 44 sessões (E1, H1 e H2 piloto) | `python analise/tese/estudo2.py` (gera `.cache-estudo2.json` na 1ª vez) | `experimentos/tese/estudo2/resultados.json` |
| Estudo 3 | fatorial pré-registrado: topologia × cenário × informação × representação | ver `experimentos/tese/estudo3/pre-registro.md` | a coletar |

Arquivos do Estudo 3:
- mundos: `python analise/tese/gerar_mundos.py`, que gera `mundos/t3-*.json`;
- campanhas: `campanhas/tese/e3-fatorial.json` (72 sessões), `e3-robustez-modelo.json` (18) e `e3-piloto-simulado.json` (teste);
- simulador: modos `informacao: separada` e `representacao: grafo` (`core/mundo/motor.ts`, `core/prompts/agente.ts`), testes em `tests/estudo3.test.ts`;
- cálculo de amostra: `python analise/tese/poder_estudo3.py`;
- análise: `python analise/tese/estudo3.py saida/e3-fatorial saida/e3-robustez-modelo`;
- figuras da tese: `python analise/tese/figuras_tese.py`.
