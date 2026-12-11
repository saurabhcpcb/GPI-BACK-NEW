-- Resolve the current unit code using the existing industry foreign key.
UPDATE `field_inspections` fi
JOIN `industries` i ON i.`id` = fi.`industry_id`
SET fi.`unit_code_snapshot` = i.`unit_code`
WHERE BINARY fi.`unit_code_snapshot` <> BINARY i.`unit_code`;

ALTER TABLE `field_inspections`
  DROP FOREIGN KEY `field_inspections_industry_id_fkey`,
  DROP INDEX `field_inspections_industry_id_inspection_date_idx`,
  DROP COLUMN `industry_id`,
  CHANGE COLUMN `unit_code_snapshot` `unit_code` VARCHAR(191) NOT NULL,
  ADD INDEX `field_inspections_unit_code_inspection_date_idx` (`unit_code`, `inspection_date`),
  ADD CONSTRAINT `field_inspections_unit_code_fkey`
    FOREIGN KEY (`unit_code`) REFERENCES `industries` (`unit_code`)
    ON DELETE RESTRICT ON UPDATE CASCADE;
