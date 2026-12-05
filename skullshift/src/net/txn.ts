/**
 * Transação do Firebase sem a armadilha do cache: a 1ª tentativa recebe o valor do cache local,
 * que pode ser null mesmo com o dado existindo no servidor. Se a regra desistir diante de um null,
 * devolvemos null (não muda nada) para o Firebase conferir com o servidor e tentar de novo com o
 * valor de verdade; se o servidor também estiver vazio, o resultado conta como "não deu".
 */
export type RawTxn<T> = (h: (cur: T | null) => T | null | undefined) => Promise<{ committed: boolean; value: T | null }>;

export async function safeTransaction<T>(run: RawTxn<T>, fn: (cur: T | null) => T | undefined): Promise<{ committed: boolean; value: T | null }> {
  let gaveUp = false;
  const res = await run((cur) => {
    const next = fn(cur);
    gaveUp = next === undefined;
    if (next === undefined && cur === null) return null;
    return next;
  });
  if (gaveUp) return { committed: false, value: res.value };
  return res;
}
