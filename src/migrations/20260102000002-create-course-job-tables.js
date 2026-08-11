"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // pet_courses
    await queryInterface.createTable("pet_courses", {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      name: { type: Sequelize.STRING(50), allowNull: false },
      stage: {
        type: Sequelize.ENUM("primary", "middle", "college"),
        allowNull: false,
      },
      category: {
        type: Sequelize.ENUM("force", "intelligence", "charm"),
        allowNull: false,
      },
      subject: { type: Sequelize.STRING(50), allowNull: false },
      total_lessons: { type: Sequelize.INTEGER, defaultValue: 8, allowNull: false },
      lesson_duration: { type: Sequelize.INTEGER, defaultValue: 45, allowNull: false },
      cost_per_lesson: { type: Sequelize.DECIMAL(10, 2), defaultValue: 5, allowNull: false },
      scholarship: { type: Sequelize.DECIMAL(10, 2), defaultValue: 20, allowNull: false },
      attr_bonus: { type: Sequelize.INTEGER, defaultValue: 1, allowNull: false },
      status: { type: Sequelize.INTEGER, defaultValue: 1, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex("pet_courses", ["stage", "category"]);

    // pet_course_enrollments
    await queryInterface.createTable("pet_course_enrollments", {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      pet_id: { type: Sequelize.INTEGER, allowNull: false },
      course_id: { type: Sequelize.INTEGER, allowNull: false },
      progress: { type: Sequelize.INTEGER, defaultValue: 0, allowNull: false },
      status: {
        type: Sequelize.ENUM("studying", "graduated", "dropped"),
        defaultValue: "studying",
        allowNull: false,
      },
      enrolled_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
      graduated_at: { type: Sequelize.DATE, allowNull: true },
      last_study_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex("pet_course_enrollments", ["pet_id", "course_id"], {
      unique: true,
    });

    // pet_jobs
    await queryInterface.createTable("pet_jobs", {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      name: { type: Sequelize.STRING(50), allowNull: false },
      emoji: { type: Sequelize.STRING(10), defaultValue: "\u{1F4BC}" },
      description: { type: Sequelize.STRING(200) },
      require_level: { type: Sequelize.INTEGER, defaultValue: 1, allowNull: false },
      require_edu: { type: Sequelize.STRING(50), defaultValue: "none", allowNull: false },
      hourly_pay: { type: Sequelize.DECIMAL(10, 2), defaultValue: 20, allowNull: false },
      duration: { type: Sequelize.INTEGER, defaultValue: 60, allowNull: false },
      stamina_cost: { type: Sequelize.INTEGER, defaultValue: 10, allowNull: false },
      attr_bonus: { type: Sequelize.JSON, allowNull: true },
      status: { type: Sequelize.INTEGER, defaultValue: 1 },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    // pet_job_records
    await queryInterface.createTable("pet_job_records", {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      pet_id: { type: Sequelize.INTEGER, allowNull: false },
      job_id: { type: Sequelize.INTEGER, allowNull: false },
      started_at: { type: Sequelize.DATE, allowNull: false },
      completes_at: { type: Sequelize.DATE, allowNull: false },
      status: {
        type: Sequelize.ENUM("working", "completed", "claimed", "cancelled"),
        defaultValue: "working",
        allowNull: false,
      },
      reward_claimed: { type: Sequelize.BOOLEAN, defaultValue: false },
      job_snapshot: { type: Sequelize.JSON, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex("pet_job_records", ["pet_id"]);
    await queryInterface.addIndex("pet_job_records", ["status"]);
  },
  down: async (queryInterface) => {
    await queryInterface.dropTable("pet_job_records");
    await queryInterface.dropTable("pet_jobs");
    await queryInterface.dropTable("pet_course_enrollments");
    await queryInterface.dropTable("pet_courses");
  },
};
