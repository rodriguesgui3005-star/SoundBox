import { useState } from "react";
import "./Profile.css";

const FALLBACK_COVER = "https://placehold.co/300x300/18181b/a1a1aa?text=Sem+Capa";

export default function Profile({
  currentUser,
  setCurrentUser,
  albums,
  reviews,
  onDeleteReview,
  setActivePage
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [username, setUsername] = useState(currentUser?.username || "");
  const [bio, setBio] = useState(currentUser?.bio || "");
  const [avatarUrl, setAvatarUrl] = useState(currentUser?.avatar_url || "");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");

  if (!currentUser) {
    return (
      <div style={{ textAlign: "center", padding: "60px 20px" }}>
        <h2>Você não está logado.</h2>
        <button
          style={{
            marginTop: "14px",
            background: "#00e054",
            border: "none",
            padding: "10px 20px",
            borderRadius: "6px",
            fontWeight: "bold"
          }}
          onClick={() => setActivePage("login")}
        >
          Ir para Login
        </button>
      </div>
    );
  }

  const userReviews = reviews.filter((r) => r.user === currentUser.username);

  const likedAlbums = userReviews
    .filter((r) => r.liked)
    .map((r) => albums.find((a) => a.id === r.albumId) || r.customAlbum)
    .filter(
      (album, index, self) =>
        album && index === self.findIndex((a) => a?.id === album.id)
    );

  const handleImgError = (e) => {
    e.currentTarget.onerror = null;
    e.currentTarget.src = FALLBACK_COVER;
  };

  // Lê o arquivo do computador, redimensiona para 250x250 e gera Base64 leve
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setFeedback("Por favor, selecione um arquivo de imagem válido.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const size = 250;
        canvas.width = size;
        canvas.height = size;

        const ctx = canvas.getContext("2d");
        // Recorte centralizado (crop quadrado) para não distorcer a foto
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.85);
        setAvatarUrl(compressedDataUrl);
        setFeedback("");
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleOpenEdit = () => {
    setUsername(currentUser.username || "");
    setBio(currentUser.bio || "");
    setAvatarUrl(currentUser.avatar_url || "");
    setFeedback("");
    setIsEditing(true);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback("");

    try {
      const token = localStorage.getItem("mc_token") || localStorage.getItem("token");
      const res = await fetch("http://localhost:3001/api/users/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          username,
          bio,
          avatar_url: avatarUrl
        })
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback(data.error || "Erro ao salvar alterações.");
        setSaving(false);
        return;
      }

      localStorage.setItem("mc_token", data.token);
      localStorage.setItem("mc_user", JSON.stringify(data.user));

      if (setCurrentUser) {
        setCurrentUser(data.user);
      }

      setIsEditing(false);
    } catch {
      setFeedback("Falha de conexão com o servidor.");
    } finally {
      setSaving(false);
    }
  };

  const displayAvatar = isEditing ? avatarUrl : currentUser.avatar_url;

  return (
    <div className="profile-container">
      <div className="profile-banner">
        <div className="profile-avatar" style={{ overflow: "hidden" }}>
          {displayAvatar ? (
            <img
              src={displayAvatar}
              alt={currentUser.username}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            currentUser.username.charAt(0).toUpperCase()
          )}
        </div>

        <div className="profile-user-details" style={{ flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
            <h1>@{currentUser.username}</h1>
            {!isEditing && (
              <button
                type="button"
                onClick={handleOpenEdit}
                style={{
                  background: "#2c3440",
                  color: "#fff",
                  border: "1px solid #456",
                  padding: "6px 14px",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontSize: "0.85rem",
                  fontWeight: "600"
                }}
              >
                Editar Perfil
              </button>
            )}
          </div>

          <p>{currentUser.email}</p>

          {currentUser.bio && (
            <p style={{ color: "#d8e0e8", marginTop: "6px", fontSize: "0.95rem" }}>
              {currentUser.bio}
            </p>
          )}

          <span className="role-pill" style={{ display: "inline-block", marginTop: "8px" }}>
            {currentUser.role === "admin" ? "Administrador" : "Membro Ouvinte"}
          </span>
        </div>

        <div className="profile-stats">
          <div>
            <strong>{userReviews.length}</strong>
            <span>Avaliações</span>
          </div>
          <div>
            <strong>{likedAlbums.length}</strong>
            <span>Favoritos</span>
          </div>
        </div>
      </div>

      {/* FORMULÁRIO DE EDIÇÃO DO PERFIL */}
      {isEditing && (
        <form
          onSubmit={handleSaveProfile}
          style={{
            background: "#1c2229",
            border: "1px solid #2c3440",
            borderRadius: "10px",
            padding: "20px",
            marginBottom: "28px",
            display: "flex",
            flexDirection: "column",
            gap: "14px"
          }}
        >
          <h3 style={{ margin: 0, color: "#fff" }}>Editar Informações do Perfil</h3>

          {feedback && (
            <div style={{ color: "#ff6b6b", fontSize: "0.9rem" }}>{feedback}</div>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <label style={{ fontSize: "0.85rem", color: "#9ab" }}>Foto de Perfil</label>
            <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
              <label
                style={{
                  background: "#2c3440",
                  border: "1px solid #456",
                  color: "#fff",
                  padding: "8px 14px",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontSize: "0.85rem",
                  fontWeight: "600"
                }}
              >
                Escolher Foto do Computador
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  style={{ display: "none" }}
                />
              </label>

              {avatarUrl && (
                <button
                  type="button"
                  onClick={() => setAvatarUrl("")}
                  style={{
                    background: "transparent",
                    border: "1px solid #553333",
                    color: "#ff8888",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    cursor: "pointer",
                    fontSize: "0.8rem"
                  }}
                >
                  Remover Foto
                </button>
              )}
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            <label style={{ fontSize: "0.85rem", color: "#9ab" }}>Nome de usuário (@)</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              style={{
                background: "#14181c",
                border: "1px solid #344",
                color: "#fff",
                padding: "10px 12px",
                borderRadius: "6px"
              }}
            />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            <label style={{ fontSize: "0.85rem", color: "#9ab" }}>Bio / Sobre você</label>
            <textarea
              rows={3}
              maxLength={255}
              placeholder="Conte seus gêneros ou artistas favoritos..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              style={{
                background: "#14181c",
                border: "1px solid #344",
                color: "#fff",
                padding: "10px 12px",
                borderRadius: "6px",
                resize: "vertical"
              }}
            />
          </div>

          <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              style={{
                background: "transparent",
                border: "1px solid #456",
                color: "#9ab",
                padding: "8px 16px",
                borderRadius: "6px",
                cursor: "pointer"
              }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              style={{
                background: "#00e054",
                border: "none",
                color: "#000",
                fontWeight: "bold",
                padding: "8px 18px",
                borderRadius: "6px",
                cursor: "pointer"
              }}
            >
              {saving ? "Salvando..." : "Salvar Alterações"}
            </button>
          </div>
        </form>
      )}

      <h3 className="profile-section-title">Álbuns Favoritos (♥)</h3>
      <div className="profile-fav-grid">
        {likedAlbums.length ? (
          likedAlbums.map((album) => (
            <div key={album.id} className="profile-fav-item">
              <img
                src={album.cover || FALLBACK_COVER}
                alt={album.title}
                onError={handleImgError}
              />
              <span>{album.title}</span>
            </div>
          ))
        ) : (
          <p className="empty-msg">Nenhum álbum curtido ainda.</p>
        )}
      </div>

      <h3 className="profile-section-title">Histórico de Reviews</h3>
      <div className="profile-reviews-list">
        {userReviews.length ? (
          userReviews.map((rev) => {
            const album = albums.find((a) => a.id === rev.albumId) || rev.customAlbum;
            return (
              <div key={rev.id} className="profile-review-row">
                <img
                  src={album?.cover || FALLBACK_COVER}
                  alt={album?.title || "Álbum"}
                  onError={handleImgError}
                />
                <div style={{ flex: 1 }}>
                  <h4>
                    {album?.title || "Álbum Desconhecido"}{" "}
                    {album?.artist && (
                      <span style={{ fontWeight: "normal", color: "#9ab", fontSize: "0.85rem" }}>
                        • {album.artist}
                      </span>
                    )}
                  </h4>
                  <div style={{ color: "#00e054", fontSize: "0.9rem" }}>
                    {"★".repeat(rev.rating)} {rev.liked && "♥"}
                  </div>
                  <p>{rev.text || "Avaliação sem comentário escrito."}</p>
                </div>
                <button
                  className="btn-remove-rev"
                  onClick={() => onDeleteReview(rev.id)}
                >
                  Apagar
                </button>
              </div>
            );
          })
        ) : (
          <p className="empty-msg">Você ainda não avaliou nenhum álbum.</p>
        )}
      </div>
    </div>
  );
}