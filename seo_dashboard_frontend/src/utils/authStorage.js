export const clearGitHubStorage = () => {
  localStorage.removeItem("seomind_github_connected_at");
  localStorage.removeItem("github_panel_open");
  localStorage.removeItem("github_selected_repo");
  localStorage.removeItem("github_selected_branch");
};

export const clearSelectedSiteStorage = () => {
  localStorage.removeItem("selected_dashboard_site_id");
  localStorage.removeItem("selected_dashboard_site_url");
  localStorage.removeItem("selected_dashboard_site_name");
  localStorage.removeItem("selected_ai_site_id");
};

export const clearLocalSession = () => {
  localStorage.removeItem("access");
  localStorage.removeItem("refresh");
  localStorage.removeItem("user");
  clearGitHubStorage();
  clearSelectedSiteStorage();
  sessionStorage.clear();
};
