import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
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
const SITES_LOAD_ERROR_TOAST_ID = "dashboard-sites-load-error";
const PROPERTIES_TOAST_ID = "dashboard-properties";
const GOOGLE_CONNECTED_TOAST_ID = "google-analytics-connected";
const SESSION_EXPIRED_TOAST_ID = "session-expired";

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

const extractSiteNameFromUrl = (url) => {
  const domain = url
    .replace("https://", "")
    .replace("http://", "")
    .replace("www.", "")
    .split("/")[0];

  const name = domain.split(".")[0];

  const uselessWords = [
    "gamma",
    "beta",
    "app",
    "vercel",
    "netlify",
    "site",
    "web",
    "xi"
  ];

  return name
    .split("-")
    .filter((part) => !uselessWords.includes(part.toLowerCase()) && part.length > 2)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
};

const buildSafeFilename = (name) => {
  const cleanName = (name || "site")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();

  const today = new Date().toISOString().slice(0, 10);
  return `${cleanName || "site"}-${today}`;
};

const calculateHalfTrend = (items, key) => {
  if (!Array.isArray(items) || items.length < 2) return null;

  const midpoint = Math.floor(items.length / 2);
  const firstHalf = items.slice(0, midpoint);
  const secondHalf = items.slice(midpoint);
  const sum = (rows) =>
    rows.reduce((total, item) => total + (Number(item[key]) || 0), 0);

  const previous = sum(firstHalf);
  const current = sum(secondHalf);

  if (previous === 0) {
    return current > 0 ? 100 : null;
  }

  return ((current - previous) / previous) * 100;
};

function Dashboard() {
  const [isAddingSite, setIsAddingSite] = useState(false);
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
  const [deletingSiteId, setDeletingSiteId] = useState(null);
  const [googleConnected, setGoogleConnected] = useState(null);
  const [exportingType, setExportingType] = useState(null);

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
    }
  }, []);

  const fetchSites = useCallback(async () => {
    try {
      const res = await api.get("/sites/", { headers: getAuthHeader() });
      setSites(res.data || []);
    } catch (error) {
      console.error(error);
      setSites([]);
      toast.error("Impossible de charger vos sites.", {
        id: SITES_LOAD_ERROR_TOAST_ID,
      });
    }
  }, []);

  const fetchProperties = useCallback(async ({ silent = false } = {}) => {
    try {
      const res = await api.get("/google-analytics/properties/", {
        headers: getAuthHeader(),
      });
      const loadedProperties = res.data || [];
      setProperties(loadedProperties);

      if (silent) {
        return;
      }

      if (loadedProperties.length === 0) {
        toast("Aucune propriété Google Analytics trouvée pour ce compte.", {
          id: PROPERTIES_TOAST_ID,
        });
      } else {
        toast.success(`${loadedProperties.length} propriété(s) chargée(s).`, {
          id: PROPERTIES_TOAST_ID,
        });
      }
    } catch (error) {
      console.error(error);
      setProperties([]);
      const apiMessage =
        error.response?.data?.error ||
        error.response?.data?.detail ||
        "Erreur lors du chargement des propriétés.";
      const normalizedMessage = apiMessage.toLowerCase();

      if (error.response?.status === 401) {
        toast.error("Session expirée. Veuillez vous reconnecter.", {
          id: SESSION_EXPIRED_TOAST_ID,
        });
        window.location.replace("/login");
      } else if (
        normalizedMessage.includes("aucun compte google") ||
        normalizedMessage.includes("connecté") ||
        normalizedMessage.includes("connecte")
      ) {
        if (!silent) {
          toast.error(`${apiMessage} Connectez Google puis réessayez.`, {
            id: PROPERTIES_TOAST_ID,
          });
        }
      } else if (apiMessage.toLowerCase().includes("google")) {
        if (!silent) {
          toast.error(apiMessage, { id: PROPERTIES_TOAST_ID });
        }
      } else if (!silent) {
        toast.error(`${apiMessage} Connectez Google puis réessayez.`, {
          id: PROPERTIES_TOAST_ID,
        });
      }
    }
  }, []);

  const checkGoogleConnection = useCallback(async () => {
    if (!localStorage.getItem("access")) return;

    try {
      const res = await api.get("/google-analytics/status/", {
        headers: getAuthHeader(),
      });
      const isConnected = Boolean(res.data?.connected);
      setGoogleConnected(isConnected);

      if (isConnected) {
        await fetchProperties({ silent: true });
      } else {
        setProperties([]);
      }
    } catch (error) {
      console.error(error);
      setGoogleConnected(false);
    }
  }, [fetchProperties]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    if (params.get("google") === "connected") {
      toast.success("Google Analytics connecté avec succès", {
        id: GOOGLE_CONNECTED_TOAST_ID,
      });
      window.history.replaceState({}, "", window.location.pathname);
    }

    checkGoogleConnection();
  }, [checkGoogleConnection]);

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

  if (isAddingSite) return;

  setIsAddingSite(true);

  const finalNomSite = nomSite.trim() || extractSiteNameFromUrl(url);

  if (!url || !finalNomSite || !selectedPropertyId) {
    const message = "Tous les champs sont requis.";
    setAddSiteError(message);
    toast.error(message);
    setIsAddingSite(false);
    return;
  }

  if (sites.some((site) => site.url === url)) {
    const message = "Ce site existe déjà.";
    setAddSiteError(message);
    toast.error(message);
    setIsAddingSite(false);
    return;
  }

  try {
    const verify = await api.post(
      "/google-analytics/verify-url/",
      { site_url: url, property_id: selectedPropertyId },
      { headers: getAuthHeader() }
    );

    if (!verify.data.match) {
      const message = "L'URL ne correspond pas à la propriété GA sélectionnée.";
      setAddSiteError(message);
      toast.error(message);
      setIsAddingSite(false);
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
    const message =
      error.response?.data?.error || "Erreur lors de l'ajout du site.";
    setAddSiteError(message);
    toast.error(message);
  } finally {
    setIsAddingSite(false);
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

  const connectGoogle = async () => {
    try {
      const res = await api.get("/google-analytics/login/", {
        headers: getAuthHeader(),
      });
      window.location.href = res.data.auth_url;
    } catch (error) {
      console.error(error);
      toast.error("Impossible de lancer la connexion Google.");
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
  toast(
    (t) => (
      <div>
        <p style={{ marginBottom: "12px", fontWeight: "600" }}>
          Voulez-vous vraiment supprimer le site "{siteName}" ?
        </p>

        <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
          <button
            onClick={() => toast.dismiss(t.id)}
            style={{
              padding: "6px 12px",
              borderRadius: "6px",
              border: "1px solid #d1d5db",
              background: "#fff",
              cursor: "pointer",
            }}
          >
            Annuler
          </button>

          <button
            onClick={async () => {
              toast.dismiss(t.id);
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
            }}
            style={{
              padding: "6px 12px",
              borderRadius: "6px",
              border: "none",
              background: "#dc2626",
              color: "#fff",
              cursor: "pointer",
              fontWeight: "600",
            }}
          >
            Supprimer
          </button>
        </div>
      </div>
    ),
    {
      duration: 10000,
    }
  );
};

  const handleExport = async (endpoint, filename, mimeType = null, exportType = "export") => {
    if (!currentWebsiteId) {
      toast.error("Sélectionnez d'abord un site");
      return;
    }

    setExportingType(exportType);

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
    } finally {
      setExportingType(null);
    }
  };

  const activeSite = sites.find(
    (site) => String(site.id) === String(currentWebsiteId)
  );
  const exportBaseName = buildSafeFilename(activeSite?.nom_site || currentSiteUrl);

  const exportSEOCSV = () =>
    handleExport(
      `/export/seo-csv/${currentWebsiteId}/`,
      `${exportBaseName}-seo.csv`,
      null,
      "seo"
    );

  const exportAnalyticsCSV = () =>
    handleExport(
      `/export/analytics-csv/${currentWebsiteId}/`,
      `${exportBaseName}-analytics.csv`,
      null,
      "analytics"
    );

  const exportFullPDF = () =>
    handleExport(
      `/export/full-pdf/${currentWebsiteId}/`,
      `${exportBaseName}-rapport-complet.pdf`,
      "application/pdf",
      "pdf"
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
  const usersTrend = calculateHalfTrend(formattedChartData, "users");
  const sessionsTrend = calculateHalfTrend(formattedChartData, "sessions");
  const viewsTrend = calculateHalfTrend(formattedChartData, "views");

  const bounceRateValues = gaData
    .map((item) => Number(item.bounceRate))
    .filter((r) => !isNaN(r) && r != null);

  const avgBounceRate =
    bounceRateValues.length > 0
      ? (bounceRateValues.reduce((a, b) => a + b, 0) / bounceRateValues.length) * 100
      : null;

  const hasSimulatedSeoData = seoData.some((item) => item.is_simulated);

  const priorityActions = [];

  if (!currentWebsiteId) {
    priorityActions.push({
      title: "Sélectionner un site",
      description:
        "Choisissez un site dans la liste pour afficher les données Analytics, Search Console et le score SEO.",
      priority: "high",
      source: "Configuration",
    });
  }

  if (currentWebsiteId && !selectedPropertyId) {
    priorityActions.push({
      title: "Associer une propriété Google Analytics",
      description:
        "Le dashboard a besoin d'une propriété GA pour afficher le trafic, les pages vues et les pages populaires.",
      priority: "high",
      source: "Google Analytics",
    });
  }

  if (seoScore) {
    const scoreChecks = [
      {
        key: "score_global",
        label: "Score global",
        limit: 60,
        priority: "high",
        description:
          "Le score global est faible. Ouvrez les recommandations IA pour traiter les corrections les plus importantes.",
      },
      {
        key: "score_visibilite",
        label: "Visibilité",
        limit: 55,
        priority: "medium",
        description:
          "La visibilité peut progresser. Priorisez les requêtes proches de la première page et améliorez les titles/meta.",
      },
      {
        key: "score_contenu",
        label: "Contenu",
        limit: 60,
        priority: "medium",
        description:
          "Le contenu peut être renforcé avec des sections utiles, des mots-clés naturels et un meilleur maillage interne.",
      },
      {
        key: "score_trafic",
        label: "Trafic",
        limit: 45,
        priority: "medium",
        description:
          "Le trafic reste bas. Optimisez les pages déjà visibles et ajoutez des appels à l'action clairs.",
      },
    ];

    scoreChecks.forEach((check) => {
      const value = Number(seoScore[check.key]);
      if (!Number.isNaN(value) && value < check.limit) {
        priorityActions.push({
          title: `Améliorer ${check.label.toLowerCase()} (${Math.round(value)}/100)`,
          description: check.description,
          priority: check.priority,
          source: "Score SEO",
        });
      }
    });
  }

  const ctrOpportunity = seoData
    .filter((row) => Number(row.impressions) >= 50 && Number(row.ctr) < 0.03)
    .sort((a, b) => Number(b.impressions) - Number(a.impressions))[0];

  if (ctrOpportunity) {
    priorityActions.push({
      title: `Améliorer le CTR de "${ctrOpportunity.keyword}"`,
      description: `${ctrOpportunity.impressions} impressions avec un CTR de ${(
        Number(ctrOpportunity.ctr) * 100
      ).toFixed(1)}%. Travaillez le title et la meta description de la page ciblée.`,
      priority: "high",
      source: "Search Console",
    });
  }

  const rankingOpportunity = seoData
    .filter((row) => {
      const position = Number(row.position);
      return position > 8 && position <= 20 && Number(row.impressions) >= 30;
    })
    .sort((a, b) => Number(a.position) - Number(b.position))[0];

  if (rankingOpportunity) {
    priorityActions.push({
      title: `Faire progresser "${rankingOpportunity.keyword}"`,
      description: `Position moyenne ${Number(rankingOpportunity.position).toFixed(
        1
      )}. Ajoutez du contenu utile et des liens internes vers la page concernée.`,
      priority: "medium",
      source: "Search Console",
    });
  }

  if (validTopPages.length > 0) {
    const topPage = validTopPages[0];
    priorityActions.push({
      title: `Optimiser la page "${topPage.title}"`,
      description: `${topPage.views.toLocaleString()} vues. Cette page reçoit déjà du trafic : améliorez son contenu, son CTA et ses liens internes.`,
      priority: "medium",
      source: "Analytics",
    });
  }

  const seoQuickWins = seoData
    .map((row) => {
      const impressions = Number(row.impressions) || 0;
      const ctr = Number(row.ctr) || 0;
      const position = Number(row.position) || 0;
      let type = "";
      let action = "";
      let priority = "medium";

      if (impressions >= 50 && ctr < 0.03) {
        type = "CTR faible";
        action = "Réécrire le title et la meta description pour rendre le résultat plus cliquable.";
        priority = "high";
      } else if (position > 8 && position <= 20) {
        type = "Proche page 1";
        action = "Renforcer le contenu et ajouter des liens internes vers la page ciblée.";
      } else if (impressions >= 80 && Number(row.clicks) <= 2) {
        type = "Visibilité non convertie";
        action = "Clarifier l'intention de recherche et améliorer l'extrait affiché sur Google.";
      }

      if (!type) return null;

      return {
        keyword: row.keyword,
        impressions,
        ctr,
        position,
        clicks: Number(row.clicks) || 0,
        type,
        action,
        priority,
        score: impressions + Math.max(0, 20 - position) * 10,
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  const dedupedPriorityActions = [];
  const seenActionTitles = new Set();
  for (const action of priorityActions) {
    if (seenActionTitles.has(action.title)) continue;
    seenActionTitles.add(action.title);
    dedupedPriorityActions.push(action);
  }

  const priorityOrder = { high: 0, medium: 1, low: 2 };
  const visiblePriorityActions = dedupedPriorityActions
    .sort(
      (a, b) =>
        (priorityOrder[a.priority] ?? 9) - (priorityOrder[b.priority] ?? 9)
    )
    .slice(0, 3);

  const priorityBadgeConfig = {
    high: { label: "Priorité haute", color: "#dc2626", bg: "#fee2e2" },
    medium: { label: "Priorité moyenne", color: "#d97706", bg: "#fef3c7" },
    low: { label: "Priorité basse", color: "#059669", bg: "#d1fae5" },
  };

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
    disabledButton: {
      opacity: 0.65,
      cursor: "not-allowed",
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
    cardTrend: {
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      marginTop: "10px",
      padding: "5px 8px",
      borderRadius: "999px",
      fontSize: "12px",
      fontWeight: "700",
    },
    cardHint: {
      margin: "8px 0 0",
      color: "var(--text-secondary)",
      fontSize: "12px",
      lineHeight: "1.35",
    },
    headerRow: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: "16px",
      flexWrap: "wrap",
    },
    headerMeta: {
      margin: "6px 0 0",
      color: "var(--text-secondary)",
      fontSize: "13px",
    },
    refreshButton: {
      border: "none",
      padding: "11px 15px",
      borderRadius: "9px",
      background: "var(--accent)",
      color: "#fff",
      cursor: "pointer",
      fontWeight: "800",
    },
    setupGrid: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
      gap: "14px",
    },
    setupCard: {
      background: "var(--bg-primary)",
      border: "1px solid var(--border)",
      borderRadius: "12px",
      padding: "16px",
    },
    setupLabel: {
      margin: "0 0 10px",
      color: "var(--text-secondary)",
      fontSize: "13px",
      fontWeight: "700",
    },
    setupStatus: {
      display: "inline-flex",
      padding: "7px 10px",
      borderRadius: "999px",
      fontSize: "13px",
      fontWeight: "800",
    },
    setupDescription: {
      margin: "10px 0 0",
      color: "var(--text-secondary)",
      fontSize: "13px",
      lineHeight: "1.45",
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
    quickWinGrid: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
      gap: "14px",
      marginBottom: "18px",
    },
    quickWinCard: {
      background: "var(--bg-primary)",
      border: "1px solid var(--border)",
      borderRadius: "12px",
      padding: "15px",
    },
    quickWinKeyword: {
      margin: "10px 0 8px",
      color: "var(--text-primary)",
      fontSize: "15px",
      lineHeight: "1.35",
    },
    quickWinAction: {
      margin: 0,
      color: "var(--text-secondary)",
      fontSize: "13px",
      lineHeight: "1.45",
    },
    quickWinStats: {
      display: "flex",
      gap: "8px",
      flexWrap: "wrap",
      marginTop: "10px",
    },
    quickWinStat: {
      padding: "5px 8px",
      borderRadius: "7px",
      background: "var(--bg-secondary)",
      color: "var(--text-secondary)",
      fontSize: "12px",
      fontWeight: "700",
    },
    sectionIntro: {
      margin: "0 0 14px",
      color: "var(--text-secondary)",
      fontSize: "14px",
      lineHeight: "1.5",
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
    priorityHeader: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: "16px",
      flexWrap: "wrap",
      marginBottom: "16px",
    },
    prioritySubtitle: {
      margin: "6px 0 0",
      color: "var(--text-secondary)",
      fontSize: "14px",
      lineHeight: "1.5",
    },
    priorityGrid: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
      gap: "14px",
    },
    priorityCard: {
      background: "var(--bg-primary)",
      border: "1px solid var(--border)",
      borderRadius: "12px",
      padding: "16px",
      minHeight: "150px",
      display: "flex",
      flexDirection: "column",
      gap: "10px",
    },
    priorityMetaRow: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "8px",
      flexWrap: "wrap",
    },
    priorityBadge: {
      display: "inline-flex",
      alignItems: "center",
      padding: "6px 9px",
      borderRadius: "999px",
      fontSize: "12px",
      fontWeight: "700",
    },
    prioritySource: {
      color: "var(--text-secondary)",
      fontSize: "12px",
      fontWeight: "700",
    },
    priorityTitle: {
      margin: 0,
      color: "var(--text-primary)",
      fontSize: "16px",
      lineHeight: "1.35",
    },
    priorityDescription: {
      margin: 0,
      color: "var(--text-secondary)",
      fontSize: "14px",
      lineHeight: "1.55",
    },
    priorityLink: {
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "10px 14px",
      borderRadius: "8px",
      background: "var(--accent)",
      color: "#fff",
      textDecoration: "none",
      fontWeight: "700",
      fontSize: "14px",
    },

    spinner: {
      width: "18px",
      height: "18px",
      border: "3px solid rgba(255,255,255,0.4)",
      borderTop: "3px solid white",
      borderRadius: "50%",
      animation: "spin 0.8s linear infinite",
    },
    buttonContent: {
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: "10px",
    },
  };

  return (
    <div style={theme.page}>
      <style>
        {`
          @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
        `}
      </style>
      <div style={theme.container}>
        <div style={theme.dashboardCard}>
          <div style={styles.priorityHeader}>
            <div>
              <h3 style={{ color: "var(--text-primary)", margin: 0 }}>
                État de configuration
              </h3>
              <p style={styles.prioritySubtitle}>
                Vérifiez rapidement si le dashboard utilise vos données réelles.
              </p>
            </div>
            {googleConnected === false && (
              <button
                type="button"
                style={{
                  ...styles.priorityLink,
                  border: "none",
                  cursor: "pointer",
                }}
                onClick={connectGoogle}
              >
                Connecter Google
              </button>
            )}
          </div>

          <div style={styles.setupGrid}>
            {[
              {
                label: "Compte Google",
                ok: googleConnected === true,
                pending: googleConnected === null,
                status:
                  googleConnected === null
                    ? "Vérification..."
                    : googleConnected
                    ? "Connecté"
                    : "Non connecté",
                description:
                  "Nécessaire pour charger Analytics et Search Console.",
              },
              {
                label: "Propriétés Analytics",
                ok: properties.length > 0,
                pending: googleConnected === null,
                status:
                  properties.length > 0
                    ? `${properties.length} propriété(s)`
                    : "Aucune propriété",
                description:
                  "Une propriété GA doit être associée au site sélectionné.",
              },
              {
                label: "Site actif",
                ok: Boolean(currentWebsiteId),
                status: activeSite?.nom_site || "Aucun site sélectionné",
                description:
                  "Sélectionnez un site pour afficher les métriques et actions.",
              },
              {
                label: "Search Console",
                ok: seoData.length > 0 && !hasSimulatedSeoData,
                pending: seoData.length === 0,
                status:
                  seoData.length === 0
                    ? "Aucune donnée"
                    : hasSimulatedSeoData
                    ? "Données simulées"
                    : "Données réelles",
                description:
                  "Les clics, impressions, CTR et positions viennent de Search Console quand disponible.",
              },
            ].map((item) => {
              const statusStyle = item.pending
                ? { color: "#92400e", background: "#fef3c7" }
                : item.ok
                ? { color: "#065f46", background: "#d1fae5" }
                : { color: "#b91c1c", background: "#fee2e2" };

              return (
                <div key={item.label} style={styles.setupCard}>
                  <p style={styles.setupLabel}>{item.label}</p>
                  <span style={{ ...styles.setupStatus, ...statusStyle }}>
                    {item.status}
                  </span>
                  <p style={styles.setupDescription}>{item.description}</p>
                </div>
              );
            })}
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
            <button
              style={{
                ...theme.button,
                opacity: isAddingSite ? 0.8 : 1,
                cursor: isAddingSite ? "not-allowed" : "pointer",
              }}
              type="submit"
              disabled={isAddingSite}
            >
              <span style={styles.buttonContent}>
                {isAddingSite && <span style={styles.spinner}></span>}
                {isAddingSite ? "Ajout en cours..." : "Ajouter"}
              </span>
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

        <div style={theme.dashboardCard}>
          <div style={styles.priorityHeader}>
            <div>
              <h3 style={{ color: "var(--text-primary)", margin: 0 }}>
                Actions prioritaires
              </h3>
              <p style={styles.prioritySubtitle}>
                Les prochaines actions calculées depuis votre score, Analytics
                et Search Console.
              </p>
            </div>

            {currentWebsiteId && (
              <Link to="/ai-recommendations" style={styles.priorityLink}>
                Voir recommandations IA
              </Link>
            )}
          </div>

          {visiblePriorityActions.length === 0 && (
            <p style={styles.emptyText}>
              Aucune action prioritaire détectée pour le moment. Sélectionnez un
              site ou chargez vos données Google pour obtenir des suggestions.
            </p>
          )}

          {visiblePriorityActions.length > 0 && (
            <div style={styles.priorityGrid}>
              {visiblePriorityActions.map((action) => {
                const badge =
                  priorityBadgeConfig[action.priority] ||
                  priorityBadgeConfig.medium;

                return (
                  <div key={action.title} style={styles.priorityCard}>
                    <div style={styles.priorityMetaRow}>
                      <span
                        style={{
                          ...styles.priorityBadge,
                          color: badge.color,
                          background: badge.bg,
                        }}
                      >
                        {badge.label}
                      </span>
                      <span style={styles.prioritySource}>{action.source}</span>
                    </div>
                    <h4 style={styles.priorityTitle}>{action.title}</h4>
                    <p style={styles.priorityDescription}>
                      {action.description}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div style={styles.exportButtons}>
          <button
            style={{
              ...styles.exportBtnSEO,
              ...(exportingType ? styles.disabledButton : {}),
            }}
            onClick={exportSEOCSV}
            disabled={Boolean(exportingType)}
          >
            {exportingType === "seo" ? "Export SEO..." : "Exporter SEO (CSV)"}
          </button>
          <button
            style={{
              ...styles.exportBtnAnalytics,
              ...(exportingType ? styles.disabledButton : {}),
            }}
            onClick={exportAnalyticsCSV}
            disabled={Boolean(exportingType)}
          >
            {exportingType === "analytics"
              ? "Export Analytics..."
              : "Exporter Analytics (CSV)"}
          </button>
          <button
            style={{
              ...styles.exportBtnPDF,
              ...(exportingType ? styles.disabledButton : {}),
            }}
            onClick={exportFullPDF}
            disabled={Boolean(exportingType)}
          >
            {exportingType === "pdf"
              ? "Export PDF..."
              : "Exporter Rapport complet (PDF)"}
          </button>
        </div>

        <PeriodSelector
          onPeriodChange={handlePeriodChange}
          currentPeriod={currentPeriod}
        />

        <div style={styles.cards}>
          {[
            {
              label: "Utilisateurs",
              value: totalUsers,
              trend: usersTrend,
              hint: "Visiteurs actifs mesurés par Google Analytics.",
            },
            {
              label: "Sessions",
              value: totalSessions,
              trend: sessionsTrend,
              hint: "Visites ouvertes sur le site pendant la période.",
            },
            {
              label: "Pages vues",
              value: totalViews,
              trend: viewsTrend,
              hint: "Nombre total de pages consultées.",
            },
            {
              label: "Taux de rebond",
              value: avgBounceRate !== null ? `${avgBounceRate.toFixed(1)}%` : "N/A",
              trend: null,
              hint: "Part des sessions avec peu ou pas d'interaction.",
            },
            {
              label: "Trafic organique",
              value: organicUsers,
              trend: null,
              hint: "Utilisateurs provenant de la recherche naturelle.",
            },
          ].map(({ label, value, trend, hint }) => {
            const trendColor =
              trend === null
                ? null
                : trend >= 0
                ? { color: "#065f46", background: "#d1fae5" }
                : { color: "#b91c1c", background: "#fee2e2" };

            return (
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
              <p style={styles.cardHint}>{hint}</p>
              {trend !== null && (
                <span style={{ ...styles.cardTrend, ...trendColor }}>
                  {trend >= 0 ? "+" : ""}
                  {trend.toFixed(1)}% vs début période
                </span>
              )}
            </div>
            );
          })}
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
            <>
              {seoQuickWins.length > 0 && (
                <>
                  <p style={styles.sectionIntro}>
                    Requêtes à traiter en priorité selon les impressions, le CTR
                    et la position moyenne.
                  </p>
                  <div style={styles.quickWinGrid}>
                    {seoQuickWins.map((item) => {
                      const badge =
                        priorityBadgeConfig[item.priority] ||
                        priorityBadgeConfig.medium;

                      return (
                        <div key={`${item.keyword}-${item.type}`} style={styles.quickWinCard}>
                          <span
                            style={{
                              ...styles.priorityBadge,
                              color: badge.color,
                              background: badge.bg,
                            }}
                          >
                            {item.type}
                          </span>
                          <h4 style={styles.quickWinKeyword}>{item.keyword}</h4>
                          <p style={styles.quickWinAction}>{item.action}</p>
                          <div style={styles.quickWinStats}>
                            <span style={styles.quickWinStat}>
                              {item.impressions} impressions
                            </span>
                            <span style={styles.quickWinStat}>
                              {(item.ctr * 100).toFixed(1)}% CTR
                            </span>
                            <span style={styles.quickWinStat}>
                              Pos. {item.position.toFixed(1)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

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
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
