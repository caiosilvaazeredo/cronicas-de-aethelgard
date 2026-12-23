"""Gera os mundos do Estudo 4: as 3 topologias do Estudo 3 com os tipos de relacao sorteados.

Uso: python analise/tese/gerar_mundos_e4.py     (reusa gerar_mundos.py, sem altera-lo)

Desenho: 2 cenarios x 21 atribuicoes x 3 topologias = 126 mundos, uma sessao cada.
Cada bloco (cenario + atribuicao) tem as tres topologias com a mesma linha de atribuicao.
As 21 atribuicoes de um cenario sao 3 quadrados latinos ciclicos (7 giros de 3 ordens
sorteadas): em cada topologia, cada tipo ocupa cada aresta exatamente 3 vezes por cenario.

O lugar pertence a aresta, nao ao tipo. So os tipos de ANCORADAS o citam no texto:
  centralizada  sempre o lugar do personagem 0;
  modular       lugar 1 no modulo {0,1,2}, lugar 4 no modulo {3,4,5}, lugar 5 na ponte;
  distribuida   aresta (i, i+1) usa o lugar i+1; a corda (0,3) usa o primeiro lugar livre
                entre 3, 0, 1, 2, 4, 5, para que as ancoras citadas nunca coincidam.

Saida: mundos/t4-<cenario>-<topologia>-a<NN>.json, campanhas/tese/e4-principal.json,
campanhas/tese/e4-piloto-simulado.json e experimentos/tese/estudo4/mundos.json.
"""
import collections
import copy
import json
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gerar_mundos as G  # noqa: E402

SEMENTE = 20261223
QUADRADOS = 3
TIPOS = list(G.RELACOES)
# (a, b, lugar); None = corda, resolvida em lugares(). As arestas sao as do Estudo 3.
ARESTAS = {
    "centralizada": [(0, 1, 0), (0, 2, 0), (0, 3, 0), (0, 4, 0), (0, 5, 0), (1, 2, 0), (3, 4, 0)],
    "distribuida": [(0, 1, 1), (1, 2, 2), (2, 3, 3), (3, 4, 4), (4, 5, 5), (5, 0, 0), (0, 3, None)],
    "modular": [(0, 1, 1), (1, 2, 1), (2, 0, 1), (3, 4, 4), (4, 5, 4), (5, 3, 4), (2, 3, 5)],
}
PONTE = 6  # posicao da aresta-ponte no mundo modular


def atribuicoes(rng) -> list[list[str]]:
    out = []
    for _ in range(QUADRADOS):
        ordem = [TIPOS[i] for i in rng.permutation(7)]
        out += [[ordem[(p + g) % 7] for p in range(7)] for g in range(7)]
    return out


def topologia(tid: str, tipos: list[str]) -> list[tuple]:
    usados = {l for (_, _, l), r in zip(ARESTAS[tid], tipos) if r in G.ANCORADAS and l is not None}
    livre = next(l for l in (3, 0, 1, 2, 4, 5) if l not in usados)
    return [(a, b, r, (livre if l is None else l) if r in G.ANCORADAS else None)
            for (a, b, l), r in zip(ARESTAS[tid], tipos)]


def main() -> None:
    rng = np.random.default_rng(SEMENTE)
    mundos, resumo = [], []
    for cid in G.CENARIOS:
        for k, tipos in enumerate(atribuicoes(rng), 1):
            bloco = []
            for tid in ARESTAS:
                G.TOPOLOGIAS[tid] = topologia(tid, tipos)
                m = G.gerar(cid, tid)
                m["id"] = f"t4-{cid}-{tid}-a{k:02d}"
                for p, e in enumerate(m["grafo"]["arestas"]):
                    e["posicao"] = p
                m["topologia"].update(atribuicao=k, bloco=f"{cid}-a{k:02d}", tipos=tipos)
                bloco.append(m)
            # ordem de coleta sorteada dentro do bloco; blocos inteiros em sequencia
            mundos += [bloco[i] for i in rng.permutation(3)]
    # blocos em ordem sorteada, para que uma parada antecipada nao deixe um cenario de fora
    blocos = [mundos[i:i + 3] for i in range(0, len(mundos), 3)]
    mundos = [m for i in rng.permutation(len(blocos)) for m in blocos[i]]

    # ------------------------------------------------ conferencias do desenho
    cont = collections.Counter()
    for m in mundos:
        t = m["topologia"]; ar = m["grafo"]["arestas"]
        assert sorted(e["rel"] for e in ar) == sorted(TIPOS)
        onde = [e["onde"] for e in ar if "onde" in e]
        assert len(onde) == 3
        assert len(set(onde)) == {"centralizada": 1, "distribuida": 3}.get(t["tipo"], len(set(onde)))
        for e in ar:
            cont[(t["cenario"], t["tipo"], e["posicao"], e["rel"])] += 1
    assert len(mundos) == 126 and len(cont) == 2 * 3 * 7 * 7 and set(cont.values()) == {QUADRADOS}
    for tid in ARESTAS:
        assert len({(m["topologia"]["lambda2Agentes"], m["topologia"]["modularidade"], m["topologia"]["centralizacaoGrau"])
                    for m in mundos if m["topologia"]["tipo"] == tid}) == 1

    for m in mundos:
        (G.RAIZ / "mundos" / f"{m['id']}.json").write_text(json.dumps(m, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
        resumo.append({"id": m["id"], **m["topologia"]})
    dest = G.RAIZ / "experimentos" / "tese" / "estudo4"; dest.mkdir(parents=True, exist_ok=True)
    (dest / "mundos.json").write_text(json.dumps(resumo, ensure_ascii=False, indent=1), encoding="utf8")

    c = json.loads((G.RAIZ / "campanhas/tese/e3-fatorial.json").read_text(encoding="utf8"))
    c.update(nome="e4-principal", repeticoes=1, sementeBase=800, orcamentoUsd=200,
             descricao="Estudo 4 da tese: 3 topologias x 2 cenarios x 21 atribuicoes sorteadas dos tipos de relacao, uma sessao por mundo.")
    c["dimensoes"].update(mundos=[m["id"] for m in mundos], informacao=["compartilhada"], representacao=["texto"])
    s = copy.deepcopy(c); sim = {"provedor": "simulado", "modelo": "simulado"}
    p = json.loads((G.RAIZ / "campanhas/tese/e3-piloto-simulado.json").read_text(encoding="utf8"))
    s.update(nome="e4-piloto-simulado", descricao="Teste do pipeline do Estudo 4 com o provedor simulado.")
    s["dimensoes"]["modelosAgentes"] = p["dimensoes"]["modelosAgentes"] or [sim]
    s["modelosFixos"] = p["modelosFixos"]
    for x in (c, s):
        (G.RAIZ / "campanhas/tese" / f"{x['nome']}.json").write_text(json.dumps(x, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
    print(f"{len(mundos)} mundos, {len(mundos) // 3} blocos; cada tipo em cada aresta {QUADRADOS}x por cenario e topologia: ok")


if __name__ == "__main__":
    main()
