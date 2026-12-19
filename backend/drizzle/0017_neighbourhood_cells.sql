CREATE TABLE `village_neighbourhood_cells` (
	`problem_id` text NOT NULL,
	`cell_number` integer NOT NULL,
	`location` integer NOT NULL,
	PRIMARY KEY(`problem_id`, `cell_number`),
	FOREIGN KEY (`problem_id`) REFERENCES `problems`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `village_neighbourhood_cells_location_unique` ON `village_neighbourhood_cells` (`location`);--> statement-breakpoint
-- Every earlier Neighbourhood has a single cell, so its place is that of its
-- first one.
INSERT INTO `village_neighbourhood_cells` (`problem_id`, `cell_number`, `location`) SELECT `problem_id`, 0, `location` FROM `village_neighbourhoods`;--> statement-breakpoint
DROP TABLE `village_neighbourhoods`;
