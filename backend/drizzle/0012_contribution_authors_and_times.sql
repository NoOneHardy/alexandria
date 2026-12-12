CREATE TABLE `__new_contributions` (
	`id` text PRIMARY KEY NOT NULL,
	`idea_id` text NOT NULL,
	`kind` text NOT NULL,
	`body` text NOT NULL,
	`account_id` text NOT NULL,
	`agent_client_id` text,
	`question_id` text,
	`assumption_id` text,
	`note` text,
	`previous_body` text,
	`agent_name` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`idea_id`) REFERENCES `ideas`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`question_id`) REFERENCES `questions`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`assumption_id`) REFERENCES `assumptions`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
-- No earlier Contribution recorded its time or its Agent's name: they take the
-- time of this migration, and the name the Agent's client still has, if any.
INSERT INTO `__new_contributions` (`id`, `idea_id`, `kind`, `body`, `account_id`, `agent_client_id`, `question_id`, `assumption_id`, `note`, `previous_body`, `agent_name`, `created_at`)
SELECT `id`, `idea_id`, `kind`, `body`, `account_id`, `agent_client_id`, `question_id`, `assumption_id`, `note`, `previous_body`,
	CASE WHEN `agent_client_id` IS NULL THEN NULL ELSE coalesce(
		(SELECT json_extract(`payload`, '$.client_name') FROM `oidc_models` WHERE `model` = 'Client' AND `oidc_models`.`id` = `contributions`.`agent_client_id`),
		'Unnamed agent'
	) END,
	CAST(strftime('%s', 'now') AS INTEGER) * 1000
FROM `contributions` ORDER BY `rowid`;
--> statement-breakpoint
DROP TABLE `contributions`;--> statement-breakpoint
ALTER TABLE `__new_contributions` RENAME TO `contributions`;
