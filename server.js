import express from "express";
import cors from "cors";
import { pool } from "./bd.js";

const app = express();
export const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// GET — lista os posts da Gilda
app.get("/posts-gilda", async (req, res) => {
  try {
    const [posts] = await pool.query(`
      SELECT id, titulo, texto, url, humor, tipo_post, curtidas, DATE_FORMAT(criado_em, '%d/%m/%Y às %H:%i') AS criado_em 
      FROM posts_gilda 
      ORDER BY id DESC
    `);
    res.json(posts);
  } catch (erro) {
    console.error("Erro em pegar posts da Gilda: ", erro);
    res.status(500).json({ erro: "Erro ao buscar posts" });
  }
});

// PATCH — incrementa a curtida de um post (cada clique soma +1)
app.patch("/posts-gilda/:id/curtir", async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query(
      `UPDATE posts_gilda SET curtidas = curtidas + 1 WHERE id = ?`, [id]
    );
    const [linhas] = await pool.query(
      `SELECT curtidas FROM posts_gilda WHERE id = ?`, [id]
    );
    if (linhas.length === 0) {
      return res.status(404).json({ erro: "Post não encontrado" });
    }
    res.json({ curtidas: linhas[0].curtidas });
  } catch (erro) {
    console.error("Erro ao curtir:", erro);
    res.status(500).json({ erro: "Erro ao curtir o post" });
  }
});

// POST — cria um post da Gilda
app.post("/posts-gilda", async (req, res) => {
  try {
    const { TipoPost, TipoHumor, Titulo, Texto, Url } = req.body;

    const [result] = await pool.query(
      `INSERT INTO posts_gilda (titulo, texto, url, humor, tipo_post, criado_em) VALUES (?, ?, ?, ?, ?, NOW() - INTERVAL 3 HOUR)`,
      [Titulo, Texto, Url, TipoHumor, TipoPost],
    );
    console.log(result);
    res.status(201).json({ ok: true, id: result.insertId });
  } catch (erro) {
    console.error("ERRO NO POST DA GILDA:", erro);
    res.status(500).json({ erro: "Erro ao criar post" });
  }
});

// DELETE — apaga um post da Gilda
app.delete("/posts-gilda/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const [resultado] = await pool.query(
      `DELETE FROM posts_gilda WHERE id = ?`, [id]
    );
    console.log(resultado);
    res.json({ ok: true });
  } catch (erro) {
    console.error("Erro: ", erro);
    res.status(500).json({ erro: "Erro ao excluir post" });
  }
});

app.listen(PORT, () => {
  console.log(
    `servidor da Gilda rodando na porta ${PORT}! url de acesso http://localhost:${PORT}`,
  );
});