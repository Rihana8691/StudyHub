
import type { FastifyRequest, FastifyReply } from "fastify";
import { supabase } from "../lib/supabase.js";

export async function authenticate(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const authorization = request.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    return reply.code(401).send({
      message: "Authentication required",
    });
  }

  const token = authorization.slice(7);

  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data.user) {
    return reply.code(401).send({
      message: "Invalid or expired token",
    });
  }

  request.user = data.user;
}
