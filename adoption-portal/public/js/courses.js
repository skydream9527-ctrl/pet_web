/**
 * 课程学习前端逻辑
 */
import { ApiClient, PetAPI, escapeHtml, showToast, showLoading, hideLoading } from './api.js';
const CourseApp = {
  petId: null,
  pet: null,

  async init(petId) {
    this.petId = petId;
    await this.loadPetInfo();
    await this.loadMyCourses();
    await this.loadCourses();
  },

  async loadPetInfo() {
    const res = await ApiClient.get(`/pets/${this.petId}`);
    if (!res || !res.data) {
      showToast('宠物不存在', 'error');
      return;
    }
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
            <span>⚔️ ${pet.force || 5}</span>
            <span>🧠 ${pet.intelligence || 5}</span>
            <span>✨ ${pet.charm || 5}</span>
            <span>⚡ ${pet.stamina} 体力</span>
            <span>💰 ${pet.coins} 金币</span>
          </div>
        </div>
      </div>
    `;
  },

  async loadMyCourses() {
    const res = await PetAPI.getMyEnrollments(this.petId);
    if (!res || !res.data) return;
    const list = document.getElementById('myCourses');
    if (res.data.length === 0) {
      list.innerHTML = '<p style="color:#999;">暂未选课</p>';
      return;
    }
    const statusMap = { studying: '学习中', graduated: '已毕业', dropped: '已退课' };
    list.innerHTML = res.data.map((enrollment) => {
      const course = enrollment.course || {};
      const progress = course.totalLessons ? Math.floor((enrollment.progress / course.totalLessons) * 100) : 0;
      return `
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <div style="font-weight:600;">${escapeHtml(course.name || '课程')}</div>
            <span class="task-difficulty ${enrollment.status === 'graduated' ? 'easy' : 'normal'}">${statusMap[enrollment.status] || enrollment.status}</span>
          </div>
          <div style="font-size:12px;color:#999;margin-bottom:8px;">${escapeHtml(course.description || '')}</div>
          ${enrollment.status === 'studying' ? `
            <div class="progress-label"><span>进度</span><span>${enrollment.progress}/${course.totalLessons}</span></div>
            <div class="stat-bar"><div class="stat-bar-fill exp" style="width:${progress}%"></div></div>
            <div style="margin-top:12px;display:flex;gap:8px;">
              <button class="btn btn-primary" onclick="CourseApp.study(${course.id})">📚 学习一节 (⚡5)</button>
              <button class="btn btn-danger" onclick="CourseApp.drop(${course.id})">退课</button>
            </div>
          ` : ''}
          ${enrollment.status === 'graduated' ? `
            <div style="color:#27ae60;font-size:13px;">✓ 已毕业，获得奖学金 ${course.scholarship || 0} 金币</div>
          ` : ''}
        </div>
      `;
    }).join('');
  },

  async loadCourses() {
    const filters = {};
    const stage = document.getElementById('stageFilter').value;
    const category = document.getElementById('categoryFilter').value;
    if (stage) filters.stage = stage;
    if (category) filters.category = category;
    const res = await PetAPI.getCourses(filters);
    if (!res || !res.data) return;
    const list = document.getElementById('courseList');
    if (res.data.length === 0) {
      list.innerHTML = '<p style="color:#999;">暂无课程</p>';
      return;
    }
    const stageMap = { primary: '小学', middle: '中学', college: '大学' };
    const categoryMap = { force: '⚔️ 武力', intelligence: '🧠 智力', charm: '✨ 魅力' };
    list.innerHTML = res.data.map((course) => {
      const bonus = course.attrBonus || {};
      const bonusText = [];
      if (bonus.force) bonusText.push(`⚔️+${bonus.force}`);
      if (bonus.intelligence) bonusText.push(`🧠+${bonus.intelligence}`);
      if (bonus.charm) bonusText.push(`✨+${bonus.charm}`);
      const totalCost = (course.costPerLesson || 0) * (course.totalLessons || 0);
      return `
        <div class="card" style="padding:16px;">
          <div style="font-weight:600;margin-bottom:4px;">${escapeHtml(course.name)}</div>
          <div style="font-size:12px;color:#999;margin-bottom:8px;">
            ${stageMap[course.stage] || course.stage} · ${categoryMap[course.category] || course.category}
          </div>
          <div style="font-size:13px;color:#666;margin-bottom:8px;">${escapeHtml(course.description || '')}</div>
          <div style="font-size:12px;color:#666;margin-bottom:8px;">
            <div>课时: ${course.totalLessons} 节 × ${course.costPerLesson} 金币 = ${totalCost} 金币</div>
            <div>奖学金: ${course.scholarship || 0} 金币</div>
            ${bonusText.length ? `<div style="color:#9b59b6;">毕业加成: ${bonusText.join(' ')}</div>` : ''}
          </div>
          <button class="btn btn-primary" onclick="CourseApp.enroll(${course.id})">选课</button>
        </div>
      `;
    }).join('');
  },

  async enroll(courseId) {
    if (!confirm('确认选课？将扣除相应金币')) return;
    const res = await PetAPI.enrollCourse(courseId, parseInt(this.petId));
    if (res && res.code === 0) {
      showToast('选课成功！', 'success');
      await this.loadPetInfo();
      await this.loadMyCourses();
    } else {
      showToast(res ? res.message : '选课失败', 'error');
    }
  },

  async study(courseId) {
    const res = await PetAPI.studyLesson(courseId, parseInt(this.petId));
    if (res && res.code === 0) {
      const data = res.data;
      if (data.graduated) {
        showToast(`🎉 毕业了！奖学金 +${data.scholarship} 金币${data.attrGained ? ' | 战力加成已应用' : ''}`, 'success');
      } else {
        showToast(`学习完成 (进度: ${data.progress}/${data.totalLessons})`, 'success');
      }
      await this.loadPetInfo();
      await this.loadMyCourses();
    } else {
      showToast(res ? res.message : '学习失败', 'error');
    }
  },

  async drop(courseId) {
    if (!confirm('确认退课？已支付学费不退还')) return;
    const res = await PetAPI.dropCourse(courseId, parseInt(this.petId));
    if (res && res.code === 0) {
      showToast('已退课', 'info');
      await this.loadMyCourses();
    } else {
      showToast(res ? res.message : '退课失败', 'error');
    }
  },
};


// ===== ES Module 导出 + window 兼容暴露 =====
window.CourseApp = CourseApp;
export { CourseApp };
