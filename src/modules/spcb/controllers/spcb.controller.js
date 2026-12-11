const { ApiResponse } = require('../../../common/utils/api-response.util');
const { listResponse } = require('../../../common/utils/list-response.util');

class SpcbController {
  spcbService;
  constructor(spcbService) {
    this.spcbService = spcbService;
  }
  async create(dto) {
    const spcb = await this.spcbService.create(dto);
    return ApiResponse.success(spcb, 'SPCB created successfully', 201);
  }
  async findAll(query) {
    return listResponse(
      await this.spcbService.findAll(query),
      'SPCBs retrieved successfully',
    );
  }
  async findOne(id) {
    const spcb = await this.spcbService.findOne(id);
    return ApiResponse.success(spcb, 'SPCB retrieved successfully');
  }
  async update(id, dto) {
    const spcb = await this.spcbService.update(id, dto);
    return ApiResponse.success(spcb, 'SPCB updated successfully');
  }
  async toggleStatus(id, status) {
    const spcb = await this.spcbService.toggleStatus(id, status);
    return ApiResponse.success(spcb, 'SPCB status updated successfully');
  }
  async remove(id) {
    await this.spcbService.remove(id);
    return ApiResponse.success(null, 'SPCB deleted successfully');
  }
}

module.exports = { SpcbController };
