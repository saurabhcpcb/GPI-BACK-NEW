-- Some legacy databases retained the request ID after adopting the inspection schema.
ALTER TABLE `field_inspections`
  MODIFY COLUMN `client_request_id` VARCHAR(36) NULL;
