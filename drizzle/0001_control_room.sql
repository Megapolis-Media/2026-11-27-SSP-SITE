ALTER TABLE messages ADD COLUMN status text NOT NULL DEFAULT 'published';
--> statement-breakpoint
ALTER TABLE messages ADD COLUMN reply_to text;
--> statement-breakpoint
ALTER TABLE messages ADD COLUMN recipient_id text;
--> statement-breakpoint
ALTER TABLE messages ADD COLUMN recipient_name text;
--> statement-breakpoint
ALTER TABLE messages ADD COLUMN is_staff integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE messages ADD COLUMN visibility text NOT NULL DEFAULT 'public';
--> statement-breakpoint
CREATE INDEX messages_status_created ON messages(status,created_at);
--> statement-breakpoint
CREATE TABLE staff (email text PRIMARY KEY NOT NULL,role text NOT NULL,created_at integer NOT NULL);
--> statement-breakpoint
CREATE TABLE audit (id text PRIMARY KEY NOT NULL,actor text NOT NULL,action text NOT NULL,detail text NOT NULL,created_at integer NOT NULL);
--> statement-breakpoint
CREATE TABLE visitors (id text PRIMARY KEY NOT NULL,first_seen integer NOT NULL,last_seen integer NOT NULL);
--> statement-breakpoint
CREATE TABLE visits (id text PRIMARY KEY NOT NULL,visitor_id text NOT NULL,started_at integer NOT NULL,last_seen integer NOT NULL,device text NOT NULL);
--> statement-breakpoint
CREATE INDEX visits_started ON visits(started_at,visitor_id);
--> statement-breakpoint
CREATE TABLE radio_sessions (id text PRIMARY KEY NOT NULL,visitor_id text NOT NULL,started_at integer NOT NULL,last_seen integer NOT NULL,ended_at integer,seconds integer NOT NULL DEFAULT 0);
--> statement-breakpoint
CREATE INDEX radio_started ON radio_sessions(started_at,visitor_id);
--> statement-breakpoint
CREATE TABLE rounds (id text PRIMARY KEY NOT NULL,visitor_id text NOT NULL,name text NOT NULL,seed integer NOT NULL,started_at integer NOT NULL,finished_at integer,status text NOT NULL DEFAULT 'started',score integer NOT NULL DEFAULT 0,ticks integer NOT NULL DEFAULT 0,verified integer NOT NULL DEFAULT 0);
--> statement-breakpoint
CREATE INDEX rounds_started ON rounds(started_at,visitor_id);
--> statement-breakpoint
CREATE TABLE notifications (id text PRIMARY KEY NOT NULL,visitor_id text NOT NULL,message_id text NOT NULL,created_at integer NOT NULL,read_at integer);
--> statement-breakpoint
CREATE INDEX notifications_visitor ON notifications(visitor_id,created_at);
--> statement-breakpoint
CREATE TABLE analytics_meta (key text PRIMARY KEY NOT NULL,value integer NOT NULL);
