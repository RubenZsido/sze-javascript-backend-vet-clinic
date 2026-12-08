import { Writable } from "node:stream";

import { describe, expect, it } from "vitest";

import { createLogger } from "../../src/infrastructure/logger.js";

describe("pino logger", () => {
  it("redacts passwords and tokens", () => {
    const lines: string[] = [];
    const stream = new Writable({
      write(chunk, _encoding, callback) {
        lines.push(String(chunk));
        callback();
      },
    });
    const logger = createLogger("info", stream);

    logger.info("login attempt", {
      email: "owner@example.com",
      password: "secret-password",
      token: "secret-token",
      accessToken: "secret-access",
      headers: { authorization: "Bearer secret-header" },
      nested: { pass: "secret-pass", passwordHash: "secret-hash" },
    });

    const logged = lines.join("");
    expect(logged).toContain("owner@example.com");
    expect(logged).toContain("[REDACTED]");
    expect(logged).not.toContain("secret-password");
    expect(logged).not.toContain("secret-token");
    expect(logged).not.toContain("secret-access");
    expect(logged).not.toContain("secret-header");
    expect(logged).not.toContain("secret-pass");
    expect(logged).not.toContain("secret-hash");
  });
});
