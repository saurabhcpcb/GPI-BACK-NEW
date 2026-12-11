const { listResponse } = require('../../../common/utils/list-response.util');

class MasterDataController {
  masterDataService;
  constructor(masterDataService) {
    this.masterDataService = masterDataService;
  }
  async getUserRoles(query) {
    return listResponse(
      await this.masterDataService.getUserRoles(query),
      'User roles retrieved successfully',
    );
  }
  async getStates(query) {
    return listResponse(
      await this.masterDataService.getStates(query),
      'States retrieved successfully',
    );
  }
  async getDistricts(stateId, stateName, query) {
    const numericStateId = stateId ? parseInt(stateId, 10) : undefined;
    const districts = await this.masterDataService.getDistricts(
      numericStateId,
      stateName,
      query,
    );
    return listResponse(
      districts,
      'Districts retrieved successfully',
    );
  }
  async getTributaries(query) {
    return listResponse(
      await this.masterDataService.getTributaries(query),
      'Tributaries retrieved successfully',
    );
  }
  async getOperationalStatuses(query) {
    return listResponse(
      await this.masterDataService.getOperationalStatuses(query),
      'Operational statuses retrieved successfully',
    );
  }
  async getInspectionLookup(category, query) {
    return listResponse(
      await this.masterDataService.getInspectionLookup(category, query),
      'Success',
    );
  }
}

module.exports = { MasterDataController };
