import { Link, useNavigate, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import api from "../services/api";
import { useTheme } from "../context/ThemeContext";

function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { darkMode, toggleDarkMode } = useTheme();
  const [token, setToken] = useState(null);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  // ✅ Vérifier le token et le rôle admin
  useEffect(() => {
    const currentToken = localStorage.getItem("access");
    setToken(currentToken);

    const checkAdminRole = async () => {
      setLoading(true);
      if (!currentToken) {
        setIsSuperAdmin(false);
        setLoading(false);
        return;
      }
      
      try {
        const res = await api.get("/auth/me/", {
          headers: { Authorization: `Bearer ${currentToken}` },
        });
        setIsSuperAdmin(res.data.is_superuser === true);
      } catch (error) {
        console.error("Erreur vérification rôle admin:", error);
        // Si le token est invalide, le supprimer
        if (error.response?.status === 401) {
          localStorage.removeItem("access");
          localStorage.removeItem("refresh");
          setToken(null);
        }
        setIsSuperAdmin(false);
      } finally {
        setLoading(false);
      }
    };
    
    checkAdminRole();
  }, [location]);

  const handleLogout = () => {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    setToken(null);
    setIsSuperAdmin(false);
    navigate("/");
  };

  const styles = {
    nav: {
      width: "100%",
      background: "var(--bg-secondary)",
      boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
      padding: "16px 32px",
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      boxSizing: "border-box",
      backdropFilter: "blur(10px)",
      position: "fixed",
      top: 0,
      left: 0,
      zIndex: 1000,
    },
    logo: {
      fontSize: "28px",
      fontWeight: "bold",
      textDecoration: "none",
      color: "var(--text-primary)",
    },
    logoAccent: {
      color: "var(--accent)",
    },
    links: {
      display: "flex",
      gap: "20px",
      alignItems: "center",
    },
    link: {
      textDecoration: "none",
      color: "var(--text-primary)",
      fontWeight: "600",
    },
    button: {
      background: "var(--button-bg)",
      color: "var(--button-text)",
      border: "none",
      padding: "10px 16px",
      borderRadius: "10px",
      cursor: "pointer",
      fontWeight: "bold",
    },
    secondaryButton: {
      background: "var(--secondary-bg)",
      color: "var(--text-primary)",
      border: "none",
      padding: "10px 16px",
      borderRadius: "10px",
      cursor: "pointer",
      fontWeight: "bold",
    },
    adminLink: {
      textDecoration: "none",
      color: "var(--accent)",
      fontWeight: "600",
      background: "var(--secondary-bg)",
      padding: "8px 14px",
      borderRadius: "8px",
    },
    themeToggle: {
      background: "none",
      border: "none",
      fontSize: "24px",
      cursor: "pointer",
      padding: "8px",
      borderRadius: "50%",
      transition: "background 0.2s",
      marginRight: "10px",
    },
  };

  // Pendant le chargement, afficher une navbar minimale
  if (loading) {
    return (
      <nav style={styles.nav}>
        <Link to="/" style={styles.logo}>
          SEO<span style={styles.logoAccent}>mind</span>
        </Link>
        <div style={styles.links}>
          <button onClick={toggleDarkMode} style={styles.themeToggle}>
            {darkMode ? "☀️" : "🌙"}
          </button>
          <Link to="/" style={styles.link}>
            Accueil
          </Link>
        </div>
      </nav>
    );
  }

  return (
    <nav style={styles.nav}>
      <Link to="/" style={styles.logo}>
        SEO<span style={styles.logoAccent}>mind</span>
      </Link>

      <div style={styles.links}>
        {/* Bouton mode sombre */}
        <button onClick={toggleDarkMode} style={styles.themeToggle}>
          {darkMode ? "☀️" : "🌙"}
        </button>

        {/* ✅ Accueil - TOUJOURS visible */}
        <Link to="/" style={styles.link}>
          Accueil
        </Link>

        {/* ✅ Si NON connecté : afficher Connexion et Inscription */}
        {!token ? (
          <>
            <Link to="/login" style={styles.link}>
              Connexion
            </Link>
            <Link to="/register" style={styles.link}>
              Inscription
            </Link>
          </>
        ) : (
          <>
            {/* ✅ Si connecté : afficher Dashboard */}
            <Link to="/dashboard" style={styles.link}>
              Dashboard
            </Link>
            
            {/* ✅ Lien Admin (uniquement pour super admin) */}
            {isSuperAdmin && (
              <Link to="/admin/users" style={styles.adminLink}>
                👑 Admin
              </Link>
            )}
            
            {/* ✅ Déconnexion */}
            <button style={styles.secondaryButton} onClick={handleLogout}>
              Déconnexion
            </button>
          </>
        )}
      </div>
    </nav>
  );
}

export default Navbar;