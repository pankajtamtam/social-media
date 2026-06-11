-- =============================================================================
-- ORM Platform — Initial schema (MySQL 8.x)
-- Mirrors backend/prisma/schema.prisma. Provided for DBA review.
-- Do NOT execute this independently of Prisma history; Prisma generates its own
-- migration files under backend/prisma/migrations/. This file is the canonical
-- human-reviewable DDL.
-- Charset: utf8mb4 / utf8mb4_unicode_ci everywhere.
-- =============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- -----------------------------------------------------------------------------
-- IDENTITY & ACCESS
-- -----------------------------------------------------------------------------

CREATE TABLE `users` (
  `id`                    BIGINT       NOT NULL AUTO_INCREMENT,
  `email`                 VARCHAR(255) NOT NULL,
  `password_hash`         VARCHAR(255) NOT NULL,
  `first_name`            VARCHAR(100) NOT NULL,
  `last_name`             VARCHAR(100) NOT NULL,
  `avatar_url`            VARCHAR(500) NULL,
  `phone`                 VARCHAR(40)  NULL,
  `status`                ENUM('ACTIVE','DISABLED','LOCKED','PENDING') NOT NULL DEFAULT 'PENDING',
  `last_login_at`         DATETIME(3)  NULL,
  `failed_logins`         INT          NOT NULL DEFAULT 0,
  `locked_until`          DATETIME(3)  NULL,
  `password_changed_at`   DATETIME(3)  NULL,
  `created_at`            DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`            DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_users_email` (`email`),
  KEY `idx_users_status` (`status`),
  KEY `idx_users_last_login_at` (`last_login_at`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE `roles` (
  `id`          INT          NOT NULL AUTO_INCREMENT,
  `name`        VARCHAR(50)  NOT NULL,
  `description` VARCHAR(255) NULL,
  `is_system`   BOOLEAN      NOT NULL DEFAULT FALSE,
  `created_at`  DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`  DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_roles_name` (`name`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE `permissions` (
  `id`          INT          NOT NULL AUTO_INCREMENT,
  `code`        VARCHAR(100) NOT NULL,
  `resource`    VARCHAR(50)  NOT NULL,
  `action`      VARCHAR(50)  NOT NULL,
  `description` VARCHAR(255) NULL,
  `created_at`  DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_permissions_code` (`code`),
  KEY `idx_permissions_resource` (`resource`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE `role_permissions` (
  `role_id`       INT         NOT NULL,
  `permission_id` INT         NOT NULL,
  `assigned_at`   DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`role_id`,`permission_id`),
  KEY `idx_rp_permission` (`permission_id`),
  CONSTRAINT `fk_rp_role`       FOREIGN KEY (`role_id`)       REFERENCES `roles`(`id`)       ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_rp_permission` FOREIGN KEY (`permission_id`) REFERENCES `permissions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE `user_roles` (
  `user_id`         BIGINT      NOT NULL,
  `role_id`         INT         NOT NULL,
  `assigned_at`     DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `assigned_by_id`  BIGINT      NULL,
  PRIMARY KEY (`user_id`,`role_id`),
  KEY `idx_ur_role` (`role_id`),
  CONSTRAINT `fk_ur_user`        FOREIGN KEY (`user_id`)        REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_ur_role`        FOREIGN KEY (`role_id`)        REFERENCES `roles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_ur_assigned_by` FOREIGN KEY (`assigned_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE `refresh_tokens` (
  `id`              BIGINT       NOT NULL AUTO_INCREMENT,
  `user_id`         BIGINT       NOT NULL,
  `token_hash`      VARCHAR(255) NOT NULL,
  `family_id`       VARCHAR(64)  NOT NULL,
  `expires_at`      DATETIME(3)  NOT NULL,
  `revoked_at`      DATETIME(3)  NULL,
  `replaced_by_id`  BIGINT       NULL,
  `user_agent`      VARCHAR(500) NULL,
  `ip_address`      VARCHAR(64)  NULL,
  `created_at`      DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_rt_token_hash` (`token_hash`),
  KEY `idx_rt_user_revoked` (`user_id`,`revoked_at`),
  KEY `idx_rt_expires` (`expires_at`),
  KEY `idx_rt_family` (`family_id`),
  CONSTRAINT `fk_rt_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- SOCIAL DOMAIN
-- -----------------------------------------------------------------------------

CREATE TABLE `platforms` (
  `id`         INT          NOT NULL AUTO_INCREMENT,
  `code`       VARCHAR(40)  NOT NULL,
  `name`       VARCHAR(80)  NOT NULL,
  `is_enabled` BOOLEAN      NOT NULL DEFAULT TRUE,
  `icon_url`   VARCHAR(500) NULL,
  `color`      VARCHAR(16)  NULL,
  `config`     JSON         NULL,
  `created_at` DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_platforms_code` (`code`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE `customers` (
  `id`            BIGINT       NOT NULL AUTO_INCREMENT,
  `platform_id`   INT          NOT NULL,
  `external_id`   VARCHAR(255) NOT NULL,
  `handle`        VARCHAR(255) NULL,
  `display_name`  VARCHAR(255) NULL,
  `avatar_url`    VARCHAR(500) NULL,
  `email`         VARCHAR(255) NULL,
  `phone`         VARCHAR(40)  NULL,
  `language`      VARCHAR(10)  NULL,
  `country`       VARCHAR(2)   NULL,
  `metadata`      JSON         NULL,
  `created_at`    DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`    DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_customers_platform_external` (`platform_id`,`external_id`),
  KEY `idx_customers_handle` (`handle`),
  KEY `idx_customers_email` (`email`),
  CONSTRAINT `fk_customers_platform` FOREIGN KEY (`platform_id`) REFERENCES `platforms`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE `mentions` (
  `id`               BIGINT        NOT NULL AUTO_INCREMENT,
  `platform_id`      INT           NOT NULL,
  `customer_id`      BIGINT        NOT NULL,
  `external_id`      VARCHAR(255)  NOT NULL,
  `content`          TEXT          NOT NULL,
  `sentiment`        ENUM('POSITIVE','NEUTRAL','NEGATIVE','UNKNOWN') NOT NULL DEFAULT 'UNKNOWN',
  `sentiment_score`  DECIMAL(5,4)  NULL,
  `language`         VARCHAR(10)   NULL,
  `source_url`       VARCHAR(1000) NULL,
  `posted_at`        DATETIME(3)   NOT NULL,
  `ingested_at`      DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `raw_payload`      JSON          NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_mentions_platform_external` (`platform_id`,`external_id`),
  KEY `idx_mentions_platform_posted`  (`platform_id`,`posted_at` DESC),
  KEY `idx_mentions_sentiment_posted` (`sentiment`,`posted_at` DESC),
  KEY `idx_mentions_customer_posted`  (`customer_id`,`posted_at` DESC),
  CONSTRAINT `fk_mentions_platform` FOREIGN KEY (`platform_id`) REFERENCES `platforms`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_mentions_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE `mention_attachments` (
  `id`         BIGINT        NOT NULL AUTO_INCREMENT,
  `mention_id` BIGINT        NOT NULL,
  `type`       ENUM('IMAGE','VIDEO','LINK','FILE') NOT NULL,
  `url`        VARCHAR(1000) NOT NULL,
  `mime_type`  VARCHAR(100)  NULL,
  `size_bytes` INT           NULL,
  `width`      INT           NULL,
  `height`     INT           NULL,
  `created_at` DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `idx_attachments_mention` (`mention_id`),
  CONSTRAINT `fk_attachments_mention` FOREIGN KEY (`mention_id`) REFERENCES `mentions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- SLA
-- -----------------------------------------------------------------------------

CREATE TABLE `sla_policies` (
  `id`                       INT         NOT NULL AUTO_INCREMENT,
  `name`                     VARCHAR(120) NOT NULL,
  `platform_id`              INT         NULL,
  `priority`                 ENUM('CRITICAL','HIGH','MEDIUM','LOW') NOT NULL,
  `first_response_minutes`   INT         NOT NULL,
  `resolution_minutes`       INT         NOT NULL,
  `is_active`                BOOLEAN     NOT NULL DEFAULT TRUE,
  `created_at`               DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`               DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_sla_name` (`name`),
  UNIQUE KEY `uk_sla_platform_priority` (`platform_id`,`priority`),
  KEY `idx_sla_active` (`is_active`),
  CONSTRAINT `fk_sla_platform` FOREIGN KEY (`platform_id`) REFERENCES `platforms`(`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- CASE MANAGEMENT
-- -----------------------------------------------------------------------------

CREATE TABLE `cases` (
  `id`                            BIGINT       NOT NULL AUTO_INCREMENT,
  `case_number`                   VARCHAR(40)  NOT NULL,
  `mention_id`                    BIGINT       NOT NULL,
  `platform_id`                   INT          NOT NULL,
  `customer_id`                   BIGINT       NOT NULL,
  `status`                        ENUM('NEW','ASSIGNED','IN_PROGRESS','WAITING_CUSTOMER','RESOLVED','CLOSED') NOT NULL DEFAULT 'NEW',
  `priority`                      ENUM('CRITICAL','HIGH','MEDIUM','LOW') NOT NULL DEFAULT 'MEDIUM',
  `assigned_to_id`                BIGINT       NULL,
  `sla_policy_id`                 INT          NULL,
  `sla_first_response_due_at`     DATETIME(3)  NULL,
  `sla_resolution_due_at`         DATETIME(3)  NULL,
  `first_response_at`             DATETIME(3)  NULL,
  `resolved_at`                   DATETIME(3)  NULL,
  `closed_at`                     DATETIME(3)  NULL,
  `created_by_id`                 BIGINT       NULL,
  `created_at`                    DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`                    DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_cases_number`  (`case_number`),
  UNIQUE KEY `uk_cases_mention` (`mention_id`),
  KEY `idx_cases_status_priority_sla` (`status`,`priority`,`sla_first_response_due_at`),
  KEY `idx_cases_assigned_status`     (`assigned_to_id`,`status`),
  KEY `idx_cases_platform_created`    (`platform_id`,`created_at` DESC),
  KEY `idx_cases_customer`            (`customer_id`),
  CONSTRAINT `fk_cases_mention`     FOREIGN KEY (`mention_id`)     REFERENCES `mentions`(`id`)     ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_cases_platform`    FOREIGN KEY (`platform_id`)    REFERENCES `platforms`(`id`)    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_cases_customer`    FOREIGN KEY (`customer_id`)    REFERENCES `customers`(`id`)    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_cases_assigned_to` FOREIGN KEY (`assigned_to_id`) REFERENCES `users`(`id`)        ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_cases_created_by`  FOREIGN KEY (`created_by_id`)  REFERENCES `users`(`id`)        ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_cases_sla_policy`  FOREIGN KEY (`sla_policy_id`)  REFERENCES `sla_policies`(`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE `case_assignments` (
  `id`              BIGINT       NOT NULL AUTO_INCREMENT,
  `case_id`         BIGINT       NOT NULL,
  `assigned_to_id`  BIGINT       NOT NULL,
  `assigned_by_id`  BIGINT       NULL,
  `assigned_at`     DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `unassigned_at`   DATETIME(3)  NULL,
  `reason`          VARCHAR(500) NULL,
  PRIMARY KEY (`id`),
  KEY `idx_ca_case_unassigned` (`case_id`,`unassigned_at`),
  KEY `idx_ca_assigned_to`     (`assigned_to_id`),
  CONSTRAINT `fk_ca_case`         FOREIGN KEY (`case_id`)        REFERENCES `cases`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_ca_assigned_to`  FOREIGN KEY (`assigned_to_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_ca_assigned_by`  FOREIGN KEY (`assigned_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE `case_notes` (
  `id`          BIGINT      NOT NULL AUTO_INCREMENT,
  `case_id`     BIGINT      NOT NULL,
  `author_id`   BIGINT      NOT NULL,
  `body`        TEXT        NOT NULL,
  `is_internal` BOOLEAN     NOT NULL DEFAULT TRUE,
  `created_at`  DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`  DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `idx_notes_case_created` (`case_id`,`created_at` DESC),
  KEY `idx_notes_author` (`author_id`),
  CONSTRAINT `fk_notes_case`   FOREIGN KEY (`case_id`)   REFERENCES `cases`(`id`) ON DELETE CASCADE  ON UPDATE CASCADE,
  CONSTRAINT `fk_notes_author` FOREIGN KEY (`author_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE `reply_templates` (
  `id`              INT          NOT NULL AUTO_INCREMENT,
  `name`            VARCHAR(120) NOT NULL,
  `category`        VARCHAR(80)  NULL,
  `body`            TEXT         NOT NULL,
  `variables`       JSON         NULL,
  `is_active`       BOOLEAN      NOT NULL DEFAULT TRUE,
  `created_by_id`   BIGINT       NULL,
  `created_at`      DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`      DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_templates_name` (`name`),
  KEY `idx_templates_category` (`category`),
  KEY `idx_templates_active` (`is_active`),
  CONSTRAINT `fk_templates_created_by` FOREIGN KEY (`created_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE `case_replies` (
  `id`                BIGINT        NOT NULL AUTO_INCREMENT,
  `case_id`           BIGINT        NOT NULL,
  `author_id`         BIGINT        NOT NULL,
  `approver_id`       BIGINT        NULL,
  `template_id`       INT           NULL,
  `body`              TEXT          NOT NULL,
  `status`            ENUM('DRAFT','PENDING_APPROVAL','APPROVED','REJECTED','PUBLISHED','FAILED') NOT NULL DEFAULT 'DRAFT',
  `external_post_id`  VARCHAR(255)  NULL,
  `rejection_reason`  VARCHAR(500)  NULL,
  `publish_error`     VARCHAR(1000) NULL,
  `submitted_at`      DATETIME(3)   NULL,
  `approved_at`       DATETIME(3)   NULL,
  `published_at`      DATETIME(3)   NULL,
  `created_at`        DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`        DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `idx_replies_case_created` (`case_id`,`created_at` DESC),
  KEY `idx_replies_status` (`status`),
  KEY `idx_replies_author` (`author_id`),
  CONSTRAINT `fk_replies_case`     FOREIGN KEY (`case_id`)     REFERENCES `cases`(`id`)            ON DELETE CASCADE  ON UPDATE CASCADE,
  CONSTRAINT `fk_replies_author`   FOREIGN KEY (`author_id`)   REFERENCES `users`(`id`)            ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_replies_approver` FOREIGN KEY (`approver_id`) REFERENCES `users`(`id`)            ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_replies_template` FOREIGN KEY (`template_id`) REFERENCES `reply_templates`(`id`)  ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE `sla_events` (
  `id`          BIGINT       NOT NULL AUTO_INCREMENT,
  `case_id`     BIGINT       NOT NULL,
  `type`        ENUM('FIRST_RESPONSE_BREACH','RESOLUTION_BREACH','FIRST_RESPONSE_MET','RESOLUTION_MET') NOT NULL,
  `occurred_at` DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `details`     VARCHAR(500) NULL,
  PRIMARY KEY (`id`),
  KEY `idx_sla_events_case_occurred` (`case_id`,`occurred_at`),
  KEY `idx_sla_events_type_occurred` (`type`,`occurred_at`),
  CONSTRAINT `fk_sla_events_case` FOREIGN KEY (`case_id`) REFERENCES `cases`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- NOTIFICATIONS / OBSERVABILITY / SETTINGS
-- -----------------------------------------------------------------------------

CREATE TABLE `notifications` (
  `id`         BIGINT       NOT NULL AUTO_INCREMENT,
  `user_id`    BIGINT       NOT NULL,
  `type`       ENUM('CASE_ASSIGNED','CASE_REASSIGNED','CASE_ESCALATED','REPLY_PENDING_APPROVAL','REPLY_APPROVED','REPLY_REJECTED','REPLY_PUBLISHED','REPLY_FAILED','SLA_BREACH_WARNING','SLA_BREACHED','MENTION_KEYWORD_HIT','SYSTEM') NOT NULL,
  `title`      VARCHAR(255) NOT NULL,
  `body`       TEXT         NULL,
  `data`       JSON         NULL,
  `read_at`    DATETIME(3)  NULL,
  `created_at` DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `idx_notifications_user_read_created` (`user_id`,`read_at`,`created_at` DESC),
  KEY `idx_notifications_type` (`type`),
  CONSTRAINT `fk_notifications_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE `audit_logs` (
  `id`           BIGINT       NOT NULL AUTO_INCREMENT,
  `user_id`      BIGINT       NULL,
  `action`       VARCHAR(100) NOT NULL,
  `entity_type`  VARCHAR(80)  NOT NULL,
  `entity_id`    BIGINT       NULL,
  `before_data`  JSON         NULL,
  `after_data`   JSON         NULL,
  `ip_address`   VARCHAR(64)  NULL,
  `user_agent`   VARCHAR(500) NULL,
  `request_id`   VARCHAR(64)  NULL,
  `created_at`   DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `idx_audit_entity_created` (`entity_type`,`entity_id`,`created_at` DESC),
  KEY `idx_audit_user_created`   (`user_id`,`created_at` DESC),
  KEY `idx_audit_action_created` (`action`,`created_at` DESC),
  CONSTRAINT `fk_audit_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE `activity_logs` (
  `id`         BIGINT       NOT NULL AUTO_INCREMENT,
  `user_id`    BIGINT       NULL,
  `event`      VARCHAR(80)  NOT NULL,
  `success`    BOOLEAN      NOT NULL DEFAULT TRUE,
  `ip_address` VARCHAR(64)  NULL,
  `user_agent` VARCHAR(500) NULL,
  `details`    JSON         NULL,
  `created_at` DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `idx_activity_user_created`  (`user_id`,`created_at` DESC),
  KEY `idx_activity_event_created` (`event`,`created_at` DESC),
  CONSTRAINT `fk_activity_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE `system_settings` (
  `id`              INT          NOT NULL AUTO_INCREMENT,
  `key`             VARCHAR(120) NOT NULL,
  `value`           JSON         NOT NULL,
  `description`     VARCHAR(500) NULL,
  `updated_by_id`   BIGINT       NULL,
  `updated_at`      DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_settings_key` (`key`),
  CONSTRAINT `fk_settings_updated_by` FOREIGN KEY (`updated_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
