const { ApiResponse } = require('../../../common/utils/api-response.util');
const { listResponse } = require('../../../common/utils/list-response.util');

class InstituteController {
  instituteService;
  constructor(instituteService) {
    this.instituteService = instituteService;
  }
  async create(dto) {
    const institute = await this.instituteService.create(dto);
    return ApiResponse.success(
      institute,
      'Institute created successfully',
      201,
    );
  }
  async findAll(query) {
    return listResponse(
      await this.instituteService.findAll(query),
      'Institutes retrieved successfully',
    );
  }
  async findOne(id) {
    const institute = await this.instituteService.findOne(id);
    return ApiResponse.success(institute, 'Institute retrieved successfully');
  }
  async update(id, dto) {
    const institute = await this.instituteService.update(id, dto);
    return ApiResponse.success(institute, 'Institute updated successfully');
  }
  async toggleStatus(id, status) {
    const institute = await this.instituteService.toggleStatus(id, status);
    return ApiResponse.success(
      institute,
      'Institute status updated successfully',
    );
  }
  async remove(id) {
    await this.instituteService.remove(id);
    return ApiResponse.success(null, 'Institute deleted successfully');
  }
}

module.exports = { InstituteController };
