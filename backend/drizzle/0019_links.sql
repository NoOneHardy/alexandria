CREATE TABLE `links` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`from_idea_id` text NOT NULL,
	`to_idea_id` text NOT NULL,
	FOREIGN KEY (`from_idea_id`) REFERENCES `ideas`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`to_idea_id`) REFERENCES `ideas`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `links_type_and_ideas_unique` ON `links` (`type`,`from_idea_id`,`to_idea_id`);--> statement-breakpoint
ALTER TABLE `contributions` ADD `link_relationship` text;