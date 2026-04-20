import { useState, useEffect } from "react";
import { RefreshCw, Copy, Check, Bot, AlertTriangle, Bookmark, CheckCircle } from "lucide-react";
import api from "../services/api";

function SEORecommendations({ websiteId, token }) {
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const [copiedIndex, setCopiedIndex] = useState(null);

  const fetchRecommendations = async () => {
    if (!websiteId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/recommendations/${websiteId}/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (Array.isArray(res.data)) {
        setRecommendations(res.data);
      } else {
        setError("Format de données incorrect");
      }
    } catch (err) {
      setError(
        err.response?.data?.error ||
        err.response?.data?.message ||
        err.message ||
        "Impossible de charger les recommandations"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (websiteId) fetchRecommendations();
  }, [websiteId]);

  // ─── Code de correction générique selon le type ───────────────────────────
  const getCorrectionCode = (rec) => {
    const title = rec.title?.toLowerCase() || "";
    const message = rec.message?.toLowerCase() || "";

    if (title.includes("titre") || title.includes("title")) {
      return '<title>Votre titre optimisé (30-60 caractères)</title>';
    }
    if (title.includes("meta")) {
      return '<meta name="description" content="Votre description optimisée (50-160 caractères)">';
    }
    if (title.includes("h1") || title.includes("structure")) {
      return '<h1>Votre titre principal unique</h1>';
    }
    if (title.includes("image") || message.includes("alt")) {
      return '<img src="image.jpg" alt="Description de l\'image" loading="lazy">';
    }
    if (title.includes("contenu")) {
      return '<!-- Enrichissez votre contenu avec 800+ caractères décrivant vos services -->';
    }
    if (title.includes("lien") || title.includes("maillage")) {
      return '<a href="/votre-page">Texte descriptif du lien</a>';
    }
    if (title.includes("canonical")) {
      return '<link rel="canonical" href="https://votre-site.com/page">';
    }
    if (title.includes("viewport")) {
      return '<meta name="viewport" content="width=device-width, initial-scale=1">';
    }
    if (title.includes("schema") || title.includes("données structurées")) {
      return `<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "Votre Organisation",
  "url": "https://votre-site.com"
}
</script>`;
    }
    return null;
  };

  const copyCode = async (code, index) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
    } catch {
      alert("Impossible de copier le code");
    }
  };

  // ─── Helpers priorité ─────────────────────────────────────────────────────
  const getPriorityColor = (p) =>
    p === "high" ? "#dc2626" : p === "medium" ? "#f59e0b" : "#10b981";
  const getPriorityBg = (p) =>
    p === "high" ? "#fee2e2" : p === "medium" ? "#fef3c7" : "#d1fae5";
  const getPriorityLabel = (p) =>
    p === "high" ? "Haute priorité" : p === "medium" ? "Priorité moyenne" : "Priorité basse";
  const PriorityIcon = ({ priority }) => {
    if (priority === "high") return <AlertTriangle size={12} />;
    if (priority === "medium") return <Bookmark size={12} />;
    return <CheckCircle size={12} />;
  };

  // ─── Carte Score SEO global ───────────────────────────────────────────────
  const renderScoreCard = (rec, index) => {
    const lines = rec.message.split("\n").filter(Boolean);
    const scoreLine = lines[0] || "";
    const details = lines.slice(1);
    const scoreMatch = scoreLine.match(/(\d+)\/100/);
    const scoreValue = scoreMatch ? parseInt(scoreMatch[1]) : 0;
    const scoreColor =
      scoreValue < 40 ? "#dc2626" : scoreValue < 70 ? "#f59e0b" : "#10b981";

    return (
      <div
        key={index}
        style={{
          ...styles.card,
          borderLeftColor: scoreColor,
          gridColumn: "1 / -1",
        }}
      >
        <div style={styles.cardHeader}>
          <span style={styles.category}>{rec.title}</span>
          <span style={{ ...styles.priorityBadge, background: getPriorityBg(rec.priority), color: getPriorityColor(rec.priority) }}>
            <PriorityIcon priority={rec.priority} />
            {getPriorityLabel(rec.priority)}
          </span>
        </div>

        {/* Score principal + barre */}
        <div style={{ display: "flex", alignItems: "center", gap: "20px", marginBottom: "20px", flexWrap: "wrap" }}>
          <div style={{ fontSize: "52px", fontWeight: "700", color: scoreColor, lineHeight: 1 }}>
            {scoreValue}
            <span style={{ fontSize: "20px", color: "var(--text-secondary)", fontWeight: "400" }}>/100</span>
          </div>
          <div style={{ flex: 1, minWidth: "180px" }}>
            <div style={{ background: "var(--bg-secondary)", borderRadius: "6px", height: "10px", overflow: "hidden", marginBottom: "8px" }}>
              <div style={{ height: "100%", width: `${scoreValue}%`, background: scoreColor, borderRadius: "6px", transition: "width 0.5s ease" }} />
            </div>
            <div style={{ fontSize: "13px", color: "var(--text-secondary)" }}>
              {scoreValue < 40
                ? "Faible — travail important à fournir"
                : scoreValue < 70
                ? "Moyen — plusieurs points à corriger"
                : "Bon — bien optimisé"}
            </div>
          </div>
        </div>

        {/* Sous-scores */}
        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
          {details.map((line, i) => {
            const match = line.match(/(\w[\w\s/()]+):\s*(\d+)\/100\s*\(poids\s*(\d+)%\)/);
            if (!match) return null;
            const [, label, val, weight] = match;
            const v = parseInt(val);
            const color = v < 40 ? "#dc2626" : v < 70 ? "#f59e0b" : "#10b981";
            return (
              <div key={i} style={{ background: "var(--bg-secondary)", borderRadius: "10px", padding: "12px 16px", minWidth: "140px", flex: "1" }}>
                <div style={{ fontSize: "11px", color: "var(--text-secondary)", marginBottom: "6px", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                  {label.trim()} · poids {weight}%
                </div>
                <div style={{ fontSize: "22px", fontWeight: "700", color }}>{v}/100</div>
                <div style={{ background: "var(--bg-primary)", borderRadius: "3px", height: "4px", overflow: "hidden", marginTop: "8px" }}>
                  <div style={{ height: "100%", width: `${v}%`, background: color, borderRadius: "3px" }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // ─── STYLES ───────────────────────────────────────────────────────────────
  const styles = {
    container: {
      background: "var(--bg-secondary)",
      borderRadius: "16px",
      padding: "24px",
      marginTop: "20px",
      marginBottom: "20px",
      border: "1px solid var(--border)",
    },
    header: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: "20px",
      flexWrap: "wrap",
      gap: "10px",
    },
    title: {
      fontSize: "20px",
      fontWeight: "bold",
      display: "flex",
      alignItems: "center",
      gap: "10px",
      color: "var(--text-primary)",
    },
    refreshBtn: {
      background: "var(--accent)",
      color: "#fff",
      border: "none",
      padding: "8px 16px",
      borderRadius: "8px",
      cursor: "pointer",
      fontSize: "13px",
      fontWeight: "500",
      display: "flex",
      alignItems: "center",
      gap: "6px",
    },
    grid: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))",
      gap: "16px",
    },
    card: {
      background: "var(--bg-primary)",
      borderRadius: "12px",
      padding: "16px",
      borderLeft: "4px solid",
      transition: "transform 0.2s",
    },
    cardHover: {
      transform: "translateY(-2px)",
    },
    cardHeader: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "flex-start",
      marginBottom: "10px",
      flexWrap: "wrap",
      gap: "8px",
    },
    category: {
      fontSize: "14px",
      fontWeight: "600",
      color: "var(--text-primary)",
    },
    priorityBadge: {
      fontSize: "11px",
      padding: "3px 8px",
      borderRadius: "20px",
      fontWeight: "600",
      whiteSpace: "nowrap",
      display: "flex",
      alignItems: "center",
      gap: "4px",
    },
    message: {
      fontSize: "13px",
      color: "var(--text-secondary)",
      lineHeight: "1.6",
      marginBottom: "12px",
    },
    codeBlock: {
      background: "var(--bg-secondary)",
      borderRadius: "8px",
      border: "1px solid var(--border)",
      overflow: "hidden",
    },
    codeText: {
      padding: "10px 12px",
      fontSize: "11px",
      fontFamily: "monospace",
      color: "var(--text-primary)",
      wordBreak: "break-all",
      whiteSpace: "pre-wrap",
      maxHeight: "80px",
      overflow: "hidden",
    },
    copyBtn: {
      width: "100%",
      padding: "7px",
      background: "#6366f1",
      color: "#fff",
      border: "none",
      cursor: "pointer",
      fontSize: "12px",
      fontWeight: "500",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: "6px",
    },
    copyBtnDone: {
      width: "100%",
      padding: "7px",
      background: "#10b981",
      color: "#fff",
      border: "none",
      fontSize: "12px",
      fontWeight: "500",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: "6px",
    },
    emptyText: {
      textAlign: "center",
      padding: "40px",
      color: "var(--text-secondary)",
      fontSize: "14px",
    },
    errorBox: {
      background: "#fee2e2",
      color: "#dc2626",
      padding: "12px",
      borderRadius: "8px",
      marginBottom: "16px",
      fontSize: "14px",
    },
  };

  // ─── LOADING ──────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div style={styles.container}>
        <p style={styles.emptyText}>Agent SEO en analyse de votre site...</p>
      </div>
    );
  }

  // ─── RENDER ───────────────────────────────────────────────────────────────
  return (
    <div style={styles.container}>

      {/* En-tête */}
      <div style={styles.header}>
        <div style={styles.title}>
          <Bot size={22} color="var(--accent)" />
          Agent SEO - Recommandations intelligentes
        </div>
        <button style={styles.refreshBtn} onClick={fetchRecommendations}>
          <RefreshCw size={14} />
          Actualiser
        </button>
      </div>

      {/* Erreur */}
      {error && <div style={styles.errorBox}>{error}</div>}

      {/* Vide */}
      {!error && recommendations.length === 0 && (
        <div style={styles.emptyText}>
          Aucune recommandation pour le moment. Votre site est bien optimisé.
        </div>
      )}

      {/* Grille de recommandations */}
      {recommendations.length > 0 && (
        <div style={styles.grid}>
          {recommendations.map((rec, index) => {

            // Carte spéciale pour le score global
            if (rec.category === "global") {
              return renderScoreCard(rec, index);
            }

            const correctionCode = getCorrectionCode(rec);

            return (
              <div
                key={index}
                style={{
                  ...styles.card,
                  borderLeftColor: getPriorityColor(rec.priority),
                  ...(hoveredIndex === index ? styles.cardHover : {}),
                }}
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseLeave={() => setHoveredIndex(null)}
              >
                {/* En-tête de carte */}
                <div style={styles.cardHeader}>
                  <span style={styles.category}>{rec.title}</span>
                  <span style={{ ...styles.priorityBadge, background: getPriorityBg(rec.priority), color: getPriorityColor(rec.priority) }}>
                    <PriorityIcon priority={rec.priority} />
                    {getPriorityLabel(rec.priority)}
                  </span>
                </div>

                {/* Message */}
                <div style={styles.message}>{rec.message}</div>

                {/* Bloc de code — uniquement si pertinent */}
                {correctionCode && (
                  <div style={styles.codeBlock}>
                    <div style={styles.codeText}>{correctionCode}</div>
                    <button
                      style={copiedIndex === index ? styles.copyBtnDone : styles.copyBtn}
                      onClick={() => copyCode(correctionCode, index)}
                    >
                      {copiedIndex === index
                        ? <><Check size={12} /> Copié</>
                        : <><Copy size={12} /> Copier le code</>
                      }
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default SEORecommendations;