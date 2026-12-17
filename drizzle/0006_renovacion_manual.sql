ALTER TABLE `notification_log` MODIFY COLUMN `kind` enum('reminder','stamps','reward','test','renewal') NOT NULL;--> statement-breakpoint
ALTER TABLE `subscriptions` ADD `plan_changes_at` datetime;