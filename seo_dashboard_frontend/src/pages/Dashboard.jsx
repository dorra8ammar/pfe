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
import SEORecommendations from "../components/SEORecommendations";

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

function Dashboard() {
  const [url, setUrl] = useState("");
  const [nomSite, setNomSite] = useState("");
  const [sites, setSites] = useState([]);
  const [currentWebsiteId, setCurrentWebsiteId] = useState(null);
  const [properties, setProperties] = useState([]);
  const [gaData, setGaData] = useState([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState("");
  const [selectedPropertyName, setSelectedPropertyName] = useState("");
  const [seoData, setSeoData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentPeriod, setCurrentPeriod] = useState("last30Days");
  const [currentSiteUrl, setCurrentSiteUrl] = useState("");
  const [topPages, setTopPages] = useState([]);
  const [organicUsers, setOrganicUsers] = useState(0);
  const [loadingTopPages, setLoadingTopPages] = useState(false);
  const [addSiteError, setAddSiteError] = useState("");
  const [showUsers, setShowUsers] = useState(true);
  const [showSessions, setShowSessions] = useState(true);
  const [showViews, setShowViews] = useState(true);

  const getAuthHeader = () => ({
    Authorization: `Bearer ${localStorage.getItem("access")}`,
  });

  const fetchSearchConsole = useCallback(async (siteUrl, startDate = null, endDate = null) => {
    if (!siteUrl) return;
    setLoading(true);
    try {
      let endpoint = `/search-console/data/?site_url=${encodeURIComponent(siteUrl)}`;
      if (startDate && endDate) endpoint += `&start_date=${startDate}&end_date=${endDate}`;
      const response = await api.get(endpoint, { headers: getAuthHeader() });
      setSeoData(response.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchGAData = useCallback(async (propertyId, startDate = null, endDate = null) => {
    setLoading(true);
    try {
      let endpoint = `/google-analytics/data/${propertyId}/`;
      if (startDate && endDate) endpoint += `?start_date=${startDate}&end_date=${endDate}`;
      const res = await api.get(endpoint, { headers: getAuthHeader() });
      setGaData(res.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchTopPages = useCallback(async (propertyId, startDate = null, endDate = null) => {
    setLoadingTopPages(true);
    try {
      let endpoint = `/top-pages/${propertyId}/`;
      if (startDate && endDate) endpoint += `?start_date=${startDate}&end_date=${endDate}`;
      const res = await api.get(endpoint, { headers: getAuthHeader() });
      setTopPages(res.data);
    } catch (error) {
      console.error(error);
      setTopPages([]);
    } finally {
      setLoadingTopPages(false);
    }
  }, []);

  const fetchOrganicTraffic = useCallback(async (propertyId, startDate = null, endDate = null) => {
    try {
      let endpoint = `/organic-traffic/${propertyId}/`;
      if (startDate && endDate) endpoint += `?start_date=${startDate}&end_date=${endDate}`;
      const res = await api.get(endpoint, { headers: getAuthHeader() });
      setOrganicUsers(res.data.organic_users);
    } catch (error) {
      console.error(error);
      setOrganicUsers(0);
    }
  }, []);

  const fetchSites = useCallback(async () => {
    try {
      const res = await api.get("/sites/", { headers: getAuthHeader() });
      setSites(res.data);
    } catch (error) {
      console.error(error);
    }
  }, []);

  const fetchProperties = async () => {
    try {
      const res = await api.get("/google-analytics/properties/", { headers: getAuthHeader() });
      setProperties(res.data);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    fetchSites();
  }, [fetchSites]);

  const handleAddSite = async (e) => {
    e.preventDefault();
    setAddSiteError("");
    if (!url || !nomSite || !selectedPropertyId) {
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
        { url, nom_site: nomSite, property_id: selectedPropertyId, property_name: selectedPropertyName },
        { headers: getAuthHeader() }
      );
      setUrl(""); setNomSite(""); setSelectedPropertyId(""); setSelectedPropertyName("");
      await fetchSites();
    } catch (error) {
      setAddSiteError(error.response?.data?.error || "Erreur lors de l'ajout du site.");
    }
  };

  const handleGoogleAnalyticsConnect = async () => {
    try {
      const res = await api.get("/google-analytics/login/", { headers: getAuthHeader() });
      window.location.href = res.data.auth_url;
    } catch (error) {
      console.error(error);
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
    if (currentSiteUrl) fetchSearchConsole(currentSiteUrl, startDate, endDate);
  };

  const handleSiteSelect = (site) => {
    setSelectedPropertyId(site.property_id);
    setSelectedPropertyName(site.property_name);
    setCurrentSiteUrl(site.url);
    setCurrentWebsiteId(site.id);
    fetchGAData(site.property_id);
    fetchSearchConsole(site.url);
    fetchTopPages(site.property_id);
    fetchOrganicTraffic(site.property_id);
  };

  const handleExport = async (endpoint, filename, mimeType = null) => {
    if (!currentWebsiteId) { alert("Sélectionnez d'abord un site"); return; }
    try {
      const response = await api.get(endpoint, { headers: getAuthHeader(), responseType: "blob" });
      const blob = mimeType ? new Blob([response.data], { type: mimeType }) : new Blob([response.data]);
      downloadBlob(blob, filename);
    } catch (error) {
      console.error(error);
      alert("Erreur lors de l'export : " + (error.response?.data?.error || error.message));
    }
  };

  const exportSEOCSV = () => handleExport(`/export/seo-csv/${currentWebsiteId}/`, `seo_report_${currentWebsiteId}.csv`);
  const exportAnalyticsCSV = () => handleExport(`/export/analytics-csv/${currentWebsiteId}/`, `analytics_report_${currentWebsiteId}.csv`);
  const exportFullPDF = () => handleExport(`/export/full-pdf/${currentWebsiteId}/`, `seo_full_report_${currentWebsiteId}.pdf`, "application/pdf");

  // ─── DONNÉES TRAITÉES ─────────────────────────────────────────────────────
  const formattedChartData = [...gaData]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((item) => ({
      ...item,
      date: `${item.date.slice(6, 8)}/${item.date.slice(4, 6)}`,
      users: Number(item.users),
      sessions: Number(item.sessions),
      views: Number(item.views),
    }));

  // Déduplication par titre + filtre + tri décroissant
  const seenTitles = new Set();
  const validTopPages = topPages
    .filter((page) => {
      if (!page.path || page.path === "/" || page.path.startsWith("/_")) return false;
      if (page.title?.includes("The land of fitness")) return false;
      if (seenTitles.has(page.title)) return false;
      seenTitles.add(page.title);
      return true;
    })
    .sort((a, b) => b.views - a.views);

  const totalUsers = gaData.reduce((sum, day) => sum + (Number(day.users) || 0), 0);
  const totalSessions = gaData.reduce((sum, day) => sum + (Number(day.sessions) || 0), 0);
  const totalViews = gaData.reduce((sum, day) => sum + (Number(day.views) || 0), 0);
  const bounceRateValues = gaData.map((item) => Number(item.bounceRate)).filter((r) => !isNaN(r) && r != null);
  const avgBounceRate = bounceRateValues.length > 0
    ? (bounceRateValues.reduce((a, b) => a + b, 0) / bounceRateValues.length) * 100
    : null;

  // ─── STYLES ────────────────────────────────────────────────────────────────
  const styles = {
    searchContainer: {
      background: "var(--bg-secondary)", padding: "20px", borderRadius: "12px",
      marginTop: "20px", border: "1px solid var(--border)", overflowX: "auto",
    },
    table: { width: "100%", borderCollapse: "collapse", minWidth: "500px" },
    th: {
      background: "var(--bg-secondary)", padding: "12px 14px", textAlign: "left",
      fontWeight: "600", fontSize: "12px", textTransform: "uppercase",
      letterSpacing: "0.5px", borderBottom: "2px solid var(--border)",
      color: "var(--text-secondary)",
    },
    td: {
      padding: "12px 14px", borderBottom: "1px solid var(--border)",
      textAlign: "left", color: "var(--text-primary)", fontSize: "14px",
    },
    siteButton: {
      marginLeft: "10px", padding: "5px 10px", background: "var(--bg-secondary)",
      border: "1px solid var(--border)", borderRadius: "6px",
      cursor: "pointer", color: "var(--text-primary)",
    },
    exportButtons: { display: "flex", gap: "10px", marginBottom: "20px", flexWrap: "wrap", justifyContent: "center" },
    exportBtnSEO: { background: "#10b981", color: "#fff", border: "none", padding: "10px 16px", borderRadius: "8px", cursor: "pointer", fontWeight: "bold" },
    exportBtnAnalytics: { background: "#3b82f6", color: "#fff", border: "none", padding: "10px 16px", borderRadius: "8px", cursor: "pointer", fontWeight: "bold" },
    exportBtnPDF: { background: "#ef4444", color: "#fff", border: "none", padding: "10px 16px", borderRadius: "8px", cursor: "pointer", fontWeight: "bold" },
    cards: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "20px", marginBottom: "20px" },
    cardStat: { background: "var(--bg-secondary)", padding: "20px", borderRadius: "12px", border: "1px solid var(--border)", textAlign: "center", color: "var(--text-primary)" },
    graphHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "15px" },
    filterGroup: { display: "flex", gap: "15px" },
    filterLabel: { display: "flex", alignItems: "center", gap: "5px", fontSize: "13px", cursor: "pointer", color: "var(--text-primary)" },
    miniStats: { display: "flex", justifyContent: "space-around", marginTop: "20px", padding: "15px", background: "var(--bg-primary)", borderRadius: "12px", flexWrap: "wrap", gap: "15px" },
    miniStatItem: { textAlign: "center" },
    miniStatValue: { fontSize: "20px", fontWeight: "bold" },
    miniStatLabel: { fontSize: "12px", color: "var(--text-secondary)" },
    errorText: { color: "#dc2626", fontSize: "13px", marginTop: "8px", background: "#fee2e2", padding: "8px 12px", borderRadius: "8px" },
    emptyText: { color: "var(--text-secondary)", fontSize: "14px" },
  };

  return (
    <div style={theme.page}>
      <div style={theme.container}>

        {/* HEADER */}
        <div style={theme.dashboardCard}>
          <h2 style={{ color: "var(--text-primary)" }}>
            Dashboard SEO<span style={{ color: "var(--accent)" }}>mind</span>
          </h2>
          <div style={theme.rowButtons}>
            <button style={theme.secondaryButton} onClick={handleGoogleAnalyticsConnect}>Connecter Google Analytics</button>
            <button style={theme.secondaryButton} onClick={fetchProperties}>Charger propriétés</button>
          </div>
        </div>

        {/* ADD SITE */}
        <div style={theme.dashboardCard}>
          <h3 style={{ color: "var(--text-primary)" }}>Ajouter un site</h3>
          <form onSubmit={handleAddSite}>
            <input style={theme.input} placeholder="URL du site *" value={url} onChange={(e) => setUrl(e.target.value)} />
            <input style={theme.input} placeholder="Nom du site *" value={nomSite} onChange={(e) => setNomSite(e.target.value)} />
            <select style={theme.select} value={selectedPropertyId} onChange={handlePropertyChange}>
              <option value="">Choisir propriété GA *</option>
              {properties.map((p) => (
                <option key={p.property_id} value={p.property_id}>{p.display_name}</option>
              ))}
            </select>
            {addSiteError && <div style={styles.errorText}>{addSiteError}</div>}
            <button style={theme.button} type="submit">Ajouter</button>
          </form>
        </div>

        {/* SITES */}
        <div style={theme.dashboardCard}>
          <h3 style={{ color: "var(--text-primary)" }}>Sites</h3>
          {sites.length === 0 && <p style={styles.emptyText}>Aucun site ajouté pour l'instant.</p>}
          {sites.map((site) => (
            <div key={site.id} style={theme.siteItem}>
              <strong style={{ color: "var(--text-primary)" }}>{site.nom_site}</strong>
              <span style={{ color: "var(--text-secondary)" }}> — {site.url}</span>
              <button
                style={{ ...styles.siteButton, ...(currentWebsiteId === site.id ? { background: "var(--accent)", color: "#fff", borderColor: "var(--accent)" } : {}) }}
                onClick={() => handleSiteSelect(site)}
              >
                {currentWebsiteId === site.id ? "Sélectionné" : "Sélectionner"}
              </button>
            </div>
          ))}
        </div>

        {/* EXPORT */}
        <div style={styles.exportButtons}>
          <button style={styles.exportBtnSEO} onClick={exportSEOCSV}>Exporter SEO (CSV)</button>
          <button style={styles.exportBtnAnalytics} onClick={exportAnalyticsCSV}>Exporter Analytics (CSV)</button>
          <button style={styles.exportBtnPDF} onClick={exportFullPDF}>Exporter Rapport complet (PDF)</button>
        </div>

        {/* PÉRIODE */}
        <PeriodSelector onPeriodChange={handlePeriodChange} currentPeriod={currentPeriod} />

        {/* KPI CARDS */}
        <div style={styles.cards}>
          {[
            { label: "Utilisateurs", value: totalUsers },
            { label: "Sessions", value: totalSessions },
            { label: "Pages vues", value: totalViews },
            { label: "Taux de rebond", value: avgBounceRate !== null ? `${avgBounceRate.toFixed(1)}%` : "N/A" },
            { label: "Trafic organique", value: organicUsers },
          ].map(({ label, value }) => (
            <div key={label} style={styles.cardStat}>
              <h4 style={{ margin: "0 0 8px", fontSize: "13px", color: "var(--text-secondary)" }}>{label}</h4>
              <p style={{ margin: 0, fontSize: "22px", fontWeight: "bold" }}>{value}</p>
            </div>
          ))}
        </div>

        {/* GRAPHIQUE TRAFIC */}
        <div style={theme.dashboardCard}>
          <div style={styles.graphHeader}>
            <h3 style={{ color: "var(--text-primary)", margin: 0 }}>Évolution du trafic</h3>
            <div style={styles.filterGroup}>
              {[
                { key: "u", state: showUsers, setter: setShowUsers, color: "#6366f1", label: "Utilisateurs" },
                { key: "s", state: showSessions, setter: setShowSessions, color: "#10b981", label: "Sessions" },
                { key: "v", state: showViews, setter: setShowViews, color: "#f59e0b", label: "Pages vues" },
              ].map(({ key, state, setter, color, label }) => (
                <label key={key} style={styles.filterLabel}>
                  <input type="checkbox" checked={state} onChange={() => setter(!state)} />
                  <span style={{ color }}>{label}</span>
                </label>
              ))}
            </div>
          </div>

          {loading && <p style={styles.emptyText}>Chargement des données...</p>}
          {!loading && formattedChartData.length === 0 && (
            <p style={styles.emptyText}>Aucune donnée disponible pour cette période.</p>
          )}
          {!loading && formattedChartData.length > 0 && (
            <>
              <ResponsiveContainer width="100%" height={350}>
                <AreaChart data={formattedChartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                  <defs>
                    {[{ id: "colorUsers", color: "#6366f1" }, { id: "colorSessions", color: "#10b981" }, { id: "colorViews", color: "#f59e0b" }].map(({ id, color }) => (
                      <linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={color} stopOpacity={0.3} />
                        <stop offset="95%" stopColor={color} stopOpacity={0} />
                      </linearGradient>
                    ))}
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="date" stroke="var(--text-secondary)" tick={{ fill: "var(--text-secondary)" }} />
                  <YAxis stroke="var(--text-secondary)" tick={{ fill: "var(--text-secondary)" }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "var(--bg-secondary)", borderColor: "var(--border)", color: "var(--text-primary)", borderRadius: "8px", padding: "10px" }}
                    formatter={(value, name) => {
                      const names = { users: "Utilisateurs", sessions: "Sessions", views: "Pages vues" };
                      return [`${value}`, names[name] || name];
                    }}
                  />
                  <Legend wrapperStyle={{ color: "var(--text-primary)" }}
                    formatter={(v) => ({ users: "Utilisateurs", sessions: "Sessions", views: "Pages vues" }[v] || v)} />
                  {showUsers && <Area type="monotone" dataKey="users" stroke="#6366f1" strokeWidth={2} fill="url(#colorUsers)" dot={{ r: 3, fill: "#6366f1" }} activeDot={{ r: 5 }} />}
                  {showSessions && <Area type="monotone" dataKey="sessions" stroke="#10b981" strokeWidth={2} fill="url(#colorSessions)" dot={{ r: 3, fill: "#10b981" }} activeDot={{ r: 5 }} />}
                  {showViews && <Area type="monotone" dataKey="views" stroke="#f59e0b" strokeWidth={2} fill="url(#colorViews)" dot={{ r: 3, fill: "#f59e0b" }} activeDot={{ r: 5 }} />}
                </AreaChart>
              </ResponsiveContainer>
              <div style={styles.miniStats}>
                {[{ color: "#6366f1", key: "users", label: "Total Utilisateurs" }, { color: "#10b981", key: "sessions", label: "Total Sessions" }, { color: "#f59e0b", key: "views", label: "Total Pages vues" }].map(({ color, key, label }) => (
                  <div key={key} style={styles.miniStatItem}>
                    <div style={{ ...styles.miniStatValue, color }}>{formattedChartData.reduce((sum, d) => sum + (d[key] || 0), 0)}</div>
                    <div style={styles.miniStatLabel}>{label}</div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* TOP PAGES */}
        <div style={theme.dashboardCard}>
          <h3 style={{ color: "var(--text-primary)", marginTop: 0, marginBottom: "20px" }}>
            Pages les plus consultées
          </h3>

          {loadingTopPages && <p style={styles.emptyText}>Chargement des pages...</p>}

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
                    <th style={{ ...styles.th, textAlign: "right", whiteSpace: "nowrap" }}>Vues</th>
                    <th style={{ ...styles.th, width: "200px" }}>Popularité</th>
                  </tr>
                </thead>
                <tbody>
                  {validTopPages.slice(0, 8).map((page, index) => {
                    const maxViews = validTopPages[0]?.views || 1;
                    const barWidth = Math.round((page.views / maxViews) * 100);
                    const barColor = barWidth > 66 ? "#10b981" : barWidth > 33 ? "#6366f1" : "#f59e0b";
                    return (
                      <tr key={index}>
                        <td style={{ ...styles.td, maxWidth: "220px" }}>
                          <span title={page.title} style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: "500" }}>
                            {page.title}
                          </span>
                        </td>
                        <td style={styles.td}>
                          <span style={{ fontSize: "12px", color: "var(--text-secondary)", fontFamily: "monospace" }}>
                            {page.path}
                          </span>
                        </td>
                        <td style={{ ...styles.td, textAlign: "right", fontWeight: "600", color: "#6366f1", whiteSpace: "nowrap" }}>
                          {page.views.toLocaleString()}
                        </td>
                        <td style={styles.td}>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <div style={{ flex: 1, background: "var(--bg-primary)", borderRadius: "4px", height: "8px", overflow: "hidden" }}>
                              <div style={{ height: "100%", width: `${barWidth}%`, background: barColor, borderRadius: "4px", transition: "width 0.4s ease" }} />
                            </div>
                            <span style={{ fontSize: "11px", color: "var(--text-secondary)", minWidth: "32px" }}>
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

        {/* SEO TABLE */}
        <div style={styles.searchContainer}>
          <h3 style={{ color: "var(--text-primary)", marginTop: 0 }}>Search Console — Mots-clés</h3>
          {loading && <p style={styles.emptyText}>Chargement des données SEO...</p>}
          {!loading && seoData.length === 0 && <p style={styles.emptyText}>Aucune donnée SEO disponible pour cette période.</p>}
          {!loading && seoData.length > 0 && (
            <table style={styles.table}>
              <colgroup>
                <col style={{ width: "40%" }} /><col style={{ width: "15%" }} />
                <col style={{ width: "15%" }} /><col style={{ width: "15%" }} />
                <col style={{ width: "15%" }} />
              </colgroup>
              <thead>
                <tr>{["Mot-clé", "Clics", "Impressions", "CTR", "Position"].map((h) => <th key={h} style={styles.th}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {seoData.map((row, i) => (
                  <tr key={i}>
                    <td style={styles.td}>{row.keyword}</td>
                    <td style={styles.td}>{row.clicks}</td>
                    <td style={styles.td}>{row.impressions}</td>
                    <td style={styles.td}>{(row.ctr * 100).toFixed(2)}%</td>
                    <td style={styles.td}>{row.position.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* RECOMMANDATIONS SEO */}
        {currentWebsiteId && (
          <SEORecommendations websiteId={currentWebsiteId} token={localStorage.getItem("access")} />
        )}

      </div>
    </div>
  );
}

export default Dashboard;
