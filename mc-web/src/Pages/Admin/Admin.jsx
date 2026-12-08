import { useState } from "react";
import "./Admin.css";

export default function Admin({
  albums,
  reviews,
  onAddAlbum,
  onDeleteAlbum,
  onDeleteReview
}) {
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [year, setYear] = useState("2024");
  const [genre, setGenre] = useState("");
  const [cover, setCover] = useState("");

  const handleCreate = (e) => {
    e.preventDefault();
    onAddAlbum({
      title,
      artist,
      year: Number(year),
      genre: genre || "Pop / Rock",
      cover:
        cover.trim() ||
        "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=400"
    });
    setTitle("");
    setArtist("");
    setGenre("");
    setCover("");
  };

  return (
    <div className="admin-container">
      <div className="admin-header">
        <div>
          <span className="admin-badge">PAINEL ADMINISTRATIVO</span>
          <h1>Gerenciamento do Catálogo</h1>
        </div>
        <div className="admin-kpis">
          <div className="kpi-box">
            <strong>{albums.length}</strong>
            <span>Álbuns</span>
          </div>
          <div className="kpi-box">
            <strong>{reviews.length}</strong>
            <span>Reviews</span>
          </div>
        </div>
      </div>

      <div className="admin-grid">
        <form className="admin-form-card" onSubmit={handleCreate}>
          <h3>+ Cadastrar Novo Álbum</h3>

          <input
            type="text"
            placeholder="Nome do Álbum"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <input
            type="text"
            placeholder="Artista / Banda"
            required
            value={artist}
            onChange={(e) => setArtist(e.target.value)}
          />
          <div className="admin-row-2">
            <input
              type="number"
              placeholder="Ano"
              required
              value={year}
              onChange={(e) => setYear(e.target.value)}
            />
            <input
              type="text"
              placeholder="Gênero (ex: MPB, Rap)"
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
            />
          </div>
          <input
            type="url"
            placeholder="URL da Capa (opcional)"
            value={cover}
            onChange={(e) => setCover(e.target.value)}
          />

          <button type="submit">Adicionar ao Catálogo</button>
        </form>

        <div className="admin-list-card">
          <h3>Álbuns Cadastrados ({albums.length})</h3>
          <div className="admin-table">
            {albums.map((album) => (
              <div key={album.id} className="admin-table-row">
                <img src={album.cover} alt={album.title} />
                <div className="admin-row-info">
                  <strong>{album.title}</strong>
                  <span>{album.artist} • {album.year}</span>
                </div>
                <button
                  className="btn-delete"
                  onClick={() => onDeleteAlbum(album.id)}
                >
                  Excluir
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="admin-list-card" style={{ marginTop: "24px" }}>
        <h3>Moderação de Avaliações ({reviews.length})</h3>
        <div className="admin-table">
          {reviews.map((rev) => {
            const album = albums.find((a) => a.id === rev.albumId);
            return (
              <div key={rev.id} className="admin-table-row">
                <div className="admin-row-info">
                  <strong>
                    @{rev.user} — {album?.title || "Álbum removido"} ({rev.rating}★)
                  </strong>
                  <span>{rev.text || "Sem texto"}</span>
                </div>
                <button
                  className="btn-delete"
                  onClick={() => onDeleteReview(rev.id)}
                >
                  Remover Review
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}