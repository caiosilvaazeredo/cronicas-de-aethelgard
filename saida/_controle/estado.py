"""Estado da coleta para o supervisor: sessões, refazer, falhas de estrutura e custo real (cache)."""
import glob, json, os, sys
R = '/home/user/cronicas-de-aethelgard'
out = {}
for braco in ('e3-fatorial', 'e3-robustez-modelo'):
    ok = refazer = 0
    for r in glob.glob(f'{R}/saida/{braco}/*/resumo.json'):
        d = json.load(open(r))
        perdidas = d['agentesSemAcao'] / (6 * d['dias'])
        if d['dias'] < 12 or perdidas > 0.20:
            refazer += 1
        else:
            ok += 1
    out[braco] = {'validas': ok, 'refazer': refazer}
tot = bad = 0
for f in glob.glob(f'{R}/saida/e3-*/*/chamadas.jsonl'):
    for l in open(f):
        try:
            c = json.loads(l)
        except Exception:
            continue
        tot += 1; bad += bool(c.get('falhaEstrutura'))
real = 0.0
for raiz, _, arqs in os.walk(f'{R}/.cache-llm'):
    for a in arqs:
        try:
            real += json.load(open(os.path.join(raiz, a))).get('custoUsd') or 0
        except Exception:
            pass
out.update(chamadas=tot, falhasEstrutura=bad, custoReal=round(real, 2))
print(json.dumps(out))
