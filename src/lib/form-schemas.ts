import { z } from "zod";

export const enquirySchema = z.object({
  studentName: z.string().trim().min(2, "Please enter the student's name").max(80),
  parentName: z.string().trim().min(2, "Please enter the parent's name").max(80),
  grade: z.string().trim().min(1, "Please select a class").max(40),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9 +-]{7,15}$/, "Enter a valid phone number"),
  email: z.string().trim().email("Enter a valid email").max(120),
  message: z.string().trim().max(600).optional().or(z.literal("")),
  website: z.string().max(0).optional(),
});

export type EnquiryForm = z.infer<typeof enquirySchema>;

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(80),
  email: z.string().trim().email("Enter a valid email").max(120),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9 +-]{7,15}$/, "Enter a valid phone number"),
  message: z.string().trim().max(1000).optional().or(z.literal("")),
  website: z.string().max(0).optional(),
});

export type ContactForm = z.infer<typeof contactSchema>;
