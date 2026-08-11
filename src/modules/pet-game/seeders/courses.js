const { Course, Job } = require('../models');

async function initCourseJobSeed() {
  // 课程战力加成：根据 category 分配主属性，stage 决定数值
  // primary=3 / middle=5 / college=8
  const courseAttr = (stage, category) => {
    const value = stage === 'primary' ? 3 : stage === 'middle' ? 5 : 8;
    return {
      force: category === 'force' ? value : 0,
      intelligence: category === 'intelligence' ? value : 0,
      charm: category === 'charm' ? value : 0,
    };
  };

  const courses = [
    { name: '小学体育', stage: 'primary', category: 'force', subject: '体育', totalLessons: 8, costPerLesson: 5, scholarship: 20, attrBonus: courseAttr('primary', 'force') },
    { name: '小学劳技', stage: 'primary', category: 'force', subject: '劳技', totalLessons: 8, costPerLesson: 5, scholarship: 20, attrBonus: courseAttr('primary', 'force') },
    { name: '小学武术', stage: 'primary', category: 'force', subject: '武术', totalLessons: 8, costPerLesson: 5, scholarship: 20, attrBonus: courseAttr('primary', 'force') },
    { name: '小学语文', stage: 'primary', category: 'intelligence', subject: '语文', totalLessons: 8, costPerLesson: 5, scholarship: 20, attrBonus: courseAttr('primary', 'intelligence') },
    { name: '小学数学', stage: 'primary', category: 'intelligence', subject: '数学', totalLessons: 8, costPerLesson: 5, scholarship: 20, attrBonus: courseAttr('primary', 'intelligence') },
    { name: '小学政治', stage: 'primary', category: 'intelligence', subject: '政治', totalLessons: 8, costPerLesson: 5, scholarship: 20, attrBonus: courseAttr('primary', 'intelligence') },
    { name: '小学美术', stage: 'primary', category: 'charm', subject: '美术', totalLessons: 8, costPerLesson: 5, scholarship: 20, attrBonus: courseAttr('primary', 'charm') },
    { name: '小学音乐', stage: 'primary', category: 'charm', subject: '音乐', totalLessons: 8, costPerLesson: 5, scholarship: 20, attrBonus: courseAttr('primary', 'charm') },
    { name: '小学礼仪', stage: 'primary', category: 'charm', subject: '礼仪', totalLessons: 8, costPerLesson: 5, scholarship: 20, attrBonus: courseAttr('primary', 'charm') },
    { name: '中学体育', stage: 'middle', category: 'force', subject: '体育', totalLessons: 20, costPerLesson: 5, scholarship: 50, attrBonus: courseAttr('middle', 'force') },
    { name: '中学语文', stage: 'middle', category: 'intelligence', subject: '语文', totalLessons: 20, costPerLesson: 5, scholarship: 50, attrBonus: courseAttr('middle', 'intelligence') },
    { name: '中学美术', stage: 'middle', category: 'charm', subject: '美术', totalLessons: 20, costPerLesson: 5, scholarship: 50, attrBonus: courseAttr('middle', 'charm') },
    { name: '大学武术', stage: 'college', category: 'force', subject: '武术', totalLessons: 40, costPerLesson: 5, scholarship: 100, attrBonus: courseAttr('college', 'force') },
    { name: '大学政治', stage: 'college', category: 'intelligence', subject: '政治', totalLessons: 40, costPerLesson: 5, scholarship: 100, attrBonus: courseAttr('college', 'intelligence') },
    { name: '大学礼仪', stage: 'college', category: 'charm', subject: '礼仪', totalLessons: 40, costPerLesson: 5, scholarship: 100, attrBonus: courseAttr('college', 'charm') },
  ];

  for (const c of courses) {
    await Course.findOrCreate({
      where: { name: c.name },
      defaults: { ...c, status: 1 },
    });
  }

  const jobs = [
    { name: '搬砖工', emoji: '\u{1F9F1}', requireLevel: 1, requireEdu: 'none', hourlyPay: 20, duration: 30, staminaCost: 10, attrBonus: { type: 'force', value: 1 }, description: '搬砖工 - 时薪20元宝' },
    { name: '泥瓦工', emoji: '\u{1F3D7}\u{FE0F}', requireLevel: 2, requireEdu: 'none', hourlyPay: 20, duration: 30, staminaCost: 10, attrBonus: { type: 'force', value: 1 }, description: '泥瓦工 - 时薪20元宝' },
    { name: '花匠', emoji: '\u{1F338}', requireLevel: 6, requireEdu: 'primary-single', hourlyPay: 26, duration: 60, staminaCost: 15, attrBonus: { type: 'charm', value: 1 }, description: '花匠 - 时薪26元宝' },
    { name: '木匠', emoji: '\u{1FAB5}', requireLevel: 6, requireEdu: 'primary-single', hourlyPay: 26, duration: 60, staminaCost: 15, attrBonus: { type: 'force', value: 1 }, description: '木匠 - 时薪26元宝' },
    { name: '记者', emoji: '\u{1F4DD}', requireLevel: 6, requireEdu: 'primary-single', hourlyPay: 26, duration: 60, staminaCost: 12, attrBonus: { type: 'intelligence', value: 1 }, description: '记者 - 时薪26元宝' },
    { name: '演员', emoji: '\u{1F3AD}', requireLevel: 9, requireEdu: 'primary-double', hourlyPay: 28, duration: 60, staminaCost: 15, attrBonus: { type: 'charm', value: 2 }, description: '演员 - 时薪28元宝' },
    { name: '教练', emoji: '\u{1F3C3}', requireLevel: 12, requireEdu: 'middle-single', hourlyPay: 32, duration: 60, staminaCost: 18, attrBonus: { type: 'force', value: 2 }, description: '教练 - 时薪32元宝' },
    { name: '律师', emoji: '\u{2696}\u{FE0F}', requireLevel: 12, requireEdu: 'middle-single', hourlyPay: 32, duration: 60, staminaCost: 15, attrBonus: { type: 'intelligence', value: 2 }, description: '律师 - 时薪32元宝' },
    { name: '歌手', emoji: '\u{1F3A4}', requireLevel: 12, requireEdu: 'middle-single', hourlyPay: 32, duration: 60, staminaCost: 15, attrBonus: { type: 'charm', value: 2 }, description: '歌手 - 时薪32元宝' },
    { name: '漫画家', emoji: '\u{1F3A8}', requireLevel: 15, requireEdu: 'middle-double', hourlyPay: 34, duration: 60, staminaCost: 18, attrBonus: { type: 'charm', value: 2 }, description: '漫画家 - 时薪34元宝' },
    { name: '编辑', emoji: '\u{1F4F0}', requireLevel: 18, requireEdu: 'college-single', hourlyPay: 36, duration: 60, staminaCost: 20, attrBonus: { type: 'intelligence', value: 3 }, description: '编辑 - 时薪36元宝' },
    { name: '摄影师', emoji: '\u{1F4F7}', requireLevel: 18, requireEdu: 'college-single', hourlyPay: 36, duration: 60, staminaCost: 18, attrBonus: { type: 'charm', value: 3 }, description: '摄影师 - 时薪36元宝' },
    { name: '宠物王', emoji: '\u{1F451}', requireLevel: 30, requireEdu: 'college-triple', hourlyPay: 42, duration: 60, staminaCost: 25, attrBonus: { type: 'all', value: 5 }, description: '宠物王 - 时薪42元宝' },
  ];

  for (const j of jobs) {
    await Job.findOrCreate({
      where: { name: j.name },
      defaults: { ...j, status: 1 },
    });
  }

  console.log('\u2705 Course/Job seed completed: ' + courses.length + ' courses, ' + jobs.length + ' jobs');
}

module.exports = { initCourseJobSeed };
