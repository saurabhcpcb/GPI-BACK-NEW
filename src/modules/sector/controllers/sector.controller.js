const { ApiResponse } = require('../../../common/utils/api-response.util');
const { listResponse } = require('../../../common/utils/list-response.util');

class SectorController {
  sectorService;
  constructor(sectorService) {
    this.sectorService = sectorService;
  }
  async create(createSectorDto) {
    const sector = await this.sectorService.create(createSectorDto);
    return ApiResponse.success(sector, 'Sector created successfully', 201);
  }
  async findAll(query) {
    return listResponse(
      await this.sectorService.findAll(query),
      'Sectors retrieved successfully',
    );
  }
  async findOne(id) {
    const sector = await this.sectorService.findOne(id);
    return ApiResponse.success(sector, 'Sector retrieved successfully');
  }
  async update(id, updateSectorDto) {
    const sector = await this.sectorService.update(id, updateSectorDto);
    return ApiResponse.success(sector, 'Sector updated successfully');
  }
  async toggleStatus(id, status) {
    const sector = await this.sectorService.toggleStatus(id, status);
    return ApiResponse.success(sector, 'Sector status updated successfully');
  }
  async remove(id) {
    await this.sectorService.remove(id);
    return ApiResponse.success(null, 'Sector deleted successfully');
  }
}

module.exports = { SectorController };
