"""Estudo 2 da tese: reanalise retrospectiva em grafo das 44 sessoes da Cidade Viva.

Uso:
    python analise/tese/estudo2.py  [cache.json]

O cache vem de analise/atratores.py:carregar com N_NULO=0 (eventos, mapa
evento->trama por dia e linhagem de cada sessao). Se nao existir, e gerado.

Analises (todas exploratorias; servem de piloto e de base para o calculo de
amostra do Estudo 3):

E1  Correspondencias formais do artefato:
    (a) a projecao da matriz de incidencia premissas x entidades reproduz a
        adjacencia agente-agente das premissas;
    (b) a multiplicidade do autovalor zero do laplaciano do grafo causal de cada
        dia e igual ao numero de linhas detectadas por services/arcos.ts.
H1  O grafo de mundo preve o acoplamento entre personagens no grafo de historia?
    (a) MRQAP por sessao (dupla semiparcializacao, 2000 permutacoes);
    (b) decomposicao da variancia do acoplamento: par (mundo) x par-modelo.
H2  Um sinal espectral antecipa a fusao de duas linhas?
    Para cada par de linhas vivas no fim do dia d, o rotulo e 1 se elas se fundem
    no dia d+1. O preditor espectral e a conectividade algebrica (lambda2) do
    grafo de contato das duas linhas: eventos das duas, ligados pelas causas e
    por coocorrencia (mesmo lugar e dia, ou testemunha em comum no dia).
    Comparado com preditores simples por AUC.
Amostra  Variancia do dia de linha unica e de outras medidas, para o Estudo 3.
"""

from __future__ import annotations

import itertools
import json
import os
import re
import subprocess
import sys
from collections import defaultdict
from pathlib import Path

import numpy as np
import networkx as nx
from scipy import stats

RAIZ = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(RAIZ / "analise"))
DESTINO = RAIZ / "experimentos" / "tese" / "estudo2"
RNG = np.random.default_rng(20261211)

# -------------------------------------------------------------------- mundo
# termos que identificam cada lugar no texto das premissas (auditavel)
TERMOS_LUGAR = {
    "porto-das-brumas": {
        "cais": r"\bcais\b|estivador|navio",
        "taverna": r"taverna|arp[ãa]o",
        "alfandega": r"alf[âa]ndega|livros|inspecion",
        "mercado": r"mercado",
        "capela": r"capela|telhado",
        "armazens": r"armaz",
    },
    "vale-silente": {
        "praca": r"pra[çc]a",
        "moinho": r"moinho|moleiro|gr[ãa]o",
        "floresta": r"floresta|lobo|rebanho|ovelha|montanha",
        "casa-conselho": r"casa do conselho|conselho de anselmo|alde[ãa]o mais velho",
        "ermida": r"ermida|sino",
    },
}


def carregar_mundo(mid: str) -> dict:
    return json.loads((RAIZ / "mundos" / f"{mid}.json").read_text(encoding="utf8"))


def premissas_texto(ag: dict) -> list[str]:
    t = [ag.get("objetivo") or "", ag.get("segredo") or ""] + list(ag.get("crencas") or [])
    return [x for x in t if x]


def _add(G, a, b, tipo):
    if G.has_edge(a, b):
        G[a][b]["tipos"].add(tipo)
    else:
        G.add_edge(a, b, tipos={tipo})


def grafo_mundo(mid: str, ativos: list[str]) -> tuple[nx.Graph, np.ndarray, list[str], list[str]]:
    """Grafo heterogeneo do mundo e matriz de incidencia premissas x entidades.

    Nos: agentes ativos, lugares, faccoes. Arestas: agente-faccao (membro),
    agente-lugar (local inicial), agente-lugar (citado na premissa) e
    agente-agente (premissas que se referem uma a outra, codificacao de
    analise/atratores.py)."""
    from atratores import PREMISSAS

    w = carregar_mundo(mid)
    G = nx.Graph()
    ags = {a["id"]: a for a in w["agentes"] if a["id"] in ativos}
    for a in ags:
        G.add_node(a, tipo="agente")
    for l in w["locais"]:
        G.add_node(l["id"], tipo="lugar")
    for f in w["faccoes"]:
        G.add_node(f["id"], tipo="faccao")
    entidades = list(ags) + [l["id"] for l in w["locais"]] + [f["id"] for f in w["faccoes"]]
    linhas, rot = [], []
    for aid, a in ags.items():
        if a.get("faccao"):
            _add(G, aid, a["faccao"], "membro")
        _add(G, aid, a["localInicial"], "local-inicial")
        for k, txt in enumerate(premissas_texto(a)):
            v = np.zeros(len(entidades))
            v[entidades.index(aid)] = 1  # o dono da premissa
            for lid, pad in TERMOS_LUGAR[mid].items():
                if re.search(pad, txt, re.I):
                    v[entidades.index(lid)] = 1
                    _add(G, aid, lid, "premissa-lugar")
            linhas.append(v)
            rot.append(f"{aid}#{k}")
    for (a, b), _ in PREMISSAS[mid].items():
        if a in ags and b in ags:
            _add(G, a, b, "premissa-agente")
            v = np.zeros(len(entidades))
            v[entidades.index(a)] = v[entidades.index(b)] = 1
            linhas.append(v)
            rot.append(f"{a}~{b}")
    return G, np.array(linhas), rot, entidades


def matrizes_mundo(G: nx.Graph, ativos: list[str], mid: str) -> dict[str, np.ndarray]:
    n = len(ativos)
    idx = {a: i for i, a in enumerate(ativos)}
    P = np.zeros((n, n)); F = np.zeros((n, n)); L = np.zeros((n, n)); M = np.zeros((n, n))
    for a, b, d in G.edges(data=True):
        if "premissa-agente" in d["tipos"]:
            P[idx[a], idx[b]] = P[idx[b], idx[a]] = 1
    tipo_de = nx.get_node_attributes(G, "tipo")
    for a, b in itertools.combinations(ativos, 2):
        i, j = idx[a], idx[b]
        fa = {v for v in G[a] if tipo_de[v] == "faccao"}
        fb = {v for v in G[b] if tipo_de[v] == "faccao"}
        F[i, j] = F[j, i] = float(bool(fa & fb))
        la = {v for v in G[a] if "local-inicial" in G[a][v]["tipos"]}
        lb = {v for v in G[b] if "local-inicial" in G[b][v]["tipos"]}
        L[i, j] = L[j, i] = float(bool(la & lb))
        ma = {v for v in G[a] if "premissa-lugar" in G[a][v]["tipos"]}
        mb = {v for v in G[b] if "premissa-lugar" in G[b][v]["tipos"]}
        M[i, j] = M[j, i] = float(len(ma & mb))
    D = np.zeros((n, n))
    sp = dict(nx.all_pairs_shortest_path_length(G))
    for a, b in itertools.combinations(ativos, 2):
        D[idx[a], idx[b]] = D[idx[b], idx[a]] = sp[a].get(b, 99)
    return {"premissa": P, "faccao": F, "local": L, "lugarPremissa": M, "distancia": D}


# -------------------------------------------------------------------- historia
def arestas_causais(ev: list[dict]) -> list[tuple[str, str]]:
    ids = {e["id"] for e in ev}
    return [(c, e["id"]) for e in ev for c in (e.get("causadoPor") or []) if c in ids]


def acoplamento(ev: list[dict], ativos: list[str]) -> tuple[np.ndarray, np.ndarray]:
    """Y: numero de ligacoes causais entre eventos de autores i e j (simetrico).
    T: primeiro dia com ligacao causal entre i e j (dias+1 se nunca)."""
    autor = {e["id"]: e["autorId"] for e in ev}
    dia = {e["id"]: e["dia"] for e in ev}
    idx = {a: i for i, a in enumerate(ativos)}
    n = len(ativos)
    Y = np.zeros((n, n))
    T = np.full((n, n), max(dia.values()) + 1.0)
    for c, e in arestas_causais(ev):
        a, b = autor[c], autor[e]
        if a == b or a not in idx or b not in idx:
            continue
        i, j = idx[a], idx[b]
        Y[i, j] += 1; Y[j, i] += 1
        T[i, j] = T[j, i] = min(T[i, j], dia[e])
    np.fill_diagonal(T, 0)
    return Y, T


def laplaciano_zeros(nos: list[str], arestas: list[tuple[str, str]], tol: float = 1e-8) -> int:
    if not nos:
        return 0
    G = nx.Graph(); G.add_nodes_from(nos); G.add_edges_from(arestas)
    # bloco a bloco evitaria custo, mas o autovalor zero do laplaciano completo e o
    # que a correspondencia afirma; os grafos tem no maximo ~150 nos
    Lm = nx.laplacian_matrix(G, nodelist=nos).toarray().astype(float)
    w = np.linalg.eigvalsh(Lm)
    return int(np.sum(np.abs(w) < tol))


# -------------------------------------------------------------------- MRQAP
def _sup(M: np.ndarray) -> np.ndarray:
    return M[np.triu_indices(M.shape[0], 1)]


def mrqap(Y: np.ndarray, Xs: list[np.ndarray], nperm: int = 2000) -> dict:
    """MRQAP com dupla semiparcializacao (Dekker, Krackhardt e Snijders, 2007)."""
    n = Y.shape[0]
    y = _sup(Y)
    X = np.column_stack([np.ones_like(y)] + [_sup(x) for x in Xs])
    beta, *_ = np.linalg.lstsq(X, y, rcond=None)
    res = y - X @ beta
    r2 = 1 - res.var() / y.var() if y.var() > 0 else np.nan
    ts, ps = [], []
    for k in range(1, X.shape[1]):
        outros = np.delete(X, k, axis=1)
        bk, *_ = np.linalg.lstsq(outros, X[:, k], rcond=None)
        ek = X[:, k] - outros @ bk  # residuo de x_k nos demais
        if np.allclose(ek, 0):
            ts.append(np.nan); ps.append(np.nan); continue
        Ek = np.zeros((n, n)); Ek[np.triu_indices(n, 1)] = ek; Ek = Ek + Ek.T

        def t_de(e):
            Xk = np.column_stack([outros, e])
            b, *_ = np.linalg.lstsq(Xk, y, rcond=None)
            r = y - Xk @ b
            s2 = r @ r / max(len(y) - Xk.shape[1], 1)
            cov = s2 * np.linalg.pinv(Xk.T @ Xk)
            return b[-1] / np.sqrt(cov[-1, -1]) if cov[-1, -1] > 0 else 0.0

        t0 = t_de(ek)
        cont = 0
        for _ in range(nperm):
            p = RNG.permutation(n)
            cont += abs(t_de(_sup(Ek[np.ix_(p, p)]))) >= abs(t0)
        ts.append(float(t0)); ps.append((cont + 1) / (nperm + 1))
    return {"beta": beta[1:].tolist(), "t": ts, "p": ps, "r2": float(r2)}


# -------------------------------------------------------------------- H2
def lambda2(nos: list[str], arestas: list[tuple[str, str, float]]) -> float:
    if len(nos) < 2:
        return 0.0
    G = nx.Graph(); G.add_nodes_from(nos)
    for a, b, w in arestas:
        G.add_edge(a, b, weight=G[a][b]["weight"] + w if G.has_edge(a, b) else w)
    Lm = nx.laplacian_matrix(G, nodelist=nos, weight="weight").toarray().astype(float)
    w = np.sort(np.linalg.eigvalsh(Lm))
    return float(w[1])


def auc(score: np.ndarray, y: np.ndarray) -> float:
    pos, neg = score[y == 1], score[y == 0]
    if len(pos) == 0 or len(neg) == 0:
        return float("nan")
    r = stats.rankdata(np.concatenate([pos, neg]))
    return float((r[: len(pos)].sum() - len(pos) * (len(pos) + 1) / 2) / (len(pos) * len(neg)))


def auc_ic(score, y, nboot=2000, grupos=None):
    """IC 95% por bootstrap de sessoes (grupos)."""
    vals = []
    gs = np.unique(grupos)
    por = {g: np.where(grupos == g)[0] for g in gs}
    for _ in range(nboot):
        amostra = np.concatenate([por[g] for g in RNG.choice(gs, len(gs))])
        a = auc(score[amostra], y[amostra])
        if not np.isnan(a):
            vals.append(a)
    return [float(np.percentile(vals, 2.5)), float(np.percentile(vals, 97.5))]


def pares_de_linhas(s: dict, ligados=None) -> list[dict]:
    """Um registro por par de linhas vivas no fim do dia d (d >= 2).

    ligados(mundo, a, b) diz se as premissas de a e b se referem; o padrao e a
    codificacao manual de analise/atratores.py (mundos do Estudo 1)."""
    if ligados is None:
        from atratores import ligados

    ev = s["eventos"]
    por_id = {e["id"]: e for e in ev}
    causais = arestas_causais(ev)
    regs = []
    for d in range(2, s["dias"]):
        mapa_d, mapa_prox = s["mapas"][d - 1], s["mapas"][d]
        membros = defaultdict(list)
        for eid, t in mapa_d.items():
            if por_id[eid]["dia"] <= d:
                membros[t].append(eid)
        vivas = sorted(membros)
        for t1, t2 in itertools.combinations(vivas, 2):
            r1 = {mapa_prox.get(e) for e in membros[t1]}
            r2 = {mapa_prox.get(e) for e in membros[t2]}
            funde = int(bool(r1 & r2))
            nos = membros[t1] + membros[t2]
            S = set(nos)
            ars = [(a, b, 1.0) for a, b in causais if a in S and b in S]
            # coocorrencia: mesmo lugar no mesmo dia, ou testemunha em comum no dia
            contato = 0
            for a in membros[t1]:
                ea = por_id[a]
                for b in membros[t2]:
                    eb = por_id[b]
                    if ea["dia"] != eb["dia"]:
                        continue
                    if ea.get("local") and ea.get("local") == eb.get("local"):
                        ars.append((a, b, 1.0)); contato += 1
                    elif set(ea.get("testemunhas") or []) & set(eb.get("testemunhas") or []):
                        ars.append((a, b, 1.0)); contato += 1
            # contato recente: so o dia d
            rec = sum(1 for a in membros[t1] for b in membros[t2]
                      if por_id[a]["dia"] == d == por_id[b]["dia"]
                      and (por_id[a].get("local") == por_id[b].get("local")
                           or set(por_id[a].get("testemunhas") or []) & set(por_id[b].get("testemunhas") or [])))
            autores1 = {por_id[e]["autorId"] for e in membros[t1]}
            autores2 = {por_id[e]["autorId"] for e in membros[t2]}
            premissa = int(any(ligados(s["mundo"], a, b) for a in autores1 for b in autores2 if a != b))
            raiz1 = por_id[t1]["autorId"] if t1 in por_id else None
            raiz2 = por_id[t2]["autorId"] if t2 in por_id else None
            ars_dia = [(a, b, 1.0) for a, b in causais if a in S and b in S] + [
                (a, b, 1.0) for a in membros[t1] for b in membros[t2]
                if por_id[a]["dia"] == d == por_id[b]["dia"]
                and (por_id[a].get("local") == por_id[b].get("local")
                     or set(por_id[a].get("testemunhas") or []) & set(por_id[b].get("testemunhas") or []))]
            regs.append({
                "sessao": s["sessao"], "dia": d, "funde": funde,
                "lambda2": lambda2(nos, ars), "lambda2Dia": lambda2(nos, ars_dia),
                "contato": contato, "contatoDia": rec,
                "tamanho": len(membros[t1]) * len(membros[t2]),
                "autoresComuns": len(autores1 & autores2),
                "premissa": premissa,
                "premissaRaiz": int(bool(raiz1 and raiz2 and ligados(s["mundo"], raiz1, raiz2))),
            })
    return regs


# -------------------------------------------------------------------- main
def obter_cache(arq: Path) -> list[dict]:
    if arq.exists():
        return json.loads(arq.read_text())
    import atratores as A
    os.environ["N_NULO"] = "0"
    S = A.carregar(RAIZ / "experimentos" / "validacao")
    for s in S:
        s.pop("nulo", None)
    arq.write_text(json.dumps(S))
    return S


def main() -> None:
    cache = Path(sys.argv[1]) if len(sys.argv) > 1 else RAIZ / ".cache-estudo2.json"
    S = obter_cache(cache)
    for s_ in S:  # nomes de sessao se repetem entre metodos
        s_["sessao"] = f'{s_["metodo"]}/{s_["sessao"]}'
    DESTINO.mkdir(parents=True, exist_ok=True)
    out: dict = {"sessoes": len(S)}

    # ---------------- E1
    mundos = {}
    e1a = {}
    for s in S:
        if s["mundo"] in mundos:
            continue
        w = carregar_mundo(s["mundo"])
        ativos = w["variantes"]["6"]
        G, B, rot, ent = grafo_mundo(s["mundo"], ativos)
        mats = matrizes_mundo(G, ativos, s["mundo"])
        mundos[s["mundo"]] = (G, ativos, mats)
        # projecao B^T B no bloco agente x agente, contando so as linhas de premissa-agente
        linhas_pa = [k for k, r in enumerate(rot) if "~" in r]
        A = B[linhas_pa][:, : len(ativos)].T @ B[linhas_pa][:, : len(ativos)]
        np.fill_diagonal(A, 0)
        e1a[s["mundo"]] = {
            "incidencia": list(B.shape), "entidades": ent,
            "projecaoIgualPremissas": bool(np.array_equal((A > 0).astype(float), mats["premissa"])),
            "nos": G.number_of_nodes(), "arestas": G.number_of_edges(),
            "arestasPorTipo": dict(sorted(
                {t: sum(1 for *_, d in G.edges(data=True) if t in d["tipos"])
                 for t in set().union(*[d["tipos"] for *_, d in G.edges(data=True)])}.items())),
            "lugaresDasPremissas": sorted(({b for a, b, d in G.edges(data=True) if "premissa-lugar" in d["tipos"]}
                                           | {a for a, b, d in G.edges(data=True) if "premissa-lugar" in d["tipos"]})
                                          - set(ativos)),
            "laplacianoAutovalores": [round(x, 4) for x in np.linalg.eigvalsh(
                nx.laplacian_matrix(G).toarray().astype(float))],
        }
    ok = tot = 0
    for s in S:
        ev = s["eventos"]
        causais = arestas_causais(ev)
        for d in range(1, s["dias"] + 1):
            nos = [e["id"] for e in ev if e["dia"] <= d]
            S_ = set(nos)
            ars = [(a, b) for a, b in causais if a in S_ and b in S_]
            z = laplaciano_zeros(nos, ars)
            ligados_ = {x for ab in ars for x in ab}
            isolados = sum(1 for e in nos if e not in ligados_)
            linhas = len({s["mapas"][d - 1][e] for e in nos if e in s["mapas"][d - 1]})
            ok += z == linhas + isolados; tot += 1
    # arcos.ts nao conta como linha um evento sem causa nem consequencia; logo
    # zeros do laplaciano = linhas + eventos isolados
    out["E1"] = {"mundos": e1a, "zerosIgualLinhasMaisIsolados": {"diasSessao": tot, "iguais": ok}}

    # ---------------- H1
    sess_h1 = []
    for s in S:
        G, ativos, mats = mundos[s["mundo"]]
        Y, T = acoplamento(s["eventos"], ativos)
        Yn = Y / Y.sum() if Y.sum() else Y
        Xs = [mats["premissa"], mats["faccao"], mats["local"], mats["lugarPremissa"]]
        r = mrqap(Yn, Xs, nperm=2000)
        # Mantel simples: distancia no mundo x primeiro dia de acoplamento
        d, t = _sup(mats["distancia"]), _sup(T)
        rho = stats.spearmanr(d, t).statistic
        cont = 0
        for _ in range(2000):
            p = RNG.permutation(len(ativos))
            cont += stats.spearmanr(_sup(mats["distancia"][np.ix_(p, p)]), t).statistic >= rho
        sess_h1.append({"sessao": s["sessao"], "mundo": s["mundo"], "modelo": s["modelo"], "metodo": s["metodo"],
                        "mrqap": r, "mantelDistanciaPrimeiroDia": {"rho": float(rho), "p": (cont + 1) / 2001},
                        "Y": Yn.tolist()})
    nomes = ["premissa", "faccao", "local", "lugarPremissa"]
    resumo_h1 = {"preditores": nomes, "r2Mediana": float(np.median([x["mrqap"]["r2"] for x in sess_h1])),
                 "r2Q1Q3": [float(np.percentile([x["mrqap"]["r2"] for x in sess_h1], q)) for q in (25, 75)]}
    for k, nm in enumerate(nomes):
        ps = np.array([x["mrqap"]["p"][k] for x in sess_h1], dtype=float)
        bs = np.array([x["mrqap"]["beta"][k] for x in sess_h1], dtype=float)
        ok_ = ~np.isnan(ps)
        # combinacao de Stouffer com sinal (p bilateral -> z com o sinal de beta)
        z = np.sign(bs[ok_]) * stats.norm.isf(ps[ok_] / 2)
        resumo_h1[nm] = {"sessoesP05": int(np.sum(ps[ok_] < .05)), "sessoesValidas": int(ok_.sum()),
                         "betaPositivo": int(np.sum(bs[ok_] > 0)),
                         "stoufferZ": float(z.sum() / np.sqrt(len(z))) if len(z) else None,
                         "stoufferP": float(stats.norm.sf(z.sum() / np.sqrt(len(z)))) if len(z) else None}
    rhos = np.array([x["mantelDistanciaPrimeiroDia"]["rho"] for x in sess_h1])
    resumo_h1["mantelDistanciaPrimeiroDia"] = {
        "rhoMediana": float(np.nanmedian(rhos)), "rhoPositivo": int(np.sum(rhos > 0)),
        "sessoesP05": int(sum(x["mantelDistanciaPrimeiroDia"]["p"] < .05 for x in sess_h1)),
        "wilcoxonP": float(stats.wilcoxon(rhos[~np.isnan(rhos)], alternative="greater").pvalue)}
    # decomposicao da variancia por mundo: acoplamento z-padronizado na sessao
    decomp = {}
    for mid in mundos:
        linhas = []
        for x in sess_h1:
            if x["mundo"] != mid:
                continue
            y = _sup(np.array(x["Y"]))
            z = (y - y.mean()) / y.std() if y.std() > 0 else y * 0
            for k, v in enumerate(z):
                linhas.append((k, x["modelo"], v))
        pares = sorted({l[0] for l in linhas}); mods = sorted({l[1] for l in linhas})
        v = np.array([l[2] for l in linhas]); gm = v.mean()
        ss_tot = ((v - gm) ** 2).sum()
        media_par = {p: np.mean([l[2] for l in linhas if l[0] == p]) for p in pares}
        ss_par = sum(sum(1 for l in linhas if l[0] == p) * (media_par[p] - gm) ** 2 for p in pares)
        cel = defaultdict(list)
        for l in linhas:
            cel[(l[0], l[1])].append(l[2])
        ss_cel = sum(len(c) * (np.mean(c) - gm) ** 2 for c in cel.values())
        ss_int = ss_cel - ss_par  # modelos tem media zero apos padronizar
        # nulo do termo par x modelo: rotulos de modelo embaralhados entre sessoes do mundo
        sess_lin = defaultdict(list)
        for x in sess_h1:
            if x["mundo"] == mid:
                y_ = _sup(np.array(x["Y"])); sess_lin[x["sessao"]] = ((y_ - y_.mean()) / y_.std() if y_.std() > 0 else y_ * 0, x["modelo"])
        chaves = list(sess_lin); rot_mod = [sess_lin[k][1] for k in chaves]
        nulos = []
        for _ in range(2000):
            pm = RNG.permutation(rot_mod)
            c2 = defaultdict(list)
            for k, m in zip(chaves, pm):
                for i_, v_ in enumerate(sess_lin[k][0]):
                    c2[(i_, m)].append(v_)
            nulos.append((sum(len(c) * (np.mean(c) - gm) ** 2 for c in c2.values()) - ss_par) / ss_tot)
        p_int = (np.sum(np.array(nulos) >= ss_int / ss_tot) + 1) / 2001
        # nulo do termo par: pares embaralhados dentro de cada sessao
        nulos_p = []
        for _ in range(2000):
            c3 = defaultdict(list)
            for k in chaves:
                zz = RNG.permutation(sess_lin[k][0])
                for i_, v_ in enumerate(zz):
                    c3[i_].append(v_)
            nulos_p.append(sum(len(c) * (np.mean(c) - gm) ** 2 for c in c3.values()) / ss_tot)
        p_par = (np.sum(np.array(nulos_p) >= ss_par / ss_tot) + 1) / 2001
        decomp[mid] = {"pares": len(pares), "modelos": mods, "observacoes": len(v),
                       "eta2ParNulo": float(np.mean(nulos_p)), "pPar": float(p_par),
                       "eta2ParXModeloNulo": float(np.mean(nulos)), "pParXModelo": float(p_int),
                       "eta2Par": float(ss_par / ss_tot), "eta2ParXModelo": float(ss_int / ss_tot),
                       "eta2Residuo": float((ss_tot - ss_cel) / ss_tot)}
        # consistencia: correlacao media entre sessoes do mesmo mundo, mesmo modelo e modelos diferentes
        ys = [(x["modelo"], _sup(np.array(x["Y"]))) for x in sess_h1 if x["mundo"] == mid]
        mesmo, dif = [], []
        for (ma, ya), (mb, yb) in itertools.combinations(ys, 2):
            if ya.std() == 0 or yb.std() == 0:
                continue
            (mesmo if ma == mb else dif).append(stats.pearsonr(ya, yb).statistic)
        decomp[mid]["rMesmoModelo"] = float(np.mean(mesmo)); decomp[mid]["rModelosDiferentes"] = float(np.mean(dif))
        decomp[mid]["nParesMesmo"] = len(mesmo); decomp[mid]["nParesDif"] = len(dif)
    resumo_h1["decomposicao"] = decomp
    out["H1"] = {"resumo": resumo_h1, "porSessao": [{k: v for k, v in x.items() if k != "Y"} for x in sess_h1]}

    # ---------------- H2
    regs = [r for s in S for r in pares_de_linhas(s)]
    y = np.array([r["funde"] for r in regs]); g = np.array([r["sessao"] for r in regs])
    preds = ["lambda2", "lambda2Dia", "contato", "contatoDia", "tamanho", "autoresComuns", "premissa", "premissaRaiz"]
    h2 = {"paresDia": len(regs), "fusoes": int(y.sum()), "sessoesComPares": int(len(set(g)))}
    for p in preds:
        sc = np.array([r[p] for r in regs], dtype=float)
        h2[p] = {"auc": auc(sc, y), "ic95": auc_ic(sc, y, grupos=g)}
    # lambda2 condicionado: entre pares com o mesmo numero de contatos, lambda2 ainda separa?
    sc_l = np.array([r["lambda2"] for r in regs]); sc_c = np.array([r["contato"] for r in regs])
    dentro = []
    for c in np.unique(sc_c):
        m = sc_c == c
        a = auc(sc_l[m], y[m])
        if not np.isnan(a):
            dentro.append((a, int(m.sum())))
    h2["lambda2DentroDoMesmoContato"] = {"aucPonderada": float(sum(a * n for a, n in dentro) / sum(n for _, n in dentro)) if dentro else None,
                                         "estratos": len(dentro)}
    # regressao logistica com efeito de sessao ignorado (descritiva)
    try:
        import statsmodels.api as sm  # noqa: F401
        has_sm = True
    except Exception:
        has_sm = False
    h2["statsmodels"] = has_sm
    # diferenca pareada de AUC (bootstrap de sessoes)
    def dif(a_, b_):
        A_ = np.array([r[a_] for r in regs], float); B_ = np.array([r[b_] for r in regs], float)
        gs_ = np.unique(g); por_ = {k: np.where(g == k)[0] for k in gs_}; ds = []
        for _ in range(2000):
            i = np.concatenate([por_[k] for k in RNG.choice(gs_, len(gs_))])
            ds.append(auc(A_[i], y[i]) - auc(B_[i], y[i]))
        ds = np.array(ds)
        return {"dif": auc(A_, y) - auc(B_, y), "ic95": [float(np.percentile(ds, 2.5)), float(np.percentile(ds, 97.5))],
                "pUnilateral": float(np.mean(ds <= 0))}
    h2["difLambda2DiaContatoDia"] = dif("lambda2Dia", "contatoDia")
    h2["difLambda2DiaPremissa"] = dif("lambda2Dia", "premissa")
    out["H2"] = h2
    (DESTINO / "pares_linhas.json").write_text(json.dumps(regs))

    # ---------------- amostra para o Estudo 3
    # bacia como no artigo: linhas nascidas ate d e ainda nao absorvidas
    dia_unica, cens, frac5 = [], [], []
    for s in S:
        T = s["linhagem"]["tramas"].values()
        nasc = [t for t in T if t["origem"] == "nascimento"]
        def vivas(d):
            return sum(1 for t in nasc if t["nasceuEm"] <= d and (t["fundiuEm"] is None or t["fundiuEm"] > d))
        du = next((d for d in range(2, s["dias"] + 1) if vivas(d) == 1), None)
        dia_unica.append(du if du else s["dias"] + 1); cens.append(du is None)
        fus = [t["fundiuEm"] for t in nasc if t["fundiuEm"]]
        if fus:
            frac5.append(np.mean(np.array(fus) <= 5))
    du = np.array(dia_unica, float); cens = np.array(cens)
    so12 = np.array([s["dias"] == 12 for s in S])
    out["amostra"] = {"diaLinhaUnica": {"chegam": int((~cens).sum()), "mediana": float(np.median(du[~cens])),
                                        "q1q3": [float(np.percentile(du[~cens], q)) for q in (25, 75)],
                                        "dpEntreAsQueChegam": float(du[~cens].std(ddof=1)),
                                        "media12dias": float(du[so12].mean()), "dp12dias": float(du[so12].std(ddof=1))},
                      "nota": "dias+1 quando a sessao nao chega a uma linha (censura)"}
    (DESTINO / "resultados.json").write_text(json.dumps(out, indent=1, ensure_ascii=False))
    print(json.dumps({k: v for k, v in out.items() if k != "H1"} | {"H1": out["H1"]["resumo"]}, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main()
