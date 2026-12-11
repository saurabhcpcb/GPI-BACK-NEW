const {
  defined,
  plain,
  createAndFetch,
  updateAndFetch,
  destroyAndFetch,
  saveByKey,
  affected,
  withTransaction,
} = require('../database/query-helpers');
const {
  BadRequestException,
  NotFoundException,
  ConflictException,
} = require('../common/errors');
const { findPage } = require('../common/utils/list-query.util');
const bcrypt = require('bcryptjs');
const { randomUUID } = require('node:crypto');
const { mkdir, readFile, unlink, writeFile } = require('node:fs/promises');
const { basename, extname, resolve } = require('node:path');
const { publicProfilePictureUrl } = require('../modules/user/profile-picture-link');
class UserService {
  db;
  logger;
  emailService;
  profilePictureRoot = resolve(
    process.env.USER_PROFILE_UPLOAD_DIR || 'uploads/profile',
  );
  constructor(db, logger, emailService) {
    this.db = db;
    this.logger = logger;
    this.emailService = emailService;
  }
  async create(dto) {
    const existingEmail = await plain(
      this.db.models.user.findOne({
        where: defined({
          email: dto.email,
        }),
        transaction: this.db.transaction,
      }),
    );
    if (existingEmail) {
      throw new ConflictException(
        `User with email "${dto.email}" already exists`,
      );
    }
    const existingMobile = await plain(
      this.db.models.user.findOne({
        where: defined({
          mobile: dto.mobile,
        }),
        transaction: this.db.transaction,
      }),
    );
    if (existingMobile) {
      throw new ConflictException(
        `User with mobile "${dto.mobile}" already exists`,
      );
    }
    const hashedPassword = await bcrypt.hash(dto.password, 10);
    const newUserId = await withTransaction(this.db, async (tx) => {
      const user = await createAndFetch(
        tx.models.user,
        {
          fName: dto.fName,
          lName: dto.lName,
          email: dto.email,
          mobile: dto.mobile,
          password: hashedPassword,
          userRoleId: dto.userRoleId,
          status: dto.status,
        },
        {
          transaction: tx.transaction,
        },
      );
      await createAndFetch(
        tx.models.userDetail,
        {
          userId: user.id,
          designation: dto.designation,
          address: dto.address,
          state: dto.state,
          district: dto.district,
          pincode: dto.pincode,
          instituteId: dto.instituteId,
          spcbId: dto.spcbId,
          sectorId: dto.sectorId,
        },
        {
          transaction: tx.transaction,
        },
      );
      return user.id;
    });
    const fullName =
      [dto.fName, dto.lName].filter(Boolean).join(' ') || dto.email;
    const subject = 'Your GPI Portal Account Credentials - CPCB';
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
        <h2 style="color: #1a56db; margin-top: 0;">Welcome to GPI Portal (CPCB)</h2>
        <p>Dear <strong>${fullName}</strong>,</p>
        <p>Your account has been created successfully on the GPI Inspection Portal. Below are your login credentials:</p>
        <div style="background-color: #f3f4f6; padding: 15px; border-radius: 6px; margin: 20px 0;">
          <p style="margin: 5px 0;"><strong>User ID (Email):</strong> ${dto.email}</p>
          <p style="margin: 5px 0;"><strong>Password:</strong> ${dto.password}</p>
        </div>
        <p>Please keep these credentials secure and change your password after your first login.</p>
        <p style="margin-top: 30px; font-size: 12px; color: #6b7280;">
          Regards,<br/>
          Central Pollution Control Board (CPCB)<br/>
          <em>This is a system-generated email, please do not reply.</em>
        </p>
      </div>
    `;
    await this.emailService.sendMail(dto.email, subject, html);
    return this.findById(newUserId);
  }
  async findAll(query) {
    return findPage(this.db.models.user, query, {
        attributes: [
          'id',
          'fName',
          'lName',
          'email',
          'mobile',
          'userRoleId',
          'status',
          'createdAt',
          'updatedAt',
        ],
        include: [
          {
            association: 'userDetail',
          },
          {
            association: 'userRole',
          },
        ],
        order: [['createdAt', 'desc']],
        transaction: this.db.transaction,
        searchFields: ['f_name', 'l_name', 'email', 'mobile'],
      });
  }
  async findByEmail(email) {
    return plain(
      this.db.models.user.findOne({
        where: defined({
          email,
        }),
        include: [
          {
            association: 'userDetail',
          },
          {
            association: 'userRole',
          },
        ],
        transaction: this.db.transaction,
      }),
    );
  }
  async findByMobile(mobile) {
    return plain(
      this.db.models.user.findOne({
        where: defined({
          mobile,
        }),
        include: [
          {
            association: 'userDetail',
          },
          {
            association: 'userRole',
          },
        ],
        transaction: this.db.transaction,
      }),
    );
  }
  async findById(id) {
    const user = await plain(
      this.db.models.user.findOne({
        where: defined({
          id,
        }),
        attributes: [
          'id',
          'email',
          'mobile',
          'userRoleId',
          'fName',
          'lName',
          'status',
          'createdAt',
          'updatedAt',
        ],
        include: [
          {
            association: 'userDetail',
          },
          {
            association: 'userRole',
          },
        ],
        transaction: this.db.transaction,
      }),
    );
    if (!user) {
      this.logger.warn(`User with ID ${id} not found`, 'UserService');
      throw new NotFoundException(`User with ID ${id} not found`);
    }
    return user;
  }
  async updateProfile(userId, dto = {}, file) {
    const user = await plain(
      this.db.models.user.findOne({
        where: defined({ id: userId }),
        attributes: ['id', 'fName', 'lName', 'profilePicture'],
        transaction: this.db.transaction,
      }),
    );
    if (!user) throw new NotFoundException(`User with ID ${userId} not found`);

    const userData = {};
    if (dto.f_name !== undefined) userData.fName = dto.f_name;
    if (dto.l_name !== undefined) userData.lName = dto.l_name;
    if (!file && !Object.keys(userData).length)
      throw new BadRequestException(
        'Provide f_name, l_name, or a profile_picture file',
      );

    let fileName;
    let filePath;
    let mimeType;
    if (file) {
      if (!file.buffer?.length)
        throw new BadRequestException('The profile_picture file is empty');
      const isPng =
        file.buffer.length >= 8 &&
        file.buffer
          .subarray(0, 8)
          .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
      const isJpeg =
        file.buffer.length >= 3 &&
        file.buffer[0] === 0xff &&
        file.buffer[1] === 0xd8 &&
        file.buffer[2] === 0xff;
      if (!isPng && !isJpeg)
        throw new BadRequestException('Profile picture must be JPEG or PNG');

      fileName = `${randomUUID()}${isPng ? '.png' : '.jpg'}`;
      mimeType = isPng ? 'image/png' : 'image/jpeg';
      await mkdir(this.profilePictureRoot, { recursive: true });
      filePath = resolve(this.profilePictureRoot, fileName);
      await writeFile(filePath, file.buffer, { flag: 'wx' });
      userData.profilePicture = fileName;
    }
    try {
      await this.db.models.user.update(userData, {
        where: defined({ id: userId }),
        transaction: this.db.transaction,
      });
    } catch (error) {
      if (filePath) await unlink(filePath).catch(() => {});
      throw error;
    }

    if (
      fileName &&
      user.profilePicture &&
      basename(user.profilePicture) === user.profilePicture
    ) {
      const oldPath = resolve(this.profilePictureRoot, user.profilePicture);
      if (oldPath !== filePath) await unlink(oldPath).catch(() => {});
    }
    return {
      fName: dto.f_name ?? user.fName,
      lName: dto.l_name ?? user.lName,
      profilePictureUrl: fileName || user.profilePicture
        ? publicProfilePictureUrl(userId)
        : null,
      ...(mimeType && { mimeType }),
    };
  }
  async readProfilePicture(userId) {
    const user = await plain(
      this.db.models.user.findOne({
        where: defined({ id: userId }),
        attributes: ['profilePicture'],
        transaction: this.db.transaction,
      }),
    );
    if (
      !user?.profilePicture ||
      basename(user.profilePicture) !== user.profilePicture
    )
      throw new NotFoundException('Profile picture not found');
    const extension = extname(user.profilePicture).toLowerCase();
    const mimeType =
      extension === '.png'
        ? 'image/png'
        : extension === '.jpg' || extension === '.jpeg'
          ? 'image/jpeg'
          : null;
    if (!mimeType) throw new NotFoundException('Profile picture not found');
    let buffer;
    try {
      buffer = await readFile(
        resolve(this.profilePictureRoot, user.profilePicture),
      );
    } catch (error) {
      if (error.code === 'ENOENT')
        throw new NotFoundException('Profile picture not found');
      throw error;
    }
    return {
      buffer,
      mimeType,
    };
  }
  async update(id, dto) {
    await this.findById(id);
    if (dto.email) {
      const existing = await plain(
        this.db.models.user.findOne({
          where: defined({
            email: dto.email,
          }),
          transaction: this.db.transaction,
        }),
      );
      if (existing && existing.id !== id) {
        throw new ConflictException(
          `User with email "${dto.email}" already exists`,
        );
      }
    }
    if (dto.mobile) {
      const existing = await plain(
        this.db.models.user.findOne({
          where: defined({
            mobile: dto.mobile,
          }),
          transaction: this.db.transaction,
        }),
      );
      if (existing && existing.id !== id) {
        throw new ConflictException(
          `User with mobile "${dto.mobile}" already exists`,
        );
      }
    }
    const userData = {};
    if (dto.fName !== undefined) userData.fName = dto.fName;
    if (dto.lName !== undefined) userData.lName = dto.lName;
    if (dto.email !== undefined) userData.email = dto.email;
    if (dto.mobile !== undefined) userData.mobile = dto.mobile;
    if (dto.userRoleId !== undefined) userData.userRoleId = dto.userRoleId;
    if (dto.status !== undefined) userData.status = dto.status;
    if (dto.password) userData.password = await bcrypt.hash(dto.password, 10);
    const userDetailData = {};
    if (dto.designation !== undefined)
      userDetailData.designation = dto.designation;
    if (dto.address !== undefined) userDetailData.address = dto.address;
    if (dto.state !== undefined) userDetailData.state = dto.state;
    if (dto.district !== undefined) userDetailData.district = dto.district;
    if (dto.pincode !== undefined) userDetailData.pincode = dto.pincode;
    if (dto.instituteId !== undefined)
      userDetailData.instituteId = dto.instituteId;
    if (dto.spcbId !== undefined) userDetailData.spcbId = dto.spcbId;
    if (dto.sectorId !== undefined) userDetailData.sectorId = dto.sectorId;
    await withTransaction(this.db, async (tx) => {
      if (Object.keys(userData).length > 0) {
        await updateAndFetch(tx.models.user, userData, {
          where: defined({
            id,
          }),
          transaction: tx.transaction,
        });
      }
      if (Object.keys(userDetailData).length > 0) {
        await saveByKey(
          tx.models.userDetail,
          {
            userId: id,
          },
          {
            userId: id,
            ...userDetailData,
          },
          userDetailData,
          {
            transaction: tx.transaction,
          },
        );
      }
    });
    return this.findById(id);
  }
  async remove(id) {
    await this.findById(id);
    return withTransaction(this.db, async (tx) => {
      await affected(
        tx.models.userDetail.destroy({
          where: defined({
            userId: id,
          }),
          transaction: tx.transaction,
        }),
      );
      return destroyAndFetch(tx.models.user, {
        where: defined({
          id,
        }),
        transaction: tx.transaction,
      });
    });
  }
  async toggleStatus(id, status) {
    await this.findById(id);
    return withTransaction(this.db, (tx) =>
      updateAndFetch(
        tx.models.user,
        { status },
        {
          where: defined({
            id,
          }),
          attributes: ['id', 'email', 'status'],
          transaction: tx.transaction,
        },
      ),
    );
  }
}
module.exports = { UserService };
