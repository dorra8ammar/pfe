import { Link, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import api from "../services/api";
import { useTheme } from "../context/useTheme";
import toast from "react-hot-toast";

function Navbar() {
  const location = useLocation();
  const { darkMode, toggleDarkMode } = useTheme();
  const [token, setToken] = useState(null);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  const handleLogout = () => {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    localStorage.removeItem("user");
    sessionStorage.clear();

    setToken(null);
    setIsSuperAdmin(false);

    toast.success("Déconnexion réussie.");
    window.location.replace("/login");
  };

  useEffect(() => {
    const currentToken = localStorage.getItem("access");

    if (!currentToken) {
      setToken(null);
      setIsSuperAdmin(false);
      setLoading(false);
      return;
    }

    setToken(currentToken);

    const checkAdminRole = async () => {
      setLoading(true);
      try {
        const res = await api.get("/auth/me/", {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("access")}`,
          },
        });
        setIsSuperAdmin(res.data.is_superuser === true);
      } catch (error) {
        console.error("Erreur vérification rôle admin:", error);

        if (error.response?.status === 401) {
          handleLogout();
          return;
        }

        setIsSuperAdmin(false);
      } finally {
        setLoading(false);
      }
    };

    checkAdminRole();
  }, [location]);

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
    activeLink: {
      textDecoration: "none",
      color: "var(--accent)",
      fontWeight: "700",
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

  const getLinkStyle = (path) =>
    location.pathname === path ? styles.activeLink : styles.link;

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
        <button onClick={toggleDarkMode} style={styles.themeToggle}>
          {darkMode ? "☀️" : "🌙"}
        </button>

        <Link to="/" style={getLinkStyle("/")}>
          Accueil
        </Link>

        {!token ? (
          <>
            <Link to="/login" style={getLinkStyle("/login")}>
              Connexion
            </Link>
            <Link to="/register" style={getLinkStyle("/register")}>
              Inscription
            </Link>
          </>
        ) : (
          <>
            <Link to="/dashboard" style={getLinkStyle("/dashboard")}>
              Dashboard
            </Link>

            <Link
              to="/ai-recommendations"
              style={getLinkStyle("/ai-recommendations")}
            >
              IA SEO
            </Link>

            {isSuperAdmin && (
              <Link to="/admin/users" style={styles.adminLink}>
                Admin
              </Link>
            )}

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
