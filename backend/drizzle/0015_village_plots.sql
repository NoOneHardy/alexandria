CREATE TABLE `village_plots` (
	`idea_id` text PRIMARY KEY NOT NULL,
	`slot` integer NOT NULL,
	FOREIGN KEY (`idea_id`) REFERENCES `ideas`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `village_plots_slot_unique` ON `village_plots` (`slot`);