"""Analise pre-registrada do Estudo 4 (experimentos/tese/estudo4/pre-registro.md).

Uso:
    python analise/tese/estudo4.py <pasta-campanha> [--saida DIR]

Le as sessoes com analise/tese/reanalisar.ts (mesma detecao de linhas do Estudo 3)
e calcula o teste primario, S1 a S4 (correcao de Holm) e os descritivos do
pre-registro. Os testes, os desfechos, as direcoes e a correcao estao fixados
aqui e no pre-registro; nenhuma decisao de analise depende dos dados.

Nao usa lugar_alvo() nem lugarAlvoExcesso do estudo3.py: la a ponte e a aresta
de "testemunha", o que no Estudo 4 esta errado (a ponte e a aresta com
posicao == 6 nos mundos modulares).
"""

from __future__ import annotations

import argparse
import itertools
import json
import sys
from collections import defaultdict
from pathlib import Path

import numpy as np
from scipy import stats

RAIZ = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
import estudo2 as E2  # noqa: E402
import estudo3 as E3  # noqa: E402

RNG = np.random.default_rng(20261224)
NPERM = 5000
NBOOT = 5000
TOPOLOGIAS = ("centralizada", "distribuida", "modular")
PONTE = 6  # posicao da aresta-ponte nos mundos modulares (gerar_mundos_e4.py)


# ------------------------------------------------------------------ desfecho primario
def dia_viva(s: dict) -> int:
    """Primeiro dia (>= 2) em que resta no maximo uma trama nascida que nao se
    fundiu nem se fechou. Vale dias + 1 (13) se isso nao ocorre."""
    n = [t for t in s["linhagem"]["tramas"].values() if t["origem"] == "nascimento"]
    vivas = lambda d: sum(t["nasceuEm"] <= d
                          and (t["fundiuEm"] is None or t["fundiuEm"] > d)
                          and (t["fechouEm"] is None or t["fechouEm"] > d) for t in n)
    return next((d for d in range(2, s["dias"] + 1) if vivas(d) <= 1), s["dias"] + 1)


# ------------------------------------------------------------------ carga e variaveis por sessao
def carregar(pasta: str) -> list[dict]:
    S = E3.carregar([pasta])
    for s in S:
        w = s["mundoCfg"]
        t = w["topologia"]
        s["bloco4"] = t["bloco"]
        s["tipos"] = t["tipos"]
        ids = E3.ativos(w)
        _, Tm = E2.acoplamento(s["eventos"], ids)
        idx = {a: i for i, a in enumerate(ids)}
        arestas = sorted(w["grafo"]["arestas"], key=lambda e: e["posicao"])
        s["ids"], s["T"] = ids, Tm
        # as 7 arestas nomeadas, na ordem de posicao: (posicao, relacao, primeiro dia de acoplamento)
        s["arestas"] = [(e["posicao"], e["rel"], float(Tm[idx[e["de"]], idx[e["para"]]])) for e in arestas]
        s["viva"] = dia_viva(s)
        d = E3.desfechos(s)  # so diaLinhaUnica (desfecho antigo), fechamento e rho sao usados
        s["antigo"], s["fechamento"], s["rho"] = d["diaLinhaUnica"], d["fechamento"], d["rhoDistanciaPrimeiroDia"]
        s["ponte_menos_outras"] = None
        if t["tipo"] == "modular":
            mod = {a: (0 if k < 3 else 1) for k, a in enumerate(ids)}
            ponte = next(e for e in arestas if e["posicao"] == PONTE)
            assert mod[ponte["de"]] != mod[ponte["para"]], "a aresta de posicao 6 nao liga os dois modulos"
            outras = [x[2] for x in s["arestas"] if x[0] != PONTE]
            s["ponte_menos_outras"] = float(s["arestas"][PONTE][2] - np.mean(outras))
        s["d3_menos_d2"] = None
        if t["tipo"] in ("distribuida", "modular"):
            D = E3.distancias_mundo(w)
            T2 = [Tm[i, j] for i, j in itertools.combinations(range(len(ids)), 2) if D[i, j] == 2]
            T3 = [Tm[i, j] for i, j in itertools.combinations(range(len(ids)), 2) if D[i, j] == 3]
            if T2 and T3:
                s["d3_menos_d2"] = float(np.mean(T3) - np.mean(T2))
    return S


def blocos_completos(S: list[dict]) -> tuple[list[dict], dict]:
    """Mantem so os blocos com as tres topologias (regra de coleta interrompida)."""
    por = defaultdict(dict)
    for s in S:
        por[s["bloco4"]][s["topologia"]] = s
    ok = {b: v for b, v in por.items() if set(v) == set(TOPOLOGIAS)}
    return [s for v in ok.values() for s in v.values()], ok


# ------------------------------------------------------------------ testes
def wilcoxon(dif, alternativa: str) -> dict:
    v = np.asarray([x for x in dif if x is not None and not np.isnan(x)], float)
    if len(v) == 0 or np.all(v == 0):
        return {"n": int(len(v)), "p": None}
    w = stats.wilcoxon(v, alternative=alternativa, method="approx")
    return {"n": int(len(v)), "media": float(v.mean()), "mediana": float(np.median(v)),
            "positivos": int((v > 0).sum()), "negativos": int((v < 0).sum()), "zeros": int((v == 0).sum()),
            "estatistica": float(w.statistic), "p": float(w.pvalue), "alternativa": alternativa}


def ic_bootstrap(dif) -> list[float]:
    v = np.asarray(dif, float)
    m = [v[RNG.integers(0, len(v), len(v))].mean() for _ in range(NBOOT)]
    return [float(np.percentile(m, 2.5)), float(np.percentile(m, 97.5))]


def primario(blocos: dict) -> dict:
    """H: distribuida converge antes da centralizada E antes da modular."""
    out = {"blocos": len(blocos)}
    for outra in ("centralizada", "modular"):
        dif = [v["distribuida"]["viva"] - v[outra]["viva"] for v in blocos.values()]
        r = wilcoxon(dif, "less")
        r["difMedia"] = float(np.mean(dif))
        r["ic95Bootstrap"] = ic_bootstrap(dif)
        out[f"distribuida_menos_{outra}"] = r
    ps = [out[k]["p"] for k in ("distribuida_menos_centralizada", "distribuida_menos_modular")]
    out["pMaior"] = None if any(p is None for p in ps) else float(max(ps))
    out["apoiada"] = bool(out["pMaior"] is not None and out["pMaior"] < 0.05)
    return out


def s1(S: list[dict]) -> dict:
    """Mundos modulares: dia de acoplamento da ponte menos a media das outras 6 arestas > 0."""
    return wilcoxon([s["ponte_menos_outras"] for s in S if s["topologia"] == "modular"], "greater")


def s2(S: list[dict]) -> dict:
    """O tipo de relacao muda o dia de acoplamento: dia centrado na sessao, soma de quadrados
    entre tipos, 5.000 permutacoes dos tipos dentro da sessao (as 7 arestas)."""
    tipos = sorted({r for s in S for _, r, _ in s["arestas"]})
    ix = {t: k for k, t in enumerate(tipos)}
    T = np.array([[x[2] for x in s["arestas"]] for s in S], float)
    T = T - T.mean(axis=1, keepdims=True)
    K = np.array([[ix[x[1]] for x in s["arestas"]] for s in S])

    def ss(Kx):
        soma = np.bincount(Kx.ravel(), weights=T.ravel(), minlength=len(tipos))
        n = np.bincount(Kx.ravel(), minlength=len(tipos))
        return float(np.sum(soma ** 2 / n))

    obs = ss(K)
    cont = sum(ss(RNG.permuted(K, axis=1)) >= obs for _ in range(NPERM))
    medias = {t: float(T[K == ix[t]].mean()) for t in tipos}
    return {"n": len(S), "ssObservado": obs, "p": float((cont + 1) / (NPERM + 1)),
            "mediaCentradaPorTipo": medias}


def s3(S: list[dict]) -> dict:
    """Entre pares sem relacao direta (distancia 2 e 3), distancia 3 acopla depois de 2."""
    return wilcoxon([s["d3_menos_d2"] for s in S if s["topologia"] in ("distribuida", "modular")], "greater")


def s4(blocos: dict) -> dict:
    """A centralizada fecha uma fracao maior de tramas do que a distribuida."""
    dif = [v["centralizada"]["fechamento"] - v["distribuida"]["fechamento"] for v in blocos.values()]
    r = wilcoxon(dif, "greater")
    r["mediaCentralizada"] = float(np.nanmean([v["centralizada"]["fechamento"] for v in blocos.values()]))
    r["mediaDistribuida"] = float(np.nanmean([v["distribuida"]["fechamento"] for v in blocos.values()]))
    return r


# ------------------------------------------------------------------ descritivos
def descritivos(S: list[dict]) -> dict:
    d: dict = {}
    d["desfechoAntigoMedio"] = {t: float(np.mean([s["antigo"] for s in S if s["topologia"] == t])) for t in TOPOLOGIAS}
    d["referenciaEstudo3_compartilhada"] = {"distribuida": 6.1, "centralizada": 9.7, "modular": 11.0}
    d["vivaMedia"] = {t: float(np.mean([s["viva"] for s in S if s["topologia"] == t])) for t in TOPOLOGIAS}
    conv = {}
    for t in TOPOLOGIAS:
        x = [s["viva"] for s in S if s["topologia"] == t]
        c = [v for v in x if v <= 12]
        conv[t] = {"sessoes": len(x), "convergem": len(c), "fracao": len(c) / len(x),
                   "diaMedioEntreAsQueConvergem": float(np.mean(c)) if c else None}
    d["convergencia"] = conv
    d["rhoDistanciaPrimeiroDiaMediano"] = {
        t: float(np.nanmedian([s["rho"] for s in S if s["topologia"] == t])) for t in TOPOLOGIAS}
    tipos = sorted({r for s in S for _, r, _ in s["arestas"]})
    d["diaMedioAcoplamentoTipoXTopologia"] = {
        r: {t: float(np.mean([x[2] for s in S if s["topologia"] == t for x in s["arestas"] if x[1] == r]))
            for t in TOPOLOGIAS} for r in tipos}
    return d


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("pasta")
    ap.add_argument("--saida", default=str(RAIZ / "experimentos" / "tese" / "estudo4"))
    a = ap.parse_args()
    S0 = carregar(a.pasta)
    S, blocos = blocos_completos(S0)
    out: dict = {"sessoesLidas": len(S0), "sessoesAnalisadas": len(S), "blocosCompletos": len(blocos),
                 "modelos": sorted({s["modelo"] for s in S})}
    out["primario"] = primario(blocos)
    sec = {"S1_ponteAtrasa": s1(S), "S2_tipoDeRelacao": s2(S), "S3_distancia3Depois2": s3(S), "S4_fechamentoCentralizada": s4(blocos)}
    out["secundarios"] = sec
    out["holmSecundarios"] = E3.holm({"S1": sec["S1_ponteAtrasa"]["p"], "S2": sec["S2_tipoDeRelacao"]["p"],
                                      "S3": sec["S3_distancia3Depois2"]["p"], "S4": sec["S4_fechamentoCentralizada"]["p"]})
    out["descritivos"] = descritivos(S)
    out["porSessao"] = [{"sessao": s["sessao"], "mundo": s["mundo"], "bloco": s["bloco4"], "topologia": s["topologia"],
                         "diaLinhaUnicaViva": s["viva"], "diaLinhaUnicaAntigo": s["antigo"],
                         "fechamento": s["fechamento"], "rhoDistanciaPrimeiroDia": s["rho"],
                         "ponteMenosOutras": s["ponte_menos_outras"], "d3MenosD2": s["d3_menos_d2"],
                         "arestas": s["arestas"]} for s in S]
    dest = Path(a.saida); dest.mkdir(parents=True, exist_ok=True)
    (dest / "resultados.json").write_text(json.dumps(out, indent=1, ensure_ascii=False, default=float), encoding="utf8")
    print(json.dumps({k: v for k, v in out.items() if k != "porSessao"}, indent=1, ensure_ascii=False, default=float)[:7000])


if __name__ == "__main__":
    main()
