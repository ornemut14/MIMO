CREATE TABLE `auth_tokens` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`type` enum('verify_email','reset_password') NOT NULL,
	`token_hash` varchar(64) NOT NULL,
	`expires_at` datetime NOT NULL,
	`used_at` datetime,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `auth_tokens_id` PRIMARY KEY(`id`),
	CONSTRAINT `auth_tokens_token_hash_unique` UNIQUE(`token_hash`)
);
--> statement-breakpoint
CREATE TABLE `business_customers` (
	`business_id` int NOT NULL,
	`user_id` int NOT NULL,
	`notes` text,
	`joined_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`last_visit_at` datetime,
	CONSTRAINT `business_customers_business_id_user_id_pk` PRIMARY KEY(`business_id`,`user_id`)
);
--> statement-breakpoint
CREATE TABLE `business_members` (
	`business_id` int NOT NULL,
	`user_id` int NOT NULL,
	`role` enum('owner','staff') NOT NULL DEFAULT 'staff',
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `business_members_business_id_user_id_pk` PRIMARY KEY(`business_id`,`user_id`)
);
--> statement-breakpoint
CREATE TABLE `businesses` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slug` varchar(80) NOT NULL,
	`name` varchar(120) NOT NULL,
	`category_id` int,
	`description` text,
	`logo_path` varchar(200),
	`primary_color` varchar(7) NOT NULL DEFAULT '#7c3aed',
	`address` varchar(200),
	`phone` varchar(40),
	`instagram` varchar(80),
	`is_public` boolean NOT NULL DEFAULT true,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `businesses_id` PRIMARY KEY(`id`),
	CONSTRAINT `businesses_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `card_events` (
	`id` int AUTO_INCREMENT NOT NULL,
	`card_id` int NOT NULL,
	`business_id` int NOT NULL,
	`user_id` int NOT NULL,
	`actor_id` int NOT NULL,
	`kind` enum('stamps','adjust','redeem','completed','renewed','joined') NOT NULL,
	`quantity` int NOT NULL DEFAULT 0,
	`note` varchar(200),
	`request_id` varchar(64),
	`meta` json,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `card_events_id` PRIMARY KEY(`id`),
	CONSTRAINT `card_events_request_id_unique` UNIQUE(`request_id`)
);
--> statement-breakpoint
CREATE TABLE `card_rewards` (
	`id` int AUTO_INCREMENT NOT NULL,
	`card_id` int NOT NULL,
	`reward_id` int NOT NULL,
	`business_id` int NOT NULL,
	`user_id` int NOT NULL,
	`title` varchar(120) NOT NULL,
	`stamps_required` int NOT NULL,
	`status` enum('unlocked','redeemed') NOT NULL DEFAULT 'unlocked',
	`unlocked_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`redeemed_at` datetime,
	`redeemed_by` int,
	CONSTRAINT `card_rewards_id` PRIMARY KEY(`id`),
	CONSTRAINT `card_rewards_uq` UNIQUE(`card_id`,`reward_id`)
);
--> statement-breakpoint
CREATE TABLE `loyalty_cards` (
	`id` int AUTO_INCREMENT NOT NULL,
	`program_id` int NOT NULL,
	`business_id` int NOT NULL,
	`user_id` int NOT NULL,
	`cycle` int NOT NULL DEFAULT 1,
	`stamps` int NOT NULL DEFAULT 0,
	`total_stamps` int NOT NULL,
	`status` enum('active','completed','expired') NOT NULL DEFAULT 'active',
	`active_key` varchar(40),
	`previous_card_id` int,
	`started_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`completed_at` datetime,
	`expires_at` datetime,
	CONSTRAINT `loyalty_cards_id` PRIMARY KEY(`id`),
	CONSTRAINT `cards_active_key_uq` UNIQUE(`active_key`)
);
--> statement-breakpoint
CREATE TABLE `categories` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slug` varchar(60) NOT NULL,
	`name` varchar(80) NOT NULL,
	`sort` int NOT NULL DEFAULT 0,
	CONSTRAINT `categories_id` PRIMARY KEY(`id`),
	CONSTRAINT `categories_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `payments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`business_id` int NOT NULL,
	`amount` decimal(12,2) NOT NULL,
	`status` enum('approved','pending','rejected','refunded') NOT NULL,
	`provider` varchar(30) NOT NULL,
	`provider_ref` varchar(120),
	`period_end` datetime,
	`note` varchar(200),
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `payments_id` PRIMARY KEY(`id`),
	CONSTRAINT `payments_provider_ref_unique` UNIQUE(`provider_ref`)
);
--> statement-breakpoint
CREATE TABLE `program_rewards` (
	`id` int AUTO_INCREMENT NOT NULL,
	`program_id` int NOT NULL,
	`stamps_required` int NOT NULL,
	`type` enum('percent','fixed','free_service','gift','extra_service','custom') NOT NULL,
	`title` varchar(120) NOT NULL,
	`value` decimal(12,2),
	`archived` boolean NOT NULL DEFAULT false,
	CONSTRAINT `program_rewards_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `loyalty_programs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`business_id` int NOT NULL,
	`name` varchar(120) NOT NULL,
	`description` varchar(300),
	`total_stamps` int NOT NULL,
	`stamp_icon` enum('star','heart','scissors','nail','sparkle','crown','coffee','check') NOT NULL DEFAULT 'star',
	`bg_color` varchar(7) NOT NULL DEFAULT '#1f1147',
	`fg_color` varchar(7) NOT NULL DEFAULT '#ffffff',
	`accent_color` varchar(7) NOT NULL DEFAULT '#f5b942',
	`terms` text,
	`card_validity_days` int,
	`status` enum('active','paused','ended') NOT NULL DEFAULT 'active',
	`is_public` boolean NOT NULL DEFAULT true,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `loyalty_programs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` varchar(64) NOT NULL,
	`user_id` int NOT NULL,
	`expires_at` datetime NOT NULL,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `sessions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`key` varchar(60) NOT NULL,
	`value` varchar(500) NOT NULL,
	CONSTRAINT `settings_key` PRIMARY KEY(`key`)
);
--> statement-breakpoint
CREATE TABLE `subscriptions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`business_id` int NOT NULL,
	`status` enum('trialing','active','past_due','suspended','canceled') NOT NULL DEFAULT 'trialing',
	`trial_ends_at` datetime,
	`current_period_end` datetime,
	`provider_ref` varchar(120),
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `subscriptions_id` PRIMARY KEY(`id`),
	CONSTRAINT `subscriptions_business_id_unique` UNIQUE(`business_id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(120) NOT NULL,
	`email` varchar(190) NOT NULL,
	`phone` varchar(40),
	`password_hash` varchar(100) NOT NULL,
	`qr_code` varchar(16) NOT NULL,
	`is_superadmin` boolean NOT NULL DEFAULT false,
	`email_verified_at` datetime,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_email_unique` UNIQUE(`email`),
	CONSTRAINT `users_qr_code_unique` UNIQUE(`qr_code`)
);
--> statement-breakpoint
ALTER TABLE `auth_tokens` ADD CONSTRAINT `auth_tokens_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `business_customers` ADD CONSTRAINT `business_customers_business_id_businesses_id_fk` FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `business_customers` ADD CONSTRAINT `business_customers_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `business_members` ADD CONSTRAINT `business_members_business_id_businesses_id_fk` FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `business_members` ADD CONSTRAINT `business_members_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `businesses` ADD CONSTRAINT `businesses_category_id_categories_id_fk` FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `card_events` ADD CONSTRAINT `card_events_card_id_loyalty_cards_id_fk` FOREIGN KEY (`card_id`) REFERENCES `loyalty_cards`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `card_rewards` ADD CONSTRAINT `card_rewards_card_id_loyalty_cards_id_fk` FOREIGN KEY (`card_id`) REFERENCES `loyalty_cards`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `card_rewards` ADD CONSTRAINT `card_rewards_reward_id_program_rewards_id_fk` FOREIGN KEY (`reward_id`) REFERENCES `program_rewards`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `loyalty_cards` ADD CONSTRAINT `loyalty_cards_program_id_loyalty_programs_id_fk` FOREIGN KEY (`program_id`) REFERENCES `loyalty_programs`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `loyalty_cards` ADD CONSTRAINT `loyalty_cards_business_id_businesses_id_fk` FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `loyalty_cards` ADD CONSTRAINT `loyalty_cards_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `payments` ADD CONSTRAINT `payments_business_id_businesses_id_fk` FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `program_rewards` ADD CONSTRAINT `program_rewards_program_id_loyalty_programs_id_fk` FOREIGN KEY (`program_id`) REFERENCES `loyalty_programs`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `loyalty_programs` ADD CONSTRAINT `loyalty_programs_business_id_businesses_id_fk` FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sessions` ADD CONSTRAINT `sessions_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `subscriptions` ADD CONSTRAINT `subscriptions_business_id_businesses_id_fk` FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `auth_tokens_user_idx` ON `auth_tokens` (`user_id`);--> statement-breakpoint
CREATE INDEX `bc_user_idx` ON `business_customers` (`user_id`);--> statement-breakpoint
CREATE INDEX `bm_user_idx` ON `business_members` (`user_id`);--> statement-breakpoint
CREATE INDEX `events_card_idx` ON `card_events` (`card_id`);--> statement-breakpoint
CREATE INDEX `events_business_idx` ON `card_events` (`business_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `events_user_idx` ON `card_events` (`user_id`);--> statement-breakpoint
CREATE INDEX `card_rewards_user_idx` ON `card_rewards` (`user_id`);--> statement-breakpoint
CREATE INDEX `card_rewards_business_idx` ON `card_rewards` (`business_id`,`status`);--> statement-breakpoint
CREATE INDEX `cards_user_idx` ON `loyalty_cards` (`user_id`);--> statement-breakpoint
CREATE INDEX `cards_business_idx` ON `loyalty_cards` (`business_id`);--> statement-breakpoint
CREATE INDEX `rewards_program_idx` ON `program_rewards` (`program_id`);--> statement-breakpoint
CREATE INDEX `programs_business_idx` ON `loyalty_programs` (`business_id`);--> statement-breakpoint
CREATE INDEX `sessions_user_idx` ON `sessions` (`user_id`);