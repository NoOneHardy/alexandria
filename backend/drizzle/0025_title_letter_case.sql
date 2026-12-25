DROP INDEX `ideas_title_unique`;--> statement-breakpoint
-- "Äpfel" and "äpfel" could stand side by side until now, and so could an "Ä"
-- typed as one character and as two. The oldest keeps its Title, and each later
-- one gets the next free number: "äpfel (2)". Such a Title is cut to 54 of its
-- 60 characters, which leaves room for " (999)"; what is cut is lost, as no
-- Contribution records the change, since no Account made it.
WITH RECURSIVE
	`placed` AS (
		SELECT `id`, `title`, `rowid` AS `position`,
			row_number() OVER (PARTITION BY fold_title(`title`) ORDER BY `rowid`) AS `place`
		FROM `ideas`
	),
	`clashing` AS (
		SELECT `id`, `position`, rtrim(substr(`title`, 1, 54)) AS `stem`
		FROM `placed` WHERE `place` > 1
	),
	`ranked` AS (
		SELECT `id`, `stem`,
			row_number() OVER (PARTITION BY fold_title(`stem`) ORDER BY `position`) AS `rank`
		FROM `clashing`
	),
	`numbers`(`number`) AS (
		SELECT 2
		UNION ALL
		SELECT `number` + 1 FROM `numbers` WHERE `number` < 2 * (SELECT count(*) FROM `ideas`) + 2
	),
	`stems` AS (SELECT `stem` FROM `ranked` WHERE `rank` = 1),
	`free` AS (
		SELECT fold_title(`stem`) AS `folded_stem`, `number`,
			row_number() OVER (PARTITION BY fold_title(`stem`) ORDER BY `number`) AS `rank`
		FROM `stems` CROSS JOIN `numbers`
		WHERE fold_title(`stem` || ' (' || `number` || ')') NOT IN (SELECT fold_title(`title`) FROM `ideas`)
	),
	`renamed` AS (
		SELECT `ranked`.`id`, `ranked`.`stem` || ' (' || `free`.`number` || ')' AS `new_title`
		FROM `ranked` JOIN `free`
			ON `free`.`folded_stem` = fold_title(`ranked`.`stem`) AND `free`.`rank` = `ranked`.`rank`
	)
UPDATE `ideas` SET `title` = `renamed`.`new_title`
FROM `renamed` WHERE `renamed`.`id` = `ideas`.`id`;--> statement-breakpoint
-- The originals of a Merge keep a copy of the new Idea's Title.
UPDATE `ideas` SET `merged_into_title` = `new_idea`.`title`
FROM `links` JOIN `ideas` AS `new_idea` ON `new_idea`.`id` = `links`.`to_idea_id`
WHERE `links`.`type` = 'merged-into' AND `links`.`from_idea_id` = `ideas`.`id`;--> statement-breakpoint
CREATE UNIQUE INDEX `ideas_title_unique` ON `ideas` (fold_title("title"));--> statement-breakpoint
DROP INDEX `problems_title_unique`;--> statement-breakpoint
WITH RECURSIVE
	`placed` AS (
		SELECT `id`, `title`, `rowid` AS `position`,
			row_number() OVER (PARTITION BY fold_title(`title`) ORDER BY `rowid`) AS `place`
		FROM `problems`
	),
	`clashing` AS (
		SELECT `id`, `position`, rtrim(substr(`title`, 1, 54)) AS `stem`
		FROM `placed` WHERE `place` > 1
	),
	`ranked` AS (
		SELECT `id`, `stem`,
			row_number() OVER (PARTITION BY fold_title(`stem`) ORDER BY `position`) AS `rank`
		FROM `clashing`
	),
	`numbers`(`number`) AS (
		SELECT 2
		UNION ALL
		SELECT `number` + 1 FROM `numbers` WHERE `number` < 2 * (SELECT count(*) FROM `problems`) + 2
	),
	`stems` AS (SELECT `stem` FROM `ranked` WHERE `rank` = 1),
	`free` AS (
		SELECT fold_title(`stem`) AS `folded_stem`, `number`,
			row_number() OVER (PARTITION BY fold_title(`stem`) ORDER BY `number`) AS `rank`
		FROM `stems` CROSS JOIN `numbers`
		WHERE fold_title(`stem` || ' (' || `number` || ')') NOT IN (SELECT fold_title(`title`) FROM `problems`)
	),
	`renamed` AS (
		SELECT `ranked`.`id`, `ranked`.`stem` || ' (' || `free`.`number` || ')' AS `new_title`
		FROM `ranked` JOIN `free`
			ON `free`.`folded_stem` = fold_title(`ranked`.`stem`) AND `free`.`rank` = `ranked`.`rank`
	)
UPDATE `problems` SET `title` = `renamed`.`new_title`
FROM `renamed` WHERE `renamed`.`id` = `problems`.`id`;--> statement-breakpoint
CREATE UNIQUE INDEX `problems_title_unique` ON `problems` (fold_title("title"));
