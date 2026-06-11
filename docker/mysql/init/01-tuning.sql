-- Container-init tuning for the orm_platform database.
-- Applied automatically by the mysql:8.4 image on first boot.

ALTER DATABASE `orm_platform` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Grant the application user only what it needs (no DDL beyond migrations).
GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE, SHOW VIEW,
      CREATE, DROP, ALTER, INDEX, REFERENCES, CREATE VIEW, TRIGGER, CREATE ROUTINE, ALTER ROUTINE
  ON `orm_platform`.*
  TO 'orm_app'@'%';
FLUSH PRIVILEGES;
