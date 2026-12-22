import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { sequelize, resetDatabase } from "./helpers.js";
import { auth } from "../src/config/auth.js";
import { comparePassword } from "../src/utils/password.js";

beforeEach(resetDatabase);
afterAll(async () => {
  await sequelize.close();
});

describe("better auth config", () => {
  it("signs up with bcrypt credential account and rejects duplicate email", async () => {
    const email = "BetterAuth@Example.com";
    const created = await auth.api.signUpEmail({
      body: { name: "Sahrul", email, password: "StrongPassword123" },
    });
    expect(created.user.email).toBe("betterauth@example.com");

    const [users] = await sequelize.query("SELECT * FROM users WHERE email = :email", {
      replacements: { email: "betterauth@example.com" },
    });
    expect(users).toHaveLength(1);
    expect(users[0]).toHaveProperty("email_verified");

    const [accounts] = await sequelize.query(
      "SELECT * FROM accounts WHERE user_id = :userId AND provider_id = 'credential'",
      { replacements: { userId: users[0].id } }
    );
    expect(accounts).toHaveLength(1);
    expect(accounts[0].password.startsWith("$2")).toBe(true);
    expect(await comparePassword("StrongPassword123", accounts[0].password)).toBe(true);

    const signedIn = await auth.api.signInEmail({
      body: { email, password: "StrongPassword123" },
    });
    expect(signedIn.user.id).toBeTruthy();

    await expect(
      auth.api.signUpEmail({
        body: { name: "Duplicate", email, password: "StrongPassword123" },
      })
    ).rejects.toThrow();
  });
});
