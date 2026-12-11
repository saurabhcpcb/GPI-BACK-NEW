-- Add organization allocation without reusing historical user IDs as institute IDs.
ALTER TABLE `industries` ADD COLUMN `allocated_institute_id` INTEGER NULL;
ALTER TABLE `field_inspections` ADD COLUMN `institute_id` INTEGER NULL;
CREATE INDEX `industries_allocated_institute_id_idx` ON `industries`(`allocated_institute_id`);
CREATE INDEX `field_inspections_institute_id_inspection_date_idx` ON `field_inspections`(`institute_id`, `inspection_date`);
ALTER TABLE `industries` ADD CONSTRAINT `industries_allocated_institute_id_fkey` FOREIGN KEY (`allocated_institute_id`) REFERENCES `institutes`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `field_inspections` ADD CONSTRAINT `field_inspections_institute_id_fkey` FOREIGN KEY (`institute_id`) REFERENCES `institutes`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- Only verified Institute user mappings can be backfilled. Others remain for reconciliation.
UPDATE `industries` ind
JOIN `users` u ON u.id = ind.allocated_to_id
JOIN `user_roles` r ON r.id = u.user_role_id AND r.role_name = 'Institute'
JOIN `user_details` d ON d.user_id = u.id
JOIN `institutes` inst ON inst.id = d.institute_id
SET ind.allocated_institute_id = inst.id
WHERE ind.allocated_institute_id IS NULL;

UPDATE `field_inspections` fi
JOIN `users` u ON u.id = fi.inspector_id
JOIN `user_roles` r ON r.id = u.user_role_id AND r.role_name = 'Institute'
JOIN `user_details` d ON d.user_id = u.id
JOIN `institutes` inst ON inst.id = d.institute_id
SET fi.institute_id = inst.id
WHERE fi.institute_id IS NULL;
