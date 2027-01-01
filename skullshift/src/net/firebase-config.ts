/**
 * Configuração do projeto Firebase do online (salas amigáveis + sinalização da conexão direta).
 *
 * Para ligar: siga docs/online/LIGAR.md. O script `node scripts/online/ligar.cjs` confere o projeto e grava o
 * objeto aqui. Enquanto for null, o online mostra que não está configurado. Esses valores não são segredo: vão
 * no jogo publicado; quem protege os dados são as regras do banco (firebase/database.rules.json).
 */
export interface FirebaseConfig {
  apiKey: string;
  authDomain: string;
  databaseURL: string;
  projectId: string;
  appId: string;
}
export const FIREBASE_CONFIG: null | FirebaseConfig = null;

/**
 * Servidores TURN (opcional): repassam a partida quando a rede de um dos dois não deixa ligar direto (4G/5G com
 * CGNAT, redes de empresa). Sem nenhum, essas duplas não jogam. O que for posto aqui vai no jogo publicado e
 * qualquer um vê e pode gastar: use credencial com limite de consumo. Exemplo:
 *   { urls: ['turn:turn.exemplo.com:3478', 'turns:turn.exemplo.com:5349'], username: 'x', credential: 'y' }
 */
export const TURN_SERVERS: RTCIceServer[] = [];
