ALTER TABLE `subscriptions` ADD `next_plan` enum('basic','featured') DEFAULT 'basic' NOT NULL;--> statement-breakpoint
UPDATE `subscriptions` SET `next_plan` = `plan`;
