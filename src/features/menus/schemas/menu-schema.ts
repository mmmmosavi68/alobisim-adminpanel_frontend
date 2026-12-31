import { z } from "zod";

export function createMenuSchema(messages: {
  titleRequired: string;
  titleMax: string;
  parentInvalid: string;
  orderInteger: string;
}) {
  return z.object({
    menuTitle: z
      .string()
      .trim()
      .min(1, messages.titleRequired)
      .max(100, messages.titleMax),
    parentId: z
      .string()
      .nullable()
      .transform((v) => (v === "" ? null : v))
      .refine((v) => v === null || z.uuid().safeParse(v).success, {
        message: messages.parentInvalid,
      }),
    pageCode: z
      .string()
      .trim()
      .refine((v) => v === "" || Number.isInteger(Number(v)), {
        message: messages.orderInteger,
      }),
    path: z.string().trim().max(200),
    link: z.string().trim().max(200),
    version: z.string().trim().max(100),
    controllerName: z.string().trim().max(100),
    actionName: z.string().trim().max(100),
    icon: z.string().trim().max(100),
    cssClass: z.string().trim().max(50),
    showMenu: z.boolean(),
    isActive: z.boolean(),
  });
}

export type MenuFormValues = z.infer<ReturnType<typeof createMenuSchema>>;
