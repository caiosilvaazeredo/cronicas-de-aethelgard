/**
 * Phaser de mentira para testes de dados no Node (sem navegador). Qualquer acesso devolve uma
 * classe/função vazia, então módulos que só usam o Phaser dentro de funções podem ser importados.
 */
const make = (): unknown =>
  new Proxy(function () {}, {
    get: (_t, k) => (k === 'prototype' ? {} : k === Symbol.toPrimitive ? () => 0 : make()),
    apply: () => make(),
    construct: () => make() as object,
  });
const Phaser = make();
export default Phaser;
