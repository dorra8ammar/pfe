import base64
import re
import secrets
from datetime import datetime
from urllib.parse import urlencode

import requests
from django.conf import settings
from django.contrib.auth.models import User
from django.http import JsonResponse
from django.shortcuts import redirect

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import GitHubToken


github_oauth_states = {}


# =========================================================
# HELPERS
# =========================================================

def get_github_headers(token: str):
    return {
        "Authorization": f"Bearer {token}",
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
    }


def get_github_token_for_user(user):
    try:
        return user.github_token.access_token
    except GitHubToken.DoesNotExist:
        raise Exception("GitHub non connecté")


def build_branch_name(prefix="seo-fix"):
    now = datetime.now().strftime("%Y%m%d-%H%M%S")
    return f"{prefix}-{now}"


def replace_or_insert_title(content: str, new_title: str) -> str:
    title_pattern = re.compile(r"<title>.*?</title>", re.IGNORECASE | re.DOTALL)
    title_tag = f"<title>{new_title}</title>"

    if title_pattern.search(content):
        return title_pattern.sub(title_tag, content, count=1)

    if "</head>" in content:
        return content.replace("</head>", f"  {title_tag}\n</head>", 1)

    return f"{title_tag}\n{content}"


def replace_or_insert_meta_description(content: str, new_description: str) -> str:
    meta_pattern = re.compile(
        r'<meta\s+name=["\']description["\']\s+content=["\'].*?["\']\s*/?>',
        re.IGNORECASE | re.DOTALL,
    )

    meta_tag = f'<meta name="description" content="{new_description}">'

    if meta_pattern.search(content):
        return meta_pattern.sub(meta_tag, content, count=1)

    if "</head>" in content:
        return content.replace("</head>", f"  {meta_tag}\n</head>", 1)

    return f"{meta_tag}\n{content}"


def add_alt_to_first_img_without_alt(content: str, alt_text: str) -> str:
    img_pattern = re.compile(r"<img\b(?![^>]*\balt=)([^>]*)>", re.IGNORECASE)

    def repl(match):
        attrs = match.group(1).strip()
        if attrs:
            return f'<img {attrs} alt="{alt_text}">'
        return f'<img alt="{alt_text}">'

    new_content, count = img_pattern.subn(repl, content, count=1)
    return new_content if count > 0 else content


def append_before_body_end(content: str, snippet: str) -> str:
    if "</body>" in content:
        return content.replace("</body>", f"{snippet}\n</body>", 1)

    return content + "\n" + snippet


def apply_generic_fix(content: str, recommendation: dict, generated_fix: str) -> str:
    title = (recommendation.get("title") or "").lower()
    message = (
        recommendation.get("message")
        or recommendation.get("description")
        or ""
    ).lower()

    fix_lower = generated_fix.lower()

    if "<title>" in fix_lower:
        match = re.search(
            r"<title>(.*?)</title>",
            generated_fix,
            re.IGNORECASE | re.DOTALL,
        )
        if match:
            return replace_or_insert_title(content, match.group(1).strip())

    if 'meta name="description"' in fix_lower:
        match = re.search(
            r'content="(.*?)"',
            generated_fix,
            re.IGNORECASE | re.DOTALL,
        )
        if match:
            return replace_or_insert_meta_description(content, match.group(1).strip())

    if "<img" in fix_lower and "alt=" in fix_lower:
        match = re.search(
            r'alt="(.*?)"',
            generated_fix,
            re.IGNORECASE | re.DOTALL,
        )
        alt_text = match.group(1).strip() if match else "Image descriptive"
        return add_alt_to_first_img_without_alt(content, alt_text)

    if "liens internes" in title or "maillage" in message:
        return append_before_body_end(content, "\n" + generated_fix + "\n")

    if "pertinence sémantique" in title or "contenu" in title or "trafic" in title:
        return append_before_body_end(content, "\n" + generated_fix + "\n")

    if "temps de réponse" in title or "performance" in title or "performance" in message:
        return append_before_body_end(content, "\n" + generated_fix + "\n")

    return append_before_body_end(content, "\n" + generated_fix + "\n")


# =========================================================
# GITHUB OAUTH
# =========================================================

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def github_login(request):
    state = secrets.token_urlsafe(16)

    next_path = request.GET.get("next", "/dashboard")

    github_oauth_states[state] = {
        "user_id": request.user.id,
        "next_path": next_path,
    }

    params = {
        "client_id": settings.GITHUB_CLIENT_ID,
        "redirect_uri": settings.GITHUB_REDIRECT_URI,
        "scope": "repo read:user",
        "state": state,
    }

    auth_url = f"https://github.com/login/oauth/authorize?{urlencode(params)}"
    return Response({"auth_url": auth_url})


@api_view(["GET"])
def github_callback(request):
    code = request.GET.get("code")
    state = request.GET.get("state")

    if not code or not state:
        return JsonResponse({"error": "code ou state manquant"}, status=400)

    state_data = github_oauth_states.get(state)

    if not state_data:
        return JsonResponse({"error": "state invalide"}, status=400)

    user_id = state_data.get("user_id")
    next_path = state_data.get("next_path", "/dashboard")

    try:
        user = User.objects.get(id=user_id)
    except User.DoesNotExist:
        return JsonResponse({"error": "Utilisateur introuvable"}, status=404)

    token_response = requests.post(
        "https://github.com/login/oauth/access_token",
        headers={"Accept": "application/json"},
        data={
            "client_id": settings.GITHUB_CLIENT_ID,
            "client_secret": settings.GITHUB_CLIENT_SECRET,
            "code": code,
            "redirect_uri": settings.GITHUB_REDIRECT_URI,
            "state": state,
        },
        timeout=30,
    )

    token_data = token_response.json()
    access_token = token_data.get("access_token")

    if not access_token:
        return JsonResponse(
            {
                "error": "Impossible de récupérer le token GitHub",
                "details": token_data,
            },
            status=400,
        )

    user_response = requests.get(
        "https://api.github.com/user",
        headers=get_github_headers(access_token),
        timeout=30,
    )

    user_data = user_response.json()

    GitHubToken.objects.update_or_create(
        user=user,
        defaults={
            "access_token": access_token,
            "github_username": user_data.get("login"),
        },
    )

    github_oauth_states.pop(state, None)

    return redirect(f"{settings.FRONTEND_URL}{next_path}?github=connected")


# =========================================================
# REPOS / BRANCHES / FILE
# =========================================================

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def github_repos(request):
    try:
        token = get_github_token_for_user(request.user)
    except Exception as e:
        return Response({"error": str(e)}, status=400)

    response = requests.get(
        "https://api.github.com/user/repos?sort=updated&per_page=100",
        headers=get_github_headers(token),
        timeout=30,
    )

    if response.status_code != 200:
        return Response(
            {
                "error": "Impossible de charger les dépôts",
                "details": response.json(),
            },
            status=response.status_code,
        )

    repos = []

    for repo in response.json():
        repos.append({
            "id": repo["id"],
            "name": repo["name"],
            "full_name": repo["full_name"],
            "private": repo["private"],
            "default_branch": repo["default_branch"],
            "owner": repo["owner"]["login"],
        })

    return Response(repos)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def github_branches(request, owner, repo):
    try:
        token = get_github_token_for_user(request.user)
    except Exception as e:
        return Response({"error": str(e)}, status=400)

    response = requests.get(
        f"https://api.github.com/repos/{owner}/{repo}/branches?per_page=100",
        headers=get_github_headers(token),
        timeout=30,
    )

    if response.status_code != 200:
        return Response(
            {
                "error": "Impossible de charger les branches",
                "details": response.json(),
            },
            status=response.status_code,
        )

    branches = [{"name": item["name"]} for item in response.json()]
    return Response(branches)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def github_get_file(request):
    try:
        token = get_github_token_for_user(request.user)
    except Exception as e:
        return Response({"error": str(e)}, status=400)

    owner = request.data.get("owner")
    repo = request.data.get("repo")
    path = request.data.get("path")
    branch = request.data.get("branch")

    if not all([owner, repo, path, branch]):
        return Response(
            {"error": "owner, repo, path, branch sont obligatoires"},
            status=400,
        )

    response = requests.get(
        f"https://api.github.com/repos/{owner}/{repo}/contents/{path}",
        headers=get_github_headers(token),
        params={"ref": branch},
        timeout=30,
    )

    if response.status_code != 200:
        return Response(
            {
                "error": "Impossible de lire le fichier",
                "details": response.json(),
            },
            status=response.status_code,
        )

    data = response.json()
    encoded = data.get("content", "").replace("\n", "")
    decoded = base64.b64decode(encoded).decode("utf-8")

    return Response({
        "path": data.get("path"),
        "sha": data.get("sha"),
        "content": decoded,
    })


# =========================================================
# CREATE BRANCH + PUSH FIX + PULL REQUEST
# =========================================================

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def github_create_branch_and_pr(request):
    try:
        token = get_github_token_for_user(request.user)
    except Exception as e:
        return Response({"error": str(e)}, status=400)

    owner = request.data.get("owner")
    repo = request.data.get("repo")
    base_branch = request.data.get("base_branch")
    file_path = request.data.get("file_path")
    recommendation = request.data.get("recommendation")
    generated_fix = request.data.get("generated_fix")

    if not all([owner, repo, base_branch, file_path, recommendation, generated_fix]):
        return Response(
            {
                "error": (
                    "owner, repo, base_branch, file_path, recommendation "
                    "et generated_fix sont obligatoires"
                )
            },
            status=400,
        )

    headers = get_github_headers(token)

    branch_res = requests.get(
        f"https://api.github.com/repos/{owner}/{repo}/git/ref/heads/{base_branch}",
        headers=headers,
        timeout=30,
    )

    if branch_res.status_code != 200:
        return Response(
            {
                "error": "Impossible de lire la branche source",
                "details": branch_res.json(),
            },
            status=branch_res.status_code,
        )

    base_sha = branch_res.json()["object"]["sha"]
    new_branch = build_branch_name()

    create_ref_res = requests.post(
        f"https://api.github.com/repos/{owner}/{repo}/git/refs",
        headers=headers,
        json={
            "ref": f"refs/heads/{new_branch}",
            "sha": base_sha,
        },
        timeout=30,
    )

    if create_ref_res.status_code not in [200, 201]:
        return Response(
            {
                "error": "Impossible de créer la branche",
                "details": create_ref_res.json(),
            },
            status=create_ref_res.status_code,
        )

    file_res = requests.get(
        f"https://api.github.com/repos/{owner}/{repo}/contents/{file_path}",
        headers=headers,
        params={"ref": base_branch},
        timeout=30,
    )

    if file_res.status_code != 200:
        return Response(
            {
                "error": "Impossible de lire le fichier",
                "details": file_res.json(),
            },
            status=file_res.status_code,
        )

    file_data = file_res.json()
    current_sha = file_data["sha"]
    current_content = base64.b64decode(
        file_data["content"].replace("\n", "")
    ).decode("utf-8")

    new_content = apply_generic_fix(
        current_content,
        recommendation,
        generated_fix,
    )

    encoded_content = base64.b64encode(
        new_content.encode("utf-8")
    ).decode("utf-8")

    update_res = requests.put(
        f"https://api.github.com/repos/{owner}/{repo}/contents/{file_path}",
        headers=headers,
        json={
            "message": f"SEOmind: apply SEO fix in {file_path}",
            "content": encoded_content,
            "sha": current_sha,
            "branch": new_branch,
        },
        timeout=30,
    )

    if update_res.status_code not in [200, 201]:
        return Response(
            {
                "error": "Impossible de mettre à jour le fichier",
                "details": update_res.json(),
            },
            status=update_res.status_code,
        )

    pr_res = requests.post(
        f"https://api.github.com/repos/{owner}/{repo}/pulls",
        headers=headers,
        json={
            "title": f"SEOmind fix: {recommendation.get('title', 'SEO improvement')}",
            "head": new_branch,
            "base": base_branch,
            "body": (
                "Pull Request générée automatiquement par SEOmind.\n\n"
                f"Recommandation : {recommendation.get('title', '')}\n"
                f"Détail : {recommendation.get('message', recommendation.get('description', ''))}"
            ),
        },
        timeout=30,
    )

    if pr_res.status_code not in [200, 201]:
        return Response(
            {
                "error": "Impossible de créer la pull request",
                "details": pr_res.json(),
            },
            status=pr_res.status_code,
        )

    pr_data = pr_res.json()

    return Response({
        "success": True,
        "branch_name": new_branch,
        "pull_request_url": pr_data.get("html_url"),
        "pull_request_number": pr_data.get("number"),
    })