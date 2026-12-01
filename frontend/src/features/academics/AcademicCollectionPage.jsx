import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { WorkspaceLayout } from "../../layouts/WorkspaceLayout.jsx";
import { useAuth } from "../auth/useAuth.js";
import { CommentsPanel } from "../comments/CommentsPanel.jsx";
import { ConfirmDialog } from "../../components/ConfirmDialog.jsx";
import { api } from "../../lib/api.js";
import { Field, FieldGroup, FormAlerts, FormShell, Icon, SemesterField, SubmitBar } from "../../components/form/FormKit.jsx";
import { FeedCard } from "../../components/FeedCard.jsx";
import { getNextClassOccurrence, getSemesterOptions, getUpcomingClasses, getUpcomingExams, isPastExam, scheduleLabel } from "../dashboard/schedule.utils.js";

const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const recentWindowMs = 3 * 24 * 60 * 60 * 1000;

const fieldMeta = {
  courseTitle: { icon: "book", group: "basics", placeholder: "e.g. Web Programming Lab" },
  title: { icon: "text", group: "basics", placeholder: "Short, clear headline" },
  courseCode: { icon: "hash", group: "basics", placeholder: "CSE0613302" },
  semester: { icon: "calendar", group: "basics" },
  teacher: { icon: "user", group: "basics", placeholder: "Instructor name" },
  category: { icon: "tag", group: "basics" },
  examType: { icon: "tag", group: "basics" },
  day: { icon: "calendar", group: "schedule" },
  date: { icon: "calendar", group: "schedule" },
  startTime: { icon: "clock", group: "schedule" },
  endTime: { icon: "clock", group: "schedule" },
  room: { icon: "door", group: "schedule", placeholder: "Room / building" },
  topic: { icon: "note", group: "details", hint: "Anything the class should know before this session." },
  topics: { icon: "note", group: "details", hint: "One topic per line." },
  suggestion: { icon: "bulb", group: "details", hint: "How should everyone prepare?" },
  body: { icon: "note", group: "details", hint: "Write the full notice here." },
  resourceUrl: { icon: "link", group: "details", placeholder: "https://" },
};

const groupOrder = [
  { key: "basics", title: "The basics" },
  { key: "schedule", title: "Schedule & venue" },
  { key: "details", title: "Details & resources" },
];

function localDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

const resources = {
  routines: {
    title: "Class routine",
    description: "Browse routines by semester and manage one-off class cancellations.",
    fields: [
      { name: "courseTitle", label: "Course title", required: true },
      { name: "courseCode", label: "Course code (optional)" },
      { name: "semester", label: "Semester", type: "semester", placeholder: "e.g. Fall 2026", required: true },
      { name: "teacher", label: "Teacher", required: true },
      { name: "day", label: "Day", type: "select", options: days, required: true },
      { name: "startTime", label: "Starts", type: "time", required: true },
      { name: "endTime", label: "Ends", type: "time", required: true },
      { name: "room", label: "Room", required: true },
      { name: "topic", label: "Topic or note", type: "textarea" },
      { name: "resourceUrl", label: "Resource URL (optional)", type: "url" },
    ],
    subtitle: (item) => [item.courseCode, item.day, `${item.startTime}–${item.endTime}`, item.room].filter(Boolean).join(" · "),
    detail: (item) => item.topic,
    link: (item) => item.resourceUrl,
    linkLabel: "Open class resource",
  },
  exams: {
    title: "Exam schedule",
    description: "Exam dates, rooms, topics, and study suggestions.",
    fields: [
      { name: "courseTitle", label: "Course title", required: true },
      { name: "courseCode", label: "Course code (optional)" },
      { name: "examType", label: "Exam type", type: "select", options: ["Quiz", "Midterm", "Final", "Presentation", "Other"], required: true },
      { name: "date", label: "Date", type: "date", required: true },
      { name: "startTime", label: "Starts", type: "time", required: true },
      { name: "endTime", label: "Ends", type: "time", required: true },
      { name: "room", label: "Room", required: true },
      { name: "topics", label: "Topics (one per line)", type: "textarea" },
      { name: "suggestion", label: "Study suggestions", type: "textarea" },
      { name: "resourceUrl", label: "Resource URL (optional)", type: "url" },
    ],
    subtitle: (item) => [item.courseCode, new Date(item.date).toLocaleDateString(), item.endTime ? `${item.startTime}–${item.endTime}` : item.startTime, item.room].filter(Boolean).join(" · "),
    detail: (item) => [item.topics?.join(" · "), item.suggestion].filter(Boolean).join("\n"),
    link: (item) => item.resourceUrl,
    linkLabel: "Open exam resource",
  },
  notices: {
    title: "Notice board",
    description: "Published academic notices and class announcements.",
    fields: [
      { name: "title", label: "Notice title", required: true },
      { name: "category", label: "Category", type: "select", options: ["Academic", "Schedule", "Event", "General"], required: true },
      { name: "body", label: "Notice", type: "textarea", required: true },
    ],
    subtitle: (item) => `${item.category} · ${new Date(item.publishedAt).toLocaleDateString()}`,
    detail: (item) => item.body,
  },
};

const noticeAccents = { academic: "clay", schedule: "clay", event: "clay", general: "clay" };
const noticeIcons = { academic: "book", schedule: "calendar", event: "megaphone", general: "note" };

function emptyValues(fields) {
  return Object.fromEntries(fields.map((field) => [field.name, ""]));
}

function editValues(fields, item) {
  return Object.fromEntries(fields.map((field) => {
    const value = item[field.name];
    if (field.name === "semester" && !value) return [field.name, "Unassigned semester"];
    if (field.name === "topics") return [field.name, Array.isArray(value) ? value.join("\n") : ""];
    if (field.type === "date" && value) return [field.name, new Date(value).toISOString().slice(0, 10)];
    return [field.name, value ?? ""];
  }));
}

function submissionValues(values) {
  return Object.fromEntries(Object.entries(values).map(([key, value]) => {
    if (key === "topics") return [key, value.split(/[\n,]+/).map((topic) => topic.trim()).filter(Boolean)];
    return [key, value];
  }));
}

export function AcademicCollectionPage({ type, mode = "list" }) {
  const resource = resources[type];
  const { user } = useAuth();
  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const canManage = user.role === "admin" || user.role === "cr";
  const formMode = mode === "create" || mode === "edit";
  const [items, setItems] = useState([]);
  const [values, setValues] = useState(() => emptyValues(resource.fields));
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [now, setNow] = useState(() => new Date());
  const [showPreviousExams, setShowPreviousExams] = useState(false);
  const [showPreviousNotices, setShowPreviousNotices] = useState(false);
  const [selectedSemester, setSelectedSemester] = useState("");
  const [dashboardSemesterSelection, setDashboardSemesterSelection] = useState("");
  const [isAddingSemester, setIsAddingSemester] = useState(false);
  const [semesterRenameTarget, setSemesterRenameTarget] = useState("");
  const [semesterRenameValue, setSemesterRenameValue] = useState("");
  const [timeChangeTarget, setTimeChangeTarget] = useState(null);
  const [timeChangeValues, setTimeChangeValues] = useState({ startTime: "", endTime: "" });

  useEffect(() => {
    if (type !== "routines" && type !== "exams") return undefined;
    const interval = window.setInterval(() => setNow(new Date()), 60 * 1000);
    return () => window.clearInterval(interval);
  }, [type]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    setLoading(true);
    setItems([]);
    setLoadError("");
    setError("");
    api(`/${type}`, { signal: controller.signal })
      .then(({ items: records }) => {
        if (!Array.isArray(records)) throw new Error("The schedule response was incomplete.");
        if (active) setItems(records);
      })
      .catch((loadError) => {
        if (active) setLoadError(loadError.name === "AbortError" ? "Loading took too long. Please try again." : loadError.message);
      })
      .finally(() => {
        window.clearTimeout(timeout);
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [type, loadAttempt]);

  useEffect(() => {
    if (mode !== "edit" || loading) return;
    const item = items.find((record) => record._id === id);
    if (!item) {
      setError("This item could not be found.");
      return;
    }
    setEditingId(item._id);
    setValues(editValues(resource.fields, item));
  }, [id, items, loading, mode, resource.fields]);

  function resetForm() {
    setValues(emptyValues(resource.fields));
    setEditingId(null);
    setIsAddingSemester(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);
    const path = editingId ? `/${type}/${editingId}` : `/${type}`;
    const payload = submissionValues(values);
    if (type === "routines" && editingId) {
      const existingRoutine = items.find((record) => record._id === editingId);
      payload.cancelledDates = existingRoutine?.cancelledDates ?? [];
      payload.scheduleOverrides = existingRoutine?.scheduleOverrides ?? [];
      payload.isCurrentSemester = existingRoutine?.isCurrentSemester ?? false;
    }

    try {
      const { item } = await api(path, {
        method: editingId ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      });
      setItems((current) => editingId ? current.map((record) => record._id === item._id ? item : record) : [item, ...current]);
      if (type === "routines") setSelectedSemester(item.semester || "Unassigned semester");
      setNotice(editingId ? "Update saved." : "Published successfully.");
      resetForm();
      navigate(`/${type}`, { replace: true });
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteItem(item) {
    setError("");
    setNotice("");
    try {
      await api(`/${type}/${item._id}`, { method: "DELETE" });
      setItems((current) => current.filter((record) => record._id !== item._id));
      if (editingId === item._id) resetForm();
      setNotice("Item deleted.");
      setDeleteTarget(null);
    } catch (deleteError) {
      setError(deleteError.message);
      setDeleteTarget(null);
    }
  }

  async function setExamStatus(item, status) {
    setError("");
    try {
      const { item: updated } = await api(`/exams/${item._id}`, {
        method: "PATCH",
        body: JSON.stringify({ ...item, status }),
      });
      setItems((current) => current.map((record) => record._id === updated._id ? updated : record));
    } catch (statusError) {
      setError(statusError.message);
    }
  }

  async function setRoutineDateStatus(item, date, cancelled) {
    setError("");
    setNotice("");
    const dates = new Set(item.cancelledDates ?? []);
    if (cancelled) dates.add(date);
    else dates.delete(date);
    try {
      const { item: updated } = await api(`/routines/${item._id}`, {
        method: "PATCH",
        body: JSON.stringify({ ...item, semester: item.semester || "Unassigned semester", cancelledDates: [...dates] }),
      });
      setItems((current) => current.map((record) => record._id === updated._id ? updated : record));
      setNotice(cancelled ? `Class cancelled for ${new Date(`${date}T00:00:00`).toLocaleDateString()}.` : "Class cancellation restored.");
    } catch (statusError) {
      setError(statusError.message);
    }
  }

  function openTimeChange(item, occurrence) {
    const date = localDateKey(occurrence.startsAt);
    const existing = item.scheduleOverrides?.find((override) => override.date === date);
    setTimeChangeTarget({ routineId: item._id, date });
    setTimeChangeValues({ startTime: existing?.startTime ?? item.startTime, endTime: existing?.endTime ?? item.endTime });
    setError("");
    setNotice("");
  }

  async function saveTimeChange(item, date, override) {
    setError("");
    setNotice("");
    const overrides = (item.scheduleOverrides ?? []).filter((entry) => entry.date !== date);
    if (override) overrides.push({ date, ...override });
    try {
      const { item: updated } = await api(`/routines/${item._id}`, {
        method: "PATCH",
        body: JSON.stringify({ ...item, semester: item.semester || "Unassigned semester", scheduleOverrides: overrides }),
      });
      setItems((current) => current.map((record) => record._id === updated._id ? updated : record));
      setTimeChangeTarget(null);
      setNotice(override ? `One-week time change saved for ${new Date(`${date}T00:00:00`).toLocaleDateString()}.` : "The regular class time has been restored.");
    } catch (saveError) {
      setError(saveError.message);
    }
  }

  function openSemesterRename(semester) {
    setSemesterRenameTarget(semester);
    setSemesterRenameValue(semester);
    setSelectedSemester(semester);
    setError("");
    setNotice("");
  }

  async function saveSemesterRename(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    try {
      const { updatedCount } = await api("/routines/semester/rename", {
        method: "PATCH",
        body: JSON.stringify({ from: semesterRenameTarget, to: semesterRenameValue.trim() }),
      });
      setItems((current) => current.map((item) => (item.semester?.trim() || "Unassigned semester") === semesterRenameTarget ? { ...item, semester: semesterRenameValue.trim() } : item));
      setSelectedSemester(semesterRenameValue.trim());
      if (dashboardSemesterSelection === semesterRenameTarget) setDashboardSemesterSelection(semesterRenameValue.trim());
      setSemesterRenameTarget("");
      setNotice(`${updatedCount} class schedule${updatedCount === 1 ? "" : "s"} moved to “${semesterRenameValue.trim()}”.`);
    } catch (renameError) {
      setError(renameError.message);
    }
  }

  async function makeSemesterCurrent(semester) {
    setError("");
    setNotice("");
    try {
      await api("/routines/semester/current", {
        method: "PATCH",
        body: JSON.stringify({ semester }),
      });
      setItems((current) => current.map((item) => ({
        ...item,
        isCurrentSemester: (item.semester?.trim() || "Unassigned semester") === semester,
      })));
      setSelectedSemester(semester);
      setDashboardSemesterSelection(semester);
      setNotice(`“${semester}” is now the current semester on the dashboard.`);
    } catch (currentError) {
      setError(currentError.message);
    }
  }

  const upcomingClasses = type === "routines" ? getUpcomingClasses(items, now) : [];
  const upcomingExams = type === "exams" ? getUpcomingExams(items, now) : [];
  const semesterOptions = type === "routines" ? getSemesterOptions(items) : [];
  const archiveSemester = searchParams.get("semester");
  const showArchiveIndex = type === "routines" && mode === "archive" && !semesterOptions.includes(archiveSemester);
  const activeSemester = mode === "archive"
    ? semesterOptions.includes(archiveSemester) ? archiveSemester : ""
    : semesterOptions.includes(selectedSemester) ? selectedSemester : semesterOptions[0] ?? "";
  const isLatestSemester = activeSemester === semesterOptions[0];
  const isCurrentSchedule = mode === "list" && isLatestSemester;
  const sortedNotices = type === "notices"
    ? [...items].sort((left, right) => new Date(right.publishedAt ?? right.createdAt ?? 0) - new Date(left.publishedAt ?? left.createdAt ?? 0))
    : [];
  const recentNotices = sortedNotices.filter((item) => new Date(item.publishedAt ?? item.createdAt ?? 0) >= new Date(now.getTime() - recentWindowMs));
  const previousNotices = sortedNotices.filter((item) => new Date(item.publishedAt ?? item.createdAt ?? 0) < new Date(now.getTime() - recentWindowMs));
  const visibleItems = type === "exams"
    ? items.filter((item) => showPreviousExams ? isPastExam(item, now) : !isPastExam(item, now))
      .sort((a, b) => (new Date(a.date).getTime() - new Date(b.date).getTime()) || String(a.startTime ?? "").localeCompare(String(b.startTime ?? "")))
    : type === "routines"
      ? items.filter((item) => (item.semester?.trim() || "Unassigned semester") === activeSemester)
      : type === "notices"
      ? showPreviousNotices ? previousNotices : recentNotices
      : items;
  const latestItem = [...items].sort((left, right) => new Date(right.publishedAt ?? right.createdAt ?? 0) - new Date(left.publishedAt ?? left.createdAt ?? 0))[0];
  const overviewItem = type === "routines" ? upcomingClasses[0] : type === "exams" ? upcomingExams[0] : latestItem;
  const overviewLabel = type === "routines" ? "Up next" : type === "exams" ? "Next exam" : "Latest update";
  const overviewTitle = type === "routines" || type === "exams" ? overviewItem?.courseTitle : overviewItem?.title;
  const overviewMeta = type === "routines"
    ? [overviewItem?.courseCode, overviewItem?.day, overviewItem?.startTime, overviewItem?.room].filter(Boolean).join(" · ")
    : type === "exams"
      ? [overviewItem?.examType, overviewItem?.date && new Date(overviewItem.date).toLocaleDateString(), overviewItem?.endTime ? `${overviewItem.startTime}–${overviewItem.endTime}` : overviewItem?.startTime, overviewItem?.room].filter(Boolean).join(" · ")
      : [overviewItem?.category, overviewItem?.publishedAt && new Date(overviewItem.publishedAt).toLocaleDateString()].filter(Boolean).join(" · ");
  const overviewCount = type === "routines" ? upcomingClasses.length : type === "exams" ? upcomingExams.length : items.length;
  const overviewCountLabel = type === "routines" ? "upcoming classes this week" : type === "exams" ? "upcoming exams" : "published updates";

  const renameSemesterForm = type === "routines" && !formMode && canManage && semesterRenameTarget ? (
    <form className="flex flex-wrap items-end gap-2" onSubmit={saveSemesterRename}>
      <div className="min-w-0 w-full flex-1 sm:w-auto">
        <label className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#a75a3b]" htmlFor="rename-semester">Rename “{semesterRenameTarget}”</label>
        <input
          className="mt-1.5 block w-full min-w-0 rounded-lg border border-[#e1e6dc] bg-white px-3 py-2 text-xs font-semibold text-[#17392f] outline-none transition focus:border-[#17392f] focus:ring-4 focus:ring-[#17392f]/10 sm:min-w-52 sm:py-1.5"
          id="rename-semester"
          maxLength={50}
          minLength={2}
          required
          value={semesterRenameValue}
          onChange={(event) => setSemesterRenameValue(event.target.value)}
        />
      </div>
      <button className="min-h-9 shrink-0 rounded-lg bg-[#17392f] px-3 py-1.5 text-xs font-bold text-[#d6ef79] transition hover:bg-[#245444] sm:min-h-0" type="submit">Save name</button>
      <button className="min-h-9 shrink-0 rounded-lg border border-[#e1e6dc] bg-white px-3 py-1.5 text-xs font-semibold text-[#245444] transition hover:border-[#17392f] hover:bg-[#17392f] hover:text-white sm:min-h-0" type="button" onClick={() => setSemesterRenameTarget("")}>Cancel</button>
    </form>
  ) : null;

  return (
    <WorkspaceLayout>
      <main className="mx-auto max-w-7xl px-5 py-6 sm:px-8 sm:py-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#a75a3b]">Academic information</p>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-semibold sm:text-4xl">{type === "routines" && mode === "archive" ? "Previous class schedule" : resource.title}</h1>
            <p className="mt-2 text-sm leading-6 text-[#63756d]">{type === "routines" && mode === "archive" ? (showArchiveIndex ? "Choose a semester to view its class schedule." : `Archived semester: ${activeSemester}`) : resource.description}</p>
            {type === "routines" && mode === "archive" && <div className="mt-2 flex flex-wrap gap-4">
              <Link className="text-sm font-semibold text-[#245444] underline underline-offset-4" to={showArchiveIndex ? "/routines" : "/routines/archive"}>{showArchiveIndex ? "Back to latest schedule" : "All previous semesters"}</Link>
              {!showArchiveIndex && canManage && <button className="text-sm font-semibold text-[#245444] underline underline-offset-4" type="button" onClick={() => openSemesterRename(activeSemester)}>Rename semester</button>}
            </div>}
          </div>
          <span className="text-sm text-[#63756d]">{type === "routines" && showArchiveIndex ? Math.max(0, semesterOptions.length - 1) : type === "routines" ? visibleItems.length : items.length} {type === "routines" && showArchiveIndex ? "previous semesters" : type === "routines" ? (visibleItems.length === 1 ? "class" : "classes") : items.length === 1 ? "item" : "items"}</span>
        </div>

        {mode === "list" && (
          <section className="mt-4 grid gap-2.5 sm:grid-cols-5" aria-label={`${resource.title} overview`}>
            <div className="relative isolate overflow-hidden rounded-[18px] bg-[#17392f] px-4 py-3.5 text-white shadow-[0_20px_45px_-36px_rgba(23,57,47,0.8)] sm:col-span-3">
              <div aria-hidden="true" className="absolute -right-5 -top-12 -z-10 size-28 rounded-full border border-white/10" />
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#d6ef79]">{type === "routines" ? "Your week" : type === "exams" ? "On the horizon" : "Class updates"}</p>
              <p className="mt-1 font-display text-lg font-bold tracking-[-0.03em]">{overviewCount} {overviewCountLabel}</p>
              <p className="mt-0.5 text-xs text-white/65">{type === "routines" ? "A quick look at your next seven days." : type === "exams" ? "Stay ready for what is coming up." : "The latest from your academic community."}</p>
            </div>
            <div className="flex min-w-0 items-center justify-between gap-3 rounded-[18px] border border-[#e2e8de] bg-[#eef7cc] px-4 py-3.5 text-[#17392f] sm:col-span-2">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#526c3d]">{overviewLabel}</p>
                {overviewItem ? (
                  <>
                    <p className="mt-1 truncate font-display text-base font-bold tracking-[-0.02em]">{overviewTitle}</p>
                    <p className="mt-0.5 truncate text-xs text-[#526c5d]">{overviewMeta || "Recently published"}</p>
                  </>
                ) : <p className="mt-1 font-display text-base font-bold">Nothing to highlight yet.</p>}
              </div>
              {overviewItem && (type === "routines" || type === "exams") && <span className="shrink-0 rounded-full bg-[#17392f] px-2.5 py-1 text-[11px] font-bold text-[#d6ef79]">{scheduleLabel(overviewItem, now)}</span>}
            </div>
          </section>
        )}

        {canManage && formMode && (() => {
          const requiredFields = resource.fields.filter((field) => field.required);
          const requiredDone = requiredFields.filter((field) => String(values[field.name] ?? "").trim().length > 0).length;
          const noun = type === "routines" ? "class" : type === "exams" ? "exam" : "notice";
          const handleField = (field) => (event) => setValues((current) => ({ ...current, [field.name]: event.target.value }));

          return (
            <FormShell
              eyebrow={mode === "edit" ? "Editing an entry" : `New ${noun}`}
              title={mode === "edit" ? `Edit ${noun}` : `Create ${noun}`}
              description={resource.description}
              backTo={`/${type}`}
              backLabel={`Back to ${resource.title.toLowerCase()}`}
              required={{ done: requiredDone, total: requiredFields.length }}
              onSubmit={handleSubmit}
              footer={<SubmitBar
                hint={requiredDone === requiredFields.length ? "All required fields are filled — ready to publish." : `${requiredFields.length - requiredDone} required field${requiredFields.length - requiredDone === 1 ? "" : "s"} left.`}
                submitLabel={editingId ? "Save changes" : "Publish"}
                saving={saving}
                icon={editingId ? "check" : "send"}
                secondary={mode === "edit" ? <Link className="inline-flex items-center rounded-full border border-[#e1e6dc] bg-white px-4 py-2 text-xs font-semibold text-[#526c5d] transition hover:border-[#17392f] hover:text-[#17392f]" to={`/${type}`}>Cancel</Link> : null}
              />}
            >
              {groupOrder.map((group, index) => {
                const groupFields = resource.fields.filter((field) => (fieldMeta[field.name]?.group ?? "details") === group.key);
                if (groupFields.length === 0) return null;
                return (
                  <FieldGroup key={group.key} step={index + 1} title={group.title} columns={3}>
                    {groupFields.map((field) => {
                      const extra = fieldMeta[field.name] ?? {};
                      if (field.type === "semester") {
                        return (
                          <SemesterField
                            key={field.name}
                            id={`${type}-${field.name}`}
                            name={field.name}
                            label={field.label}
                            icon={extra.icon}
                            required={Boolean(field.required)}
                            options={semesterOptions}
                            value={values[field.name]}
                            adding={isAddingSemester}
                            placeholder={field.placeholder}
                            onSelect={(option) => { setIsAddingSemester(false); setValues((current) => ({ ...current, semester: option })); }}
                            onStartAdding={() => { setIsAddingSemester(true); setValues((current) => ({ ...current, semester: "" })); }}
                            onCustomChange={(event) => setValues((current) => ({ ...current, semester: event.target.value }))}
                          />
                        );
                      }
                      return (
                        <Field
                          key={field.name}
                          id={`${type}-${field.name}`}
                          name={field.name}
                          label={field.label.replace(/\s*\(optional\)$/i, "")}
                          type={field.type ?? "text"}
                          options={field.options}
                          required={Boolean(field.required)}
                          icon={extra.icon}
                          hint={extra.hint}
                          placeholder={field.placeholder ?? extra.placeholder}
                          maxLength={field.type === "textarea" ? (field.name === "body" ? 10000 : 2000) : field.type === "url" ? 2048 : undefined}
                          rows={field.name === "body" ? 7 : 4}
                          value={values[field.name]}
                          onChange={handleField(field)}
                        />
                      );
                    })}
                  </FieldGroup>
                );
              })}
              <FormAlerts error={error} notice={notice} />
            </FormShell>
          );
        })()}

        {error && !canManage && <p className="mt-6 text-sm text-red-700" role="alert">{error}</p>}
        {error && canManage && !formMode && <p className="mt-4 text-sm text-red-700" role="alert">{error}</p>}
        {loadError && !formMode && <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e5b6a8] bg-[#fff1ec] px-4 py-3 text-sm text-[#783322]" role="alert"><span>{loadError}</span><button className="rounded-lg border border-[#d5a899] bg-white px-3 py-1.5 text-xs font-bold text-[#783322] hover:bg-[#fbefea]" type="button" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>Try again</button></div>}
        {notice && !formMode && <p className="mt-4 text-sm text-[#245444]" role="status">{notice}</p>}
        {type === "exams" && !formMode && <p className="mt-6 text-sm text-[#63756d]">{showPreviousExams ? "Past and cancelled exams" : "Upcoming and cancelled exams"}</p>}
        {type === "routines" && mode === "archive" && showArchiveIndex && !loading && !loadError && <section className="mt-6" aria-label="Archived semesters">
          <h2 className="font-display text-xl font-semibold">Previous semesters</h2>
          {semesterOptions.slice(1).length > 0 ? <ul className="mt-3 divide-y divide-[#d8ddd5] border-y border-[#d8ddd5]">
            {semesterOptions.slice(1).map((semester) => <li className="flex flex-wrap items-center justify-between gap-3 py-4" key={semester}>
              <Link className="min-w-0 flex-1 font-semibold text-[#17392f] hover:text-[#a75a3b]" to={`/routines/archive?semester=${encodeURIComponent(semester)}`}>{semester}</Link>
              {canManage && <button className="shrink-0 rounded-lg border border-[#e1e6dc] bg-white px-3 py-1.5 text-xs font-semibold text-[#245444] transition hover:border-[#17392f] hover:bg-[#17392f] hover:text-white" type="button" onClick={() => openSemesterRename(semester)}>Rename</button>}
            </li>)}
          </ul> : <p className="mt-3 rounded-xl border border-[#d8ddd5] px-4 py-5 text-sm text-[#63756d]">No previous semester schedules yet.</p>}
        </section>}
        {type === "routines" && mode === "archive" && showArchiveIndex && loading && <p className="py-10 text-sm text-[#63756d]" role="status">Loading previous schedules...</p>}
        {!formMode && !(type === "routines" && showArchiveIndex) && (loading ? (
          <p className="py-10 text-sm text-[#63756d]" role="status">Loading {resource.title.toLowerCase()}...</p>
        ) : loadError ? null : visibleItems.length === 0 ? (
          <p className="border-b border-[#d8ddd5] py-8 text-sm text-[#63756d]">{type === "exams" && showPreviousExams ? "No previous exams yet." : type === "exams" ? "No upcoming exams scheduled." : type === "routines" ? "No classes scheduled for this semester." : "No published items yet."}</p>
        ) : type === "routines" || type === "exams" ? (
          <>
          <div className="mt-5 space-y-2.5 md:hidden">
            {visibleItems.map((item) => {
              const occurrence = type === "routines" && isCurrentSchedule ? getNextClassOccurrence(item, now) : null;
              const occurrenceDate = occurrence ? localDateKey(occurrence.startsAt) : null;
              const occurrenceCancelled = Boolean(occurrenceDate && item.cancelledDates?.includes(occurrenceDate));
              const highlighted = (type === "exams" && item.status === "cancelled") || (type === "routines" && occurrenceCancelled);
              const timeText = type === "routines"
                ? `${occurrence?.startTime ?? item.startTime} - ${occurrence?.endTime ?? item.endTime}`
                : (item.endTime ? `${item.startTime} - ${item.endTime}` : item.startTime);

              return (
                <article
                  className={`cursor-pointer rounded-[18px] border p-4 shadow-sm transition ${highlighted ? "border-[#e5b6a8] bg-[#fff1ec]" : "workspace-panel"}`}
                  key={item._id}
                  onClick={() => navigate(`/${type}/${item._id}`)}
                  onKeyDown={(event) => { if (event.target !== event.currentTarget) return; if (event.key === "Enter" || event.key === " ") { event.preventDefault(); navigate(`/${type}/${item._id}`); } }}
                  tabIndex={0}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <h2 className={`font-display text-base font-bold leading-snug ${highlighted ? "text-[#783322]" : "text-[#17392f]"}`}>{item.courseTitle}</h2>
                      {item.courseCode && <p className="mt-0.5 font-mono text-[11px] font-semibold text-[#526c3d]">{item.courseCode}</p>}
                    </div>
                    {type === "exams" && item.status === "cancelled" && <span className="inline-flex items-center gap-1 rounded-full border border-[#d9957d] bg-[#f7d7ca] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-[#782d1c]">! Cancelled</span>}
                    {type === "routines" && occurrenceCancelled && <span className="inline-flex rounded-full border border-[#d9957d] bg-[#f7d7ca] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-[#782d1c]">Cancelled · {occurrence.startsAt.toLocaleDateString()}</span>}
                  </div>

                  <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-[#e5e9e0] pt-3 text-xs">
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-wider text-[#718078]">{type === "routines" ? "Day" : "Date"}</dt>
                      <dd className="mt-0.5 font-semibold text-[#17392f]">
                        {type === "routines" ? item.day : new Date(item.date).toLocaleDateString()}
                        {occurrence && <span className="block text-[11px] font-normal text-[#718078]">Next: {occurrence.startsAt.toLocaleDateString()}{occurrence.isTimeChanged ? " · changed" : ""}</span>}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-wider text-[#718078]">Time</dt>
                      <dd className="mt-0.5 font-semibold text-[#17392f]">{timeText}</dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[10px] font-bold uppercase tracking-wider text-[#718078]">Room</dt>
                      <dd className="mt-0.5 text-[#354f45]">{item.room}</dd>
                    </div>
                  </dl>

                  {canManage && (type !== "routines" || isCurrentSchedule) && (
                    <div className="mt-3 flex flex-wrap gap-2 border-t border-[#e5e9e0] pt-3" onClick={(event) => event.stopPropagation()}>
                      {type === "routines" && occurrence && (
                        <>
                          <button className="min-h-9 rounded-lg border border-[#cbd4cb] bg-white px-3 py-1.5 text-xs font-semibold text-[#245444] hover:bg-[#eff2e9]" type="button" onClick={() => openTimeChange(item, occurrence)}>{occurrence.isTimeChanged ? "Edit one-week time" : "Change this week's time"}</button>
                          {occurrence.isTimeChanged && <button className="min-h-9 rounded-lg border border-[#cbd4cb] bg-white px-3 py-1.5 text-xs font-semibold text-[#63756d] hover:bg-[#eff2e9]" type="button" onClick={() => saveTimeChange(item, occurrenceDate, null)}>Use regular time</button>}
                          <button className={`min-h-9 rounded-lg border bg-white px-3 py-1.5 text-xs font-semibold ${occurrenceCancelled ? "border-[#9bae7d] text-[#245444] hover:bg-[#eff7d8]" : "border-[#d5a899] text-[#8b3c2a] hover:bg-[#fbefea]"}`} type="button" onClick={() => setRoutineDateStatus(item, occurrenceDate, !occurrenceCancelled)}>{occurrenceCancelled ? "Restore next class" : "Cancel next class"}</button>
                        </>
                      )}
                      {type === "exams" && !isPastExam(item, now) && (
                        <button className="min-h-9 rounded-lg border border-[#d5a899] bg-white px-3 py-1.5 text-xs font-semibold text-[#8b3c2a] hover:bg-[#fbefea]" type="button" onClick={() => setExamStatus(item, item.status === "cancelled" ? "scheduled" : "cancelled")}>{item.status === "cancelled" ? "Restore" : "Cancel exam"}</button>
                      )}
                      <Link aria-label={`Edit ${item.courseTitle}`} className="inline-flex min-h-9 items-center rounded-lg border border-[#cbd4cb] bg-white px-3 py-1.5 text-xs font-semibold text-[#17392f] hover:bg-[#eff2e9]" to={`/${type}/edit/${item._id}`}>Edit</Link>
                      <button aria-label={`Delete ${item.courseTitle}`} className="min-h-9 rounded-lg border border-[#d5a899] bg-white px-3 py-1.5 text-xs font-semibold text-[#8b3c2a] hover:bg-[#fbefea]" type="button" onClick={() => setDeleteTarget(item)}>Delete</button>
                    </div>
                  )}

                  {type === "routines" && isCurrentSchedule && timeChangeTarget?.routineId === item._id && timeChangeTarget.date === occurrenceDate && (
                    <form className="mt-3 space-y-3 rounded-xl border border-[#e3e6df] bg-[#f8f9f4] p-3" onClick={(event) => event.stopPropagation()} onSubmit={(event) => { event.preventDefault(); saveTimeChange(item, occurrenceDate, timeChangeValues); }}>
                      <p className="text-xs font-semibold text-[#63756d]">One-time change for {new Date(`${occurrenceDate}T00:00:00`).toLocaleDateString()}</p>
                      <div className="grid grid-cols-2 gap-2.5">
                        <label className="text-xs font-semibold text-[#354f45]">New start<input className="mt-1 block w-full rounded-lg border border-[#cbd4cb] bg-white px-2.5 py-2 text-sm" type="time" required value={timeChangeValues.startTime} onChange={(event) => setTimeChangeValues((current) => ({ ...current, startTime: event.target.value }))} /></label>
                        <label className="text-xs font-semibold text-[#354f45]">New end<input className="mt-1 block w-full rounded-lg border border-[#cbd4cb] bg-white px-2.5 py-2 text-sm" type="time" required value={timeChangeValues.endTime} onChange={(event) => setTimeChangeValues((current) => ({ ...current, endTime: event.target.value }))} /></label>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button className="min-h-9 flex-1 rounded-lg bg-[#17392f] px-3 py-2 text-xs font-semibold text-white hover:bg-[#245444]" type="submit">Save change</button>
                        <button className="min-h-9 rounded-lg border border-[#cbd4cb] bg-white px-3 py-2 text-xs font-semibold text-[#354f45] hover:bg-[#eff2e9]" type="button" onClick={() => setTimeChangeTarget(null)}>Close</button>
                      </div>
                    </form>
                  )}
                </article>
              );
            })}
          </div>

          <div className="workspace-panel mt-5 hidden overflow-x-auto rounded-[20px] md:block">
            <table className="w-full min-w-[560px] border-collapse text-left text-sm">
              <caption className="sr-only">{resource.title} in table format</caption>
              <thead className="bg-[#e9eee4] text-xs uppercase tracking-wide text-[#354f45]">
                <tr><th className="px-4 py-3 font-semibold">Course</th><th className="px-4 py-3 font-semibold">{type === "routines" ? "Day" : "Exam date"}</th><th className="px-4 py-3 font-semibold">Time</th><th className="px-4 py-3 font-semibold">Room</th>{canManage && (type !== "routines" || isCurrentSchedule) && <th className="px-4 py-3 font-semibold">Actions</th>}</tr>
              </thead>
              {visibleItems.map((item) => {
                const occurrence = type === "routines" && isCurrentSchedule ? getNextClassOccurrence(item, now) : null;
                const occurrenceDate = occurrence ? localDateKey(occurrence.startsAt) : null;
                const occurrenceCancelled = Boolean(occurrenceDate && item.cancelledDates?.includes(occurrenceDate));
                const highlighted = (type === "exams" && item.status === "cancelled") || (type === "routines" && occurrenceCancelled);
                return <tbody className="border-t border-[#d8ddd5]" key={item._id}>
                  <tr className={`cursor-pointer align-middle focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#a75a3b] ${highlighted ? "bg-[#fff1ec] hover:bg-[#fce5dc]" : "hover:bg-[#f4f6f0]"}`} onClick={() => navigate(`/${type}/${item._id}`)} onKeyDown={(event) => { if (event.target !== event.currentTarget) return; if (event.key === "Enter" || event.key === " ") { event.preventDefault(); navigate(`/${type}/${item._id}`); } }} tabIndex={0}>
                    <td className="px-4 py-4"><span className={`font-semibold ${highlighted ? "text-[#783322]" : "text-[#17392f]"}`}>{item.courseTitle}</span>{type === "exams" && item.status === "cancelled" && <span className="ml-2 inline-flex items-center gap-1 rounded-full border border-[#d9957d] bg-[#f7d7ca] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-[#782d1c]"><span aria-hidden="true">!</span> Cancelled</span>}{type === "routines" && occurrenceCancelled && <span className="ml-2 inline-flex rounded-full border border-[#d9957d] bg-[#f7d7ca] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-[#782d1c]">Cancelled · {occurrence.startsAt.toLocaleDateString()}</span>}</td>
                    <td className="whitespace-nowrap px-4 py-4">{type === "routines" ? <><span>{item.day}</span>{occurrence && <span className="mt-1 block text-[11px] text-[#849189]">Next: {occurrence.startsAt.toLocaleDateString()}{occurrence.isTimeChanged ? " · one-week time change" : ""}</span>}</> : new Date(item.date).toLocaleDateString()}</td>
                    <td className="whitespace-nowrap px-4 py-4 text-[#63756d]">{type === "routines" ? `${occurrence?.startTime ?? item.startTime} - ${occurrence?.endTime ?? item.endTime}` : (item.endTime ? `${item.startTime} - ${item.endTime}` : item.startTime)}</td>
                    <td className="px-4 py-4">{item.room}</td>
                    {canManage && (type !== "routines" || isCurrentSchedule) && <td className="px-4 py-4"><div className="flex flex-wrap items-center gap-2" onClick={(event) => event.stopPropagation()}>{type === "routines" && occurrence && <><button className="rounded-md border border-[#cbd4cb] px-2.5 py-1.5 text-xs font-semibold text-[#245444] hover:bg-[#eff2e9]" type="button" onClick={() => openTimeChange(item, occurrence)}>{occurrence.isTimeChanged ? "Edit one-week time" : "Change this week's time"}</button>{occurrence.isTimeChanged && <button className="rounded-md border border-[#cbd4cb] px-2.5 py-1.5 text-xs font-semibold text-[#63756d] hover:bg-[#eff2e9]" type="button" onClick={() => saveTimeChange(item, occurrenceDate, null)}>Use regular time</button>}<button className={`rounded-md border px-2.5 py-1.5 text-xs font-semibold ${occurrenceCancelled ? "border-[#9bae7d] text-[#245444] hover:bg-[#eff7d8]" : "border-[#d5a899] text-[#8b3c2a] hover:bg-[#fbefea]"}`} type="button" onClick={() => setRoutineDateStatus(item, occurrenceDate, !occurrenceCancelled)}>{occurrenceCancelled ? "Restore next class" : "Cancel next class"}</button></>}{type === "exams" && !isPastExam(item, now) && <button className="rounded-md border border-[#d5a899] px-2.5 py-1.5 text-xs font-semibold text-[#8b3c2a] hover:bg-[#fbefea]" type="button" onClick={() => setExamStatus(item, item.status === "cancelled" ? "scheduled" : "cancelled")}>{item.status === "cancelled" ? "Restore" : "Cancel exam"}</button>}<Link aria-label={`Edit ${item.courseTitle}`} className="rounded-md border border-[#cbd4cb] px-2.5 py-1.5 text-xs font-semibold hover:bg-[#eff2e9]" to={`/${type}/edit/${item._id}`}>Edit</Link><button aria-label={`Delete ${item.courseTitle}`} className="rounded-md border border-[#d5a899] px-2.5 py-1.5 text-xs font-semibold text-[#8b3c2a] hover:bg-[#fbefea]" type="button" onClick={() => setDeleteTarget(item)}>Delete</button></div></td>}
                  </tr>
                  {type === "routines" && isCurrentSchedule && timeChangeTarget?.routineId === item._id && timeChangeTarget.date === occurrenceDate && <tr><td className="border-t border-[#e3e6df] bg-[#f8f9f4] px-4 py-4" colSpan={canManage ? 5 : 4}>
                    <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => { event.preventDefault(); saveTimeChange(item, occurrenceDate, timeChangeValues); }}>
                      <div className="w-full pb-1 text-xs font-semibold text-[#63756d]">One-time change for {new Date(`${occurrenceDate}T00:00:00`).toLocaleDateString()}</div>
                      <label className="text-xs font-semibold text-[#354f45]">New start time<input className="mt-1 block rounded-lg border border-[#cbd4cb] bg-white px-3 py-2 text-sm" type="time" required value={timeChangeValues.startTime} onChange={(event) => setTimeChangeValues((current) => ({ ...current, startTime: event.target.value }))} /></label>
                      <label className="text-xs font-semibold text-[#354f45]">New end time<input className="mt-1 block rounded-lg border border-[#cbd4cb] bg-white px-3 py-2 text-sm" type="time" required value={timeChangeValues.endTime} onChange={(event) => setTimeChangeValues((current) => ({ ...current, endTime: event.target.value }))} /></label>
                      <button className="rounded-lg bg-[#17392f] px-3 py-2 text-xs font-semibold text-white hover:bg-[#245444]" type="submit">Save one-week change</button>
                      <button className="rounded-lg border border-[#cbd4cb] px-3 py-2 text-xs font-semibold text-[#354f45] hover:bg-[#eff2e9]" type="button" onClick={() => setTimeChangeTarget(null)}>Close</button>
                    </form>
                  </td></tr>}
                </tbody>;
              })}
            </table>
          </div>
          </>
        ) : (
          showPreviousNotices ? (
            <div className="mt-4 divide-y divide-[#d8ddd5] border-y border-[#d8ddd5]">
              {visibleItems.map((item) => (
                <article className="flex items-center justify-between gap-4 py-4" key={item._id}>
                  <Link className="min-w-0 flex-1 truncate font-semibold text-[#17392f] hover:text-[#a75a3b]" to={`/notices/${item._id}?previous=1`}>{item.title}</Link>
                  <time className="shrink-0 text-sm text-[#63756d]" dateTime={item.publishedAt ?? item.createdAt}>{new Date(item.publishedAt ?? item.createdAt).toLocaleDateString()}</time>
                </article>
              ))}
            </div>
          ) : <div className="mt-4 space-y-2.5">
            {visibleItems.map((item) => {
              const category = String(item.category ?? "").toLowerCase();
              const published = item.publishedAt ?? item.createdAt;
              return (
                <FeedCard
                  key={item._id}
                  accent={noticeAccents[category] ?? "green"}
                  icon={noticeIcons[category] ?? "note"}
                  kind={item.category}
                  date={published}
                  title={item.title}
                  meta={[published ? new Date(published).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }) : null]}
                  body={resource.detail(item)}
                  link={resource.link?.(item)}
                  linkLabel={resource.linkLabel}
                    actions={canManage ? <>
                    <Link className="inline-flex min-h-9 items-center justify-center rounded-md border border-[#cbd4cb] bg-white/70 px-3 py-1.5 text-xs font-semibold leading-none text-[#245444] transition hover:bg-white sm:min-h-7 sm:px-2.5 sm:py-1 sm:text-[11px]" to={`/${type}/edit/${item._id}`}>Edit</Link>
                    <button className="inline-flex min-h-9 items-center justify-center rounded-md border border-[#d5a899] bg-white/70 px-3 py-1.5 text-xs font-semibold leading-none text-[#8b3c2a] transition hover:bg-white sm:min-h-7 sm:px-2.5 sm:py-1 sm:text-[11px]" type="button" onClick={() => setDeleteTarget(item)}>Delete</button>
                  </> : null}
                >
                  <CommentsPanel contentType="notice" contentId={item._id} />
                </FeedCard>
              );
            })}
          </div>
        ))}
        {type === "routines" && mode === "list" && !loading && (
          <section className="workspace-panel mt-7 rounded-[18px] p-3.5 sm:p-4" aria-label="Semester tools">
            <div className="flex flex-col gap-4">
            {semesterOptions.length > 0 && (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#526c3d]">Semester</p>
                    <p className="mt-1 text-xs text-[#718078]">Choose the schedule shown on your dashboard.</p>
                  </div>
                  <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] ${isLatestSemester ? "bg-[#17392f] text-[#d6ef79]" : "bg-[#f1f3ed] text-[#526c5d]"}`}>
                    {isLatestSemester ? "On dashboard" : "Archive"}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                <label className="sr-only" htmlFor="semester-switch">Semester</label>
                <div className="relative w-full min-w-0 sm:w-auto sm:min-w-[13rem]">
                  <select
                    className="h-10 w-full cursor-pointer appearance-none rounded-lg border border-[#d9e2d3] bg-white py-1.5 pl-3 pr-8 text-xs font-semibold text-[#245444] shadow-sm outline-none transition hover:border-[#17392f] focus:border-[#17392f] focus:ring-4 focus:ring-[#17392f]/10"
                    id="semester-switch"
                    value={activeSemester}
                    onChange={(event) => { setSelectedSemester(event.target.value); setDashboardSemesterSelection(event.target.value); }}
                  >
                    {semesterOptions.map((semester) => <option key={semester} value={semester}>{semester}</option>)}
                  </select>
                  <Icon className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-[#9aa79f]" name="chevron" />
                </div>

                {canManage && <div className="flex flex-wrap items-center gap-2">
                    <button className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg border border-[#d9e2d3] bg-white px-3.5 text-xs font-semibold text-[#245444] shadow-sm transition hover:border-[#17392f] hover:bg-[#17392f] hover:text-white" type="button" onClick={() => openSemesterRename(activeSemester)}>Rename</button>
                    {!isLatestSemester && (
                      <button className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-[#17392f] px-3.5 text-xs font-bold text-[#d6ef79] transition hover:bg-[#245444]" type="button" onClick={() => makeSemesterCurrent(activeSemester)}>Set as latest</button>
                    )}
                  </div>}
                <Link className="group inline-flex w-full shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#d9e2d3] bg-white px-3 py-2.5 text-xs font-semibold text-[#245444] shadow-sm transition hover:border-[#17392f] hover:bg-[#17392f] hover:text-white sm:ml-auto sm:w-auto sm:py-2" to="/routines/archive">
                  Previous class schedule
                  <Icon className="size-3.5 transition-transform group-hover:translate-x-0.5" name="arrow" />
                </Link>
                </div>
              </>
            )}

            </div>

            {renameSemesterForm && <div className="mt-3 border-t border-[#e8ece4] pt-3">{renameSemesterForm}</div>}
          </section>
        )}
        {type === "routines" && mode !== "list" && renameSemesterForm && (
          <section className="workspace-panel mt-4 rounded-[14px] p-3.5 sm:p-4" aria-label="Rename semester">{renameSemesterForm}</section>
        )}
        {type === "notices" && !formMode && !loading && previousNotices.length > 0 && <div className="mt-5 flex justify-end">
          <button className="group inline-flex items-center gap-1.5 rounded-lg border border-[#e1e6dc] bg-white px-3 py-1.5 text-xs font-semibold text-[#245444] transition hover:border-[#17392f] hover:bg-[#17392f] hover:text-white" type="button" onClick={() => setShowPreviousNotices((shown) => !shown)}>{showPreviousNotices ? "Latest notices" : "Previous notices"}<Icon className="size-3.5 transition-transform group-hover:translate-x-0.5" name={showPreviousNotices ? "back" : "arrow"} /></button>
        </div>}
        {type === "exams" && !formMode && !loading && <div className="mt-5 flex justify-end">
          <button className="group inline-flex items-center gap-1.5 rounded-lg border border-[#e1e6dc] bg-white px-3 py-1.5 text-xs font-semibold text-[#245444] transition hover:border-[#17392f] hover:bg-[#17392f] hover:text-white" type="button" onClick={() => setShowPreviousExams((shown) => !shown)}>{showPreviousExams ? "Upcoming exams" : "Previous exams"}<Icon className="size-3.5 transition-transform group-hover:translate-x-0.5" name={showPreviousExams ? "back" : "arrow"} /></button>
        </div>}
        {deleteTarget && <ConfirmDialog title="Delete this item?" message={`“${deleteTarget.courseTitle ?? deleteTarget.title}” will be permanently deleted.`} confirmLabel="Delete" onCancel={() => setDeleteTarget(null)} onConfirm={() => deleteItem(deleteTarget)} />}
      </main>
    </WorkspaceLayout>
  );
}

export function AcademicDetailPage({ type }) {
  const resource = resources[type];
  const { user } = useAuth();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const canManage = user.role === "admin" || user.role === "cr";

  useEffect(() => {
    let active = true;
    api(`/${type}/${id}`)
      .then(({ item: record }) => { if (active) setItem(record); })
      .catch((loadError) => { if (active) setError(loadError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, type]);

  async function deleteItem() {
    setDeleting(true);
    setError("");
    try {
      await api(`/${type}/${item._id}`, { method: "DELETE" });
      navigate(`/${type}`, { replace: true });
    } catch (deleteError) {
      setError(deleteError.message);
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  return (
    <WorkspaceLayout>
      <main className="mx-auto max-w-4xl px-5 py-6 sm:px-8 sm:py-8">
        <Link className="text-sm font-semibold text-[#245444] underline underline-offset-4" to={`/${type}`}>Back to {resource.title.toLowerCase()}</Link>
        {loading ? <p className="py-12 text-sm text-[#63756d]" role="status">Loading details...</p> : error && !item ? <p className="mt-6 text-sm text-red-700" role="alert">{error}</p> : item && <>
          <header className="mt-6 flex flex-wrap items-start justify-between gap-4 border-b border-[#d8ddd5] pb-6">
            <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a75a3b]">{resource.title}</p><h1 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">{item.courseTitle ?? item.title}</h1><p className="mt-2 text-sm text-[#63756d]">{resource.subtitle(item)}</p></div>
            {canManage && <div className="flex gap-2"><Link className="inline-flex min-h-9 items-center justify-center rounded-lg border border-[#cbd4cb] px-3 py-2 text-sm font-semibold leading-none hover:bg-[#eff2e9]" to={`/${type}/edit/${item._id}`}>Edit</Link><button className="inline-flex min-h-9 items-center justify-center rounded-lg border border-[#d5a899] px-3 py-2 text-sm font-semibold leading-none text-[#8b3c2a] hover:bg-[#fbefea] disabled:opacity-60" disabled={deleting} onClick={() => setConfirmDelete(true)} type="button">Delete</button></div>}
          </header>

          <section className="mt-6 rounded-2xl border border-[#d8ddd5] bg-[#fbfbf8] p-5 sm:p-7" aria-label="Full details">
            <h2 className="text-lg font-semibold">Full details</h2>
            <dl className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2">
              {resource.fields.filter((field) => field.name !== "courseTitle" && !(type === "notices" && field.name === "title")).map((field) => {
                const rawValue = item[field.name];
                if (rawValue === undefined || rawValue === null || rawValue === "" || (Array.isArray(rawValue) && rawValue.length === 0)) return null;
                const value = Array.isArray(rawValue) ? rawValue.join("\n") : rawValue;
                return <div className={field.type === "textarea" ? "sm:col-span-2" : ""} key={field.name}><dt className="text-xs font-semibold uppercase tracking-wide text-[#63756d]">{field.label.replace(/\s*\(optional\)$/i, "")}</dt><dd className="mt-1 whitespace-pre-line break-words text-sm leading-6 text-[#17392f]">{field.type === "url" ? <a className="font-semibold text-[#245444] underline underline-offset-4" href={value} target="_blank" rel="noreferrer">{value}</a> : field.type === "date" ? new Date(value).toLocaleDateString() : value}</dd></div>;
              })}
            </dl>
          </section>

          {error && <p className="mt-4 text-sm text-red-700" role="alert">{error}</p>}
          <section className="mt-8" aria-label="Comments"><h2 className="font-display text-2xl font-semibold">Comments</h2><CommentsPanel key={item._id} contentType={type === "routines" ? "routine" : type === "exams" ? "exam" : "notice"} contentId={item._id} initiallyOpen allowCommenting={!(type === "notices" && searchParams.get("previous") === "1")} /></section>
        </>}
        {confirmDelete && item && <ConfirmDialog title="Delete this item?" message={`“${item.courseTitle}” will be permanently deleted.`} confirmLabel="Delete" busy={deleting} onCancel={() => setConfirmDelete(false)} onConfirm={deleteItem} />}
      </main>
    </WorkspaceLayout>
  );
}
