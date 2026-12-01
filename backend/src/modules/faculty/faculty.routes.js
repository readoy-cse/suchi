import mongoose from "mongoose";
import { Router } from "express";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { FACULTY_DEPARTMENTS } from "./faculty.constants.js";
import { Faculty } from "./faculty.model.js";
import { facultySchema } from "./faculty.schemas.js";

export const facultyRouter = Router();

const adminOnly = [requireAuth, requireRole("admin")];

function validationMessage(result) {
  return result.error.issues[0]?.message ?? "Check the submitted faculty details.";
}

facultyRouter.get("/", requireAuth, async (request, response) => {
  const department = typeof request.query.department === "string" ? request.query.department.trim().toUpperCase() : "";
  const filter = department && FACULTY_DEPARTMENTS.includes(department) ? { department } : {};
  const rows = await Faculty.aggregate([
    { $match: filter },
    { $sort: { department: 1, isDepartmentHead: -1, name: 1 } },
    { $limit: 500 },
    {
      $project: {
        name: 1,
        facultyCode: 1,
        department: 1,
        designation: 1,
        isDepartmentHead: 1,
        email: 1,
        phone: 1,
        officeRoom: 1,
        officeHours: 1,
        specialization: 1,
        profileUrl: 1,
        updatedAt: 1,
        hasEmbeddedPhoto: { $eq: [{ $substrCP: [{ $ifNull: ["$photo", ""] }, 0, 5] }, "data:"] },
        externalPhoto: {
          $cond: [
            { $eq: [{ $substrCP: [{ $ifNull: ["$photo", ""] }, 0, 5] }, "data:"] },
            "",
            { $ifNull: ["$photo", ""] },
          ],
        },
      },
    },
  ]);

  const items = rows.map(({ hasEmbeddedPhoto, externalPhoto, ...rest }) => ({
    ...rest,
    photo: hasEmbeddedPhoto
      ? `/api/faculty/${rest._id}/photo?v=${rest.updatedAt ? new Date(rest.updatedAt).getTime() : 1}`
      : externalPhoto,
  }));
  return response.json({ items });
});

facultyRouter.get("/:id/photo", requireAuth, async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: "Invalid faculty member id." });
  }
  const item = await Faculty.findById(request.params.id).select("photo updatedAt").lean();
  if (!item || !item.photo) return response.status(404).end();

  if (!item.photo.startsWith("data:")) {
    return response.redirect(item.photo);
  }

  const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,(.+)$/i.exec(item.photo);
  if (!match) return response.status(404).end();

  const etag = `"${item._id}-${item.updatedAt ? new Date(item.updatedAt).getTime() : 0}"`;
  if (request.headers["if-none-match"] === etag) {
    return response.status(304).end();
  }

  const contentType = match[1].toLowerCase() === "image/jpg" ? "image/jpeg" : match[1].toLowerCase();
  response.set("Content-Type", contentType);
  response.set("Cache-Control", "private, max-age=86400");
  response.set("ETag", etag);
  return response.send(Buffer.from(match[2], "base64"));
});

facultyRouter.get("/:id", requireAuth, async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: "Invalid faculty member id." });
  }
  const item = await Faculty.findById(request.params.id);
  if (!item) return response.status(404).json({ message: "Faculty member not found." });
  return response.json({ item });
});

facultyRouter.post("/", ...adminOnly, async (request, response) => {
  const parsed = facultySchema.safeParse(request.body);
  if (!parsed.success) return response.status(400).json({ message: validationMessage(parsed) });

  try {
    const item = await Faculty.create({ ...parsed.data, createdBy: request.user._id });
    return response.status(201).json({ item });
  } catch (error) {
    if (error?.code === 11000) {
      return response.status(409).json({ message: "A faculty member with this ID or short code already exists." });
    }
    throw error;
  }
});

facultyRouter.patch("/:id", ...adminOnly, async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: "Invalid faculty member id." });
  }
  const parsed = facultySchema.safeParse(request.body);
  if (!parsed.success) return response.status(400).json({ message: validationMessage(parsed) });

  const item = await Faculty.findById(request.params.id);
  if (!item) return response.status(404).json({ message: "Faculty member not found." });

  Object.assign(item, parsed.data);
  try {
    await item.save();
    return response.json({ item });
  } catch (error) {
    if (error?.code === 11000) {
      return response.status(409).json({ message: "A faculty member with this ID or short code already exists." });
    }
    throw error;
  }
});

facultyRouter.delete("/:id", ...adminOnly, async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: "Invalid faculty member id." });
  }
  const item = await Faculty.findByIdAndDelete(request.params.id);
  if (!item) return response.status(404).json({ message: "Faculty member not found." });
  return response.status(204).end();
});
