import "./Footer.css";

export default function Footer({ setActivePage }) {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-links">
          <button onClick={() => setActivePage("home")}>Início</button>
          <button onClick={() => setActivePage("ranks")}>Ranking</button>
          <button onClick={() => setActivePage("profile")}>Meu Perfil</button>
          <button onClick={() => setActivePage("admin")}>Admin</button>
        </div>
        <p>© 2026 MC-WEB — Plataforma de Avaliação Musical inspirada no Letterboxd.</p>
      </div>
    </footer>
  );
}