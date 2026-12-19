-- Neura AI Consolidated Database Schema (8 Core Tables)
-- Menggabungkan 22 tabel lama menjadi 8 tabel inti yang ringkas dan jelas.

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS
  `admin_profiles`, `auth_otp_codes`, `clinical_validations`, `consultation_sessions`,
  `document_attachments`, `inference_cache`, `nakes`, `nakes_profiles`, `oauth_identities`,
  `patient_biomarkers`, `research_dispatches`, `research_subscribers`, `system_cache`,
  `user_profiles`, `audit_logs`, `system_notifications`, `research_articles`,
  `medical_documents`, `consultations`, `patient_profiles`, `auth_sessions`, `users`;

-- 1. Users (menggabungkan users, user_profiles, admin_profiles, nakes, nakes_profiles, oauth_identities)
CREATE TABLE IF NOT EXISTS `users` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `uid` VARCHAR(128) DEFAULT NULL,
  `email` VARCHAR(191) NOT NULL,
  `name` VARCHAR(191) DEFAULT NULL,
  `full_name` VARCHAR(191) DEFAULT NULL,
  `phone` VARCHAR(32) DEFAULT NULL,
  `photo_url` TEXT DEFAULT NULL,
  `avatar_url` TEXT DEFAULT NULL,
  `role` ENUM('User','Nakes','Admin') NOT NULL DEFAULT 'User',
  `password_hash` VARCHAR(255) DEFAULT NULL,
  `oauth_provider` VARCHAR(64) DEFAULT NULL,
  `oauth_subject` VARCHAR(191) DEFAULT NULL,
  `nakes_str_number` VARCHAR(100) DEFAULT NULL,
  `nakes_institution` VARCHAR(191) DEFAULT NULL,
  `is_verified` TINYINT(1) NOT NULL DEFAULT 0,
  `profile_meta` JSON DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_uid` (`uid`),
  UNIQUE KEY `uq_users_email` (`email`),
  KEY `idx_users_role` (`role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Auth Sessions & OTP (menggabungkan auth_sessions & auth_otp_codes)
CREATE TABLE IF NOT EXISTS `auth_sessions` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `session_token` VARCHAR(255) NOT NULL,
  `otp_code` VARCHAR(32) DEFAULT NULL,
  `otp_expires_at` TIMESTAMP NULL DEFAULT NULL,
  `ip_address` VARCHAR(64) DEFAULT NULL,
  `user_agent` VARCHAR(255) DEFAULT NULL,
  `expires_at` TIMESTAMP NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_session_token` (`session_token`),
  KEY `idx_auth_user` (`user_id`),
  CONSTRAINT `fk_auth_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Patient Profiles & Biomarkers (menggabungkan patient_profiles & patient_biomarkers)
CREATE TABLE IF NOT EXISTS `patient_profiles` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `full_name` VARCHAR(191) DEFAULT NULL,
  `age` INT DEFAULT NULL,
  `gender` TINYINT(1) DEFAULT NULL,
  `bmi` DECIMAL(5,2) DEFAULT NULL,
  `mmse` DECIMAL(5,2) DEFAULT NULL,
  `functional_assessment` DECIMAL(5,2) DEFAULT NULL,
  `adl` DECIMAL(5,2) DEFAULT NULL,
  `biomarkers_json` JSON NOT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_patient_user` (`user_id`),
  CONSTRAINT `fk_patient_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Consultations & Validations (menggabungkan consultations, consultation_sessions, clinical_validations)
CREATE TABLE IF NOT EXISTS `consultations` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `nakes_code` VARCHAR(64) NOT NULL,
  `patient_user_id` BIGINT UNSIGNED DEFAULT NULL,
  `nakes_user_id` BIGINT UNSIGNED DEFAULT NULL,
  `messages_json` JSON DEFAULT NULL,
  `validation_status` ENUM('pending','validated','rejected') NOT NULL DEFAULT 'pending',
  `validation_notes` TEXT DEFAULT NULL,
  `validated_at` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_nakes_code` (`nakes_code`),
  KEY `idx_consult_patient` (`patient_user_id`),
  KEY `idx_consult_nakes` (`nakes_user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Medical Documents & Attachments (menggabungkan medical_documents & document_attachments)
CREATE TABLE IF NOT EXISTS `medical_documents` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `doc_code` VARCHAR(64) NOT NULL,
  `user_id` BIGINT UNSIGNED DEFAULT NULL,
  `title` VARCHAR(191) NOT NULL,
  `content_json` JSON DEFAULT NULL,
  `attachment_path` VARCHAR(255) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_doc_code` (`doc_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Research Articles & Dispatches (menggabungkan research_articles, research_dispatches, research_subscribers)
CREATE TABLE IF NOT EXISTS `research_articles` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(191) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `summary` TEXT DEFAULT NULL,
  `content` LONGTEXT DEFAULT NULL,
  `status` ENUM('draft','published') NOT NULL DEFAULT 'draft',
  `dispatch_meta` JSON DEFAULT NULL,
  `published_at` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_research_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. System Notifications
CREATE TABLE IF NOT EXISTS `system_notifications` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED DEFAULT NULL,
  `category` VARCHAR(64) NOT NULL DEFAULT 'system',
  `title` VARCHAR(191) NOT NULL,
  `message` TEXT NOT NULL,
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_notif_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Audit Logs
CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `actor_uid` VARCHAR(128) DEFAULT NULL,
  `action` VARCHAR(128) NOT NULL,
  `target` VARCHAR(191) DEFAULT NULL,
  `details_json` JSON DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_audit_actor` (`actor_uid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
