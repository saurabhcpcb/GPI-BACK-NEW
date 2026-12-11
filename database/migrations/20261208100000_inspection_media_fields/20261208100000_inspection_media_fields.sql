ALTER TABLE `inspection_photos`
  ADD COLUMN `media_field` VARCHAR(32) NOT NULL DEFAULT 'photo' AFTER `mime_type`;
