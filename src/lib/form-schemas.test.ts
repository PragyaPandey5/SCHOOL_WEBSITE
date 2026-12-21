import { describe, expect, it } from "vitest";
import { contactSchema, enquirySchema } from "./form-schemas";

describe("public form schemas", () => {
  it("accepts valid admission and contact submissions with empty honeypots", () => {
    expect(
      enquirySchema.safeParse({
        studentName: "Aarav Sharma",
        parentName: "Anjali Sharma",
        grade: "Class I",
        phone: "85340 17334",
        email: "parent@example.com",
        website: "",
      }).success,
    ).toBe(true);

    expect(
      contactSchema.safeParse({
        name: "Anjali Sharma",
        phone: "+91 85340 17334",
        email: "parent@example.com",
        message: "Please share school information.",
        website: "",
      }).success,
    ).toBe(true);
  });

  it("rejects malformed email addresses and completed honeypot fields", () => {
    expect(
      enquirySchema.safeParse({
        studentName: "Aarav Sharma",
        parentName: "Anjali Sharma",
        grade: "Class I",
        phone: "85340 17334",
        email: "not-an-email",
        website: "",
      }).success,
    ).toBe(false);

    expect(
      contactSchema.safeParse({
        name: "Anjali Sharma",
        phone: "+91 85340 17334",
        email: "parent@example.com",
        website: "filled by bot",
      }).success,
    ).toBe(false);
  });
});
