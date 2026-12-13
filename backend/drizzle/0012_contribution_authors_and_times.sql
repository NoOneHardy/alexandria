ALTER TABLE `contributions` ADD `agent_name` text;--> statement-breakpoint
ALTER TABLE `contributions` ADD `created_at` integer;--> statement-breakpoint
-- No earlier Contribution recorded its time, so it keeps none. Its Agent's
-- name comes from the Agent's client while that is still stored.
UPDATE `contributions` SET `agent_name` = coalesce(
	(SELECT json_extract(`payload`, '$.client_name') FROM `oidc_models` WHERE `model` = 'Client' AND `oidc_models`.`id` = `contributions`.`agent_client_id`),
	'Unnamed agent'
) WHERE `agent_client_id` IS NOT NULL;
