/**
 * Configuração do projeto Firebase do online (salas amigáveis + sinalização da conexão direta).
 *
 * Para ligar: crie um projeto em console.firebase.google.com → adicione um app Web → copie o
 * objeto de configuração para cá. Ative Authentication → "Anônimo" e crie um Realtime Database
 * (com as regras de firebase/database.rules.json). Enquanto for null, o online mostra que não
 * está configurado. Esses valores não são segredo: vão no jogo publicado; quem protege os dados
 * são as regras do banco.
 */
export const FIREBASE_CONFIG: null | {
  apiKey: string;
  authDomain: string;
  databaseURL: string;
  projectId: string;
  appId: string;
} = null;
