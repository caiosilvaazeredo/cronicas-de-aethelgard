"""Emenda 1 do pré-registro do Estudo 3: causas descartadas no modo separado.

Uso: python analise/tese/emenda1_causas.py saida/e3-fatorial [--saida ARQ]

O contador causasDesconhecidas não é exportado para resumo.json. Aqui ele é
reconstruído de chamadas.jsonl: para cada chamada de ação de um personagem no
modo separado, as causas citadas na resposta (campo json, a resposta já
interpretada) que não aparecem no causadoPor do evento gravado (eventos.jsonl).
Os cortes por causasMaximas são contados à parte (causasExcedentes do resumo).
Só descreve; não há teste associado no pré-registro.
"""
import argparse
import glob
import json
from pathlib import Path

import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument("pasta")
ap.add_argument("--saida", default="experimentos/tese/estudo3/resultados/emenda1_causas.json")
a = ap.parse_args()
por = []
for d in sorted(glob.glob(f"{a.pasta}/*info-separada*/")):
    ev = {e["id"]: e for e in map(json.loads, open(d + "eventos.jsonl"))}
    resumo = json.load(open(d + "resumo.json"))
    citadas = descartadas = acoes = 0
    for c in map(json.loads, open(d + "chamadas.jsonl")):
        if c["papel"] != "agentes" or not c["tarefa"].startswith("acao-agente-"):
            continue
        aid = c["tarefa"][len("acao-agente-"):]
        lst = (c.get("json") or {}).get("acoes") or []
        x = next((y for y in lst if y.get("agenteId") == aid), lst[0] if len(lst) == 1 else None)
        e = ev.get(f"D{c['dia']}.{aid}")
        if x is None or e is None:
            continue
        cit = list(dict.fromkeys(x.get("causadoPor") or []))
        citadas += len(cit); acoes += 1
        descartadas += len([k for k in cit if k not in set(e["causadoPor"])])
    excedentes = resumo.get("causasExcedentes", 0) or 0
    por.append({"sessao": Path(d).name, "acoes": acoes, "causasCitadas": citadas,
                "naoGravadas": descartadas, "excedentesNoResumo": excedentes,
                "causasDesconhecidas": descartadas - excedentes,
                "fracaoDescartada": (descartadas - excedentes) / citadas if citadas else None})
fr = np.array([p["fracaoDescartada"] for p in por if p["fracaoDescartada"] is not None])
out = {"sessoes": len(por), "totalCitadas": sum(p["causasCitadas"] for p in por),
       "totalDesconhecidas": sum(p["causasDesconhecidas"] for p in por),
       "fracaoMedianaPorSessao": float(np.median(fr)), "fracaoMinMax": [float(fr.min()), float(fr.max())],
       "porSessao": por}
out["fracaoGlobal"] = out["totalDesconhecidas"] / out["totalCitadas"]
Path(a.saida).write_text(json.dumps(out, indent=1, ensure_ascii=False), encoding="utf8")
print(json.dumps({k: v for k, v in out.items() if k != "porSessao"}, indent=1))
