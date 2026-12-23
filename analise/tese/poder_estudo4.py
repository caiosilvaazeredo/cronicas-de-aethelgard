"""Poder do teste primario do Estudo 4 por reamostragem dos blocos do Estudo 3.

Uso: python analise/tese/poder_estudo4.py saida/e3-fatorial [--saida ARQ]

Usa as 36 sessoes do Estudo 3 com informacao compartilhada (12 blocos de
cenario x representacao x repeticao, cada um com as 3 topologias) e o desfecho do
Estudo 4 (dia da linha unica viva). Reamostra blocos com reposicao ate 42 e roda
os dois Wilcoxon do teste primario (distribuida antes da centralizada E antes da
modular, ambos unilaterais a 0,05).
  efeito inteiro: as diferencas observadas no Estudo 3;
  meio efeito (e 1/4, 1/10): as diferencas (distribuida menos outra) deslocadas de modo que a media
                  caia a essa fracao, com o mesmo ruido (o Wilcoxon e invariante a escala,
                  entao multiplicar por 0,5 nao mudaria nada).
O Estudo 3 usou uma unica atribuicao de tipos por mundo, entao a variancia
entre atribuicoes do Estudo 4 nao entra aqui: o poder e otimista.
"""
import argparse
import json
import sys
from collections import defaultdict
from pathlib import Path

import numpy as np
from scipy import stats

sys.path.insert(0, str(Path(__file__).resolve().parent))
import estudo3 as E3  # noqa: E402
from estudo4 import dia_viva  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("pasta")
ap.add_argument("--saida", default="experimentos/tese/estudo4/poder.json")
ap.add_argument("--reps", type=int, default=2000)
a = ap.parse_args()
rng = np.random.default_rng(20261224)

S = [s for s in E3.carregar([a.pasta]) if s["informacao"] == "compartilhada" and s["modelo"] == "claude-sonnet-5"]
blocos = defaultdict(dict)
for s in S:
    blocos[(s["cenario"], s["representacao"], s["condicao"]["repeticao"])][s["topologia"]] = dia_viva(s)
B = [b for b in blocos.values() if len(b) == 3]
medias = {t: float(np.mean([b[t] for b in B])) for t in ("distribuida", "centralizada", "modular")}
print("blocos", len(B), "medias do dia da linha unica viva:", medias)


def p_menor(dif):
    return 1.0 if np.all(dif == 0) else stats.wilcoxon(dif, alternative="less", method="approx").pvalue


out = {"blocosEstudo3": len(B), "mediasEstudo3": medias, "reps": a.reps}
dc = np.array([b["distribuida"] - b["centralizada"] for b in B], float)
dm = np.array([b["distribuida"] - b["modular"] for b in B], float)
for nome, f in (("efeitoInteiro", 1.0), ("meioEfeito", 0.5), ("umQuartoDoEfeito", 0.25), ("umDecimoDoEfeito", 0.1)):
    ok = 0
    xc, xm = dc - (1 - f) * dc.mean(), dm - (1 - f) * dm.mean()
    for _ in range(a.reps):
        i = rng.integers(0, len(B), 42)
        ok += max(p_menor(xc[i]), p_menor(xm[i])) < 0.05
    out[nome] = ok / a.reps
    print(nome, "poder", out[nome])
Path(a.saida).parent.mkdir(parents=True, exist_ok=True)
Path(a.saida).write_text(json.dumps(out, indent=1, ensure_ascii=False), encoding="utf8")
