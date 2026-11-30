import { z } from "zod";
import { Routine } from "./routine.model.js";
import { routineSchema } from "./academic.schemas.js";
import { createAcademicRouter } from "./academic.routes.js";

const renameSemesterSchema = z.object({
  from: z.string().trim().min(2).max(50),
  to: z.string().trim().min(2).max(50),
});
const currentSemesterSchema = z.object({ semester: z.string().trim().min(2).max(50) });

function semesterFilter(semester) {
  return semester === "Unassigned semester"
    ? { $or: [{ semester }, { semester: { $exists: false } }, { semester: "" }, { semester: null }] }
    : { semester };
}

export const routineRouter = createAcademicRouter({
  Model: Routine,
  schema: routineSchema,
  sort: { day: 1, startTime: 1 },
  contentType: "routine",
  path: "/routines",
  async prepareCreate(data) {
    const existingCount = await Routine.countDocuments(semesterFilter(data.semester));
    return { ...data, isCurrentSemester: existingCount === 0 };
  },
  registerRoutes(router, canManage) {
    router.patch("/semester/current", ...canManage, async (request, response) => {
      const parsed = currentSemesterSchema.safeParse(request.body);
      if (!parsed.success) return response.status(400).json({ message: parsed.error.issues[0]?.message ?? "Choose a valid semester." });
      const filter = semesterFilter(parsed.data.semester);
      const semesterCount = await Routine.countDocuments(filter);
      if (semesterCount === 0) return response.status(404).json({ message: "No class schedule exists for this semester." });

      await Routine.updateMany({}, { $set: { isCurrentSemester: false } });
      await Routine.updateMany(filter, { $set: { isCurrentSemester: true } });
      return response.json({ semester: parsed.data.semester });
    });

    router.patch("/semester/rename", ...canManage, async (request, response) => {
      const parsed = renameSemesterSchema.safeParse(request.body);
      if (!parsed.success) return response.status(400).json({ message: parsed.error.issues[0]?.message ?? "Enter a valid semester name." });
      if (parsed.data.from === parsed.data.to) return response.json({ updatedCount: 0 });

      const filter = semesterFilter(parsed.data.from);
      const result = await Routine.updateMany(filter, { $set: { semester: parsed.data.to } });
      return response.json({ updatedCount: result.modifiedCount });
    });
  },
});
