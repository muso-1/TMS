require("dotenv").config();

const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 587,
  secure: false,

  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD,
  },
});

async function testEmail() {
  try {
    await transporter.verify();

    console.log("SMTP connection successful!");

    const result = await transporter.sendMail({
      from: process.env.SMTP_FROM,
      to: "kasyokathomas96@gmail.com",

      subject: "TMS SMTP Test",

      text: "Gmail SMTP is successfully configured.",
    });

    console.log("Email sent:", result.messageId);

  } catch (error) {
    console.error("Email sending failed:", error);
  }
}

testEmail();