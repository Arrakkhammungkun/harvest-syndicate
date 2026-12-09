import { z } from "zod";

export const MoveInput = z.object({ x: z.number(), y: z.number() });
export type MoveInput = z.infer<typeof MoveInput>;
