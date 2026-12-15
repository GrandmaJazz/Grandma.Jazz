import { afterEach, describe, expect, it, vi } from "vitest";
import { familySignupEmailSource } from "../server/familyCafeSignup";
const key = "K".repeat(43);

afterEach(() => vi.unstubAllEnvs());
describe("distinct café Family link", () => {
  it("does not admit any new cohorts before the release gate is opened", () => {
    vi.stubEnv("FAMILY_SIGNUP_EMAIL_AUDIENCE_READY", "false");
    expect(familySignupEmailSource(key)).toBeNull();
  });
  it("treats the exact configured QR as café and public or malformed entry as online", () => {
    vi.stubEnv("FAMILY_WELCOME_EMAIL_MODE", "smtp");
    vi.stubEnv("MAILCHIMP_WELCOME_ENABLED", "false");
    vi.stubEnv("FAMILY_SIGNUP_EMAIL_CHOICE", "true");
    vi.stubEnv("FAMILY_SIGNUP_EMAIL_AUDIENCE_READY", "true");
    vi.stubEnv("FAMILY_CAFE_SIGNUP_KEY", key);
    expect(familySignupEmailSource(key)).toBe("cafe");
    for (const other of [undefined, "", "cafe", "x".repeat(43), key + "K", null]) {
      expect(familySignupEmailSource(other)).toBe("online");
    }
    vi.stubEnv("FAMILY_CAFE_SIGNUP_KEY", undefined);
    expect(familySignupEmailSource(key)).toBe("online");
  });
});
