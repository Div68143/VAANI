CREATE TABLE `residents` (
	`uid` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`method` text NOT NULL,
	`code` text NOT NULL,
	`requested` integer NOT NULL,
	`state` text NOT NULL,
	`reviewed` integer,
	`reviewer` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `residents_code_unique` ON `residents` (`code`);