import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { facultySchema } from "./faculty.schemas.js";

describe("faculty validation", () => {
  it("normalizes facultyCode and email and accepts a valid photo data URL", () => {
    const result = facultySchema.safeParse({
      name: "Dr. Alan Turing",
      facultyCode: "cse-101",
      department: "CSE",
      designation: "Professor",
      isDepartmentHead: true,
      email: "ALAN.TURING@EXAMPLE.EDU",
      phone: "+8801700000000",
      officeRoom: "AB-402",
      officeHours: "Sun & Tue, 2:00 PM - 4:00 PM",
      specialization: "Algorithms, Theory of Computation",
      profileUrl: "https://example.edu/faculty/turing",
      photo: "data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=",
    });

    assert.equal(result.success, true);
    assert.equal(result.data.facultyCode, "CSE-101");
    assert.equal(result.data.email, "alan.turing@example.edu");
    assert.equal(result.data.isDepartmentHead, true);
  });

  it("rejects unknown departments", () => {
    const result = facultySchema.safeParse({
      name: "Ada Lovelace",
      facultyCode: "MATH-01",
      department: "ASTROLOGY",
      designation: "Lecturer",
    });

    assert.equal(result.success, false);
  });

  it("rejects SVG data URLs and javascript URLs in photo or profileUrl", () => {
    const badPhoto = facultySchema.safeParse({
      name: "Ada Lovelace",
      facultyCode: "CSE-02",
      department: "CSE",
      designation: "Lecturer",
      photo: "data:image/svg+xml;base64,PHN2Zz4=",
    });
    const badProfile = facultySchema.safeParse({
      name: "Ada Lovelace",
      facultyCode: "CSE-02",
      department: "CSE",
      designation: "Lecturer",
      profileUrl: "javascript:alert(1)",
    });

    assert.equal(badPhoto.success, false);
    assert.equal(badProfile.success, false);
  });
});
