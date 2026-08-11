const { Course, PetCourse, Pet } = require('../models');
const { sequelize } = require('../../../config/database');
const { Op } = require('sequelize');

class CourseService {
  async getCourseList(filters = {}) {
    const where = { status: 1 };
    if (filters.stage) where.stage = filters.stage;
    if (filters.category) where.category = filters.category;

    return Course.findAll({
      where,
      order: [['stage', 'ASC'], ['category', 'ASC']],
    });
  }

  async getCourseDetail(courseId) {
    return Course.findByPk(courseId);
  }

  async enroll(userId, petId, courseId) {
    const transaction = await sequelize.transaction();
    try {
      const pet = await Pet.findOne({
        where: { id: petId, userId },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!pet) {
        throw { code: 7107, message: '宠物不存在或不属于您' };
      }

      const course = await Course.findByPk(courseId, { transaction });
      if (!course || course.status !== 1) {
        throw { code: 7202, message: '课程不存在或已关闭' };
      }

      const existing = await PetCourse.findOne({
        where: { petId, courseId },
        transaction,
      });
      if (existing) {
        if (existing.status === 'graduated') {
          throw { code: 7203, message: '该课程已毕业' };
        }
        if (existing.status === 'studying') {
          throw { code: 7204, message: '该课程正在学习中' };
        }
      }

      await this._checkPrerequisite(petId, course, transaction);

      const totalCost = parseFloat(course.costPerLesson) * course.totalLessons;
      if (parseFloat(pet.coins) < totalCost) {
        throw { code: 7001, message: '金币不足，无法选课' };
      }

      await pet.update(
        { coins: parseFloat(pet.coins) - totalCost },
        { transaction }
      );

      const enrollment = await PetCourse.create(
        {
          petId,
          courseId,
          progress: 0,
          status: 'studying',
          enrolledAt: new Date(),
        },
        { transaction }
      );

      await transaction.commit();
      return { enrollment, costPaid: totalCost };
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  }

  async studyLesson(userId, petId, courseId) {
    const transaction = await sequelize.transaction();
    try {
      const pet = await Pet.findOne({
        where: { id: petId, userId },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!pet) throw { code: 7107, message: '宠物不存在或不属于您' };

      const enrollment = await PetCourse.findOne({
        where: { petId, courseId, status: 'studying' },
        include: [{ model: Course, as: 'course' }],
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!enrollment) {
        throw { code: 7205, message: '选课记录不存在或已完成' };
      }

      if (enrollment.progress >= enrollment.course.totalLessons) {
        throw { code: 7206, message: '已学完所有课时' };
      }

      if (pet.stamina < 5) {
        throw { code: 7104, message: '体力不足，无法学习' };
      }

      await pet.update(
        { stamina: pet.stamina - 5, lastTaskAt: new Date() },
        { transaction }
      );

      const newProgress = enrollment.progress + 1;
      const isLastLesson = newProgress >= enrollment.course.totalLessons;

      await enrollment.update(
        { progress: newProgress, lastStudyAt: new Date() },
        { transaction }
      );

      let graduated = false;
      let scholarship = 0;
      let attrGained = null;
      if (isLastLesson) {
        scholarship = parseFloat(enrollment.course.scholarship);
        await enrollment.update(
          {
            status: 'graduated',
            graduatedAt: new Date(),
          },
          { transaction }
        );
        await pet.increment('coins', { by: scholarship, transaction });

        // 应用课程战力加成
        const courseAttrBonus = enrollment.course.attrBonus || {};
        if (courseAttrBonus.force || courseAttrBonus.intelligence || courseAttrBonus.charm) {
          const { clampAttr } = require('../utils/attrCap');
          const updateData = {};
          if (courseAttrBonus.force) {
            updateData.force = clampAttr(pet.force, courseAttrBonus.force, pet.level);
          }
          if (courseAttrBonus.intelligence) {
            updateData.intelligence = clampAttr(pet.intelligence, courseAttrBonus.intelligence, pet.level);
          }
          if (courseAttrBonus.charm) {
            updateData.charm = clampAttr(pet.charm, courseAttrBonus.charm, pet.level);
          }
          if (Object.keys(updateData).length > 0) {
            await pet.update(updateData, { transaction });
          }
          attrGained = courseAttrBonus;
        }
        graduated = true;
      }

      await transaction.commit();
      return {
        progress: newProgress,
        totalLessons: enrollment.course.totalLessons,
        graduated,
        scholarship,
        attrGained,
      };
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  }

  async getMyEnrollments(petId) {
    return PetCourse.findAll({
      where: { petId },
      include: [{ model: Course, as: 'course' }],
      order: [['enrolledAt', 'DESC']],
    });
  }

  async dropCourse(userId, petId, courseId) {
    const enrollment = await PetCourse.findOne({
      where: { petId, courseId },
      include: [{ model: Pet }],
    });
    if (!enrollment) throw { code: 7205, message: '选课记录不存在' };
    if (enrollment.Pet.userId !== userId) {
      throw { code: 7107, message: '宠物不存在或不属于您' };
    }
    if (enrollment.status === 'graduated') {
      throw { code: 7203, message: '已毕业课程无法退课' };
    }
    await enrollment.update({ status: 'dropped' });
    return { success: true };
  }

  async _checkPrerequisite(petId, course, transaction) {
    if (course.stage === 'middle') {
      const primaryGrad = await PetCourse.findOne({
        where: {
          petId,
          status: 'graduated',
        },
        include: [
          {
            model: Course,
            as: 'course',
            where: { stage: 'primary', category: course.category },
          },
        ],
        transaction,
      });
      if (!primaryGrad) {
        throw { code: 7207, message: '需先完成小学同类别课程' };
      }
    } else if (course.stage === 'college') {
      const middleGrad = await PetCourse.findOne({
        where: {
          petId,
          status: 'graduated',
        },
        include: [
          {
            model: Course,
            as: 'course',
            where: { stage: 'middle', category: course.category },
          },
        ],
        transaction,
      });
      if (!middleGrad) {
        throw { code: 7207, message: '需先完成中学同类别课程' };
      }
    }
  }
}

module.exports = new CourseService();
