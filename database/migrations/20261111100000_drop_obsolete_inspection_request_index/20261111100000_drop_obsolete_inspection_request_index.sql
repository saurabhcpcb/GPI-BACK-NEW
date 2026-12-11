-- Dropping client_request_id left this unique index on inspector_id alone.
ALTER TABLE `field_inspections`
  DROP INDEX `field_inspections_inspector_id_client_request_id_key`;
