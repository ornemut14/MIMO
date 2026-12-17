CREATE TABLE `business_reminders` (
	`business_id` int NOT NULL,
	`enabled` boolean NOT NULL DEFAULT false,
	`template_key` varchar(60) NOT NULL,
	`title` varchar(60) NOT NULL,
	`body` varchar(180) NOT NULL,
	`interval_days` int NOT NULL DEFAULT 30,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `business_reminders_business_id` PRIMARY KEY(`business_id`)
);
--> statement-breakpoint
CREATE TABLE `error_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`source` varchar(40) NOT NULL,
	`message` varchar(500) NOT NULL,
	`digest` varchar(64),
	`path` varchar(300),
	`method` varchar(10),
	`stack` text,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `error_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `notification_log` (
	`id` int AUTO_INCREMENT NOT NULL,
	`business_id` int,
	`user_id` int NOT NULL,
	`kind` enum('reminder','stamps','reward','test') NOT NULL,
	`dedupe_key` varchar(120),
	`delivered` int NOT NULL DEFAULT 0,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `notification_log_id` PRIMARY KEY(`id`),
	CONSTRAINT `notification_log_dedupe_key_unique` UNIQUE(`dedupe_key`)
);
--> statement-breakpoint
CREATE TABLE `page_views` (
	`id` int AUTO_INCREMENT NOT NULL,
	`day` varchar(10) NOT NULL,
	`visitor_id` varchar(32) NOT NULL,
	`user_id` int,
	`role` enum('guest','client','business','admin') NOT NULL,
	`path` varchar(200) NOT NULL,
	`province` varchar(60),
	`device` enum('mobile','desktop','tablet') NOT NULL,
	`referrer` varchar(120),
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `page_views_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `push_subscriptions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`endpoint` varchar(600) NOT NULL,
	`p256dh` varchar(200) NOT NULL,
	`auth` varchar(100) NOT NULL,
	`user_agent` varchar(200),
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `push_subscriptions_id` PRIMARY KEY(`id`),
	CONSTRAINT `push_endpoint_idx` UNIQUE(`endpoint`)
);
--> statement-breakpoint
ALTER TABLE `sessions` ADD `user_agent` varchar(200);--> statement-breakpoint
ALTER TABLE `sessions` ADD `last_seen_at` datetime;--> statement-breakpoint
ALTER TABLE `subscriptions` ADD `next_plan` enum('basic','featured') DEFAULT 'basic' NOT NULL;--> statement-breakpoint
ALTER TABLE `business_reminders` ADD CONSTRAINT `business_reminders_business_id_businesses_id_fk` FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notification_log` ADD CONSTRAINT `notification_log_business_id_businesses_id_fk` FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notification_log` ADD CONSTRAINT `notification_log_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `push_subscriptions` ADD CONSTRAINT `push_subscriptions_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `errors_created_idx` ON `error_logs` (`created_at`);--> statement-breakpoint
CREATE INDEX `notif_user_idx` ON `notification_log` (`user_id`,`business_id`);--> statement-breakpoint
CREATE INDEX `notif_created_idx` ON `notification_log` (`created_at`);--> statement-breakpoint
CREATE INDEX `views_day_idx` ON `page_views` (`day`);--> statement-breakpoint
CREATE INDEX `views_created_idx` ON `page_views` (`created_at`);--> statement-breakpoint
CREATE INDEX `push_user_idx` ON `push_subscriptions` (`user_id`);--> statement-breakpoint
UPDATE `subscriptions` SET `next_plan` = `plan`;
