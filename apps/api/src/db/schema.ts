
import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  pgEnum,
  primaryKey,
  boolean,
} from "drizzle-orm/pg-core";

// Course type
export const courseTypeEnum = pgEnum("course_type", [
  "personal",
  "official",
]);

// Course status
export const courseStatusEnum = pgEnum("course_status", [
  "active",
  "ended",
]);


export const progressStatusEnum = pgEnum("progress_status", [
  "in_progress",
  "completed",
]);


// Courses table
export const courses = pgTable("courses", {
  id: uuid("id").defaultRandom().primaryKey(),

  title: varchar("title", { length: 255 }).notNull(),

  createdBy: uuid("created_by").notNull(),

  courseType: courseTypeEnum("course_type").notNull(),

  status: courseStatusEnum("status")
    .notNull()
    .default("active"),

  createdAt: timestamp("created_at", {
    withTimezone: true,
  }).defaultNow().notNull(),

  updatedAt: timestamp("updated_at", {
    withTimezone: true,
  }).defaultNow().notNull(),
});

// Roles for invited course members
export const memberRoleEnum = pgEnum("member_role", [
  "contributor",
  "viewer",
  "administrator",
]);

// Course members table
export const courseMembers = pgTable(
  "course_members",
  {
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),

    userId: uuid("user_id").notNull(),

    role: memberRoleEnum("role").notNull(),
    canDelete: boolean("can_delete").notNull().default(false),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).defaultNow().notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.courseId, table.userId],
    }),
  ]
);


export const courseProgress = pgTable(
  "course_progress",
  {
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),

    userId: uuid("user_id").notNull(),

    status: progressStatusEnum("status")
      .notNull()
      .default("in_progress"),

    completedAt: timestamp("completed_at", {
      withTimezone: true,
    }),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).defaultNow().notNull(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    }).defaultNow().notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.courseId, table.userId],
    }),
  ]
);
