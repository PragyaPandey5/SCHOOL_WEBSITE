import { z } from "npm:zod@4";
import {
  handleOptions,
  insertSubmission,
  jsonResponse,
  sendSchoolNotification,
  verifyTurnstile,
} from "../_shared/submit.ts";

const schema = z.object({
  studentName: z.string().trim().min(2).max(80),
  parentName: z.string().trim().min(2).max(80),
  grade: z.string().trim().min(1).max(40),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9 +-]{7,15}$/),
  email: z.string().trim().email().max(120),
  message: z.string().trim().max(600).optional().or(z.literal("")),
  website: z.string().max(0).optional(),
  turnstileToken: z.string().min(1).max(2048),
});

Deno.serve(async (request: Request) => {
  const methodResponse = await handleOptions(request);
  if (methodResponse) return methodResponse;

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return jsonResponse(400, { success: false, error: "Invalid request body." });
  }

  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return jsonResponse(400, {
      success: false,
      error: "Please check the enquiry details and try again.",
    });
  }
  if (parsed.data.website) {
    return jsonResponse(400, { success: false, error: "Submission was not accepted." });
  }

  try {
    const verified = await verifyTurnstile(parsed.data.turnstileToken);
    if (!verified) {
      return jsonResponse(400, {
        success: false,
        error: "Please complete the verification and try again.",
      });
    }

    await insertSubmission("admission_enquiries", {
      student_name: parsed.data.studentName,
      parent_name: parsed.data.parentName,
      grade: parsed.data.grade,
      phone: parsed.data.phone,
      email: parsed.data.email,
      message: parsed.data.message || null,
    });

    let notificationSent = false;
    try {
      notificationSent = await sendSchoolNotification(
        "New Holy Faith School admission enquiry",
        [
          `Student: ${parsed.data.studentName}`,
          `Parent/guardian: ${parsed.data.parentName}`,
          `Class: ${parsed.data.grade}`,
          `Phone: ${parsed.data.phone}`,
          `Email: ${parsed.data.email}`,
          `Message: ${parsed.data.message || "(none)"}`,
        ].join("\n"),
      );
    } catch (notificationError) {
      console.error("School admission notification could not be sent.", notificationError);
    }

    return jsonResponse(200, { success: true, notificationSent });
  } catch (error) {
    console.error("Admission enquiry submission failed.", error);
    return jsonResponse(500, {
      success: false,
      error: "The enquiry could not be submitted. Please try again.",
    });
  }
});
