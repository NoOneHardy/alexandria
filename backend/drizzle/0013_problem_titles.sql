CREATE TABLE `__new_problems` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`statement` text NOT NULL,
	`version` integer NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_problems` (`id`, `title`, `statement`, `version`)
SELECT `id`, 'Title ' || (row_number() OVER (ORDER BY `rowid`) - 1), `statement`, `version`
FROM `problems` ORDER BY `rowid`;
--> statement-breakpoint
DROP TABLE `problems`;--> statement-breakpoint
ALTER TABLE `__new_problems` RENAME TO `problems`;--> statement-breakpoint
CREATE UNIQUE INDEX `problems_title_unique` ON `problems` (lower("title"));
