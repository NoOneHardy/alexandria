CREATE TABLE `questions` (
	`id` text PRIMARY KEY NOT NULL,
	`idea_id` text NOT NULL,
	`text` text NOT NULL,
	`blocking` integer NOT NULL,
	`answer` text,
	FOREIGN KEY (`idea_id`) REFERENCES `ideas`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
ALTER TABLE `contributions` ADD `question_id` text REFERENCES questions(id);
--> statement-breakpoint
INSERT INTO `questions` (`id`, `idea_id`, `text`, `blocking`, `answer`)
SELECT `id`, `idea_id`, `body`, 0, NULL FROM `contributions` WHERE `kind` = 'question' ORDER BY `rowid`;
--> statement-breakpoint
UPDATE `contributions` SET `kind` = 'question-added', `question_id` = `id` WHERE `kind` = 'question';
