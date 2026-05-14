import { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import api from "../services/api";
import toast from "react-hot-toast";

function Register() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isRegistered, setIsRegistered] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage("");

    try {
      await api.post("/auth/register/", {
        username,
        email,
        password,
      });

      setUsername("");
      setEmail("");
      setPassword("");
      setIsRegistered(true);
      toast.success(
        "Inscription envoyée. Attendez l'activation par l'administrateur."
      );
    } catch (error) {
      const message =
        error.response?.data?.error || "Erreur lors de l'inscription.";
      setErrorMessage(message);
      toast.error(message);
      setTimeout(() => setErrorMessage(""), 3000);
    } finally {
      setIsLoading(false);
    }
  };

  const styles = {
    page: {
      minHeight: "100vh",
      background:
        "linear-gradient(135deg, var(--bg-primary) 0%, var(--bg-secondary) 100%)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "'Segoe UI', sans-serif",
      padding: "20px",
    },
    container: {
      width: "100%",
      maxWidth: "1200px",
      display: "flex",
      borderRadius: "24px",
      overflow: "hidden",
      boxShadow: "var(--card-shadow)",
    },
    leftPanel: {
      flex: 1,
      background: "linear-gradient(135deg, var(--accent), #4f46e5)",
      padding: "48px",
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      color: "#fff",
    },
    leftTitle: {
      fontSize: "42px",
      fontWeight: "bold",
      marginBottom: "20px",
      lineHeight: 1.2,
    },
    leftText: {
      fontSize: "16px",
      opacity: 0.9,
      marginBottom: "40px",
      lineHeight: 1.6,
    },
    leftStats: {
      display: "flex",
      gap: "30px",
      marginTop: "40px",
    },
    statBox: {
      textAlign: "center",
    },
    statNum: {
      fontSize: "28px",
      fontWeight: "bold",
    },
    statLabel: {
      fontSize: "12px",
      opacity: 0.8,
      marginTop: "5px",
    },
    rightPanel: {
      flex: 1,
      background: "var(--bg-secondary)",
      padding: "48px",
      display: "flex",
      flexDirection: "column",
      justifyContent: "flex-start",
      marginTop: "40px",
    },
    title: {
      fontSize: "28px",
      fontWeight: "bold",
      marginBottom: "8px",
      color: "var(--text-primary)",
    },
    subtitle: {
      fontSize: "14px",
      color: "var(--text-secondary)",
      marginBottom: "28px",
    },
    inputGroup: {
      marginBottom: "20px",
    },
    label: {
      display: "block",
      fontSize: "13px",
      fontWeight: "500",
      color: "var(--text-primary)",
      marginBottom: "6px",
    },
    inputWrapper: {
      display: "flex",
      alignItems: "center",
      border: "1px solid var(--border)",
      borderRadius: "10px",
      padding: "0 12px",
      transition: "all 0.2s",
      background: "var(--bg-primary)",
    },
    input: {
      flex: 1,
      border: "none",
      outline: "none",
      padding: "12px 0",
      fontSize: "14px",
      background: "transparent",
      color: "var(--text-primary)",
    },
    eyeBtn: {
      background: "none",
      border: "none",
      cursor: "pointer",
      padding: "8px",
      display: "flex",
      alignItems: "center",
      color: "var(--text-secondary)",
    },
    submitBtn: {
      width: "100%",
      padding: "12px",
      background: "var(--accent)",
      color: "#fff",
      border: "none",
      borderRadius: "10px",
      fontSize: "15px",
      fontWeight: "600",
      cursor: "pointer",
      transition: "all 0.2s",
      marginTop: "10px",
    },
    submitBtnDisabled: {
      opacity: 0.7,
      cursor: "not-allowed",
    },
    errorBox: {
      background: "#fee2e2",
      color: "#dc2626",
      padding: "12px",
      borderRadius: "8px",
      marginBottom: "20px",
      fontSize: "13px",
      textAlign: "center",
    },
    successBox: {
      background: "#d1fae5",
      color: "#065f46",
      padding: "12px",
      borderRadius: "8px",
      marginBottom: "20px",
      fontSize: "13px",
      textAlign: "center",
    },
    loginLink: {
      textAlign: "center",
      marginTop: "20px",
      fontSize: "13px",
      color: "var(--text-secondary)",
    },
    linkText: {
      color: "var(--accent)",
      textDecoration: "none",
    },
  };

  if (isRegistered) {
    return (
      <div style={styles.page}>
        <div style={styles.container}>
          <div style={styles.leftPanel}>
            <h1 style={styles.leftTitle}>
              Bienvenue sur
              <br />
              SEO<span style={{ color: "#c4b5fd" }}>mind</span>
            </h1>
          </div>

          <div style={styles.rightPanel}>
            <div style={styles.successBox}>
              Compte créé avec succès. En attente d'activation par
              l'administrateur.
            </div>
            <p
              style={{
                color: "var(--text-secondary)",
                textAlign: "center",
                marginBottom: "20px",
              }}
            >
              Vous recevrez un email dès que votre compte sera activé.
            </p>
            <Link
              to="/login"
              style={{
                ...styles.submitBtn,
                textAlign: "center",
                textDecoration: "none",
                display: "block",
              }}
            >
              Retour à la connexion
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <div style={styles.leftPanel}>
          <h1 style={styles.leftTitle}>
            Rejoignez
            <br />
            SEO<span style={{ color: "#c4b5fd" }}>mind</span>
          </h1>
          <p style={styles.leftText}>
            Créez votre compte et commencez à analyser la visibilité de votre
            site web avec vos données Google.
          </p>

          <div style={styles.leftStats}>
            <div style={styles.statBox}>
              <div style={styles.statNum}>GA4</div>
              <div style={styles.statLabel}>Analytics</div>
            </div>
            <div style={styles.statBox}>
              <div style={styles.statNum}>GSC</div>
              <div style={styles.statLabel}>Search Console</div>
            </div>
            <div style={styles.statBox}>
              <div style={styles.statNum}>IA</div>
              <div style={styles.statLabel}>Recommandations</div>
            </div>
          </div>
        </div>

        <div style={styles.rightPanel}>
          <h2 style={styles.title}>Inscription</h2>
          <p style={styles.subtitle}>Crée ton compte SEOmind</p>

          {errorMessage && <div style={styles.errorBox}>{errorMessage}</div>}

          <form onSubmit={handleSubmit} autoComplete="off">
            <div style={styles.inputGroup}>
              <label style={styles.label} htmlFor="username">
                Nom d'utilisateur
              </label>
              <div style={styles.inputWrapper}>
                <input
                  id="username"
                  name="username"
                  type="text"
                  placeholder="Choisissez un nom d'utilisateur"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  style={styles.input}
                  autoComplete="off"
                  required
                />
              </div>
            </div>

            <div style={styles.inputGroup}>
              <label style={styles.label} htmlFor="email">
                Email
              </label>
              <div style={styles.inputWrapper}>
                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="Entrez votre adresse email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={styles.input}
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div style={styles.inputGroup}>
              <label style={styles.label} htmlFor="password">
                Mot de passe
              </label>
              <div style={styles.inputWrapper}>
                <input
                  id="password"
                  name="password"
                  type={showPass ? "text" : "password"}
                  placeholder="Créez un mot de passe sécurisé"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={styles.input}
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  style={styles.eyeBtn}
                  aria-label={
                    showPass
                      ? "Masquer le mot de passe"
                      : "Afficher le mot de passe"
                  }
                >
                  {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              style={{
                ...styles.submitBtn,
                ...(isLoading ? styles.submitBtnDisabled : {}),
              }}
              disabled={isLoading}
            >
              {isLoading ? "Inscription..." : "S'inscrire"}
            </button>
          </form>

          <div style={styles.loginLink}>
            Déjà un compte ?{" "}
            <Link to="/login" style={styles.linkText}>
              Se connecter
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Register;
