import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import toast from "react-hot-toast";

function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null); // ID de l'user en cours d'action
  const [showAddModal, setShowAddModal] = useState(false);
  const [newUser, setNewUser] = useState({
    username: "",
    email: "",
    password: "",
    is_active: true,
  });
  const [formError, setFormError] = useState("");
  const [formLoading, setFormLoading] = useState(false);

  const navigate = useNavigate();

  // Lire le token à chaque requête (pas en dehors du composant)
  const getAuthHeader = () => ({
    Authorization: `Bearer ${localStorage.getItem("access")}`,
  });

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get("/auth/admin/users/", {
        headers: getAuthHeader(),
      });
      setUsers(res.data);
    } catch (error) {
      console.error(error);
      toast.error("Impossible de charger les utilisateurs.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Vérifier le rôle AVANT de charger les users
    const init = async () => {
      try {
        const res = await api.get("/auth/me/", {
          headers: getAuthHeader(),
        });
        if (!res.data.is_superuser) {
          toast.error("Accès réservé au super administrateur.");
          navigate("/dashboard");
          return;
        }
        await fetchUsers();
      } catch (error) {
        console.error(error);
        toast.error("Session invalide ou accès refusé.");
        navigate("/");
      }
    };
    init();
  }, [navigate, fetchUsers]);

  const toggleUserStatus = async (userId, currentStatus) => {
    setActionLoading(userId);
    try {
      await api.put(
        `/auth/admin/users/${userId}/update/`,
        { is_active: !currentStatus },
        { headers: getAuthHeader() }
      );
      await fetchUsers();
      toast.success(
        !currentStatus
          ? "Utilisateur activé avec succès."
          : "Utilisateur désactivé avec succès."
      );
    } catch (error) {
      console.error(error);
      toast.error("Erreur lors du changement de statut.");
    } finally {
      setActionLoading(null);
    }
  };

  const deleteUser = async (userId, username) => {
    // Empêcher la suppression de son propre compte
    const me = await api.get("/auth/me/", { headers: getAuthHeader() });
    if (me.data.id === userId) {
      toast.error("Vous ne pouvez pas supprimer votre propre compte.");
      return;
    }

    if (!window.confirm(`Supprimer définitivement l'utilisateur "${username}" ?`)) return;

    setActionLoading(userId);
    try {
      await api.delete(`/auth/admin/users/${userId}/delete/`, {
        headers: getAuthHeader(),
      });
      await fetchUsers();
      toast.success(`Utilisateur "${username}" supprimé.`);
    } catch (error) {
      console.error(error);
      toast.error("Erreur lors de la suppression.");
    } finally {
      setActionLoading(null);
    }
  };

  const createUser = async () => {
    setFormError("");

    if (!newUser.username || !newUser.email || !newUser.password) {
      const message = "Tous les champs sont requis.";
      setFormError(message);
      toast.error(message);
      return;
    }

    setFormLoading(true);
    try {
      await api.post("/auth/admin/users/create/", newUser, {
        headers: getAuthHeader(),
      });
      setShowAddModal(false);
      setNewUser({ username: "", email: "", password: "", is_active: true });
      await fetchUsers();
      toast.success("Utilisateur créé avec succès.");
    } catch (error) {
      console.error(error);
      setFormError(error.response?.data?.error || "Erreur lors de la création");
      toast.error(error.response?.data?.error || "Erreur lors de la création.");
    } finally {
      setFormLoading(false);
    }
  };

  const closeModal = () => {
    setShowAddModal(false);
    setFormError("");
    setNewUser({ username: "", email: "", password: "", is_active: true });
  };

  const styles = {
    container: {
      minHeight: "100vh",
      background: "var(--bg-primary)",
      padding: "100px 30px 30px",
      fontFamily: "'Inter', 'Segoe UI', sans-serif",
    },
    header: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: "30px",
      flexWrap: "wrap",
      gap: "15px",
    },
    title: {
      fontSize: "28px",
      fontWeight: "bold",
      color: "var(--text-primary)",
    },
    addButton: {
      background: "var(--accent)",
      color: "#fff",
      border: "none",
      padding: "12px 24px",
      borderRadius: "10px",
      cursor: "pointer",
      fontWeight: "600",
      fontSize: "14px",
      transition: "all 0.2s",
    },
    tableContainer: {
      background: "var(--bg-secondary)",
      borderRadius: "16px",
      overflow: "auto",
      border: "1px solid var(--border)",
    },
    table: {
      width: "100%",
      borderCollapse: "collapse",
      minWidth: "700px",
    },
    th: {
      background: "var(--bg-secondary)",
      padding: "16px",
      textAlign: "left",
      fontWeight: "600",
      color: "var(--text-primary)",
      borderBottom: "2px solid var(--border)",
      fontSize: "13px",
    },
    td: {
      padding: "14px 16px",
      borderBottom: "1px solid var(--border)",
      color: "var(--text-primary)",
      fontSize: "14px",
    },
    activeBadge: {
      background: "#d1fae5",
      color: "#065f46",
      padding: "4px 10px",
      borderRadius: "20px",
      fontSize: "12px",
      fontWeight: "500",
    },
    inactiveBadge: {
      background: "#fee2e2",
      color: "#991b1b",
      padding: "4px 10px",
      borderRadius: "20px",
      fontSize: "12px",
      fontWeight: "500",
    },
    roleBadge: {
      background: "#e0e7ff",
      color: "#4338ca",
      padding: "4px 10px",
      borderRadius: "20px",
      fontSize: "12px",
      fontWeight: "500",
    },
    actionButton: {
      background: "var(--bg-secondary)",
      color: "var(--text-primary)",
      border: "1px solid var(--border)",
      padding: "8px 14px",
      borderRadius: "8px",
      cursor: "pointer",
      marginRight: "8px",
      fontSize: "12px",
      fontWeight: "500",
      transition: "all 0.2s",
    },
    deleteButton: {
      background: "#fee2e2",
      color: "#dc2626",
      border: "none",
      padding: "8px 14px",
      borderRadius: "8px",
      cursor: "pointer",
      fontSize: "12px",
      fontWeight: "500",
      transition: "all 0.2s",
    },
    disabledButton: {
      opacity: 0.5,
      cursor: "not-allowed",
    },
    emptyRow: {
      textAlign: "center",
      padding: "40px",
      color: "var(--text-secondary)",
      fontSize: "14px",
    },
    // Modal — faux viewport pour éviter position:fixed
    modalOverlay: {
      minHeight: "400px",
      background: "rgba(0,0,0,0.45)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      borderRadius: "16px",
      margin: "20px 0",
    },
    modal: {
      background: "var(--bg-secondary)",
      borderRadius: "20px",
      padding: "32px",
      width: "460px",
      maxWidth: "90%",
    },
    modalTitle: {
      fontSize: "24px",
      fontWeight: "bold",
      marginBottom: "24px",
      color: "var(--text-primary)",
    },
    input: {
      width: "100%",
      padding: "12px 14px",
      marginBottom: "16px",
      borderRadius: "10px",
      border: "1px solid var(--border)",
      background: "var(--bg-primary)",
      color: "var(--text-primary)",
      fontSize: "14px",
      boxSizing: "border-box",
      outline: "none",
    },
    checkbox: {
      marginRight: "10px",
      width: "16px",
      height: "16px",
      cursor: "pointer",
    },
    modalButtons: {
      display: "flex",
      gap: "12px",
      justifyContent: "flex-end",
      marginTop: "20px",
    },
    saveButton: {
      background: "var(--accent)",
      color: "#fff",
      border: "none",
      padding: "10px 20px",
      borderRadius: "8px",
      cursor: "pointer",
      fontWeight: "600",
    },
    cancelButton: {
      background: "var(--bg-secondary)",
      color: "var(--text-primary)",
      border: "1px solid var(--border)",
      padding: "10px 20px",
      borderRadius: "8px",
      cursor: "pointer",
      fontWeight: "500",
    },
    errorText: {
      color: "#dc2626",
      fontSize: "14px",
      marginBottom: "16px",
      textAlign: "center",
      background: "#fee2e2",
      padding: "10px",
      borderRadius: "8px",
    },
  };

  if (loading) {
    return (
      <div style={styles.container}>
        <p style={{ textAlign: "center", color: "var(--text-secondary)" }}>
          ⏳ Chargement des utilisateurs...
        </p>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.title}>Administration SEOmind</h1>
        <button style={styles.addButton} onClick={() => setShowAddModal(true)}>
          + Ajouter un utilisateur
        </button>
      </div>

      <div style={styles.tableContainer}>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>Utilisateur</th>
              <th style={styles.th}>Email</th>
              <th style={styles.th}>Rôle</th>
              <th style={styles.th}>Statut</th>
              <th style={styles.th}>Inscrit le</th>
              <th style={styles.th}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 ? (
              <tr>
                <td colSpan={6} style={styles.emptyRow}>
                  Aucun utilisateur trouvé.
                </td>
              </tr>
            ) : (
              users.map((user) => {
                const isActing = actionLoading === user.id;
                return (
                  <tr key={user.id}>
                    <td style={styles.td}>
                      <strong>{user.username}</strong>
                      {user.first_name && (
                        <span
                          style={{
                            fontSize: "12px",
                            color: "var(--text-secondary)",
                            marginLeft: "6px",
                          }}
                        >
                          ({user.first_name})
                        </span>
                      )}
                    </td>
                    <td style={styles.td}>{user.email}</td>
                    <td style={styles.td}>
                      {user.is_superuser ? (
                        <span style={styles.roleBadge}>Super Admin</span>
                      ) : user.is_staff ? (
                        <span style={styles.roleBadge}>Admin</span>
                      ) : (
                        <span style={{ color: "var(--text-secondary)" }}>
                          Utilisateur
                        </span>
                      )}
                    </td>
                    <td style={styles.td}>
                      {user.is_active ? (
                        <span style={styles.activeBadge}>Actif</span>
                      ) : (
                        <span style={styles.inactiveBadge}>Inactif</span>
                      )}
                    </td>
                    <td style={styles.td}>
                      {new Date(user.date_joined).toLocaleDateString("fr-FR")}
                    </td>
                    <td style={styles.td}>
                      <button
                        style={{
                          ...styles.actionButton,
                          ...(isActing ? styles.disabledButton : {}),
                        }}
                        disabled={isActing}
                        onClick={() => toggleUserStatus(user.id, user.is_active)}
                      >
                        {isActing
                          ? "..."
                          : user.is_active
                          ? "Désactiver"
                          : "Activer"}
                      </button>
                      {!user.is_superuser && (
                        <button
                          style={{
                            ...styles.deleteButton,
                            ...(isActing ? styles.disabledButton : {}),
                          }}
                          disabled={isActing}
                          onClick={() => deleteUser(user.id, user.username)}
                        >
                          Supprimer
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {showAddModal && (
        <div style={styles.modalOverlay} onClick={closeModal}>
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <h2 style={styles.modalTitle}>Ajouter un utilisateur</h2>

            {formError && <div style={styles.errorText}>{formError}</div>}

            <input
              style={styles.input}
              type="text"
              placeholder="Nom d'utilisateur *"
              value={newUser.username}
              onChange={(e) =>
                setNewUser({ ...newUser, username: e.target.value })
              }
            />

            <input
              style={styles.input}
              type="email"
              placeholder="Email *"
              value={newUser.email}
              onChange={(e) =>
                setNewUser({ ...newUser, email: e.target.value })
              }
            />

            <input
              style={styles.input}
              type="password"
              placeholder="Mot de passe *"
              value={newUser.password}
              onChange={(e) =>
                setNewUser({ ...newUser, password: e.target.value })
              }
            />

            <label
              style={{
                display: "flex",
                alignItems: "center",
                marginBottom: "20px",
                color: "var(--text-primary)",
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                checked={newUser.is_active}
                onChange={(e) =>
                  setNewUser({ ...newUser, is_active: e.target.checked })
                }
                style={styles.checkbox}
              />
              Activer le compte immédiatement
            </label>

            <div style={styles.modalButtons}>
              <button
                style={styles.cancelButton}
                onClick={closeModal}
                disabled={formLoading}
              >
                Annuler
              </button>
              <button
                style={{
                  ...styles.saveButton,
                  ...(formLoading ? styles.disabledButton : {}),
                }}
                onClick={createUser}
                disabled={formLoading}
              >
                {formLoading ? "Création..." : "Créer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminDashboard;
