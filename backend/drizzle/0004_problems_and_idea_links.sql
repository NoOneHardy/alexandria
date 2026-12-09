CREATE TABLE `idea_problems` (
	`idea_id` text NOT NULL,
	`problem_id` text NOT NULL,
	PRIMARY KEY(`idea_id`, `problem_id`),
	FOREIGN KEY (`idea_id`) REFERENCES `ideas`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`problem_id`) REFERENCES `problems`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `problems` (
	`id` text PRIMARY KEY NOT NULL,
	`statement` text NOT NULL,
	`version` integer NOT NULL
);
