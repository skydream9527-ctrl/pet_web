/**
 * 竞技场前端逻辑
 */
import { ApiClient, PetAPI, escapeHtml, showToast, showLoading, hideLoading, handleError, safeNum } from './api.js';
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
    showLoading('战斗中...');
    try {
      const res = await PetAPI.startBattle(parseInt(this.petId), parseInt(opponentId));
      if (!res || res.code !== 0) {
        handleError(res, '战斗失败');
        return;
      }
      await this.showBattleResult(res.data);
      await this.loadPetInfo();
      await this.loadRecords();
      await this.loadLeaderboard();
    } finally {
      hideLoading();
    }
  },

  async showBattleResult(data) {
    const resultMap = {
      win: { text: '🎉 胜利', color: '#27ae60', emoji: '🏆' },
      lose: { text: '💔 失败', color: '#e74c3c', emoji: '😢' },
      draw: { text: '🤝 平局', color: '#f39c12', emoji: '😐' },
    };
    const r = resultMap[data.result] || resultMap.draw;
    const content = document.getElementById('battleContent');
    const petPower = safeNum(data.record && data.record.petPower, this.pet.battlePower || 30);
    const oppPower = safeNum(data.record && data.record.oppPower, 30);
    const winRate = data.record && data.record.winRate ? data.record.winRate : 0.5;
    const petEmoji = (this.pet.species && this.pet.species.emoji) || '🐾';
    const petName = this.pet.name || '我方';
    const oppAvatar = (data.record && data.record.oppAvatar) || '🥷';
    const oppName = (data.record && data.record.oppName) || '对手';
    const coins = safeNum(data.coinsEarned, 0);
    const exp = safeNum(data.expEarned, 0);
    const streak = safeNum(data.streak, 0);
    const attrGained = data.attrGained || {};

    // 第1阶段：展示双方对阵
    content.innerHTML = `
      <div class="battle-arena">
        <div class="battle-side battle-left">
          <div class="battle-emoji battle-pet-emoji">${escapeHtml(petEmoji)}</div>
          <div class="battle-name">${escapeHtml(petName)}</div>
          <div class="battle-power">⚔️ ${petPower}</div>
          <div class="hp-bar"><div class="hp-fill hp-pet" style="width:100%"></div></div>
        </div>
        <div class="battle-vs">VS</div>
        <div class="battle-side battle-right">
          <div class="battle-emoji battle-opp-emoji">${escapeHtml(oppAvatar)}</div>
          <div class="battle-name">${escapeHtml(oppName)}</div>
          <div class="battle-power">⚔️ ${oppPower}</div>
          <div class="hp-bar"><div class="hp-fill hp-opp" style="width:100%"></div></div>
        </div>
      </div>
      <div class="battle-log" id="battleLog"></div>
    `;
    document.getElementById('battleModal').classList.add('show');

    const logEl = document.getElementById('battleLog');
    const addLog = (text, cls = '') => {
      const div = document.createElement('div');
      div.className = `log-line ${cls}`;
      div.textContent = text;
      logEl.appendChild(div);
      logEl.scrollTop = logEl.scrollHeight;
    };
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

    // 第2阶段：回合动画
    await sleep(300);
    addLog(`⚔️ 战斗开始！${petName} vs ${oppName}`, 'log-start');
    await sleep(500);

    // 模拟 3 回合
    const rounds = 3;
    let petHpPct = 100;
    let oppHpPct = 100;
    const petHpLoss = Math.min(80, (1 - winRate) * 60);  // 我方损失 HP
    const oppHpLoss = Math.min(95, winRate * 80);  // 对手损失 HP

    for (let i = 1; i <= rounds; i++) {
      addLog(`【第 ${i} 回合】`, 'log-round');
      await sleep(400);

      // 我方攻击
      const myDmg = Math.round(oppHpLoss / rounds + Math.random() * 5);
      addLog(`💥 ${petName} 发起攻击，造成 ${myDmg} 点伤害！`, 'log-attack');
      oppHpPct = Math.max(0, oppHpPct - (myDmg / oppPower * 100));
      const oppHpFill = document.querySelector('.hp-opp');
      if (oppHpFill) oppHpFill.style.width = oppHpPct + '%';
      document.querySelector('.battle-opp-emoji').classList.add('shake');
      await sleep(500);
      document.querySelector('.battle-opp-emoji').classList.remove('shake');
      await sleep(200);

      // 对手反击
      const oppDmg = Math.round(petHpLoss / rounds + Math.random() * 5);
      addLog(`💥 ${oppName} 反击，造成 ${oppDmg} 点伤害！`, 'log-defense');
      petHpPct = Math.max(0, petHpPct - (oppDmg / petPower * 100));
      const petHpFill = document.querySelector('.hp-pet');
      if (petHpFill) petHpFill.style.width = petHpPct + '%';
      document.querySelector('.battle-pet-emoji').classList.add('shake');
      await sleep(500);
      document.querySelector('.battle-pet-emoji').classList.remove('shake');
      await sleep(300);
    }

    // 第3阶段：结果展示
    await sleep(500);
    addLog(`✨ 战斗结束！`, 'log-end');
    await sleep(800);

    content.innerHTML = `
      <h2 class="battle-result-title" style="color:${r.color};">${r.emoji} ${r.text}</h2>
      <div class="battle-compare">
        <div>我方战力: <strong>${petPower}</strong></div>
        <div>对手战力: <strong>${oppPower}</strong></div>
        <div>胜率: <strong>${(winRate * 100).toFixed(1)}%</strong></div>
      </div>
      ${(coins > 0 || exp > 0) ? `
        <div class="battle-rewards">
          <div class="rewards-title">获得奖励</div>
          ${coins > 0 ? `<div class="reward-item reward-coins">💰 +${coins}</div>` : ''}
          ${exp > 0 ? `<div class="reward-item reward-exp">📈 +${exp} 经验</div>` : ''}
          ${attrGained.force || attrGained.intelligence || attrGained.charm ? `
            <div class="reward-item reward-attr">
              ✨ 战力加成: ⚔️+${safeNum(attrGained.force, 0)} 🧠+${safeNum(attrGained.intelligence, 0)} ✨+${safeNum(attrGained.charm, 0)}
            </div>
          ` : ''}
        </div>
      ` : ''}
      <div class="battle-streak">
        <span class="streak-badge">🔥 连胜 ${streak}</span>
      </div>
      <div class="battle-actions">
        <button class="btn btn-primary" onclick="document.getElementById('battleModal').classList.remove('show')">关闭</button>
      </div>
    `;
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


// ===== ES Module 导出 + window 兼容暴露 =====
window.BattleApp = BattleApp;
export { BattleApp };
