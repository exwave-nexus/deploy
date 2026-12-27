import { defineFunction, json } from "npm:@exwave-nexus/functions@^0.1";
import { Hono } from "npm:hono@^4.6.0";
import { z } from "npm:zod@^3.24.0";
import { greet } from "../../../../packages/shared/index.ts";

const input = z.object({ name: z.string() });
export default defineFunction(async () => json({ message: greet("function 10"), router: typeof Hono, ok: input.safeParse({}).success }));
