import { z } from "zod";

export function createGroupSchema(messages: { nameRequired: string; nameMax: string }) {
  return z.object({
    groupName: z
      .string()
      .trim()
      .min(1, messages.nameRequired)
      .max(100, messages.nameMax),
    isActive: z.boolean(),
  });
}

export type GroupFormValues = z.infer<ReturnType<typeof createGroupSchema>>;
