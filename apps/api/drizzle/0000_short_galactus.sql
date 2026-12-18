CREATE TYPE "public"."course_status" AS ENUM('active', 'ended');--> statement-breakpoint
CREATE TYPE "public"."course_type" AS ENUM('personal', 'official');--> statement-breakpoint
CREATE TABLE "courses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar(255) NOT NULL,
	"created_by" uuid NOT NULL,
	"course_type" "course_type" NOT NULL,
	"status" "course_status" DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
