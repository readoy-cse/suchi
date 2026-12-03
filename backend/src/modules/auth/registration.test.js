import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { registrationSchema } from "./auth.routes.js";
import { buildCohortContext } from "../users/member.routes.js";

describe("registration validation and cohort matching", () => {
  it("normalizes studentId, batch, and section and accepts Class Representative requests", () => {
    const result = registrationSchema.safeParse({
      name: "Nahian Abrar",
      email: "nahian@uttara.ac.bd",
      password: "Password123!",
      studentId: "2252091086",
      department: "Department of Computer Science and Engineering",
      batch: "58th",
      section: "a",
      registerAs: "cr",
    });

    assert.equal(result.success, true);
    assert.equal(result.data.studentId, "2252091086");
    assert.equal(result.data.batch, "58TH");
    assert.equal(result.data.section, "A");
    assert.equal(result.data.registerAs, "cr");
  });

  it("rejects unknown departments and missing academic fields", () => {
    const result = registrationSchema.safeParse({
      name: "Student One",
      email: "student@uttara.ac.bd",
      password: "Password123!",
      studentId: "2252091087",
      department: "Unknown Department",
      batch: "58",
      section: "A",
    });

    assert.equal(result.success, false);
  });

  it("scopes CR member lookup to the CR's own department, batch, and section", () => {
    const crContext = buildCohortContext({
      role: "cr",
      department: "Department of Computer Science and Engineering",
      batch: "58",
      section: "b",
    });
    assert.equal(crContext.hasCohort, true);
    assert.deepEqual(crContext.filter, {
      role: "student",
      department: "Department of Computer Science and Engineering",
      batch: "58",
      section: "B",
    });

    const missingCohort = buildCohortContext({ role: "cr", department: "", batch: "", section: "" });
    assert.equal(missingCohort.hasCohort, false);
  });
});
