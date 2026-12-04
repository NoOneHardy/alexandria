CREATE TABLE `oidc_models` (
	`model` text NOT NULL,
	`id` text NOT NULL,
	`payload` text NOT NULL,
	`grant_id` text,
	`uid` text,
	`client_id` text,
	`account_id` text,
	`expires_at` integer,
	`consumed_at` integer,
	PRIMARY KEY(`model`, `id`)
);
--> statement-breakpoint
CREATE INDEX `oidc_models_grant_id_index` ON `oidc_models` (`grant_id`);--> statement-breakpoint
CREATE INDEX `oidc_models_uid_index` ON `oidc_models` (`uid`);--> statement-breakpoint
CREATE INDEX `oidc_models_client_account_index` ON `oidc_models` (`model`,`client_id`,`account_id`);--> statement-breakpoint
CREATE INDEX `oidc_models_expires_at_index` ON `oidc_models` (`expires_at`);