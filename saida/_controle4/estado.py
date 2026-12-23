"""Estado da coleta do Estudo 4: sessões, refazer, falhas de estrutura, custo real e modelo efetivo.
O custo real soma o custoUsd das respostas gravadas em .cache-llm/ depois de INICIO (o cache também
guarda as chamadas do Estudo 3)."""
import glob, json, os
R = '/home/user/cronicas-de-aethelgard'
B = f'{R}/saida/e4-principal'
ini = float(open(f'{R}/saida/_controle4/INICIO').read()) if os.path.exists(f'{R}/saida/_controle4/INICIO') else None
validas, refazer = 0, []
for r in glob.glob(f'{B}/*/resumo.json'):
    d = json.load(open(r))
    if d['dias'] < 12 or d['agentesSemAcao'] / (6 * d['dias']) > 0.20:
        refazer.append(r.split('/')[-2])
    else:
        validas += 1
tot = bad = 0
for f in glob.glob(f'{B}/*/chamadas.jsonl'):
    for l in open(f):
        try: c = json.loads(l)
        except Exception: continue
        tot += 1; bad += bool(c.get('falhaEstrutura'))
real, modelos, n = 0.0, set(), 0
for raiz, _, arqs in os.walk(f'{R}/.cache-llm'):
    for a in arqs:
        p = os.path.join(raiz, a)
        if ini is not None and os.path.getmtime(p) < ini: continue
        try: c = json.load(open(p))
        except Exception: continue
        real += c.get('custoUsd') or 0; n += 1
        modelos.add(c.get('modeloEfetivo'))
print(json.dumps({'validas': validas, 'refazer': len(refazer), 'refazerIds': refazer, 'chamadas': tot,
                  'falhasEstrutura': bad, 'custoReal': round(real, 2), 'chamadasPagas': n,
                  'modelosEfetivos': sorted(m for m in modelos if m)}))
