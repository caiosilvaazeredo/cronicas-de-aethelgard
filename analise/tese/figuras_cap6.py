"""Figuras do Capitulo 6 (artefato) e das historias de usuario.

Uso: python analise/tese/figuras_cap6.py
Saida: experimentos/tese/figuras/{grafo_mundo_tipado, espectral_sessao, mockup_us1, mockup_us2, mockup_us3}.{png,pdf}
Os mockups sao prototipos conceituais da ferramenta de design (ainda nao implementada).
"""
import itertools
import json
import sys
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib.patches import FancyBboxPatch, Rectangle  # noqa: E402
import networkx as nx  # noqa: E402
import numpy as np  # noqa: E402

RAIZ = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
import estudo2 as E2  # noqa: E402

DEST = RAIZ / "experimentos" / "tese" / "figuras"
DEST.mkdir(parents=True, exist_ok=True)
AZUL, LARANJA, AQUA, ROXO = "#257de0", "#f47230", "#00b894", "#8e6bd1"
CAT = [AZUL, LARANJA, AQUA, ROXO, "#e0457b", "#c9a227"]
TINTA, TINTA2, GRADE = "#191919", "#666666", "#e6e6e6"
plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 8.5, "axes.edgecolor": TINTA2, "axes.labelcolor": TINTA,
                     "xtick.color": TINTA2, "ytick.color": TINTA2, "axes.spines.top": False, "axes.spines.right": False})


def salvar(fig, nome):
    for ext in ("png", "pdf"):
        fig.savefig(DEST / f"{nome}.{ext}", dpi=300, bbox_inches="tight")
    plt.close(fig)


# ------------------------------------------------------------------ mundo tipado
def posicoes_modular(m):
    ids = m["variantes"]["6"]
    xy = [(-2.2, 1.2), (-2.2, -1.2), (-0.9, 0.0), (0.9, 0.0), (2.2, 1.2), (2.2, -1.2)]
    pos = {a: xy[k] for k, a in enumerate(ids)}
    loc = {a["id"]: a["localInicial"] for a in m["agentes"]}
    for a in ids:  # lugar inicial: para fora do no do agente
        x, y = pos[a]
        pos[loc[a]] = (x * 1.32 + (0.0 if abs(x) > 1.5 else 0), y + (0.9 if y > 0 else -0.9) if abs(x) > 1.5 else y - 1.25)
    return pos


REL_EN = {"divida": "debt", "rivalidade": "rivalry", "testemunha": "witness", "suspeita": "suspicion",
          "negocio": "deal", "protecao": "protection", "promessa": "promise"}


def figura_mundo():
    m = json.loads((RAIZ / "mundos/t3-ferro-modular.json").read_text())
    ids = m["variantes"]["6"]
    nomes = {a["id"]: a["nome"].split()[0] for a in m["agentes"]}
    nl = {l["id"]: l["nome"] for l in m["locais"]}
    G = nx.MultiGraph()
    for a in m["agentes"]:
        G.add_edge(a["id"], a["localInicial"], tipo="start")
    for e in m["grafo"]["arestas"]:
        G.add_edge(e["de"], e["para"], tipo="rel", rel=e["rel"])
        if "onde" in e:
            G.add_edge(e["de"], e["onde"], tipo="anc"); G.add_edge(e["para"], e["onde"], tipo="anc")
    pos = posicoes_modular(m)
    fig, ax = plt.subplots(figsize=(7.2, 4.2))
    for u, v, d in G.edges(data=True):
        (x1, y1), (x2, y2) = pos[u], pos[v]
        if d["tipo"] == "rel":
            ax.plot([x1, x2], [y1, y2], color=TINTA, lw=1.6, zorder=1)
            ax.text((x1 + x2) / 2, (y1 + y2) / 2, REL_EN[d["rel"]], fontsize=7, ha="center", va="center", color=TINTA,
                    bbox=dict(boxstyle="round,pad=0.15", fc="white", ec="none"), zorder=3)
        elif d["tipo"] == "anc":
            ax.plot([x1, x2], [y1, y2], color=AQUA, lw=1.1, ls=(0, (3, 2)), zorder=1)
        else:
            ax.plot([x1, x2], [y1, y2], color="#bbbbbb", lw=0.9, zorder=0)
    for n in G.nodes:
        x, y = pos[n]
        if n in ids:
            ax.scatter(x, y, s=900, color=AZUL, edgecolors="white", linewidths=1.5, zorder=4)
            ax.text(x, y, nomes[n], color="white", fontsize=6.3, ha="center", va="center", weight="bold", zorder=5)
        else:
            ax.scatter(x, y, s=170, marker="s", color=AQUA, edgecolors="white", linewidths=1.2, zorder=4)
            ax.text(x, y - 0.3, nl[n], fontsize=6.5, ha="center", va="top", color=TINTA2, zorder=5)
    ax.text(-1.55, 2.25, "module A", color=TINTA2, fontsize=8, ha="center")
    ax.text(1.55, 2.25, "module B", color=TINTA2, fontsize=8, ha="center")
    ax.set_xlim(-3.6, 3.6); ax.set_ylim(-3.0, 2.6); ax.axis("off"); ax.set_aspect("equal")
    h = [plt.Line2D([], [], marker="o", ls="", color=AZUL, ms=9, label="Agent"),
         plt.Line2D([], [], marker="s", ls="", color=AQUA, ms=7, label="Place"),
         plt.Line2D([], [], color=TINTA, lw=1.6, label="Premise relation (typed)"),
         plt.Line2D([], [], color=AQUA, lw=1.1, ls=(0, (3, 2)), label="Relation anchored in place"),
         plt.Line2D([], [], color="#bbbbbb", lw=0.9, label="Starts in")]
    ax.legend(handles=h, loc="lower center", ncol=3, frameon=False, fontsize=7, bbox_to_anchor=(0.5, -0.1))
    salvar(fig, "grafo_mundo_tipado")


# ------------------------------------------------------------------ leitura espectral de uma sessao real
def figura_espectral():
    S = E2.obter_cache(RAIZ / ".cache-estudo2.json")
    s = next(x for x in S if x["metodo"].startswith("v1") and x["sessao"].startswith("vale-silente_claude-cli-claude-sonnet-4-6_nao"))
    w = json.loads((RAIZ / f"mundos/{s['mundo']}.json").read_text())
    ativos = w["variantes"]["6"]
    nomes = {a["id"]: a["nome"].split()[0] for a in w["agentes"]}
    ev = s["eventos"]; causais = E2.arestas_causais(ev)
    por = {e["id"]: e for e in ev}
    dias = [2, 3, 4, 5]
    fig = plt.figure(figsize=(7.4, 4.6))
    gs = fig.add_gridspec(2, 4, height_ratios=[2.3, 1.2], hspace=0.45, wspace=0.12)
    zeros, linhas = [], []
    for d in range(1, 8):
        nos = [e["id"] for e in ev if e["dia"] <= d]
        G = nx.Graph(); G.add_nodes_from(nos); G.add_edges_from((a, b) for a, b in causais if a in G and b in G)
        L = nx.laplacian_matrix(G, nodelist=nos).toarray().astype(float)
        zeros.append(int(np.sum(np.abs(np.linalg.eigvalsh(L)) < 1e-8)))
        linhas.append(sum(1 for c in nx.connected_components(G) if len(c) >= 2))
    for k, d in enumerate(dias):
        ax = fig.add_subplot(gs[0, k])
        nos = [e["id"] for e in ev if e["dia"] <= d]
        G = nx.Graph(); G.add_nodes_from(nos); G.add_edges_from((a, b) for a, b in causais if a in G and b in G)
        comps = sorted([c for c in nx.connected_components(G) if len(c) >= 2], key=lambda c: min(por[x]["dia"] for x in c))
        cor = {}
        for i, c in enumerate(comps):
            for x in c:
                cor[x] = CAT[i % len(CAT)]
        pos = {e["id"]: (e["dia"], -ativos.index(e["autorId"])) for e in ev if e["dia"] <= d and e["autorId"] in ativos}
        for a, b in G.edges:
            if a in pos and b in pos:
                ax.annotate("", xy=pos[b] if por[b]["dia"] > por[a]["dia"] else pos[a],
                            xytext=pos[a] if por[b]["dia"] > por[a]["dia"] else pos[b],
                            arrowprops=dict(arrowstyle="-|>", color="#9a9a9a", lw=0.6, mutation_scale=6, shrinkA=4, shrinkB=4))
        for n, (x, y) in pos.items():
            ax.scatter(x, y, s=36, color=cor.get(n, "white"), edgecolors=cor.get(n, TINTA2), linewidths=0.9, zorder=3)
        ax.set_xlim(0.5, 5.5); ax.set_ylim(-5.6, 0.6)
        ax.set_xticks(range(1, 6)); ax.tick_params(labelsize=7)
        ax.set_yticks([-i for i in range(len(ativos))])
        ax.set_yticklabels([nomes[a] for a in ativos] if k == 0 else [], fontsize=7)
        ax.set_title(f"Day {d}: {len(comps)} storyline{'s' if len(comps) != 1 else ''}", fontsize=8.5, color=TINTA)
        ax.spines["left"].set_visible(k == 0)
        if k == 0:
            ax.set_xlabel("day", fontsize=7)
    ax = fig.add_subplot(gs[1, :])
    x = np.arange(1, 8)
    ax.step(x, zeros, where="mid", color=AZUL, lw=2, label="Multiplicity of eigenvalue 0 of $L_S^t$")
    ax.step(x, linhas, where="mid", color=LARANJA, lw=2, ls=(0, (4, 2)), label="Storylines (components with $\\geq 2$ events)")
    ax.set_xlabel("Day"); ax.set_ylabel("Count"); ax.set_xticks(x)
    ax.yaxis.grid(True, color=GRADE); ax.legend(frameon=False, fontsize=7.5, loc="upper right")
    salvar(fig, "espectral_sessao")
    return s["sessao"], zeros, linhas


# ------------------------------------------------------------------ mockups das historias de usuario
def janela(ax, titulo):
    ax.set_xlim(0, 100); ax.set_ylim(0, 60); ax.axis("off")
    ax.add_patch(FancyBboxPatch((0.5, 0.5), 99, 59, boxstyle="round,pad=0,rounding_size=2", fc="white", ec="#9a9a9a", lw=1))
    ax.add_patch(Rectangle((0.5, 54), 99, 5.5, fc="#f0f0f0", ec="none"))
    for i, c in enumerate(["#f47230", "#c9a227", "#00b894"]):
        ax.scatter(3 + i * 2.5, 56.8, s=14, color=c)
    ax.text(50, 56.8, titulo, ha="center", va="center", fontsize=8, color=TINTA)
    ax.text(97, 1.8, "conceptual mockup", ha="right", fontsize=6, color=TINTA2, style="italic")


def mini_mundo(ax, x0, y0, esc, destaque=None, rotulos=True):
    xy = [(-2.2, 1.2), (-2.2, -1.2), (-0.9, 0.0), (0.9, 0.0), (2.2, 1.2), (2.2, -1.2)]
    ar = [(0, 1), (1, 2), (2, 0), (3, 4), (4, 5), (5, 3), (2, 3)]
    for a, b in ar:
        ax.plot([x0 + xy[a][0] * esc, x0 + xy[b][0] * esc], [y0 + xy[a][1] * esc, y0 + xy[b][1] * esc],
                color=LARANJA if destaque and (a, b) in destaque else TINTA2, lw=2.2 if destaque and (a, b) in destaque else 1.1)
    for k, (x, y) in enumerate(xy):
        ax.scatter(x0 + x * esc, y0 + y * esc, s=140, color=AZUL, edgecolors="white", zorder=3)
        if rotulos:
            ax.text(x0 + x * esc, y0 + y * esc, str(k), color="white", fontsize=6.5, ha="center", va="center", zorder=4)
    ax.scatter(x0, y0 - 1.0 * esc, s=70, marker="s", color=AQUA, zorder=3)
    ax.plot([x0 - 0.9 * esc, x0, x0 + 0.9 * esc], [y0, y0 - 1.0 * esc, y0], color=AQUA, lw=1, ls=(0, (3, 2)))


def mockups():
    # US1: compor o mundo e ver a estrutura
    fig, ax = plt.subplots(figsize=(6.4, 3.8)); janela(ax, "World designer: Vila do Ferro (modular)")
    ax.add_patch(Rectangle((2, 4), 22, 48, fc="#f7f7f7", ec="#dddddd"))
    for i, t in enumerate(["Characters (6)", "Places (6)", "Relations (7)", "+ add relation", "Topology preset", "  centralized", "  distributed", "  modular  ✓"]):
        ax.text(4, 48 - i * 5.2, t, fontsize=7, color=AZUL if t.startswith("+") else TINTA)
    mini_mundo(ax, 52, 30, 7.5)
    tp = json.loads((RAIZ / "mundos/t3-ferro-modular.json").read_text())["topologia"]
    ax.add_patch(Rectangle((74, 18), 24, 34, fc="#f7f7f7", ec="#dddddd"))
    ax.text(76, 48, "Structure", fontsize=7.5, weight="bold", color=TINTA)
    for i, (k, v) in enumerate([("\u03bb\u2082", tp["lambda2Agentes"]), ("modularity", tp["modularidade"]),
                                ("centraliz.", tp["centralizacaoGrau"]), ("mean dist.", tp["distanciaMedia"])]):
        ax.text(76, 42 - i * 6, k, fontsize=6.8, color=TINTA2); ax.text(96.5, 42 - i * 6, f"{v:.2f}", fontsize=7.5, ha="right", color=TINTA, weight="bold")
    salvar(fig, "mockup_us1")
    # US2: previsao antes de simular
    fig, ax = plt.subplots(figsize=(6.4, 3.8)); janela(ax, "Predicted story structure (before simulation)")
    mini_mundo(ax, 25, 30, 6.5, destaque={(0, 1), (1, 2), (2, 0)})
    ax.text(25, 12, "first couplings expected inside module A", fontsize=6.8, ha="center", color=LARANJA)
    ax.add_patch(Rectangle((52, 8), 46, 44, fc="#f7f7f7", ec="#dddddd"))
    ax.text(54, 48, "Expected order of coupling", fontsize=7.5, weight="bold", color=TINTA)
    for i, (par, dia) in enumerate([("0 – 1", 2.4), ("1 – 2", 2.6), ("3 – 4", 2.7), ("2 – 3 (bridge)", 4.1), ("0 – 5", 6.3)]):
        y = 42 - i * 5.5
        ax.text(54, y, par, fontsize=7, color=TINTA)
        ax.add_patch(Rectangle((72, y - 1.2), dia * 2.8, 2.6, fc=AZUL, ec="none"))
        ax.text(73 + dia * 2.8, y, f"day {dia:.1f}", fontsize=6.5, va="center", color=TINTA2)
    ax.text(54, 13, "Likely fusion place: bridge place (mirante)", fontsize=7, color=TINTA)
    ax.text(54, 9.5, "Expected single storyline: day 6 to 8", fontsize=7, color=TINTA)
    ax.text(3, 1.8, "values are illustrative", fontsize=6, style="italic", color=TINTA2)
    salvar(fig, "mockup_us2")
    # US3: comparar previsto e simulado
    fig, ax = plt.subplots(figsize=(6.4, 3.8)); janela(ax, "Prediction vs. simulation (12 sessions)")
    ax2 = fig.add_axes([0.17, 0.24, 0.34, 0.5])
    rng = np.random.default_rng(1); p = np.linspace(2, 7, 15); o = p + rng.normal(0, 0.9, 15)
    ax2.scatter(p, o, s=14, color=AZUL); ax2.plot([1.5, 7.5], [1.5, 7.5], color=GRADE)
    ax2.set_xlabel("predicted first-coupling day", fontsize=6.5); ax2.set_ylabel("observed", fontsize=6.5)
    ax2.tick_params(labelsize=6)
    ax2.text(0.04, 0.92, "illustrative values", transform=ax2.transAxes, fontsize=5.8, color=TINTA2, style="italic")
    ax.add_patch(Rectangle((56, 10), 42, 40, fc="#f7f7f7", ec="#dddddd"))
    for i, (k, v) in enumerate([("Spearman ρ (pairs)", "0.71"), ("Fusions at bridge place", "38%"), ("  expected by chance", "17%"), ("Sessions reaching 1 storyline", "9 / 12")]):
        ax.text(58, 45 - i * 7, k, fontsize=7, color=TINTA2); ax.text(96.5, 45 - i * 7, v, fontsize=8, ha="right", weight="bold", color=TINTA)
    ax.text(58, 14, "values are illustrative", fontsize=6, style="italic", color=TINTA2)
    salvar(fig, "mockup_us3")


if __name__ == "__main__":
    figura_mundo()
    print(figura_espectral())
    mockups()
