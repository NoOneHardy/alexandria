ALTER TABLE `contributions` ADD `previous_body` text;--> statement-breakpoint
CREATE TABLE `__new_ideas` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`core_statement` text NOT NULL,
	`idea_type` text NOT NULL,
	`stage` text,
	`shelved_from` text,
	`scale` text,
	`first_step` text,
	`version` integer NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_ideas` (`id`, `title`, `core_statement`, `idea_type`, `stage`, `shelved_from`, `scale`, `first_step`, `version`)
SELECT `id`, 'Title ' || (row_number() OVER (ORDER BY `rowid`) - 1), `core_statement`, `idea_type`, `stage`, `shelved_from`, `scale`, `first_step`, `version`
FROM `ideas` ORDER BY `rowid`;
--> statement-breakpoint
DROP TABLE `ideas`;--> statement-breakpoint
ALTER TABLE `__new_ideas` RENAME TO `ideas`;--> statement-breakpoint
CREATE UNIQUE INDEX `ideas_title_unique` ON `ideas` (lower("title"));
