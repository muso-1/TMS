const userService = require("../services/userService");

const {
  forgotPassword: forgotPasswordService,
} = require("../services/auth/forgotPassword");

const {
  resetPassword: resetPasswordService,
} = require("../services/auth/resetPassword");

async function getUsers(req, res, next) {
  try {
    
    const result =
      await userService.getUsers(req.validated.query);

    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

async function createUser(req, res, next) {
  try {
    const user =
      await userService.createUser({
        ...req.body,

        auditContext: {
          userId: req.user.id,
          userEmail: req.user.email,
          ipAddress: req.ip
        },
      });

    res.status(201).json({
      message: "User created successfully",
      user,
    });
  } catch (error) {
    next(error);
  }
}

async function updateUser(req, res, next) {
  try {
    const user =
      await userService.updateUser({
        id: Number(req.params.id),
        data: req.body,
        requesterId: req.user.id,

        auditContext: {
          userId: req.user.id,
          userEmail: req.user.email,
          ipAddress: req.ip
        },
      });

    res.status(200).json({
      message: "User updated successfully",
      user,
    });
  } catch (error) {
    next(error);
  }
}

async function deleteUser(req, res, next) {
  try {
    const user =
      await userService.deactivateUser({
        id: Number(req.params.id),
        requesterId: req.user.id,

        auditContext: {
          userId: req.user.id,
          userEmail: req.user.email,
          ipAddress: req.ip
        },
      });

    res.status(200).json({
      message: "User deactivated successfully",
      user,
    });
  } catch (error) {
    next(error);
  }
}

async function resetPassword(req, res, next) {
  try {
    await userService.resetUserPassword({
      id: Number(req.params.id),
      newPassword: req.body.newPassword,

      auditContext: {
        userId: req.user.id,
        userEmail: req.user.email,
        ipAddress: req.ip
      },
    });

    res.status(200).json({
      message:
        "User password reset successfully",
    });
  } catch (error) {
    next(error);
  }
}

async function changeOwnPassword(req, res, next) {
  try {
    await userService.changeOwnPassword({
      userId: req.user.id,
      currentPassword:
        req.body.currentPassword,
      newPassword:
        req.body.newPassword,

      auditContext: {
        userId: req.user.id,
        userEmail: req.user.email,
        ipAddress: req.ip
      },
    });

    res.status(200).json({
      message:
        "Password changed successfully. Please log in again.",
    });
  } catch (error) {
    next(error);
  }
}


async function forgotPassword(req, res, next) {
  try {
    await forgotPasswordService({
      email: req.body.email,
    });

    res.status(200).json({
      message:
        "If an account exists with that email, " +
        "a password reset link will be sent.",
    });
  } catch (error) {
    next(error);
  }
}

async function completePasswordReset(req, res, next) {
  try {
    await resetPasswordService({
      token: req.body.token,
      newPassword: req.body.newPassword,

      auditContext: {
        userId: null,
        userEmail: null,
        ipAddress: req.ip,
      },
    });

    res.status(200).json({
      message:
        "Password reset successfully. Please log in.",
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getUsers,
  createUser,
  updateUser,
  deleteUser,
  resetPassword,
  changeOwnPassword,
  forgotPassword,
  completePasswordReset,
};