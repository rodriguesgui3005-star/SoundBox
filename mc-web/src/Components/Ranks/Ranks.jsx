import { useState } from "react";

const FALLBACK_COVER = "https://placehold.co/300x300/18181b/a1a1aa?text=Sem+Capa";

export default function Ranks({ albums, reviews }) {
  const [sortBy, setSortBy] = useState("rating"); // "rating" | "count" | "recent"

  // 1. Reúne todos os álbuns únicos: tanto os cadastrados no banco quanto os avaliados via busca externa (customAlbum)
  const albumMap = new Map();

  albums.forEach((album) => {
    albumMap.set(String(album.id), {
      ...album,
      reviews: []
    });
  });

  reviews.forEach((rev) => {
    const key = String(rev.albumId);
    if (!albumMap.has(key) && rev.customAlbum) {
      albumMap.set(key, {
        id: rev.albumId,
        title: rev.customAlbum.title,
        artist: rev.customAlbum.artist,
        year: rev.customAlbum.year,
        cover: rev.customAlbum.cover,
        reviews: []
      });
    }

    if (albumMap.has(key)) {
      albumMap.get(key).reviews.push(rev);
    }
  });

  // 2. Calcula média, total de avaliações e última atividade de cada disco
  const rankedAlbums = Array.from(albumMap.values())
    .filter((item) => item.reviews.length > 0 || albums.some((a) => String(a.id) === String(item.id)))
    .map((item) => {
      const count = item.reviews.length;
      const sum = item.reviews.reduce((acc, r) => acc + Number(r.rating || 0), 0);
      const avg = count > 0 ? sum / count : 0;
      const latestId = count > 0 ? Math.max(...item.reviews.map((r) => Number(r.id) || 0)) : 0;
      const likesCount = item.reviews.filter((r) => r.liked).length;

      return {
        ...item,
        avg,
        count,
        likesCount,
        latestId
      };
    });

  // 3. Ordena conforme a aba selecionada ("Maiores Notas", "Mais Avaliados", "Mais Recentes")
  const sortedAlbums = [...rankedAlbums].sort((a, b) => {
    if (sortBy === "count") {
      return b.count - a.count || b.avg - a.avg;
    }
    if (sortBy === "recent") {
      return b.latestId - a.latestId;
    }
    // Padrão: Maiores Notas (discos com avaliação vêm antes dos sem avaliação)
    if (a.count === 0 && b.count > 0) return 1;
    if (b.count === 0 && a.count > 0) return -1;
    return b.avg - a.avg || b.count - a.count;
  });

  const handleImgError = (e) => {
    e.currentTarget.onerror = null;
    e.currentTarget.src = FALLBACK_COVER;
  };

  return (
    <div className="ranks-container" style={{ maxWidth: "1000px", margin: "0 auto", padding: "32px 20px" }}>
      <div
        className="ranks-header"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "16px",
          borderBottom: "1px solid #2c3440",
          paddingBottom: "20px",
          marginBottom: "24px"
        }}
      >
        <div>
          <span style={{ color: "#00e054", fontSize: "0.75rem", fontWeight: "700", letterSpacing: "1px" }}>
            COMUNIDADE MC-WEB
          </span>
          <h1 style={{ margin: "4px 0", color: "#fff", fontSize: "1.8rem" }}>
            Ranking Geral de Álbuns
          </h1>
          <p style={{ margin: 0, color: "#9ab", fontSize: "0.9rem" }}>
            Classificação atualizada conforme as avaliações dos usuários.
          </p>
        </div>

        <div
          className="ranks-tabs"
          style={{
            display: "flex",
            background: "#1c2229",
            padding: "4px",
            borderRadius: "8px",
            border: "1px solid #2c3440",
            gap: "4px"
          }}
        >
          <button
            type="button"
            onClick={() => setSortBy("rating")}
            style={{
              background: sortBy === "rating" ? "#2c3440" : "transparent",
              color: sortBy === "rating" ? "#00e054" : "#9ab",
              border: "none",
              padding: "8px 14px",
              borderRadius: "6px",
              fontWeight: "600",
              cursor: "pointer"
            }}
          >
            Maiores Notas
          </button>
          <button
            type="button"
            onClick={() => setSortBy("count")}
            style={{
              background: sortBy === "count" ? "#2c3440" : "transparent",
              color: sortBy === "count" ? "#00e054" : "#9ab",
              border: "none",
              padding: "8px 14px",
              borderRadius: "6px",
              fontWeight: "600",
              cursor: "pointer"
            }}
          >
            Mais Avaliados
          </button>
          <button
            type="button"
            onClick={() => setSortBy("recent")}
            style={{
              background: sortBy === "recent" ? "#2c3440" : "transparent",
              color: sortBy === "recent" ? "#00e054" : "#9ab",
              border: "none",
              padding: "8px 14px",
              borderRadius: "6px",
              fontWeight: "600",
              cursor: "pointer"
            }}
          >
            Mais Recentes
          </button>
        </div>
      </div>

      {sortedAlbums.length === 0 ? (
        <p style={{ color: "#9ab", textAlign: "center", padding: "40px 0" }}>
          Nenhum álbum avaliado ainda. Avalie um disco na página inicial para vê-lo aqui!
        </p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {sortedAlbums.map((album, index) => (
            <div
              key={album.id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "16px",
                background: "#1c2229",
                border: "1px solid #2c3440",
                borderRadius: "10px",
                padding: "14px 18px"
              }}
            >
              <div
                style={{
                  width: "34px",
                  fontSize: "1.2rem",
                  fontWeight: "800",
                  color: index === 0 ? "#00e054" : index < 3 ? "#fff" : "#678",
                  textAlign: "center"
                }}
              >
                #{index + 1}
              </div>

              <img
                src={album.cover || FALLBACK_COVER}
                alt={album.title}
                onError={handleImgError}
                style={{
                  width: "64px",
                  height: "64px",
                  borderRadius: "6px",
                  objectFit: "cover",
                  flexShrink: 0
                }}
              />

              <div style={{ flex: 1 }}>
                <h3 style={{ margin: 0, color: "#fff", fontSize: "1.05rem" }}>
                  {album.title}{" "}
                  {album.year ? (
                    <span style={{ color: "#89a", fontWeight: "normal", fontSize: "0.85rem" }}>
                      ({album.year})
                    </span>
                  ) : null}
                </h3>
                <p style={{ margin: "4px 0 0", color: "#9ab", fontSize: "0.88rem" }}>
                  {album.artist}
                </p>
              </div>

              <div style={{ textAlign: "right" }}>
                <div style={{ color: "#00e054", fontWeight: "700", fontSize: "1.1rem" }}>
                  {album.count > 0 ? `★ ${album.avg.toFixed(1)} / 5.0` : "Sem nota"}
                </div>
                <small style={{ color: "#89a", fontSize: "0.8rem" }}>
                  {album.count} {album.count === 1 ? "avaliação" : "avaliações"}
                  {album.likesCount > 0 ? ` • ♥ ${album.likesCount}` : ""}
                </small>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}