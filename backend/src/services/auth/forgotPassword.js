
const prisma = require("../../lib/prisma");

const {
  generateResetToken,
} = require("./passwordResetService");

const {
  sendPasswordResetEmail,
} = require("./emailService");

async function forgotPassword({ email }) {
  const user = await prisma.user.findUnique({
    where: { email },
  });

  // Do not reveal whether the account exists.
  if (!user) {
    return;
  }

  // Apply your existing account eligibility rules.
  // For example, do not issue tokens for deactivated users.
  if (user.isActive === false) {
    return;
  }

  const {
    token,
    tokenHash,
  } = generateResetToken();

  const expiresAt = new Date(
    Date.now() + 15 * 60 * 1000
  );

  const frontendUrl =
    process.env.FRONTEND_URL;

  const resetUrl =
    `${frontendUrl}/reset-password/${token}`;

  // Replace previous unused tokens.
  await prisma.$transaction(async (tx) => {
    await tx.passwordResetToken.deleteMany({
      where: {
        userId: user.id,
        usedAt: null,
      },
    });

    await tx.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    });
  });

  await sendPasswordResetEmail({
    email: user.email,
    resetUrl,
  });
}

module.exports = {
  forgotPassword,
};
