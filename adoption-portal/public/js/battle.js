/**
 * 竞技场前端逻辑
 */
const BattleApp = {
  petId: null,
  pet: null,

  async init(petId) {
    this.petId = petId;
    await this.loadPetInfo();
    await this.matchOpponents();
    await this.loadRecords();
    await this.loadLeaderboard();
  },

  async loadPetInfo() {
    const res = await ApiClient.get(`/pets/${this.petId}`);
    if (!res || !res.data) {
      showToast('宠物不存在', 'error');
      return;
    }
    this.pet = res.data;
    const pet = this.pet;
    const battleStats = pet.battleStats || { win: 0, lose: 0, draw: 0, streak: 0, bestStreak: 0 };
    const species = pet.species || {};
    document.getElementById('petInfo').innerHTML = `
      <div style="display:flex;align-items:center;gap:20px;">
        <div style="font-size:64px;">${escapeHtml(species.emoji || '🐾')}</div>
        <div style="flex:1;">
          <h2 style="margin-bottom:4px;">${escapeHtml(pet.name)}</h2>
          <div style="color:#667eea;font-weight:600;">Lv.${pet.level} ${escapeHtml(species.name || '')}</div>
          <div style="margin-top:8px;display:flex;gap:16px;">
            <span>⚔️ 武力 ${pet.force || 5}</span>
            <span>🧠 智力 ${pet.intelligence || 5}</span>
            <span>✨ 魅力 ${pet.charm || 5}</span>
            <span style="color:#e74c3c;font-weight:700;">🔥 战斗力 ${pet.battlePower || 30}</span>
          </div>
          <div style="margin-top:8px;display:flex;gap:8px;">
            <span style="padding:2px 8px;background:#d4edda;border-radius:4px;font-size:12px;">胜 ${battleStats.win || 0}</span>
            <span style="padding:2px 8px;background:#f8d7da;border-radius:4px;font-size:12px;">负 ${battleStats.lose || 0}</span>
            <span style="padding:2px 8px;background:#fff3cd;border-radius:4px;font-size:12px;">平 ${battleStats.draw || 0}</span>
            <span style="padding:2px 8px;background:#ffe5b4;border-radius:4px;font-size:12px;">🔥 连胜 ${battleStats.streak || 0}</span>
            <span style="padding:2px 8px;background:#f3d9fa;border-radius:4px;font-size:12px;">🏆 最高 ${battleStats.bestStreak || 0}</span>
          </div>
        </div>
        <div style="text-align:center;">
          <div style="font-size:24px;font-weight:700;color:#f39c12;">💰 ${pet.coins}</div>
          <div style="font-size:12px;color:#999;">金币</div>
          <div style="font-size:24px;font-weight:700;color:#27ae60;margin-top:8px;">⚡ ${pet.stamina}</div>
          <div style="font-size:12px;color:#999;">体力</div>
        </div>
      </div>
    `;
  },

  async matchOpponents() {
    const res = await PetAPI.matchOpponents(this.petId);
    if (!res || !res.data) {
      showToast('匹配对手失败', 'error');
      return;
    }
    this.renderOpponents(res.data);
  },

  async loadOpponents() {
    const difficulty = document.getElementById('difficultyFilter').value;
    const res = await PetAPI.getOpponents(difficulty);
    if (!res || !res.data) return;
    this.renderOpponents(res.data);
  },

  renderOpponents(opponents) {
    const list = document.getElementById('opponentList');
    if (!opponents || opponents.length === 0) {
      list.innerHTML = '<p style="color:#999;">暂无可挑战的对手</p>';
      return;
    }
    const difficultyMap = {
      easy: { text: '🟢 简单', color: '#27ae60' },
      normal: { text: '🟡 普通', color: '#f39c12' },
      hard: { text: '🔴 困难', color: '#e74c3c' },
      elite: { text: '🟣 精英', color: '#9b59b6' },
      boss: { text: '💀 BOSS', color: '#2c3e50' },
    };
    list.innerHTML = opponents.map((opp) => {
      const diff = difficultyMap[opp.difficulty] || difficultyMap.normal;
      const attrs = opp.attrs || {};
      return `
        <div class="card" style="text-align:center;padding:16px;">
          <div style="font-size:48px;">${escapeHtml(opp.avatar || '🥷')}</div>
          <div style="font-size:18px;font-weight:600;margin:8px 0;">${escapeHtml(opp.name)}</div>
          <div style="color:${diff.color};font-weight:600;font-size:12px;margin-bottom:8px;">${diff.text}</div>
          <div style="font-size:14px;color:#e74c3c;font-weight:700;">战力 ${opp.powerLevel}</div>
          <div style="font-size:11px;color:#999;margin:4px 0;">
            ⚔️${attrs.force || 0} 🧠${attrs.intelligence || 0} ✨${attrs.charm || 0}
          </div>
          <div style="font-size:12px;color:#666;margin:8px 0;">奖励: 💰${opp.rewardCoins} + 📈${opp.rewardExp}</div>
          <button class="btn btn-primary" onclick="BattleApp.startBattle(${opp.id})">⚔️ 挑战</button>
        </div>
      `;
    }).join('');
  },

  async startBattle(opponentId) {
    if (!confirm('确认挑战？将消耗 20 体力与 10 饱食度')) return;
    const res = await PetAPI.startBattle(parseInt(this.petId), parseInt(opponentId));
    if (!res || res.code !== 0) {
      showToast(res ? res.message : '战斗失败', 'error');
      return;
    }
    this.showBattleResult(res.data);
    await this.loadPetInfo();
    await this.loadRecords();
    await this.loadLeaderboard();
  },

  showBattleResult(data) {
    const resultMap = {
      win: { text: '🎉 胜利', color: '#27ae60', emoji: '🏆' },
      lose: { text: '💔 失败', color: '#e74c3c', emoji: '😢' },
      draw: { text: '🤝 平局', color: '#f39c12', emoji: '😐' },
    };
    const r = resultMap[data.result] || resultMap.draw;
    const content = document.getElementById('battleContent');
    content.innerHTML = `
      <h2 style="text-align:center;color:${r.color};font-size:32px;margin:16px 0;">${r.emoji} ${r.text}</h2>
      <div style="text-align:center;margin:16px 0;font-size:14px;color:#666;">
        战力对比: 我方 ${data.record.petPower} vs 对手 ${data.record.oppPower}<br>
        胜率: ${(data.record.winRate * 100).toFixed(1)}%
      </div>
      ${data.coinsEarned > 0 || data.expEarned > 0 ? `
        <div style="text-align:center;margin:16px 0;">
          <div style="font-size:14px;color:#999;">获得奖励</div>
          <div style="font-size:24px;font-weight:700;color:#f39c12;">💰 +${data.coinsEarned}</div>
          <div style="font-size:20px;font-weight:700;color:#27ae60;">📈 +${data.expEarned} 经验</div>
          ${data.attrGained ? `
            <div style="margin-top:8px;color:#9b59b6;font-weight:600;">
              ✨ 战力加成: ⚔️+${data.attrGained.force || 0} 🧠+${data.attrGained.intelligence || 0} ✨+${data.attrGained.charm || 0}
            </div>
          ` : ''}
        </div>
      ` : ''}
      <div style="text-align:center;margin:16px 0;">
        <span style="padding:4px 12px;background:#ffe5b4;border-radius:4px;font-size:14px;">🔥 连胜 ${data.streak}</span>
      </div>
      <div style="text-align:center;">
        <button class="btn btn-primary" onclick="document.getElementById('battleModal').classList.remove('show')">关闭</button>
      </div>
    `;
    document.getElementById('battleModal').classList.add('show');
  },

  async loadRecords() {
    const res = await PetAPI.getBattleRecords(this.petId, 10);
    if (!res || !res.data) return;
    const list = document.getElementById('recordsList');
    if (res.data.length === 0) {
      list.innerHTML = '<p style="color:#999;text-align:center;padding:20px;">暂无战斗记录</p>';
      return;
    }
    const resultMap = {
      win: { text: '胜利', color: '#27ae60' },
      lose: { text: '失败', color: '#e74c3c' },
      draw: { text: '平局', color: '#f39c12' },
    };
    list.innerHTML = res.data.map((r) => {
      const res_ = resultMap[r.result] || resultMap.draw;
      const opp = r.opponent || {};
      return `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px solid #eee;">
          <div style="display:flex;align-items:center;gap:12px;">
            <span style="font-size:32px;">${escapeHtml(opp.avatar || '🥷')}</span>
            <div>
              <div style="font-weight:600;">vs ${escapeHtml(opp.name || '对手')}</div>
              <div style="font-size:12px;color:#999;">${new Date(r.foughtAt).toLocaleString('zh-CN')}</div>
            </div>
          </div>
          <div style="text-align:right;">
            <div style="color:${res_.color};font-weight:600;">${res_.text}</div>
            <div style="font-size:12px;color:#666;">💰 +${r.coinsEarned} | 📈 +${r.expEarned}</div>
          </div>
        </div>
      `;
    }).join('');
  },

  async loadLeaderboard() {
    const res = await PetAPI.getBattleLeaderboard(10);
    if (!res || !res.data) return;
    const list = document.getElementById('leaderboard');
    if (res.data.length === 0) {
      list.innerHTML = '<p style="color:#999;text-align:center;padding:20px;">暂无排行数据</p>';
      return;
    }
    list.innerHTML = res.data.map((pet, i) => {
      const stats = pet.battleStats || {};
      const species = pet.species || {};
      const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}`;
      return `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px solid #eee;">
          <div style="display:flex;align-items:center;gap:12px;">
            <span style="font-size:24px;width:32px;">${medal}</span>
            <span style="font-size:32px;">${escapeHtml(species.emoji || '🐾')}</span>
            <div>
              <div style="font-weight:600;">${escapeHtml(pet.name)}</div>
              <div style="font-size:12px;color:#999;">Lv.${pet.level}</div>
            </div>
          </div>
          <div style="text-align:right;">
            <div style="color:#e74c3c;font-weight:600;">🔥 ${pet.battlePower || 0}</div>
            <div style="font-size:12px;color:#666;">🏆 最高连胜 ${stats.bestStreak || 0}</div>
          </div>
        </div>
      `;
    }).join('');
  },
};
