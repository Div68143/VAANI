CREATE TABLE `preferences` (
	`uid` text PRIMARY KEY NOT NULL,
	`lang` text NOT NULL,
	`voice` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `staff` (
	`uid` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`approved` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `work` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`owner` text NOT NULL,
	`request` text NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL,
	`record` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `resident_index` ON `work` (`owner`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `submission` ON `work` (`owner`,`request`);