const weekdayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const millisecondsPerMinute = 60 * 1000;
const millisecondsPerDay = 24 * 60 * millisecondsPerMinute;
const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

function localDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getSemesterOptions(routines) {
  const recency = new Map();
  const currentSemesters = new Set();
  routines.forEach((routine) => {
    const semester = (typeof routine.semester === "string" && routine.semester.trim()) || "Unassigned semester";
    const timestamp = new Date(routine.createdAt ?? 0).getTime();
    if (!recency.has(semester) || timestamp > recency.get(semester)) recency.set(semester, timestamp);
    if (routine.isCurrentSemester) currentSemesters.add(semester);
  });
  return [...recency.entries()]
    .sort((left, right) => Number(currentSemesters.has(right[0])) - Number(currentSemesters.has(left[0])) || right[1] - left[1])
    .map(([semester]) => semester);
}

export function getNextClassOccurrence(routine, now = new Date()) {
  const weekday = weekdayNames.indexOf(routine.day);
  if (weekday < 0 || !timePattern.test(routine.startTime ?? "") || !timePattern.test(routine.endTime ?? "")) return null;

  const dayOffset = (weekday - now.getDay() + 7) % 7;
  const occurrenceDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset);
  const buildOccurrence = (date) => {
    const override = (Array.isArray(routine.scheduleOverrides) ? routine.scheduleOverrides : []).find((entry) => entry.date === localDateKey(date));
    const startTime = override?.startTime ?? routine.startTime;
    const endTime = override?.endTime ?? routine.endTime;
    const [startHour, startMinute] = startTime.split(":").map(Number);
    const [endHour, endMinute] = endTime.split(":").map(Number);
    const startsAt = new Date(date.getFullYear(), date.getMonth(), date.getDate(), startHour, startMinute);
    const endsAt = new Date(date.getFullYear(), date.getMonth(), date.getDate(), endHour, endMinute);
    return { startsAt, endsAt, startTime, endTime, isTimeChanged: Boolean(override) };
  };
  let occurrence = buildOccurrence(occurrenceDate);

  if (occurrence.endsAt <= now) {
    occurrenceDate.setDate(occurrenceDate.getDate() + 7);
    occurrence = buildOccurrence(occurrenceDate);
  }
  if (occurrence.startsAt >= new Date(now.getTime() + 7 * millisecondsPerDay)) return null;

  return { ...routine, ...occurrence };
}

export function getUpcomingClasses(routines, now = new Date()) {
  const activeSemester = getSemesterOptions(routines)[0];
  return routines
    .filter((routine) => ((typeof routine.semester === "string" && routine.semester.trim()) || "Unassigned semester") === activeSemester)
    .map((routine) => getNextClassOccurrence(routine, now))
    .filter(Boolean)
    .filter((occurrence) => !occurrence.cancelledDates?.includes(localDateKey(occurrence.startsAt)))
    .sort((left, right) => left.startsAt - right.startsAt);
}

function examOccurrence(exam, now) {
  if (exam.status === "cancelled") return null;
  if (!timePattern.test(exam.startTime ?? "")) return null;
  const datePart = String(exam.date).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return null;
  const [year, month, day] = datePart.split("-").map(Number);
  const [hour, minute] = exam.startTime.split(":").map(Number);
  const startsAt = new Date(year, month - 1, day, hour, minute);
  let endsAt = null;
  if (timePattern.test(exam.endTime ?? "")) {
    const [endHour, endMinute] = exam.endTime.split(":").map(Number);
    endsAt = new Date(year, month - 1, day, endHour, endMinute);
  }
  const activeUntil = endsAt ?? startsAt;
  return activeUntil > now ? { ...exam, startsAt, ...(endsAt ? { endsAt } : {}) } : null;
}

export function isPastExam(exam, now = new Date()) {
  if (!timePattern.test(exam.startTime ?? "")) return false;
  const datePart = String(exam.date).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return false;
  const [year, month, day] = datePart.split("-").map(Number);
  const targetTime = timePattern.test(exam.endTime ?? "") ? exam.endTime : exam.startTime;
  const [hour, minute] = targetTime.split(":").map(Number);
  return new Date(year, month - 1, day, hour, minute) <= now;
}

export function getUpcomingExams(exams, now = new Date()) {
  return exams
    .map((exam) => examOccurrence(exam, now))
    .filter(Boolean)
    .sort((left, right) => left.startsAt - right.startsAt);
}

export function timeUntil(date, now = new Date()) {
  const minutes = Math.max(0, Math.ceil((date.getTime() - now.getTime()) / millisecondsPerMinute));
  if (minutes === 0) return "Starting now";
  const days = Math.floor(minutes / (24 * 60));
  const hours = Math.floor((minutes % (24 * 60)) / 60);
  const remainingMinutes = minutes % 60;
  const parts = [];
  if (days) parts.push(`${days}d`);
  if (hours) parts.push(`${hours}h`);
  if (!days && remainingMinutes) parts.push(`${remainingMinutes}m`);
  return `In ${parts.join(" ")}`;
}

export function scheduleLabel(item, now = new Date()) {
  if (item.endsAt && item.startsAt <= now && item.endsAt > now) return "In progress";
  return timeUntil(item.startsAt, now);
}
