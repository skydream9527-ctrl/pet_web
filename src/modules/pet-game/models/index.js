const PetSpecies = require('./PetSpecies');
const Pet = require('./Pet');
const Task = require('./Task');
const TaskAssignment = require('./TaskAssignment');
const Course = require('./Course');
const PetCourse = require('./PetCourse');
const Job = require('./Job');
const PetJob = require('./PetJob');
const { User } = require('../../../models');
const Cosmetic = require('./Cosmetic');
const PetCosmetic = require('./PetCosmetic');
const CosmeticSet = require('./CosmeticSet');
const MiniGame = require('./MiniGame');
const GameRecord = require('./GameRecord');
const VirtualOpponent = require('./VirtualOpponent');
const BattleRecord = require('./BattleRecord');

// 关联关系
PetSpecies.hasMany(Pet, { foreignKey: 'speciesId', as: 'pets' });
Pet.belongsTo(PetSpecies, { foreignKey: 'speciesId', as: 'species' });

User.hasMany(Pet, { foreignKey: 'userId', as: 'pets' });
Pet.belongsTo(User, { foreignKey: 'userId' });

Pet.hasMany(TaskAssignment, { foreignKey: 'petId', as: 'assignments' });
TaskAssignment.belongsTo(Pet, { foreignKey: 'petId' });

Task.hasMany(TaskAssignment, { foreignKey: 'taskId' });
TaskAssignment.belongsTo(Task, { foreignKey: 'taskId' });

// Course 关联
Course.hasMany(PetCourse, { as: 'enrollments', foreignKey: 'courseId' });
PetCourse.belongsTo(Pet, { foreignKey: 'petId' });
PetCourse.belongsTo(Course, { as: 'course', foreignKey: 'courseId' });

// Job 关联
Job.hasMany(PetJob, { as: 'records', foreignKey: 'jobId' });
PetJob.belongsTo(Pet, { foreignKey: 'petId' });
PetJob.belongsTo(Job, { as: 'job', foreignKey: 'jobId' });

// Cosmetic 关联
Cosmetic.hasMany(PetCosmetic, { as: 'ownerships', foreignKey: 'cosmeticId' });
PetCosmetic.belongsTo(Pet, { foreignKey: 'petId' });
PetCosmetic.belongsTo(Cosmetic, { as: 'cosmetic', foreignKey: 'cosmeticId' });

// CosmeticSet 关联
CosmeticSet.hasMany(Cosmetic, { foreignKey: 'setId', as: 'cosmetics' });
Cosmetic.belongsTo(CosmeticSet, { foreignKey: 'setId', as: 'set' });

// MiniGame 关联
MiniGame.hasMany(GameRecord, { as: 'records', foreignKey: 'gameId' });
GameRecord.belongsTo(User, { foreignKey: 'userId' });
GameRecord.belongsTo(Pet, { foreignKey: 'petId' });
GameRecord.belongsTo(MiniGame, { as: 'game', foreignKey: 'gameId' });

// Pet 扩展关联
Pet.hasMany(PetCourse, { as: 'enrollments', foreignKey: 'petId' });
Pet.hasMany(PetJob, { as: 'jobRecords', foreignKey: 'petId' });
Pet.hasMany(PetCosmetic, { as: 'cosmetics', foreignKey: 'petId' });
Pet.hasMany(GameRecord, { as: 'gameRecords', foreignKey: 'petId' });

// Battle 关联
BattleRecord.belongsTo(VirtualOpponent, { foreignKey: 'opponentId', as: 'opponent' });
BattleRecord.belongsTo(Pet, { foreignKey: 'petId', as: 'pet' });
VirtualOpponent.hasMany(BattleRecord, { foreignKey: 'opponentId', as: 'battleRecords' });

module.exports = { PetSpecies, Pet, Task, TaskAssignment, Course, PetCourse, Job, PetJob, Cosmetic, PetCosmetic, CosmeticSet, MiniGame, GameRecord, VirtualOpponent, BattleRecord };
