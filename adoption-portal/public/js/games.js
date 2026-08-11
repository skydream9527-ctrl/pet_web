/**
 * 小游戏中心前端逻辑
 * 实现猜拳游戏和骰子比大小两个游戏的简易前端玩法
 */
import { ApiClient, PetAPI, escapeHtml, showToast, showLoading, hideLoading, safeNum, safeStr } from './api.js';
const GameApp = {
  petId: null,
  pet: null,
  currentGame: null,

  async init(petId) {
    this.petId = petId;
    await this.loadPetInfo();
    await this.loadGames();
    await this.loadRecords();
  },

  async loadPetInfo() {
    const res = await ApiClient.get(`/pets/${this.petId}`);
    if (!res || !res.data) return;
    this.pet = res.data;
    const pet = this.pet;
    const species = pet.species || {};
    document.getElementById('petInfo').innerHTML = `
      <div style="display:flex;align-items:center;gap:20px;">
        <div style="font-size:64px;">${escapeHtml(species.emoji || '🐾')}</div>
        <div style="flex:1;">
          <h2 style="margin-bottom:4px;">${escapeHtml(pet.name)}</h2>
          <div style="color:#667eea;font-weight:600;">Lv.${pet.level}</div>
          <div style="margin-top:8px;display:flex;gap:16px;font-size:13px;">
            <span>💰 ${pet.coins} 金币</span>
            <span>⚡ ${pet.stamina} 体力</span>
            <span>🍖 ${pet.satiety} 饱食度</span>
          </div>
        </div>
      </div>
    `;
  },

  async loadGames() {
    const res = await PetAPI.getGames();
    if (!res || !res.data) return;
    const list = document.getElementById('gameList');
    if (res.data.length === 0) {
      list.innerHTML = '<p style="color:#999;">暂无游戏</p>';
      return;
    }
    list.innerHTML = res.data.map((game) => {
      const canPlay = this.pet && this.pet.level >= (game.requireLevel || 1);
      return `
        <div class="card" style="padding:16px;text-align:center;">
          <div style="font-size:48px;">${escapeHtml(game.emoji || game.type === 'rps' ? '✊' : '🎲')}</div>
          <div style="font-weight:600;margin:8px 0;">${escapeHtml(game.name)}</div>
          <div style="font-size:12px;color:#666;margin-bottom:8px;">${escapeHtml(game.description || '')}</div>
          <div style="font-size:12px;color:#666;margin-bottom:8px;">
            <div>要求: Lv.${game.requireLevel || 1}+</div>
            <div>消耗: ⚡${game.staminaCost || 0} / 🍖${game.satietyCost || 0}</div>
            <div>奖励: 💰${game.rewardCoinsMin || 0}-${game.rewardCoinsMax || 0} / 📈${game.rewardExpMin || 0}-${game.rewardExpMax || 0}</div>
            <div style="color:#27ae60;">每日免费 ${game.dailyFreeLimit || 0} 次</div>
          </div>
          <button class="btn ${canPlay ? 'btn-primary' : ''}" ${canPlay ? '' : 'disabled'} onclick="GameApp.startGame(${game.id})">
            ${canPlay ? '🎮 开始游戏' : '等级不足'}
          </button>
        </div>
      `;
    }).join('');
  },

  async startGame(gameId) {
    const res = await PetAPI.startGame(gameId, parseInt(this.petId));
    if (!res || res.code !== 0) {
      showToast(res ? res.message : '开始失败', 'error');
      return;
    }
    this.currentGame = res.data.game;
    this.currentGame.id = gameId;
    this.showGameUI(this.currentGame, res.data.isFreePlay, res.data.remainingFreePlays);
  },

  showGameUI(game, isFreePlay, remainingFree) {
    const content = document.getElementById('gameContent');
    const isRps = game.type === 'rps' || game.id === 1 || game.name.includes('猜拳');
    
    if (isRps) {
      content.innerHTML = `
        <h2 style="text-align:center;">✊ 猜拳游戏</h2>
        <p style="text-align:center;color:#666;margin:8px 0 16px;">选择你的出招</p>
        <div style="display:flex;justify-content:center;gap:16px;margin:24px 0;">
          <button class="btn btn-primary" style="font-size:48px;padding:16px;" onclick="GameApp.playRps('rock')">✊</button>
          <button class="btn btn-primary" style="font-size:48px;padding:16px;" onclick="GameApp.playRps('paper')">✋</button>
          <button class="btn btn-primary" style="font-size:48px;padding:16px;" onclick="GameApp.playRps('scissors')">✌️</button>
        </div>
        <div style="text-align:center;font-size:13px;color:#999;">
          ${isFreePlay ? `免费次数剩余 ${remainingFree}` : '本次消耗 10 金币'}
        </div>
        <div id="rpsResult" style="text-align:center;margin-top:16px;"></div>
      `;
    } else {
      content.innerHTML = `
        <h2 style="text-align:center;">🎲 骰子比大小</h2>
        <p style="text-align:center;color:#666;margin:8px 0 16px;">点数大者胜</p>
        <div style="text-align:center;margin:24px 0;">
          <button class="btn btn-primary btn-large" onclick="GameApp.playDice()">🎲 掷骰子</button>
        </div>
        <div style="text-align:center;font-size:13px;color:#999;">
          ${isFreePlay ? `免费次数剩余 ${remainingFree}` : '本次消耗 10 金币'}
        </div>
        <div id="diceResult" style="text-align:center;margin-top:16px;"></div>
      `;
    }
    
    document.getElementById('gameModal').classList.add('show');
  },

  async playRps(choice) {
    const choices = ['rock', 'paper', 'scissors'];
    const choiceEmoji = { rock: '✊', paper: '✋', scissors: '✌️' };
    const aiChoice = choices[Math.floor(Math.random() * 3)];
    
    let result;
    if (choice === aiChoice) result = 'draw';
    else if (
      (choice === 'rock' && aiChoice === 'scissors') ||
      (choice === 'paper' && aiChoice === 'rock') ||
      (choice === 'scissors' && aiChoice === 'paper')
    ) result = 'win';
    else result = 'lose';
    
    const score = result === 'win' ? 100 : result === 'draw' ? 50 : 0;
    
    // 显示动画
    document.getElementById('rpsResult').innerHTML = `
      <div style="font-size:64px;">${choiceEmoji[choice]} vs ${choiceEmoji[aiChoice]}</div>
      <div style="font-size:18px;font-weight:600;margin-top:8px;color:${result === 'win' ? '#27ae60' : result === 'lose' ? '#e74c3c' : '#f39c12'};">
        ${result === 'win' ? '🎉 你赢了' : result === 'lose' ? '😢 你输了' : '🤝 平局'}
      </div>
      <div style="margin-top:12px;color:#999;font-size:13px;">提交结果中...</div>
    `;
    
    // 提交结果
    const res = await PetAPI.submitGameResult(this.currentGame.id, parseInt(this.petId), score, result);
    if (res && res.code === 0) {
      const data = res.data;
      document.getElementById('rpsResult').innerHTML = `
        <div style="font-size:64px;">${choiceEmoji[choice]} vs ${choiceEmoji[aiChoice]}</div>
        <div style="font-size:18px;font-weight:600;margin-top:8px;color:${result === 'win' ? '#27ae60' : result === 'lose' ? '#e74c3c' : '#f39c12'};">
          ${result === 'win' ? '🎉 你赢了' : result === 'lose' ? '😢 你输了' : '🤝 平局'}
        </div>
        ${data.coinsEarned > 0 || data.expEarned > 0 ? `
          <div style="margin-top:12px;">
            <div style="color:#f39c12;">💰 +${data.coinsEarned}</div>
            <div style="color:#27ae60;">📈 +${data.expEarned}</div>
          </div>
        ` : ''}
        <button class="btn btn-primary" style="margin-top:16px;" onclick="document.getElementById('gameModal').classList.remove('show')">关闭</button>
      `;
      await this.loadPetInfo();
      await this.loadRecords();
    } else {
      showToast(res ? res.message : '提交失败', 'error');
    }
  },

  async playDice() {
    const myRoll = Math.floor(Math.random() * 6) + 1;
    const aiRoll = Math.floor(Math.random() * 6) + 1;
    const result = myRoll > aiRoll ? 'win' : myRoll < aiRoll ? 'lose' : 'draw';
    const score = myRoll * 10;
    
    document.getElementById('diceResult').innerHTML = `
      <div style="font-size:48px;">🎲 ${myRoll} vs 🎲 ${aiRoll}</div>
      <div style="font-size:18px;font-weight:600;margin-top:8px;color:${result === 'win' ? '#27ae60' : result === 'lose' ? '#e74c3c' : '#f39c12'};">
        ${result === 'win' ? '🎉 你赢了' : result === 'lose' ? '😢 你输了' : '🤝 平局'}
      </div>
      <div style="margin-top:12px;color:#999;font-size:13px;">提交结果中...</div>
    `;
    
    const res = await PetAPI.submitGameResult(this.currentGame.id, parseInt(this.petId), score, result);
    if (res && res.code === 0) {
      const data = res.data;
      document.getElementById('diceResult').innerHTML = `
        <div style="font-size:48px;">🎲 ${myRoll} vs 🎲 ${aiRoll}</div>
        <div style="font-size:18px;font-weight:600;margin-top:8px;color:${result === 'win' ? '#27ae60' : result === 'lose' ? '#e74c3c' : '#f39c12'};">
          ${result === 'win' ? '🎉 你赢了' : result === 'lose' ? '😢 你输了' : '🤝 平局'}
        </div>
        ${data.coinsEarned > 0 || data.expEarned > 0 ? `
          <div style="margin-top:12px;">
            <div style="color:#f39c12;">💰 +${data.coinsEarned}</div>
            <div style="color:#27ae60;">📈 +${data.expEarned}</div>
          </div>
        ` : ''}
        <button class="btn btn-primary" style="margin-top:16px;" onclick="document.getElementById('gameModal').classList.remove('show')">关闭</button>
      `;
      await this.loadPetInfo();
      await this.loadRecords();
    } else {
      showToast(res ? res.message : '提交失败', 'error');
    }
  },

  async loadRecords() {
    const res = await PetAPI.getGameRecords(this.petId, 10);
    if (!res || !res.data) return;
    const list = document.getElementById('recordsList');
    if (res.data.length === 0) {
      list.innerHTML = '<p style="color:#999;text-align:center;padding:20px;">暂无游戏记录</p>';
      return;
    }
    const resultMap = {
      win: { text: '胜利', color: '#27ae60' },
      lose: { text: '失败', color: '#e74c3c' },
      draw: { text: '平局', color: '#f39c12' },
    };
    list.innerHTML = res.data.map((r) => {
      const res_ = resultMap[r.result] || resultMap.draw;
      const game = r.game || {};
      return `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px solid #eee;">
          <div style="display:flex;align-items:center;gap:12px;">
            <span style="font-size:24px;">${escapeHtml(game.emoji || '🎮')}</span>
            <div>
              <div style="font-weight:600;">${escapeHtml(game.name || '游戏')}</div>
              <div style="font-size:12px;color:#999;">${new Date(r.playedAt).toLocaleString('zh-CN')}</div>
            </div>
          </div>
          <div style="text-align:right;">
            <div style="color:${res_.color};font-weight:600;">${res_.text}</div>
            <div style="font-size:12px;color:#666;">得分 ${r.score} | 💰+${r.coinsEarned} 📈+${r.expEarned}</div>
          </div>
        </div>
      `;
    }).join('');
  },
};


// ===== ES Module 导出 + window 兼容暴露 =====
window.GameApp = GameApp;
export { GameApp };
