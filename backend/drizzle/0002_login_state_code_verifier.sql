-- SQLite cannot add a NOT NULL column without a default, and a login state
-- lives only ten minutes, so logins in progress are dropped with the table.
DROP TABLE `login_states`;
--> statement-breakpoint
CREATE TABLE `login_states` (
	`state` text PRIMARY KEY NOT NULL,
	`code_verifier` text NOT NULL,
	`return_to` text NOT NULL,
	`expires_at` integer NOT NULL
);
