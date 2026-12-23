import glob, json
tot = 0
for r in sorted(glob.glob('saida/e4-principal/*/resumo.json')):
    d = json.load(open(r)); s = r.split('/')[-2]
    perdidas = d['agentesSemAcao'] / (6 * d['dias'])
    tot += d.get('custoUsd') or 0
    flag = '  <-- REFAZER' if d['dias'] < 12 or perdidas > 0.20 else ''
    print(f"{s[:60]:60s} dias={d['dias']:2d} semAcao={perdidas:.0%} erros={d['errosDeChamada']} US${d.get('custoUsd') or 0:.2f}{flag}")
print(f"custo pelos resumos: US$ {tot:.2f}")
