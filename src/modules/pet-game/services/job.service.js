const { Job, PetJob, Pet } = require('../models');
const { sequelize } = require('../../../config/database');
const { Op } = require('sequelize');

class JobService {
  async getJobList(filters = {}) {
    const where = { status: 1 };
    if (filters.minLevel) {
      where.requireLevel = { [Op.lte]: filters.minLevel };
    }
    return Job.findAll({
      where,
      order: [['requireLevel', 'ASC'], ['hourlyPay', 'ASC']],
    });
  }

  async getJobDetail(jobId) {
    return Job.findByPk(jobId);
  }

  async startWork(userId, petId, jobId) {
    const transaction = await sequelize.transaction();
    try {
      const pet = await Pet.findOne({
        where: { id: petId, userId },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!pet) throw { code: 7107, message: '宠物不存在或不属于您' };
      if (pet.status === 'busy') throw { code: 7106, message: '宠物忙碌中' };

      const job = await Job.findByPk(jobId, { transaction });
      if (!job || job.status !== 1) {
        throw { code: 7208, message: '职业不存在或已关闭' };
      }

      if (pet.level < job.requireLevel) {
        throw { code: 7105, message: '等级不足' };
      }

      await this._checkEducation(petId, job, transaction);

      if (pet.stamina < job.staminaCost) {
        throw { code: 7104, message: '体力不足' };
      }

      if (pet.satiety < 20) {
        throw { code: 7103, message: '饱食度过低，无法工作' };
      }

      await pet.update(
        {
          stamina: pet.stamina - job.staminaCost,
          status: 'busy',
          lastTaskAt: new Date(),
        },
        { transaction }
      );

      const record = await PetJob.create(
        {
          petId,
          jobId,
          startedAt: new Date(),
          completesAt: new Date(Date.now() + job.duration * 60 * 1000),
          status: 'working',
          rewardClaimed: false,
          jobSnapshot: {
            name: job.name,
            hourlyPay: parseFloat(job.hourlyPay),
            duration: job.duration,
            staminaCost: job.staminaCost,
            attrBonus: job.attrBonus,
          },
        },
        { transaction }
      );

      await transaction.commit();
      return { record };
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  }

  async claimReward(userId, recordId) {
    const transaction = await sequelize.transaction();
    try {
      const record = await PetJob.findByPk(recordId, {
        include: [{ model: Pet, as: 'Pet' }],
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!record) throw { code: 7209, message: '打工记录不存在' };
      if (record.Pet.userId !== userId) {
        throw { code: 7107, message: '宠物不存在或不属于您' };
      }

      const now = new Date();
      const canClaim =
        (record.status === 'working' && record.completesAt <= now) ||
        (record.status === 'completed' && !record.rewardClaimed);

      if (!canClaim) {
        if (record.rewardClaimed) throw { code: 7110, message: '工资已领取' };
        throw { code: 7109, message: '工作尚未完成' };
      }

      const snapshot = record.jobSnapshot || {};
      const pay = ((snapshot.hourlyPay || 0) * (snapshot.duration || 0)) / 60;

      await record.Pet.increment('coins', { by: pay, transaction });

      let attrGained = null;
      if (snapshot.attrBonus) {
        attrGained = snapshot.attrBonus;
      }

      await record.update(
        { rewardClaimed: true, status: 'completed' },
        { transaction }
      );

      await record.Pet.update({ status: 'idle' }, { transaction });

      await transaction.commit();
      return { coinReward: pay, attrGained };
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  }

  async cancelWork(userId, recordId) {
    const record = await PetJob.findByPk(recordId, {
      include: [{ model: Pet, as: 'Pet' }],
    });
    if (!record) throw { code: 7209, message: '打工记录不存在' };
    if (record.Pet.userId !== userId) {
      throw { code: 7107, message: '宠物不存在或不属于您' };
    }
    if (record.status !== 'working') {
      throw { code: 1001, message: '只能取消进行中的工作' };
    }

    const transaction = await sequelize.transaction();
    try {
      await record.update({ status: 'cancelled' }, { transaction });
      await record.Pet.update({ status: 'idle' }, { transaction });
      await transaction.commit();
      return { success: true };
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  }

  async getMyJobRecords(petId) {
    return PetJob.findAll({
      where: { petId },
      include: [{ model: Job, as: 'job' }],
      order: [['startedAt', 'DESC']],
    });
  }

  async checkCompletedJobs() {
    const now = new Date();
    const records = await PetJob.findAll({
      where: { status: 'working', completesAt: { [Op.lte]: now } },
      include: [{ model: Pet, as: 'Pet' }],
    });

    for (const r of records) {
      const transaction = await sequelize.transaction();
      try {
        await r.update({ status: 'completed' }, { transaction });
        if (r.Pet) {
          await r.Pet.update({ status: 'idle' }, { transaction });
        }
        await transaction.commit();
      } catch (err) {
        await transaction.rollback();
      }
    }
    return records.length;
  }

  async _checkEducation(petId, job, transaction) {
    if (job.requireEdu === 'none') return;

    const { PetCourse, Course } = require('../models');
    const eduMap = {
      'primary-single': { stage: 'primary', count: 1 },
      'primary-double': { stage: 'primary', count: 2 },
      'middle-single': { stage: 'middle', count: 1 },
      'middle-double': { stage: 'middle', count: 2 },
      'college-single': { stage: 'college', count: 1 },
      'college-double': { stage: 'college', count: 2 },
      'college-triple': { stage: 'college', count: 3 },
    };
    const req = eduMap[job.requireEdu];
    if (!req) return;

    const grads = await PetCourse.findAll({
      where: { petId, status: 'graduated' },
      include: [
        {
          model: Course,
          as: 'course',
          where: { stage: req.stage },
        },
      ],
      transaction,
    });
    if (grads.length < req.count) {
      throw { code: 7210, message: '学历不足，需要' + req.stage + '毕业 ' + req.count + ' 科' };
    }
  }
}

module.exports = new JobService();
