import { useEffect, useState, useCallback } from "react";
import api from "../services/api";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { theme } from "../styles/theme";
import PeriodSelector from "../components/PeriodSelector";
import toast from "react-hot-toast";

const SELECTED_SITE_STORAGE_KEY = "selected_dashboard_site_id";
const SELECTED_SITE_URL_STORAGE_KEY = "selected_dashboard_site_url";
const SELECTED_SITE_NAME_STORAGE_KEY = "selected_dashboard_site_name";
const LEGACY_AI_SITE_STORAGE_KEY = "selected_ai_site_id";

const downloadBlob = (blob, filename) => {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

const extractSiteNameFromUrl = (rawUrl) => {
  if (!rawUrl) return "";

  let url = rawUrl.trim();

  url = url.replace("https://", "").replace("http://", "").replace("www.", "");
  url = url.split("/")[0];

  let name = url.split(".")[0];

  name = name
    .replace("gamma", "")
    .replace("app", "")
    .replace(/\s+/g, " ")
    .replace(/-+/g, " ")
    .trim();

  if (!name) return "";

  return name
    .split(" ")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};

function Dashboard() {
  const [url, setUrl] = useState("");
  const [nomSite, setNomSite] = useState("");
  const [sites, setSites] = useState([]);
  const [currentWebsiteId, setCurrentWebsiteId] = useState(null);

  const [properties, setProperties] = useState([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState("");
  const [selectedPropertyName, setSelectedPropertyName] = useState("");

  const [gaData, setGaData] = useState([]);
  const [seoData, setSeoData] = useState([]);
  const [topPages, setTopPages] = useState([]);
  const [organicUsers, setOrganicUsers] = useState(0);
  const [seoScore, setSeoScore] = useState(null);

  const [loading, setLoading] = useState(false);
  const [loadingTopPages, setLoadingTopPages] = useState(false);
  const [loadingSeoScore, setLoadingSeoScore] = useState(false);
  const [deletingSiteId, setDeletingSiteId] = useState(null);

  const [currentPeriod, setCurrentPeriod] = useState("last30Days");
  const [currentSiteUrl, setCurrentSiteUrl] = useState("");
  const [addSiteError, setAddSiteError] = useState("");

  const [showUsers, setShowUsers] = useState(true);
  const [showSessions, setShowSessions] = useState(true);
  const [showViews, setShowViews] = useState(true);

  const getAuthHeader = () => ({
    Authorization: `Bearer ${localStorage.getItem("access")}`,
  });

  useEffect(() => {
    const token = localStorage.getItem("access");

    if (!token) {
      setSites([]);
      setGaData([]);
      setSeoData([]);
      setTopPages([]);
      setOrganicUsers(0);
      setSeoScore(null);
      setCurrentWebsiteId(null);
      setCurrentSiteUrl("");
      window.location.replace("/login");
    }
  }, []);

  const fetchSearchConsole = useCallback(async (siteUrl, startDate = null, endDate = null) => {
    if (!siteUrl) return;

    setLoading(true);
    try {
      let endpoint = `/search-console/data/?site_url=${encodeURIComponent(siteUrl)}`;
      if (startDate && endDate) {
        endpoint += `&start_date=${startDate}&end_date=${endDate}`;
      }
      const response = await api.get(endpoint, { headers: getAuthHeader() });
      setSeoData(response.data || []);
    } catch (error) {
      console.error(error);
      setSeoData([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchGAData = useCallback(async (propertyId, startDate = null, endDate = null) => {
    if (!propertyId) return;

    setLoading(true);
    try {
      let endpoint = `/google-analytics/data/${propertyId}/`;
      if (startDate && endDate) {
        endpoint += `?start_date=${startDate}&end_date=${endDate}`;
      }
      const res = await api.get(endpoint, { headers: getAuthHeader() });
      setGaData(res.data || []);
    } catch (error) {
      console.error(error);
      setGaData([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchTopPages = useCallback(async (propertyId, startDate = null, endDate = null) => {
    if (!propertyId) return;

    setLoadingTopPages(true);
    try {
      let endpoint = `/top-pages/${propertyId}/`;
      if (startDate && endDate) {
        endpoint += `?start_date=${startDate}&end_date=${endDate}`;
      }
      const res = await api.get(endpoint, { headers: getAuthHeader() });
      setTopPages(res.data || []);
    } catch (error) {
      console.error(error);
      setTopPages([]);
    } finally {
      setLoadingTopPages(false);
    }
  }, []);

  const fetchOrganicTraffic = useCallback(async (propertyId, startDate = null, endDate = null) => {
    if (!propertyId) return;

    try {
      let endpoint = `/organic-traffic/${propertyId}/`;
      if (startDate && endDate) {
        endpoint += `?start_date=${startDate}&end_date=${endDate}`;
      }
      const res = await api.get(endpoint, { headers: getAuthHeader() });
      setOrganicUsers(res.data?.organic_users || 0);
    } catch (error) {
      console.error(error);
      setOrganicUsers(0);
    }
  }, []);

  const fetchSEOScore = useCallback(async (websiteId) => {
    if (!websiteId) return null;

    setLoadingSeoScore(true);
    try {
      const res = await api.get(`/seo-score/${websiteId}/`, {
        headers: getAuthHeader(),
      });
      setSeoScore(res.data);
      return res.data;
    } catch (error) {
      console.error(error);
      setSeoScore(null);
      return null;
    } finally {
      setLoadingSeoScore(false);
    }
  }, []);

  const fetchSites = useCallback(async () => {
    try {
      const res = await api.get("/sites/", { headers: getAuthHeader() });
      setSites(res.data || []);
    } catch (error) {
      console.error(error);
      setSites([]);
    }
  }, []);

  const fetchProperties = async () => {
    try {
      const res = await api.get("/google-analytics/properties/", {
        headers: getAuthHeader(),
      });
      setProperties(res.data || []);
      toast.success("Propriétés chargées avec succès");
    } catch (error) {
      console.error(error);
      setProperties([]);
      toast.error("Erreur lors du chargement des propriétés");
    }
  };

  useEffect(() => {
    fetchSites();
  }, [fetchSites]);

  const saveSelectedSite = (site) => {
    localStorage.setItem(SELECTED_SITE_STORAGE_KEY, String(site.id));
    localStorage.setItem(SELECTED_SITE_URL_STORAGE_KEY, site.url || "");
    localStorage.setItem(SELECTED_SITE_NAME_STORAGE_KEY, site.nom_site || "");
    localStorage.setItem(LEGACY_AI_SITE_STORAGE_KEY, String(site.id));
  };

  const handleUrlChange = (e) => {
    const newUrl = e.target.value;
    setUrl(newUrl);

    if (!nomSite.trim()) {
      setNomSite(extractSiteNameFromUrl(newUrl));
    }
  };

  const handleAddSite = async (e) => {
    e.preventDefault();
    setAddSiteError("");

    const finalNomSite = nomSite.trim() || extractSiteNameFromUrl(url);

    if (!url || !finalNomSite || !selectedPropertyId) {
      setAddSiteError("Tous les champs sont requis.");
      return;
    }

    if (sites.some((site) => site.url === url)) {
      setAddSiteError("Ce site existe déjà !");
      return;
    }

    try {
      const verify = await api.post(
        "/google-analytics/verify-url/",
        { site_url: url, property_id: selectedPropertyId },
        { headers: getAuthHeader() }
      );

      if (!verify.data.match) {
        setAddSiteError("L'URL ne correspond pas à la propriété GA sélectionnée.");
        return;
      }

      await api.post(
        "/add-site/",
        {
          url,
          nom_site: finalNomSite,
          property_id: selectedPropertyId,
          property_name: selectedPropertyName,
        },
        { headers: getAuthHeader() }
      );

      setUrl("");
      setNomSite("");
      setSelectedPropertyId("");
      setSelectedPropertyName("");

      await fetchSites();
      toast.success("Site ajouté avec succès");
    } catch (error) {
      setAddSiteError(
        error.response?.data?.error || "Erreur lors de l'ajout du site."
      );
    }
  };

  const handleGoogleConnect = async () => {
    try {
      const res = await api.get("/google-analytics/login/", {
        headers: getAuthHeader(),
      });
      window.location.href = res.data.auth_url;
    } catch (error) {
      console.error(error);
      toast.error("Erreur lors de la connexion Google");
    }
  };

  const handlePropertyChange = (e) => {
    const id = e.target.value;
    setSelectedPropertyId(id);
    const prop = properties.find((p) => p.property_id === id);
    setSelectedPropertyName(prop?.display_name || "");
  };

  const handlePeriodChange = (startDate, endDate, periodKey) => {
    setCurrentPeriod(periodKey);

    if (selectedPropertyId) {
      fetchGAData(selectedPropertyId, startDate, endDate);
      fetchTopPages(selectedPropertyId, startDate, endDate);
      fetchOrganicTraffic(selectedPropertyId, startDate, endDate);
    }

    if (currentSiteUrl) {
      fetchSearchConsole(currentSiteUrl, startDate, endDate);
    }
  };

  const handleSiteSelect = async (site, showToast = true) => {
    saveSelectedSite(site);
    setSelectedPropertyId(site.property_id);
    setSelectedPropertyName(site.property_name);
    setCurrentSiteUrl(site.url);
    setCurrentWebsiteId(site.id);

    fetchGAData(site.property_id);
    fetchSearchConsole(site.url);
    fetchTopPages(site.property_id);
    fetchOrganicTraffic(site.property_id);

    await fetchSEOScore(site.id);
    if (showToast) {
      toast.success(`Site sélectionné : ${site.nom_site}`);
    }
  };

  useEffect(() => {
    if (!sites.length || currentWebsiteId) return;

    const savedSiteId =
      localStorage.getItem(SELECTED_SITE_STORAGE_KEY) ||
      localStorage.getItem(LEGACY_AI_SITE_STORAGE_KEY);

    if (!savedSiteId) return;

    const savedSite = sites.find(
      (site) => String(site.id) === String(savedSiteId)
    );

    if (savedSite) {
      handleSiteSelect(savedSite, false);
    }
  }, [sites, currentWebsiteId]);

  const handleDeleteSite = async (siteId, siteName) => {
    const confirmed = window.confirm(
      `Voulez-vous vraiment supprimer le site "${siteName}" ?`
    );

    if (!confirmed) return;

    setDeletingSiteId(siteId);

    try {
      await api.delete(`/delete-site/${siteId}/`, {
        headers: getAuthHeader(),
      });

      if (currentWebsiteId === siteId) {
        localStorage.removeItem(SELECTED_SITE_STORAGE_KEY);
        localStorage.removeItem(SELECTED_SITE_URL_STORAGE_KEY);
        localStorage.removeItem(SELECTED_SITE_NAME_STORAGE_KEY);
        localStorage.removeItem(LEGACY_AI_SITE_STORAGE_KEY);
        setCurrentWebsiteId(null);
        setCurrentSiteUrl("");
        setSelectedPropertyId("");
        setSelectedPropertyName("");
        setGaData([]);
        setSeoData([]);
        setTopPages([]);
        setOrganicUsers(0);
        setSeoScore(null);
      }

      await fetchSites();
      toast.success("Site supprimé avec succès");
    } catch (error) {
      console.error(error);
      toast.error("Erreur lors de la suppression du site");
    } finally {
      setDeletingSiteId(null);
    }
  };

  const handleExport = async (endpoint, filename, mimeType = null) => {
    if (!currentWebsiteId) {
      toast.error("Sélectionnez d'abord un site");
      return;
    }

    try {
      const response = await api.get(endpoint, {
        responseType: "blob",
        headers: getAuthHeader(),
      });

      const blob = mimeType
        ? new Blob([response.data], { type: mimeType })
        : new Blob([response.data]);

      downloadBlob(blob, filename);
      toast.success("Export terminé");
    } catch (error) {
      console.error(error);

      if (error.response?.status === 401) {
        toast.error("Votre session a expiré. Veuillez vous reconnecter.");
        window.location.replace("/login");
      } else {
        toast.error(
          error.response?.data?.error || "Erreur lors de l'export"
        );
      }
    }
  };

  const exportSEOCSV = () =>
    handleExport(
      `/export/seo-csv/${currentWebsiteId}/`,
      `seo_report_${currentWebsiteId}.csv`
    );

  const exportAnalyticsCSV = () =>
    handleExport(
      `/export/analytics-csv/${currentWebsiteId}/`,
      `analytics_report_${currentWebsiteId}.csv`
    );

  const exportFullPDF = () =>
    handleExport(
      `/export/full-pdf/${currentWebsiteId}/`,
      `seo_full_report_${currentWebsiteId}.pdf`,
      "application/pdf"
    );

  const formattedChartData = [...gaData]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((item) => ({
      ...item,
      date: `${item.date.slice(6, 8)}/${item.date.slice(4, 6)}`,
      users: Number(item.users),
      sessions: Number(item.sessions),
      views: Number(item.views),
    }));

  const seenPageKeys = new Set();
  const validTopPages = topPages
    .filter((page) => {
      const path = page.path || "/";
      const title = page.title || "Page sans titre";
      const views = Number(page.views) || 0;
      const pageKey = `${path}-${title}`;

      if (!path || path.startsWith("/_")) {
        return false;
      }
      if (views <= 0) {
        return false;
      }
      if (seenPageKeys.has(pageKey)) {
        return false;
      }
      seenPageKeys.add(pageKey);
      return true;
    })
    .map((page) => ({
      ...page,
      path: page.path || "/",
      title: page.title || "Page sans titre",
      views: Number(page.views) || 0,
    }))
    .sort((a, b) => b.views - a.views);

  const totalUsers = gaData.reduce((sum, day) => sum + (Number(day.users) || 0), 0);
  const totalSessions = gaData.reduce((sum, day) => sum + (Number(day.sessions) || 0), 0);
  const totalViews = gaData.reduce((sum, day) => sum + (Number(day.views) || 0), 0);

  const bounceRateValues = gaData
    .map((item) => Number(item.bounceRate))
    .filter((r) => !isNaN(r) && r != null);

  const avgBounceRate =
    bounceRateValues.length > 0
      ? (bounceRateValues.reduce((a, b) => a + b, 0) / bounceRateValues.length) * 100
      : null;

  const hasSimulatedSeoData = seoData.some((item) => item.is_simulated);

  const styles = {
    searchContainer: {
      background: "var(--bg-secondary)",
      padding: "20px",
      borderRadius: "12px",
      marginTop: "20px",
      border: "1px solid var(--border)",
      overflowX: "auto",
    },
    table: { width: "100%", borderCollapse: "collapse", minWidth: "500px" },
    th: {
      background: "var(--bg-secondary)",
      padding: "12px 14px",
      textAlign: "left",
      fontWeight: "600",
      fontSize: "12px",
      textTransform: "uppercase",
      letterSpacing: "0.5px",
      borderBottom: "2px solid var(--border)",
      color: "var(--text-secondary)",
    },
    td: {
      padding: "12px 14px",
      borderBottom: "1px solid var(--border)",
      textAlign: "left",
      color: "var(--text-primary)",
      fontSize: "14px",
    },
    siteButton: {
      marginLeft: "10px",
      padding: "5px 10px",
      background: "var(--bg-secondary)",
      border: "1px solid var(--border)",
      borderRadius: "6px",
      cursor: "pointer",
      color: "var(--text-primary)",
      fontWeight: "600",
    },
    deleteButton: {
      marginLeft: "8px",
      padding: "5px 10px",
      background: "#fee2e2",
      border: "1px solid #fecaca",
      borderRadius: "6px",
      cursor: "pointer",
      color: "#b91c1c",
      fontWeight: "600",
    },
    exportButtons: {
      display: "flex",
      gap: "10px",
      marginBottom: "20px",
      flexWrap: "wrap",
      justifyContent: "center",
    },
    exportBtnSEO: {
      background: "#10b981",
      color: "#fff",
      border: "none",
      padding: "10px 16px",
      borderRadius: "8px",
      cursor: "pointer",
      fontWeight: "bold",
    },
    exportBtnAnalytics: {
      background: "#3b82f6",
      color: "#fff",
      border: "none",
      padding: "10px 16px",
      borderRadius: "8px",
      cursor: "pointer",
      fontWeight: "bold",
    },
    exportBtnPDF: {
      background: "#ef4444",
      color: "#fff",
      border: "none",
      padding: "10px 16px",
      borderRadius: "8px",
      cursor: "pointer",
      fontWeight: "bold",
    },
    cards: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
      gap: "20px",
      marginBottom: "20px",
    },
    cardStat: {
      background: "var(--bg-secondary)",
      padding: "20px",
      borderRadius: "12px",
      border: "1px solid var(--border)",
      textAlign: "center",
      color: "var(--text-primary)",
    },
    graphHeader: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: "20px",
      flexWrap: "wrap",
      gap: "15px",
    },
    filterGroup: { display: "flex", gap: "15px" },
    filterLabel: {
      display: "flex",
      alignItems: "center",
      gap: "5px",
      fontSize: "13px",
      cursor: "pointer",
      color: "var(--text-primary)",
    },
    miniStats: {
      display: "flex",
      justifyContent: "space-around",
      marginTop: "20px",
      padding: "15px",
      background: "var(--bg-primary)",
      borderRadius: "12px",
      flexWrap: "wrap",
      gap: "15px",
    },
    miniStatItem: { textAlign: "center" },
    miniStatValue: { fontSize: "20px", fontWeight: "bold" },
    miniStatLabel: { fontSize: "12px", color: "var(--text-secondary)" },
    errorText: {
      color: "#dc2626",
      fontSize: "13px",
      marginTop: "8px",
      background: "#fee2e2",
      padding: "8px 12px",
      borderRadius: "8px",
    },
    emptyText: { color: "var(--text-secondary)", fontSize: "14px" },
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
    scoreValue: {
      fontSize: "28px",
      fontWeight: "bold",
      color: "var(--accent)",
      marginTop: "8px",
    },
    infoBanner: {
      background: "#fef3c7",
      color: "#92400e",
      border: "1px solid #fcd34d",
      borderRadius: "10px",
      padding: "12px 14px",
      marginBottom: "14px",
      fontSize: "14px",
      lineHeight: "1.5",
    },
  };

  return (
    <div style={theme.page}>
      <div style={theme.container}>
        <div style={theme.dashboardCard}>
          <h2 style={{ color: "var(--text-primary)" }}>
            Dashboard SEO<span style={{ color: "var(--accent)" }}>mind</span>
          </h2>
          <div style={theme.rowButtons}>
            <button
              style={theme.secondaryButton}
              onClick={handleGoogleConnect}
            >
              Connecter Google
            </button>
            <button style={theme.secondaryButton} onClick={fetchProperties}>
              Charger propriétés
            </button>
          </div>
        </div>

        <div style={theme.dashboardCard}>
          <h3 style={{ color: "var(--text-primary)" }}>Ajouter un site</h3>
          <form onSubmit={handleAddSite}>
            <input
              style={theme.input}
              placeholder="URL du site *"
              value={url}
              onChange={handleUrlChange}
            />
            <input
              style={theme.input}
              placeholder="Nom du site *"
              value={nomSite}
              onChange={(e) => setNomSite(e.target.value)}
            />
            <select
              style={theme.select}
              value={selectedPropertyId}
              onChange={handlePropertyChange}
            >
              <option value="">Choisir propriété GA *</option>
              {properties.map((p) => (
                <option key={p.property_id} value={p.property_id}>
                  {p.display_name}
                </option>
              ))}
            </select>
            {addSiteError && <div style={styles.errorText}>{addSiteError}</div>}
            <button style={theme.button} type="submit">
              Ajouter
            </button>
          </form>
        </div>

        <div style={theme.dashboardCard}>
          <h3 style={{ color: "var(--text-primary)" }}>Sites</h3>
          {sites.length === 0 && (
            <p style={styles.emptyText}>Aucun site ajouté pour l'instant.</p>
          )}
          {sites.map((site) => (
            <div key={site.id} style={theme.siteItem}>
              <strong style={{ color: "var(--text-primary)" }}>
                {site.nom_site}
              </strong>
              <span style={{ color: "var(--text-secondary)" }}> — {site.url}</span>

              <button
                style={{
                  ...styles.siteButton,
                  ...(currentWebsiteId === site.id
                    ? {
                        background: "var(--accent)",
                        color: "#fff",
                        borderColor: "var(--accent)",
                      }
                    : {}),
                }}
                onClick={() => handleSiteSelect(site)}
              >
                {currentWebsiteId === site.id ? "Sélectionné" : "Sélectionner"}
              </button>

              <button
                style={styles.deleteButton}
                onClick={() => handleDeleteSite(site.id, site.nom_site)}
                disabled={deletingSiteId === site.id}
              >
                {deletingSiteId === site.id ? "Suppression..." : "Supprimer"}
              </button>
            </div>
          ))}
        </div>

        <div style={styles.exportButtons}>
          <button style={styles.exportBtnSEO} onClick={exportSEOCSV}>
            Exporter SEO (CSV)
          </button>
          <button style={styles.exportBtnAnalytics} onClick={exportAnalyticsCSV}>
            Exporter Analytics (CSV)
          </button>
          <button style={styles.exportBtnPDF} onClick={exportFullPDF}>
            Exporter Rapport complet (PDF)
          </button>
        </div>

        <PeriodSelector
          onPeriodChange={handlePeriodChange}
          currentPeriod={currentPeriod}
        />

        <div style={styles.cards}>
          {[
            { label: "Utilisateurs", value: totalUsers },
            { label: "Sessions", value: totalSessions },
            { label: "Pages vues", value: totalViews },
            {
              label: "Taux de rebond",
              value: avgBounceRate !== null ? `${avgBounceRate.toFixed(1)}%` : "N/A",
            },
            { label: "Trafic organique", value: organicUsers },
          ].map(({ label, value }) => (
            <div key={label} style={styles.cardStat}>
              <h4
                style={{
                  margin: "0 0 8px",
                  fontSize: "13px",
                  color: "var(--text-secondary)",
                }}
              >
                {label}
              </h4>
              <p style={{ margin: 0, fontSize: "22px", fontWeight: "bold" }}>
                {value}
              </p>
            </div>
          ))}
        </div>

        <div style={theme.dashboardCard}>
          <h3 style={{ color: "var(--text-primary)", marginTop: 0 }}>
            Score SEO global
          </h3>

          {loadingSeoScore && (
            <p style={styles.emptyText}>Calcul du score SEO...</p>
          )}

          {!loadingSeoScore && !seoScore && (
            <p style={styles.emptyText}>Aucun score disponible.</p>
          )}

          {!loadingSeoScore && seoScore && (
            <div style={styles.scoreGrid}>
              <div style={styles.scoreCard}>
                <div style={{ color: "var(--text-secondary)" }}>Score global</div>
                <div style={styles.scoreValue}>{seoScore.score_global}/100</div>
              </div>
              <div style={styles.scoreCard}>
                <div style={{ color: "var(--text-secondary)" }}>Technique</div>
                <div style={styles.scoreValue}>{seoScore.score_technique}/100</div>
              </div>
              <div style={styles.scoreCard}>
                <div style={{ color: "var(--text-secondary)" }}>Contenu</div>
                <div style={styles.scoreValue}>{seoScore.score_contenu}/100</div>
              </div>
              <div style={styles.scoreCard}>
                <div style={{ color: "var(--text-secondary)" }}>Visibilité</div>
                <div style={styles.scoreValue}>{seoScore.score_visibilite}/100</div>
              </div>
              <div style={styles.scoreCard}>
                <div style={{ color: "var(--text-secondary)" }}>Trafic</div>
                <div style={styles.scoreValue}>{seoScore.score_trafic}/100</div>
              </div>
            </div>
          )}
        </div>

        <div style={theme.dashboardCard}>
          <div style={styles.graphHeader}>
            <h3 style={{ color: "var(--text-primary)", margin: 0 }}>
              Évolution du trafic
            </h3>
            <div style={styles.filterGroup}>
              {[
                {
                  key: "u",
                  state: showUsers,
                  setter: setShowUsers,
                  color: "#6366f1",
                  label: "Utilisateurs",
                },
                {
                  key: "s",
                  state: showSessions,
                  setter: setShowSessions,
                  color: "#10b981",
                  label: "Sessions",
                },
                {
                  key: "v",
                  state: showViews,
                  setter: setShowViews,
                  color: "#f59e0b",
                  label: "Pages vues",
                },
              ].map(({ key, state, setter, color, label }) => (
                <label key={key} style={styles.filterLabel}>
                  <input
                    type="checkbox"
                    checked={state}
                    onChange={() => setter(!state)}
                  />
                  <span style={{ color }}>{label}</span>
                </label>
              ))}
            </div>
          </div>

          {loading && <p style={styles.emptyText}>Chargement des données...</p>}

          {!loading && formattedChartData.length === 0 && (
            <p style={styles.emptyText}>
              Aucune donnée disponible pour cette période.
            </p>
          )}

          {!loading && formattedChartData.length > 0 && (
            <>
              <ResponsiveContainer width="100%" height={350}>
                <AreaChart
                  data={formattedChartData}
                  margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                >
                  <defs>
                    {[
                      { id: "colorUsers", color: "#6366f1" },
                      { id: "colorSessions", color: "#10b981" },
                      { id: "colorViews", color: "#f59e0b" },
                    ].map(({ id, color }) => (
                      <linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={color} stopOpacity={0.3} />
                        <stop offset="95%" stopColor={color} stopOpacity={0} />
                      </linearGradient>
                    ))}
                  </defs>

                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis
                    dataKey="date"
                    stroke="var(--text-secondary)"
                    tick={{ fill: "var(--text-secondary)" }}
                  />
                  <YAxis
                    stroke="var(--text-secondary)"
                    tick={{ fill: "var(--text-secondary)" }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--bg-secondary)",
                      borderColor: "var(--border)",
                      color: "var(--text-primary)",
                      borderRadius: "8px",
                      padding: "10px",
                    }}
                    formatter={(value, name) => {
                      const names = {
                        users: "Utilisateurs",
                        sessions: "Sessions",
                        views: "Pages vues",
                      };
                      return [`${value}`, names[name] || name];
                    }}
                  />
                  <Legend
                    wrapperStyle={{ color: "var(--text-primary)" }}
                    formatter={(v) =>
                      ({ users: "Utilisateurs", sessions: "Sessions", views: "Pages vues" }[v] || v)
                    }
                  />

                  {showUsers && (
                    <Area
                      type="monotone"
                      dataKey="users"
                      stroke="#6366f1"
                      strokeWidth={2}
                      fill="url(#colorUsers)"
                      dot={{ r: 3, fill: "#6366f1" }}
                      activeDot={{ r: 5 }}
                    />
                  )}

                  {showSessions && (
                    <Area
                      type="monotone"
                      dataKey="sessions"
                      stroke="#10b981"
                      strokeWidth={2}
                      fill="url(#colorSessions)"
                      dot={{ r: 3, fill: "#10b981" }}
                      activeDot={{ r: 5 }}
                    />
                  )}

                  {showViews && (
                    <Area
                      type="monotone"
                      dataKey="views"
                      stroke="#f59e0b"
                      strokeWidth={2}
                      fill="url(#colorViews)"
                      dot={{ r: 3, fill: "#f59e0b" }}
                      activeDot={{ r: 5 }}
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>

              <div style={styles.miniStats}>
                {[
                  { color: "#6366f1", key: "users", label: "Total Utilisateurs" },
                  { color: "#10b981", key: "sessions", label: "Total Sessions" },
                  { color: "#f59e0b", key: "views", label: "Total Pages vues" },
                ].map(({ color, key, label }) => (
                  <div key={key} style={styles.miniStatItem}>
                    <div style={{ ...styles.miniStatValue, color }}>
                      {formattedChartData.reduce((sum, d) => sum + (d[key] || 0), 0)}
                    </div>
                    <div style={styles.miniStatLabel}>{label}</div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <div style={theme.dashboardCard}>
          <h3
            style={{
              color: "var(--text-primary)",
              marginTop: 0,
              marginBottom: "20px",
            }}
          >
            Pages les plus consultées
          </h3>

          {loadingTopPages && (
            <p style={styles.emptyText}>Chargement des pages...</p>
          )}

          {!loadingTopPages && validTopPages.length === 0 && (
            <p style={styles.emptyText}>Aucune donnée disponible.</p>
          )}

          {!loadingTopPages && validTopPages.length > 0 && (
            <div style={{ overflowX: "auto" }}>
              <table style={{ ...styles.table, minWidth: "600px" }}>
                <thead>
                  <tr>
                    <th style={styles.th}>Page</th>
                    <th style={styles.th}>Chemin</th>
                    <th style={{ ...styles.th, textAlign: "right", whiteSpace: "nowrap" }}>
                      Vues
                    </th>
                    <th style={{ ...styles.th, width: "200px" }}>Popularité</th>
                  </tr>
                </thead>
                <tbody>
                  {validTopPages.slice(0, 8).map((page, index) => {
                    const maxViews = validTopPages[0]?.views || 1;
                    const barWidth = Math.round((page.views / maxViews) * 100);
                    const barColor =
                      barWidth > 66 ? "#10b981" : barWidth > 33 ? "#6366f1" : "#f59e0b";

                    return (
                      <tr key={index}>
                        <td style={{ ...styles.td, maxWidth: "220px" }}>
                          <span
                            title={page.title}
                            style={{
                              display: "block",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                              fontWeight: "500",
                            }}
                          >
                            {page.title}
                          </span>
                        </td>
                        <td style={styles.td}>
                          <span
                            style={{
                              fontSize: "12px",
                              color: "var(--text-secondary)",
                              fontFamily: "monospace",
                            }}
                          >
                            {page.path}
                          </span>
                        </td>
                        <td
                          style={{
                            ...styles.td,
                            textAlign: "right",
                            fontWeight: "600",
                            color: "#6366f1",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {page.views.toLocaleString()}
                        </td>
                        <td style={styles.td}>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "8px",
                            }}
                          >
                            <div
                              style={{
                                flex: 1,
                                background: "var(--bg-primary)",
                                borderRadius: "4px",
                                height: "8px",
                                overflow: "hidden",
                              }}
                            >
                              <div
                                style={{
                                  height: "100%",
                                  width: `${barWidth}%`,
                                  background: barColor,
                                  borderRadius: "4px",
                                  transition: "width 0.4s ease",
                                }}
                              />
                            </div>
                            <span
                              style={{
                                fontSize: "11px",
                                color: "var(--text-secondary)",
                                minWidth: "32px",
                              }}
                            >
                              {barWidth}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div style={styles.searchContainer}>
          <h3 style={{ color: "var(--text-primary)", marginTop: 0 }}>
            Search Console — Mots-clés
          </h3>

          {hasSimulatedSeoData && (
            <div style={styles.infoBanner}>
              Les données SEO affichées sont actuellement simulées, car Google Search Console
              ne retourne pas encore assez de données réelles pour ce site.
            </div>
          )}

          {loading && <p style={styles.emptyText}>Chargement des données SEO...</p>}

          {!loading && seoData.length === 0 && (
            <p style={styles.emptyText}>
              Aucune donnée SEO disponible pour cette période.
            </p>
          )}

          {!loading && seoData.length > 0 && (
            <table style={styles.table}>
              <colgroup>
                <col style={{ width: "40%" }} />
                <col style={{ width: "15%" }} />
                <col style={{ width: "15%" }} />
                <col style={{ width: "15%" }} />
                <col style={{ width: "15%" }} />
              </colgroup>
              <thead>
                <tr>
                  {["Mot-clé", "Clics", "Impressions", "CTR", "Position"].map((h) => (
                    <th key={h} style={styles.th}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {seoData.map((row, i) => (
                  <tr key={i}>
                    <td style={styles.td}>{row.keyword}</td>
                    <td style={styles.td}>{row.clicks}</td>
                    <td style={styles.td}>{row.impressions}</td>
                    <td style={styles.td}>{(row.ctr * 100).toFixed(2)}%</td>
                    <td style={styles.td}>
                      {typeof row.position === "number"
                        ? row.position.toFixed(2)
                        : Number(row.position).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
