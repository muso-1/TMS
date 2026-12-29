const { z } = require('zod')

const userRoleSchema = z.enum([
  "admin",
  "accountant",
  "user",
]);

const createUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must contain at least 2 characters")
    .max(100, "Name cannot exceed 100 characters"),

  email: z
    .string()
    .trim()
    .email("Invalid email address")
    .transform((email) => email.toLowerCase()),

  password: z
    .string()
    .min(8, "Password must contain at least 8 characters")
    .max(128, "Password cannot exceed 128 characters"),

  role: userRoleSchema.default("user"),
});

const updateUserSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2)
      .max(100)
      .optional(),

    email: z
      .string()
      .trim()
      .email()
      .transform((email) => email.toLowerCase())
      .optional(),

    role: userRoleSchema.optional(),

    isActive: z
      .boolean()
      .optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "At least one field must be provided",
    }
  );

const resetPasswordSchema = z.object({
  newPassword: z
    .string()
    .min(8, "Password must contain at least 8 characters")
    .max(128, "Password cannot exceed 128 characters"),
});

const changePasswordSchema = z.object({
  currentPassword: z
    .string()
    .min(1, "Current password is required"),

  newPassword: z
    .string()
    .min(8, "Password must contain at least 8 characters")
    .max(128, "Password cannot exceed 128 characters"),
});

const userIdSchema = z.object({
  id: z.coerce
    .number()
    .int()
    .positive(),
});

const listUsersSchema = z.object({
  page: z.coerce
    .number()
    .int()
    .positive()
    .default(1),

  pageSize: z.coerce
    .number()
    .int()
    .positive()
    .max(100)
    .default(20),

  search: z
    .string()
    .trim()
    .max(100)
    .optional(),

  role: userRoleSchema.optional(),

  isActive: z
    .enum(["true", "false"])
    .transform((value) => value === "true")
    .optional(),
});

// Forgot password request
const forgotPasswordSchema = z.object({
  email: z.string()
    .trim()
    .email("Please provide a valid email address"),
});

// Complete password reset request
const passwordResetSchema = z.object({
  token: z.string()
    .length(64, "Invalid reset token")
    .regex(/^[a-f0-9]+$/, "Invalid reset token"),

  newPassword: resetPasswordSchema,
});

module.exports = {
  createUserSchema,
  updateUserSchema,
  resetPasswordSchema,
  changePasswordSchema,
  userIdSchema,
  listUsersSchema,
  forgotPasswordSchema,
  passwordResetSchema
};