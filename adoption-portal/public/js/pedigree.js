/**
 * 族谱前端逻辑
 */
import { ApiClient, PetAPI, escapeHtml, showToast } from './api.js';
const PedigreeApp = {
  petId: null,

  async init(petId) {
    this.petId = petId;
    await this.loadPetInfo();
    await this.loadPedigreeTree();
  },

  async loadPetInfo() {
    const res = await ApiClient.get(`/pets/${this.petId}`);
    if (!res || !res.data) {
      showToast('宠物不存在', 'error');
      return;
    }
    const pet = res.data;
    const species = pet.species || {};
    document.getElementById('petInfo').innerHTML = `
      <div style="display:flex;align-items:center;gap:20px;">
        <div style="font-size:64px;">${escapeHtml(species.emoji || '🐾')}</div>
        <div style="flex:1;">
          <h2 style="margin-bottom:4px;">${escapeHtml(pet.name)}</h2>
          <div style="color:#667eea;font-weight:600;">Lv.${pet.level} · 代数 ${pet.generation || 1}</div>
          <div style="margin-top:8px;font-size:13px;color:#666;">
            ${pet.originEggId ? '出生蛋 #' + pet.originEggId : '领养宠物（无族谱记录）'}
          </div>
        </div>
      </div>
    `;
  },

  async loadPedigreeTree() {
    const res = await PetAPI.getPedigreeTree(this.petId, 3);
    if (!res || !res.data) {
      document.getElementById('pedigreeTree').innerHTML = '<p style="color:#999;">无法加载族谱</p>';
      return;
    }
    const tree = res.data;
    const container = document.getElementById('pedigreeTree');
    if (!tree.parents || tree.parents.length === 0) {
      container.innerHTML = `
        <div style="text-align:center;padding:20px;">
          <div style="font-size:48px;">🌱</div>
          <p style="color:#999;margin-top:8px;">这是领养宠物，没有族谱记录</p>
        </div>
      `;
      return;
    }
    container.innerHTML = this.renderTreeNode(tree, 0);
  },

  renderTreeNode(node, depth) {
    if (!node) return '';
    const indent = depth * 24;
    const genderIcon = node.gender === 'male' ? '♂' : node.gender === 'female' ? '♀' : '⚪';
    const genderColor = node.gender === 'male' ? '#3498db' : node.gender === 'female' ? '#e74c3c' : '#999';
    const parentsHtml = (node.parents || []).map((p) => this.renderTreeNode(p, depth + 1)).join('');
    return `
      <div style="margin-left:${indent}px;padding:8px 0;border-left:${depth > 0 ? '2px solid #667eea' : 'none'};padding-left:12px;">
        <div style="display:flex;align-items:center;gap:8px;">
          <span style="color:${genderColor};font-weight:700;">${genderIcon}</span>
          <strong>${escapeHtml(node.name || '未知宠物')}</strong>
          ${node.level ? `<span style="font-size:12px;color:#999;">Lv.${node.level}</span>` : ''}
          ${node.generation ? `<span style="font-size:11px;color:#999;">代 ${node.generation}</span>` : ''}
        </div>
        ${parentsHtml}
      </div>
    `;
  },
};


// ===== ES Module 导出 + window 兼容暴露 =====
window.PedigreeApp = PedigreeApp;
export { PedigreeApp };
