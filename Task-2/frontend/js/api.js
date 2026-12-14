(function () {
  const TOKEN_KEY = 'lumina_token';
  const USER_KEY = 'lumina_user';
  const API_BASE = '/api';

  function getToken() {
    return localStorage.getItem(TOKEN_KEY);
  }

  function getCurrentUser() {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function setSession(token, user) {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  function requireAuth() {
    const token = getToken();
    const user = getCurrentUser();
    if (!token || !user || !user._id) {
      clearSession();
      window.location.replace('/login.html');
      return false;
    }
    return true;
  }

  function redirectIfAuthenticated() {
    if (getToken() && getCurrentUser()) {
      window.location.replace('/index.html');
      return true;
    }
    return false;
  }

  async function apiRequest(endpoint, options = {}) {
    const token = getToken();
    const headers = { ...(options.headers || {}) };
    const isFormData = options.body instanceof FormData;

    if (!isFormData && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers
    });

    const data = await response.json().catch(() => ({
      success: false,
      message: 'Unexpected server response.'
    }));

    if (response.status === 401 && !options.skipAuthRedirect) {
      clearSession();
      window.location.replace('/login.html');
      throw new Error(data.message || 'Session expired.');
    }

    if (!response.ok) {
      throw new Error(data.message || 'Something went wrong.');
    }

    return data;
  }

  function escapeHtml(text) {
    if (text === null || text === undefined) return '';
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatTimeAgo(dateString) {
    const date = new Date(dateString);
    const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
    if (seconds < 60) return 'Just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  }

  function renderAvatarHtml(user, sizeClass = 'avatar-md') {
    const username = user && user.username ? user.username : 'U';
    const initial = escapeHtml(username.charAt(0).toUpperCase());
    if (user && user.profilePicture) {
      return `<img src="${escapeHtml(user.profilePicture)}" alt="${escapeHtml(username)}" class="avatar ${sizeClass}" />`;
    }
    return `<div class="avatar ${sizeClass}" aria-label="${escapeHtml(username)}">${initial}</div>`;
  }

  function setButtonLoading(button, isLoading, loadingText = 'Please wait...') {
    if (!button) return;
    if (isLoading) {
      if (!button.disabled) {
        button.dataset.originalHtml = button.innerHTML;
      }
      button.disabled = true;
      button.innerHTML = `<span class="btn-spinner"></span><span>${escapeHtml(loadingText)}</span>`;
    } else {
      button.disabled = false;
      if (button.dataset.originalHtml) {
        button.innerHTML = button.dataset.originalHtml;
        delete button.dataset.originalHtml;
      }
    }
  }

  function validateImageFile(file) {
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowed.includes(file.type)) {
      return 'Only JPG, PNG, GIF, or WEBP images are allowed.';
    }
    if (file.size > 5 * 1024 * 1024) {
      return 'Image must be smaller than 5 MB.';
    }
    return null;
  }

  window.AppAPI = {
    getToken,
    getCurrentUser,
    setSession,
    clearSession,
    requireAuth,
    redirectIfAuthenticated,
    apiRequest,
    escapeHtml,
    formatTimeAgo,
    renderAvatarHtml,
    setButtonLoading,
    validateImageFile
  };
})();
