import { useState } from "react";
import "./Login.css";

const API_URL = "http://localhost:3001/api";

export default function Login({ onLoginSuccess }) {
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);

    const endpoint = isRegister ? "/auth/register" : "/auth/login";
    const payload = isRegister ? { username, email, password } : { email, password };

    try {
      const response = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok) {
        setErrorMsg(data.error || "Erro ao autenticar.");
        return;
      }

      // Salva o token JWT e repassa os dados do usuário (incluindo role: 'admin' ou 'user')
      localStorage.setItem("mc_token", data.token);
      onLoginSuccess(data.user);
    } catch {
      setErrorMsg("Não foi possível conectar ao servidor (verifique se o backend está rodando).");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="auth-tabs">
          <button
            type="button"
            className={!isRegister ? "active" : ""}
            onClick={() => {
              setIsRegister(false);
              setErrorMsg("");
            }}
          >
            Entrar
          </button>
          <button
            type="button"
            className={isRegister ? "active" : ""}
            onClick={() => {
              setIsRegister(true);
              setErrorMsg("");
            }}
          >
            Criar Conta
          </button>
        </div>

        <h2>{isRegister ? "Junte-se ao MC-WEB" : "Bem-vindo de volta"}</h2>
        <p className="auth-subtitle">
          {isRegister
            ? "Cadastre-se para catalogar e avaliar seus discos favoritos."
            : "Insira seu e-mail e senha para acessar sua conta."}
        </p>

        {errorMsg && (
          <div
            style={{
              background: "rgba(239, 68, 68, 0.15)",
              border: "1px solid #ef4444",
              color: "#fca5a5",
              padding: "10px 12px",
              borderRadius: "6px",
              fontSize: "0.85rem",
              marginBottom: "16px"
            }}
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          {isRegister && (
            <div className="form-group">
              <label>Nome de Usuário</label>
              <input
                type="text"
                required
                placeholder="ex: joao_vinil"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
          )}

          <div className="form-group">
            <label>E-mail</label>
            <input
              type="email"
              required
              placeholder="seuemail@exemplo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>Senha</label>
            <input
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="auth-submit-btn" disabled={loading}>
            {loading
              ? "Aguarde..."
              : isRegister
              ? "Finalizar Cadastro"
              : "Acessar Plataforma"}
          </button>
        </form>
      </div>
    </div>
  );
}