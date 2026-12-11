const { Router } = require('express');
const {
  UserController,
} = require('../modules/user/controllers/user.controller');
const { handler, integerParam } = require('../common/http/handler');
const { validateInput } = require('../common/middleware/validate.middleware');
const { authenticate } = require('../common/middleware/auth.middleware');
const { CreateUserDto } = require('../modules/user/dto/create-user.dto');
const { UpdateUserDto } = require('../modules/user/dto/update-user.dto');
const { ListQueryDto } = require('../common/validation/list-query.dto');
const { UpdateOwnProfileDto } = require('../modules/user/dto/update-own-profile.dto');
const multer = require('multer');
function createUserRouter(services) {
  const router = Router();
  const controller = new UserController(services.user, services.logger);
  const authenticated = authenticate(
    services.db,
    services.redis,
    services.tokens,
    services.config,
  );
  router.get(
    '/profile-picture/:encodedUserId',
    handler(200, (req) => controller.getPublicProfilePicture(req)),
  );
  router.use(authenticated);
  const profilePictureUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 2, parts: 3 },
  });
  router.patch(
    '/profile/update',
    profilePictureUpload.single('profile_picture'),
    validateInput(UpdateOwnProfileDto, 'body'),
    handler(200, (req, res) =>
      controller.updateProfile(req, res.locals.body, req.file),
    ),
  );
  router.get(
    '/profile-picture',
    handler(200, (req) => controller.getProfilePicture(req)),
  );
  router.post(
    '/create',
    validateInput(CreateUserDto, 'body'),
    handler(201, (req, res) => controller.create(res.locals.body)),
  );
  router.get(
    '/',
    validateInput(ListQueryDto, 'query'),
    handler(200, (req, res) => controller.findAll(res.locals.query)),
  );
  router.get(
    '/:id',
    handler(200, (req, res) => controller.getUserById(integerParam(req, 'id'))),
  );
  router.put(
    '/:id',
    validateInput(UpdateUserDto, 'body'),
    handler(200, (req, res) =>
      controller.update(integerParam(req, 'id'), res.locals.body),
    ),
  );
  router.patch(
    '/:id/status',
    handler(200, (req, res) =>
      controller.toggleStatus(integerParam(req, 'id'), req.body?.['status']),
    ),
  );
  router.delete(
    '/:id',
    handler(200, (req, res) => controller.remove(integerParam(req, 'id'))),
  );
  return router;
}
module.exports = { createUserRouter };
