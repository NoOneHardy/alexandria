CREATE TABLE `custom_building_sets` (
	`idea_id` text PRIMARY KEY NOT NULL,
	`set_id` text NOT NULL,
	`agent_name` text NOT NULL,
	FOREIGN KEY (`idea_id`) REFERENCES `ideas`(`id`) ON UPDATE no action ON DELETE cascade
);
