import express from "express";
import cors from "cors";
import { pool } from "./bd.js";

const app = express();
export const PORT = process.env.PORT || 3001;

app.use(cors({
    origin: [
        'https://franciscofds.github.io'
    ],
    credentials: true
}));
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


// codigo do chat para aba Aprofundar-se
/* =====================================================
   REDE SOCIAL — APROFUNDAR-SE
===================================================== */

import crypto from "crypto";


// -----------------------------------------------------
// SESSÕES DE ADMIN
// -----------------------------------------------------

const sessoesAdmin = new Map();


// -----------------------------------------------------
// LER COOKIE
// -----------------------------------------------------

function pegarCookie(req, nome) {

    const cookies = req.headers.cookie;

    if (!cookies) {
        return null;
    }

    const partes = cookies.split(';');

    for (const parte of partes) {

        const [chave, ...valor] =
            parte.trim().split('=');

        if (chave === nome) {

            return decodeURIComponent(
                valor.join('=')
            );

        }

    }

    return null;
}


// -----------------------------------------------------
// MIDDLEWARE ADMIN
// -----------------------------------------------------

function verificarAdmin(req, res, next) {

    const token =
        pegarCookie(
            req,
            'pop_admin_session'
        );

    if (!token) {

        return res.status(401).json({
            erro: 'Não autorizado.'
        });

    }


    const sessao =
        sessoesAdmin.get(token);


    if (!sessao) {

        return res.status(401).json({
            erro: 'Sessão de administrador inválida.'
        });

    }


    // sessão válida

    next();

}


/* =====================================================
   LOGIN DO ADMIN
===================================================== */

/*
   Coloque no Render:

   ADMIN_PASSWORD=sua_senha_aqui

*/

app.post(
    '/admin/login',
    (req, res) => {

        const { senha } = req.body;


        if (
            !senha ||
            senha !== process.env.ADMIN_PASSWORD
        ) {

            return res.status(401).json({
                erro: 'Senha incorreta.'
            });

        }


        const token =
            crypto.randomBytes(32)
                .toString('hex');


        sessoesAdmin.set(
            token,
            {
                criadoEm: Date.now()
            }
        );


        res.setHeader(
            'Set-Cookie',
            `pop_admin_session=${token}; HttpOnly; Secure; SameSite=None; Path=/`
        );


        res.json({
            sucesso: true
        });

    }
);


/* =====================================================
   LOGOUT
===================================================== */

app.post(
    '/admin/logout',
    (req, res) => {

        const token =
            pegarCookie(
                req,
                'pop_admin_session'
            );


        if (token) {

            sessoesAdmin.delete(token);

        }


        res.setHeader(
            'Set-Cookie',
            'pop_admin_session=; HttpOnly; Secure; SameSite=None; Path=/; Max-Age=0'
        );


        res.json({
            sucesso: true
        });

    }
);


/* =====================================================
   GET — LISTAR CONTEÚDOS
===================================================== */

app.get(
    '/rede-social',
    async (req, res) => {

        try {

            const [posts] =
                await pool.query(`
                    SELECT
                        id,
                        tipo,
                        titulo,
                        descricao,
                        tema,
                        url,
                        thumbnail,
                        criado_em

                    FROM rede_social

                    ORDER BY criado_em DESC
                `);


            res.json(posts);


        } catch (erro) {

            console.error(
                'Erro ao buscar rede social:',
                erro
            );


            res.status(500).json({
                erro: 'Erro ao buscar conteúdos.'
            });

        }

    }
);


/* =====================================================
   POST — QUALQUER PESSOA PODE PUBLICAR
===================================================== */

app.post(
    '/rede-social',
    async (req, res) => {

        try {

            const {
                tipo,
                titulo,
                descricao,
                tema,
                url
            } = req.body;


            if (!titulo || !url) {

                return res.status(400).json({
                    erro:
                        'Título e link são obrigatórios.'
                });

            }


            /* -----------------------------------------
               TENTAR DESCOBRIR THUMBNAIL
            ----------------------------------------- */

            let thumbnail = null;


            // YouTube

            if (
                tipo === 'youtube'
            ) {

                try {

                    const u =
                        new URL(url);


                    let videoId = null;


                    if (
                        u.hostname.includes(
                            'youtu.be'
                        )
                    ) {

                        videoId =
                            u.pathname
                                .replace('/', '')
                                .split('/')[0];

                    }


                    if (
                        u.hostname.includes(
                            'youtube.com'
                        )
                    ) {

                        videoId =
                            u.searchParams
                                .get('v');

                    }


                    if (
                        !videoId &&
                        u.pathname.includes(
                            '/shorts/'
                        )
                    ) {

                        videoId =
                            u.pathname
                                .split('/shorts/')[1]
                                .split('/')[0];

                    }


                    if (videoId) {

                        thumbnail =
                            `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;

                    }

                } catch (erro) {

                    console.log(
                        'Não foi possível identificar YouTube:',
                        erro
                    );

                }

            }


            /* -----------------------------------------
               TIKTOK — TENTAR OEMBED
            ----------------------------------------- */

            if (
                tipo === 'tiktok' &&
                !thumbnail
            ) {

                try {

                    const resposta =
                        await fetch(
                            `https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`
                        );


                    if (resposta.ok) {

                        const dados =
                            await resposta.json();


                        thumbnail =
                            dados.thumbnail_url ||
                            null;

                    }

                } catch (erro) {

                    console.log(
                        'Thumbnail TikTok indisponível:',
                        erro
                    );

                }

            }


            /* -----------------------------------------
               SALVAR
            ----------------------------------------- */

            const [resultado] =
                await pool.query(
                    `
                    INSERT INTO rede_social
                    (
                        tipo,
                        titulo,
                        descricao,
                        tema,
                        url,
                        thumbnail
                    )

                    VALUES (?, ?, ?, ?, ?, ?)
                    `,
                    [
                        tipo || 'outro',
                        titulo,
                        descricao || null,
                        tema || null,
                        url,
                        thumbnail
                    ]
                );


            res.status(201).json({

                sucesso: true,

                id: resultado.insertId,

                thumbnail

            });


        } catch (erro) {

            console.error(
                'Erro ao publicar na rede social:',
                erro
            );


            res.status(500).json({
                erro: 'Erro ao publicar conteúdo.'
            });

        }

    }
);


/* =====================================================
   DELETE — SOMENTE ADMIN
===================================================== */

app.delete(
    '/rede-social/:id',
    verificarAdmin,
    async (req, res) => {

        try {

            const id =
                Number(req.params.id);


            if (!Number.isInteger(id)) {

                return res.status(400).json({
                    erro: 'ID inválido.'
                });

            }


            const [resultado] =
                await pool.query(
                    `
                    DELETE FROM rede_social
                    WHERE id = ?
                    `,
                    [id]
                );


            if (
                resultado.affectedRows === 0
            ) {

                return res.status(404).json({
                    erro: 'Conteúdo não encontrado.'
                });

            }


            res.json({
                sucesso: true
            });


        } catch (erro) {

            console.error(
                'Erro ao excluir conteúdo:',
                erro
            );


            res.status(500).json({
                erro: 'Erro ao excluir conteúdo.'
            });

        }

    }
);