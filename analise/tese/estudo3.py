"""Analise pre-registrada do Estudo 3 (experimentos/tese/estudo3/pre-registro.md).

Uso:
    python analise/tese/estudo3.py <pasta-campanha> [<pasta-robustez>] [--saida DIR]

Le as sessoes com analise/tese/reanalisar.ts e calcula as analises P1 a P7 e
H1 do pre-registro. Nenhuma decisao de analise depende dos dados: os testes,
os desfechos, as direcoes e a correcao de Holm estao fixados abaixo e no
pre-registro.
"""

from __future__ import annotations

import argparse
import itertools
import json
import subprocess
import sys
from collections import defaultdict
from pathlib import Path

import networkx as nx
import numpy as np
from scipy import stats

RAIZ = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
import estudo2 as E2  # noqa: E402

RNG = np.random.default_rng(20261212)
ORDEM_TOPOLOGIA = {"centralizada": 0, "distribuida": 1, "modular": 2}  # previsao de P1
NPERM = 5000


# ------------------------------------------------------------------ carga
def carregar(pastas: list[str]) -> list[dict]:
    out = subprocess.run(["npx", "tsx", "analise/tese/reanalisar.ts", *pastas], cwd=RAIZ,
                         check=True, capture_output=True, text=True).stdout
    S = json.loads(out)
    for s in S:
        w = json.loads((RAIZ / "mundos" / f"{s['mundo']}.json").read_text(encoding="utf8"))
        s["mundoCfg"] = w
        c = s["condicao"]
        s["topologia"] = w["topologia"]["tipo"]
        s["cenario"] = w["topologia"]["cenario"]
        s["informacao"] = c.get("informacao", "compartilhada")
        s["representacao"] = c.get("representacao", "texto")
        s["bloco"] = (s["cenario"], s["informacao"], s["representacao"], c["repeticao"], s["modelo"])
    return S


# ------------------------------------------------------------------ mundo
def ativos(w: dict) -> list[str]:
    return w["variantes"]["6"]


def distancias_mundo(w: dict) -> np.ndarray:
    """Distancia entre agentes no grafo de premissas (agente-agente)."""
    ids = ativos(w)
    G = nx.Graph(); G.add_nodes_from(ids)
    G.add_edges_from((e["de"], e["para"]) for e in w["grafo"]["arestas"])
    sp = dict(nx.all_pairs_shortest_path_length(G))
    n = len(ids)
    D = np.zeros((n, n))
    for i, j in itertools.combinations(range(n), 2):
        D[i, j] = D[j, i] = sp[ids[i]].get(ids[j], n)
    return D


def ligados_fn(S: list[dict]):
    pares = {}
    for s in S:
        w = s["mundoCfg"]
        pares[s["mundo"]] = {frozenset((e["de"], e["para"])) for e in w["grafo"]["arestas"]}
    return lambda mundo, a, b: frozenset((a, b)) in pares[mundo]


def modulos(w: dict) -> dict[str, int] | None:
    if w["topologia"]["tipo"] != "modular":
        return None
    ids = ativos(w)
    return {a: (0 if k < 3 else 1) for k, a in enumerate(ids)}


def lugar_alvo(w: dict) -> str | None:
    """Ponte (modular) ou centro (centralizada): o lugar em que a previsao P3 aposta."""
    t = w["topologia"]["tipo"]
    if t == "modular":
        return next(e["onde"] for e in w["grafo"]["arestas"] if e["rel"] == "testemunha")
    if t == "centralizada":
        return w["topologia"]["lugaresDeAncora"][0]
    return None


# ------------------------------------------------------------------ desfechos por sessao
def desfechos(s: dict) -> dict:
    T = s["linhagem"]["tramas"].values()
    nasc = [t for t in T if t["origem"] == "nascimento"]

    def vivas(d):
        return sum(1 for t in nasc if t["nasceuEm"] <= d and (t["fundiuEm"] is None or t["fundiuEm"] > d))

    dia_unica = next((d for d in range(2, s["dias"] + 1) if vivas(d) == 1), s["dias"] + 1)
    N = len(nasc)
    C = sum(1 for t in nasc if t["fechouEm"] is not None and (t["fundiuEm"] is None or t["fechouEm"] < t["fundiuEm"]))
    F = sum(1 for t in nasc if t["fundiuEm"] is not None and (t["fechouEm"] is None or t["fundiuEm"] <= t["fechouEm"]))
    ev = s["eventos"]
    causas = [len(e.get("causadoPor") or []) for e in ev if e["dia"] > 1]
    w = s["mundoCfg"]
    ids = ativos(w)
    _, Tm = E2.acoplamento(ev, ids)
    D = distancias_mundo(w)
    d_, t_ = E2._sup(D), E2._sup(Tm)
    rho = stats.spearmanr(d_, t_).statistic if np.std(t_) > 0 and np.std(d_) > 0 else np.nan
    mod = modulos(w)
    dentro_fora = None
    if mod:
        dentro = [Tm[i, j] for i, j in itertools.combinations(range(len(ids)), 2) if mod[ids[i]] == mod[ids[j]]]
        fora = [Tm[i, j] for i, j in itertools.combinations(range(len(ids)), 2) if mod[ids[i]] != mod[ids[j]]]
        dentro_fora = float(np.mean(fora) - np.mean(dentro))
    alvo = lugar_alvo(w)
    lugar = None
    if alvo:
        fus = {f for t in s["linhagem"]["tramas"].values() for f in t["fundidaPorEventos"]}
        loc = {e["id"]: e.get("local") for e in ev}
        if fus:
            lugar = float(np.mean([loc.get(f) == alvo for f in fus]) - np.mean([e.get("local") == alvo for e in ev]))
    return {"diaLinhaUnica": dia_unica, "chegou": dia_unica <= s["dias"], "nascidas": N,
            "fechamento": C / N if N else np.nan, "fusao": F / N if N else np.nan,
            "causasPorEvento": float(np.mean(causas)) if causas else np.nan,
            "rhoDistanciaPrimeiroDia": float(rho), "foraMenosDentro": dentro_fora, "lugarAlvoExcesso": lugar}


# ------------------------------------------------------------------ testes
def p1_tendencia(S, chave="diaLinhaUnica"):
    """Spearman entre a ordem prevista da topologia e o desfecho, com permutacao
    da topologia dentro de cada bloco (cenario x informacao x representacao x repeticao)."""
    blocos = defaultdict(list)
    for k, s in enumerate(S):
        blocos[s["bloco"]].append(k)
    x = np.array([ORDEM_TOPOLOGIA[s["topologia"]] for s in S], float)
    y = np.array([s["desf"][chave] for s in S], float)
    rho = stats.spearmanr(x, y).statistic
    cont = 0
    for _ in range(NPERM):
        xp = x.copy()
        for idx in blocos.values():
            xp[idx] = RNG.permutation(x[idx])
        cont += stats.spearmanr(xp, y).statistic >= rho
    medias = {t: float(np.mean([s["desf"][chave] for s in S if s["topologia"] == t])) for t in ORDEM_TOPOLOGIA}
    return {"rho": float(rho), "pUnilateral": (cont + 1) / (NPERM + 1), "mediaPorTopologia": medias, "n": len(S)}


def pareado(S, fator, nivel_a, nivel_b, chave, alternativa):
    """Wilcoxon pareado: mesma celula exceto o fator (mesmo mundo, repeticao e demais fatores)."""
    por = {}
    for s in S:
        k = (s["mundo"], s["condicao"]["repeticao"], s["modelo"],
             *(s[f] for f in ("informacao", "representacao") if f != fator))
        por.setdefault(k, {})[s[fator]] = s["desf"][chave]
    pares = [(v[nivel_a], v[nivel_b]) for v in por.values() if nivel_a in v and nivel_b in v
             and not (np.isnan(v[nivel_a]) or np.isnan(v[nivel_b]))]
    a, b = np.array(pares).T if pares else (np.array([]), np.array([]))
    if len(a) == 0 or np.all(a == b):
        return {"n": len(a), "p": None}
    w = stats.wilcoxon(a, b, alternative=alternativa)
    return {"n": int(len(a)), "mediaA": float(a.mean()), "mediaB": float(b.mean()), "difMediana": float(np.median(a - b)),
            "p": float(w.pvalue), "alternativa": alternativa, "niveis": [nivel_a, nivel_b]}


def maior_que_zero(vals):
    v = np.array([x for x in vals if x is not None and not np.isnan(x)])
    if len(v) == 0 or np.all(v == 0):
        return {"n": int(len(v)), "p": None}
    return {"n": int(len(v)), "media": float(v.mean()), "mediana": float(np.median(v)), "positivos": int((v > 0).sum()),
            "p": float(stats.wilcoxon(v, alternative="greater").pvalue)}


def holm(ps: dict[str, float | None]) -> dict[str, float | None]:
    validos = sorted(((p, k) for k, p in ps.items() if p is not None))
    m = len(validos); out = {k: None for k in ps}; acum = 0.0
    for i, (p, k) in enumerate(validos):
        acum = max(acum, min(1.0, (m - i) * p)); out[k] = acum
    return out


def h1_mundo_vs_modelo(S):
    """Decomposicao da variancia do acoplamento por par: par (mundo) e par x modelo,
    so nas celulas presentes nos dois modelos (compartilhada, texto)."""
    out = {}
    sub = [s for s in S if s["informacao"] == "compartilhada" and s["representacao"] == "texto"]
    if len({s["modelo"] for s in sub}) < 2:
        return {"nota": "precisa do braco de robustez (segundo modelo)"}
    for mid in sorted({s["mundo"] for s in sub}):
        ss = [s for s in sub if s["mundo"] == mid]
        lin = []
        for s in ss:
            Y, _ = E2.acoplamento(s["eventos"], ativos(s["mundoCfg"]))
            y = E2._sup(Y); z = (y - y.mean()) / y.std() if y.std() > 0 else y * 0
            lin.append((s["sessao"], s["modelo"], z))
        out[mid] = decompor(lin)
    ex_par = np.mean([v["eta2Par"] - v["eta2ParNulo"] for v in out.values()])
    ex_int = np.mean([v["eta2ParXModelo"] - v["eta2ParXModeloNulo"] for v in out.values()])
    return {"porMundo": out, "excessoParMedio": float(ex_par), "excessoParXModeloMedio": float(ex_int),
            "previsaoConfirmada": bool(ex_par > ex_int)}


def decompor(lin):
    Z = np.array([z for _, _, z in lin]); mods = [m for _, m, _ in lin]
    gm = Z.mean(); ss_tot = ((Z - gm) ** 2).sum()

    def ss_par(Zm):
        return Zm.shape[0] * ((Zm.mean(0) - gm) ** 2).sum()

    def ss_cel(Zm, ms):
        tot = 0.0
        for m in set(ms):
            idx = [k for k, x in enumerate(ms) if x == m]
            tot += len(idx) * ((Zm[idx].mean(0) - gm) ** 2).sum()
        return tot

    sp = ss_par(Z); si = ss_cel(Z, mods) - sp
    nul_i = [(ss_cel(Z, list(RNG.permutation(mods))) - sp) / ss_tot for _ in range(2000)]
    nul_p = [ss_par(np.array([RNG.permutation(r) for r in Z])) / ss_tot for _ in range(2000)]
    return {"sessoes": len(lin), "eta2Par": float(sp / ss_tot), "eta2ParNulo": float(np.mean(nul_p)),
            "pPar": float((np.sum(np.array(nul_p) >= sp / ss_tot) + 1) / 2001),
            "eta2ParXModelo": float(si / ss_tot), "eta2ParXModeloNulo": float(np.mean(nul_i)),
            "pParXModelo": float((np.sum(np.array(nul_i) >= si / ss_tot) + 1) / 2001)}


# ------------------------------------------------------------------ main
def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("pastas", nargs="+")
    ap.add_argument("--saida", default=str(RAIZ / "experimentos" / "tese" / "estudo3" / "resultados"))
    a = ap.parse_args()
    S = carregar(a.pastas)
    for s in S:
        s["desf"] = desfechos(s)
    principal = [s for s in S if s["modelo"] == "claude-sonnet-5"] or S
    if principal is S:
        modelos = sorted({s["modelo"] for s in S})
        principal = [s for s in S if s["modelo"] == modelos[0]]
    out: dict = {"sessoes": len(S), "principal": len(principal),
                 "modelos": sorted({s["modelo"] for s in S})}

    # primarias
    r = {}
    r["P1_topologiaTempo"] = p1_tendencia(principal)
    r["P2_distanciaPrimeiroDia"] = maior_que_zero([s["desf"]["rhoDistanciaPrimeiroDia"] for s in principal])
    regs = [x for s in principal for x in E2.pares_de_linhas(s, ligados_fn(principal))]
    y = np.array([x["funde"] for x in regs]); g = np.array([x["sessao"] for x in regs])
    p4 = {"paresDia": len(regs), "fusoes": int(y.sum())}
    if len(regs) and 0 < y.sum() < len(y):
        for k in ("lambda2Dia", "contatoDia", "premissa"):
            sc = np.array([x[k] for x in regs], float)
            p4[k] = {"auc": E2.auc(sc, y), "ic95": E2.auc_ic(sc, y, grupos=g)}
        A_ = np.array([x["lambda2Dia"] for x in regs], float); B_ = np.array([x["contatoDia"] for x in regs], float)
        gs = np.unique(g); por = {k: np.where(g == k)[0] for k in gs}; ds = []
        for _ in range(2000):
            i = np.concatenate([por[k] for k in RNG.choice(gs, len(gs))])
            ds.append(E2.auc(A_[i], y[i]) - E2.auc(B_[i], y[i]))
        ds = np.array(ds)
        p4["difLambda2DiaContatoDia"] = {"dif": p4["lambda2Dia"]["auc"] - p4["contatoDia"]["auc"],
                                         "ic95": [float(np.percentile(ds, 2.5)), float(np.percentile(ds, 97.5))],
                                         "pUnilateral": float(np.mean(ds <= 0))}
        p4["p"] = p4["difLambda2DiaContatoDia"]["pUnilateral"]
    r["P4_sinalEspectral"] = p4
    r["P6a_informacaoTempo"] = pareado(principal, "informacao", "separada", "compartilhada", "diaLinhaUnica", "greater")
    ps = {"P1": r["P1_topologiaTempo"]["pUnilateral"], "P2": r["P2_distanciaPrimeiroDia"]["p"],
          "P4": p4.get("p"), "P6a": r["P6a_informacaoTempo"]["p"]}
    out["primarias"] = r
    out["holm"] = holm(ps)

    # secundarias
    sec = {}
    mod = [s for s in principal if s["topologia"] == "modular"]
    cen = [s for s in principal if s["topologia"] == "centralizada"]
    sec["P3a_modularForaMenosDentro"] = maior_que_zero([s["desf"]["foraMenosDentro"] for s in mod])
    sec["P3b_modularPonte"] = maior_que_zero([s["desf"]["lugarAlvoExcesso"] for s in mod])
    sec["P3c_centralizadaCentro"] = maior_que_zero([s["desf"]["lugarAlvoExcesso"] for s in cen])
    sec["P5a_representacaoTempo"] = pareado(principal, "representacao", "grafo", "texto", "diaLinhaUnica", "two-sided")
    sec["P5b_representacaoAderencia"] = pareado(principal, "representacao", "grafo", "texto", "rhoDistanciaPrimeiroDia", "greater")
    sec["P6b_informacaoFechamento"] = pareado(principal, "informacao", "separada", "compartilhada", "fechamento", "greater")
    sec["P6c_informacaoCausas"] = pareado(principal, "informacao", "separada", "compartilhada", "causasPorEvento", "less")
    sec["P7_topologiaPorInformacao"] = {inf: p1_tendencia([s for s in principal if s["informacao"] == inf])
                                        for inf in ("compartilhada", "separada")}
    sec["H1_mundoVsModelo"] = h1_mundo_vs_modelo(S)
    out["secundarias"] = sec
    out["porSessao"] = [{"sessao": s["sessao"], "mundo": s["mundo"], "modelo": s["modelo"], "topologia": s["topologia"],
                         "cenario": s["cenario"], "informacao": s["informacao"], "representacao": s["representacao"],
                         "repeticao": s["condicao"]["repeticao"], **s["desf"]} for s in S]
    dest = Path(a.saida); dest.mkdir(parents=True, exist_ok=True)
    (dest / "resultados.json").write_text(json.dumps(out, indent=1, ensure_ascii=False, default=float), encoding="utf8")
    print(json.dumps({k: v for k, v in out.items() if k != "porSessao"}, indent=1, ensure_ascii=False, default=float)[:6000])


if __name__ == "__main__":
    main()
