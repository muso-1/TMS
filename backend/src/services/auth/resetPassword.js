
const prisma = require("../../lib/prisma");

const bcrypt = require("bcrypt");

const {
  hashResetToken,
} = require("./passwordResetService");

async function resetPassword({
  token,
  newPassword,
  auditContext,
}) {
  const tokenHash = hashResetToken(token);

  const hashedPassword = await bcrypt.hash(
    newPassword,
    12
  );

  await prisma.$transaction(async (tx) => {
    const resetRecord =
      await tx.passwordResetToken.findUnique({
        where: { tokenHash },
      });

    if (
      !resetRecord ||
      resetRecord.usedAt ||
      resetRecord.expiresAt <= new Date()
    ) {
      const error = new Error(
        "Invalid or expired password reset link"
      );

      error.statusCode = 400;

      throw error;
    }

    // Atomically claim the token.
    const claimed =
      await tx.passwordResetToken.updateMany({
        where: {
          id: resetRecord.id,
          usedAt: null,
          expiresAt: {
            gt: new Date(),
          },
        },

        data: {
          usedAt: new Date(),
        },
      });

    if (claimed.count !== 1) {
      const error = new Error(
        "Invalid or expired password reset link"
      );

      error.statusCode = 400;

      throw error;
    }

    await tx.user.update({
      where: {
        id: resetRecord.userId,
      },

      data: {
        password: hashedPassword,

        tokenVersion: {
          increment: 1,
        },
      },
    });

    // If you maintain a refresh-token database,
    // revoke the user's existing refresh tokens here.

    // If your project has an audit service,
    // record the password-reset event here.
  });
}

module.exports = {
  resetPassword,
};
