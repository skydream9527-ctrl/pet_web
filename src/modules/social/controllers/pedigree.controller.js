const pedigreeService = require('../services/pedigree.service');
const { success, error } = require('../../../utils/response');

class PedigreeController {
  // 族谱树
  async getPedigreeTree(req, res, next) {
    try {
      const { petId } = req.params;
      const { depth } = req.query;
      const tree = await pedigreeService.getPedigreeTree(
        parseInt(petId),
        parseInt(depth) || 3
      );
      return success(res, tree);
    } catch (err) { next(err); }
  }

  // 近亲判定
  async checkKinship(req, res, next) {
    try {
      const { petId, otherPetId } = req.params;
      const isKinship = await pedigreeService.isCloseRelative(
        parseInt(petId),
        parseInt(otherPetId)
      );
      return success(res, { isKinship, petId: parseInt(petId), otherPetId: parseInt(otherPetId) });
    } catch (err) { next(err); }
  }
}

module.exports = new PedigreeController();
