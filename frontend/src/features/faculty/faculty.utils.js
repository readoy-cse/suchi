import { DEPARTMENT_NAMES, FACULTY_DEPARTMENTS } from "./faculty.constants.js";

export function filterFaculty(items, { department = "ALL", query = "" } = {}) {
  const normalizedQuery = query.trim().toLowerCase();
  return items.filter((item) => {
    if (department !== "ALL" && item.department !== department) return false;
    if (!normalizedQuery) return true;

    const departmentName = DEPARTMENT_NAMES[item.department] ?? "";
    const searchable = [
      item.name,
      item.facultyCode,
      item.department,
      departmentName,
      item.designation,
      item.email,
      item.officeRoom,
      item.specialization,
    ].filter(Boolean).join(" ").toLowerCase();

    return searchable.includes(normalizedQuery);
  });
}

export function groupFacultyByDepartment(items) {
  const buckets = new Map();
  items.forEach((item) => {
    const code = item.department || "Other";
    if (!buckets.has(code)) buckets.set(code, []);
    buckets.get(code).push(item);
  });

  const orderIndex = new Map(FACULTY_DEPARTMENTS.map((department, index) => [department.code, index]));

  return [...buckets.entries()]
    .sort(([left], [right]) => (orderIndex.get(left) ?? 999) - (orderIndex.get(right) ?? 999) || left.localeCompare(right))
    .map(([code, members]) => ({
      code,
      name: DEPARTMENT_NAMES[code] ?? code,
      members: [...members].sort((left, right) => Number(Boolean(right.isDepartmentHead)) - Number(Boolean(left.isDepartmentHead)) || String(left.name ?? "").localeCompare(String(right.name ?? ""))),
    }));
}

export function getDepartmentCounts(items) {
  const counts = {};
  items.forEach((item) => {
    if (!item.department) return;
    counts[item.department] = (counts[item.department] ?? 0) + 1;
  });
  return counts;
}
