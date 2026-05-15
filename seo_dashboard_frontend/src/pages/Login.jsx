import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../services/api";
import { clearLocalSession } from "../utils/authStorage";
import toast from "react-hot-toast";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showActivationInfo, setShowActivationInfo] = useState(false);

  const googleBtnRef = useRef(null);
  const navigate = useNavigate();

  const handleEmailChange = (e) => {
    setEmail(e.target.value);
  };

  const handlePasswordChange = (e) => {
    setPassword(e.target.value);
  };

  const handleGoogleResponse = useCallback(async (response) => {
    setIsLoading(true);
    setShowActivationInfo(false);

    try {
      const res = await api.post("/auth/google/", {
        credential: response.credential,
      });

      clearLocalSession();
      localStorage.setItem("access", res.data.access);
      localStorage.setItem("refresh", res.data.refresh);

      setEmail("");
      setPassword("");
      setErrorMessage("");
      toast.success("Connexion Google réussie");
      try {
        const gaRes = await api.get("/google-analytics/login/", {
          headers: {
            Authorization: `Bearer ${res.data.access}`,
          },
        });
        window.location.href = gaRes.data.auth_url;
      } catch (gaError) {
        console.error(gaError);
        navigate("/dashboard");
      }
    } catch (error) {
      console.error(error);
      const errorMsg =
        error.response?.data?.error || "Erreur lors de la connexion Google.";

      setErrorMessage(errorMsg);
      setShowActivationInfo(errorMsg.includes("attente d'activation"));
    } finally {
      setIsLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    const renderGoogleButton = () => {
      if (!window.google || !googleBtnRef.current) return false;

      googleBtnRef.current.innerHTML = "";

      window.google.accounts.id.initialize({
        client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
        callback: handleGoogleResponse,
      });

      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: "outline",
        size: "large",
        width: 280,
        text: "continue_with",
        shape: "rectangular",
      });

      return true;
    };

    if (renderGoogleButton()) return undefined;

    const intervalId = window.setInterval(() => {
      if (renderGoogleButton()) {
        window.clearInterval(intervalId);
      }
    }, 300);

    return () => window.clearInterval(intervalId);
  }, [handleGoogleResponse]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setIsLoading(true);
    setShowActivationInfo(false);

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      setErrorMessage("❌ Email non valide.");
      setIsLoading(false);
      return;
    }

    try {
      const response = await api.post("/auth/login/", {
        username: email,
        password,
      });

      clearLocalSession();
      localStorage.setItem("access", response.data.access);
      localStorage.setItem("refresh", response.data.refresh);

      setEmail("");
      setPassword("");
      setErrorMessage("");
      toast.success("Connexion réussie");
      navigate("/dashboard");
    } catch (error) {
      const errorMsg =
        error.response?.data?.detail ||
        error.response?.data?.error ||
        "Erreur de connexion.";

      if (errorMsg.includes("attente d'activation")) {
        setErrorMessage(
          "⏳ Votre compte est en attente d'activation par l'administrateur."
        );
        setShowActivationInfo(true);
      } else {
        setErrorMessage("❌ Email ou mot de passe incorrect.");
        setShowActivationInfo(false);
      }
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
      justifyContent: "center",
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
    divider: {
      display: "flex",
      alignItems: "center",
      gap: "12px",
      margin: "20px 0",
    },
    dividerLine: {
      flex: 1,
      height: "1px",
      background: "var(--border)",
    },
    dividerText: {
      fontSize: "12px",
      color: "var(--text-secondary)",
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
    activationBox: {
      background: "#fef3c7",
      color: "#92400e",
      padding: "12px",
      borderRadius: "8px",
      marginBottom: "20px",
      fontSize: "13px",
      textAlign: "center",
    },
    forgotLink: {
      textAlign: "center",
      marginTop: "20px",
      fontSize: "13px",
    },
    linkText: {
      color: "var(--accent)",
      textDecoration: "none",
    },
  };

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <div style={styles.leftPanel}>
          <h1 style={styles.leftTitle}>
            Bienvenue sur
            <br />
            SEO<span style={{ color: "#c4b5fd" }}>mind</span>
          </h1>

          <p style={styles.leftText}>
            Connectez-vous pour accéder à votre dashboard et analyser vos
            données SEO.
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
          <h2 style={styles.title}>Connexion</h2>
          <p style={styles.subtitle}>Accède à ton dashboard SEOmind</p>

          {showActivationInfo && (
            <div style={styles.activationBox}>
              📧 Votre compte est en attente d'activation. Vous recevrez un
              email.
            </div>
          )}

          {errorMessage && !showActivationInfo && (
            <div style={styles.errorBox}>{errorMessage}</div>
          )}

          <form onSubmit={handleSubmit} autoComplete="off">
            <div style={styles.inputGroup}>
              <label style={styles.label} htmlFor="login-email">
                Email
              </label>

              <div style={styles.inputWrapper}>
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  placeholder="Entrez votre email"
                  value={email}
                  onChange={handleEmailChange}
                  style={styles.input}
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div style={styles.inputGroup}>
              <label style={styles.label} htmlFor="login-password">
                Mot de passe
              </label>

              <div style={styles.inputWrapper}>
                <input
                  id="login-password"
                  name="password"
                  type={showPass ? "text" : "password"}
                  placeholder="Entrez votre mot de passe"
                  value={password}
                  onChange={handlePasswordChange}
                  style={styles.input}
                  autoComplete="current-password"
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
                  {showPass ? "🙈" : "👁️"}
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
              {isLoading ? "Connexion..." : "Se connecter avec email"}
            </button>
          </form>

          <div style={styles.divider}>
            <div style={styles.dividerLine} />
            <span style={styles.dividerText}>ou</span>
            <div style={styles.dividerLine} />
          </div>

          <div
            ref={googleBtnRef}
            style={{ display: "flex", justifyContent: "center" }}
          />

          <div style={styles.forgotLink}>
            <Link to="/forgot-password" style={styles.linkText}>
              Mot de passe oublié ?
            </Link>
          </div>

          <div style={styles.forgotLink}>
            Pas de compte ?{" "}
            <Link to="/register" style={styles.linkText}>
              S'inscrire
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
