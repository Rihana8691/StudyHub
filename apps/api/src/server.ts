
import { db } from "./db/index.js";
import {
  courses,
  courseMembers,
  courseProgress,
} from "./db/schema.js";
import { eq, or, and , isNull} from "drizzle-orm";
import "dotenv/config";
import Fastify from "fastify";
import cors from "@fastify/cors";
import { authenticate } from "./middleware/authenticate.js";



const app = Fastify({
  logger: true,
});
app.register(cors, {
  origin: "http://localhost:3000",
});
app.get("/", async () => {
  return {
    message: "Welcome to StudyHub API",
    status: "running",
  };
});


const start = async () => {
  try {
    await app.listen({
      port: 4000,
      host: "0.0.0.0",
    });
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
};
app.get("/health", async () => {
  return {
    application: "StudyHub",
    backend: "healthy",
    timestamp: new Date().toISOString(),
  };
});
app.get(
  "/protected",
  {
    preHandler: authenticate,
  },
  async (request) => {
    return {
      message: "You are authenticated!",
      userId: request.user.id,
    };
  }
);
app.get(
  "/courses",
  {
    preHandler: authenticate,
  },
  async (request) => {
    const userId = request.user.id;

    const userCourses = await db
      .select({
        course: courses,
        progressStatus: courseProgress.status,
      })
      .from(courses)
      .leftJoin(
        courseMembers,
        eq(courses.id, courseMembers.courseId)
      )
      .leftJoin(
        courseProgress,
        and(
          eq(courseProgress.courseId, courses.id),
          eq(courseProgress.userId, userId)
        )
      )
      .where(
  and(
    or(
      eq(courses.createdBy, userId),
      eq(courseMembers.userId, userId)
    ),
    or(
      isNull(courseProgress.status),
      eq(courseProgress.status, "in_progress")
    )
  )
);

    return {
      courses: userCourses.map(({ course, progressStatus }) => ({
        ...course,
        progressStatus: progressStatus ?? "in_progress",
      })),
    };
  }
);
app.get(
  "/courses/history",
  {
    preHandler: authenticate,
  },
  async (request) => {
    const userId = request.user.id;

    const completedCourses = await db
      .select({
        course: courses,
        progressStatus: courseProgress.status,
        completedAt: courseProgress.completedAt,
      })
      .from(courses)
      .innerJoin(
        courseProgress,
        and(
          eq(courseProgress.courseId, courses.id),
          eq(courseProgress.userId, userId),
          eq(courseProgress.status, "completed")
        )
      )
      .leftJoin(
        courseMembers,
        eq(courses.id, courseMembers.courseId)
      )
      .where(
        or(
          eq(courses.createdBy, userId),
          eq(courseMembers.userId, userId)
        )
      );

    return {
      courses: completedCourses.map(
        ({ course, progressStatus, completedAt }) => ({
          ...course,
          progressStatus,
          completedAt,
        })
      ),
    };
  }
);
app.post<{ Body: { title: string } }>(
  "/courses",
  {
    preHandler: authenticate,
    schema: {
      body: {
        type: "object",
        required: ["title"],
        additionalProperties: false,
        properties: {
          title: {
            type: "string",
            minLength: 1,
            maxLength: 255,
          },
        },
      },
    },
  },
  async (request, reply) => {
    const title = request.body.title.trim();

    if (!title) {
      return reply.code(400).send({
        message: "Course title cannot be empty",
      });
    }

    const [newCourse] = await db
      .insert(courses)
      .values({
        title,
        createdBy: request.user.id,
        courseType: "personal",
      })
      .returning();

    return reply.code(201).send({
      message: "Course created successfully",
      course: newCourse,
    });
  }
);
app.get<{ Params: { id: string } }>(
  "/courses/:id",
  {
    preHandler: authenticate,
    schema: {
      params: {
        type: "object",
        required: ["id"],
        properties: {
          id: { type: "string", format: "uuid" },
        },
      },
    },
  },
  async (request, reply) => {
    const userId = request.user.id;
    const courseId = request.params.id;

    const [result] = await db
      .select({ course: courses })
      .from(courses)
      .leftJoin(
        courseMembers,
        eq(courses.id, courseMembers.courseId)
      )
      .where(
        and(
          eq(courses.id, courseId),
          or(
            eq(courses.createdBy, userId),
            eq(courseMembers.userId, userId)
          )
        )
      )
      .limit(1);

    if (!result) {
      return reply.code(404).send({
        message: "Course not found",
      });
    }

    return {
      course: result.course,
    };
  }
);
app.patch<{ Params: { id: string }; Body: { title: string } }>(
  "/courses/:id",
  {
    preHandler: authenticate,
    schema: {
      params: {
        type: "object",
        required: ["id"],
        properties: {
          id: { type: "string", format: "uuid" },
        },
      },
      body: {
        type: "object",
        required: ["title"],
        additionalProperties: false,
        properties: {
          title: {
            type: "string",
            minLength: 1,
            maxLength: 255,
          },
        },
      },
    },
  },
  async (request, reply) => {
    const userId = request.user.id;
    const courseId = request.params.id;
    const title = request.body.title.trim();

    if (!title) {
      return reply.code(400).send({
        message: "Course title cannot be empty",
      });
    }

    const [updatedCourse] = await db
      .update(courses)
      .set({
        title,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(courses.id, courseId),
          eq(courses.createdBy, userId)
        )
      )
      .returning();

    if (!updatedCourse) {
      return reply.code(404).send({
        message: "Course not found",
      });
    }

    return {
      message: "Course updated successfully",
      course: updatedCourse,
    };
  }
);
app.delete<{ Params: { id: string } }>(
  "/courses/:id",
  {
    preHandler: authenticate,
    schema: {
      params: {
        type: "object",
        required: ["id"],
        properties: {
          id: { type: "string", format: "uuid" },
        },
      },
    },
  },
  async (request, reply) => {
    const userId = request.user.id;
    const courseId = request.params.id;

    // 1. Check whether the course exists.
    const [course] = await db
      .select({
        id: courses.id,
        createdBy: courses.createdBy,
      })
      .from(courses)
      .where(eq(courses.id, courseId))
      .limit(1);

    if (!course) {
      return reply.code(404).send({
        message: "Course not found",
      });
    }

    // 2. Check whether the requester is the creator.
    const isCreator = course.createdBy === userId;

    if (!isCreator) {
      // 3. Check administrator role and explicit delete permission.
      const [permission] = await db
        .select()
        .from(courseMembers)
        .where(
          and(
            eq(courseMembers.courseId, courseId),
            eq(courseMembers.userId, userId),
            eq(courseMembers.role, "administrator"),
            eq(courseMembers.canDelete, true)
          )
        )
        .limit(1);

      if (!permission) {
        return reply.code(403).send({
          message: "You do not have permission to delete this course",
        });
      }
    }

    // 4. Delete the course.
    await db
      .delete(courses)
      .where(eq(courses.id, courseId));

    return {
      message: "Course deleted successfully",
    };
  }
);
app.patch<{
  Params: { id: string; userId: string };
  Body: { canDelete: boolean };
}>(
  "/courses/:id/members/:userId/permissions",
  {
    preHandler: authenticate,
    schema: {
      params: {
        type: "object",
        required: ["id", "userId"],
        properties: {
          id: { type: "string", format: "uuid" },
          userId: { type: "string", format: "uuid" },
        },
      },
      body: {
        type: "object",
        required: ["canDelete"],
        additionalProperties: false,
        properties: {
          canDelete: { type: "boolean" },
        },
      },
    },
  },
  async (request, reply) => {
    const creatorId = request.user.id;
    const courseId = request.params.id;
    const memberUserId = request.params.userId;
    const { canDelete } = request.body;

    // 1. Confirm that the course exists and requester is its creator.
    const [course] = await db
      .select()
      .from(courses)
      .where(
        and(
          eq(courses.id, courseId),
          eq(courses.createdBy, creatorId)
        )
      )
      .limit(1);

    if (!course) {
      return reply.code(404).send({
        message: "Course not found or you are not the creator",
      });
    }

    // 2. Update permission only for an administrator.
    const [updatedMember] = await db
      .update(courseMembers)
      .set({ canDelete })
      .where(
        and(
          eq(courseMembers.courseId, courseId),
          eq(courseMembers.userId, memberUserId),
          eq(courseMembers.role, "administrator")
        )
      )
      .returning();

    if (!updatedMember) {
      return reply.code(404).send({
        message: "Administrator not found in this course",
      });
    }

    return {
      message: canDelete
        ? "Deletion permission granted successfully"
        : "Deletion permission revoked successfully",
      member: updatedMember,
    };
  }
);
app.post<{ Params: { id: string } }>(
  "/courses/:id/complete",
  {
    preHandler: authenticate,
    schema: {
      params: {
        type: "object",
        required: ["id"],
        properties: {
          id: { type: "string", format: "uuid" },
        },
      },
    },
  },
  async (request, reply) => {
    const userId = request.user.id;
    const courseId = request.params.id;

    // Check whether the user can access this course
    const [accessibleCourse] = await db
      .select({ id: courses.id })
      .from(courses)
      .leftJoin(
        courseMembers,
        eq(courses.id, courseMembers.courseId)
      )
      .where(
        and(
          eq(courses.id, courseId),
          or(
            eq(courses.createdBy, userId),
            eq(courseMembers.userId, userId)
          )
        )
      )
      .limit(1);

    if (!accessibleCourse) {
      return reply.code(404).send({
        message: "Course not found",
      });
    }

    // Save the student's completion progress
    const [progress] = await db
      .insert(courseProgress)
      .values({
        courseId,
        userId,
        status: "completed",
        completedAt: new Date(),
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [
          courseProgress.courseId,
          courseProgress.userId,
        ],
        set: {
          status: "completed",
          completedAt: new Date(),
          updatedAt: new Date(),
        },
      })
      .returning();

    return {
      message: "Course marked as completed",
      progress,
    };
  }
);
app.post<{ Params: { id: string } }>(
  "/courses/:id/reopen",
  {
    preHandler: authenticate,
    schema: {
      params: {
        type: "object",
        required: ["id"],
        properties: {
          id: { type: "string", format: "uuid" },
        },
      },
    },
  },
  async (request, reply) => {
    const userId = request.user.id;
    const courseId = request.params.id;

    const [progress] = await db
      .update(courseProgress)
      .set({
        status: "in_progress",
        completedAt: null,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(courseProgress.courseId, courseId),
          eq(courseProgress.userId, userId),
          eq(courseProgress.status, "completed")
        )
      )
      .returning();

    if (!progress) {
      return reply.code(404).send({
        message: "Completed course progress not found",
      });
    }

    return {
      message: "Course reopened successfully",
      progress,
    };
  }
);
start();
