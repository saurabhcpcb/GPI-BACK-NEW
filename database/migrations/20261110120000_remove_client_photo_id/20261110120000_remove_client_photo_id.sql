-- Retain an index for the inspection foreign key before dropping the old unique index.
CREATE INDEX `inspection_photos_inspection_id_idx` ON `inspection_photos`(`inspection_id`);

ALTER TABLE `inspection_photos`
  DROP INDEX `inspection_photos_inspection_id_client_photo_id_key`,
  DROP COLUMN `client_photo_id`;
