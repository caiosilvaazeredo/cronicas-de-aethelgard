"""Figuras dos Estudos 2 e 3 para a tese (PNG 300 dpi e PDF).

Uso: python analise/tese/figuras_tese.py
"""
import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import networkx as nx  # noqa: E402
import numpy as np  # noqa: E402

RAIZ = Path(__file__).resolve().parents[2]
DEST = RAIZ / "experimentos" / "tese" / "figuras"
DEST.mkdir(parents=True, exist_ok=True)
AZUL, LARANJA, AQUA = "#257de0", "#f47230", "#00b894"
TINTA, TINTA2, GRADE = "#191919", "#666666", "#e6e6e6"
plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 9, "axes.edgecolor": TINTA2, "axes.labelcolor": TINTA,
                     "xtick.color": TINTA2, "ytick.color": TINTA2, "axes.spines.top": False, "axes.spines.right": False})


def salvar(fig, nome):
    for ext in ("png", "pdf"):
        fig.savefig(DEST / f"{nome}.{ext}", dpi=300, bbox_inches="tight")
    plt.close(fig)


r2 = json.loads((RAIZ / "experimentos/tese/estudo2/resultados.json").read_text())

# ---- Figura 1: decomposicao da variancia (Estudo 2, H1)
dec = r2["H1"]["resumo"]["decomposicao"]
mundos = [("porto-das-brumas", "Porto das Brumas"), ("vale-silente", "Vale Silente")]
fig, ax = plt.subplots(figsize=(5.2, 2.9))
w = 0.34
for k, (mid, nome) in enumerate(mundos):
    d = dec[mid]
    for j, (chave, nulo, cor, rot) in enumerate([("eta2Par", "eta2ParNulo", AZUL, "Character pair (world)"),
                                                ("eta2ParXModelo", "eta2ParXModeloNulo", LARANJA, "Pair × model")]):
        x = k + (j - 0.5) * (w + 0.04)
        ax.bar(x, d[chave], w, color=cor, label=rot if k == 0 else None, zorder=2)
        ax.plot([x - w / 2, x + w / 2], [d[nulo]] * 2, color=TINTA, lw=1.2, ls=(0, (2, 1.5)), zorder=3,
                label="Permutation null (mean)" if k == 0 and j == 0 else None)
        ax.text(x, d[chave] + 0.012, f"{d[chave]:.2f}", ha="center", va="bottom", fontsize=8, color=TINTA)
ax.set_xticks(range(len(mundos)), [n for _, n in mundos])
ax.set_ylabel("Share of variance (η²)")
ax.set_ylim(0, 0.52)
ax.yaxis.grid(True, color=GRADE, zorder=0)
ax.legend(frameon=False, fontsize=8, loc="upper center", ncol=3, bbox_to_anchor=(0.5, -0.12))
salvar(fig, "estudo2_variancia_par")

# ---- Figura 2: curvas ROC (Estudo 2, H2)
pares = json.loads((RAIZ / "experimentos/tese/estudo2/pares_linhas.json").read_text())
y = np.array([p["funde"] for p in pares])


def roc(score):
    s = np.asarray(score, float)
    lim = np.unique(s)[::-1]
    tpr = [0.0]; fpr = [0.0]
    for t in lim:
        pred = s >= t
        tpr.append((pred & (y == 1)).sum() / (y == 1).sum()); fpr.append((pred & (y == 0)).sum() / (y == 0).sum())
    return np.array(fpr), np.array(tpr)


fig, ax = plt.subplots(figsize=(3.6, 3.4))
ax.plot([0, 1], [0, 1], color=GRADE, lw=1)
h2 = r2["H2"]
for chave, cor, rot in [("lambda2Dia", AZUL, "Algebraic connectivity"), ("contatoDia", LARANJA, "Same-day contacts"),
                        ("premissa", AQUA, "Premise link")]:
    fx, ty = roc([p[chave] for p in pares])
    ax.plot(fx, ty, color=cor, lw=2, label=f"{rot} (AUC {h2[chave]['auc']:.2f})")
ax.set_xlabel("False positive rate"); ax.set_ylabel("True positive rate")
ax.set_xlim(0, 1); ax.set_ylim(0, 1.01); ax.set_aspect("equal")
ax.legend(frameon=False, fontsize=7.5, loc="lower right")
salvar(fig, "estudo2_roc_fusao")

# ---- Figura 3: as tres topologias do Estudo 3 (cenario Vila do Ferro)
fig, axs = plt.subplots(1, 3, figsize=(7.2, 2.6))
nomes_t = {"centralizada": "Centralized", "distribuida": "Distributed", "modular": "Modular"}
for ax, t in zip(axs, ["centralizada", "distribuida", "modular"]):
    m = json.loads((RAIZ / f"mundos/t3-ferro-{t}.json").read_text())
    ids = m["variantes"]["6"]
    G = nx.Graph(); G.add_nodes_from(ids)
    lug = set()
    for e in m["grafo"]["arestas"]:
        G.add_edge(e["de"], e["para"], tipo="agente")
        if "onde" in e:
            lug.add(e["onde"]); G.add_edge(e["de"], e["onde"], tipo="lugar"); G.add_edge(e["para"], e["onde"], tipo="lugar")
    if t == "modular":
        xy = [(-1.2, 0.75), (-1.2, -0.75), (-0.45, 0.0), (0.45, 0.0), (1.2, 0.75), (1.2, -0.75)]
        pos = {a: xy[k] for k, a in enumerate(ids)}
    else:
        ang = {a: np.pi / 2 - 2 * np.pi * k / 6 for k, a in enumerate(ids)}
        pos = {a: (np.cos(v), np.sin(v)) for a, v in ang.items()}
    for l in lug:
        viz = [n for n in G[l]]
        c = np.mean([pos[v] for v in viz], axis=0)
        if t == "modular":
            pos[l] = tuple(c + (np.array([0.0, -0.55]) if np.linalg.norm(c) < 0.05 else 0))
        else:
            pos[l] = tuple(c * (0.35 if np.linalg.norm(c) > 0.05 else 1) + (np.array([0.0, -0.12]) if t == "centralizada" else 0))
    ea = [(u, v) for u, v, d in G.edges(data=True) if d["tipo"] == "agente"]
    el = [(u, v) for u, v, d in G.edges(data=True) if d["tipo"] == "lugar"]
    nx.draw_networkx_edges(G, pos, edgelist=el, ax=ax, edge_color=AQUA, width=1, style=(0, (2, 2)))
    nx.draw_networkx_edges(G, pos, edgelist=ea, ax=ax, edge_color=TINTA2, width=1.5)
    nx.draw_networkx_nodes(G, pos, nodelist=ids, ax=ax, node_color=AZUL, node_size=150, edgecolors="white", linewidths=1.5)
    nx.draw_networkx_nodes(G, pos, nodelist=list(lug), ax=ax, node_color=AQUA, node_shape="s", node_size=90,
                           edgecolors="white", linewidths=1.5)
    for k, a in enumerate(ids):
        x, y_ = pos[a]
        dx, dy = (0, 0.3 if y_ >= 0 else -0.3) if t == "modular" else (x * 0.27, y_ * 0.22)
        ax.text(x + dx, y_ + dy, str(k), ha="center", va="center", fontsize=8, color=TINTA)
    tp = m["topologia"]
    ax.set_title(f"{nomes_t[t]}\nλ₂ = {tp['lambda2Agentes']:.2f}, Q = {tp['modularidade']:.2f}, C = {tp['centralizacaoGrau']:.2f}",
                 fontsize=8.5, color=TINTA)
    ax.set_xlim(-1.45, 1.45); ax.set_ylim(-1.45, 1.45); ax.axis("off"); ax.set_aspect("equal")
h = [plt.Line2D([], [], marker="o", ls="", color=AZUL, label="Character"),
     plt.Line2D([], [], marker="s", ls="", color=AQUA, label="Anchor place"),
     plt.Line2D([], [], color=TINTA2, lw=1.5, label="Premise relation"),
     plt.Line2D([], [], color=AQUA, lw=1, ls=(0, (2, 2)), label="Relation anchored in place")]
fig.legend(handles=h, loc="lower center", ncol=4, frameon=False, fontsize=7.5, bbox_to_anchor=(0.5, -0.04))
salvar(fig, "estudo3_topologias")
print(sorted(p.name for p in DEST.iterdir()))
