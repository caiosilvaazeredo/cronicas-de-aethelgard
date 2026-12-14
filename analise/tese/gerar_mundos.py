"""Gera os mundos do Estudo 3 a partir de uma especificacao de grafo.

Uso:
    python analise/tese/gerar_mundos.py

Cada mundo combina um cenario (elenco, lugares e objetos) com uma topologia
(quem, nas premissas, se refere a quem e em que lugar). O conteudo e
balanceado: todas as topologias usam os mesmos 7 tipos de relacao, uma vez
cada, os mesmos 6 personagens e os mesmos 6 lugares, e cada personagem comeca
no seu proprio lugar. So a fiacao muda. Assim, a topologia do grafo de mundo e
a variavel independente, e o texto das premissas e consequencia dela.

Topologias (7 arestas agente-agente cada):
  centralizada  estrela em torno do personagem 0, mais (1,2) e (3,4); todas as
                relacoes ancoradas em lugar usam o lugar do personagem 0;
  modular       dois triangulos {0,1,2} e {3,4,5} ligados pela ponte (2,3);
                cada modulo ancora as relacoes no seu lugar, e a ponte ancora
                num terceiro lugar, que so ela cita;
  distribuida   anel 0-1-2-3-4-5-0 mais a corda (0,3); cada relacao ancorada
                usa um lugar diferente.

Saida: mundos/t3-<cenario>-<topologia>.json, com o campo "grafo" (as arestas
do grafo de mundo desenhado) e "topologia" (metricas), e um resumo em
experimentos/tese/estudo3/mundos.json.
"""

from __future__ import annotations

import json
from pathlib import Path

import networkx as nx
import numpy as np

RAIZ = Path(__file__).resolve().parents[2]

# ------------------------------------------------------------------ cenarios
CENARIOS = {
    "sargaco": {
        "nome": "Ilha do Sargaço",
        "descricao": "A Ilha do Sargaço é uma vila de pescadores de Aethelgard, isolada por correntes frias. O peixe salgado é vendido aos barcos que passam duas vezes por mês; o resto do tempo, a ilha só tem a si mesma.",
        "personagens": [
            ("dalva", "Dalva Quilha", "dona da salga"),
            ("elias", "Elias Brandão", "mestre do farol"),
            ("ines", "Inês Corvina", "curandeira"),
            ("otavio", "Otávio Rede", "dono do maior barco"),
            ("zuleica", "Zuleica Mar", "guardiã do armazém comunal"),
            ("teo", "Téo Arraia", "jovem pescador"),
        ],
        "lugares": [
            ("salga", "o", "Galpão da Salga", "Galpão de tábuas onde o peixe é aberto, salgado e empilhado em barris."),
            ("farol", "o", "Farol do Norte", "Torre de pedra no rochedo, com uma sala de guarda e um livro de registros dos barcos."),
            ("casa-ervas", "a", "Casa das Ervas", "Casebre cheio de raízes secas, onde a ilha vai buscar remédio e conselho."),
            ("enseada", "a", "Enseada dos Barcos", "Praia de cascalho onde os barcos são puxados para a areia e consertados."),
            ("armazem", "o", "Armazém Comunal", "Depósito de pedra onde se guardam o sal, as redes de reserva e a parte de cada família."),
            ("pedra-alta", "a", "Pedra Alta", "Rochedo no sul da ilha, onde se vigiam os cardumes e os barcos que chegam."),
        ],
        "objeto": "os barris de peixe da última safra",
    },
    "ferro": {
        "nome": "Vila do Ferro",
        "descricao": "A Vila do Ferro cresceu em volta de uma mina na serra de Aethelgard. O minério desce em carroças uma vez por semana; com ele descem as notícias, e sobem as dívidas.",
        "personagens": [
            ("graca", "Graça Bigorna", "dona da forja"),
            ("heitor", "Heitor Lume", "capataz da mina"),
            ("jacira", "Jacira Pó", "boticária"),
            ("leonel", "Leonel Carreta", "dono das carroças"),
            ("mirian", "Mirian Selo", "escrivã da balança"),
            ("caua", "Cauã Picareta", "mineiro novato"),
        ],
        "lugares": [
            ("forja", "a", "Forja Velha", "Oficina quente e escura, onde se consertam ferramentas e se ouvem todas as conversas da vila."),
            ("mina", "a", "Boca da Mina", "Entrada da galeria, com o barracão do capataz e o quadro das turmas."),
            ("botica", "a", "Botica da Serra", "Sala estreita de vidros e pós, onde se tratam tosses, cortes e segredos."),
            ("patio", "o", "Pátio das Carroças", "Terreiro de terra batida onde as carroças são carregadas e os animais descansam."),
            ("balanca", "a", "Casa da Balança", "Prédio de pedra onde o minério é pesado, registrado e guardado até descer a serra."),
            ("mirante", "o", "Mirante da Serra", "Curva alta da estrada, de onde se vê quem sobe e quem desce."),
        ],
        "objeto": "as pepitas da veia nova",
    },
}

# ------------------------------------------------------------------ relacoes
# Cada relacao gera uma frase para a (quem age) e uma para b, com o campo de
# premissa preferido (objetivo, segredo ou crenca). {b}/{a} sao nomes;
# {pb}/{pa} sao papeis; {L} e o lugar de ancora; {O} e o objeto do cenario.
RELACOES = {
    "divida": (("segredo", "deve uma soma alta a {b} e está com o pagamento atrasado"),
               ("crenca", "{a} vai tentar fugir da dívida")),
    "rivalidade": (("objetivo", "tomar o lugar de {b} como {pb}"),
                   ("crenca", "{a} quer o seu lugar")),
    "testemunha": (("segredo", "viu {b} sair {deL} na noite em que o fogo começou"),
                   ("crenca", "alguém sabe que esteve {emL} naquela noite")),
    "suspeita": (("crenca", "{b} esconde alguma coisa {emL}"),
                 ("segredo", "guarda {emL} algo que ninguém pode encontrar")),
    "negocio": (("objetivo", "comprar de {b} {O}, que estão {emL}"),
                ("crenca", "{a} pagaria bem para ficar com {O}")),
    "protecao": (("segredo", "acoberta {b} diante de toda a vila"),
                 ("crenca", "{a} está do seu lado")),
    "promessa": (("crenca", "{b} lhe prometeu ajuda e vai cumprir"),
                 ("segredo", "prometeu ajudar {a} e não tem intenção de cumprir")),
}
ANCORADAS = {"testemunha", "suspeita", "negocio"}
# relacoes que o alvo (b) nao sabe de quem vem: no modo de informacao separada,
# a aresta so aparece para quem age (a)
OCULTAS_PARA_B = {"testemunha", "suspeita"}

# ------------------------------------------------------------------ topologias
# (a, b, relacao, indice do lugar de ancora ou None)
TOPOLOGIAS = {
    "centralizada": [
        (0, 1, "rivalidade", None), (0, 2, "testemunha", 0), (0, 3, "negocio", 0),
        (0, 4, "suspeita", 0), (0, 5, "protecao", None), (1, 2, "divida", None), (3, 4, "promessa", None),
    ],
    "modular": [
        (0, 1, "rivalidade", None), (1, 2, "suspeita", 1), (2, 0, "promessa", None),
        (3, 4, "negocio", 4), (4, 5, "divida", None), (5, 3, "protecao", None),
        (2, 3, "testemunha", 5),  # ponte, ancorada num lugar que so ela cita
    ],
    "distribuida": [
        (0, 1, "rivalidade", None), (1, 2, "testemunha", 2), (2, 3, "divida", None),
        (3, 4, "suspeita", 4), (4, 5, "promessa", None), (5, 0, "negocio", 0), (0, 3, "protecao", None),
    ],
}

OBJETIVOS_PROPRIOS = "cuidar {deL} e não deixar que nada lhe falte"


def com_artigo(art: str, nome: str) -> dict:
    return {"L": nome, "deL": ("do " if art == "o" else "da ") + nome, "emL": ("no " if art == "o" else "na ") + nome}


def gerar(cid: str, tid: str) -> dict:
    c = CENARIOS[cid]
    P = c["personagens"]; Lg = c["lugares"]
    slots = {p[0]: {"objetivo": [], "segredo": [], "crenca": []} for p in P}
    arestas = []
    for a, b, rel, li in TOPOLOGIAS[tid]:
        ida, na, pa = P[a]; idb, nb, pb = P[b]
        locs = com_artigo(Lg[li][1], Lg[li][2]) if li is not None else {"L": "", "deL": "", "emL": ""}
        fa, fb = RELACOES[rel]
        ctx = {"a": na, "b": nb, "pa": pa, "pb": pb, "O": c["objeto"], **locs}
        slots[ida][fa[0]].append(fa[1].format(**ctx))
        slots[idb][fb[0]].append(fb[1].format(**ctx))
        arestas.append({"de": ida, "rel": rel, "para": idb, **({"onde": Lg[li][0]} if li is not None else {}),
                        "visivelPara": [ida] if rel in OCULTAS_PARA_B else [ida, idb]})
    agentes = []
    for i, (aid, nome, papel) in enumerate(P):
        s = slots[aid]
        objetivos = s["objetivo"] or [OBJETIVOS_PROPRIOS.format(**com_artigo(Lg[i][1], Lg[i][2]))]
        segredos = s["segredo"]
        crencas = s["crenca"] + [f"também quer {o}" for o in objetivos[1:]] + [f"também {x}" for x in segredos[1:]]
        agentes.append({
            "id": aid, "nome": nome, "faccao": None, "papel": papel,
            "objetivo": objetivos[0],
            "segredo": segredos[0] if segredos else None,
            "localInicial": Lg[i][0],
            "crencas": crencas,
        })
    ids = [p[0] for p in P]
    return {
        "id": f"t3-{cid}-{tid}",
        "nome": c["nome"],
        "descricao": c["descricao"],
        "locais": [{"id": l[0], "nome": l[2], "descricao": l[3]} for l in Lg],
        "faccoes": [],
        "agentes": agentes,
        "variantes": {"6": ids},
        "grafo": {"arestas": arestas},
        "topologia": {"cenario": cid, "tipo": tid, **metricas(ids, arestas, [l[0] for l in Lg], agentes)},
    }


def metricas(ids, arestas, lugares, agentes) -> dict:
    Ga = nx.Graph(); Ga.add_nodes_from(ids)
    Ga.add_edges_from((e["de"], e["para"]) for e in arestas)
    Gh = Ga.copy(); Gh.add_nodes_from(lugares)
    for a in agentes:
        Gh.add_edge(a["id"], a["localInicial"])
    for e in arestas:
        if "onde" in e:
            Gh.add_edge(e["de"], e["onde"]); Gh.add_edge(e["para"], e["onde"])
    lap = lambda G: np.sort(np.linalg.eigvalsh(nx.laplacian_matrix(G).toarray().astype(float)))
    graus = np.array([d for _, d in Ga.degree()])
    comunidades = nx.community.greedy_modularity_communities(Ga)
    return {
        "lambda2Agentes": round(float(lap(Ga)[1]), 4),
        "lambda2Heterogeneo": round(float(lap(Gh)[1]), 4),
        "modularidade": round(float(nx.community.modularity(Ga, comunidades)), 4),
        "centralizacaoGrau": round(float((graus.max() - graus).sum() / ((len(ids) - 1) * (len(ids) - 2))), 4),
        "distanciaMedia": round(float(nx.average_shortest_path_length(Ga)), 4),
        "arestasAgentes": Ga.number_of_edges(),
        "lugaresDeAncora": sorted({e["onde"] for e in arestas if "onde" in e}),
    }


def main() -> None:
    resumo = []
    for cid in CENARIOS:
        for tid in TOPOLOGIAS:
            m = gerar(cid, tid)
            (RAIZ / "mundos" / f"{m['id']}.json").write_text(json.dumps(m, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
            resumo.append({"id": m["id"], **m["topologia"]})
    dest = RAIZ / "experimentos" / "tese" / "estudo3"
    dest.mkdir(parents=True, exist_ok=True)
    (dest / "mundos.json").write_text(json.dumps(resumo, ensure_ascii=False, indent=1), encoding="utf8")
    for r in resumo:
        print(r)


if __name__ == "__main__":
    main()
