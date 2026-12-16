"""Matriz x grafo (Estudo 2, secao "correlacao entre matrizes e grafos").

Compara, nas 44 sessoes do Estudo 1, o quanto a representacao em matriz do
artigo (premissa x premissa, so a adjacencia das premissas entre agentes) e a
representacao em grafo (premissa, faccao, local inicial, lugares das premissas e
distancia no grafo heterogeneo) explicam a estrutura da historia.

  acoplamento Y (ligacoes causais entre os eventos de i e j):  R2 e R2 ajustado
  primeiro dia de acoplamento T:                                 rho de Spearman

Uso: python analise/tese/matriz_vs_grafo.py
Saida: experimentos/tese/estudo2/matriz_vs_grafo.json
"""
import json
import sys
from pathlib import Path

import numpy as np
from scipy import stats

RAIZ = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
import estudo2 as E2  # noqa: E402

N_PARES = 15


def r2(y, xs):
    X = np.column_stack([np.ones_like(y)] + xs)
    b, *_ = np.linalg.lstsq(X, y, rcond=None)
    e = y - X @ b
    return 1 - e.var() / y.var()


def ajustado(r, k):
    return 1 - (1 - r) * (N_PARES - 1) / (N_PARES - k - 1)


def main():
    S = E2.obter_cache(RAIZ / ".cache-estudo2.json")
    mundos = {}
    lin = []
    for s in S:
        if s["mundo"] not in mundos:
            w = json.loads((RAIZ / "mundos" / f"{s['mundo']}.json").read_text(encoding="utf8"))
            at = w["variantes"]["6"]
            G, *_ = E2.grafo_mundo(s["mundo"], at)
            mundos[s["mundo"]] = (at, E2.matrizes_mundo(G, at, s["mundo"]))
        at, M = mundos[s["mundo"]]
        Y, T = E2.acoplamento(s["eventos"], at)
        y = E2._sup(Y / Y.sum()) if Y.sum() else E2._sup(Y)
        t = E2._sup(T)
        if y.var() == 0:
            continue
        P = E2._sup(M["premissa"]); D = E2._sup(M["distancia"])
        xg = [E2._sup(M[k]) for k in ("premissa", "faccao", "local", "lugarPremissa")] + [D]
        xg = [x for x in xg if x.var() > 0]
        rm, rg = r2(y, [P]), r2(y, xg)
        lin.append({"sessao": f"{s['metodo']}/{s['sessao']}", "r2Matriz": rm, "r2Grafo": rg,
                    "r2AjMatriz": ajustado(rm, 1), "r2AjGrafo": ajustado(rg, len(xg)),
                    "rhoMatriz": stats.spearmanr(-P, t).statistic, "rhoGrafo": stats.spearmanr(D, t).statistic})
    A = {k: np.array([x[k] for x in lin], float) for k in lin[0] if k != "sessao"}
    ok = ~np.isnan(A["rhoMatriz"]) & ~np.isnan(A["rhoGrafo"])
    out = {"sessoes": len(lin),
           "acoplamento": {"r2MedianoMatriz": float(np.median(A["r2Matriz"])), "r2MedianoGrafo": float(np.median(A["r2Grafo"])),
                           "r2AjMedianoMatriz": float(np.median(A["r2AjMatriz"])), "r2AjMedianoGrafo": float(np.median(A["r2AjGrafo"])),
                           "pAjGrafoMaior": float(stats.wilcoxon(A["r2AjGrafo"], A["r2AjMatriz"], alternative="greater").pvalue),
                           "sessoesGrafoMelhor": int(np.sum(A["r2AjGrafo"] > A["r2AjMatriz"]))},
           "primeiroDia": {"rhoMedianoMatriz": float(np.median(A["rhoMatriz"][ok])), "rhoMedianoGrafo": float(np.median(A["rhoGrafo"][ok])),
                           "pGrafoMaior": float(stats.wilcoxon(A["rhoGrafo"][ok], A["rhoMatriz"][ok], alternative="greater").pvalue),
                           "n": int(ok.sum())},
           "porSessao": lin}
    dest = RAIZ / "experimentos" / "tese" / "estudo2"
    (dest / "matriz_vs_grafo.json").write_text(json.dumps(out, indent=1, ensure_ascii=False, default=float), encoding="utf8")
    print(json.dumps({k: v for k, v in out.items() if k != "porSessao"}, indent=1))


if __name__ == "__main__":
    main()
