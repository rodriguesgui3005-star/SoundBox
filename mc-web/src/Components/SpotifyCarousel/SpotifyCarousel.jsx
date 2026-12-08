import { useState, useEffect, useRef } from "react";
import "./SpotifyCarousel.css";

const API_URL = "http://localhost:3001/api";

export default function SpotifyCarousel({ currentUser, onSelectSpotifyTrack }) {
  const [spotifyToken, setSpotifyToken] = useState(() => localStorage.getItem("sp_token") || "");
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  const carouselRef = useRef(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tokenFromUrl = params.get("spotify_token");

    if (tokenFromUrl) {
      localStorage.setItem("sp_token", tokenFromUrl);
      setSpotifyToken(tokenFromUrl);
      window.history.replaceState({}, document.title, "/");
    } else if (spotifyToken) {
      fetchRecommendations(spotifyToken);
    }
  }, [spotifyToken]);

  const handleConnectSpotify = () => {
    const userIdParam = currentUser?.id ? `?userId=${currentUser.id}` : "";
    window.location.href = `${API_URL}/spotify/login${userIdParam}`;
  };

  const fetchRecommendations = async (token) => {
    setLoading(true);
    try {
      const userIdParam = currentUser?.id ? `?userId=${currentUser.id}` : "";
      const res = await fetch(`${API_URL}/spotify/recommendations${userIdParam}`, {
        headers: { "x-spotify-token": token }
      });

      if (!res.ok) {
        handleDisconnect();
        return;
      }

      const data = await res.json();
      setRecommendations(data);
    } catch (err) {
      console.error("Erro ao buscar recomendações:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = () => {
    localStorage.removeItem("sp_token");
    setSpotifyToken("");
    setRecommendations([]);
  };

  const scrollCarousel = (direction) => {
    if (!carouselRef.current) return;
    const scrollAmount = direction === "left" ? -420 : 420;
    carouselRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
  };

  if (!spotifyToken) {
    return (
      <div className="spotify-connect-banner">
        <div className="spotify-connect-info">
          <span className="spotify-pill">INTEGRAÇÃO SPOTIFY</span>
          <h2>Receba recomendações baseadas no que você mais ouve</h2>
          <p>
            Conecte sua conta do Spotify para sincronizar suas faixas recentes e avaliá-las direto no MC-WEB.
          </p>
        </div>
        <button className="btn-spotify-connect" onClick={handleConnectSpotify}>
          Conectar Spotify
        </button>
      </div>
    );
  }

  return (
    <section className="spotify-carousel-section">
      <div className="spotify-carousel-top">
        <div>
          <span className="spotify-live-badge">● SINCRONIZADO COM SPOTIFY</span>
          <h2>Recomendadas para você avaliar</h2>
        </div>

        <div className="spotify-carousel-controls">
          <button className="scroll-arrow" onClick={() => scrollCarousel("left")}>‹</button>
          <button className="scroll-arrow" onClick={() => scrollCarousel("right")}>›</button>
          <button className="btn-spotify-disconnect" onClick={handleDisconnect}>
            Desconectar
          </button>
        </div>
      </div>

      {loading ? (
        <p style={{ color: "#9ab", padding: "20px 0" }}>Sincronizando suas músicas...</p>
      ) : (
        <div className="spotify-banners-track" ref={carouselRef}>
          {recommendations.map((item) => (
            <div
              key={item.id}
              className="spotify-banner-card"
              onClick={() => onSelectSpotifyTrack(item)}
            >
              <img src={item.cover} alt={item.title} className="spotify-banner-bg" />
              <div className="spotify-banner-gradient" />
              <div className="spotify-banner-content">
                <span className="spotify-reason-tag">{item.reason}</span>
                <h3>{item.title}</h3>
                <p>{item.artist} • <small>{item.albumTitle}</small></p>
                <button type="button" className="btn-banner-rate">
                  ★ Avaliar esta música
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}