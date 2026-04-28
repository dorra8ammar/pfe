import api from "./api";

const authHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem("access")}`,
});

export const githubLogin = async () => {
  const res = await api.get("/github/login/", { headers: authHeaders() });
  return res.data;
};

export const githubRepos = async () => {
  const res = await api.get("/github/repos/", { headers: authHeaders() });
  return res.data;
};

export const githubBranches = async (owner, repo) => {
  const res = await api.get(`/github/branches/${owner}/${repo}/`, {
    headers: authHeaders(),
  });
  return res.data;
};

export const githubGetFile = async (payload) => {
  const res = await api.post("/github/file/", payload, {
    headers: authHeaders(),
  });
  return res.data;
};

export const githubCreateBranchPr = async (payload) => {
  const res = await api.post("/github/create-branch-pr/", payload, {
    headers: authHeaders(),
  });
  return res.data;
};