import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ["admin", "cr", "student"], default: "student", required: true },
    isActive: { type: Boolean, default: true, required: true },
    studentId: { type: String, trim: true, uppercase: true, maxlength: 40, default: "" },
    department: { type: String, trim: true, maxlength: 100, default: "" },
    batch: { type: String, trim: true, uppercase: true, maxlength: 20, default: "" },
    section: { type: String, trim: true, uppercase: true, maxlength: 20, default: "" },
    requestedRole: { type: String, enum: ["student", "cr"], default: "student" },
    crRequestStatus: { type: String, enum: ["none", "pending", "approved", "rejected"], default: "none" },
    lastViewedMembersAt: { type: Date, default: null },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true },
);

userSchema.index({ role: 1, department: 1, batch: 1, section: 1 });
userSchema.index({ studentId: 1 }, { unique: true, partialFilterExpression: { studentId: { $gt: "" } } });

export const User = mongoose.models.User ?? mongoose.model("User", userSchema);

export function publicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    studentId: user.studentId ?? "",
    department: user.department ?? "",
    batch: user.batch ?? "",
    section: user.section ?? "",
    requestedRole: user.requestedRole ?? "student",
    crRequestStatus: user.crRequestStatus ?? "none",
    lastViewedMembersAt: user.lastViewedMembersAt ?? null,
    lastLoginAt: user.lastLoginAt ?? null,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}