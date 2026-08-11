/**
 * 婚姻殿堂前端逻辑
 */
import { ApiClient, PetAPI, escapeHtml, showToast, showLoading, hideLoading, safeNum } from './api.js';
const MarriageApp = {
  petId: null,
  pet: null,

  async init(petId) {
    this.petId = petId;
    await this.loadPetInfo();
    await this.loadMarriage();
    await this.loadEggs();
    await this.loadFriends();
  },

  async loadPetInfo() {
    const res = await ApiClient.get(`/pets/${this.petId}`);
    if (!res || !res.data) return;
    this.pet = res.data;
    const pet = this.pet;
    const species = pet.species || {};
    const canMarry = pet.level >= 15;
    document.getElementById('petInfo').innerHTML = `
      <div style="display:flex;align-items:center;gap:20px;">
        <div style="font-size:64px;">${escapeHtml(species.emoji || '🐾')}</div>
        <div style="flex:1;">
          <h2 style="margin-bottom:4px;">${escapeHtml(pet.name)}</h2>
          <div style="color:#667eea;font-weight:600;">Lv.${pet.level} · ${pet.gender === 'male' ? '♂ 雄性' : pet.gender === 'female' ? '♀ 雌性' : '未设置'}</div>
          <div style="margin-top:8px;font-size:13px;color:${canMarry ? '#27ae60' : '#e74c3c'};">
            ${canMarry ? '✓ 达到结婚等级' : '✗ 等级不足（需 15 级）'}
          </div>
        </div>
      </div>
    `;
  },

  async loadMarriage() {
    const res = await PetAPI.getMyMarriage(this.petId);
    const container = document.getElementById('marriageInfo');
    if (!res || !res.data) {
      container.innerHTML = '<p style="color:#999;text-align:center;padding:20px;">暂无婚姻关系</p>';
      return;
    }
    const m = res.data;
    const proposer = m.proposer || {};
    const target = m.target || {};
    const statusMap = { proposing: '求婚中', married: '已婚', declined: '已拒绝', divorced: '已离婚' };
    container.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
        <h3 style="margin:0;">${escapeHtml(proposer.name)} 💕 ${escapeHtml(target.name)}</h3>
        <span class="task-difficulty ${m.status === 'married' ? 'easy' : 'normal'}">${statusMap[m.status] || m.status}</span>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;font-size:13px;">
        <div>💍 爱情值: <strong style="color:#e74c3c;">${m.loveValue || 0}</strong></div>
        <div>📅 婚后: ${m.marriedAt ? new Date(m.marriedAt).toLocaleDateString('zh-CN') : '未婚'}</div>
        <div>🎯 代数: ${m.generation || 1}</div>
      </div>
      ${m.status === 'married' ? `
        <div style="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-primary" onclick="MarriageApp.interact('date')">📅 约会 (+10)</button>
          <button class="btn btn-primary" onclick="MarriageApp.interact('gift')">🎁 送礼 (+20)</button>
          <button class="btn btn-primary" onclick="MarriageApp.interact('travel')">✈️ 旅游 (+30)</button>
          <button class="btn btn-success" onclick="MarriageApp.incubate()">🥚 培育蛋</button>
        </div>
      ` : ''}
    `;
  },

  async loadEggs() {
    const res = await PetAPI.getMyEggs();
    if (!res || !res.data) return;
    const list = document.getElementById('eggsList');
    if (res.data.length === 0) {
      list.innerHTML = '<p style="color:#999;">暂无宠物蛋</p>';
      return;
    }
    list.innerHTML = res.data.map((egg) => {
      const species = egg.species || {};
      const attrs = egg.inheritedAttrs || {};
      const canHatch = egg.status === 'incubating' && egg.hatchProgress < 100;
      return `
        <div class="card" style="padding:16px;text-align:center;">
          <div style="font-size:48px;">🥚</div>
          <div style="font-weight:600;margin:8px 0;">${escapeHtml(species.name || '神秘蛋')}</div>
          <div style="font-size:12px;color:#999;margin-bottom:8px;">
            ${egg.gender === 'male' ? '♂' : '♀'} · 代数 ${egg.generation}
          </div>
          <div class="progress-label"><span>孵化进度</span><span>${egg.hatchProgress || 0}%</span></div>
          <div class="stat-bar"><div class="stat-bar-fill exp" style="width:${egg.hatchProgress || 0}%"></div></div>
          <div style="font-size:11px;color:#666;margin:8px 0;">
            遗传: ⚔️${attrs.force || 0} 🧠${attrs.intelligence || 0} ✨${attrs.charm || 0}
          </div>
          ${canHatch ? `<button class="btn btn-primary" onclick="MarriageApp.hatch(${egg.id})">孵化 (+25%)</button>` : ''}
          ${egg.status === 'hatched' ? '<div style="color:#27ae60;font-weight:600;">✓ 已孵化</div>' : ''}
        </div>
      `;
    }).join('');
  },

  async loadFriends() {
    const res = await PetAPI.getFriends();
    if (!res || !res.data) return;
    const list = document.getElementById('friendsList');
    if (res.data.length === 0) {
      list.innerHTML = '<p style="color:#999;">暂无好友</p>';
      return;
    }
    list.innerHTML = res.data.map((f) => {
      const pet = f.pet || f;
      const species = pet.species || {};
      return `
        <div class="card" style="padding:12px;text-align:center;">
          <div style="font-size:36px;">${escapeHtml(species.emoji || '🐾')}</div>
          <div style="font-weight:600;margin:4px 0;">${escapeHtml(pet.name)}</div>
          <div style="font-size:11px;color:#999;">Lv.${pet.level}</div>
          <button class="btn btn-primary" style="font-size:12px;margin-top:8px;" onclick="MarriageApp.visit(${f.id})">🏠 串门</button>
        </div>
      `;
    }).join('');
  },

  async checkKinship() {
    const targetId = document.getElementById('targetPetId').value;
    if (!targetId) {
      showToast('请输入对方宠物 ID', 'error');
      return;
    }
    const res = await PetAPI.checkKinship(parseInt(this.petId), parseInt(targetId));
    const container = document.getElementById('kinshipResult');
    if (!res || !res.data) {
      container.innerHTML = '<p style="color:#e74c3c;">校验失败</p>';
      return;
    }
    const isKinship = res.data.isKinship;
    container.innerHTML = isKinship
      ? '<p style="color:#e74c3c;font-weight:600;">⚠️ 三代以内近亲，禁止结婚</p>'
      : '<p style="color:#27ae60;font-weight:600;">✓ 非近亲，可以结婚</p>';
  },

  async propose() {
    const targetId = document.getElementById('targetPetId').value;
    if (!targetId) {
      showToast('请输入对方宠物 ID', 'error');
      return;
    }
    if (!confirm(`确认向宠物 #${targetId} 求婚？`)) return;
    const res = await PetAPI.proposeMarriage(parseInt(this.petId), parseInt(targetId));
    if (res && res.code === 0) {
      showToast('求婚成功！等待对方回应', 'success');
      await this.loadMarriage();
    } else {
      showToast(res ? res.message : '求婚失败', 'error');
    }
  },

  async interact(action) {
    const res = await ApiClient.get(`/social/marriage/my?petId=${this.petId}`);
    if (!res || !res.data) return;
    const marriageId = res.data.id;
    const oldLove = res.data.loveValue || 0;
    const result = await PetAPI.interactMarriage(marriageId, action);
    if (result && result.code === 0) {
      const actionMap = { date: '约会', gift: '送礼', travel: '旅游' };
      const newLove = (result.data && result.data.loveValue) || oldLove;
      showToast(`${actionMap[action] || '互动'}成功！爱情值 +${newLove - oldLove}`, 'success');
      await this.loadMarriage();
    } else {
      showToast(result ? result.message : '互动失败', 'error');
    }
  },

  async incubate() {
    if (!confirm('确认培育宠物蛋？（婚后需满 200 小时，一生 10 次）')) return;
    const res = await ApiClient.get(`/social/marriage/my?petId=${this.petId}`);
    if (!res || !res.data) return;
    const marriageId = res.data.id;
    const result = await PetAPI.incubateEgg(marriageId);
    if (result && result.code === 0) {
      const count = (result.data && result.data.count) || 1;
      showToast(`🎉 获得 ${count} 个宠物蛋！`, 'success');
      await this.loadEggs();
    } else {
      showToast(result ? result.message : '培育失败', 'error');
    }
  },

  async hatch(eggId) {
    const res = await PetAPI.hatchEgg(eggId);
    if (res && res.code === 0) {
      const data = res.data || {};
      if (data.hatched) {
        showToast('🎉 孵化成功！获得新生宠物', 'success');
      } else {
        showToast(`孵化进度: ${data.progress || data.hatchProgress || 0}%`, 'success');
      }
      await this.loadEggs();
    } else {
      showToast(res ? res.message : '孵化失败', 'error');
    }
  },

  async visit(friendId) {
    const res = await PetAPI.visitFriend(friendId, parseInt(this.petId));
    if (res && res.code === 0) {
      showToast('串门成功！', 'success');
    } else {
      showToast(res ? res.message : '串门失败', 'error');
    }
  },
};


// ===== ES Module 导出 + window 兼容暴露 =====
window.MarriageApp = MarriageApp;
export { MarriageApp };
