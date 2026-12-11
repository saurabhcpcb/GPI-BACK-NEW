-- CreateTable
CREATE TABLE `field_inspections` (
    `id` VARCHAR(36) NOT NULL,
    `client_request_id` VARCHAR(36) NOT NULL,
    `industry_id` INTEGER NOT NULL,
    `inspector_id` INTEGER NOT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    `version` INTEGER NOT NULL DEFAULT 1,
    `unit_code_snapshot` VARCHAR(191) NOT NULL,
    `industry_name_address` TEXT NOT NULL,
    `inspection_date` DATETIME(3) NULL,
    `unit_status` VARCHAR(191) NULL,
    `etp_status` VARCHAR(191) NULL,
    `production_unit` VARCHAR(191) NULL,
    `production_unit_other` VARCHAR(191) NULL,
    `production_value` DECIMAL(18, 4) NULL,
    `bypass_observed` BOOLEAN NULL,
    `bypass_details` TEXT NULL,
    `specific_observation` TEXT NULL,
    `latitude` DECIMAL(10, 8) NULL,
    `longitude` DECIMAL(11, 8) NULL,
    `gps_accuracy_meters` DOUBLE NULL,
    `location_captured_at` DATETIME(3) NULL,
    `submitted_at` DATETIME(3) NULL,
    `source_system` VARCHAR(64) NOT NULL DEFAULT 'MOBILE',
    `legacy_table` VARCHAR(64) NULL,
    `legacy_id` VARCHAR(128) NULL,
    `legacy_payload` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `field_inspections_inspector_id_inspection_date_idx`(`inspector_id`, `inspection_date`),
    INDEX `field_inspections_industry_id_inspection_date_idx`(`industry_id`, `inspection_date`),
    UNIQUE INDEX `field_inspections_inspector_id_client_request_id_key`(`inspector_id`, `client_request_id`),
    UNIQUE INDEX `field_inspections_source_system_legacy_table_legacy_id_key`(`source_system`, `legacy_table`, `legacy_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `inspection_photos` (
    `id` VARCHAR(36) NOT NULL,
    `inspection_id` VARCHAR(36) NOT NULL,
    `client_photo_id` VARCHAR(36) NOT NULL,
    `storage_key` VARCHAR(191) NOT NULL,
    `mime_type` VARCHAR(191) NOT NULL,
    `size` INTEGER NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `inspection_photos_inspection_id_client_photo_id_key`(`inspection_id`, `client_photo_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `field_inspections` ADD CONSTRAINT `field_inspections_industry_id_fkey` FOREIGN KEY (`industry_id`) REFERENCES `industries`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `field_inspections` ADD CONSTRAINT `field_inspections_inspector_id_fkey` FOREIGN KEY (`inspector_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `inspection_photos` ADD CONSTRAINT `inspection_photos_inspection_id_fkey` FOREIGN KEY (`inspection_id`) REFERENCES `field_inspections`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
