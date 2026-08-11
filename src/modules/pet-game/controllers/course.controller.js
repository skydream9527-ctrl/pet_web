const { success, error } = require('../../../utils/response');
const courseService = require('../services/course.service');

async function list(req, res) {
  try {
    const courses = await courseService.getCourseList(req.query);
    return success(res, courses);
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

async function detail(req, res) {
  try {
    const course = await courseService.getCourseDetail(req.params.id);
    if (!course) return error(res, 7202, '课程不存在', 404);
    return success(res, course);
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

async function enroll(req, res) {
  try {
    const { petId, courseId } = req.body;
    const result = await courseService.enroll(req.user.id, petId, courseId);
    return success(res, result, '选课成功', 201);
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

async function study(req, res) {
  try {
    const { petId, courseId } = req.body;
    const result = await courseService.studyLesson(req.user.id, petId, courseId);
    return success(res, result);
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

async function myList(req, res) {
  try {
    const { petId } = req.query;
    const list = await courseService.getMyEnrollments(petId);
    return success(res, list);
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

async function drop(req, res) {
  try {
    const { petId } = req.body;
    const result = await courseService.dropCourse(
      req.user.id,
      petId,
      req.params.courseId
    );
    return success(res, result, '已退课');
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

module.exports = { list, detail, enroll, study, myList, drop };
