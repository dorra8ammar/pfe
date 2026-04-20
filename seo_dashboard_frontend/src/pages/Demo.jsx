import { Link } from "react-router-dom";
import { BarChart2, Search, Sparkles, FileDown, ArrowRight, CheckCircle2, TrendingUp } from "lucide-react";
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

// ─── DONNÉES FICTIVES ────────────────────────────────────────────────────────
const demoGaData = [
  { date: "01/04", users: 45, sessions: 62, views: 128 },
  { date: "02/04", users: 52, sessions: 71, views: 145 },
  { date: "03/04", users: 48, sessions: 65, views: 132 },
  { date: "04/04", users: 67, sessions: 89, views: 178 },
  { date: "05/04", users: 73, sessions: 94, views: 201 },
  { date: "06/04", users: 58, sessions: 76, views: 156 },
  { date: "07/04", users: 82, sessions: 105, views: 234 },
];

const demoSeoData = [
  { keyword: "seo optimisation", clicks: 45, impressions: 320, ctr: 0.14, position: 4.2 },
  { keyword: "référencement site", clicks: 32, impressions: 280, ctr: 0.11, position: 5.8 },
  { keyword: "google analytics", clicks: 28, impressions: 245, ctr: 0.11, position: 6.1 },
  { keyword: "search console", clicks: 22, impressions: 198, ctr: 0.11, position: 7.3 },
  { keyword: "mots-clés SEO", clicks: 18, impressions: 156, ctr: 0.12, position: 8.0 },
];

const features = [
  { icon: <BarChart2 size={18} />, label: "Visualiser votre trafic Google Analytics" },
  { icon: <Search size={18} />, label: "Analyser vos mots-clés Search Console" },
  { icon: <Sparkles size={18} />, label: "Obtenir des recommandations SEO par IA" },
  { icon: <FileDown size={18} />, label: "Exporter vos rapports en CSV et PDF" },
];

// ─── STYLES ──────────────────────────────────────────────────────────────────
const S = {
  page: {
    minHeight: "100vh",
    background: "var(--bg-primary)",
    paddingTop: "80px",
    fontFamily: "'Segoe UI', sans-serif",
  },
  banner: {
    background: "linear-gradient(90deg, #4f46e5, #7c3aed)",
    color: "#fff",
    padding: "11px 20px",
    textAlign: "center",
    fontSize: "13px",
    fontWeight: "500",
    letterSpacing: "0.3px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
  },
  container: {
    maxWidth: "1100px",
    margin: "0 auto",
    padding: "32px 24px 60px",
  },
  heroCard: {
    background: "var(--bg-secondary)",
    borderRadius: "20px",
    padding: "36px 40px",
    marginBottom: "24px",
    border: "1px solid var(--border)",
    display: "grid",
    gridTemplateColumns: "1fr auto",
    gap: "32px",
    alignItems: "center",
  },
  heroTitle: {
    fontSize: "26px",
    fontWeight: "700",
    color: "var(--text-primary)",
    marginBottom: "8px",
    lineHeight: "1.3",
  },
  heroAccent: {
    color: "#6366f1",
  },
  heroSub: {
    fontSize: "15px",
    color: "var(--text-secondary)",
    marginBottom: "24px",
    lineHeight: "1.6",
  },
  featureList: {
    listStyle: "none",
    padding: 0,
    margin: "0 0 28px",
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "10px",
  },
  featureItem: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    fontSize: "14px",
    color: "var(--text-secondary)",
  },
  featureIcon: {
    color: "#6366f1",
    flexShrink: 0,
  },
  ctaRow: {
    display: "flex",
    gap: "12px",
    flexWrap: "wrap",
  },
  ctaButton: {
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
    background: "#6366f1",
    color: "#fff",
    padding: "11px 24px",
    borderRadius: "10px",
    textDecoration: "none",
    fontWeight: "600",
    fontSize: "14px",
    transition: "opacity 0.2s",
  },
  secondaryButton: {
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
    background: "transparent",
    color: "#6366f1",
    padding: "11px 24px",
    borderRadius: "10px",
    textDecoration: "none",
    fontWeight: "600",
    fontSize: "14px",
    border: "1.5px solid #6366f1",
    transition: "all 0.2s",
  },
  statsRow: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
    gap: "12px",
    marginBottom: "24px",
  },
  statCard: {
    background: "var(--bg-secondary)",
    border: "1px solid var(--border)",
    borderRadius: "14px",
    padding: "20px 24px",
    textAlign: "center",
  },
  statValue: {
    fontSize: "28px",
    fontWeight: "700",
    color: "#6366f1",
    marginBottom: "4px",
  },
  statLabel: {
    fontSize: "13px",
    color: "var(--text-secondary)",
  },
  card: {
    background: "var(--bg-secondary)",
    borderRadius: "16px",
    padding: "28px 32px",
    marginBottom: "24px",
    border: "1px solid var(--border)",
  },
  cardTitle: {
    fontSize: "18px",
    fontWeight: "600",
    color: "var(--text-primary)",
    marginBottom: "20px",
    display: "flex",
    alignItems: "center",
    gap: "10px",
  },
  cardTitleIcon: {
    color: "#6366f1",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
  },
  th: {
    padding: "11px 14px",
    textAlign: "left",
    color: "var(--text-secondary)",
    fontSize: "12px",
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: "0.5px",
    borderBottom: "2px solid var(--border)",
  },
  td: {
    padding: "12px 14px",
    borderBottom: "1px solid var(--border)",
    color: "var(--text-primary)",
    fontSize: "14px",
  },
  positionBadge: (pos) => ({
    display: "inline-block",
    padding: "3px 10px",
    borderRadius: "20px",
    fontSize: "12px",
    fontWeight: "600",
    background: pos <= 5 ? "#d1fae5" : pos <= 10 ? "#fef3c7" : "#fee2e2",
    color: pos <= 5 ? "#065f46" : pos <= 10 ? "#92400e" : "#991b1b",
  }),
  ctaBottom: {
    background: "linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)",
    borderRadius: "20px",
    padding: "40px",
    textAlign: "center",
    color: "#fff",
    marginBottom: "24px",
  },
  ctaBottomTitle: {
    fontSize: "22px",
    fontWeight: "700",
    marginBottom: "10px",
  },
  ctaBottomSub: {
    fontSize: "15px",
    opacity: 0.85,
    marginBottom: "28px",
  },
  ctaWhiteButton: {
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
    background: "#fff",
    color: "#4f46e5",
    padding: "12px 28px",
    borderRadius: "10px",
    textDecoration: "none",
    fontWeight: "700",
    fontSize: "15px",
  },
};

// ─── COMPOSANT ───────────────────────────────────────────────────────────────
function Demo() {
  const totalUsers = demoGaData.reduce((s, d) => s + d.users, 0);
  const totalViews = demoGaData.reduce((s, d) => s + d.views, 0);
  const avgPosition = (demoSeoData.reduce((s, d) => s + d.position, 0) / demoSeoData.length).toFixed(1);

  return (
    <div style={S.page}>

      {/* Bannière */}
      <div style={S.banner}>
        <Sparkles size={14} />
        MODE DÉMO — Explorez toutes les fonctionnalités sans inscription
      </div>

      <div style={S.container}>

        {/* Hero */}
        <div style={S.heroCard}>
          <div>
            <h2 style={S.heroTitle}>
              Bienvenue dans la démo{" "}
              <span style={S.heroAccent}>SEOmind</span>
            </h2>
            <p style={S.heroSub}>
              Analysez votre trafic, suivez vos mots-clés et obtenez des recommandations
              SEO intelligentes — le tout depuis un seul tableau de bord.
            </p>
            <ul style={S.featureList}>
              {features.map(({ icon, label }) => (
                <li key={label} style={S.featureItem}>
                  <span style={S.featureIcon}>{icon}</span>
                  {label}
                </li>
              ))}
            </ul>
            <div style={S.ctaRow}>
              <Link to="/register" style={S.ctaButton}>
                Créer un compte
                <ArrowRight size={16} />
              </Link>
              <Link to="/login" style={S.secondaryButton}>
                Déjà un compte ?
              </Link>
            </div>
          </div>
          <div style={{ textAlign: "center" }}>
            <TrendingUp size={96} color="#6366f1" strokeWidth={1} opacity={0.15} />
          </div>
        </div>

        {/* KPI */}
        <div style={S.statsRow}>
          <div style={S.statCard}>
            <div style={S.statValue}>{totalUsers}</div>
            <div style={S.statLabel}>Utilisateurs (7 jours)</div>
          </div>
          <div style={S.statCard}>
            <div style={S.statValue}>{totalViews}</div>
            <div style={S.statLabel}>Pages vues (7 jours)</div>
          </div>
          <div style={S.statCard}>
            <div style={S.statValue}>{avgPosition}</div>
            <div style={S.statLabel}>Position moyenne Google</div>
          </div>
        </div>

        {/* Graphique trafic */}
        <div style={S.card}>
          <h3 style={S.cardTitle}>
            <span style={S.cardTitleIcon}><BarChart2 size={20} /></span>
            Évolution du trafic (exemple)
          </h3>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={demoGaData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <defs>
                {[
                  { id: "u", color: "#6366f1" },
                  { id: "s", color: "#10b981" },
                  { id: "v", color: "#f59e0b" },
                ].map(({ id, color }) => (
                  <linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={color} stopOpacity={0.25} />
                    <stop offset="95%" stopColor={color} stopOpacity={0} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="date" stroke="var(--text-secondary)" tick={{ fill: "var(--text-secondary)", fontSize: 12 }} />
              <YAxis stroke="var(--text-secondary)" tick={{ fill: "var(--text-secondary)", fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--bg-secondary)",
                  borderColor: "var(--border)",
                  borderRadius: "8px",
                  color: "var(--text-primary)",
                }}
                formatter={(value, name) => {
                  const labels = { users: "Utilisateurs", sessions: "Sessions", views: "Pages vues" };
                  return [value, labels[name] || name];
                }}
              />
              <Legend
                wrapperStyle={{ color: "var(--text-primary)", fontSize: "13px" }}
                formatter={(v) => ({ users: "Utilisateurs", sessions: "Sessions", views: "Pages vues" }[v] || v)}
              />
              <Area type="monotone" dataKey="users" stroke="#6366f1" strokeWidth={2} fill="url(#u)" dot={{ r: 3 }} />
              <Area type="monotone" dataKey="sessions" stroke="#10b981" strokeWidth={2} fill="url(#s)" dot={{ r: 3 }} />
              <Area type="monotone" dataKey="views" stroke="#f59e0b" strokeWidth={2} fill="url(#v)" dot={{ r: 3 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Tableau mots-clés */}
        <div style={S.card}>
          <h3 style={S.cardTitle}>
            <span style={S.cardTitleIcon}><Search size={20} /></span>
            Mots-clés SEO (exemple)
          </h3>
          <div style={{ overflowX: "auto" }}>
            <table style={S.table}>
              <thead>
                <tr>
                  {["Mot-clé", "Clics", "Impressions", "CTR", "Position"].map((h) => (
                    <th key={h} style={S.th}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {demoSeoData.map((row, i) => (
                  <tr key={i}>
                    <td style={{ ...S.td, fontWeight: "500" }}>{row.keyword}</td>
                    <td style={S.td}>{row.clicks}</td>
                    <td style={S.td}>{row.impressions}</td>
                    <td style={S.td}>{(row.ctr * 100).toFixed(1)}%</td>
                    <td style={S.td}>
                      <span style={S.positionBadge(row.position)}>{row.position}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* CTA bas de page */}
        <div style={S.ctaBottom}>
          <div style={S.ctaBottomTitle}>Prêt à analyser vos vraies données ?</div>
          <div style={S.ctaBottomSub}>
            Connectez Google Analytics et Search Console pour des recommandations personnalisées.
          </div>
          <Link to="/register" style={S.ctaWhiteButton}>
            <CheckCircle2 size={18} />
            Créer un compte gratuitement
          </Link>
        </div>

      </div>
    </div>
  );
}

export default Demo;