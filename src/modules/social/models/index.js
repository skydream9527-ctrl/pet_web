const Friendship = require('./Friendship');
const PetVisit = require('./PetVisit');
const Marriage = require('./Marriage');
const PetEgg = require('./PetEgg');
const { Pet } = require('../../pet-game/models');
const { User } = require('../../../models');
const { PetSpecies } = require('../../pet-game/models');

// Friendship 关联
Friendship.belongsTo(User, { as: 'requester', foreignKey: 'userAId' });
Friendship.belongsTo(User, { as: 'target', foreignKey: 'userBId' });

// PetVisit 关联
PetVisit.belongsTo(Pet, { as: 'visitor', foreignKey: 'visitorPetId' });
PetVisit.belongsTo(Pet, { as: 'host', foreignKey: 'hostPetId' });

// Marriage 关联
Marriage.belongsTo(Pet, { as: 'proposer', foreignKey: 'proposerPetId' });
Marriage.belongsTo(Pet, { as: 'target', foreignKey: 'targetPetId' });

// PetEgg 关联
PetEgg.belongsTo(Pet, { as: 'parentA', foreignKey: 'parentIdA' });
PetEgg.belongsTo(Pet, { as: 'parentB', foreignKey: 'parentIdB' });
PetEgg.belongsTo(Marriage, { as: 'marriage', foreignKey: 'marriageId' });
PetEgg.belongsTo(User, { as: 'owner', foreignKey: 'ownerId' });
PetEgg.belongsTo(PetSpecies, { as: 'species', foreignKey: 'speciesId' });

module.exports = { Friendship, PetVisit, Marriage, PetEgg };
