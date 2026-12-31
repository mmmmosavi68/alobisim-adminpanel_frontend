import { z } from "zod";
import {
  isValidIranianNationalCode,
  normalizeMobile,
  toLatinDigits,
} from "@/lib/formatting/digits";

export type UserSchemaMessages = {
  usernameFormat: string;
  firstNameRequired: string;
  lastNameRequired: string;
  phoneInvalid: string;
  emailInvalid: string;
  nationalCodeInvalid: string;
  passwordMin: string;
  rolesRequired: string;
  expireDateRequired: string;
};

export function createUserSchema(messages: UserSchemaMessages) {
  return z.object({
    userName: z
      .string()
      .trim()
      .min(3, messages.usernameFormat)
      .max(50, messages.usernameFormat)
      .regex(/^[A-Za-z0-9._]*$/, messages.usernameFormat),
    firstName: z.string().trim().min(1, messages.firstNameRequired).max(50),
    lastName: z.string().trim().min(1, messages.lastNameRequired).max(50),
    fatherName: z.string().trim().max(50).optional().or(z.literal("")),
    phoneNumber: z
      .string()
      .trim()
      .refine((value) => /^09\d{9}$/.test(normalizeMobile(value)), {
        message: messages.phoneInvalid,
      }),
    emailAddress: z
      .string()
      .trim()
      .max(100, messages.emailInvalid)
      .refine((value) => value === "" || z.email().safeParse(value).success, {
        message: messages.emailInvalid,
      }),
    nationalCode: z
      .string()
      .trim()
      .refine((value) => isValidIranianNationalCode(toLatinDigits(value)), {
        message: messages.nationalCodeInvalid,
      }),
    gender: z.string().optional().or(z.literal("")),
    maritalStatus: z.string().optional().or(z.literal("")),
    religion: z.string().optional().or(z.literal("")),
    leftHanded: z.string().optional().or(z.literal("")),
    nationality: z.string().optional().or(z.literal("")),
    expireDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, messages.expireDateRequired),
    password: z
      .string()
      .max(128)
      .refine((value) => value === "" || value.length >= 8, messages.passwordMin),
    roleIds: z.array(z.number()).min(1, messages.rolesRequired),
    isActive: z.boolean(),
  });
}

export type UserFormValues = z.infer<ReturnType<typeof createUserSchema>>;
