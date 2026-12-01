import mongoose from "mongoose";
import { FACULTY_DEPARTMENTS, FACULTY_DESIGNATIONS } from "./faculty.constants.js";

const facultySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    facultyCode: { type: String, required: true, trim: true, uppercase: true, minlength: 2, maxlength: 24 },
    department: { type: String, required: true, enum: FACULTY_DEPARTMENTS },
    designation: { type: String, required: true, enum: FACULTY_DESIGNATIONS },
    isDepartmentHead: { type: Boolean, default: false },
    email: { type: String, trim: true, lowercase: true, maxlength: 254, default: "" },
    phone: { type: String, trim: true, maxlength: 40, default: "" },
    officeRoom: { type: String, trim: true, maxlength: 80, default: "" },
    officeHours: { type: String, trim: true, maxlength: 120, default: "" },
    specialization: { type: String, trim: true, maxlength: 300, default: "" },
    bio: { type: String, trim: true, maxlength: 1500, default: "" },
    profileUrl: { type: String, trim: true, maxlength: 2048, default: "" },
    photo: { type: String, maxlength: 800000, default: "" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

facultySchema.index({ department: 1, name: 1 });
facultySchema.index({ facultyCode: 1 }, { unique: true });

export const Faculty = mongoose.models.Faculty ?? mongoose.model("Faculty", facultySchema);
