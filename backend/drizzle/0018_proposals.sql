CREATE TABLE `proposals` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`state` text NOT NULL,
	`idea_id` text,
	`deleted_idea_title` text,
	`core_statement` text NOT NULL,
	`reason` text NOT NULL,
	`account_id` text NOT NULL,
	`agent_client_id` text NOT NULL,
	`agent_name` text NOT NULL,
	`created_at` integer NOT NULL,
	`approved_core_statement` text,
	`rejection_reason` text,
	`deciding_account_id` text,
	`decided_at` integer,
	FOREIGN KEY (`idea_id`) REFERENCES `ideas`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`deciding_account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
ALTER TABLE `contributions` ADD `decided_proposal` text;