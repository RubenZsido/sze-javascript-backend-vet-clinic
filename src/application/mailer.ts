export type WelcomeEmail = {
  to: string;
  name: string;
};

export interface IMailer {
  sendWelcome(message: WelcomeEmail): Promise<void>;
}
