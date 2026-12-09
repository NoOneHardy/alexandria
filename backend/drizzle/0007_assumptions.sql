CREATE TABLE `assumptions` (
	`id` text PRIMARY KEY NOT NULL,
	`idea_id` text NOT NULL,
	`text` text NOT NULL,
	`state` text NOT NULL,
	`note` text,
	FOREIGN KEY (`idea_id`) REFERENCES `ideas`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
ALTER TABLE `contributions` ADD `assumption_id` text REFERENCES assumptions(id);--> statement-breakpoint
ALTER TABLE `contributions` ADD `note` text;--> statement-breakpoint
INSERT INTO `assumptions` (`id`, `idea_id`, `text`, `state`, `note`)
SELECT `id`, `idea_id`, `body`, 'untested', NULL FROM `contributions` WHERE `kind` = 'assumption' ORDER BY `rowid`;
--> statement-breakpoint
UPDATE `contributions` SET `kind` = 'assumption-added', `assumption_id` = `id` WHERE `kind` = 'assumption';
