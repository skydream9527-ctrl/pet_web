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

    let response;
    try {
      response = await fetch(`${API_BASE}${url}`, { ...options, headers });
    } catch (netErr) {
      // 网络错误兜底
      showToast('网络连接失败，请稍后重试', 'error');
      return null;
    }

    if (response.status === 401 && token) {
      const newToken = await this.refreshAccessToken();
      if (newToken) {
        headers['Authorization'] = `Bearer ${newToken}`;
        try {
          response = await fetch(`${API_BASE}${url}`, { ...options, headers });
        } catch (netErr) {
          showToast('网络连接失败', 'error');
          return null;
        }
      } else {
        window.location.href = '/login.html';
        return null;
      }
    }

    try {
      const data = await response.json();
      return data;
    } catch (parseErr) {
      showToast('服务器响应格式错误', 'error');
      return null;
    }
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



// ===== P2.9 全局加载态 =====
function showLoading(text = '加载中...') {
  let mask = document.getElementById('globalLoading');
  if (!mask) {
    mask = document.createElement('div');
    mask.id = 'globalLoading';
    mask.className = 'loading-mask';
    mask.innerHTML = `
      <div class="loading-spinner"></div>
      <div class="loading-text"></div>
    `;
    document.body.appendChild(mask);
  }
  mask.querySelector('.loading-text').textContent = text;
  mask.classList.add('show');
}

function hideLoading() {
  const mask = document.getElementById('globalLoading');
  if (mask) mask.classList.remove('show');
}

// 带加载态的请求包装
async function withLoading(promiseOrFn, text = '加载中...') {
  showLoading(text);
  try {
    const result = typeof promiseOrFn === 'function' ? await promiseOrFn() : await promiseOrFn;
    return result;
  } finally {
    hideLoading();
  }
}

// ===== P2.10 统一错误处理 =====
function handleError(err, fallbackMsg = '操作失败') {
  if (!err) {
    showToast(fallbackMsg, 'error');
    return;
  }
  // 网络错误
  if (err instanceof TypeError && err.message.includes('fetch')) {
    showToast('网络连接失败，请检查网络', 'error');
    return;
  }
  // API 返回的错误对象
  if (err.message) {
    showToast(err.message, 'error');
    return;
  }
  if (typeof err === 'string') {
    showToast(err, 'error');
    return;
  }
  showToast(fallbackMsg, 'error');
}

// 安全数值（兜底 NaN/undefined）
function safeNum(val, defaultVal = 0) {
  const n = Number(val);
  return Number.isFinite(n) ? n : defaultVal;
}

// 安全字符串
function safeStr(val, defaultVal = '') {
  return (val === null || val === undefined) ? defaultVal : String(val);
}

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

// ===== M1+M2 接口封装 =====
const PetAPI = {
  // 战斗相关
  getOpponents: (difficulty) => {
    const qs = difficulty ? `?difficulty=${difficulty}` : '';
    return ApiClient.get(`/pet/battles/opponents${qs}`);
  },
  matchOpponents: (petId) => ApiClient.get(`/pet/battles/opponents/match?petId=${petId}`),
  getOpponentDetail: (id) => ApiClient.get(`/pet/battles/opponents/${id}`),
  startBattle: (petId, opponentId) => ApiClient.post('/pet/battles/start', { petId, opponentId }),
  getBattleRecords: (petId, limit = 20) => ApiClient.get(`/pet/battles/records?petId=${petId}&limit=${limit}`),
  getBattleLeaderboard: (limit = 20) => ApiClient.get(`/pet/battles/leaderboard?limit=${limit}`),

  // 课程
  getCourses: (filters = {}) => {
    const qs = new URLSearchParams(filters).toString();
    return ApiClient.get(`/pet/courses${qs ? '?' + qs : ''}`);
  },
  getCourseDetail: (id) => ApiClient.get(`/pet/courses/${id}`),
  enrollCourse: (courseId, petId) => ApiClient.post(`/pet/courses/${courseId}/enroll`, { petId }),
  studyLesson: (courseId, petId) => ApiClient.post(`/pet/courses/${courseId}/study`, { petId }),
  getMyEnrollments: (petId) => ApiClient.get(`/pet/courses/my?petId=${petId}`),
  dropCourse: (courseId, petId) => ApiClient.post(`/pet/courses/${courseId}/drop`, { petId }),

  // 打工
  getJobs: () => ApiClient.get('/pet/jobs'),
  getJobDetail: (id) => ApiClient.get(`/pet/jobs/${id}`),
  assignJob: (jobId, petId) => ApiClient.post(`/pet/jobs/${jobId}/assign`, { petId }),
  workJob: (jobId, petId) => ApiClient.post(`/pet/jobs/${jobId}/work`, { petId }),
  getMyJobs: (petId) => ApiClient.get(`/pet/jobs/my?petId=${petId}`),

  // ===== M3 装扮套装 =====
  getCosmetics: (filters = {}) => {
    const qs = new URLSearchParams(filters).toString();
    return ApiClient.get(`/pet/cosmetics${qs ? '?' + qs : ''}`);
  },
  getCosmeticDetail: (id) => ApiClient.get(`/pet/cosmetics/${id}`),
  buyCosmetic: (cosmeticId, petId) => ApiClient.post(`/pet/cosmetics/${cosmeticId}/buy`, { petId }),
  equipCosmetic: (petId, petCosmeticId) => ApiClient.post('/pet/cosmetics/equip', { petId, petCosmeticId }),
  unequipCosmetic: (petCosmeticId) => ApiClient.post('/pet/cosmetics/unequip', { petCosmeticId }),
  getMyCosmetics: (petId, onlyEquipped = false) => {
    const qs = onlyEquipped ? `?petId=${petId}&onlyEquipped=true` : `?petId=${petId}`;
    return ApiClient.get(`/pet/cosmetics/my${qs}`);
  },
  getMyActivatedSets: (petId) => ApiClient.get(`/pet/cosmetics/my-sets?petId=${petId}`),
  previewCosmetics: (petId, cosmeticIds) => ApiClient.post('/pet/cosmetics/preview', { petId, cosmeticIds }),
  getCosmeticSets: () => ApiClient.get('/pet/cosmetics/sets'),
  getCosmeticSetDetail: (id) => ApiClient.get(`/pet/cosmetics/sets/${id}`),

  // ===== M4 社交-好友 =====
  getFriends: () => ApiClient.get('/social/friends'),
  visitFriend: (friendId, petId) => ApiClient.post(`/social/friends/${friendId}/visit`, { petId }),

  // ===== M4 社交-婚姻 =====
  proposeMarriage: (proposerPetId, targetPetId, ringId = null) =>
    ApiClient.post('/social/marriage/propose', { proposerPetId, targetPetId, ringId }),
  acceptMarriage: (marriageId) => ApiClient.post(`/social/marriage/${marriageId}/accept`),
  declineMarriage: (marriageId) => ApiClient.post(`/social/marriage/${marriageId}/decline`),
  interactMarriage: (marriageId, action) => ApiClient.post(`/social/marriage/${marriageId}/interact`, { action }),
  incubateEgg: (marriageId) => ApiClient.post(`/social/marriage/${marriageId}/incubate`),
  getMyMarriage: (petId) => ApiClient.get(`/social/marriage/my?petId=${petId}`),
  getMyEggs: () => ApiClient.get('/social/marriage/eggs/my'),
  hatchEgg: (eggId) => ApiClient.post(`/social/marriage/eggs/${eggId}/hatch`),

  // ===== M4 族谱 =====
  getPedigreeTree: (petId, depth = 3) => ApiClient.get(`/social/pedigree/${petId}?depth=${depth}`),
  checkKinship: (petId, otherPetId) => ApiClient.get(`/social/pedigree/${petId}/kinship/${otherPetId}`),

  // ===== M5 小游戏 =====
  getGames: (filters = {}) => {
    const qs = new URLSearchParams(filters).toString();
    return ApiClient.get(`/pet/games${qs ? '?' + qs : ''}`);
  },
  getGameDetail: (id) => ApiClient.get(`/pet/games/${id}`),
  startGame: (gameId, petId) => ApiClient.post(`/pet/games/${gameId}/start`, { petId }),
  submitGameResult: (gameId, petId, score, result) =>
    ApiClient.post(`/pet/games/${gameId}/submit`, { petId, score, result }),
  getGameRecords: (petId, limit = 20) => ApiClient.get(`/pet/games/records?petId=${petId}&limit=${limit}`),
  getGameLeaderboard: (gameId, limit = 20) => ApiClient.get(`/pet/games/${gameId}/leaderboard?limit=${limit}`),
};


// ===== ES Module 导出 + window 兼容暴露 =====
// 导出供其他模块 import
export {
  ApiClient,
  PetAPI,
  escapeHtml,
  showToast,
  updateNavAuth,
  logout,
  showLoading,
  hideLoading,
  withLoading,
  handleError,
  safeNum,
  safeStr,
};

// 同时挂载到 window，兼容 HTML 内联 onclick 事件
window.ApiClient = ApiClient;
window.PetAPI = PetAPI;
window.escapeHtml = escapeHtml;
window.showToast = showToast;
window.updateNavAuth = updateNavAuth;
window.logout = logout;
window.showLoading = showLoading;
window.hideLoading = hideLoading;
window.withLoading = withLoading;
window.handleError = handleError;
window.safeNum = safeNum;
window.safeStr = safeStr;
