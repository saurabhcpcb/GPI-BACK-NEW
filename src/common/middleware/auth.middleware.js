const { defined, plain } = require('../../database/query-helpers');
const { UnauthorizedException } = require('../errors');
const { publicProfilePictureUrl } = require('../../modules/user/profile-picture-link');
function authenticate(db, redis, tokens, config) {
  return async (req, _res, next) => {
    try {
      const authorization = req.headers.authorization;
      const match = authorization?.match(/^Bearer\s+(\S+)$/i);
      if (!match) throw new UnauthorizedException();
      let payload;
      try {
        payload = tokens.verify(match[1], {
          secret: config.get('JWT_SECRET', ''),
        });
      } catch {
        throw new UnauthorizedException();
      }
      if (payload.jti && (await redis.get(`blacklist_access:${payload.jti}`))) {
        throw new UnauthorizedException(
          'Token has been revoked. Please login again',
        );
      }
      const user = await plain(
        db.models.user.findOne({
          where: defined({
            id: payload.sub,
          }),
          attributes: [
            'id',
            'email',
            'mobile',
            'userRoleId',
            'fName',
            'lName',
            'status',
            'profilePicture',
          ],
          include: [
            {
              association: 'userRole',
              attributes: ['roleName'],
            },
          ],
          transaction: db.transaction,
        }),
      );
      if (!user?.status)
        throw new UnauthorizedException('User account inactive or not found');
      const { profilePicture, ...userProfile } = user;
      req.user = {
        ...userProfile,
        userRole: user.userRole.roleName,
        profilePictureUrl: profilePicture
          ? publicProfilePictureUrl(user.id)
          : null,
      };
      next();
    } catch (error) {
      next(error);
    }
  };
}
module.exports = { authenticate };
