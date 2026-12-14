"""Calculo de amostra do Estudo 3 por simulacao, a partir das 32 sessoes de 12 dias do Estudo 2.

Desfecho de sessao: dia em que resta uma unica linha nao absorvida (13 se nunca).
Efeito simulado: deslocamento de delta dias por nivel de topologia (centralizada,
distribuida, modular) e de delta dias para informacao separada. Testes: tendencia
ordenada por permutacao estratificada (Spearman com a ordem prevista) e
Mann-Whitney para informacao. Sai experimentos/tese/estudo3/poder.json.
"""
import json
from pathlib import Path
import numpy as np
from scipy import stats

RAIZ = Path(__file__).resolve().parents[2]
r = json.loads((RAIZ / "experimentos/tese/estudo2/resultados.json").read_text())
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
import estudo2  # noqa: E402
S = estudo2.obter_cache(RAIZ / ".cache-estudo2.json")
base = []
for s in S:
    if s["dias"] != 12:
        continue
    nasc = [t for t in s["linhagem"]["tramas"].values() if t["origem"] == "nascimento"]
    viv = lambda d: sum(1 for t in nasc if t["nasceuEm"] <= d and (t["fundiuEm"] is None or t["fundiuEm"] > d))
    base.append(next((d for d in range(2, 13) if viv(d) == 1), 13))
base = np.array(base, float)
rng = np.random.default_rng(3)


def sim(rep, delta_top, delta_info, nsim=2000):
    n_cel = rep * 2  # 2 cenarios
    ok_t = ok_i = 0
    for _ in range(nsim):
        dias, top, info = [], [], []
        for k in range(3):
            for inf in (0, 1):
                for rp in (0, 1):
                    x = rng.choice(base, n_cel) + k * delta_top + inf * delta_info
                    dias += list(np.minimum(x, 13)); top += [k] * n_cel; info += [inf] * n_cel
        dias, top, info = map(np.array, (dias, top, info))
        rho = stats.spearmanr(top, dias).statistic
        # permutacao da topologia dentro dos estratos de informacao
        cont = 0
        for _ in range(199):
            tp = top.copy()
            for inf in (0, 1):
                m = info == inf
                tp[m] = rng.permutation(tp[m])
            cont += stats.spearmanr(tp, dias).statistic >= rho
        ok_t += (cont + 1) / 200 < .05
        ok_i += stats.mannwhitneyu(dias[info == 1], dias[info == 0], alternative="greater").pvalue < .05
    return ok_t / nsim, ok_i / nsim


out = {"base": {"n": len(base), "media": float(base.mean()), "dp": float(base.std(ddof=1))}, "cenarios": []}
for rep in (2, 3, 4):
    for dt in (1.0, 1.5):
        pt, pi = sim(rep, dt, 2.0, nsim=400)
        out["cenarios"].append({"repeticoes": rep, "sessoes": rep * 24, "deltaTopologiaDias": dt, "deltaInformacaoDias": 2.0,
                                "poderTopologia": pt, "poderInformacao": pi})
        print(out["cenarios"][-1])
(RAIZ / "experimentos/tese/estudo3/poder.json").write_text(json.dumps(out, indent=1))
