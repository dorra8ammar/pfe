import { useCallback, useEffect, useRef, useState } from "react";
import api from "../services/api";
import toast from "react-hot-toast";

const GITHUB_CONNECTED_MESSAGE = "SEOMIND_GITHUB_CONNECTED";
const GITHUB_CONNECTED_STORAGE_KEY = "seomind_github_connected_at";
const GITHUB_CONNECTED_TOAST_ID = "github-connected-success";
const GITHUB_REPOS_LOADED_TOAST_ID = "github-repos-loaded";
const GITHUB_REPOS_ERROR_TOAST_ID = "github-repos-error";

const priorityConfig = {
  high: { label: "Priorité haute", color: "#dc2626", bg: "#fee2e2" },
  medium: { label: "Priorité moyenne", color: "#d97706", bg: "#fef3c7" },
  low: { label: "Priorité basse", color: "#059669", bg: "#d1fae5" },
};

const impactLabels = {
  high: "Impact élevé",
  medium: "Impact moyen",
  low: "Impact faible",
};

const difficultyLabels = {
  easy: "Facile",
  medium: "Moyen",
  hard: "Difficile",
};

const sortByPriority = (items) => {
  const order = { high: 0, medium: 1, low: 2 };
  return [...items].sort(
    (a, b) => (order[a.priority] ?? 99) - (order[b.priority] ?? 99)
  );
};

const AI_PAGE_CACHE_KEY = "ai_recommendations_page_cache";
const CACHE_TTL = 15 * 60 * 1000;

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

const isRealCode = (text) => {
  if (!text) return false;
  const clean = text.trim().toLowerCase();

  if (!clean) return false;
  if (clean.startsWith("<!--") && clean.endsWith("-->")) return false;
  if (clean.includes("correction seo proposée")) return false;
  if (clean.includes("optimisation recommandée")) return false;
  if (clean.includes("amélioration seo suggérée")) return false;
  if (clean.includes("aucune correction")) return false;

  return true;
};

const isAutoFixEligible = (recommendation) => {
  const category = recommendation.category;
  const text = `${recommendation.title || ""} ${
    recommendation.message || recommendation.description || ""
  }`.toLowerCase();

  if (["traffic", "seo", "global", "benchmark", "performance"].includes(category)) {
    return false;
  }

  if (["title", "meta", "structure", "content", "semantic", "technical"].includes(category)) {
    return true;
  }

  return [
    "titre",
    "title",
    "meta",
    "h1",
    "image",
    "contenu",
    "liens internes",
    "temps de réponse",
    "pertinence sémantique",
    "termes connexes",
  ].some((keyword) => text.includes(keyword));
};

const hasUsefulGeneratedMessage = (message) => {
  if (!message) return false;

  const normalized = message.trim().toLowerCase();
  return ![
    "suggestion seo générée",
    "cette recommandation nécessite une amélioration manuelle.",
  ].includes(normalized);
};

function SEORecommendations({ websiteId, token }) {
  const initialCache = readAiPageCache();
  const initialRecommendations =
    initialCache &&
    String(initialCache.websiteId) === String(websiteId) &&
    Array.isArray(initialCache.recommendations) &&
    Date.now() - (initialCache.recommendationsUpdatedAt || 0) < CACHE_TTL
      ? initialCache.recommendations
      : [];

  const [recommendations, setRecommendations] = useState(initialRecommendations);
  const [loading, setLoading] = useState(false);
  const [loadingFixId, setLoadingFixId] = useState(null);

  const [showGithubPanel, setShowGithubPanel] = useState(null);
  const [repos, setRepos] = useState([]);
  const [branches, setBranches] = useState([]);
  const [selectedRepo, setSelectedRepo] = useState("");
  const [selectedBranch, setSelectedBranch] = useState("");
  const [filePath, setFilePath] = useState("");
  const [connectingGithub, setConnectingGithub] = useState(false);
  const [loadingGithub, setLoadingGithub] = useState(false);
  const githubConnectionHandledRef = useRef(false);
  const loadingReposRef = useRef(false);

  const authHeaders = {
    Authorization: `Bearer ${token || localStorage.getItem("access")}`,
  };

  const generateFix = async (recommendation) => {
    const res = await api.post(
      `/auto-fix/${websiteId}/`,
      { recommendation },
      { headers: authHeaders }
    );

    const generatedFix = res.data.correction_code || "";
    const backendVariants = Array.isArray(res.data.correction_variants)
      ? res.data.correction_variants
      : [];
    const generatedVariants = [generatedFix, ...backendVariants].filter(
      (variant, variantIndex, variants) =>
        variant && variants.indexOf(variant) === variantIndex
    );
    const realVariants = generatedVariants.filter(isRealCode);
    const backendNeedsFix = res.data.needs_fix ?? true;
    const selectedFix = realVariants[0] || generatedFix;

    return {
      ...recommendation,
      generated_fix: selectedFix,
      generated_variants: realVariants.length ? realVariants : generatedVariants,
      selected_variant_index: 0,
      generated_message: res.data.message || "",
      needs_fix: backendNeedsFix && realVariants.length > 0,
      target_file: res.data.target_file,
    };
  };

  const fetchRecommendations = async () => {
    if (!websiteId) return;

    const cached = readAiPageCache();
    if (
      cached &&
      String(cached.websiteId) === String(websiteId) &&
      Array.isArray(cached.recommendations) &&
      Date.now() - (cached.recommendationsUpdatedAt || 0) < CACHE_TTL
    ) {
      setRecommendations(cached.recommendations);
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      const res = await api.get(`/recommendations/${websiteId}/?fast=1`, {
        headers: authHeaders,
      });

      const data = Array.isArray(res.data) ? sortByPriority(res.data) : [];
      const generateFixesImmediately =
        new URLSearchParams(window.location.search).get("autoFix") === "1";

      if (!generateFixesImmediately) {
        const dataWithoutFixes = data.map((rec) => ({
          ...rec,
          generated_fix: rec.generated_fix || "",
          generated_variants: Array.isArray(rec.generated_variants)
            ? rec.generated_variants
            : [],
          selected_variant_index: rec.selected_variant_index || 0,
          generated_message: rec.generated_message || "",
          needs_fix: rec.needs_fix ?? null,
        }));

        setRecommendations(dataWithoutFixes);
        writeAiPageCache(websiteId, {
          recommendations: dataWithoutFixes,
          recommendationsUpdatedAt: Date.now(),
        });
      } else {

      const dataWithFixes = await Promise.all(
        data.map(async (rec) => {
          try {
            return await generateFix(rec);
          } catch (error) {
            console.error("Erreur génération correction:", error);
            return {
              ...rec,
              generated_fix: "",
              generated_message:
                "Cette recommandation nécessite une amélioration manuelle.",
              needs_fix: false,
            };
          }
        })
      );

      setRecommendations(sortByPriority(dataWithFixes));
      writeAiPageCache(websiteId, {
        recommendations: sortByPriority(dataWithFixes),
        recommendationsUpdatedAt: Date.now(),
      });
      }
    } catch (error) {
      console.error(error);
      toast.error("Erreur lors du chargement des recommandations");
      setRecommendations([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecommendations();
  }, [websiteId]);

  useEffect(() => {
  const savedPanel = localStorage.getItem("github_panel_open");
  const savedRepo = localStorage.getItem("github_selected_repo");
  const savedBranch = localStorage.getItem("github_selected_branch");

  if (savedPanel !== null) {
    setShowGithubPanel(Number(savedPanel));
  }

  if (savedRepo) {
    setSelectedRepo(savedRepo);
  }

  if (savedBranch) {
    setSelectedBranch(savedBranch);
  }

  localStorage.removeItem("github_panel_open");
  localStorage.removeItem("github_selected_repo");
  localStorage.removeItem("github_selected_branch");
}, []);

  const handleRegenerate = async (recommendation, index) => {
    setLoadingFixId(index);

    try {
      const fixed = await generateFix(recommendation);
      const currentFix = recommendations[index]?.generated_fix || "";
      const nextVariant =
        fixed.generated_variants?.find((variant) => variant !== currentFix) ||
        fixed.generated_fix;
      const nextSelectedIndex = Math.max(
        0,
        fixed.generated_variants?.findIndex((variant) => variant === nextVariant) ?? 0
      );
      const updated = [...recommendations];
      updated[index] = {
        ...fixed,
        generated_fix: nextVariant,
        selected_variant_index: nextSelectedIndex,
      };
      const sorted = sortByPriority(updated);

      setRecommendations(sorted);
      writeAiPageCache(websiteId, {
        recommendations: sorted,
        recommendationsUpdatedAt: Date.now(),
      });
      toast.success("Correction IA régénérée");
    } catch (error) {
      console.error(error);
      toast.error("Erreur lors de la régénération");
    } finally {
      setLoadingFixId(null);
    }
  };

  const handleCopy = async (text) => {
    if (!isRealCode(text)) {
      toast.error("Aucun vrai code à copier");
      return;
    }

    try {
      await navigator.clipboard.writeText(text);
      toast.success("Code copié");
    } catch (error) {
      console.error(error);
      toast.error("Impossible de copier");
    }
  };
const connectGithub = async () => {
  let popup = null;

  try {
    setConnectingGithub(true);
    githubConnectionHandledRef.current = false;
    toast.dismiss(GITHUB_CONNECTED_TOAST_ID);
    toast.dismiss(GITHUB_REPOS_LOADED_TOAST_ID);

    popup = window.open(
      "",
      "seomind_github_oauth",
      "width=640,height=760,left=120,top=80"
    );

    if (!popup) {
      setConnectingGithub(false);
      toast.error("Autorisez la fenêtre GitHub pour continuer la connexion.");
      return;
    }

    localStorage.setItem("github_panel_open", showGithubPanel);
    localStorage.setItem("github_selected_repo", selectedRepo);
    localStorage.setItem("github_selected_branch", selectedBranch);

    writeAiPageCache(websiteId, {
      recommendations,
      recommendationsUpdatedAt: Date.now(),
    });

    const res = await api.get(
      `/github/login/?next=${encodeURIComponent(
        "/github-connected"
      )}`,
      { headers: authHeaders }
    );

    popup.location.href = res.data.auth_url;
    popup.focus();

    const popupWatcher = window.setInterval(() => {
      if (popup.closed) {
        window.clearInterval(popupWatcher);
        setConnectingGithub(false);
      }
    }, 500);
  } catch (error) {
    if (popup && !popup.closed) {
      popup.close();
    }
    setConnectingGithub(false);
    console.error(error);
    toast.error("Erreur connexion GitHub");
  }
};

  const loadRepos = useCallback(async () => {
    if (loadingReposRef.current) return;

    loadingReposRef.current = true;

    try {
      const res = await api.get("/github/repos/", {
        headers: {
          Authorization: `Bearer ${token || localStorage.getItem("access")}`,
        },
      });
      setRepos(res.data || []);
      toast.success("Dépôts chargés", { id: GITHUB_REPOS_LOADED_TOAST_ID });
    } catch (error) {
      console.error(error);
      toast.error("Connecte GitHub d'abord", { id: GITHUB_REPOS_ERROR_TOAST_ID });
    } finally {
      loadingReposRef.current = false;
    }
  }, [token]);

  useEffect(() => {
    const finishGithubConnection = () => {
      if (githubConnectionHandledRef.current) return;

      githubConnectionHandledRef.current = true;
      setConnectingGithub(false);
      toast.success("GitHub connecté avec succès", {
        id: GITHUB_CONNECTED_TOAST_ID,
      });
      loadRepos();
    };

    const handleGithubConnected = (event) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type !== GITHUB_CONNECTED_MESSAGE) return;

      finishGithubConnection();
    };

    const handleGithubStorage = (event) => {
      if (event.key !== GITHUB_CONNECTED_STORAGE_KEY) return;

      finishGithubConnection();
    };

    window.addEventListener("message", handleGithubConnected);
    window.addEventListener("storage", handleGithubStorage);

    return () => {
      window.removeEventListener("message", handleGithubConnected);
      window.removeEventListener("storage", handleGithubStorage);
    };
  }, [loadRepos]);

  const loadBranches = async (fullName) => {
    setSelectedRepo(fullName);
    setSelectedBranch("");
    setBranches([]);
    setFilePath("");

    const repo = repos.find((r) => r.full_name === fullName);
    if (!repo) return;

    try {
      const res = await api.get(`/github/branches/${repo.owner}/${repo.name}/`, {
        headers: authHeaders,
      });

      setBranches(res.data || []);
      setSelectedBranch(repo.default_branch);
    } catch (error) {
      console.error(error);
      toast.error("Impossible de charger les branches");
    }
  };

  const getAutomaticFilePath = async (repo) => {
    if (filePath.trim()) {
      return filePath.trim();
    }

    const res = await api.get(
      `/github/candidate-files/${repo.owner}/${repo.name}/?branch=${encodeURIComponent(selectedBranch)}`,
      { headers: authHeaders }
    );
    const files = res.data || [];
    const targetPath = files[0]?.path || "";

    setFilePath(targetPath);

    return targetPath;
  };

  const applyOnGithub = async (recommendation) => {
    const repo = repos.find((r) => r.full_name === selectedRepo);

    if (!repo || !selectedBranch || !recommendation.generated_fix) {
      toast.error("Choisis un dépôt et une branche");
      return;
    }

    setLoadingGithub(true);

    try {
      const targetFilePath = await getAutomaticFilePath(repo);

      if (!targetFilePath) {
        toast.error("Aucun fichier SEO trouvé automatiquement dans ce dépôt");
        return;
      }

      const res = await api.post(
        "/github/create-branch-pr/",
        {
          owner: repo.owner,
          repo: repo.name,
          base_branch: selectedBranch,
          file_path: targetFilePath,
          recommendation,
          generated_fix: recommendation.generated_fix,
        },
        { headers: authHeaders }
      );

      toast.success("Branche créée et Pull Request ouverte");

      if (res.data.pull_request_url) {
        window.open(res.data.pull_request_url, "_blank");
      }
    } catch (error) {
      console.error(error);
      toast.error("Erreur création Pull Request");
    } finally {
      setLoadingGithub(false);
    }
  };

  const styles = {
    wrapper: {
      display: "flex",
      flexDirection: "column",
      gap: "24px",
      marginTop: "20px",
    },
    card: {
      background: "var(--bg-secondary)",
      borderRadius: "18px",
      padding: "24px",
      borderLeft: "5px solid var(--accent)",
      boxShadow: "0 4px 18px rgba(0,0,0,0.05)",
    },
    titleRow: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "flex-start",
      gap: "12px",
      marginBottom: "12px",
      flexWrap: "wrap",
    },
    title: {
      margin: 0,
      color: "var(--text-primary)",
      fontSize: "22px",
      fontWeight: "800",
    },
    description: {
      margin: "0 0 18px",
      color: "var(--text-secondary)",
      fontSize: "16px",
      lineHeight: "1.6",
    },
    badge: {
      padding: "8px 16px",
      borderRadius: "999px",
      fontSize: "14px",
      fontWeight: "800",
      whiteSpace: "nowrap",
    },
    insightRow: {
      display: "flex",
      gap: "8px",
      flexWrap: "wrap",
      margin: "0 0 16px",
    },
    insightChip: {
      padding: "7px 10px",
      borderRadius: "8px",
      background: "var(--bg-primary)",
      color: "var(--text-secondary)",
      border: "1px solid var(--border)",
      fontSize: "12px",
      fontWeight: "700",
    },
    actionList: {
      margin: "0 0 18px",
      padding: "12px 16px 12px 28px",
      borderRadius: "10px",
      background: "var(--bg-primary)",
      color: "var(--text-primary)",
      border: "1px solid var(--border)",
      fontSize: "14px",
      lineHeight: "1.6",
    },
    fixBox: {
      border: "1px solid var(--border)",
      borderRadius: "12px",
      overflow: "hidden",
      marginTop: "12px",
      background: "#fff",
    },
    fixHeader: {
      padding: "12px 16px",
      background: "#f8fafc",
      color: "#64748b",
      fontSize: "15px",
      borderBottom: "1px solid #e5e7eb",
    },
    code: {
      margin: 0,
      padding: "16px",
      background: "#fff",
      color: "#111827",
      fontFamily: "monospace",
      fontSize: "14px",
      whiteSpace: "pre-wrap",
      wordBreak: "break-word",
      overflowX: "auto",
    },
    actionRow: {
      display: "grid",
      gridTemplateColumns: "repeat(3, 1fr)",
    },
    btn: {
      border: "none",
      padding: "14px 16px",
      cursor: "pointer",
      color: "#fff",
      fontWeight: "800",
      fontSize: "15px",
      background: "linear-gradient(90deg, #6366f1, #8b5cf6)",
    },
    githubBox: {
      marginTop: "16px",
      padding: "16px",
      borderRadius: "14px",
      border: "1px solid var(--border)",
      background: "var(--bg-primary)",
    },
    input: {
      width: "100%",
      padding: "12px",
      borderRadius: "10px",
      border: "1px solid var(--border)",
      marginBottom: "10px",
      boxSizing: "border-box",
    },
    githubActions: {
      display: "flex",
      gap: "8px",
      flexWrap: "wrap",
      marginBottom: "10px",
    },
    githubLoading: {
      margin: "4px 0 12px",
      color: "var(--text-secondary)",
      fontSize: "14px",
      fontWeight: "700",
    },
    noFixBox: {
      marginTop: "12px",
      padding: "14px 16px",
      borderRadius: "12px",
      background: "#ecfdf5",
      color: "#065f46",
      border: "1px solid #a7f3d0",
      fontSize: "15px",
      fontWeight: "700",
      lineHeight: "1.6",
    },
    emptyState: {
      background: "var(--bg-secondary)",
      borderRadius: "16px",
      padding: "24px",
      color: "var(--text-secondary)",
    },
  };

  if (!websiteId) return null;

  if (loading) {
    return (
      <div style={styles.emptyState}>
        Génération des recommandations IA en cours...
      </div>
    );
  }

  if (!recommendations.length) {
    return (
      <div style={styles.emptyState}>
        Aucune recommandation disponible pour ce site.
      </div>
    );
  }

  return (
    <div style={styles.wrapper}>
      {recommendations.map((rec, index) => {
        const priority = priorityConfig[rec.priority] || priorityConfig.medium;
        const generatedFix = rec.generated_fix || "";
        const showCodeBlock = rec.needs_fix === true && isRealCode(generatedFix);
        const hasFixResult =
          (rec.needs_fix !== null && rec.needs_fix !== undefined) ||
          Boolean(rec.generated_message) ||
          Boolean(generatedFix);
        const isGeneratingFix = loadingFixId === index;
        const canGenerateFix = isAutoFixEligible(rec);
        const shouldShowNoFixMessage =
          canGenerateFix &&
          !showCodeBlock &&
          hasFixResult &&
          hasUsefulGeneratedMessage(rec.generated_message);
        const canCreateGithubPr = Boolean(
          selectedRepo && selectedBranch
        );

        return (
          <div
            key={`${rec.title}-${index}`}
            style={{ ...styles.card, borderLeftColor: priority.color }}
          >
            <div style={styles.titleRow}>
              <h3 style={styles.title}>{rec.title}</h3>

              <span
                style={{
                  ...styles.badge,
                  color: priority.color,
                  background: priority.bg,
                }}
              >
                {priority.label}
              </span>
            </div>

            <p style={{ ...styles.description, whiteSpace: "pre-line" }}>
              {rec.message || rec.description}
            </p>

            <div style={styles.insightRow}>
              {rec.impact && (
                <span style={styles.insightChip}>
                  {impactLabels[rec.impact] || rec.impact}
                </span>
              )}
              {rec.difficulty && (
                <span style={styles.insightChip}>
                  Difficulté : {difficultyLabels[rec.difficulty] || rec.difficulty}
                </span>
              )}
              {Number(rec.estimated_gain) > 0 && (
                <span style={styles.insightChip}>
                  Gain estimé : +{rec.estimated_gain}/100
                </span>
              )}
            </div>

            {Array.isArray(rec.action_steps) && rec.action_steps.length > 0 && (
              <ol style={styles.actionList}>
                {rec.action_steps.slice(0, 3).map((step, stepIndex) => (
                  <li key={`${rec.title}-step-${stepIndex}`}>{step}</li>
                ))}
              </ol>
            )}

            {canGenerateFix && !showCodeBlock && !hasFixResult && (
              <button
                style={styles.btn}
                onClick={() => handleRegenerate(rec, index)}
                disabled={isGeneratingFix}
              >
                {isGeneratingFix
                  ? "Génération de la correction..."
                  : "Générer correction IA"}
              </button>
            )}

            {shouldShowNoFixMessage && (
              <div style={styles.noFixBox}>
                {rec.generated_message ||
                  "Cette recommandation nécessite une amélioration manuelle, pas un code direct à copier."}
              </div>
            )}

            {showCodeBlock && (
              <>
                <div style={styles.fixBox}>
                  <div style={styles.fixHeader}>
  Correction IA générée automatiquement

  {rec.target_file && (
   <div
  style={{
    marginTop: "8px",
    display: "flex",
    alignItems: "center",
    gap: "8px",
    background: "linear-gradient(90deg, #eef2ff, #f5f3ff)",
    border: "1px solid #c7d2fe",
    padding: "8px 12px",
    borderRadius: "8px",
    fontSize: "13px",
    fontWeight: "600",
    color: "#4338ca",
  }}
>
  <span>Fichier cible :</span>
  <strong style={{ color: "#1e3a8a" }}>{rec.target_file}</strong>
</div>
  )}
</div>

                  <textarea
  value={rec.generated_fix}
  onChange={(e) => {
    const updated = [...recommendations];
    updated[index].generated_fix = e.target.value;
    setRecommendations(updated);
  }}
  style={{
    ...styles.code,
    width: "100%",
    minHeight: "120px",
    resize: "vertical",
    border: "none",
    outline: "none",
  }}
/>

                  <div style={styles.actionRow}>
                    <button
                      style={styles.btn}
                      onClick={() => handleRegenerate(rec, index)}
                      disabled={loadingFixId === index}
                    >
                      {loadingFixId === index
                        ? "Régénération..."
                        : "Régénérer IA"}
                    </button>

                    <button
                      style={{
                        ...styles.btn,
                        borderLeft: "1px solid rgba(255,255,255,0.2)",
                      }}
                      onClick={() => handleCopy(rec.generated_fix)}
                    >
                      Copier
                    </button>

                    <button
                      style={{
                        ...styles.btn,
                        borderLeft: "1px solid rgba(255,255,255,0.2)",
                        background: "linear-gradient(90deg, #111827, #374151)",
                      }}
                      onClick={() =>
                        setShowGithubPanel(
                          showGithubPanel === index ? null : index
                        )
                      }
                    >
                      GitHub
                    </button>
                  </div>
                </div>

                {showGithubPanel === index && (
                  <div style={styles.githubBox}>
                    <h4 style={{ marginTop: 0, color: "var(--text-primary)" }}>
                      Appliquer sur GitHub
                    </h4>

                    <div style={styles.githubActions}>
                      <button
                        style={{
                          ...styles.btn,
                          opacity: connectingGithub ? 0.65 : 1,
                          cursor: connectingGithub ? "not-allowed" : "pointer",
                        }}
                        onClick={connectGithub}
                        disabled={connectingGithub}
                      >
                        {connectingGithub
                          ? "⏳ Chargement de GitHub..."
                          : "Connecter GitHub"}
                      </button>

                      <button style={styles.btn} onClick={loadRepos}>
                        Charger dépôts
                      </button>

                    </div>

                    {connectingGithub && (
                      <p style={styles.githubLoading}>
                        ⏳ Chargement de GitHub... gardez cette page ouverte.
                      </p>
                    )}

                    <select
                      style={styles.input}
                      value={selectedRepo}
                      onChange={(e) => loadBranches(e.target.value)}
                    >
                      <option value="">Choisir un dépôt</option>
                      {repos.map((repo) => (
                        <option key={repo.id} value={repo.full_name}>
                          {repo.full_name}
                        </option>
                      ))}
                    </select>

                    <select
                      style={styles.input}
                      value={selectedBranch}
                      onChange={(e) => {
                        setSelectedBranch(e.target.value);
                        setFilePath("");
                      }}
                    >
                      <option value="">Choisir une branche</option>
                      {branches.map((branch) => (
                        <option key={branch.name} value={branch.name}>
                          {branch.name}
                        </option>
                      ))}
                    </select>

                    <button
                      style={{
                        ...styles.btn,
                        width: "100%",
                        background: canCreateGithubPr
                          ? "linear-gradient(90deg, #059669, #10b981)"
                          : "#94a3b8",
                        cursor: canCreateGithubPr ? "pointer" : "not-allowed",
                      }}
                      onClick={() => applyOnGithub(rec)}
                      disabled={loadingGithub || !canCreateGithubPr}
                    >
                      {loadingGithub
                        ? "Création branche + PR..."
                        : "Créer branche + Pull Request"}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default SEORecommendations;
