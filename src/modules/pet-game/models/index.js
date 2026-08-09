const PetSpecies = require('./PetSpecies');
const Pet = require('./Pet');
const Task = require('./Task');
const TaskAssignment = require('./TaskAssignment');
const { User } = require('../../../models');

// 关联关系
PetSpecies.hasMany(Pet, { foreignKey: 'speciesId', as: 'pets' });
Pet.belongsTo(PetSpecies, { foreignKey: 'speciesId', as: 'species' });

User.hasMany(Pet, { foreignKey: 'userId', as: 'pets' });
Pet.belongsTo(User, { foreignKey: 'userId' });

Pet.hasMany(TaskAssignment, { foreignKey: 'petId', as: 'assignments' });
TaskAssignment.belongsTo(Pet, { foreignKey: 'petId' });

Task.hasMany(TaskAssignment, { foreignKey: 'taskId' });
TaskAssignment.belongsTo(Task, { foreignKey: 'taskId' });

module.exports = { PetSpecies, Pet, Task, TaskAssignment };
