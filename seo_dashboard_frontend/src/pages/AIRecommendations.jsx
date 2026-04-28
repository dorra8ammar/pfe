import { useEffect, useState, useCallback } from "react";
import api from "../services/api";
import { theme } from "../styles/theme";
import SEORecommendations from "../components/SEORecommendations";
import toast from "react-hot-toast";

const SELECTED_SITE_STORAGE_KEY = "selected_dashboard_site_id";
const SELECTED_SITE_URL_STORAGE_KEY = "selected_dashboard_site_url";
const SELECTED_SITE_NAME_STORAGE_KEY = "selected_dashboard_site_name";
const LEGACY_AI_SITE_STORAGE_KEY = "selected_ai_site_id";
const AI_PAGE_CACHE_KEY = "ai_recommendations_page_cache";

const readAiPageCache = () => {
  try {
    return JSON.parse(sessionStorage.getItem(AI_PAGE_CACHE_KEY) || "null");
  } catch {
    return null;
  }
};

const writeAiPageCache = (websiteId, data) => {
  const previous = readAiPageCache();
  const base =
    previous && String(previous.websiteId) === String(websiteId) ? previous : {};

  sessionStorage.setItem(
    AI_PAGE_CACHE_KEY,
    JSON.stringify({
      ...base,
      ...data,
      websiteId,
      updatedAt: Date.now(),
    })
  );
};

function AIRecommendations() {
  const [sites, setSites] = useState([]);
  const [currentWebsiteId, setCurrentWebsiteId] = useState(null);
  const [currentSiteUrl, setCurrentSiteUrl] = useState("");
  const [currentSiteName, setCurrentSiteName] = useState("");
  const [selectedSiteMissing, setSelectedSiteMissing] = useState(false);
  const [seoOpportunities, setSeoOpportunities] = useState([]);
  const [loadingOpportunities, setLoadingOpportunities] = useState(false);
  const [seoScore, setSeoScore] = useState(null);
  const [loadingSeoScore, setLoadingSeoScore] = useState(false);

  const getAuthHeader = () => ({
    Authorization: `Bearer ${localStorage.getItem("access")}`,
  });
  useEffect(() => {
    const token = localStorage.getItem("access");
    if (!token) {
      window.location.replace("/login");
    }
  }, []);

  const fetchSites = useCallback(async () => {
    try {
      const res = await api.get("/sites/", {
        headers: getAuthHeader(),
      });
      setSites(res.data || []);
    } catch (error) {
      console.error(error);
      setSites([]);
    }
  }, []);
  

  useEffect(() => {
    fetchSites();
  }, [fetchSites]);

  const fetchSEOOpportunities = useCallback(async (websiteId) => {
    if (!websiteId) return;

    setLoadingOpportunities(true);
    try {
      const res = await api.get(`/seo-opportunities/${websiteId}/`, {
        headers: getAuthHeader(),
      });
      const opportunities = res.data?.opportunities || [];
      setSeoOpportunities(opportunities);
      writeAiPageCache(websiteId, { seoOpportunities: opportunities });
    } catch (error) {
      console.error(error);
      setSeoOpportunities([]);
    } finally {
      setLoadingOpportunities(false);
    }
  }, []);

  const fetchSEOScore = useCallback(async (websiteId) => {
    if (!websiteId) return;

    setLoadingSeoScore(true);
    try {
      const res = await api.get(`/seo-score/${websiteId}/`, {
        headers: getAuthHeader(),
      });
      const score = res.data || null;
      setSeoScore(score);
      writeAiPageCache(websiteId, { seoScore: score });
    } catch (error) {
      console.error(error);
      setSeoScore(null);
    } finally {
      setLoadingSeoScore(false);
    }
  }, []);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const isGithubConnected = params.get("github") === "connected";

    if (isGithubConnected) {
      toast.success("GitHub connecté avec succès");
      window.history.replaceState({}, "", window.location.pathname);
    }

    const savedSiteId =
      localStorage.getItem(SELECTED_SITE_STORAGE_KEY) ||
      localStorage.getItem(LEGACY_AI_SITE_STORAGE_KEY);

    if (savedSiteId && sites.length > 0) {
      const savedSite = sites.find((s) => String(s.id) === String(savedSiteId));

      if (savedSite) {
        setSelectedSiteMissing(false);
        setCurrentWebsiteId(savedSite.id);
        setCurrentSiteUrl(savedSite.url);
        setCurrentSiteName(savedSite.nom_site);
        writeAiPageCache(savedSite.id, {
          siteUrl: savedSite.url,
          siteName: savedSite.nom_site,
        });
        localStorage.setItem(SELECTED_SITE_STORAGE_KEY, String(savedSite.id));
        localStorage.setItem(SELECTED_SITE_URL_STORAGE_KEY, savedSite.url || "");
        localStorage.setItem(
          SELECTED_SITE_NAME_STORAGE_KEY,
          savedSite.nom_site || ""
        );
        const cached = readAiPageCache();
        if (
          isGithubConnected &&
          cached &&
          String(cached.websiteId) === String(savedSite.id)
        ) {
          if (cached.seoScore) {
            setSeoScore(cached.seoScore);
            setLoadingSeoScore(false);
          } else {
            fetchSEOScore(savedSite.id);
          }

          if (Array.isArray(cached.seoOpportunities)) {
            setSeoOpportunities(cached.seoOpportunities);
            setLoadingOpportunities(false);
          } else {
            fetchSEOOpportunities(savedSite.id);
          }
        } else {
          fetchSEOScore(savedSite.id);
          fetchSEOOpportunities(savedSite.id);
        }
      } else {
        setSelectedSiteMissing(true);
        setCurrentWebsiteId(null);
        setCurrentSiteUrl("");
        setCurrentSiteName("");
        setSeoScore(null);
        setSeoOpportunities([]);
      }
    } else if (!savedSiteId) {
      setSelectedSiteMissing(false);
      setCurrentWebsiteId(null);
      setCurrentSiteUrl("");
      setCurrentSiteName("");
      setSeoScore(null);
      setSeoOpportunities([]);
    }
  }, [sites]);

  const styles = {
    pageHeader: {
      marginBottom: "20px",
    },
    sectionTitle: {
      color: "var(--text-primary)",
      marginTop: 0,
      marginBottom: "8px",
      fontSize: "28px",
      fontWeight: "700",
    },
    sectionSubtitle: {
      color: "var(--text-secondary)",
      margin: 0,
      fontSize: "14px",
    },
    emptyText: {
      color: "var(--text-secondary)",
      fontSize: "14px",
    },
    siteButton: {
      marginLeft: "10px",
      padding: "6px 12px",
      background: "var(--bg-secondary)",
      border: "1px solid var(--border)",
      borderRadius: "8px",
      cursor: "pointer",
      color: "var(--text-primary)",
      fontWeight: "600",
    },
    scoreGrid: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
      gap: "16px",
      marginTop: "20px",
    },
    scoreCard: {
      background: "var(--bg-secondary)",
      border: "1px solid var(--border)",
      borderRadius: "12px",
      padding: "18px",
    },
    scoreLabel: {
      color: "var(--text-secondary)",
      fontSize: "13px",
      marginBottom: "8px",
    },
    scoreValue: {
      fontSize: "28px",
      fontWeight: "700",
      color: "var(--accent)",
    },
    opportunityGrid: {
      display: "grid",
      gap: "15px",
      marginTop: "16px",
    },
    opportunityCard: {
      background: "var(--bg-secondary)",
      padding: "16px",
      borderRadius: "12px",
      borderLeft: "5px solid var(--accent)",
    },
    opportunityTitle: {
      margin: "0 0 8px",
      color: "var(--text-primary)",
      fontSize: "18px",
      fontWeight: "600",
    },
    opportunityDescription: {
      margin: 0,
      color: "var(--text-secondary)",
      fontSize: "14px",
      lineHeight: "1.5",
    },
    badgeRow: {
      fontSize: "12px",
      marginTop: "10px",
      color: "var(--text-secondary)",
    },
    infoBox: {
      background: "var(--bg-secondary)",
      border: "1px solid var(--border)",
      borderRadius: "12px",
      padding: "16px",
      color: "var(--text-secondary)",
      fontSize: "14px",
      lineHeight: "1.6",
    },
  };

  return (
    <div style={theme.page}>
      <div style={theme.container}>
        <div style={theme.dashboardCard}>
          <div style={styles.pageHeader}>
            <h2 style={styles.sectionTitle}>Recommandations IA SEO</h2>
            {currentWebsiteId && (
              <p style={styles.sectionSubtitle}>
                Site actif : <strong>{currentSiteName}</strong>
                {currentSiteUrl ? ` - ${currentSiteUrl}` : ""}
              </p>
            )}
            <p style={styles.sectionSubtitle}>
              Analyse intelligente, opportunités SEO et corrections automatiques.
            </p>
          </div>
        </div>

        <div style={theme.dashboardCard}>
          <h3 style={{ color: "var(--text-primary)", marginTop: 0 }}>
            Résumé IA
          </h3>

          {loadingSeoScore && (
            <p style={styles.emptyText}>Chargement du score SEO...</p>
          )}

          {!loadingSeoScore && !currentWebsiteId && (
            <div style={styles.infoBox}>
              {selectedSiteMissing
                ? "Le site selectionne dans le Dashboard n'existe plus. Retournez au Dashboard pour choisir un site."
                : "Aucun site selectionne. Allez dans le Dashboard, connectez Google si besoin, puis selectionnez un site une seule fois."}
            </div>
          )}

          {!loadingSeoScore && currentWebsiteId && !seoScore && (
            <p style={styles.emptyText}>
              Sélectionnez un site pour afficher l’analyse IA.
            </p>
          )}

          {!loadingSeoScore && seoScore && (
            <div style={styles.scoreGrid}>
              <div style={styles.scoreCard}>
                <div style={styles.scoreLabel}>Score global</div>
                <div style={styles.scoreValue}>{seoScore.score_global}/100</div>
              </div>

              <div style={styles.scoreCard}>
                <div style={styles.scoreLabel}>Technique</div>
                <div style={styles.scoreValue}>{seoScore.score_technique}/100</div>
              </div>

              <div style={styles.scoreCard}>
                <div style={styles.scoreLabel}>Contenu</div>
                <div style={styles.scoreValue}>{seoScore.score_contenu}/100</div>
              </div>

              <div style={styles.scoreCard}>
                <div style={styles.scoreLabel}>Visibilité</div>
                <div style={styles.scoreValue}>{seoScore.score_visibilite}/100</div>
              </div>

              <div style={styles.scoreCard}>
                <div style={styles.scoreLabel}>Trafic</div>
                <div style={styles.scoreValue}>{seoScore.score_trafic}/100</div>
              </div>
            </div>
          )}
        </div>

        <div style={theme.dashboardCard}>
          <h3 style={{ color: "var(--text-primary)" }}>Opportunités SEO</h3>

          {loadingOpportunities && (
            <p style={styles.emptyText}>Analyse des opportunités en cours...</p>
          )}

          {!loadingOpportunities && currentWebsiteId && seoOpportunities.length === 0 && (
            <p style={styles.emptyText}>
              Aucune opportunité détectée ou aucun site sélectionné.
            </p>
          )}

          {!loadingOpportunities && seoOpportunities.length > 0 && (
            <div style={styles.opportunityGrid}>
              {seoOpportunities.map((opp, index) => (
                <div key={index} style={styles.opportunityCard}>
                  <h4 style={styles.opportunityTitle}>{opp.title}</h4>
                  <p style={styles.opportunityDescription}>{opp.description}</p>
                  <div style={styles.badgeRow}>
                    🔥 Priorité : <strong>{opp.priority}</strong> | ⚡ Impact :{" "}
                    <strong>{opp.impact}</strong> | 🛠 Difficulté :{" "}
                    <strong>{opp.difficulty}</strong>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {currentWebsiteId && (
          <SEORecommendations
            websiteId={currentWebsiteId}
            token={localStorage.getItem("access")}
            siteUrl={currentSiteUrl}
          />
        )}
      </div>
    </div>
  );
}

export default AIRecommendations;
