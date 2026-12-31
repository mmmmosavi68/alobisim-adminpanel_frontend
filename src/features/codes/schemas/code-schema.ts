import { z } from "zod";

const optionalInt = z
  .string()
  .trim()
  .refine((val) => val === "" || Number.isInteger(Number(val)), {
    message: "باید عدد صحیح باشد",
  });

export function createCodeSchema(messages: {
  titleRequired: string;
  titleMax: string;
  primaryCodePositive: string;
  groupRequired: string;
  subCodeMin: string;
  additionalMax: string;
}) {
  return z
    .object({
      kind: z.enum(["group", "item"]),
      title: z.string().trim().min(1, messages.titleRequired).max(200, messages.titleMax),
      parentId: z.number().int().nullable(),
      primaryCode: optionalInt,
      subCode: optionalInt,
      standardCode: optionalInt,
      additionalInformation: z.string().trim().max(400, messages.additionalMax),
      isActive: z.boolean(),
    })
    .superRefine((value, ctx) => {
      if (value.kind === "group") {
        const p = Number(value.primaryCode);
        if (!value.primaryCode.trim() || !Number.isInteger(p) || p <= 0) {
          ctx.addIssue({
            code: "custom",
            path: ["primaryCode"],
            message: messages.primaryCodePositive,
          });
        }
      }
      if (value.kind === "item") {
        if (value.parentId === null || value.parentId <= 0) {
          ctx.addIssue({
            code: "custom",
            path: ["parentId"],
            message: messages.groupRequired,
          });
        }
        const s = Number(value.subCode);
        if (!value.subCode.trim() || !Number.isInteger(s) || s < 1) {
          ctx.addIssue({
            code: "custom",
            path: ["subCode"],
            message: messages.subCodeMin,
          });
        }
      }
    });
}

export type CodeFormValues = z.infer<ReturnType<typeof createCodeSchema>>;
