/**
 * 打工赚钱前端逻辑
 */
import { ApiClient, PetAPI, escapeHtml, showToast, showLoading, hideLoading } from './api.js';
const JobApp = {
  petId: null,
  pet: null,

  async init(petId) {
    this.petId = petId;
    await this.loadPetInfo();
    await this.loadMyJobs();
    await this.loadJobs();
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
          <div style="margin-top:8px;display:flex;gap:16px;">
            <span>💰 ${pet.coins} 金币</span>
            <span>⚡ ${pet.stamina} 体力</span>
            <span>🍖 ${pet.satiety} 饱食度</span>
          </div>
        </div>
      </div>
    `;
  },

  async loadJobs() {
    const res = await PetAPI.getJobs();
    if (!res || !res.data) return;
    const list = document.getElementById('jobList');
    if (res.data.length === 0) {
      list.innerHTML = '<p style="color:#999;">暂无可接工作</p>';
      return;
    }
    list.innerHTML = res.data.map((job) => {
      const canWork = this.pet && this.pet.level >= (job.requireLevel || 1) && this.pet.stamina >= (job.staminaCost || 0);
      return `
        <div class="card" style="padding:16px;">
          <div style="font-weight:600;margin-bottom:4px;">${escapeHtml(job.name)}</div>
          <div style="font-size:13px;color:#666;margin-bottom:8px;">${escapeHtml(job.description || '')}</div>
          <div style="font-size:12px;color:#666;margin-bottom:8px;">
            <div>要求: Lv.${job.requireLevel || 1}</div>
            <div>消耗: ⚡${job.staminaCost || 0} 体力 / 🍖${job.satietyCost || 0} 饱食度</div>
            <div>奖励: 💰${job.rewardCoinsMin || 0}-${job.rewardCoinsMax || 0} / 📈${job.rewardExpMin || 0}-${job.rewardExpMax || 0}</div>
          </div>
          <button class="btn ${canWork ? 'btn-primary' : ''}" ${canWork ? '' : 'disabled'} onclick="JobApp.work(${job.id})">
            ${canWork ? '💼 打工' : '不满足条件'}
          </button>
        </div>
      `;
    }).join('');
  },

  async work(jobId) {
    const res = await PetAPI.workJob(jobId, parseInt(this.petId));
    if (res && res.code === 0) {
      const data = res.data;
      showToast(`打工完成！💰+${data.coinsEarned || 0} 📈+${data.expEarned || 0}`, 'success');
      await this.loadPetInfo();
      await this.loadMyJobs();
    } else {
      showToast(res ? res.message : '打工失败', 'error');
    }
  },

  async loadMyJobs() {
    const res = await PetAPI.getMyJobs(this.petId);
    if (!res || !res.data) return;
    const list = document.getElementById('myJobs');
    if (res.data.length === 0) {
      list.innerHTML = '<p style="color:#999;text-align:center;padding:20px;">暂无打工记录</p>';
      return;
    }
    list.innerHTML = res.data.slice(0, 10).map((r) => {
      const job = r.job || {};
      return `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px solid #eee;">
          <div>
            <div style="font-weight:600;">${escapeHtml(job.name || '工作')}</div>
            <div style="font-size:12px;color:#999;">${new Date(r.workedAt || r.createdAt).toLocaleString('zh-CN')}</div>
          </div>
          <div style="text-align:right;font-size:13px;color:#27ae60;">
            💰 +${r.coinsEarned || 0} / 📈 +${r.expEarned || 0}
          </div>
        </div>
      `;
    }).join('');
  },
};


// ===== ES Module 导出 + window 兼容暴露 =====
window.JobApp = JobApp;
export { JobApp };
