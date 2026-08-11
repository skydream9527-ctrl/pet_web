/**
 * 装扮商城前端逻辑
 */
import { ApiClient, PetAPI, escapeHtml, showToast, showLoading, hideLoading } from './api.js';
const CosmeticApp = {
  petId: null,
  pet: null,

  async init(petId) {
    this.petId = petId;
    await this.loadPetInfo();
    await this.loadActivatedSets();
    await this.showMyCosmetics(false);
    await this.loadCosmetics();
    await this.loadSets();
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
        </div>
        <div style="text-align:center;">
          <div style="font-size:24px;font-weight:700;color:#f39c12;">💰 ${pet.coins}</div>
          <div style="font-size:12px;color:#999;">金币</div>
        </div>
      </div>
    `;
  },

  async loadActivatedSets() {
    const res = await PetAPI.getMyActivatedSets(this.petId);
    const list = document.getElementById('activatedSets');
    if (!res || !res.data || res.data.length === 0) {
      list.innerHTML = '<p style="color:#999;">暂未激活任何套装</p>';
      return;
    }
    list.innerHTML = res.data.map((s) => `
      <div class="card" style="padding:16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <div style="font-weight:600;">✨ ${escapeHtml(s.setName)}</div>
          <span class="task-difficulty easy">${s.tier}件套</span>
        </div>
        <div style="font-size:13px;color:#27ae60;">${escapeHtml(s.desc || '')}</div>
        <div style="font-size:12px;color:#999;margin-top:4px;">已装备 ${s.count} 件</div>
      </div>
    `).join('');
  },

  async showMyCosmetics(onlyEquipped) {
    const res = await PetAPI.getMyCosmetics(this.petId, onlyEquipped);
    if (!res || !res.data) return;
    const list = document.getElementById('myCosmetics');
    if (res.data.length === 0) {
      list.innerHTML = '<p style="color:#999;">暂无装扮，去商城购买吧</p>';
      return;
    }
    list.innerHTML = res.data.map((item) => {
      const c = item.cosmetic || {};
      const equipped = item.isEquipped;
      const effect = c.effect || {};
      const effectText = Object.keys(effect).map((k) => `${k}+${effect[k]}`).join(' ');
      return `
        <div class="card" style="padding:12px;text-align:center;">
          <div style="font-size:36px;">${escapeHtml(c.emoji || '👕')}</div>
          <div style="font-size:13px;font-weight:600;margin:4px 0;">${escapeHtml(c.name)}</div>
          <div style="font-size:11px;color:#999;margin-bottom:4px;">${c.setId ? '套: ' + escapeHtml(c.setName) : '单品'}</div>
          <div style="font-size:11px;color:#666;margin-bottom:8px;">${effectText}</div>
          ${equipped ?
            `<button class="btn btn-danger" style="font-size:12px;padding:4px 12px;" onclick="CosmeticApp.unequip(${item.id})">卸下</button>` :
            `<button class="btn btn-primary" style="font-size:12px;padding:4px 12px;" onclick="CosmeticApp.equip(${item.id})">装备</button>`
          }
        </div>
      `;
    }).join('');
  },

  async loadCosmetics() {
    const filters = {};
    const slot = document.getElementById('slotFilter').value;
    const rarity = document.getElementById('rarityFilter').value;
    if (slot) filters.slot = slot;
    if (rarity) filters.rarity = rarity;
    const res = await PetAPI.getCosmetics(filters);
    if (!res || !res.data) return;
    const list = document.getElementById('cosmeticList');
    if (res.data.length === 0) {
      list.innerHTML = '<p style="color:#999;">暂无装扮</p>';
      return;
    }
    const rarityMap = { common: '普通', rare: '稀有', epic: '史诗', legendary: '传说' };
    list.innerHTML = res.data.map((c) => {
      const effect = c.effect || {};
      const effectText = Object.keys(effect).map((k) => `${k}+${effect[k]}`).join(' ') || '无加成';
      const canAfford = this.pet && parseFloat(this.pet.coins) >= parseFloat(c.price);
      const levelOk = this.pet && this.pet.level >= (c.requireLevel || 1);
      return `
        <div class="card" style="padding:12px;text-align:center;">
          <div style="font-size:36px;">${escapeHtml(c.emoji || '👕')}</div>
          <div style="font-size:13px;font-weight:600;margin:4px 0;">${escapeHtml(c.name)}</div>
          <div style="font-size:11px;color:#999;">${rarityMap[c.rarity] || c.rarity} · ${c.setId ? escapeHtml(c.setName) : '单品'}</div>
          <div style="font-size:11px;color:#666;margin:4px 0;">${effectText}</div>
          <div style="font-size:13px;color:#f39c12;font-weight:600;">💰 ${c.price}</div>
          <div style="font-size:11px;color:#999;">Lv.${c.requireLevel || 1}+</div>
          <button class="btn ${canAfford && levelOk ? 'btn-primary' : ''}" style="font-size:12px;padding:4px 12px;margin-top:4px;"
            ${canAfford && levelOk ? '' : 'disabled'}
            onclick="CosmeticApp.buy(${c.id})">
            ${canAfford && levelOk ? '购买' : (levelOk ? '金币不足' : '等级不足')}
          </button>
        </div>
      `;
    }).join('');
  },

  async loadSets() {
    const res = await PetAPI.getCosmeticSets();
    if (!res || !res.data) return;
    const list = document.getElementById('setList');
    if (res.data.length === 0) {
      list.innerHTML = '<p style="color:#999;">暂无套装</p>';
      return;
    }
    const rarityMap = { common: '普通', rare: '稀有', epic: '史诗', legendary: '传说' };
    list.innerHTML = res.data.map((set) => {
      const tiers = set.tiers || {};
      const tierList = Object.keys(tiers).sort((a, b) => a - b).map((t) => {
        const tier = tiers[t];
        const effects = Object.keys(tier).filter((k) => k !== 'desc').map((k) => `${k}+${tier[k]}`).join(' ');
        return `<div style="font-size:11px;color:#666;padding:2px 0;"><strong>${t}件:</strong> ${escapeHtml(tier.desc || '')} <span style="color:#27ae60;">${effects}</span></div>`;
      }).join('');
      return `
        <div class="card" style="padding:16px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <h3 style="margin:0;">✨ ${escapeHtml(set.name)}</h3>
            <span class="species-rarity ${set.rarity}">${rarityMap[set.rarity] || set.rarity}</span>
          </div>
          <div style="font-size:13px;color:#666;margin-bottom:8px;">${escapeHtml(set.description || '')}</div>
          <div style="border-top:1px solid #eee;padding-top:8px;">
            ${tierList}
          </div>
        </div>
      `;
    }).join('');
  },

  async buy(cosmeticId) {
    if (!confirm('确认购买？将扣除相应金币')) return;
    const res = await PetAPI.buyCosmetic(cosmeticId, parseInt(this.petId));
    if (res && res.code === 0) {
      showToast('购买成功！', 'success');
      await this.loadPetInfo();
      await this.showMyCosmetics(false);
    } else {
      showToast(res ? res.message : '购买失败', 'error');
    }
  },

  async equip(petCosmeticId) {
    const res = await PetAPI.equipCosmetic(parseInt(this.petId), petCosmeticId);
    if (res && res.code === 0) {
      showToast('装备成功！', 'success');
      await this.showMyCosmetics(false);
      await this.loadActivatedSets();
    } else {
      showToast(res ? res.message : '装备失败', 'error');
    }
  },

  async unequip(petCosmeticId) {
    const res = await PetAPI.unequipCosmetic(petCosmeticId);
    if (res && res.code === 0) {
      showToast('已卸下', 'info');
      await this.showMyCosmetics(false);
      await this.loadActivatedSets();
    } else {
      showToast(res ? res.message : '卸下失败', 'error');
    }
  },
};


// ===== ES Module 导出 + window 兼容暴露 =====
window.CosmeticApp = CosmeticApp;
export { CosmeticApp };
