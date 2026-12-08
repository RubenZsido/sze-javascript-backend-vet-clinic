import type { IMailer, WelcomeEmail } from "../../application/mailer.js";

// Null adapter for tests that are not about email.
export class EmptyMailer implements IMailer {
  public async sendWelcome(_message: WelcomeEmail): Promise<void> {}
}
