ALTER TABLE `idea_problems` ADD `linked_at` integer;--> statement-breakpoint
ALTER TABLE `problems` ADD `created_at` integer;--> statement-breakpoint
-- Neither time was recorded, so both come from the Idea's creation time, the
-- time of its captured Contribution. A problem-linked Contribution can't date a
-- link made later, since it names the Problem only by its statement. Ideas
-- captured before Contributions kept a time leave their links, and Problems
-- linked only to them, without one.
UPDATE `idea_problems` SET `linked_at` = (
	SELECT `created_at` FROM `contributions`
	WHERE `contributions`.`idea_id` = `idea_problems`.`idea_id` AND `kind` = 'captured'
);--> statement-breakpoint
UPDATE `problems` SET `created_at` = (
	SELECT min(`linked_at`) FROM `idea_problems`
	WHERE `idea_problems`.`problem_id` = `problems`.`id`
);
