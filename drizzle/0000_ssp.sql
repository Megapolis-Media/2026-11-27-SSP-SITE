CREATE TABLE `settings` (`key` text PRIMARY KEY NOT NULL, `value` text NOT NULL);
--> statement-breakpoint
CREATE TABLE `messages` (`id` text PRIMARY KEY NOT NULL, `name` text NOT NULL, `message` text NOT NULL, `photo` text, `created_at` integer NOT NULL, `author` text NOT NULL);
--> statement-breakpoint
CREATE INDEX `messages_created` ON `messages` (`created_at`);
--> statement-breakpoint
CREATE INDEX `messages_author` ON `messages` (`author`,`created_at`);
