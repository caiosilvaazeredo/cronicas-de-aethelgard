"""Testes da teoria (Emenda 2 do pre-registro do Estudo 3).

Uso:
    python analise/tese/estudo3_teoria.py <pasta-campanha> [--saida DIR]

Compara o Estudo 3 com as previsoes do modelo de coalescencia gravadas, antes
da analise, em experimentos/tese/teoria/previsoes.json (analise/tese/coalescencia.py).
So usa o braco principal (claude-sonnet-5).

T1a  as 12 medias de celula (mundo x informacao) do dia da linha unica crescem
     com as medias previstas (Spearman, unilateral, permutacao exata das celulas);
T1b  com informacao compartilhada, a topologia muda pouco o tempo: toda diferenca
     entre medias de topologia fica dentro de +-1,5 dia (TOST, alfa 0,05 por lado);
T2   por sessao, o primeiro dia de acoplamento previsto para os 15 pares se
     correlaciona com o observado (Wilcoxon unilateral sobre os rho), e essa
     correlacao supera a da distancia no grafo de premissas (Wilcoxon pareado);
T3   nos mundos centralizados com informacao separada, as fusoes se concentram no
     lugar do centro (excesso > 0, Wilcoxon unilateral), mais do que com
     informacao compartilhada (Wilcoxon pareado, unilateral);
T4   a fracao de linhas fechadas e maior com informacao separada (Wilcoxon
     pareado, unilateral) e a diferenca media fica perto da prevista (relatada).
"""
from __future__ import annotations

import argparse
import itertools
import json
import sys
from pathlib import Path

import numpy as np
from scipy import stats

RAIZ = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
import estudo2 as E2  # noqa: E402
import estudo3 as E3  # noqa: E402


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("pastas", nargs="+")
    ap.add_argument("--saida", default=str(RAIZ / "experimentos" / "tese" / "teoria" / "resultados"))
    ap.add_argument("--previsoes", default=str(RAIZ / "experimentos" / "tese" / "teoria" / "previsoes.json"))
    a = ap.parse_args()
    prev = json.loads(Path(a.previsoes).read_text(encoding="utf8"))["mundos"]
    S = E3.carregar(a.pastas)
    modelos = sorted({s["modelo"] for s in S})
    principal = [s for s in S if s["modelo"] == "claude-sonnet-5"] or [s for s in S if s["modelo"] == modelos[0]]
    for s in principal:
        s["desf"] = E3.desfechos(s)
    out = {"sessoes": len(principal)}

    # T1a
    cel = {}
    for s in principal:
        cel.setdefault((s["mundo"], s["informacao"]), []).append(s["desf"]["diaLinhaUnica"])
    chaves = sorted(cel)
    obs = np.array([np.mean(cel[k]) for k in chaves]); pv = np.array([prev[k[0]][k[1]]["diaUnicaMedia"] for k in chaves])
    rho = stats.spearmanr(pv, obs).statistic
    rng = np.random.default_rng(5); perm = [stats.spearmanr(pv, rng.permutation(obs)).statistic for _ in range(20000)]
    out["T1a"] = {"celulas": [{"mundo": k[0], "informacao": k[1], "observado": float(o), "previsto": float(p)}
                              for k, o, p in zip(chaves, obs, pv)],
                  "rho": float(rho), "p": float((np.sum(np.array(perm) >= rho) + 1) / 20001)}

    # T1b: TOST entre pares de topologias, informacao compartilhada
    comp = [s for s in principal if s["informacao"] == "compartilhada"]
    tops = ("centralizada", "distribuida", "modular"); margem = 1.5; t1b = {}
    for t1, t2 in itertools.combinations(tops, 2):
        x = np.array([s["desf"]["diaLinhaUnica"] for s in comp if s["topologia"] == t1], float)
        y = np.array([s["desf"]["diaLinhaUnica"] for s in comp if s["topologia"] == t2], float)
        if len(x) < 2 or len(y) < 2:
            t1b[f"{t1}-{t2}"] = {"n": [len(x), len(y)], "p": None}; continue
        d = x.mean() - y.mean()
        se = np.sqrt(x.var(ddof=1) / len(x) + y.var(ddof=1) / len(y)) or 1e-9
        gl = len(x) + len(y) - 2
        p_inf = stats.t.sf((d + margem) / se, gl); p_sup = stats.t.cdf((d - margem) / se, gl)
        t1b[f"{t1}-{t2}"] = {"dif": float(d), "pTOST": float(max(p_inf, p_sup)), "equivalente": bool(max(p_inf, p_sup) < .05)}
    out["T1b"] = {"margemDias": margem, "comparacoes": t1b}

    # T2
    r_mod, r_dist = [], []
    for s in principal:
        ids = s["mundoCfg"]["variantes"]["6"]
        _, T = E2.acoplamento(s["eventos"], ids)
        obs_t = E2._sup(T)
        pe = prev[s["mundo"]][s["informacao"]]["primeiroDiaEsperado"]
        pr = np.array([pe[f"{a}~{b}"] for a, b in itertools.combinations(ids, 2)])
        dist = E2._sup(E3.distancias_mundo(s["mundoCfg"]))
        if np.std(obs_t) == 0:
            continue
        r_mod.append(stats.spearmanr(pr, obs_t).statistic)
        r_dist.append(stats.spearmanr(dist, obs_t).statistic if np.std(dist) > 0 else np.nan)
    r_mod, r_dist = np.array(r_mod), np.array(r_dist)
    ok = ~np.isnan(r_dist)
    out["T2"] = {"n": int(len(r_mod)), "rhoMedianoModelo": float(np.median(r_mod)),
                 "pModelo": float(stats.wilcoxon(r_mod, alternative="greater").pvalue),
                 "rhoMedianoDistancia": float(np.median(r_dist[ok])),
                 "pModeloMelhorQueDistancia": float(stats.wilcoxon(r_mod[ok], r_dist[ok], alternative="greater").pvalue)
                 if np.any(r_mod[ok] != r_dist[ok]) else None}

    # T3
    cen = [s for s in principal if s["topologia"] == "centralizada"]
    sep = [s["desf"]["lugarAlvoExcesso"] for s in cen if s["informacao"] == "separada" and s["desf"]["lugarAlvoExcesso"] is not None]
    out["T3a"] = E3.maior_que_zero(sep)
    out["T3b"] = E3.pareado(cen, "informacao", "separada", "compartilhada", "lugarAlvoExcesso", "greater")
    out["T3previsto"] = {k: {i: prev[k][i]["excessoAlvo"] for i in ("compartilhada", "separada")}
                         for k in prev if prev[k]["tipo"] == "centralizada"}

    # T4
    out["T4"] = E3.pareado(principal, "informacao", "separada", "compartilhada", "fechamento", "greater")
    out["T4"]["previsto"] = {"separada": float(np.mean([prev[k]["separada"]["fechamento"] for k in prev])),
                             "compartilhada": float(np.mean([prev[k]["compartilhada"]["fechamento"] for k in prev]))}
    dest = Path(a.saida); dest.mkdir(parents=True, exist_ok=True)
    (dest / "resultados.json").write_text(json.dumps(out, indent=1, ensure_ascii=False, default=float), encoding="utf8")
    print(json.dumps(out, indent=1, ensure_ascii=False, default=float)[:4000])


if __name__ == "__main__":
    main()
