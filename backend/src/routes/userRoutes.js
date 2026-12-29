const express = require("express");

const router = express.Router();

const userController =
  require("../controllers/userController");

const authenticate =
  require("../middleware/authenticate");

const { requirePermission } =
  require("../middleware/permissions");

const validate =
  require("../middleware/validate");

const {
  forgotPasswordLimiter,
  passwordResetLimiter
} =  require("../middleware/rateLimit");

const {
  createUserSchema,
  updateUserSchema,
  resetPasswordSchema,
  changePasswordSchema,
  userIdSchema,
  listUsersSchema,
  forgotPasswordSchema,
  passwordResetSchema
} = require("../schemas/user.schema");

router.get(
  "/",
  authenticate,
  requirePermission('LIST_USERS'),
  validate(listUsersSchema, "query"),
  userController.getUsers
);

router.post(
  "/",
  authenticate,
  requirePermission('CREATE_USER'),
  validate(createUserSchema, "body"),
  userController.createUser
);

router.patch(
  "/me/password",
  authenticate,
  validate(changePasswordSchema, "body"),
  userController.changeOwnPassword
);

router.patch(
  "/:id",
  authenticate,
  requirePermission('UPDATE_USER'),
  validate(userIdSchema, "params"),
  validate(updateUserSchema, "body"),
  userController.updateUser
);

router.delete(
  "/:id",
  authenticate,
  requirePermission('DEACTIVATE_USER'),
  validate(userIdSchema, "params"),
  userController.deleteUser
);

router.post(
  "/:id/reset-password",
  authenticate,
  requirePermission('RESET_USER_PASSWORD'),
  validate(userIdSchema, "params"),
  validate(resetPasswordSchema, "body"),
  userController.resetPassword
);

router.post(
  "/forgot-password",
  forgotPasswordLimiter,
  validate(forgotPasswordSchema),
  userController.forgotPassword
);

router.post(
  "/reset-password",
  passwordResetLimiter,
  validate(passwordResetSchema),
  userController.completePasswordReset
);

module.exports = router