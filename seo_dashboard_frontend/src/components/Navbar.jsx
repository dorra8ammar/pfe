import { Link, useLocation } from "react-router-dom";
import { useState, useEffect, useCallback } from "react";
import api from "../services/api";
import { githubDisconnect } from "../services/githubApi";
import { useTheme } from "../context/useTheme";
import toast from "react-hot-toast";
import { Bell, Settings } from "lucide-react";

const clearGitHubStorage = () => {
  localStorage.removeItem("seomind_github_connected_at");
  localStorage.removeItem("github_panel_open");
  localStorage.removeItem("github_selected_repo");
  localStorage.removeItem("github_selected_branch");
};

function Navbar() {
  const location = useLocation();
  const { darkMode, toggleDarkMode } = useTheme();

  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [pendingUsersCount, setPendingUsersCount] = useState(0);

  const handleLogout = useCallback(async () => {
    if (localStorage.getItem("access")) {
      try {
        await githubDisconnect();
      } catch (error) {
        console.error("Erreur déconnexion GitHub:", error);
      }
    }

    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    localStorage.removeItem("user");
    clearGitHubStorage();
    sessionStorage.clear();

    setToken(null);
    setUser(null);
    setIsSuperAdmin(false);
    setPendingUsersCount(0);
    toast.success("Déconnexion réussie.");
    if (location.pathname !== "/login") {
      window.location.replace("/login");
    }
  }, [location.pathname]);

  const fetchPendingUsersCount = useCallback(async (notify = false) => {
    try {
      const res = await api.get("/auth/admin/stats/");
      const nextCount = Number(res.data?.pending_users || 0);

      setPendingUsersCount((previousCount) => {
        if (notify && nextCount > previousCount) {
          const difference = nextCount - previousCount;
          toast.success(
            difference === 1
              ? "Nouvelle demande d'activation reçue."
              : `${difference} nouvelles demandes d'activation reçues.`
          );
        }

        return nextCount;
      });
    } catch (error) {
      console.error("Erreur chargement demandes en attente:", error);
      setPendingUsersCount(0);
    }
  }, []);

  useEffect(() => {
    const currentToken = localStorage.getItem("access");

    if (!currentToken) {
      setToken(null);
      setUser(null);
      setIsSuperAdmin(false);
      setPendingUsersCount(0);
      setLoading(false);
      return;
    }

    setToken(currentToken);

    const loadUser = async () => {
      setLoading(true);

      try {
        const res = await api.get("/auth/me/", {
          headers: {
            Authorization: `Bearer ${currentToken}`,
          },
        });
        console.log("AUTH ME RESPONSE:", res.data);

        setUser(res.data);

        const isAdmin = res.data.is_superuser === true;
        setIsSuperAdmin(isAdmin);

        if (isAdmin) {
          await fetchPendingUsersCount(false);
        } else {
          setPendingUsersCount(0);
        }
      } catch (error) {
        console.error("Erreur utilisateur :", error);

        if (error.response?.status === 401) {
          handleLogout();
          return;
        }

        setUser(null);
        setIsSuperAdmin(false);
        setPendingUsersCount(0);
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, [location.pathname, fetchPendingUsersCount, handleLogout]);

  useEffect(() => {
    if (!token || !isSuperAdmin) return undefined;

    const refreshPendingUsers = () => fetchPendingUsersCount(false);

    const intervalId = window.setInterval(() => {
      fetchPendingUsersCount(true);
    }, 15000);

    window.addEventListener("admin-pending-users-updated", refreshPendingUsers);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener(
        "admin-pending-users-updated",
        refreshPendingUsers
      );
    };
  }, [token, isSuperAdmin, fetchPendingUsersCount]);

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
    notificationLink: {
      position: "relative",
      width: "42px",
      height: "42px",
      borderRadius: "12px",
      background: "var(--secondary-bg)",
      color: "var(--text-primary)",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      textDecoration: "none",
    },
    notificationActive: {
      color: "var(--accent)",
    },
    notificationBadge: {
      position: "absolute",
      top: "-7px",
      right: "-7px",
      minWidth: "20px",
      height: "20px",
      padding: "0 6px",
      borderRadius: "999px",
      background: "#ef4444",
      color: "#fff",
      border: "2px solid var(--bg-secondary)",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      fontSize: "11px",
      fontWeight: "800",
      lineHeight: 1,
      boxSizing: "border-box",
    },
    settingsLink: {
      width: "42px",
      height: "42px",
      borderRadius: "12px",
      background: "var(--secondary-bg)",
      color: "var(--text-primary)",
      border: "1px solid var(--border)",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      textDecoration: "none",
      boxSizing: "border-box",
      transition: "color 0.2s ease, border-color 0.2s ease, background 0.2s ease",
    },
    settingsLinkActive: {
      color: "var(--accent)",
      borderColor: "var(--accent)",
    },
    settingsCircle: {
      width: "30px",
      height: "30px",
      borderRadius: "50%",
      background: "var(--bg-primary)",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
    },
  };

  const getLinkStyle = (path) =>
    location.pathname === path ? styles.activeLink : styles.link;
  const pendingBadgeLabel =
    pendingUsersCount > 99 ? "99+" : pendingUsersCount;
  const notificationTitle =
    pendingUsersCount > 0
      ? `${pendingUsersCount} utilisateur(s) en attente d'activation`
      : "Aucune demande d'activation en attente";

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

            {isSuperAdmin && pendingUsersCount > 0 && (
              <Link
                to="/profile"
                style={{
                  ...styles.notificationLink,
                  ...styles.notificationActive,
                }}
                title={notificationTitle}
                aria-label={notificationTitle}
              >
                <Bell size={20} strokeWidth={2.4} />
                <span style={styles.notificationBadge}>
                  {pendingBadgeLabel}
                </span>
              </Link>
            )}

            {token && (
              <Link
                to="/profile"
                style={{
                  ...styles.settingsLink,
                  ...(location.pathname === "/profile"
                    ? styles.settingsLinkActive
                    : {}),
                }}
                title="Profil et paramètres"
                aria-label="Profil et paramètres"
              >
                <span style={styles.settingsCircle}>
                  <Settings size={22} strokeWidth={3} />
                </span>
              </Link>
            )}
          </>
        )}
      </div>
    </nav>
  );
}

export default Navbar;
