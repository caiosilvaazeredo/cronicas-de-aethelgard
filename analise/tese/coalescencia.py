"""Modelo de coalescencia sobre o grafo de mundo (teoria da tese, Capitulo 6).

Uso:
    python analise/tese/coalescencia.py

O modelo
--------
Lugares. Cada agente a tem um conjunto de lugares P(a), lido do grafo de mundo:
o lugar inicial e os lugares em que suas relacoes se ancoram (ou que suas
premissas citam, nos mundos do Estudo 1). Cada dia o agente sorteia um lugar,
com peso 1 para cada lugar de P(a) e peso w para os demais; depois, com
probabilidade `busca`, vai ao lugar sorteado por um parceiro (um agente com quem
tem relacao no grafo de mundo).

Ligacoes. No dia d >= 2, cada par (i, j) forma uma ligacao causal com
probabilidade

    q_ij(d) = 1 - (1 - c * coabitaram_no_dia_{d-1}) (1 - r * relacao_ij) (1 - g).

c e o efeito do encontro, r o da relacao (o encontro marcado pelas premissas) e
g uma ligacao de fundo. Com informacao separada, r = g = 0 por hipotese: sem
ver os eventos dos outros, so o encontro liga duas pessoas.

Heterogeneidade. Cada sessao multiplica c, r e g por m ~ Gama(k, 1/k), media 1.

Linhas. As linhas sao as componentes do grafo de ligacoes acumulado entre os
agentes; a linha unica e o primeiro dia em que ele fica conexo. Uma fusao
acontece no lugar de um dos dois agentes, sorteado.

Estimacao. Tudo vem do Estudo 1, nunca do Estudo 3:
  c, r, g   maxima verossimilhanca sobre os pares-dia (ligaram-se ou nao);
  w, busca  reproduzem a fracao de agentes-dia em P(a) e a coabitacao de pares
            com e sem relacao;
  k         metodo dos momentos sobre a taxa de ligacao por sessao.
O dia da linha unica do Estudo 1 nao entra na estimacao; serve de validacao.

Saida: experimentos/tese/teoria/previsoes.json
"""

from __future__ import annotations

import itertools
import json
import sys
from pathlib import Path

import numpy as np

RAIZ = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(RAIZ / "analise"))
import estudo2 as E2  # noqa: E402

DEST = RAIZ / "experimentos" / "tese" / "teoria"
DIAS = 12


# ------------------------------------------------------------------ especificacao do mundo
def spec_t3(mid: str) -> dict:
    w = json.loads((RAIZ / "mundos" / f"{mid}.json").read_text(encoding="utf8"))
    ids = w["variantes"]["6"]
    lugares = [l["id"] for l in w["locais"]]
    P = {a["id"]: {a["localInicial"]} for a in w["agentes"] if a["id"] in ids}
    rel = set()
    for e in w["grafo"]["arestas"]:
        rel.add(frozenset((e["de"], e["para"])))
        if "onde" in e:
            P[e["de"]].add(e["onde"]); P[e["para"]].add(e["onde"])
    tipo = w["topologia"]["tipo"]
    alvo = None
    if tipo == "modular":
        alvo = next(e["onde"] for e in w["grafo"]["arestas"] if e["rel"] == "testemunha")
    elif tipo == "centralizada":
        alvo = w["topologia"]["lugaresDeAncora"][0]
    inicio = {a["id"]: a["localInicial"] for a in w["agentes"]}
    return {"id": mid, "agentes": ids, "lugares": lugares, "P": P, "rel": rel, "alvo": alvo, "tipo": tipo, "inicio": inicio}


def spec_estudo1(mid: str) -> dict:
    w = json.loads((RAIZ / "mundos" / f"{mid}.json").read_text(encoding="utf8"))
    ids = w["variantes"]["6"]
    G, *_ = E2.grafo_mundo(mid, ids)
    lugares = [l["id"] for l in w["locais"]]
    P = {a: {v for v in G[a] if v in lugares} for a in ids}
    rel = {frozenset((a, b)) for a, b, d in G.edges(data=True) if "premissa-agente" in d["tipos"]}
    inicio = {a["id"]: a["localInicial"] for a in w["agentes"]}
    return {"id": mid, "agentes": ids, "lugares": lugares, "P": P, "rel": rel, "alvo": None, "tipo": "estudo1", "inicio": inicio}


def probs_lugar(spec: dict, w: float) -> np.ndarray:
    M = np.full((len(spec["agentes"]), len(spec["lugares"])), w)
    for i, a in enumerate(spec["agentes"]):
        for p in spec["P"][a]:
            M[i, spec["lugares"].index(p)] = 1.0
    return M / M.sum(1, keepdims=True)


def amostrar_lugares(spec, w, busca, n, dias, rng, fica=0.6):
    """lugares[sessao, dia, agente]. No dia 1 cada agente esta no lugar inicial. Depois, a cada
    dia, fica onde estava com probabilidade `fica`; senao sorteia um lugar de pi_a e, com
    probabilidade `busca`, vai em vez disso ao lugar sorteado por um parceiro (relacao)."""
    A = len(spec["agentes"])
    cum = probs_lugar(spec, w).cumsum(1)
    ini = np.array([spec["lugares"].index(spec["inicio"][a]) for a in spec["agentes"]])
    parc = [[j for j in range(A) if frozenset((spec["agentes"][i], spec["agentes"][j])) in spec["rel"]] for i in range(A)]
    lug = np.zeros((n, dias + 1, A), int)
    lug[:, 0] = ini; lug[:, 1] = ini
    for d in range(2, dias + 1):
        u = rng.random((n, A))
        base = (u[..., None] > cum[None]).sum(-1)
        nova = base.copy()
        for i in range(A):
            if parc[i] and busca > 0:
                vai = rng.random(n) < busca
                qual = np.array(parc[i])[rng.integers(0, len(parc[i]), n)]
                nova[:, i] = np.where(vai, base[np.arange(n), qual], base[:, i])
        fica_ = rng.random((n, A)) < fica
        lug[:, d] = np.where(fica_, lug[:, d - 1], nova)
    return lug


def q_marginal(spec, par, compartilhada=True, n=3000) -> np.ndarray:
    """Probabilidade diaria de ligacao de cada par, marginal no lugar."""
    lug = amostrar_lugares(spec, par["w"], par["busca"], n, DIAS, np.random.default_rng(11), par["fica"])[:, 2:].reshape(-1, len(spec["agentes"]))
    A = len(spec["agentes"]); Q = np.zeros((A, A))
    for i, j in itertools.combinations(range(A), 2):
        pc = float((lug[:, i] == lug[:, j]).mean())
        relij = frozenset((spec["agentes"][i], spec["agentes"][j])) in spec["rel"]
        r = par["r"] * relij if compartilhada else 0
        g = par["g"] if compartilhada else 0
        Q[i, j] = Q[j, i] = 1 - (1 - par["c"] * pc) * (1 - r) * (1 - g)
    return Q


def cota_corte(Q: np.ndarray) -> dict:
    """Proposicao do corte: para todo S, E[T] >= 1 + 1 / Q(S, S^c)."""
    A = Q.shape[0]; melhor = (np.inf, None)
    for kk in range(1, A // 2 + 1):
        for S in itertools.combinations(range(A), kk):
            fora = [x for x in range(A) if x not in S]
            qs = Q[np.ix_(S, fora)].sum()
            if qs < melhor[0]:
                melhor = (qs, S)
    L = np.diag(Q.sum(1)) - Q
    return {"menorCorte": float(melhor[0]), "conjunto": list(melhor[1]),
            "cotaInferiorDias": float(1 + 1 / melhor[0]) if melhor[0] > 0 else None,
            "lambda2Encontro": float(np.sort(np.linalg.eigvalsh(L))[1])}


# ------------------------------------------------------------------ modelo no nivel dos eventos
# Cada agente produz um evento por dia. O evento de a no dia d cita o proprio evento
# do dia d-L com probabilidade s_L e o evento de b no dia d-L com probabilidade
#   lam_L * [1 - (1 - c * coabitaram_em_d-L) (1 - r * relacao_ab) (1 - g)],  L = 1, 2, 3 (janela),
# com lam_1 = 1. As linhas sao detectadas pelo proprio simulador (linhas_sinteticas.ts).

def gerar_eventos(spec, par, compartilhada, n, dias, rng):
    A = len(spec["agentes"]); ags = spec["agentes"]
    lug = amostrar_lugares(spec, par["w"], par["busca"], n, dias, rng, par["fica"])
    mult = rng.gamma(par["k"], 1 / par["k"], n) if np.isfinite(par["k"]) else np.ones(n)
    rel = np.zeros((A, A), bool)
    for i, j in itertools.combinations(range(A), 2):
        rel[i, j] = rel[j, i] = frozenset((ags[i], ags[j])) in spec["rel"]
    sess = []
    kp = par.get("kPar", np.inf)
    for s in range(n):
        m = mult[s]
        v = np.ones((A, A))
        if np.isfinite(kp):
            for i, j in itertools.combinations(range(A), 2):
                v[i, j] = v[j, i] = rng.gamma(kp, 1 / kp)
        c = m * par["c"]; r = m * par["r"] if compartilhada else 0.0; g = m * par["g"] if compartilhada else 0.0
        ev = []
        for d in range(1, dias + 1):
            for a in range(A):
                causas = []
                if d >= 2:
                    for L in (1, 2, 3):
                        if d - L < 1:
                            continue
                        if rng.random() < par["s"][L - 1]:
                            causas.append(f"D{d - L}.{ags[a]}")
                        lam = par["lam"][L - 1]
                        for b in range(A):
                            if b == a:
                                continue
                            co = lug[s, d - L, a] == lug[s, d - L, b]
                            vab = v[a, b]
                            p = lam * (1 - (1 - min(1, vab * c) * co) * (1 - min(1, vab * r) * rel[a, b]) * (1 - min(1, vab * g)))
                            if rng.random() < p:
                                causas.append(f"D{d - L}.{ags[b]}")
                ev.append({"id": f"D{d}.{ags[a]}", "dia": d, "autorId": ags[a],
                           "local": spec["lugares"][lug[s, d, a]], "causadoPor": causas})
        sess.append({"dias": dias, "eventos": ev})
    return sess


def linhas_reais(sessoes):
    import subprocess, tempfile
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
        json.dump(sessoes, f)
        nome = f.name
    out = subprocess.run(["npx", "tsx", "analise/tese/linhas_sinteticas.ts", nome], cwd=RAIZ,
                         check=True, capture_output=True, text=True).stdout
    Path(nome).unlink()
    return json.loads(out)


def resumo_sintetico(spec, sessoes, linhas, dias=DIAS):
    du = np.array([l["unica"] for l in linhas], float)
    ags = spec["agentes"]; pares = list(itertools.combinations(ags, 2))
    prim = {f"{a}~{b}": [] for a, b in pares}
    exc = []
    for s, l in zip(sessoes, linhas):
        autor = {e["id"]: e["autorId"] for e in s["eventos"]}
        local = {e["id"]: e["local"] for e in s["eventos"]}
        t = {}
        for e in s["eventos"]:
            for cid in e["causadoPor"]:
                a, b = autor[cid], e["autorId"]
                if a != b:
                    kk = frozenset((a, b)); t[kk] = min(t.get(kk, dias + 1), e["dia"])
        for a, b in pares:
            prim[f"{a}~{b}"].append(t.get(frozenset((a, b)), dias + 1))
        if spec["alvo"] and l["fusoes"]:
            exc.append(np.mean([local.get(f) == spec["alvo"] for f in l["fusoes"]])
                       - np.mean([e["local"] == spec["alvo"] for e in s["eventos"]]))
    nas = np.array([l["nascidas"] for l in linhas], float)
    return {"diaUnicaMedia": float(du.mean()), "diaUnicaMediana": float(np.median(du)),
            "diaUnicaQ1Q3": [float(np.percentile(du, 25)), float(np.percentile(du, 75))],
            "probUnicaAte12": float(np.mean(du <= dias)),
            "fechamento": float(np.sum([l["fechadas"] for l in linhas]) / nas.sum()),
            "fusao": float(np.sum([l["fundidas"] for l in linhas]) / nas.sum()),
            "primeiroDiaEsperado": {k: float(np.mean(v)) for k, v in prim.items()},
            "excessoAlvo": float(np.mean(exc)) if exc else None}


# ------------------------------------------------------------------ estimacao no Estudo 1
def micro_estudo1():
    S = E2.obter_cache(RAIZ / ".cache-estudo2.json")
    linhas, em_p, unica = [], [], {}
    for s in S:
        sp = spec_estudo1(s["mundo"]); ags = sp["agentes"]
        ev = s["eventos"]; loc = {(e["autorId"], e["dia"]): e.get("local") for e in ev}
        autor = {e["id"]: e["autorId"] for e in ev}; dia = {e["id"]: e["dia"] for e in ev}
        lig = {(frozenset((autor[a], autor[b])), dia[b]) for a, b in E2.arestas_causais(ev)
               if autor[a] != autor[b] and autor[a] in ags and autor[b] in ags}
        for d in range(2, s["dias"] + 1):
            for a, b in itertools.combinations(ags, 2):
                co = loc.get((a, d - 1)) is not None and loc.get((a, d - 1)) == loc.get((b, d - 1))
                linhas.append((s["metodo"] + "/" + s["sessao"], co, frozenset((a, b)) in sp["rel"],
                               (frozenset((a, b)), d) in lig, a + "~" + b))
        em_p += [e["local"] in sp["P"][e["autorId"]] for e in ev if e["autorId"] in ags and e.get("local")]
        if s["dias"] == DIAS:
            nasc = [t for t in s["linhagem"]["tramas"].values() if t["origem"] == "nascimento"]
            viv = lambda d, nasc=nasc: sum(1 for t in nasc if t["nasceuEm"] <= d and (t["fundiuEm"] is None or t["fundiuEm"] > d))
            unica.setdefault(s["mundo"], []).append(next((d for d in range(2, DIAS + 1) if viv(d) == 1), DIAS + 1))
    return linhas, float(np.mean(em_p)), {k: np.array(v, float) for k, v in unica.items()}


def permanencia_estudo1():
    S = E2.obter_cache(RAIZ / ".cache-estudo2.json"); st = []
    for s in S:
        loc = {(e["autorId"], e["dia"]): e.get("local") for e in s["eventos"]}
        st += [l == loc[(a, d - 1)] for (a, d), l in loc.items() if d >= 2 and (a, d - 1) in loc]
    return round(float(np.mean(st)), 3)


def estimar_lags(c, r, g):
    """s_L (citar o proprio evento de d-L) e lam_L (atenuacao das citacoes a outros em d-L)."""
    S = E2.obter_cache(RAIZ / ".cache-estudo2.json")
    cont_s = np.zeros(3); n_s = np.zeros(3); obs = np.zeros(3); esp = np.zeros(3)
    for s in S:
        sp = spec_estudo1(s["mundo"]); ags = sp["agentes"]
        ev = [e for e in s["eventos"] if e["autorId"] in ags]
        por = {(e["autorId"], e["dia"]): e for e in ev}
        for e in ev:
            d, a = e["dia"], e["autorId"]
            if d < 2:
                continue
            cs = set(e.get("causadoPor") or [])
            for L in (1, 2, 3):
                if d - L < 1:
                    continue
                own = por.get((a, d - L))
                if own:
                    n_s[L - 1] += 1; cont_s[L - 1] += own["id"] in cs
                for b in ags:
                    if b == a or (b, d - L) not in por:
                        continue
                    eb = por[(b, d - L)]; ea = por.get((a, d - L))
                    co = ea is not None and ea.get("local") == eb.get("local")
                    obs[L - 1] += eb["id"] in cs
                    esp[L - 1] += 1 - (1 - c * co) * (1 - r * (frozenset((a, b)) in sp["rel"])) * (1 - g)
    s_lag = [round(float(x), 3) for x in cont_s / n_s]
    lam = [1.0] + [round(float(obs[i] / esp[i] / (obs[0] / esp[0])), 3) for i in (1, 2)]
    return s_lag, lam


def estimar() -> dict:
    linhas, frac_p, unica = micro_estudo1()
    co = np.array([l[1] for l in linhas]); rel = np.array([l[2] for l in linhas]); y = np.array([l[3] for l in linhas])
    # (1) c, r, g por maxima verossimilhanca
    melhor = (-np.inf, None)
    for c in np.arange(0.30, 0.71, 0.01):
        for r in np.arange(0.0, 0.31, 0.01):
            for g in np.arange(0.0, 0.11, 0.005):
                p = 1 - (1 - c * co) * (1 - r * rel) * (1 - g)
                ll = float(np.sum(np.where(y, np.log(p), np.log1p(-p))))
                if ll > melhor[0]:
                    melhor = (ll, (round(float(c), 3), round(float(r), 3), round(float(g), 3)))
    c, r, g = melhor[1]
    taxas = {f"coabitam{int(a)}_relacao{int(b)}": {"n": int(((co == a) & (rel == b)).sum()),
                                                  "observado": float(y[(co == a) & (rel == b)].mean()),
                                                  "modelo": float(1 - (1 - c * a) * (1 - r * b) * (1 - g))}
             for a in (0, 1) for b in (0, 1)}
    # (2) mobilidade: `fica` e a fracao de agentes-dia no mesmo lugar do dia anterior
    fica = permanencia_estudo1()
    alvo = {"emP": frac_p, "coabitaComRelacao": float(co[rel].mean()), "coabitaSemRelacao": float(co[~rel].mean())}
    specs = [spec_estudo1("porto-das-brumas"), spec_estudo1("vale-silente")]
    best = (np.inf, None)
    for w in (0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.7, 1.0):
        for busca in (0.0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5):
            em, cr, cs = [], [], []
            for sp in specs:
                lug = amostrar_lugares(sp, w, busca, 800, DIAS, np.random.default_rng(5), fica)
                A = len(sp["agentes"])
                for i in range(A):
                    idx = [sp["lugares"].index(p) for p in sp["P"][sp["agentes"][i]]]
                    em.append(np.isin(lug[:, 1:, i], idx).mean())
                for i, j in itertools.combinations(range(A), 2):
                    v = (lug[:, 1:, i] == lug[:, 1:, j]).mean()
                    (cr if frozenset((sp["agentes"][i], sp["agentes"][j])) in sp["rel"] else cs).append(v)
            m = (float(np.mean(em)), float(np.mean(cr)), float(np.mean(cs)))
            err = (m[0] - alvo["emP"]) ** 2 + (m[1] - alvo["coabitaComRelacao"]) ** 2 + (m[2] - alvo["coabitaSemRelacao"]) ** 2
            if err < best[0]:
                best = (err, (w, busca, *m))
    w, busca = best[1][0], best[1][1]
    # (3) heterogeneidade
    ses = {}
    for l in linhas:
        ses.setdefault(l[0], []).append(l[3])
    tx = np.array([np.mean(v) for v in ses.values()]); nn = np.mean([len(v) for v in ses.values()])
    var_extra = max(tx.var(ddof=1) - tx.mean() * (1 - tx.mean()) / nn, 1e-6)
    k = round(float(tx.mean() ** 2 / var_extra), 2)
    # (3b) heterogeneidade entre pares dentro da sessao: Var(Y) = sum p(1-p) + mu^2 / kp
    pp = 1 - (1 - c * co) * (1 - r * rel) * (1 - g)
    grp = {}
    for l, pi_ in zip(linhas, pp):
        grp.setdefault((l[0], l[4]), []).append((l[3], pi_))
    num = den = 0.0
    for v in grp.values():
        yy = sum(x for x, _ in v); mu = sum(q for _, q in v); bv = sum(q * (1 - q) for _, q in v)
        num += (yy - mu) ** 2 - bv; den += mu ** 2
    kp = round(float(den / num), 2) if num > 0 else float("inf")
    s_lag, lam = estimar_lags(c, r, g)
    par = {"c": c, "r": r, "g": g, "w": w, "busca": busca, "fica": fica, "k": k, "kPar": kp, "s": s_lag, "lam": lam}
    # (4) validacao: dia da linha unica do Estudo 1, nao usado na estimacao
    val = {}
    for sp in specs:
        ses = gerar_eventos(sp, par, True, 800, DIAS, np.random.default_rng(3))
        rs = resumo_sintetico(sp, ses, linhas_reais(ses))
        o = unica[sp["id"]]
        val[sp["id"]] = {
            "observado": {"n": len(o), "mediana": float(np.median(o)), "q1q3": [float(np.percentile(o, 25)), float(np.percentile(o, 75))],
                          "chegam": float(np.mean(o <= DIAS))},
            "modelo": {"mediana": rs["diaUnicaMediana"], "q1q3": rs["diaUnicaQ1Q3"], "chegam": rs["probUnicaAte12"],
                       "fechamento": rs["fechamento"], "fusao": rs["fusao"]}}
    return {"parametros": par, "logVerossimilhanca": melhor[0], "taxasDeLigacao": taxas,
            "mobilidade": {"alvo": alvo, "modelo": dict(zip(("emP", "coabitaComRelacao", "coabitaSemRelacao"), best[1][2:]))},
            "validacaoEstudo1": val, "nParesDia": int(len(y)), "nSessoes": int(len(tx))}


# ------------------------------------------------------------------ main
def main():
    DEST.mkdir(parents=True, exist_ok=True)
    est = estimar()
    par = est["parametros"]
    prev = {"estimacao": est, "mundos": {}}
    for cen in ("sargaco", "ferro"):
        for top in ("centralizada", "distribuida", "modular"):
            sp = spec_t3(f"t3-{cen}-{top}")
            reg = {"tipo": top, "cenario": cen, "alvo": sp["alvo"]}
            for info, comp in (("compartilhada", True), ("separada", False)):
                ses = gerar_eventos(sp, par, comp, 1500, DIAS, np.random.default_rng(7))
                reg[info] = resumo_sintetico(sp, ses, linhas_reais(ses))
                reg[info]["corte"] = cota_corte(q_marginal(sp, par, comp))
            prev["mundos"][sp["id"]] = reg
    (DEST / "previsoes.json").write_text(json.dumps(prev, indent=1, ensure_ascii=False), encoding="utf8")
    print(json.dumps(est, indent=1, ensure_ascii=False))
    for mid, reg in prev["mundos"].items():
        print(mid, {i: (round(reg[i]["diaUnicaMedia"], 2), reg[i]["diaUnicaMediana"], round(reg[i]["probUnicaAte12"], 2),
                        None if reg[i]["excessoAlvo"] is None else round(reg[i]["excessoAlvo"], 3),
                        reg[i]["corte"]["cotaInferiorDias"] and round(reg[i]["corte"]["cotaInferiorDias"], 2),
                        round(reg[i]["corte"]["lambda2Encontro"], 3))
                    for i in ("compartilhada", "separada")})


if __name__ == "__main__":
    main()
