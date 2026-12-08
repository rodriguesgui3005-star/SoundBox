import { useState, useEffect } from "react";
import SpotifyCarousel from "../../Components/SpotifyCarousel/SpotifyCarousel";
import "./home.css";

const FALLBACK_COVER = "https://placehold.co/500x500/18181b/a1a1aa?text=Sem+Capa";

export default function Home({
  albums,
  reviews,
  searchQuery,
  currentUser,
  onAddReview,
  setActivePage
}) {
  const [selectedAlbum, setSelectedAlbum] = useState(null);
  const [albumTracks, setAlbumTracks] = useState([]);
  const [loadingTracks, setLoadingTracks] = useState(false);

  const [mbResults, setMbResults] = useState([]);
  const [loadingSearch, setLoadingSearch] = useState(false);

  const [rating, setRating] = useState(5);
  const [liked, setLiked] = useState(false);
  const [reviewText, setReviewText] = useState("");

  useEffect(() => {
    const query = searchQuery.trim();
    if (query.length < 2) {
      setMbResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setLoadingSearch(true);
      try {
        const res = await fetch(
          `http://127.0.0.1:3001/api/musicbrainz/search?q=${encodeURIComponent(query)}`
        );
        const data = await res.json();
        setMbResults(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Erro ao buscar álbuns:", err);
      } finally {
        setLoadingSearch(false);
      }
    }, 600);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const highlightMap = new Map();
  albums.forEach((a) => highlightMap.set(String(a.id), a));
  reviews.forEach((rev) => {
    const key = String(rev.albumId);
    if (!highlightMap.has(key) && rev.customAlbum) {
      highlightMap.set(key, {
        id: rev.albumId,
        mbid: String(rev.albumId).startsWith("mb-") ? String(rev.albumId).replace("mb-", "") : undefined,
        title: rev.customAlbum.title,
        artist: rev.customAlbum.artist,
        year: rev.customAlbum.year,
        cover: rev.customAlbum.cover
      });
    }
  });

  const filteredAlbums = Array.from(highlightMap.values());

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

  const getAlbumAvg = (albumId) => {
    const albumRevs = reviews.filter((r) => String(r.albumId) === String(albumId));
    if (!albumRevs.length) return "Novo";
    const sum = albumRevs.reduce((acc, r) => acc + r.rating, 0);
    return `★ ${(sum / albumRevs.length).toFixed(1)}`;
  };

  const recentReviews = reviews.slice(0, 4);

  return (
    <div className="home-container">
      <SpotifyCarousel
        currentUser={currentUser}
        onSelectSpotifyTrack={(track) => openRateModal(track)}
      />

      {/* PRÉVIA DO CATÁLOGO GLOBAL COM BOTÃO VER MAIS */}
      {searchQuery.trim().length >= 2 && (
        <>
          <div className="section-header">
            <span>CATÁLOGO GLOBAL</span>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <span>{loadingSearch ? "Buscando..." : `${mbResults.length} resultados`}</span>
              {mbResults.length > 6 && (
                <button
                  type="button"
                  onClick={() => setActivePage("catalog")}
                  style={{
                    background: "transparent",
                    border: "1px solid #00e054",
                    color: "#00e054",
                    padding: "4px 12px",
                    borderRadius: "6px",
                    fontSize: "0.8rem",
                    fontWeight: "600",
                    cursor: "pointer"
                  }}
                >
                  Ver mais
                </button>
              )}
            </div>
          </div>

          <div className="home-albums-grid">
            {mbResults.slice(0, 6).map((album) => (
              <div
                key={album.mbid}
                className="home-album-card"
                onClick={() => openRateModal(album)}
              >
                <div className="home-cover-box">
                  <img
                    src={album.cover}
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
        </>
      )}

      <div className="section-header">
        <span>ÁLBUNS EM DESTAQUE</span>
        <span>{filteredAlbums.length} discos</span>
      </div>

      <div className="home-albums-grid">
        {filteredAlbums.map((album) => (
          <div
            key={album.id}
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
            <p>{album.artist}</p>
            <span className="home-album-rating">{getAlbumAvg(album.id)}</span>
          </div>
        ))}
      </div>

      <div className="section-header">
        <span>AVALIAÇÕES RECENTES DA COMUNIDADE</span>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <span>{reviews.length} reviews</span>
          {reviews.length > 4 && (
            <button
              type="button"
              onClick={() => setActivePage("reviews")}
              style={{
                background: "transparent",
                border: "1px solid #00e054",
                color: "#00e054",
                padding: "4px 12px",
                borderRadius: "6px",
                fontSize: "0.8rem",
                fontWeight: "600",
                cursor: "pointer"
              }}
            >
              Ver mais
            </button>
          )}
        </div>
      </div>

      <div className="home-reviews-list">
        {recentReviews.map((rev) => {
          const album = albums.find((a) => a.id === rev.albumId) || rev.customAlbum;
          if (!album) return null;

          return (
            <div key={rev.id} className="home-review-card">
              <img
                src={album.cover || FALLBACK_COVER}
                alt={album.title}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = FALLBACK_COVER;
                }}
              />
              <div className="home-review-body">
                <div className="home-review-top">
                  <h3>
                    {album.title}{" "}
                    {album.year ? <span>({album.year})</span> : null}
                  </h3>
                  <small>
                    por @{rev.user} • {rev.date}
                  </small>
                </div>
                <div className="home-review-stars">
                  {"★".repeat(rev.rating)}
                  {"☆".repeat(5 - rev.rating)}
                  {rev.liked && <span className="liked-heart"> ♥</span>}
                </div>
                <p>{rev.text || "Avaliação sem comentário escrito."}</p>
              </div>
            </div>
          );
        })}
      </div>

      {reviews.length > 4 && (
        <div style={{ textAlign: "center", marginTop: "18px" }}>
          <button
            type="button"
            onClick={() => setActivePage("reviews")}
            style={{
              background: "#1c2229",
              border: "1px solid #2c3440",
              color: "#00e054",
              padding: "10px 22px",
              borderRadius: "8px",
              fontWeight: "600",
              cursor: "pointer"
            }}
          >
            Ver todas as {reviews.length} avaliações →
          </button>
        </div>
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