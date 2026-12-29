
const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",

  port: Number(process.env.SMTP_PORT || 587),

  secure: process.env.SMTP_SECURE === "true",

  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD,
  },
});

async function sendPasswordResetEmail({
  email,
  resetUrl,
}) {
  const mailOptions = {
    from: process.env.SMTP_FROM,

    to: email,

    subject: "TMS - Password Reset Request",

    text: `
Hello,

We received a request to reset your TMS account password.

Use the link below to reset your password:

${resetUrl}

This link expires in 15 minutes.

If you did not request this password reset,
you can safely ignore this email.

Regards,
TMS Support
    `,

    html: `
      <div style="font-family: Arial, sans-serif;">

        <h2>Password Reset Request</h2>

        <p>
          We received a request to reset
          your TMS account password.
        </p>

        <p>
          Click the button below to proceed:
        </p>

        <a
          href="${resetUrl}"
          style="
            display: inline-block;
            padding: 12px 20px;
            background: #2563eb;
            color: white;
            text-decoration: none;
            border-radius: 5px;
          "
        >
          Reset Password
        </a>

        <p>
          This link expires in 15 minutes.
        </p>

        <p>
          If you did not request this password
          reset, you can safely ignore this email.
        </p>

        <p>Regards,<br/>TMS Support</p>

      </div>
    `,
  };

  return transporter.sendMail(mailOptions);
}

module.exports = {
  sendPasswordResetEmail,
};
