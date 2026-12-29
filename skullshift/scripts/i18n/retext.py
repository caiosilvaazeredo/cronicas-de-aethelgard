"""Troca textos do jogo (PT-BR) e mantem as traducoes em dia.
Uso (na pasta skullshift): python3 scripts/i18n/retext.py . <modulo de mudancas .py>
O modulo define CH = [(antigo, novo, traducoes)], traducoes = lista de 11 (ordem L) ou 'SUB'.
Texto novo sem chave antiga: antigo=None (so adiciona traducao)."""
import json, sys, collections, re, glob, importlib.util
L = ['en','es','pt-PT','fr','de','it','pl','ru','tr','ja','zh-CN']
# Substituicoes por idioma usadas com traducao 'SUB' (preencha quando precisar).
SUB = {}
base, mod = sys.argv[1], sys.argv[2]
spec = importlib.util.spec_from_file_location('ch', mod); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
def lit(s):  # forma do texto dentro de aspas simples no TS
    return s.replace('\\', '\\\\').replace('\n', '\\n').replace("'", "\\'")
files = [f for f in glob.glob(f'{base}/src/**/*.ts', recursive=True) if not f.endswith('.test.ts')]
src = {f: open(f, encoding='utf8').read() for f in files}
was = dict(src)
sp = f'{base}/src/i18n/strings.json'
lst = json.load(open(sp, encoding='utf8'))
loc = {l: json.load(open(f'{base}/src/i18n/locales/{l}.json', encoding='utf8'), object_pairs_hook=collections.OrderedDict) for l in L}
for old, new, tr in m.CH:
    if old is not None:
        hits = 0
        for f, s in src.items():
            for q in ("'", '"', '`'):
                a = q + (lit(old) if q == "'" else old.replace('\n', '\\n')) + q
                b = q + (lit(new) if q == "'" else new.replace('\n', '\\n')) + q
                n = s.count(a)
                if n: s = s.replace(a, b); hits += n
            src[f] = s
        if not hits: raise SystemExit(f'NAO ACHEI: {old!r}')
        if old in lst: lst[lst.index(old)] = new
        elif new not in lst: lst.append(new)
    elif new not in lst: lst.append(new)
    for i, l in enumerate(L):
        d = loc[l]
        if tr is None:
            v = d.pop(old, None)
            if v is not None: d[new] = v
            continue
        if tr == 'SUB':
            prev = d.get(old)
            if prev is None:
                if l == 'pt-PT': continue
                raise SystemExit(f'sem traducao {l}: {old!r}')
            v = prev
            for a, b in SUB[l]: v = v.replace(a, b)
            if v == prev: raise SystemExit(f'SUB nao pegou {l}: {prev!r}')
        else:
            v = tr[i]
            if v is None: 
                d.pop(old, None); continue
        if old is not None: d.pop(old, None)
        d[new] = v
# So grava o que mudou: outros agentes podem estar editando o resto.
for f, s in src.items():
    if s != was[f]: open(f, 'w', encoding='utf8').write(s)
open(sp, 'w', encoding='utf8').write('[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False) for x in lst) + '\n]\n')
for l, d in loc.items():
    open(f'{base}/src/i18n/locales/{l}.json', 'w', encoding='utf8').write('{\n' + ',\n'.join(f'{json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False)}' for k, v in d.items()) + '\n}\n')
print('ok', len(m.CH))
