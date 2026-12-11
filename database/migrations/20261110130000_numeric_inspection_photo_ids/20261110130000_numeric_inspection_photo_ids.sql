ALTER TABLE `field_inspections`
  ADD COLUMN `new_id` INT NOT NULL AUTO_INCREMENT UNIQUE;

ALTER TABLE `inspection_photos`
  ADD COLUMN `new_inspection_id` INT NULL;

UPDATE `inspection_photos` p
JOIN `field_inspections` i ON i.`id` = p.`inspection_id`
SET p.`new_inspection_id` = i.`new_id`;

ALTER TABLE `inspection_photos`
  DROP FOREIGN KEY `inspection_photos_inspection_id_fkey`,
  DROP INDEX `inspection_photos_inspection_id_idx`,
  DROP COLUMN `inspection_id`,
  DROP PRIMARY KEY,
  DROP COLUMN `id`,
  ADD COLUMN `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY FIRST,
  CHANGE COLUMN `new_inspection_id` `inspection_id` INT NOT NULL AFTER `id`,
  ADD INDEX `inspection_photos_inspection_id_idx` (`inspection_id`);

ALTER TABLE `field_inspections`
  DROP PRIMARY KEY,
  DROP COLUMN `id`,
  CHANGE COLUMN `new_id` `id` INT NOT NULL AUTO_INCREMENT FIRST,
  ADD PRIMARY KEY (`id`),
  DROP INDEX `new_id`;

ALTER TABLE `inspection_photos`
  ADD CONSTRAINT `inspection_photos_inspection_id_fkey`
  FOREIGN KEY (`inspection_id`) REFERENCES `field_inspections` (`id`)
  ON DELETE RESTRICT ON UPDATE CASCADE;
