-- PredictiveBug Database Schema
-- Complete MySQL Schema for all 16 tables

CREATE DATABASE IF NOT EXISTS `predictivebug`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `predictivebug`;

-- ============================================================
-- Table: users
-- ============================================================
CREATE TABLE IF NOT EXISTS `users` (
    `id`              INT           NOT NULL AUTO_INCREMENT,
    `username`        VARCHAR(100)  NOT NULL,
    `email`           VARCHAR(255)  NOT NULL,
    `full_name`       VARCHAR(255)  NULL,
    `hashed_password` VARCHAR(255)  NOT NULL,
    `is_active`       TINYINT(1)    NOT NULL DEFAULT 1,
    `github_token`    TEXT          NULL,
    `created_at`      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at`      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_users_username` (`username`),
    UNIQUE KEY `uq_users_email`    (`email`),
    KEY `ix_users_username` (`username`),
    KEY `ix_users_email`    (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Table: projects
-- ============================================================
CREATE TABLE IF NOT EXISTS `projects` (
    `id`          INT          NOT NULL AUTO_INCREMENT,
    `owner_id`    INT          NOT NULL,
    `name`        VARCHAR(255) NOT NULL,
    `description` TEXT         NULL,
    `status`      VARCHAR(50)  NOT NULL DEFAULT 'created',
    `created_at`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `ix_projects_id` (`id`),
    CONSTRAINT `fk_projects_owner` FOREIGN KEY (`owner_id`)
        REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Table: repositories
-- ============================================================
CREATE TABLE IF NOT EXISTS `repositories` (
    `id`                     INT          NOT NULL AUTO_INCREMENT,
    `project_id`             INT          NOT NULL,
    `github_url`             VARCHAR(500) NOT NULL,
    `owner`                  VARCHAR(255) NOT NULL,
    `repo_name`              VARCHAR(255) NOT NULL,
    `full_name`              VARCHAR(512) NOT NULL,
    `description`            TEXT         NULL,
    `default_branch`         VARCHAR(100) NOT NULL DEFAULT 'main',
    `primary_language`       VARCHAR(100) NULL,
    `is_private`             TINYINT(1)   NOT NULL DEFAULT 0,
    `stars`                  INT          NOT NULL DEFAULT 0,
    `forks`                  INT          NOT NULL DEFAULT 0,
    `open_issues`            INT          NOT NULL DEFAULT 0,
    `total_commits_collected` INT         NOT NULL DEFAULT 0,
    `last_synced_at`         DATETIME     NULL,
    `github_repo_id`         BIGINT       NULL,
    `created_at`             DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at`             DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_repositories_project_id` (`project_id`),
    CONSTRAINT `fk_repositories_project` FOREIGN KEY (`project_id`)
        REFERENCES `projects` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Table: commits
-- ============================================================
CREATE TABLE IF NOT EXISTS `commits` (
    `id`                 INT          NOT NULL AUTO_INCREMENT,
    `project_id`         INT          NOT NULL,
    `sha`                VARCHAR(40)  NOT NULL,
    `message`            TEXT         NULL,
    `author_name`        VARCHAR(255) NULL,
    `author_email`       VARCHAR(255) NULL,
    `committed_at`       DATETIME     NULL,
    `additions`          INT          NOT NULL DEFAULT 0,
    `deletions`          INT          NOT NULL DEFAULT 0,
    `total_changes`      INT          NOT NULL DEFAULT 0,
    `files_changed_count` INT         NOT NULL DEFAULT 0,
    `created_at`         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_project_commit` (`project_id`, `sha`),
    KEY `ix_commits_id` (`id`),
    CONSTRAINT `fk_commits_project` FOREIGN KEY (`project_id`)
        REFERENCES `projects` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Table: changed_files
-- ============================================================
CREATE TABLE IF NOT EXISTS `changed_files` (
    `id`                INT           NOT NULL AUTO_INCREMENT,
    `commit_id`         INT           NOT NULL,
    `filename`          VARCHAR(1000) NOT NULL,
    `status`            VARCHAR(50)   NULL,
    `additions`         INT           NOT NULL DEFAULT 0,
    `deletions`         INT           NOT NULL DEFAULT 0,
    `changes`           INT           NOT NULL DEFAULT 0,
    `previous_filename` VARCHAR(1000) NULL,
    PRIMARY KEY (`id`),
    KEY `ix_changed_files_id` (`id`),
    CONSTRAINT `fk_changed_files_commit` FOREIGN KEY (`commit_id`)
        REFERENCES `commits` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Table: modules
-- ============================================================
CREATE TABLE IF NOT EXISTS `modules` (
    `id`          INT           NOT NULL AUTO_INCREMENT,
    `project_id`  INT           NOT NULL,
    `name`        VARCHAR(1000) NOT NULL,
    `module_path` VARCHAR(1000) NOT NULL,
    `language`    VARCHAR(50)   NULL,
    `created_at`  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at`  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `ix_modules_id` (`id`),
    CONSTRAINT `fk_modules_project` FOREIGN KEY (`project_id`)
        REFERENCES `projects` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Table: code_metrics
-- ============================================================
CREATE TABLE IF NOT EXISTS `code_metrics` (
    `id`                     INT     NOT NULL AUTO_INCREMENT,
    `module_id`              INT     NOT NULL,
    `loc`                    INT     NOT NULL DEFAULT 0,
    `cyclomatic_complexity`  DOUBLE  NOT NULL DEFAULT 0.0,
    `commit_count`           INT     NOT NULL DEFAULT 0,
    `contributor_count`      INT     NOT NULL DEFAULT 0,
    `code_churn`             INT     NOT NULL DEFAULT 0,
    `modification_count`     INT     NOT NULL DEFAULT 0,
    `additions`              INT     NOT NULL DEFAULT 0,
    `deletions`              INT     NOT NULL DEFAULT 0,
    `historical_defect_count` INT    NOT NULL DEFAULT 0,
    `defect_density`         DOUBLE  NOT NULL DEFAULT 0.0,
    `recent_change_frequency` DOUBLE NOT NULL DEFAULT 0.0,
    `calculated_at`          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_code_metrics_module_id` (`module_id`),
    CONSTRAINT `fk_code_metrics_module` FOREIGN KEY (`module_id`)
        REFERENCES `modules` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Table: historical_bugs
-- ============================================================
CREATE TABLE IF NOT EXISTS `historical_bugs` (
    `id`               INT           NOT NULL AUTO_INCREMENT,
    `project_id`       INT           NOT NULL,
    `github_issue_id`  INT           NULL,
    `issue_number`     INT           NULL,
    `title`            VARCHAR(1000) NOT NULL,
    `description`      TEXT          NULL,
    `labels`           TEXT          NULL,
    `state`            VARCHAR(50)   NULL,
    `created_at_github` DATETIME     NULL,
    `closed_at_github`  DATETIME     NULL,
    `source`           VARCHAR(50)   NOT NULL DEFAULT 'github',
    `created_at`       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `ix_historical_bugs_id` (`id`),
    CONSTRAINT `fk_historical_bugs_project` FOREIGN KEY (`project_id`)
        REFERENCES `projects` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Table: module_defects
-- ============================================================
CREATE TABLE IF NOT EXISTS `module_defects` (
    `id`           INT           NOT NULL AUTO_INCREMENT,
    `bug_id`       INT           NOT NULL,
    `module_path`  VARCHAR(1000) NOT NULL,
    `is_confirmed` TINYINT(1)    NOT NULL DEFAULT 0,
    `created_at`   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `ix_module_defects_id` (`id`),
    CONSTRAINT `fk_module_defects_bug` FOREIGN KEY (`bug_id`)
        REFERENCES `historical_bugs` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Table: extracted_features
-- ============================================================
CREATE TABLE IF NOT EXISTS `extracted_features` (
    `id`                      INT        NOT NULL AUTO_INCREMENT,
    `module_id`               INT        NOT NULL,
    `loc`                     DOUBLE     NOT NULL DEFAULT 0.0,
    `cyclomatic_complexity`   DOUBLE     NOT NULL DEFAULT 0.0,
    `commit_count`            DOUBLE     NOT NULL DEFAULT 0.0,
    `code_churn`              DOUBLE     NOT NULL DEFAULT 0.0,
    `contributor_count`       DOUBLE     NOT NULL DEFAULT 0.0,
    `modification_frequency`  DOUBLE     NOT NULL DEFAULT 0.0,
    `historical_defect_count` DOUBLE     NOT NULL DEFAULT 0.0,
    `defect_density`          DOUBLE     NOT NULL DEFAULT 0.0,
    `recent_change_activity`  DOUBLE     NOT NULL DEFAULT 0.0,
    `is_defective`            TINYINT(1) NULL,
    `extracted_at`            DATETIME   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_extracted_features_module_id` (`module_id`),
    CONSTRAINT `fk_extracted_features_module` FOREIGN KEY (`module_id`)
        REFERENCES `modules` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Table: ml_models
-- ============================================================
CREATE TABLE IF NOT EXISTS `ml_models` (
    `id`               INT          NOT NULL AUTO_INCREMENT,
    `project_id`       INT          NOT NULL,
    `model_name`       VARCHAR(100) NOT NULL,
    `model_path`       VARCHAR(500) NULL,
    `accuracy`         DOUBLE       NULL,
    `precision_score`  DOUBLE       NULL,
    `recall_score`     DOUBLE       NULL,
    `f1_score`         DOUBLE       NULL,
    `roc_auc`          DOUBLE       NULL,
    `confusion_matrix` TEXT         NULL,
    `feature_importance` TEXT       NULL,
    `training_samples` INT          NULL,
    `is_active`        TINYINT(1)   NOT NULL DEFAULT 1,
    `data_source`      VARCHAR(50)  NOT NULL DEFAULT 'real',
    `trained_at`       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `ix_ml_models_id` (`id`),
    CONSTRAINT `fk_ml_models_project` FOREIGN KEY (`project_id`)
        REFERENCES `projects` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Table: predictions
-- ============================================================
CREATE TABLE IF NOT EXISTS `predictions` (
    `id`                 INT          NOT NULL AUTO_INCREMENT,
    `project_id`         INT          NOT NULL,
    `module_id`          INT          NOT NULL,
    `model_id`           INT          NULL,
    `defect_probability` DOUBLE       NOT NULL,
    `risk_score`         DOUBLE       NOT NULL,
    `risk_category`      VARCHAR(20)  NOT NULL,
    `explanation`        TEXT         NULL,
    `predicted_at`       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `ix_predictions_id` (`id`),
    CONSTRAINT `fk_predictions_project` FOREIGN KEY (`project_id`)
        REFERENCES `projects` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_predictions_module` FOREIGN KEY (`module_id`)
        REFERENCES `modules` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_predictions_model` FOREIGN KEY (`model_id`)
        REFERENCES `ml_models` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Table: module_dependencies
-- ============================================================
CREATE TABLE IF NOT EXISTS `module_dependencies` (
    `id`               INT         NOT NULL AUTO_INCREMENT,
    `source_module_id` INT         NOT NULL,
    `target_module_id` INT         NOT NULL,
    `dependency_type`  VARCHAR(50) NOT NULL DEFAULT 'import',
    `created_at`       DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `ix_module_dependencies_id` (`id`),
    CONSTRAINT `fk_module_dep_source` FOREIGN KEY (`source_module_id`)
        REFERENCES `modules` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_module_dep_target` FOREIGN KEY (`target_module_id`)
        REFERENCES `modules` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Table: impact_analyses
-- ============================================================
CREATE TABLE IF NOT EXISTS `impact_analyses` (
    `id`                  INT           NOT NULL AUTO_INCREMENT,
    `project_id`          INT           NOT NULL,
    `changed_module_path` VARCHAR(1000) NOT NULL,
    `directly_affected`   TEXT          NULL,
    `indirectly_affected` TEXT          NULL,
    `impact_score`        DOUBLE        NOT NULL DEFAULT 0.0,
    `total_affected_count` INT          NOT NULL DEFAULT 0,
    `analyzed_at`         DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `ix_impact_analyses_id` (`id`),
    CONSTRAINT `fk_impact_analyses_project` FOREIGN KEY (`project_id`)
        REFERENCES `projects` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Table: testing_recommendations
-- ============================================================
CREATE TABLE IF NOT EXISTS `testing_recommendations` (
    `id`                  INT          NOT NULL AUTO_INCREMENT,
    `project_id`          INT          NOT NULL,
    `module_id`           INT          NOT NULL,
    `priority`            VARCHAR(20)  NOT NULL,
    `priority_score`      DOUBLE       NOT NULL DEFAULT 0.0,
    `recommendation_type` VARCHAR(50)  NOT NULL DEFAULT 'unit_test',
    `explanation`         TEXT         NULL,
    `status`              VARCHAR(50)  NOT NULL DEFAULT 'pending',
    `testing_order`       INT          NOT NULL DEFAULT 0,
    `created_at`          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at`          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `ix_testing_recommendations_id` (`id`),
    CONSTRAINT `fk_testing_rec_project` FOREIGN KEY (`project_id`)
        REFERENCES `projects` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_testing_rec_module` FOREIGN KEY (`module_id`)
        REFERENCES `modules` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Table: testing_results
-- ============================================================
CREATE TABLE IF NOT EXISTS `testing_results` (
    `id`                INT          NOT NULL AUTO_INCREMENT,
    `recommendation_id` INT          NOT NULL,
    `tester_name`       VARCHAR(255) NULL,
    `result_status`     VARCHAR(50)  NOT NULL,
    `defects_found`     INT          NOT NULL DEFAULT 0,
    `notes`             TEXT         NULL,
    `tested_at`         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `ix_testing_results_id` (`id`),
    CONSTRAINT `fk_testing_results_rec` FOREIGN KEY (`recommendation_id`)
        REFERENCES `testing_recommendations` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
