CREATE TABLE `village_neighbourhoods` (
	`problem_id` text PRIMARY KEY NOT NULL,
	`location` integer NOT NULL,
	FOREIGN KEY (`problem_id`) REFERENCES `problems`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `village_neighbourhoods_location_unique` ON `village_neighbourhoods` (`location`);--> statement-breakpoint
-- Every earlier plot lies in the Brickyard. An Idea linked to a Problem moves
-- into its Neighbourhood the next time the Village is shown.
CREATE TABLE `__new_village_plots` (
	`idea_id` text PRIMARY KEY NOT NULL,
	`problem_id` text,
	`slot` integer NOT NULL,
	FOREIGN KEY (`idea_id`) REFERENCES `ideas`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`problem_id`) REFERENCES `problems`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_village_plots` (`idea_id`, `problem_id`, `slot`) SELECT `idea_id`, NULL, `slot` FROM `village_plots`;--> statement-breakpoint
DROP TABLE `village_plots`;--> statement-breakpoint
ALTER TABLE `__new_village_plots` RENAME TO `village_plots`;--> statement-breakpoint
CREATE UNIQUE INDEX `village_plots_home_slot_unique` ON `village_plots` (coalesce(`problem_id`, ''),`slot`);
