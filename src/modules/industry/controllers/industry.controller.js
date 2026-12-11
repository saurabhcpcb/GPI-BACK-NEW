const { ApiResponse } = require('../../../common/utils/api-response.util');

class IndustryController {
  industryService;
  access;
  constructor(industryService, access) {
    this.industryService = industryService;
    this.access = access;
  }
  async create(req, dto) {
    await this.access.requireManager(req.user.id);
    const industry = await this.industryService.create(dto);
    return ApiResponse.success(industry, 'Industry created successfully', 201);
  }
  async findAll(req, query) {
    const { data, count, totalCount, page, limit } =
      await this.industryService.findAll(req.user.id, query);
    return {
      ...ApiResponse.success(
        data,
        'Industries retrieved successfully',
        count,
      ),
      total_count: totalCount,
      page,
      limit,
    };
  }
  async findOne(req, id) {
    const industry = await this.industryService.findOne(id, req.user.id);
    return ApiResponse.success(industry, 'Industry retrieved successfully');
  }
  async update(req, id, dto) {
    await this.access.requireManager(req.user.id);
    const industry = await this.industryService.update(id, dto);
    return ApiResponse.success(industry, 'Industry updated successfully');
  }
  async toggleStatus(req, id, status) {
    await this.access.requireManager(req.user.id);
    const industry = await this.industryService.toggleStatus(id, status);
    return ApiResponse.success(
      industry,
      'Industry status updated successfully',
    );
  }
  async remove(req, id) {
    await this.access.requireManager(req.user.id);
    await this.industryService.remove(id);
    return ApiResponse.success(null, 'Industry deleted successfully');
  }
}

module.exports = { IndustryController };
