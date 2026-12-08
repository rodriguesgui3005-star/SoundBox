require("dotenv").config();
const express = require("express");
const cors = require("cors");
const axios = require("axios");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("./db");

const app = express();
app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }));
app.use(express.json({ limit: "5mb" }));

// ==========================================================
// INICIALIZAÇÃO: GARANTE QUE OS ADMINS EXISTAM NO MYSQL
// ==========================================================
async function seedAdmins() {
  try {
    const defaultAdmins = [
      { username: "admin", email: "admin@mcweb.com", pass: "admin123" },
      { username: "rodrigo", email: "rodrigo@mcweb.com", pass: "123456" }
    ];

    for (const adm of defaultAdmins) {
      const [rows] = await db.query("SELECT id FROM users WHERE email = ?", [adm.email]);
      if (rows.length === 0) {
        const hash = await bcrypt.hash(adm.pass, 10);
        await db.query(
          "INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, 'admin')",
          [adm.username, adm.email, hash]
        );
      }
    }
    console.log("Contas Admin verificadas no MySQL.");
  } catch (err) {
    console.error("Erro ao verificar admins no MySQL:", err.message);
  }
}

// ==========================================================
// MIDDLEWARES DE AUTENTICAÇÃO E PERMISSÃO
// ==========================================================
function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: "Token não fornecido" });

  const token = authHeader.split(" ")[1];
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: "Token inválido ou expirado" });
  }
}

function adminMiddleware(req, res, next) {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ error: "Acesso restrito a administradores" });
  }
  next();
}

// ==========================================================
// 1. AUTENTICAÇÃO (CADASTRO E LOGIN COM IDENTIFICAÇÃO DE CARGO)
// ==========================================================
app.post("/api/auth/register", async (req, res) => {
  try {
    const { username, email, password } = req.body;
    const cleanEmail = email.trim().toLowerCase();
    const cleanUsername = (username || cleanEmail.split("@")[0]).trim();

    const [existing] = await db.query(
      "SELECT id FROM users WHERE email = ? OR username = ?",
      [cleanEmail, cleanUsername]
    );
    if (existing.length > 0) {
      return res.status(400).json({ error: "E-mail ou nome de usuário já está em uso." });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await db.query(
      "INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, 'user')",
      [cleanUsername, cleanEmail, passwordHash]
    );

    const userPayload = {
      id: result.insertId,
      username: cleanUsername,
      email: cleanEmail,
      role: "user"
    };

    const token = jwt.sign(userPayload, process.env.JWT_SECRET, { expiresIn: "7d" });
    res.status(201).json({ token, user: userPayload });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro ao registrar usuário." });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const cleanEmail = email.trim().toLowerCase();

    const [rows] = await db.query("SELECT * FROM users WHERE email = ?", [cleanEmail]);
    const user = rows[0];

    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: "E-mail ou senha incorretos." });
    }

    const tokenPayload = {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role
    };

    const userPayload = {
      ...tokenPayload,
      bio: user.bio || "",
      avatar_url: user.avatar_url || ""
    };

    const token = jwt.sign(tokenPayload, process.env.JWT_SECRET, { expiresIn: "7d" });
    res.json({ token, user: userPayload });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro ao realizar login." });
  }
});

// ==========================================================
// ATUALIZAR PERFIL DO USUÁRIO (MYSQL)
// ==========================================================

app.put("/api/users/profile", authMiddleware, async (req, res) => {
  try {
    const { username, bio, avatar_url } = req.body;
    const cleanUsername = (username || req.user.username).trim();

    if (cleanUsername.length < 2) {
      return res.status(400).json({ error: "O nome de usuário deve ter pelo menos 2 caracteres." });
    }

    const [existing] = await db.query(
      "SELECT id FROM users WHERE username = ? AND id != ?",
      [cleanUsername, req.user.id]
    );
    if (existing.length > 0) {
      return res.status(400).json({ error: "Esse nome de usuário já está em uso." });
    }

    await db.query(
      "UPDATE users SET username = ?, bio = ?, avatar_url = ? WHERE id = ?",
      [cleanUsername, bio?.trim() || null, avatar_url || null, req.user.id]
    );

    const tokenPayload = {
      id: req.user.id,
      username: cleanUsername,
      email: req.user.email,
      role: req.user.role
    };

    const updatedUser = {
      ...tokenPayload,
      bio: bio?.trim() || "",
      avatar_url: avatar_url || ""
    };

    const newToken = jwt.sign(tokenPayload, process.env.JWT_SECRET, { expiresIn: "7d" });
    res.json({ token: newToken, user: updatedUser });
  } catch (err) {
    console.error("Erro ao atualizar perfil:", err);
    res.status(500).json({ error: "Erro ao atualizar perfil." });
  }
});

// ==========================================================
// 2. CATÁLOGO DE ÁLBUNS (MYSQL)
// ==========================================================
app.get("/api/albums", async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, spotify_id AS spotifyId, title, artist, release_year AS year, genre, cover_url AS cover 
       FROM albums ORDER BY created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "Erro ao buscar álbuns." });
  }
});

app.post("/api/albums", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { title, artist, year, genre, cover } = req.body;
    const [result] = await db.query(
      "INSERT INTO albums (title, artist, release_year, genre, cover_url, created_by) VALUES (?, ?, ?, ?, ?, ?)",
      [title, artist, Number(year), genre || "Pop / Rock", cover, req.user.id]
    );

    res.status(201).json({
      id: result.insertId,
      title,
      artist,
      year: Number(year),
      genre: genre || "Pop / Rock",
      cover
    });
  } catch (err) {
    res.status(500).json({ error: "Erro ao cadastrar álbum." });
  }
});

app.delete("/api/albums/:id", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    await db.query("DELETE FROM albums WHERE id = ?", [Number(req.params.id)]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Erro ao excluir álbum." });
  }
});

// ==========================================================
// 3. AVALIAÇÕES / REVIEWS (MYSQL)
// ==========================================================
app.get("/api/reviews", async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT 
        r.id,
        r.album_id AS albumId,
        r.spotify_track_id AS spotifyTrackId,
        r.item_title AS title,
        r.item_artist AS artist,
        r.item_year AS year,
        r.item_cover_url AS cover,
        r.rating,
        r.liked,
        r.review_text AS text,
        DATE_FORMAT(r.created_at, '%d/%m/%Y') AS date,
        u.username AS user
       FROM reviews r
       JOIN users u ON r.user_id = u.id
       ORDER BY r.created_at DESC`
    );

    const formatted = rows.map((r) => ({
      id: r.id,
      albumId: r.albumId || r.spotifyTrackId,
      customAlbum: {
        id: r.albumId || r.spotifyTrackId,
        title: r.title,
        artist: r.artist,
        year: r.year,
        cover: r.cover
      },
      user: r.user,
      rating: r.rating,
      liked: Boolean(r.liked),
      text: r.text,
      date: r.date
    }));

    res.json(formatted);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro ao buscar avaliações." });
  }
});

app.post("/api/reviews", authMiddleware, async (req, res) => {
  try {
    const { albumObj, rating, liked, text } = req.body;
    const isCatalogAlbum = typeof albumObj.id === "number";

    // Garante que o ano seja um número válido ou null (evita erro no MySQL se vier "Álbum" ou "—")
    const parsedYear = Number.isFinite(Number(albumObj.year)) ? Number(albumObj.year) : null;

    const [result] = await db.query(
      `INSERT INTO reviews 
       (user_id, album_id, spotify_track_id, item_title, item_artist, item_year, item_cover_url, rating, liked, review_text)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        isCatalogAlbum ? albumObj.id : null,
        !isCatalogAlbum ? String(albumObj.id) : null,
        albumObj.title,
        albumObj.artist,
        parsedYear,
        albumObj.cover || null,
        rating,
        liked ? 1 : 0,
        text || ""
      ]
    );

    res.status(201).json({
      id: result.insertId,
      albumId: albumObj.id,
      customAlbum: {
        ...albumObj,
        year: parsedYear
      },
      user: req.user.username,
      rating,
      liked: Boolean(liked),
      text: text || "",
      date: new Date().toLocaleDateString("pt-BR")
    });
  } catch (err) {
    console.error("Erro detalhado ao salvar review:", err);
    res.status(500).json({ error: "Erro ao salvar avaliação." });
  }
});

app.delete("/api/reviews/:id", authMiddleware, async (req, res) => {
  try {
    const reviewId = Number(req.params.id);
    const [rows] = await db.query("SELECT user_id FROM reviews WHERE id = ?", [reviewId]);

    if (rows.length === 0) return res.status(404).json({ error: "Review não encontrada." });
    if (rows[0].user_id !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ error: "Sem permissão para excluir." });
    }

    await db.query("DELETE FROM reviews WHERE id = ?", [reviewId]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Erro ao excluir avaliação." });
  }
});

// ==========================================================
// 4. INTEGRAÇÃO SPOTIFY + CACHE NO MYSQL
// ==========================================================
app.get("/api/spotify/login", (req, res) => {
  const userId = req.query.userId || "guest_" + Date.now();
  const scopes = "user-top-read user-read-recently-played";

  const authUrl =
    "https://accounts.spotify.com/authorize?" +
    new URLSearchParams({
      response_type: "code",
      client_id: process.env.SPOTIFY_CLIENT_ID,
      scope: scopes,
      redirect_uri: process.env.SPOTIFY_REDIRECT_URI,
      state: String(userId)
    }).toString();

  res.redirect(authUrl);
});

app.get("/api/spotify/callback", async (req, res) => {
  const { code, state: userId } = req.query;
  try {
    const authOptions = Buffer.from(
      `${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`
    ).toString("base64");

    const tokenResponse = await axios.post(
      "https://accounts.spotify.com/api/token",
      new URLSearchParams({
        code,
        redirect_uri: process.env.SPOTIFY_REDIRECT_URI,
        grant_type: "authorization_code"
      }),
      {
        headers: {
          Authorization: `Basic ${authOptions}`,
          "Content-Type": "application/x-www-form-urlencoded"
        }
      }
    );

    const { access_token, refresh_token, expires_in } = tokenResponse.data;

    if (userId && !String(userId).startsWith("guest_")) {
      const expiresAt = new Date(Date.now() + expires_in * 1000);
      await db.query(
        `UPDATE users 
         SET spotify_access_token = ?, spotify_refresh_token = ?, spotify_token_expires_at = ? 
         WHERE id = ?`,
        [access_token, refresh_token || null, expiresAt, Number(userId)]
      );
    }

    res.redirect(`${process.env.FRONTEND_URL}/?spotify_token=${access_token}`);
  } catch (error) {
    console.error("Erro no callback Spotify:", error.response?.data || error.message);
    res.redirect(`${process.env.FRONTEND_URL}/?spotify_error=true`);
  }
});

app.get("/api/spotify/recommendations", async (req, res) => {
  const spotifyToken = req.headers["x-spotify-token"];
  const userId = req.query.userId;

  if (!spotifyToken) return res.status(400).json({ error: "Token do Spotify ausente" });

  try {
    const topTracksRes = await axios.get(
      "https://api.spotify.com/v1/me/top/tracks?limit=10&time_range=short_term",
      { headers: { Authorization: `Bearer ${spotifyToken}` } }
    );

    const formatted = topTracksRes.data.items.map((track, idx) => ({
      id: track.id,
      title: track.name,
      albumTitle: track.album.name,
      artist: track.artists.map((a) => a.name).join(", "),
      year: Number(track.album.release_date?.slice(0, 4)) || 2024,
      genre: "Spotify Top Mix",
      reason: `#${idx + 1} mais ouvida no seu Spotify`,
      cover: track.album.images[0]?.url || ""
    }));

    if (userId) {
      await db.query("DELETE FROM spotify_recommendations WHERE user_id = ?", [Number(userId)]);
      for (let i = 0; i < formatted.length; i++) {
        const item = formatted[i];
        await db.query(
          `INSERT INTO spotify_recommendations 
           (user_id, spotify_track_id, track_title, album_title, artist_name, release_year, cover_url, reason, rank_position)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            Number(userId),
            item.id,
            item.title,
            item.albumTitle,
            item.artist,
            item.year,
            item.cover,
            item.reason,
            i + 1
          ]
        );
      }
    }

    res.json(formatted);
  } catch (err) {
    res.status(401).json({ error: "Falha ao buscar músicas no Spotify" });
  }
});

// ==========================================================
// 5. BUSCA RÁPIDA DE ÁLBUNS E TRACKLIST (DEEZER API)
// ==========================================================

app.get("/api/musicbrainz/search", async (req, res) => {
  const q = req.query.q;
  const limit = Number(req.query.limit) || 25;
  const index = Number(req.query.index) || 0;

  if (!q) return res.json([]);

  try {
    const response = await fetch(
      `https://api.deezer.com/search/album?q=${encodeURIComponent(q)}&limit=${limit}&index=${index}`
    );
    const data = await response.json();

    const formatted = (data.data || []).map((item) => ({
      mbid: `dz-${item.id}`,
      title: item.title,
      artist: item.artist?.name || "Desconhecido",
      year: item.release_date ? Number(item.release_date.slice(0, 4)) : 0,
      cover: item.cover_big || item.cover_medium,
      type: (item.record_type || "ALBUM").toUpperCase()
    }));

    res.json(formatted);
  } catch (err) {
    console.error("Erro na busca:", err);
    res.status(500).json({ error: "Erro ao buscar álbuns" });
  }
});

app.get("/api/musicbrainz/album/:mbid", async (req, res) => {
  const { mbid } = req.params;

  try {
    const response = await axios.get(`https://api.deezer.com/album/${mbid}`);
    const data = response.data;

    const tracks = (data.tracks?.data || []).map((track, idx) => ({
      mbid: String(track.id),
      number: idx + 1,
      title: track.title,
      durationMs: (track.duration || 0) * 1000
    }));

    res.json({
      year: data.release_date ? data.release_date.slice(0, 4) : "",
      tracks
    });
  } catch (error) {
    console.error("Erro Deezer Tracks:", error.message);
    res.status(500).json({ error: "Falha ao carregar faixas" });
  }
});

// ==========================================================
// INICIA O SERVIDOR
// ==========================================================
app.listen(3001, "0.0.0.0", async () => {
  await seedAdmins();
  console.log("Servidor MC-WEB + MySQL rodando em http://localhost:3001");
});