import { useState, useEffect } from "react";
import Navbar from "./Components/Navbar/Navbar";
import Footer from "./Components/Footer/Footer";
import Home from "./Pages/Home/home";
import Login from "./Pages/Login/Login";
import Profile from "./Pages/Profile/Profile";
import Ranks from "./Components/Ranks/Ranks";
import Admin from "./Pages/Admin/Admin";
import AllReviews from "./Pages/Reviews/AllReviews";
import GlobalCatalog from "./Pages/Catalog/GlobalCatalog";
import "./App.css";

const API_URL = "http://localhost:3001/api";

export default function App() {
  const [activePage, setActivePage] = useState("home");
  const [searchQuery, setSearchQuery] = useState("");
  const [albums, setAlbums] = useState([]);
  const [reviews, setReviews] = useState([]);

  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem("mc_user");
    return saved ? JSON.parse(saved) : null;
  });

  useEffect(() => {
    fetch(`${API_URL}/albums`)
      .then((res) => res.json())
      .then((data) => Array.isArray(data) && setAlbums(data))
      .catch((err) => console.error("Erro ao carregar álbuns:", err));

    fetch(`${API_URL}/reviews`)
      .then((res) => res.json())
      .then((data) => Array.isArray(data) && setReviews(data))
      .catch((err) => console.error("Erro ao carregar reviews:", err));
  }, []);

  const getAuthHeaders = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("mc_token")}`
  });

  const handleLoginSuccess = (userData) => {
    setCurrentUser(userData);
    localStorage.setItem("mc_user", JSON.stringify(userData));
    setActivePage("home");
  };

  const handleUpdateUser = (updatedUser) => {
    const oldUsername = currentUser?.username;
    setCurrentUser(updatedUser);
    localStorage.setItem("mc_user", JSON.stringify(updatedUser));

    if (oldUsername && oldUsername !== updatedUser.username) {
      setReviews((prev) =>
        prev.map((r) =>
          r.user === oldUsername ? { ...r, user: updatedUser.username } : r
        )
      );
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem("mc_user");
    localStorage.removeItem("mc_token");
    setActivePage("login");
  };

  const handleAddReview = async (albumObj, rating, liked, text) => {
    if (!currentUser) {
      alert("Faça login para avaliar!");
      setActivePage("login");
      return;
    }

    const res = await fetch(`${API_URL}/reviews`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ albumObj, rating, liked, text })
    });

    if (res.ok) {
      const created = await res.json();
      setReviews((prev) => [created, ...prev]);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    const res = await fetch(`${API_URL}/reviews/${reviewId}`, {
      method: "DELETE",
      headers: getAuthHeaders()
    });

    if (res.ok) {
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
    }
  };

  const handleAddAlbum = async (newAlbum) => {
    const res = await fetch(`${API_URL}/albums`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(newAlbum)
    });

    if (res.ok) {
      const created = await res.json();
      setAlbums((prev) => [created, ...prev]);
    }
  };

  const handleDeleteAlbum = async (albumId) => {
    const res = await fetch(`${API_URL}/albums/${albumId}`, {
      method: "DELETE",
      headers: getAuthHeaders()
    });

    if (res.ok) {
      setAlbums((prev) => prev.filter((a) => a.id !== albumId));
      setReviews((prev) => prev.filter((r) => r.albumId !== albumId));
    }
  };

  return (
    <div className="app-shell">
      <Navbar
        activePage={activePage}
        setActivePage={setActivePage}
        currentUser={currentUser}
        onLogout={handleLogout}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
      />

      <main className="main-content">
        {activePage === "home" && (
          <Home
            albums={albums}
            reviews={reviews}
            searchQuery={searchQuery}
            currentUser={currentUser}
            onAddReview={handleAddReview}
            setActivePage={setActivePage}
          />
        )}

        {activePage === "catalog" && (
          <GlobalCatalog
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            onAddReview={handleAddReview}
            setActivePage={setActivePage}
          />
        )}

        {activePage === "reviews" && (
          <AllReviews
            albums={albums}
            reviews={reviews}
            setActivePage={setActivePage}
          />
        )}

        {activePage === "ranks" && <Ranks albums={albums} reviews={reviews} />}

        {activePage === "login" && <Login onLoginSuccess={handleLoginSuccess} />}

        {activePage === "profile" && (
          <Profile
            currentUser={currentUser}
            setCurrentUser={handleUpdateUser}
            albums={albums}
            reviews={reviews}
            onDeleteReview={handleDeleteReview}
            setActivePage={setActivePage}
          />
        )}

        {activePage === "admin" && currentUser?.role === "admin" && (
          <Admin
            albums={albums}
            reviews={reviews}
            onAddAlbum={handleAddAlbum}
            onDeleteAlbum={handleDeleteAlbum}
            onDeleteReview={handleDeleteReview}
          />
        )}
      </main>

      <Footer setActivePage={setActivePage} />
    </div>
  );
}