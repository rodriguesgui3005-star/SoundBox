import "./Navbar.css";

export default function Navbar({
  activePage,
  setActivePage,
  currentUser,
  onLogout,
  searchQuery,
  setSearchQuery
}) {
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="navbar-brand" onClick={() => setActivePage("home")}>
          <span className="dot orange"></span>
          <span className="dot green"></span>
          <span className="dot blue"></span>
          <strong>MC-WEB</strong>
        </div>

        <nav className="navbar-links">
          <button
            className={activePage === "home" ? "active" : ""}
            onClick={() => setActivePage("home")}
          >
            INÍCIO
          </button>

          <button
            className={activePage === "catalog" ? "active" : ""}
            onClick={() => setActivePage("catalog")}
          >
            CATÁLOGO
          </button>

          <button
            className={activePage === "reviews" ? "active" : ""}
            onClick={() => setActivePage("reviews")}
          >
            REVIEWS
          </button>

          <button
            className={activePage === "ranks" ? "active" : ""}
            onClick={() => setActivePage("ranks")}
          >
            RANKS
          </button>

          {currentUser ? (
            <>
              <button
                className={activePage === "profile" ? "active" : ""}
                onClick={() => setActivePage("profile")}
              >
                PERFIL (@{currentUser.username.toUpperCase()})
              </button>

              {currentUser.role === "admin" && (
                <button
                  className={activePage === "admin" ? "active admin-link" : "admin-link"}
                  onClick={() => setActivePage("admin")}
                >
                  ADMIN
                </button>
              )}
            </>
          ) : (
            <button
              className={activePage === "login" ? "active" : ""}
              onClick={() => setActivePage("login")}
            >
              ENTRAR / CADASTRAR
            </button>
          )}
        </nav>

        <div className="navbar-actions">
          <input
            type="text"
            placeholder="Buscar álbum ou artista..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {currentUser && (
            <button className="btn-logout" onClick={onLogout}>
              Sair
            </button>
          )}
        </div>
      </div>
    </header>
  );
}