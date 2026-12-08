import { useState, useEffect } from "react";

const FALLBACK_COVER = "https://placehold.co/500x500/18181b/a1a1aa?text=Sem+Capa";
const PAGE_SIZE = 30;

export default function GlobalCatalog({
  searchQuery,
  setSearchQuery,
  onAddReview,
  setActivePage
}) {
  const [localQuery, setLocalQuery] = useState(searchQuery || "");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);

  const [selectedAlbum, setSelectedAlbum] = useState(null);
  const [albumTracks, setAlbumTracks] = useState([]);
  const [loadingTracks, setLoadingTracks] = useState(false);
  const [rating, setRating] = useState(5);
  const [liked, setLiked] = useState(false);
  const [reviewText, setReviewText] = useState("");

  useEffect(() => {
    if (searchQuery !== localQuery) {
      setLocalQuery(searchQuery);
    }
  }, [searchQuery]);

  useEffect(() => {
    const q = localQuery.trim();
    if (q.length < 2) {
      setResults([]);
      setHasMore(false);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `http://127.0.0.1:3001/api/musicbrainz/search?q=${encodeURIComponent(q)}&limit=${PAGE_SIZE}&index=0`
        );
        const data = await res.json();
        const list = Array.isArray(data) ? data : [];
        setResults(list);
        setHasMore(list.length === PAGE_SIZE);
      } catch (err) {
        console.error("Erro ao buscar catálogo global:", err);
      } finally {
        setLoading(false);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [localQuery]);

  const handleLoadMore = async () => {
    const q = localQuery.trim();
    if (!q || loadingMore) return;

    setLoadingMore(true);
    try {
      const res = await fetch(
        `http://127.0.0.1:3001/api/musicbrainz/search?q=${encodeURIComponent(q)}&limit=${PAGE_SIZE}&index=${results.length}`
      );
      const data = await res.json();
      const more = Array.isArray(data) ? data : [];

      // Evita duplicados caso a API repita algum item na página seguinte
      setResults((prev) => {
        const existingIds = new Set(prev.map((item) => item.mbid));
        const uniqueMore = more.filter((item) => !existingIds.has(item.mbid));
        return [...prev, ...uniqueMore];
      });
      setHasMore(more.length === PAGE_SIZE);
    } catch (err) {
      console.error("Erro ao carregar mais álbuns:", err);
    } finally {
      setLoadingMore(false);
    }
  };

  const formatDuration = (ms) => {
    if (!ms) return "--:--";
    const totalSec = Math.floor(ms / 1000);
    const min = Math.floor(totalSec / 60);
    const sec = String(totalSec % 60).padStart(2, "0");
    return `${min}:${sec}`;
  };

  const openRateModal = async (item) => {
    setSelectedAlbum(item);
    setRating(5);
    setLiked(false);
    setReviewText("");
    setAlbumTracks([]);

    if (item.mbid) {
      setLoadingTracks(true);
      try {
        const res = await fetch(`http://127.0.0.1:3001/api/musicbrainz/album/${item.mbid}`);
        const data = await res.json();
        setAlbumTracks(data.tracks || []);
        if (data.year) {
          setSelectedAlbum((prev) => (prev ? { ...prev, year: Number(data.year) } : prev));
        }
      } catch (err) {
        console.error("Erro ao buscar faixas:", err);
      } finally {
        setLoadingTracks(false);
      }
    }
  };

  const handleSubmitReview = (e) => {
    e.preventDefault();
    onAddReview(selectedAlbum, rating, liked, reviewText);
    setSelectedAlbum(null);
  };

  return (
    <div className="home-container" style={{ maxWidth: "1100px", margin: "0 auto", padding: "32px 20px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "20px",
          borderBottom: "1px solid #2c3440",
          paddingBottom: "14px"
        }}
      >
        <div>
          <h2 style={{ margin: 0, color: "#fff", fontSize: "1.4rem" }}>CATÁLOGO GLOBAL DE MÚSICAS</h2>
          <p style={{ margin: "4px 0 0", color: "#9ab", fontSize: "0.9rem" }}>
            Pesquise qualquer álbum, single ou EP para ver faixas e avaliar.
          </p>
        </div>

        <button
          type="button"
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

      <div style={{ marginBottom: "24px" }}>
        <input
          type="text"
          placeholder="Digite o nome do artista, álbum ou música..."
          value={localQuery}
          onChange={(e) => {
            setLocalQuery(e.target.value);
            if (setSearchQuery) setSearchQuery(e.target.value);
          }}
          style={{
            width: "100%",
            background: "#1c2229",
            border: "1px solid #2c3440",
            color: "#fff",
            padding: "12px 16px",
            borderRadius: "8px",
            fontSize: "0.95rem"
          }}
        />
      </div>

      <div className="section-header">
        <span>RESULTADOS</span>
        <span>{loading ? "Buscando..." : `${results.length} encontrados`}</span>
      </div>

      {localQuery.trim().length < 2 ? (
        <p style={{ color: "#9ab", textAlign: "center", padding: "40px 0" }}>
          Digite pelo menos 2 letras acima para pesquisar no catálogo global.
        </p>
      ) : (
        <>
          <div className="home-albums-grid">
            {results.map((album) => (
              <div
                key={album.mbid}
                className="home-album-card"
                onClick={() => openRateModal(album)}
              >
                <div className="home-cover-box">
                  <img
                    src={album.cover || FALLBACK_COVER}
                    alt={album.title}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = FALLBACK_COVER;
                    }}
                  />
                  <div className="home-cover-hover">
                    <span>+ Avaliar Disco</span>
                  </div>
                </div>
                <h4>{album.title}</h4>
                <p>
                  {album.artist}
                  {album.year ? ` • ${album.year}` : ""}
                </p>
                <span className="home-album-rating">{album.type}</span>
              </div>
            ))}
          </div>

          {hasMore && (
            <div style={{ textAlign: "center", marginTop: "28px" }}>
              <button
                type="button"
                onClick={handleLoadMore}
                disabled={loadingMore}
                style={{
                  background: "#1c2229",
                  border: "1px solid #00e054",
                  color: "#00e054",
                  padding: "10px 24px",
                  borderRadius: "8px",
                  fontWeight: "600",
                  cursor: loadingMore ? "wait" : "pointer"
                }}
              >
                {loadingMore ? "Carregando mais..." : "Carregar mais resultados"}
              </button>
            </div>
          )}
        </>
      )}

      {selectedAlbum && (
        <div className="modal-overlay" onClick={() => setSelectedAlbum(null)}>
          <form
            className="rate-modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmitReview}
          >
            <div className="rate-modal-header">
              <img
                src={selectedAlbum.cover || FALLBACK_COVER}
                alt={selectedAlbum.title}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = FALLBACK_COVER;
                }}
              />
              <div>
                <small>AVALIAR MÚSICA / ÁLBUM</small>
                <h2>{selectedAlbum.title}</h2>
                <p>
                  {selectedAlbum.artist}
                  {selectedAlbum.year ? ` • ${selectedAlbum.year}` : ""}
                </p>
              </div>
            </div>

            {selectedAlbum.mbid && (
              <div
                style={{
                  maxHeight: "140px",
                  overflowY: "auto",
                  margin: "10px 0",
                  fontSize: "0.85rem",
                  borderTop: "1px solid #27272a",
                  paddingTop: "8px"
                }}
              >
                <strong>Faixas do Álbum:</strong>
                {loadingTracks ? (
                  <p style={{ color: "#a1a1aa" }}>Carregando faixas...</p>
                ) : albumTracks.length > 0 ? (
                  <ul style={{ listStyle: "none", padding: 0, margin: "6px 0" }}>
                    {albumTracks.map((t) => (
                      <li
                        key={t.mbid}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          padding: "3px 0",
                          color: "#d4d4d8"
                        }}
                      >
                        <span>
                          {t.number}. {t.title}
                        </span>
                        <span style={{ color: "#71717a" }}>
                          {formatDuration(t.durationMs)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p style={{ color: "#71717a" }}>Tracklist indisponível.</p>
                )}
              </div>
            )}

            <div className="rate-controls">
              <div>
                <label>Sua Nota:</label>
                <div className="star-selector">
                  {[1, 2, 3, 4, 5].map((num) => (
                    <span
                      key={num}
                      className={num <= rating ? "active" : ""}
                      onClick={() => setRating(num)}
                    >
                      ★
                    </span>
                  ))}
                </div>
              </div>

              <button
                type="button"
                className={`modal-like-btn ${liked ? "active" : ""}`}
                onClick={() => setLiked(!liked)}
              >
                ♥ {liked ? "Curtido" : "Curtir"}
              </button>
            </div>

            <textarea
              placeholder="Escreva sua resenha sobre o que achou..."
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
            />

            <div className="rate-modal-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setSelectedAlbum(null)}
              >
                Cancelar
              </button>
              <button type="submit" className="btn-primary">
                Publicar Avaliação
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}