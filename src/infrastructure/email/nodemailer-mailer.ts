import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import Handlebars from "handlebars";
import nodemailer, {
  type SMTPSentMessageInfo,
  type SMTPTransportOptions,
  type Transporter,
} from "nodemailer";

import type { ILogger } from "../../application/logger.js";
import type { IMailer, WelcomeEmail } from "../../application/mailer.js";

const welcomeTemplate = Handlebars.compile(
  readFileSync(fileURLToPath(new URL("./templates/welcome.hbs", import.meta.url)), "utf8"),
);

const DEFAULT_FROM = "Vet Clinic <no-reply@vetclinic.local>";

export class NodemailerMailer implements IMailer {
  public constructor(
    private readonly transporter: Transporter<SMTPSentMessageInfo, SMTPTransportOptions>,
    private readonly from: string,
    private readonly logger: ILogger,
  ) {}

  public async sendWelcome(message: WelcomeEmail): Promise<void> {
    const info = await this.transporter.sendMail({
      from: this.from,
      to: message.to,
      subject: "Üdvözlünk a rendelőben",
      html: welcomeTemplate({ name: message.name }),
    });
    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
      // Ethereal preview only. The SMTP password is never logged.
      this.logger.info("Welcome email preview.", { previewUrl });
    }
  }
}

export async function createNodemailerMailer(logger: ILogger): Promise<NodemailerMailer> {
  const smtpHost = process.env.SMTP_HOST?.trim() ?? "";
  const fromOverride = process.env.MAIL_FROM?.trim() ?? "";

  if (smtpHost) {
    const port = Number(process.env.SMTP_PORT ?? 587);
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port,
      secure: port === 465,
      auth: {
        user: process.env.SMTP_USER ?? "",
        pass: process.env.SMTP_PASS ?? "",
      },
    });
    return new NodemailerMailer(transporter, fromOverride || DEFAULT_FROM, logger);
  }

  // Ethereal fallback: no real mailbox when SMTP_HOST is empty.
  const account = await nodemailer.createTestAccount();
  // Test inbox user only. account.pass must stay out of the log.
  logger.info("Ethereal test inbox.", { user: account.user });
  const transporter = nodemailer.createTransport({
    host: account.smtp.host,
    port: account.smtp.port,
    secure: account.smtp.secure,
    auth: {
      user: account.user,
      pass: account.pass,
    },
  });
  return new NodemailerMailer(transporter, fromOverride || `Vet Clinic <${account.user}>`, logger);
}
