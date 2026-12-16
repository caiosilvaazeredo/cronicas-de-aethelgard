import json, glob, sys
pasta = sys.argv[1] if len(sys.argv) > 1 else 'saida/e3-fatorial'
tot = 0
for r in sorted(glob.glob(pasta + '/*/resumo.json')):
    d = json.load(open(r)); s = r.split('/')[-2]
    perdidas = d['agentesSemAcao'] / (6 * d['dias'])
    tot += d.get('custoUsd') or 0
    flag = '  <-- REFAZER' if d['dias'] < 12 or perdidas > 0.20 else ''
    print(f"{s[-85:]:85s} dias={d['dias']:2d} semAcao={perdidas:.0%} erros={d['errosDeChamada']} US${d.get('custoUsd') or 0:.2f}{flag}")
print(f"custo acumulado: US$ {tot:.2f}")
# custo real: cada chamada paga fica uma vez no cache da campanha, inclusive as de execuções interrompidas
import os
real = n = 0
for raiz, _, arqs in os.walk('.cache-llm'):
    for a in arqs:
        try:
            c = json.load(open(os.path.join(raiz, a)))
        except Exception:
            continue
        real += c.get('custoUsd') or 0; n += 1
print(f"custo real (cache, {n} chamadas pagas): US$ {real:.2f}  | diferença das interrompidas: US$ {real - tot:.2f}")
