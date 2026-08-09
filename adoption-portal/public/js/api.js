const API_BASE = '/api';

const ApiClient = {
  _accessToken: null,
  _refreshPromise: null,

  getToken() {
    if (!this._accessToken) {
      this._accessToken = localStorage.getItem('accessToken');
    }
    return this._accessToken;
  },

  setToken(token) {
    this._accessToken = token;
    if (token) {
      localStorage.setItem('accessToken', token);
    } else {
      localStorage.removeItem('accessToken');
    }
  },

  getRefreshToken() {
    return localStorage.getItem('refreshToken');
  },

  setRefreshToken(token) {
    if (token) {
      localStorage.setItem('refreshToken', token);
    } else {
      localStorage.removeItem('refreshToken');
    }
  },

  clearTokens() {
    this._accessToken = null;
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
  },

  saveUser(user) {
    localStorage.setItem('user', JSON.stringify(user));
  },

  getUser() {
    const data = localStorage.getItem('user');
    return data ? JSON.parse(data) : null;
  },

  isLoggedIn() {
    return !!this.getToken();
  },

  async refreshAccessToken() {
    if (this._refreshPromise) return this._refreshPromise;
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      this.clearTokens();
      return null;
    }
    this._refreshPromise = fetch(`${API_BASE}/auth/refresh-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.data && data.data.accessToken) {
          this.setToken(data.data.accessToken);
          if (data.data.refreshToken) {
            this.setRefreshToken(data.data.refreshToken);
          }
          return data.data.accessToken;
        }
        this.clearTokens();
        return null;
      })
      .catch(() => {
        this.clearTokens();
        return null;
      })
      .finally(() => {
        this._refreshPromise = null;
      });
    return this._refreshPromise;
  },

  async request(url, options = {}) {
    const token = this.getToken();
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    let response = await fetch(`${API_BASE}${url}`, { ...options, headers });

    if (response.status === 401 && token) {
      const newToken = await this.refreshAccessToken();
      if (newToken) {
        headers['Authorization'] = `Bearer ${newToken}`;
        response = await fetch(`${API_BASE}${url}`, { ...options, headers });
      } else {
        window.location.href = '/login.html';
        return null;
      }
    }

    const data = await response.json();
    return data;
  },

  get(url) { return this.request(url, { method: 'GET' }); },
  post(url, body) {
    return this.request(url, { method: 'POST', body: body ? JSON.stringify(body) : undefined });
  },
  put(url, body) {
    return this.request(url, { method: 'PUT', body: body ? JSON.stringify(body) : undefined });
  },
  delete(url) { return this.request(url, { method: 'DELETE' }); },

  async logout() {
    await this.post('/auth/logout');
    this.clearTokens();
  },
};

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(message, type = 'info') {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.className = `toast toast-${type} show`;
  setTimeout(() => { toast.className = 'toast'; }, 3000);
}

function updateNavAuth() {
  const user = ApiClient.getUser();
  const accountEl = document.getElementById('navUser');
  if (!accountEl) return;
  if (user) {
    accountEl.innerHTML = `你好，<strong>${escapeHtml(user.nickname || user.email)}</strong> | <a href="#" onclick="logout(); return false;">退出</a>`;
  } else {
    accountEl.innerHTML = `<a href="/login.html">登录</a>`;
  }
}

async function logout() {
  await ApiClient.logout();
  window.location.href = '/login.html';
}
