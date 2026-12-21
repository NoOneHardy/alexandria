CREATE TABLE `proposal_originals` (
	`id` text PRIMARY KEY NOT NULL,
	`proposal_id` text NOT NULL,
	`idea_id` text,
	`deleted_idea_title` text,
	FOREIGN KEY (`proposal_id`) REFERENCES `proposals`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`idea_id`) REFERENCES `ideas`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
ALTER TABLE `proposals` ADD `title` text;--> statement-breakpoint
ALTER TABLE `proposals` ADD `idea_type` text;--> statement-breakpoint
ALTER TABLE `proposals` ADD `approved_title` text;--> statement-breakpoint
-- Every Proposal decided before Merge Proposals existed was a Core Statement rewrite.
UPDATE `contributions` SET `decided_proposal` = json_set(`decided_proposal`, '$.kind', 'core-statement-rewrite') WHERE `decided_proposal` IS NOT NULL;
