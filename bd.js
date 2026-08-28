import dotenv from 'dotenv'
import mysql2 from 'mysql2/promise'

    dotenv.config({ path: '.env' });
console.log("URI DO BANCO (Gilda):", process.env.URI ? "carregada" : "FALTANDO");

// Mesmo banco MySQL do Meu Diário, mas pool própria deste servidor.
// Preencha o .env com as MESMAS credenciais do banco que já existe
// (host, user, password, database, URI) — não é um banco novo,
// é uma conexão nova para o MESMO banco.
export const pool = mysql2.createPool({
    uri: process.env.URI,
    waitForConnections: true,
    connectionLimit: 15, // dividido com o servidor do Diário (que também usa o mesmo banco)
})