-- AlterTable
ALTER TABLE `user_details` CHANGE COLUMN `address` `Address` VARCHAR(191) NULL,
    ADD COLUMN `designation` VARCHAR(191) NULL,
    ADD COLUMN `institute_id` INTEGER NULL,
    ADD COLUMN `pincode` VARCHAR(191) NULL,
    ADD COLUMN `sector_id` INTEGER NULL,
    ADD COLUMN `spcb_id` INTEGER NULL;
