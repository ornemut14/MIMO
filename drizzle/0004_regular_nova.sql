CREATE TABLE `featured_waitlist` (
	`id` int AUTO_INCREMENT NOT NULL,
	`business_id` int NOT NULL,
	`status` enum('waiting','notified','claimed','expired','canceled') NOT NULL DEFAULT 'waiting',
	`requested_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`notified_at` datetime,
	`offer_expires_at` datetime,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `featured_waitlist_id` PRIMARY KEY(`id`),
	CONSTRAINT `featured_waitlist_business_id_unique` UNIQUE(`business_id`)
);
--> statement-breakpoint
ALTER TABLE `featured_waitlist` ADD CONSTRAINT `featured_waitlist_business_id_businesses_id_fk` FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `featured_waitlist_status_idx` ON `featured_waitlist` (`status`,`requested_at`);