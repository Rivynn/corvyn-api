import { MigrationInterface, QueryRunner } from 'typeorm';

export class AutoInit17972463579081797246358205 implements MigrationInterface {
  name = 'AutoInit17972463579081797246358205';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`app_configs\` (\`id\` varchar(36) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deleted_at\` datetime(6) NULL, \`config_key\` varchar(64) NOT NULL DEFAULT 'primary', \`app_name\` varchar(120) NOT NULL, \`app_short_name\` varchar(40) NOT NULL, \`tagline\` varchar(240) NOT NULL, \`logo_url\` varchar(500) NOT NULL, \`logo_dark_url\` varchar(500) NOT NULL, \`favicon_url\` varchar(500) NOT NULL, \`support_email\` varchar(160) NOT NULL, \`support_phone\` varchar(40) NOT NULL, \`default_locale\` varchar(16) NOT NULL DEFAULT 'id', \`default_timezone\` varchar(64) NOT NULL DEFAULT 'Asia/Makassar', \`maintenance_mode\` tinyint NOT NULL DEFAULT 0, \`maintenance_title\` varchar(160) NOT NULL, \`maintenance_message\` text NOT NULL, \`maintenance_estimated_end_at\` datetime NULL, \`maintenance_allow_bypass\` tinyint NOT NULL DEFAULT 1, \`is_locked_default\` tinyint NOT NULL DEFAULT 1, UNIQUE INDEX \`uq_app_configs_key\` (\`config_key\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`login_attempts\` (\`id\` varchar(36) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deleted_at\` datetime(6) NULL, \`user_id\` varchar(255) NULL, \`email\` varchar(160) NOT NULL, \`method\` varchar(20) NOT NULL, \`status\` varchar(20) NOT NULL, \`failure_reason\` varchar(80) NULL, \`ip_address\` varchar(64) NULL, \`user_agent\` varchar(255) NULL, \`client_type\` varchar(32) NULL, \`trace_id\` varchar(80) NULL, INDEX \`idx_login_attempts_status_created\` (\`status\`, \`created_at\`), INDEX \`idx_login_attempts_user_created\` (\`user_id\`, \`created_at\`), INDEX \`idx_login_attempts_email_created\` (\`email\`, \`created_at\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`activity_logs\` (\`id\` varchar(36) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deleted_at\` datetime(6) NULL, \`action\` varchar(100) NOT NULL, \`entity_type\` varchar(80) NOT NULL, \`entity_id\` varchar(120) NOT NULL, \`summary\` varchar(255) NOT NULL, \`severity\` varchar(20) NOT NULL DEFAULT 'info', \`trace_id\` varchar(80) NOT NULL, \`actor_id\` varchar(120) NULL, \`actor_role\` varchar(64) NULL, \`actor_label\` varchar(120) NULL, \`metadata\` text NULL, INDEX \`idx_activity_trace\` (\`trace_id\`), INDEX \`idx_activity_action\` (\`action\`), INDEX \`idx_activity_entity\` (\`entity_type\`, \`entity_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`password_histories\` (\`id\` varchar(36) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deleted_at\` datetime(6) NULL, \`user_id\` varchar(255) NOT NULL, \`password_hash\` varchar(255) NOT NULL, \`change_reason\` varchar(32) NOT NULL, \`changed_ip\` varchar(64) NULL, \`user_agent\` varchar(255) NULL, \`trace_id\` varchar(80) NULL, INDEX \`idx_pwd_history_user_created\` (\`user_id\`, \`created_at\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`password_reset_tokens\` (\`id\` varchar(36) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deleted_at\` datetime(6) NULL, \`user_id\` varchar(255) NOT NULL, \`token_hash\` varchar(128) NOT NULL, \`expires_at\` datetime NOT NULL, \`used_at\` datetime NULL, \`requested_ip\` varchar(64) NULL, \`user_agent\` varchar(255) NULL, UNIQUE INDEX \`uq_pwd_reset_hash\` (\`token_hash\`), INDEX \`idx_pwd_reset_user\` (\`user_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`refresh_tokens\` (\`id\` varchar(36) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deleted_at\` datetime(6) NULL, \`user_id\` varchar(255) NOT NULL, \`token_hash\` varchar(128) NOT NULL, \`expires_at\` datetime NOT NULL, \`revoked_at\` datetime NULL, \`replaced_by_id\` varchar(255) NULL, \`client_type\` varchar(32) NOT NULL DEFAULT 'web', \`device_name\` varchar(160) NULL, \`user_agent\` varchar(255) NULL, \`ip_address\` varchar(64) NULL, \`last_used_at\` datetime NULL, INDEX \`idx_refresh_tokens_user\` (\`user_id\`), INDEX \`idx_refresh_tokens_hash\` (\`token_hash\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`cms_sections\` (\`id\` varchar(36) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deleted_at\` datetime(6) NULL, \`slug\` varchar(80) NOT NULL, \`section_key\` varchar(64) NOT NULL, \`title\` varchar(180) NOT NULL, \`subtitle\` varchar(280) NOT NULL, \`description\` text NOT NULL, \`image_url\` varchar(500) NULL, \`cta_label\` varchar(80) NULL, \`cta_url\` varchar(300) NULL, \`highlights\` json NOT NULL, \`display_order\` int NOT NULL DEFAULT '0', \`is_published\` tinyint NOT NULL DEFAULT 1, \`is_system_default\` tinyint NOT NULL DEFAULT 0, INDEX \`idx_cms_sections_active_order\` (\`is_published\`, \`display_order\`), UNIQUE INDEX \`uq_cms_sections_slug\` (\`slug\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`stored_files\` (\`id\` varchar(36) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deleted_at\` datetime(6) NULL, \`owner_id\` varchar(36) NOT NULL, \`public_id\` varchar(64) NOT NULL, \`visibility\` varchar(16) NOT NULL DEFAULT 'PRIVATE', \`purpose\` varchar(64) NULL, \`original_name\` varchar(255) NOT NULL, \`storage_key\` varchar(255) NOT NULL, \`mime_type\` varchar(120) NOT NULL, \`size_bytes\` bigint NOT NULL, \`iv_hex\` varchar(64) NULL, \`auth_tag_hex\` varchar(64) NULL, UNIQUE INDEX \`uq_stored_files_key\` (\`storage_key\`), INDEX \`idx_stored_files_visibility\` (\`visibility\`), INDEX \`idx_stored_files_owner\` (\`owner_id\`), UNIQUE INDEX \`IDX_14db6f462c84ba8ab9cd22aa13\` (\`public_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`notification_recipients\` (\`id\` varchar(36) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deleted_at\` datetime(6) NULL, \`notification_id\` varchar(36) NOT NULL, \`user_id\` varchar(36) NOT NULL, \`delivered_at\` datetime NULL, \`is_read\` tinyint NOT NULL DEFAULT 0, \`read_at\` datetime NULL, INDEX \`idx_notif_recipient_user_delivered\` (\`user_id\`, \`delivered_at\`), INDEX \`idx_notif_recipient_user_read\` (\`user_id\`, \`is_read\`, \`created_at\`), UNIQUE INDEX \`uq_notif_recipient\` (\`notification_id\`, \`user_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`notifications\` (\`id\` varchar(36) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deleted_at\` datetime(6) NULL, \`type\` varchar(80) NOT NULL, \`category\` varchar(64) NOT NULL DEFAULT 'general', \`title\` varchar(160) NOT NULL, \`body\` text NOT NULL, \`image_url\` varchar(500) NULL, \`action_url\` varchar(500) NULL, \`is_broadcast\` tinyint NOT NULL DEFAULT 0, \`created_by_user_id\` varchar(36) NULL, \`data\` json NOT NULL, INDEX \`idx_notifications_category\` (\`category\`), INDEX \`idx_notifications_type\` (\`type\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`user_devices\` (\`id\` varchar(36) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deleted_at\` datetime(6) NULL, \`user_id\` varchar(36) NOT NULL, \`fcm_token\` varchar(255) NOT NULL, \`platform\` varchar(32) NOT NULL DEFAULT 'android', \`device_name\` varchar(120) NULL, \`is_active\` tinyint NOT NULL DEFAULT 1, INDEX \`idx_user_devices_user_active\` (\`user_id\`, \`is_active\`), UNIQUE INDEX \`uq_user_device_token\` (\`fcm_token\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`menu_items\` (\`id\` varchar(36) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deleted_at\` datetime(6) NULL, \`key\` varchar(80) NOT NULL, \`label\` varchar(100) NOT NULL, \`panel_key\` varchar(40) NOT NULL DEFAULT 'main_panel', \`route\` varchar(180) NOT NULL, \`icon\` varchar(80) NOT NULL DEFAULT 'tabler-circle', \`color\` varchar(32) NULL, \`required_permission\` varchar(100) NULL, \`sort_order\` int NOT NULL DEFAULT '0', \`is_active\` tinyint NOT NULL DEFAULT 1, INDEX \`idx_menu_items_panel_order\` (\`panel_key\`, \`sort_order\`), UNIQUE INDEX \`uq_menu_items_key\` (\`key\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`permissions\` (\`id\` varchar(36) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deleted_at\` datetime(6) NULL, \`code\` varchar(100) NOT NULL, \`module\` varchar(60) NOT NULL, \`description\` varchar(255) NOT NULL, UNIQUE INDEX \`uq_permissions_code\` (\`code\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`roles\` (\`id\` varchar(36) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deleted_at\` datetime(6) NULL, \`code\` varchar(60) NOT NULL, \`name\` varchar(100) NOT NULL, \`description\` varchar(255) NULL, \`icon\` varchar(80) NOT NULL DEFAULT 'tabler-shield', \`color\` varchar(32) NOT NULL DEFAULT '#059669', \`panel_key\` varchar(40) NOT NULL DEFAULT 'main_panel', \`default_route\` varchar(160) NOT NULL DEFAULT 'admin.overview', \`is_single_account\` tinyint NOT NULL DEFAULT 0, \`can_manage_roles\` tinyint NOT NULL DEFAULT 0, \`is_system\` tinyint NOT NULL DEFAULT 0, UNIQUE INDEX \`uq_roles_code\` (\`code\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`portfolio_project_members\` (\`id\` varchar(36) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deleted_at\` datetime(6) NULL, \`project_id\` varchar(255) NOT NULL, \`user_id\` varchar(255) NOT NULL, \`role_in_project\` varchar(100) NOT NULL DEFAULT 'Contributor', \`contribution_note\` varchar(255) NULL, \`display_order\` int NOT NULL DEFAULT '0', INDEX \`idx_portfolio_project_members_user_id\` (\`user_id\`), UNIQUE INDEX \`uq_portfolio_project_member\` (\`project_id\`, \`user_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`portfolio_projects\` (\`id\` varchar(36) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deleted_at\` datetime(6) NULL, \`owner_user_id\` varchar(255) NOT NULL, \`title\` varchar(160) NOT NULL, \`slug\` varchar(180) NOT NULL, \`summary\` varchar(300) NULL, \`description\` text NULL, \`category\` varchar(80) NULL, \`cover_image_url\` varchar(500) NULL, \`github_url\` varchar(500) NULL, \`demo_url\` varchar(500) NULL, \`tech_stack\` json NOT NULL, \`media\` json NOT NULL, \`started_at\` date NULL, \`finished_at\` date NULL, \`is_team_project\` tinyint NOT NULL DEFAULT 0, \`is_published\` tinyint NOT NULL DEFAULT 1, \`is_featured\` tinyint NOT NULL DEFAULT 0, \`display_order\` int NOT NULL DEFAULT '0', INDEX \`idx_portfolio_projects_public_featured\` (\`is_published\`, \`is_featured\`, \`display_order\`), INDEX \`idx_portfolio_projects_owner_id\` (\`owner_user_id\`), UNIQUE INDEX \`uq_portfolio_projects_slug\` (\`slug\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`user_profiles\` (\`id\` varchar(36) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deleted_at\` datetime(6) NULL, \`user_id\` varchar(255) NOT NULL, \`display_name\` varchar(120) NULL, \`birth_place\` varchar(120) NULL, \`birth_date\` date NULL, \`gender\` varchar(24) NULL, \`phone_number\` varchar(30) NULL, \`city\` varchar(120) NULL, \`headline\` varchar(160) NULL, \`bio\` varchar(500) NULL, \`department_focus\` varchar(100) NULL, \`skills\` json NOT NULL, \`social_links\` json NOT NULL, \`timezone\` varchar(64) NOT NULL DEFAULT 'Asia/Makassar', \`locale\` varchar(16) NOT NULL DEFAULT 'id', UNIQUE INDEX \`uq_user_profiles_user_id\` (\`user_id\`), UNIQUE INDEX \`REL_6ca9503d77ae39b4b5a6cc3ba8\` (\`user_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`users\` (\`id\` varchar(36) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deleted_at\` datetime(6) NULL, \`public_id\` varchar(64) NOT NULL, \`email\` varchar(160) NOT NULL, \`username\` varchar(50) NOT NULL, \`full_name\` varchar(140) NOT NULL, \`phone_number\` varchar(30) NULL, \`password_hash\` varchar(255) NULL, \`google_sub\` varchar(160) NULL, \`avatar_url\` varchar(500) NULL, \`avatar_file_id\` varchar(36) NULL, \`auth_provider\` varchar(20) NOT NULL DEFAULT 'local', \`owner_label\` varchar(120) NULL, \`is_active\` tinyint NOT NULL DEFAULT 1, \`role_id\` varchar(255) NOT NULL, INDEX \`idx_users_google_sub\` (\`google_sub\`), UNIQUE INDEX \`uq_users_username\` (\`username\`), UNIQUE INDEX \`uq_users_email\` (\`email\`), UNIQUE INDEX \`uq_users_public_id\` (\`public_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`role_permissions\` (\`role_id\` varchar(36) NOT NULL, \`permission_id\` varchar(36) NOT NULL, INDEX \`IDX_178199805b901ccd220ab7740e\` (\`role_id\`), INDEX \`IDX_17022daf3f885f7d35423e9971\` (\`permission_id\`), PRIMARY KEY (\`role_id\`, \`permission_id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`password_histories\` ADD CONSTRAINT \`FK_c249db3c7834f0a3e7cdb922347\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`password_reset_tokens\` ADD CONSTRAINT \`FK_52ac39dd8a28730c63aeb428c9c\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`refresh_tokens\` ADD CONSTRAINT \`FK_3ddc983c5f7bcf132fd8732c3f4\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`notification_recipients\` ADD CONSTRAINT \`FK_021580b5aa0ee301ee359752b45\` FOREIGN KEY (\`notification_id\`) REFERENCES \`notifications\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`portfolio_project_members\` ADD CONSTRAINT \`FK_a0e1ce3dca38ef95c14196e17e4\` FOREIGN KEY (\`project_id\`) REFERENCES \`portfolio_projects\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`portfolio_project_members\` ADD CONSTRAINT \`FK_5fcb572076613108e83f0fb1f22\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`portfolio_projects\` ADD CONSTRAINT \`FK_1cd1b82423072203925ee9bfa4b\` FOREIGN KEY (\`owner_user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`user_profiles\` ADD CONSTRAINT \`FK_6ca9503d77ae39b4b5a6cc3ba88\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`users\` ADD CONSTRAINT \`FK_a2cecd1a3531c0b041e29ba46e1\` FOREIGN KEY (\`role_id\`) REFERENCES \`roles\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`role_permissions\` ADD CONSTRAINT \`FK_178199805b901ccd220ab7740ec\` FOREIGN KEY (\`role_id\`) REFERENCES \`roles\`(\`id\`) ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE \`role_permissions\` ADD CONSTRAINT \`FK_17022daf3f885f7d35423e9971e\` FOREIGN KEY (\`permission_id\`) REFERENCES \`permissions\`(\`id\`) ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`role_permissions\` DROP FOREIGN KEY \`FK_17022daf3f885f7d35423e9971e\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`role_permissions\` DROP FOREIGN KEY \`FK_178199805b901ccd220ab7740ec\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`users\` DROP FOREIGN KEY \`FK_a2cecd1a3531c0b041e29ba46e1\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`user_profiles\` DROP FOREIGN KEY \`FK_6ca9503d77ae39b4b5a6cc3ba88\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`portfolio_projects\` DROP FOREIGN KEY \`FK_1cd1b82423072203925ee9bfa4b\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`portfolio_project_members\` DROP FOREIGN KEY \`FK_5fcb572076613108e83f0fb1f22\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`portfolio_project_members\` DROP FOREIGN KEY \`FK_a0e1ce3dca38ef95c14196e17e4\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`notification_recipients\` DROP FOREIGN KEY \`FK_021580b5aa0ee301ee359752b45\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`refresh_tokens\` DROP FOREIGN KEY \`FK_3ddc983c5f7bcf132fd8732c3f4\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`password_reset_tokens\` DROP FOREIGN KEY \`FK_52ac39dd8a28730c63aeb428c9c\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`password_histories\` DROP FOREIGN KEY \`FK_c249db3c7834f0a3e7cdb922347\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_17022daf3f885f7d35423e9971\` ON \`role_permissions\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_178199805b901ccd220ab7740e\` ON \`role_permissions\``,
    );
    await queryRunner.query(`DROP TABLE \`role_permissions\``);
    await queryRunner.query(`DROP INDEX \`uq_users_public_id\` ON \`users\``);
    await queryRunner.query(`DROP INDEX \`uq_users_email\` ON \`users\``);
    await queryRunner.query(`DROP INDEX \`uq_users_username\` ON \`users\``);
    await queryRunner.query(`DROP INDEX \`idx_users_google_sub\` ON \`users\``);
    await queryRunner.query(`DROP TABLE \`users\``);
    await queryRunner.query(
      `DROP INDEX \`REL_6ca9503d77ae39b4b5a6cc3ba8\` ON \`user_profiles\``,
    );
    await queryRunner.query(
      `DROP INDEX \`uq_user_profiles_user_id\` ON \`user_profiles\``,
    );
    await queryRunner.query(`DROP TABLE \`user_profiles\``);
    await queryRunner.query(
      `DROP INDEX \`uq_portfolio_projects_slug\` ON \`portfolio_projects\``,
    );
    await queryRunner.query(
      `DROP INDEX \`idx_portfolio_projects_owner_id\` ON \`portfolio_projects\``,
    );
    await queryRunner.query(
      `DROP INDEX \`idx_portfolio_projects_public_featured\` ON \`portfolio_projects\``,
    );
    await queryRunner.query(`DROP TABLE \`portfolio_projects\``);
    await queryRunner.query(
      `DROP INDEX \`uq_portfolio_project_member\` ON \`portfolio_project_members\``,
    );
    await queryRunner.query(
      `DROP INDEX \`idx_portfolio_project_members_user_id\` ON \`portfolio_project_members\``,
    );
    await queryRunner.query(`DROP TABLE \`portfolio_project_members\``);
    await queryRunner.query(`DROP INDEX \`uq_roles_code\` ON \`roles\``);
    await queryRunner.query(`DROP TABLE \`roles\``);
    await queryRunner.query(
      `DROP INDEX \`uq_permissions_code\` ON \`permissions\``,
    );
    await queryRunner.query(`DROP TABLE \`permissions\``);
    await queryRunner.query(
      `DROP INDEX \`uq_menu_items_key\` ON \`menu_items\``,
    );
    await queryRunner.query(
      `DROP INDEX \`idx_menu_items_panel_order\` ON \`menu_items\``,
    );
    await queryRunner.query(`DROP TABLE \`menu_items\``);
    await queryRunner.query(
      `DROP INDEX \`uq_user_device_token\` ON \`user_devices\``,
    );
    await queryRunner.query(
      `DROP INDEX \`idx_user_devices_user_active\` ON \`user_devices\``,
    );
    await queryRunner.query(`DROP TABLE \`user_devices\``);
    await queryRunner.query(
      `DROP INDEX \`idx_notifications_type\` ON \`notifications\``,
    );
    await queryRunner.query(
      `DROP INDEX \`idx_notifications_category\` ON \`notifications\``,
    );
    await queryRunner.query(`DROP TABLE \`notifications\``);
    await queryRunner.query(
      `DROP INDEX \`uq_notif_recipient\` ON \`notification_recipients\``,
    );
    await queryRunner.query(
      `DROP INDEX \`idx_notif_recipient_user_read\` ON \`notification_recipients\``,
    );
    await queryRunner.query(
      `DROP INDEX \`idx_notif_recipient_user_delivered\` ON \`notification_recipients\``,
    );
    await queryRunner.query(`DROP TABLE \`notification_recipients\``);
    await queryRunner.query(
      `DROP INDEX \`IDX_14db6f462c84ba8ab9cd22aa13\` ON \`stored_files\``,
    );
    await queryRunner.query(
      `DROP INDEX \`idx_stored_files_owner\` ON \`stored_files\``,
    );
    await queryRunner.query(
      `DROP INDEX \`idx_stored_files_visibility\` ON \`stored_files\``,
    );
    await queryRunner.query(
      `DROP INDEX \`uq_stored_files_key\` ON \`stored_files\``,
    );
    await queryRunner.query(`DROP TABLE \`stored_files\``);
    await queryRunner.query(
      `DROP INDEX \`uq_cms_sections_slug\` ON \`cms_sections\``,
    );
    await queryRunner.query(
      `DROP INDEX \`idx_cms_sections_active_order\` ON \`cms_sections\``,
    );
    await queryRunner.query(`DROP TABLE \`cms_sections\``);
    await queryRunner.query(
      `DROP INDEX \`idx_refresh_tokens_hash\` ON \`refresh_tokens\``,
    );
    await queryRunner.query(
      `DROP INDEX \`idx_refresh_tokens_user\` ON \`refresh_tokens\``,
    );
    await queryRunner.query(`DROP TABLE \`refresh_tokens\``);
    await queryRunner.query(
      `DROP INDEX \`idx_pwd_reset_user\` ON \`password_reset_tokens\``,
    );
    await queryRunner.query(
      `DROP INDEX \`uq_pwd_reset_hash\` ON \`password_reset_tokens\``,
    );
    await queryRunner.query(`DROP TABLE \`password_reset_tokens\``);
    await queryRunner.query(
      `DROP INDEX \`idx_pwd_history_user_created\` ON \`password_histories\``,
    );
    await queryRunner.query(`DROP TABLE \`password_histories\``);
    await queryRunner.query(
      `DROP INDEX \`idx_activity_entity\` ON \`activity_logs\``,
    );
    await queryRunner.query(
      `DROP INDEX \`idx_activity_action\` ON \`activity_logs\``,
    );
    await queryRunner.query(
      `DROP INDEX \`idx_activity_trace\` ON \`activity_logs\``,
    );
    await queryRunner.query(`DROP TABLE \`activity_logs\``);
    await queryRunner.query(
      `DROP INDEX \`idx_login_attempts_email_created\` ON \`login_attempts\``,
    );
    await queryRunner.query(
      `DROP INDEX \`idx_login_attempts_user_created\` ON \`login_attempts\``,
    );
    await queryRunner.query(
      `DROP INDEX \`idx_login_attempts_status_created\` ON \`login_attempts\``,
    );
    await queryRunner.query(`DROP TABLE \`login_attempts\``);
    await queryRunner.query(
      `DROP INDEX \`uq_app_configs_key\` ON \`app_configs\``,
    );
    await queryRunner.query(`DROP TABLE \`app_configs\``);
  }
}
