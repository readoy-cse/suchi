import { z } from "zod";
import { FACULTY_DEPARTMENTS, FACULTY_DESIGNATIONS } from "./faculty.constants.js";

const dataImagePattern = /^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i;

function isHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

const optionalHttpUrl = z.string().trim().max(2048).refine(
  (value) => !value || isHttpUrl(value),
  "Enter a valid http or https URL.",
).optional().default("");

const optionalEmail = z.string().trim().max(254).refine(
  (value) => !value || z.string().email().safeParse(value).success,
  "Enter a valid email address.",
).transform((value) => value.toLowerCase()).optional().default("");

const optionalPhoto = z.string().trim().max(800000, "Photo file is too large after compression.").refine(
  (value) => {
    if (!value) return true;
    if (value.startsWith("data:")) return dataImagePattern.test(value);
    return value.length <= 2048 && isHttpUrl(value);
  },
  "Upload a PNG, JPG, or WebP photo or provide a valid http/https image URL.",
).optional().default("");

export const facultySchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(100),
  facultyCode: z.string().trim().min(2, "Faculty ID or short code must be at least 2 characters.").max(24).transform((value) => value.toUpperCase()),
  department: z.enum(FACULTY_DEPARTMENTS, { message: "Select a valid department." }),
  designation: z.enum(FACULTY_DESIGNATIONS, { message: "Select a valid designation." }),
  isDepartmentHead: z.boolean().optional().default(false),
  email: optionalEmail,
  phone: z.string().trim().max(40).optional().default(""),
  officeRoom: z.string().trim().max(80).optional().default(""),
  officeHours: z.string().trim().max(120).optional().default(""),
  specialization: z.string().trim().max(300).optional().default(""),
  bio: z.string().trim().max(1500).optional().default(""),
  profileUrl: optionalHttpUrl,
  photo: optionalPhoto,
});
