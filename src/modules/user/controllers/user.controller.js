const { ApiResponse } = require('../../../common/utils/api-response.util');
const { listResponse } = require('../../../common/utils/list-response.util');
const { FileResponse } = require('../../../common/http/file-response');
const { readPublicProfilePictureUserId } = require('../profile-picture-link');
const { NotFoundException } = require('../../../common/errors');

class UserController {
  userService;
  logger;
  constructor(userService, logger) {
    this.userService = userService;
    this.logger = logger;
  }
  async create(dto) {
    const user = await this.userService.create(dto);
    return ApiResponse.success(
      user,
      'Inspection officer created successfully',
      201,
    );
  }
  async findAll(query) {
    return listResponse(
      await this.userService.findAll(query),
      'Users retrieved successfully',
    );
  }
  async updateProfile(req, dto, file) {
    return ApiResponse.success(
      await this.userService.updateProfile(req.user.id, dto, file),
      'Profile updated successfully',
    );
  }
  async getProfilePicture(req) {
    const picture = await this.userService.readProfilePicture(req.user.id);
    if (req.query.format === 'data') {
      return ApiResponse.success(
        {
          profilePictureDataUrl: `data:${picture.mimeType};base64,${picture.buffer.toString('base64')}`,
        },
        'Profile picture retrieved successfully',
      );
    }
    return new FileResponse(picture.buffer, {
      type: picture.mimeType,
      disposition: 'inline',
      length: picture.buffer.length,
    });
  }
  async getPublicProfilePicture(req) {
    const userId = readPublicProfilePictureUserId(req.params.encodedUserId);
    if (!userId)
      throw new NotFoundException('Profile picture not found');
    const picture = await this.userService.readProfilePicture(userId);
    return new FileResponse(picture.buffer, {
      type: picture.mimeType,
      disposition: 'inline',
      length: picture.buffer.length,
    });
  }
  async getUserById(id) {
    const user = await this.userService.findById(id);
    return ApiResponse.success(user, 'User details retrieved successfully');
  }
  async update(id, dto) {
    const user = await this.userService.update(id, dto);
    return ApiResponse.success(user, 'User updated successfully');
  }
  async toggleStatus(id, status) {
    const user = await this.userService.toggleStatus(id, status);
    return ApiResponse.success(user, 'User status updated successfully');
  }
  async remove(id) {
    await this.userService.remove(id);
    return ApiResponse.success(null, 'User deleted successfully');
  }
}

module.exports = { UserController };
