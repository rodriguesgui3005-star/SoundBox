import { useState } from "react";

const FALLBACK_COVER = "https://placehold.co/300x300/18181b/a1a1aa?text=Sem+Capa";

export default function AllReviews({ albums, reviews, setActivePage }) {
  const [filterText, setFilterText] = useState("");
  const [minStars, setMinStars] = useState(0);

  const filteredReviews = reviews.filter((rev) => {
    const album = albums.find((a) => a.id === rev.albumId) || rev.customAlbum;
    const term = filterText.toLowerCase();
    const matchesText =
      !term ||
      album?.title?.toLowerCase().includes(term) ||
      album?.artist?.toLowerCase().includes(term) ||
      rev.user?.toLowerCase().includes(term) ||
      rev.text?.toLowerCase().includes(term);

    const matchesStars = rev.rating >= minStars;
    return matchesText && matchesStars;
  });

  const handleImgError = (e) => {
    e.currentTarget.onerror = null;
    e.currentTarget.src = FALLBACK_COVER;
  };

  return (
    <div style={{ maxWidth: "1000px", margin: "0 auto", padding: "32px 20px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "24px",
          borderBottom: "1px solid #2c3440",
          paddingBottom: "14px"
        }}
      >
        <div>
          <h2 style={{ margin: 0, color: "#fff", fontSize: "1.4rem" }}>
            TODAS AS AVALIAÇÕES DA COMUNIDADE
          </h2>
          <p style={{ margin: "4px 0 0", color: "#9ab", fontSize: "0.9rem" }}>
            {filteredReviews.length}{" "}
            {filteredReviews.length === 1 ? "avaliação encontrada" : "avaliações encontradas"}
          </p>
        </div>

        <button
          onClick={() => setActivePage("home")}
          style={{
            background: "#2c3440",
            color: "#fff",
            border: "1px solid #456",
            padding: "8px 16px",
            borderRadius: "6px",
            cursor: "pointer",
            fontWeight: "600"
          }}
        >
          ← Voltar ao Início
        </button>
      </div>

      {/* Barra de filtro rápido */}
      <div
        style={{
          display: "flex",
          gap: "12px",
          marginBottom: "24px",
          flexWrap: "wrap"
        }}
      >
        <input
          type="text"
          placeholder="Filtrar por álbum, artista, @usuário ou comentário..."
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          style={{
            flex: 1,
            minWidth: "240px",
            background: "#1c2229",
            border: "1px solid #2c3440",
            color: "#fff",
            padding: "10px 14px",
            borderRadius: "8px"
          }}
        />

        <select
          value={minStars}
          onChange={(e) => setMinStars(Number(e.target.value))}
          style={{
            background: "#1c2229",
            border: "1px solid #2c3440",
            color: "#fff",
            padding: "10px 14px",
            borderRadius: "8px",
            cursor: "pointer"
          }}
        >
          <option value={0}>Todas as notas</option>
          <option value={5}>★★★★★ (5 estrelas)</option>
          <option value={4}>★★★★☆ (4+ estrelas)</option>
          <option value={3}>★★★☆☆ (3+ estrelas)</option>
        </select>
      </div>

      {/* Lista completa de reviews */}
      <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
        {filteredReviews.length ? (
          filteredReviews.map((rev) => {
            const album = albums.find((a) => a.id === rev.albumId) || rev.customAlbum;
            return (
              <div
                key={rev.id}
                style={{
                  display: "flex",
                  gap: "16px",
                  background: "#1c2229",
                  border: "1px solid #2c3440",
                  borderRadius: "10px",
                  padding: "16px",
                  alignItems: "flex-start"
                }}
              >
                <img
                  src={album?.cover || FALLBACK_COVER}
                  alt={album?.title || "Álbum"}
                  onError={handleImgError}
                  style={{
                    width: "72px",
                    height: "72px",
                    borderRadius: "6px",
                    objectFit: "cover",
                    flexShrink: 0
                  }}
                />
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "8px"
                    }}
                  >
                    <h4 style={{ margin: 0, color: "#fff", fontSize: "1.05rem" }}>
                      {album?.title || "Álbum Desconhecido"}{" "}
                      {album?.year ? (
                        <span style={{ color: "#89a", fontWeight: "normal", fontSize: "0.85rem" }}>
                          ({album.year})
                        </span>
                      ) : null}
                      {album?.artist && (
                        <span style={{ color: "#9ab", fontWeight: "normal", fontSize: "0.85rem" }}>
                          {" "}
                          • {album.artist}
                        </span>
                      )}
                    </h4>
                    <span style={{ color: "#89a", fontSize: "0.82rem" }}>
                      por @{rev.user} • {rev.date}
                    </span>
                  </div>

                  <div style={{ color: "#00e054", fontSize: "0.95rem", margin: "4px 0 8px" }}>
                    {"★".repeat(rev.rating)}
                    {"☆".repeat(5 - rev.rating)} {rev.liked && <span style={{ color: "#ff6b6b" }}>♥</span>}
                  </div>

                  <p style={{ margin: 0, color: "#cbd5e1", fontSize: "0.92rem", lineHeight: 1.5 }}>
                    {rev.text || "Avaliação sem comentário escrito."}
                  </p>
                </div>
              </div>
            );
          })
        ) : (
          <p style={{ color: "#9ab", textAlign: "center", padding: "30px 0" }}>
            Nenhuma avaliação encontrada com esses filtros.
          </p>
        )}
      </div>
    </div>
  );
}