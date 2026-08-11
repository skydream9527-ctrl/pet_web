/**
 * 电子宠物养成前端主逻辑
 */
import { ApiClient, escapeHtml, showToast, showLoading, hideLoading, handleError, safeNum } from './api.js';

const PetGameApp = {
  selectedSpecies: null,
  selectedColor: null,
  currentPetId: null,
  myPets: [],

  // ===== 我的宠物列表 =====
  async renderMyPets() {
    const res = await ApiClient.get('/pets');
    if (!res || !res.data) return;
    this.myPets = res.data;
    const grid = document.getElementById('petGrid');
    const empty = document.getElementById('emptyState');

    if (res.data.length === 0) {
      grid.innerHTML = '';
      empty.style.display = 'block';
      return;
    }
    empty.style.display = 'none';

    grid.innerHTML = res.data.map((pet) => {
      const species = pet.species || {};
      const stats = pet.realtimeStats || {};
      const satiety = stats.satiety !== undefined ? stats.satiety : pet.satiety;
      const mood = stats.mood !== undefined ? stats.mood : pet.mood;
      const stamina = stats.stamina !== undefined ? stats.stamina : pet.stamina;
      const statusMap = { idle: '空闲', busy: '忙碌中', sleeping: '睡眠中' };
      const emoji = species.emoji || '🐾';
      return `
        <div class="pet-card" onclick="window.location.href='/pet-detail.html?id=${pet.id}'">
          <span class="pet-status-badge ${pet.status}">${statusMap[pet.status] || pet.status}</span>
          <span class="pet-emoji">${escapeHtml(emoji)}</span>
          <div class="pet-name">${escapeHtml(pet.name)}</div>
          <div class="pet-level">Lv.${pet.level} ${species.name || ''}</div>
          <div class="pet-stats">
            <div class="pet-stat">
              <div class="pet-stat-value">💰${pet.coins}</div>
              <div class="pet-stat-label">金币</div>
            </div>
            <div class="pet-stat">
              <div class="pet-stat-value">🍖${Math.floor(satiety)}</div>
              <div class="pet-stat-label">饱食度</div>
            </div>
            <div class="pet-stat">
              <div class="pet-stat-value">😊${Math.floor(mood)}</div>
              <div class="pet-stat-label">心情</div>
            </div>
            <div class="pet-stat">
              <div class="pet-stat-value">⚡${Math.floor(stamina)}</div>
              <div class="pet-stat-label">体力</div>
            </div>
          </div>
          <div class="pet-stats" style="margin-top:8px;">
            <div class="pet-stat">
              <div class="pet-stat-value" style="color:#e74c3c;">⚔️${pet.battlePower || 30}</div>
              <div class="pet-stat-label">战斗力</div>
            </div>
            <div class="pet-stat">
              <div class="pet-stat-value" style="color:#f39c12;">🔥${(pet.battleStats && pet.battleStats.streak) || 0}</div>
              <div class="pet-stat-label">连胜</div>
            </div>
          </div>
          <div class="stat-bar"><div class="stat-bar-fill satiety" style="width:${satiety}%"></div></div>
          <div style="height:4px"></div>
          <div class="stat-bar"><div class="stat-bar-fill mood" style="width:${mood}%"></div></div>
          <div style="height:4px"></div>
          <div class="stat-bar"><div class="stat-bar-fill stamina" style="width:${stamina}%"></div></div>
        </div>
      `;
    }).join('');
  },

  // ===== 领养页 =====
  async renderSpeciesList() {
    const res = await ApiClient.get('/pets/species');
    if (!res || !res.data) return;
    const grid = document.getElementById('speciesGrid');
    const rarityMap = { common: '普通', rare: '稀有', epic: '史诗', legendary: '传说' };
    grid.innerHTML = res.data.map((sp) => {
      const colors = sp.availableColors || [];
      const colorsHtml = colors.map((c) => `<span style="display:inline-block;width:16px;height:16px;background:${c};border-radius:50%;margin-right:4px;border:1px solid #ddd;"></span>`).join('');
      const costClass = sp.adoptCost == 0 ? 'free' : '';
      const costText = sp.adoptCost == 0 ? '免费' : `${sp.adoptCost} 金币`;
      return `
        <div class="species-card" onclick="PetGameApp.openAdoptModal(${sp.id})">
          <span class="species-emoji">${escapeHtml(sp.emoji)}</span>
          <div class="species-name">${escapeHtml(sp.name)}</div>
          <div class="species-rarity ${sp.rarity}">${rarityMap[sp.rarity] || sp.rarity}</div>
          <div class="species-cost ${costClass}">${costText}</div>
          <div style="margin:8px 0;">${colorsHtml}</div>
          <div class="species-desc">${escapeHtml(sp.description || '')}</div>
        </div>
      `;
    }).join('');
  },

  async openAdoptModal(speciesId) {
    const res = await ApiClient.get(`/pets/species/${speciesId}`);
    if (!res || !res.data) return;
    this.selectedSpecies = res.data;
    this.selectedColor = (res.data.availableColors || [])[0] || null;

    // 渲染颜色选择器
    const picker = document.getElementById('colorPicker');
    const colors = res.data.availableColors || [];
    picker.innerHTML = colors.map((c, i) => 
      `<div class="color-option ${i === 0 ? 'selected' : ''}" style="background:${c}" onclick="PetGameApp.selectColor('${c}', this)"></div>`
    ).join('');

    // 渲染支付宠物下拉
    const payerSelect = document.getElementById('payerPet');
    const petsRes = await ApiClient.get('/pets');
    if (petsRes && petsRes.data) {
      const pets = petsRes.data;
      if (pets.length > 0 && res.data.adoptCost > 0) {
        payerSelect.innerHTML = pets.map((p) => 
          `<option value="${p.id}">${escapeHtml(p.name)} (💰${p.coins})</option>`
        ).join('');
      } else {
        payerSelect.innerHTML = '<option value="">首只免费 / 无需支付</option>';
      }
    }

    // 显示费用
    const costInfo = document.getElementById('adoptCostInfo');
    costInfo.textContent = res.data.adoptCost > 0 ? `领养费用: ${res.data.adoptCost} 金币` : '首只免费';

    document.getElementById('adoptModal').classList.add('show');
  },

  selectColor(color, el) {
    this.selectedColor = color;
    document.querySelectorAll('.color-option').forEach((e) => e.classList.remove('selected'));
    el.classList.add('selected');
  },

  closeAdoptModal() {
    document.getElementById('adoptModal').classList.remove('show');
  },

  async confirmAdopt() {
    const name = document.getElementById('petName').value.trim();
    if (!name) { showToast('请输入宠物昵称', 'error'); return; }
    if (!this.selectedSpecies) return;

    const body = {
      speciesId: this.selectedSpecies.id,
      name,
      appearance: { color: this.selectedColor },
    };
    const payerPetId = document.getElementById('payerPet').value;
    if (payerPetId) body.petId = parseInt(payerPetId, 10);

    const res = await ApiClient.post('/pets/adopt', body);
    if (res && res.code === 0) {
      showToast('领养成功！', 'success');
      setTimeout(() => { window.location.href = '/'; }, 800);
    } else {
      showToast(res ? res.message : '领养失败', 'error');
    }
  },

  // ===== 宠物详情 =====
  async renderPetDetail(petId) {
    this.currentPetId = petId;
    const res = await ApiClient.get(`/pets/${petId}`);
    if (!res || !res.data) {
      showToast('宠物不存在', 'error');
      return;
    }
    const pet = res.data;
    const species = pet.species || {};
    const stats = pet.realtimeStats || {};
    const satiety = stats.satiety !== undefined ? stats.satiety : pet.satiety;
    const mood = stats.mood !== undefined ? stats.mood : pet.mood;
    const stamina = stats.stamina !== undefined ? stats.stamina : pet.stamina;
    const statusMap = { idle: '空闲', busy: '忙碌中', sleeping: '睡眠中' };

    const container = document.getElementById('petDetail');
    // 战力面板
    const battleStats = pet.battleStats || { win: 0, lose: 0, draw: 0, streak: 0, bestStreak: 0 };
    const attrCap = 10 + pet.level * 5;
    const forcePct = Math.min(100, (pet.force / attrCap) * 100);
    const intelPct = Math.min(100, (pet.intelligence / attrCap) * 100);
    const charmPct = Math.min(100, (pet.charm / attrCap) * 100);

    const battlePanelHtml = `
      <div class="card" style="margin-top:20px;">
        <h3 style="margin-bottom:16px;">⚔️ 战力面板</h3>
        <div class="grid grid-3" style="margin-bottom:16px;">
          <div style="text-align:center;">
            <div style="font-size:24px;font-weight:700;color:#e74c3c;">⚔️ ${pet.force || 5}</div>
            <div style="font-size:12px;color:#999;">武力 / ${attrCap}</div>
            <div class="stat-bar" style="margin-top:4px;"><div class="stat-bar-fill" style="width:${forcePct}%;background:#e74c3c;"></div></div>
          </div>
          <div style="text-align:center;">
            <div style="font-size:24px;font-weight:700;color:#3498db;">🧠 ${pet.intelligence || 5}</div>
            <div style="font-size:12px;color:#999;">智力 / ${attrCap}</div>
            <div class="stat-bar" style="margin-top:4px;"><div class="stat-bar-fill" style="width:${intelPct}%;background:#3498db;"></div></div>
          </div>
          <div style="text-align:center;">
            <div style="font-size:24px;font-weight:700;color:#9b59b6;">✨ ${pet.charm || 5}</div>
            <div style="font-size:12px;color:#999;">魅力 / ${attrCap}</div>
            <div class="stat-bar" style="margin-top:4px;"><div class="stat-bar-fill" style="width:${charmPct}%;background:#9b59b6;"></div></div>
          </div>
        </div>
        <div style="display:flex;justify-content:space-around;padding:12px 0;border-top:1px solid #eee;">
          <div>总战力: <strong style="color:#f39c12;">${pet.totalForce || 15}</strong></div>
          <div>战斗力: <strong style="color:#e74c3c;">${pet.battlePower || 30}</strong></div>
          <div>连胜: <strong style="color:#e67e22;">🔥 ${battleStats.streak || 0}</strong></div>
          <div>最高连胜: <strong>${battleStats.bestStreak || 0}</strong></div>
        </div>
        <div style="display:flex;gap:8px;justify-content:center;margin-top:12px;">
          <span style="padding:4px 8px;background:#d4edda;border-radius:4px;font-size:12px;">胜 ${battleStats.win || 0}</span>
          <span style="padding:4px 8px;background:#f8d7da;border-radius:4px;font-size:12px;">负 ${battleStats.lose || 0}</span>
          <span style="padding:4px 8px;background:#fff3cd;border-radius:4px;font-size:12px;">平 ${battleStats.draw || 0}</span>
        </div>
        <div style="text-align:center;margin-top:16px;">
          <a href="/battle.html?petId=${pet.id}" class="btn btn-primary">⚔️ 前往竞技场</a>
        </div>
      </div>
    `;
    container.innerHTML = `
      <div class="card">
        <div style="text-align:center;margin-bottom:24px;">
          <div style="font-size:96px;">${escapeHtml(species.emoji || '🐾')}</div>
          <h2 style="margin:8px 0;">${escapeHtml(pet.name)}</h2>
          <div style="color:#667eea;font-weight:600;">Lv.${pet.level} ${escapeHtml(species.name || '')}</div>
          <div style="margin-top:8px;">
            <span class="pet-status-badge ${pet.status}">${statusMap[pet.status] || pet.status}</span>
          </div>
        </div>

        <div class="grid grid-4">
          <div style="text-align:center;">
            <div style="font-size:24px;font-weight:700;color:#f39c12;">💰 ${pet.coins}</div>
            <div style="font-size:12px;color:#999;">金币</div>
          </div>
          <div style="text-align:center;">
            <div style="font-size:24px;font-weight:700;color:#27ae60;">📈 ${pet.exp}</div>
            <div style="font-size:12px;color:#999;">当前经验</div>
          </div>
          <div style="text-align:center;">
            <div style="font-size:24px;font-weight:700;">🍖 ${Math.floor(satiety)}/100</div>
            <div style="font-size:12px;color:#999;">饱食度</div>
          </div>
          <div style="text-align:center;">
            <div style="font-size:24px;font-weight:700;">😊 ${Math.floor(mood)}/100</div>
            <div style="font-size:12px;color:#999;">心情</div>
          </div>
        </div>

        <div style="margin:24px 0;">
          <div class="progress-label"><span>饱食度</span><span>${Math.floor(satiety)}%</span></div>
          <div class="stat-bar"><div class="stat-bar-fill satiety" style="width:${satiety}%"></div></div>
          <div class="progress-label"><span>心情</span><span>${Math.floor(mood)}%</span></div>
          <div class="stat-bar"><div class="stat-bar-fill mood" style="width:${mood}%"></div></div>
          <div class="progress-label"><span>体力</span><span>${Math.floor(stamina)}%</span></div>
          <div class="stat-bar"><div class="stat-bar-fill stamina" style="width:${stamina}%"></div></div>
        </div>

        ${battlePanelHtml}
        <div class="interaction-panel">
          <div class="interaction-btn" onclick="PetGameApp.openUseItemModal('feed')">
            <span class="btn-icon">🍖</span>
            <div class="btn-label">喂食</div>
            <div class="btn-desc">消耗食物恢复饱食度</div>
          </div>
          <div class="interaction-btn" onclick="PetGameApp.openUseItemModal('play')">
            <span class="btn-icon">🎾</span>
            <div class="btn-label">玩耍</div>
            <div class="btn-desc">消耗玩具恢复心情</div>
          </div>
          <div class="interaction-btn" onclick="window.location.href='/tasks.html'">
            <span class="btn-icon">📋</span>
            <div class="btn-label">派遣任务</div>
            <div class="btn-desc">做任务赚金币</div>
          </div>
          <div class="interaction-btn" onclick="window.location.href='/courses.html?petId=${pet.id}'">
            <span class="btn-icon">📚</span>
            <div class="btn-label">学习课程</div>
            <div class="btn-desc">提升战力属性</div>
          </div>
          <div class="interaction-btn" onclick="window.location.href='/jobs.html?petId=${pet.id}'">
            <span class="btn-icon">💼</span>
            <div class="btn-label">打工赚钱</div>
            <div class="btn-desc">消耗体力赚金币</div>
          </div>
          <div class="interaction-btn" onclick="window.open('http://localhost:3000', '_blank')">
            <span class="btn-icon">🛒</span>
            <div class="btn-label">去商店</div>
            <div class="btn-desc">购买食物和玩具</div>
          </div>
          <div class="interaction-btn" onclick="window.location.href='/cosmetics.html?petId=${pet.id}'">
            <span class="btn-icon">🎨</span>
            <div class="btn-label">装扮</div>
            <div class="btn-desc">购买和装备</div>
          </div>
          <div class="interaction-btn" onclick="window.location.href='/marriage.html?petId=${pet.id}'">
            <span class="btn-icon">💕</span>
            <div class="btn-label">婚姻</div>
            <div class="btn-desc">结婚培育后代</div>
          </div>
          <div class="interaction-btn" onclick="window.location.href='/pedigree.html?petId=${pet.id}'">
            <span class="btn-icon">🌳</span>
            <div class="btn-label">族谱</div>
            <div class="btn-desc">查看祖先</div>
          </div>
        </div>

        <div style="margin-top:24px;text-align:center;">
          <button class="btn btn-danger" onclick="PetGameApp.abandonPet(${pet.id})">放弃这只宠物</button>
        </div>
      </div>
    `;
  },

  async openUseItemModal(action) {
    const title = action === 'feed' ? '选择食物' : '选择玩具';
    document.getElementById('useItemTitle').textContent = title;
    const res = await ApiClient.get('/shop/items');
    if (!res || !res.data) return;
    const items = res.data.filter((i) => {
      const type = i.product ? i.product.type : '';
      return action === 'feed' ? type === 'food' : type === 'toy';
    });

    const list = document.getElementById('inventoryList');
    if (items.length === 0) {
      list.innerHTML = `<div class="empty-state"><span class="empty-icon">📦</span><p>暂无${title}，去商店购买吧</p><a href="http://localhost:3000" target="_blank" class="btn btn-primary">去商店</a></div>`;
    } else {
      list.innerHTML = items.map((item) => {
        const p = item.product || {};
        const effect = p.effect || {};
        const effectText = effect.target ? `+${effect.value} ${effect.target === 'satiety' ? '饱食度' : '心情'}` : '';
        return `
          <div class="inventory-item">
            <span class="item-emoji">${escapeHtml(p.image || '📦')}</span>
            <div class="item-info">
              <div class="item-name">${escapeHtml(p.name)}</div>
              <div class="item-qty">x${item.quantity}</div>
              <div class="item-effect">${effectText}</div>
            </div>
            <button class="btn btn-primary" onclick="PetGameApp.useItem(${item.productId}, '${action}')">使用</button>
          </div>
        `;
      }).join('');
    }
    document.getElementById('useItemModal').classList.add('show');
  },

  async useItem(productId, action) {
    const res = await ApiClient.post(`/pets/${this.currentPetId}/${action}`, { productId });
    if (res && res.code === 0) {
      showToast(action === 'feed' ? '喂食成功！' : '玩耍成功！', 'success');
      document.getElementById('useItemModal').classList.remove('show');
      this.renderPetDetail(this.currentPetId);
    } else {
      showToast(res ? res.message : '操作失败', 'error');
    }
  },

  async abandonPet(petId) {
    if (!confirm('确定放弃这只宠物吗？此操作不可恢复')) return;
    const res = await ApiClient.delete(`/pets/${petId}`);
    if (res && res.code === 0) {
      showToast('已放弃宠物', 'info');
      setTimeout(() => { window.location.href = '/'; }, 800);
    } else {
      showToast(res ? res.message : '操作失败', 'error');
    }
  },

  // ===== 任务大厅 =====
  async renderTaskPage() {
    await this.renderTaskList();
    await this.renderPetSelector();
  },

  async renderTaskList() {
    const res = await ApiClient.get('/tasks');
    if (!res || !res.data) return;
    const list = document.getElementById('taskList');
    const difficultyMap = { easy: '简单', normal: '普通', hard: '困难' };
    list.innerHTML = res.data.map((task) => {
      const durationMin = Math.floor(task.duration / 60);
      const durationSec = task.duration % 60;
      const durationText = durationMin > 0 ? `${durationMin}分${durationSec}秒` : `${durationSec}秒`;
      return `
        <div class="task-card">
          <div class="task-header">
            <div class="task-name">${escapeHtml(task.name)}</div>
            <div class="task-difficulty ${task.difficulty}">${difficultyMap[task.difficulty] || task.difficulty}</div>
          </div>
          <div class="task-info">
            <span>⏱️ ${durationText}</span>
            <span>⚡ 消耗 ${task.staminaCost} 体力</span>
            <span>🍖 需求 ${task.minSatiety} 饱食度</span>
            <span>📈 需求 Lv.${task.requiredLevel}</span>
          </div>
          <div class="task-desc">${escapeHtml(task.description || '')}</div>
          <div class="task-reward">奖励: 💰${task.coinReward} 金币 + 📈${task.expReward} 经验</div>
        </div>
      `;
    }).join('');
  },

  async renderPetSelector() {
    const res = await ApiClient.get('/pets');
    if (!res || !res.data) return;
    this.myPets = res.data;
    const container = document.getElementById('petSelector');
    if (res.data.length === 0) {
      container.innerHTML = '<div class="empty-state"><span class="empty-icon">🐾</span><p>请先领养宠物</p><a href="/adopt.html" class="btn btn-primary">去领养</a></div>';
      return;
    }
    container.innerHTML = res.data.map((pet) => {
      const species = pet.species || {};
      return `
        <div class="pet-card" onclick="PetGameApp.selectPetForTask(${pet.id})">
          <span class="pet-emoji">${escapeHtml(species.emoji || '🐾')}</span>
          <div class="pet-name">${escapeHtml(pet.name)}</div>
          <div class="pet-level">Lv.${pet.level}</div>
        </div>
      `;
    }).join('');
  },

  async selectPetForTask(petId) {
    this.currentPetId = petId;
    // 加载该宠物的派遣记录
    const [petsRes, assignmentsRes] = await Promise.all([
      ApiClient.get(`/pets/${petId}`),
      ApiClient.get(`/tasks/${petId}/assignments`),
    ]);
    
    if (!petsRes || !petsRes.data) return;
    const pet = petsRes.data;
    const assignments = (assignmentsRes && assignmentsRes.data) || [];

    // 弹窗显示任务列表
    const tasksRes = await ApiClient.get('/tasks');
    const tasks = (tasksRes && tasksRes.data) || [];
    const statusMap = { in_progress: '进行中', completed: '已完成', failed: '失败', cancelled: '已取消' };

    const content = document.getElementById('assignContent');
    const species = pet.species || {};
    content.innerHTML = `
      <div style="text-align:center;margin-bottom:20px;">
        <div style="font-size:64px;">${escapeHtml(species.emoji || '🐾')}</div>
        <h3>${escapeHtml(pet.name)} (Lv.${pet.level})</h3>
        <p>💰 ${pet.coins} 金币 | ⚡ ${pet.stamina} 体力 | 🍖 ${pet.satiety} 饱食度</p>
        ${pet.status === 'busy' ? '<div style="color:#f39c12;margin-top:8px;">宠物忙碌中，无法接受新任务</div>' : ''}
      </div>
      ${pet.status === 'idle' ? `
        <h4 style="margin:16px 0 8px;">可派遣任务</h4>
        ${tasks.filter((t) => pet.level >= t.requiredLevel).map((task) => {
          const durationMin = Math.floor(task.duration / 60);
          return `
            <div class="task-card">
              <div class="task-header">
                <div class="task-name">${escapeHtml(task.name)}</div>
                <button class="btn btn-primary" onclick="PetGameApp.assignTask(${pet.id}, ${task.id})">派遣</button>
              </div>
              <div class="task-info">
                <span>⏱️ ${durationMin}分</span>
                <span>⚡ ${task.staminaCost}</span>
                <span>💰 ${task.coinReward}</span>
                <span>📈 ${task.expReward}</span>
              </div>
              <div class="task-desc">${escapeHtml(task.description || '')}</div>
            </div>
          `;
        }).join('') || '<p style="color:#999;">暂无可派遣的任务</p>'}
      ` : ''}
      <h4 style="margin:20px 0 8px;">派遣记录</h4>
      ${assignments.length === 0 ? '<p style="color:#999;">暂无派遣记录</p>' : assignments.map((a) => {
        const snapshot = a.taskSnapshot || {};
        const completes = new Date(a.completesAt);
        const now = new Date();
        const isCompleted = a.status === 'completed';
        const isInProgress = a.status === 'in_progress';
        const canClaim = (isInProgress && completes <= now) || (isCompleted && !a.rewardClaimed);
        const progress = isInProgress ? Math.min(100, Math.max(0, ((now - new Date(a.startedAt)) / (completes - new Date(a.startedAt))) * 100)) : 100;
        return `
          <div class="task-card">
            <div class="task-header">
              <div class="task-name">${escapeHtml(snapshot.name || '任务')}</div>
              <div class="task-difficulty ${a.status === 'completed' ? 'easy' : 'normal'}">${statusMap[a.status] || a.status}</div>
            </div>
            ${isInProgress ? `
              <div class="progress-container">
                <div class="progress-label"><span>进度</span><span>${Math.floor(progress)}%</span></div>
                <div class="progress-bar"><div class="progress-fill" style="width:${progress}%"></div></div>
                <div style="font-size:12px;color:#888;margin-top:4px;">${completes <= now ? '已完成，可领取奖励' : '预计 ' + completes.toLocaleString('zh-CN') + ' 完成'}</div>
              </div>
            ` : ''}
            <div class="task-info">
              <span>💰 ${snapshot.coinReward || 0}</span>
              <span>📈 ${snapshot.expReward || 0}</span>
            </div>
            ${canClaim ? `<button class="btn btn-success" onclick="PetGameApp.claimReward(${a.id})">领取奖励</button>` : ''}
            ${isInProgress && !canClaim ? `<button class="btn btn-danger" onclick="PetGameApp.cancelAssignment(${a.id})">取消</button>` : ''}
          </div>
        `;
      }).join('')}
    `;

    document.getElementById('assignModal').classList.add('show');
  },

  async assignTask(petId, taskId) {
    const res = await ApiClient.post(`/tasks/${petId}/assign`, { taskId });
    if (res && res.code === 0) {
      showToast('任务已派遣', 'success');
      // 刷新弹窗
      this.selectPetForTask(petId);
    } else {
      showToast(res ? res.message : '派遣失败', 'error');
    }
  },

  async claimReward(assignmentId) {
    const res = await ApiClient.post(`/tasks/assignments/${assignmentId}/claim`);
    if (res && res.code === 0) {
      const data = res.data || {};
      const levelUp = data.levelResult && data.levelResult.leveledUp;
      showToast(`奖励已领取: +${data.coinReward || 0}金币 +${data.expReward || 0}经验${levelUp ? ' 🎉升级了！' : ''}`, 'success');
      this.selectPetForTask(this.currentPetId);
    } else {
      showToast(res ? res.message : '领取失败', 'error');
    }
  },

  async cancelAssignment(assignmentId) {
    if (!confirm('确定取消此任务？不退还体力')) return;
    const res = await ApiClient.post(`/tasks/assignments/${assignmentId}/cancel`);
    if (res && res.code === 0) {
      showToast('已取消任务', 'info');
      this.selectPetForTask(this.currentPetId);
    } else {
      showToast(res ? res.message : '取消失败', 'error');
    }
  },
};


// ===== ES Module 导出 + window 兼容暴露 =====
window.PetGameApp = PetGameApp;
export { PetGameApp };
