CREATE TABLE `comments` (
	`id` text,
	`tg` text,
	`body` text,
	`created` integer
);
--> statement-breakpoint
CREATE TABLE `labels` (
	`name` text PRIMARY KEY NOT NULL
);
--> statement-breakpoint
CREATE TABLE `marks` (
	`id` text,
	`label` text
);
--> statement-breakpoint
CREATE TABLE `projects` (
	`id` text PRIMARY KEY NOT NULL,
	`tg` text,
	`name` text,
	`description` text,
	`github` text,
	`file` text,
	`status` text
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`key` text PRIMARY KEY NOT NULL,
	`tg` text,
	`expires` integer
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`tg` text,
	`name` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_tg_unique` ON `users` (`tg`);