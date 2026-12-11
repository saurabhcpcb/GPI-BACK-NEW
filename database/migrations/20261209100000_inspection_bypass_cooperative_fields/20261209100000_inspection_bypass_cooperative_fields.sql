ALTER TABLE `field_inspections`
  ADD COLUMN `bypass_sample` BOOLEAN NULL AFTER `bypass_details`,
  ADD COLUMN `bypass_address` TEXT NULL AFTER `bypass_sample`,
  ADD COLUMN `cooperative_observed` BOOLEAN NULL AFTER `bypass_address`,
  ADD COLUMN `cooperative_details` TEXT NULL AFTER `cooperative_observed`,
  ADD COLUMN `bypass_latitude` DECIMAL(10, 8) NULL AFTER `longitude`,
  ADD COLUMN `bypass_longitude` DECIMAL(11, 8) NULL AFTER `bypass_latitude`;
