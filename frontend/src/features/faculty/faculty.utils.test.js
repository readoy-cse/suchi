import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { filterFaculty, getDepartmentCounts, groupFacultyByDepartment } from "./faculty.utils.js";

const sample = [
  { _id: "1", name: "Dr. Zerin", facultyCode: "CSE-02", department: "CSE", designation: "Professor", isDepartmentHead: false, specialization: "AI" },
  { _id: "2", name: "Dr. Amin", facultyCode: "CSE-01", department: "CSE", designation: "Professor", isDepartmentHead: true, specialization: "Networks" },
  { _id: "3", name: "Farhan Karim", facultyCode: "EEE-04", department: "EEE", designation: "Lecturer", isDepartmentHead: false, specialization: "VLSI" },
];

describe("faculty directory utilities", () => {
  it("filters by department and search query including faculty code and specialization", () => {
    assert.equal(filterFaculty(sample, { department: "CSE" }).length, 2);
    assert.deepEqual(filterFaculty(sample, { query: "eee-04" }).map((item) => item._id), ["3"]);
    assert.deepEqual(filterFaculty(sample, { query: "networks" }).map((item) => item._id), ["2"]);
  });

  it("groups by fixed department order and places department head first", () => {
    const groups = groupFacultyByDepartment(sample);
    assert.deepEqual(groups.map((group) => group.code), ["CSE", "EEE"]);
    assert.deepEqual(groups[0].members.map((member) => member._id), ["2", "1"]);
  });

  it("counts faculty per department", () => {
    assert.deepEqual(getDepartmentCounts(sample), { CSE: 2, EEE: 1 });
  });
});
