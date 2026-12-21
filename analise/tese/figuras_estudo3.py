"""Figura e analise exploratoria dos resultados do Estudo 3.

Uso: python analise/tese/figuras_estudo3.py
Le:  experimentos/tese/estudo3/resultados/resultados.json (saida de estudo3.py)
Saida:
  experimentos/tese/figuras/estudo3_linha_unica.{png,pdf}
  experimentos/tese/estudo3/resultados/exploratorio_topologia.json

A analise de topologia (Friedman nos 24 blocos e Wilcoxon pareados) NAO estava
no pre-registro: foi calculada depois de conhecidos os dados e e relatada como
exploratoria na tese e no artigo.
"""
import collections
import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from scipy import stats  # noqa: E402

RAIZ = Path(__file__).resolve().parents[2]
RES = RAIZ / "experimentos" / "tese" / "estudo3" / "resultados"
DEST = RAIZ / "experimentos" / "tese" / "figuras"
DEST.mkdir(parents=True, exist_ok=True)
AZUL, LARANJA, AQUA = "#257de0", "#f47230", "#00b894"
TINTA, TINTA2, GRADE = "#191919", "#666666", "#e6e6e6"
plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 9, "axes.edgecolor": TINTA2, "axes.labelcolor": TINTA,
                     "xtick.color": TINTA2, "ytick.color": TINTA2, "axes.spines.top": False, "axes.spines.right": False})

MODELO_PRINCIPAL = "claude-sonnet-5"
DIAS = 12
TOPOLOGIAS = ["distribuida", "modular", "centralizada"]
CORES = {"centralizada": LARANJA, "distribuida": AZUL, "modular": AQUA}
NOMES = {"centralizada": "Centralized", "distribuida": "Distributed", "modular": "Modular"}

r = json.loads((RES / "resultados.json").read_text(encoding="utf8"))
P = [s for s in r["porSessao"] if s["modelo"] == MODELO_PRINCIPAL]

# ------------------------------------------------------------- exploratoria
blocos = collections.defaultdict(dict)
for s in P:
    blocos[(s["cenario"], s["informacao"], s["representacao"], s["repeticao"])][s["topologia"]] = s["diaLinhaUnica"]
c, d, m = ([b[t] for b in blocos.values()] for t in ("centralizada", "distribuida", "modular"))
exp = {
    "nota": "analise exploratoria, nao pre-registrada, calculada depois de conhecidos os dados",
    "blocos": len(blocos),
    "friedman": stats.friedmanchisquare(c, d, m)._asdict(),
    "wilcoxon_centralizada_distribuida": stats.wilcoxon(c, d)._asdict(),
    "wilcoxon_modular_distribuida": stats.wilcoxon(m, d)._asdict(),
    "wilcoxon_centralizada_modular": stats.wilcoxon(c, m)._asdict(),
    "chegaram": {t: {i: sum(1 for s in P if s["topologia"] == t and s["informacao"] == i and s["chegou"])
                     for i in ("compartilhada", "separada")} for t in TOPOLOGIAS},
    "fechamentoMedio": {t: {i: sum(s["fechamento"] for s in P if s["topologia"] == t and s["informacao"] == i) / 12
                            for i in ("compartilhada", "separada")} for t in TOPOLOGIAS},
}
(RES / "exploratorio_topologia.json").write_text(json.dumps(exp, indent=1, ensure_ascii=False, default=float),
                                                 encoding="utf8")

# ------------------------------------------------------------------ figura
fig, axs = plt.subplots(1, 2, figsize=(6.4, 2.6), sharey=True)
for ax, info, titulo in zip(axs, ["compartilhada", "separada"], ["Shared information", "Separate information"]):
    for top in TOPOLOGIAS:
        L = [s for s in P if s["topologia"] == top and s["informacao"] == info]
        dias = list(range(1, DIAS + 1))
        y = [sum(1 for s in L if s["chegou"] and s["diaLinhaUnica"] <= dd) / len(L) for dd in dias]
        n = sum(s["chegou"] for s in L)
        ax.step(dias + [DIAS + 0.6], y + [y[-1]], where="post", color=CORES[top], lw=2,
                label=f"{NOMES[top]} ({n}/{len(L)})")
    ax.set_title(titulo, fontsize=9, color=TINTA)
    ax.set_xlabel("Day")
    ax.set_xticks([2, 4, 6, 8, 10, 12])
    ax.set_xlim(0.8, DIAS + 0.8)
    ax.set_ylim(0, 1.02)
    ax.yaxis.grid(True, color=GRADE, zorder=0)
    ax.legend(frameon=False, fontsize=7.5, loc="upper left")
axs[0].set_ylabel("Sessions with a single storyline")
fig.tight_layout()
for ext in ("pdf", "png"):
    fig.savefig(DEST / f"estudo3_linha_unica.{ext}", dpi=300, bbox_inches="tight")
print(json.dumps({k: v for k, v in exp.items() if k != "fechamentoMedio"}, default=float, ensure_ascii=False)[:800])
