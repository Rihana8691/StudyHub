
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
start();
