import { Router } from "express";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { User, publicUser } from "./user.model.js";

export const memberRouter = Router();

memberRouter.use(requireAuth, requireRole("cr", "admin"));

export function buildCohortContext(user, query = {}) {
  if (user.role === "cr") {
    const department = (user.department ?? "").trim();
    const batch = (user.batch ?? "").trim().toUpperCase();
    const section = (user.section ?? "").trim().toUpperCase();
    if (!department || !batch || !section) {
      return { hasCohort: false, cohort: null, filter: null };
    }
    const cohort = { department, batch, section };
    return { hasCohort: true, cohort, filter: { role: "student", ...cohort } };
  }

  const department = typeof query.department === "string" ? query.department.trim() : "";
  const batch = typeof query.batch === "string" ? query.batch.trim().toUpperCase() : "";
  const section = typeof query.section === "string" ? query.section.trim().toUpperCase() : "";
  const filter = {
    role: "student",
    ...(department ? { department } : {}),
    ...(batch ? { batch } : {}),
    ...(section ? { section } : {}),
  };
  return {
    hasCohort: true,
    cohort: { department: department || "All departments", batch, section },
    filter,
  };
}

memberRouter.get("/summary", async (request, response) => {
  const { hasCohort, cohort, filter } = buildCohortContext(request.user, request.query);
  if (!hasCohort) {
    return response.json({ hasCohort: false, cohort: null, totalCount: 0, newCount: 0, latestNewStudents: [] });
  }

  const seenCutoff = request.user.lastViewedMembersAt;
  const newFilter = seenCutoff ? { ...filter, createdAt: { $gt: seenCutoff } } : filter;

  const [totalCount, newCount, latestNew, pendingCrCount] = await Promise.all([
    User.countDocuments(filter),
    User.countDocuments(newFilter),
    User.find(newFilter).sort({ createdAt: -1 }).limit(3).select("_id name studentId createdAt").lean(),
    request.user.role === "admin" ? User.countDocuments({ crRequestStatus: "pending" }) : Promise.resolve(0),
  ]);

  return response.json({
    hasCohort: true,
    cohort,
    totalCount,
    newCount,
    pendingCrCount,
    latestNewStudents: latestNew.map((student) => ({
      id: student._id.toString(),
      name: student.name,
      studentId: student.studentId ?? "",
      createdAt: student.createdAt,
    })),
  });
});

memberRouter.get("/", async (request, response) => {
  const { hasCohort, cohort, filter } = buildCohortContext(request.user, request.query);
  if (!hasCohort) {
    return response.json({ hasCohort: false, cohort: null, totalCount: 0, newCount: 0, unseenIds: [], members: [] });
  }

  const members = await User.find(filter).sort({ createdAt: -1 }).limit(500);
  const seenCutoff = request.user.lastViewedMembersAt ? new Date(request.user.lastViewedMembersAt) : null;
  const unseenIds = members
    .filter((member) => !seenCutoff || new Date(member.createdAt) > seenCutoff)
    .map((member) => member._id.toString());

  await User.updateOne({ _id: request.user._id }, { $set: { lastViewedMembersAt: new Date() } });

  return response.json({
    hasCohort: true,
    cohort,
    totalCount: members.length,
    newCount: unseenIds.length,
    unseenIds,
    members: members.map(publicUser),
  });
});
