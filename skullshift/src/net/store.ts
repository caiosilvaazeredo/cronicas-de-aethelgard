/**
 * O pouco que o online precisa de um banco em tempo real (Firebase Realtime Database).
 * Fica atrás desta interface para testar com MemoryStore e trocar de serviço se um dia precisar.
 * Caminhos são separados por '/', como no Firebase.
 */
export interface SignalStore {
  /** Identidade deste jogador (login anônimo). */
  readonly uid: string;
  /** Escrita atômica: 'fn' recebe o valor atual (ou null) e devolve o novo, ou undefined para desistir. */
  transact<T>(path: string, fn: (cur: T | null) => T | undefined): Promise<{ committed: boolean; value: T | null }>;
  get<T>(path: string): Promise<T | null>;
  set(path: string, value: unknown): Promise<void>;
  /** Grava vários caminhos de uma vez: ou vão todos, ou nenhum (a denúncia e o contador dela). */
  update(values: Record<string, unknown>): Promise<void>;
  /** Acrescenta numa lista (em ordem de chegada). */
  push(path: string, value: unknown): Promise<void>;
  /** Cada item da lista (os que já existem e os novos), em ordem. Devolve a função para parar de ouvir. */
  onAdded(path: string, cb: (value: unknown) => void): () => void;
  /** O valor agora e a cada mudança. */
  onValue<T>(path: string, cb: (value: T | null) => void): () => void;
  remove(path: string): Promise<void>;
  /** Apaga o caminho se este jogador cair (feito pelo servidor do Firebase). Devolve a função que desarma. */
  removeOnDisconnect(path: string): Promise<() => void>;
  /** A hora do servidor, para gravar (no Firebase, uma marca que ele troca pela hora: o relógio do aparelho pode estar errado). */
  stamp(): unknown;
}
