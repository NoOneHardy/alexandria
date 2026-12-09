CREATE TABLE `contributions` (
	`id` text PRIMARY KEY NOT NULL,
	`idea_id` text NOT NULL,
	`kind` text NOT NULL,
	`body` text NOT NULL,
	`account_id` text NOT NULL,
	`agent_client_id` text,
	FOREIGN KEY (`idea_id`) REFERENCES `ideas`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `ideas` (
	`id` text PRIMARY KEY NOT NULL,
	`core_statement` text NOT NULL,
	`idea_type` text NOT NULL,
	`stage` text,
	`version` integer NOT NULL
);
