CREATE TABLE IF NOT EXISTS `inspection_lookups` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `category` VARCHAR(32) NOT NULL,
  `code` VARCHAR(32) NOT NULL,
  `name` VARCHAR(191) NOT NULL,
  `status` BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (`id`),
  UNIQUE KEY `inspection_lookups_category_code` (`category`, `code`)
) ENGINE=InnoDB;
