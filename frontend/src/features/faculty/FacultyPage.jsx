import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ConfirmDialog } from "../../components/ConfirmDialog.jsx";
import { Icon } from "../../components/form/FormKit.jsx";
import { WorkspaceLayout } from "../../layouts/WorkspaceLayout.jsx";
import { api } from "../../lib/api.js";
import { useAuth } from "../auth/useAuth.js";
import { DEPARTMENT_NAMES, FACULTY_DEPARTMENTS } from "./faculty.constants.js";
import { filterFaculty, getDepartmentCounts, groupFacultyByDepartment } from "./faculty.utils.js";

export function FacultyAvatar({ item, size = "md" }) {
  const [failed, setFailed] = useState(false);
  const initial = item.name?.trim().charAt(0).toUpperCase() || "F";
  const boxSize = size === "lg" ? "size-24 rounded-2xl text-2xl" : "size-14 rounded-2xl text-lg";

  if (item.photo && !failed) {
    return (
      <img
        alt={`${item.name}'s photo`}
        className={`${boxSize} shrink-0 border border-[#dce3d6] bg-[#f1f4ea] object-cover shadow-sm`}
        decoding="async"
        loading="lazy"
        onError={() => setFailed(true)}
        src={item.photo}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${boxSize} grid shrink-0 place-items-center bg-[#17392f] font-display font-bold text-[#d6ef79] shadow-sm`}
    >
      {initial}
    </span>
  );
}

export function FacultyPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedDepartment = searchParams.get("department")?.trim().toUpperCase() ?? "";
  const initialDepartment = DEPARTMENT_NAMES[requestedDepartment] ? requestedDepartment : FACULTY_DEPARTMENTS[0].code;
  const isAdmin = user.role === "admin";
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState(initialDepartment);
  const [search, setSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    api("/faculty")
      .then(({ items: records }) => {
        if (!active) return;
        const list = Array.isArray(records) ? records : [];
        setItems(list);
        const counts = getDepartmentCounts(list);
        if (!DEPARTMENT_NAMES[requestedDepartment] && !counts[FACULTY_DEPARTMENTS[0].code]) {
          const firstPopulated = FACULTY_DEPARTMENTS.find((department) => counts[department.code] > 0);
          if (firstPopulated) setSelectedDepartment(firstPopulated.code);
        }
      })
      .catch((loadError) => {
        if (active) setError(loadError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [requestedDepartment]);

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setError("");
    setNotice("");
    try {
      await api(`/faculty/${deleteTarget._id}`, { method: "DELETE" });
      setItems((current) => current.filter((entry) => entry._id !== deleteTarget._id));
      setNotice(`Removed ${deleteTarget.name} from ${deleteTarget.department}.`);
      setDeleteTarget(null);
    } catch (deleteError) {
      setError(deleteError.message);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  const departmentCounts = getDepartmentCounts(items);
  const activeDepartmentCount = Object.keys(departmentCounts).length;
  const filtered = filterFaculty(items, { department: selectedDepartment, query: search });
  const grouped = groupFacultyByDepartment(filtered);
  const selectedDepartmentName = `${selectedDepartment} · ${DEPARTMENT_NAMES[selectedDepartment] ?? selectedDepartment}`;

  return (
    <WorkspaceLayout>
      <main className="mx-auto max-w-7xl px-5 py-6 sm:px-8 sm:py-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#a75a3b]">Academic directory</p>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-semibold sm:text-4xl">Faculty directory</h1>
            <p className="mt-2 text-sm leading-6 text-[#63756d]">Browse departmental faculty profiles, designations, office rooms, and contact details.</p>
          </div>
          {isAdmin && (
            <Link
              className="inline-flex items-center gap-2 rounded-full bg-[#17392f] px-4 py-2.5 text-xs font-bold text-[#d6ef79] shadow-sm transition hover:bg-[#245444] focus:outline-none focus:ring-2 focus:ring-[#a75a3b] focus:ring-offset-2"
              to="/faculty/create"
            >
              <Icon className="size-3.5" name="plus" />
              Add faculty member
            </Link>
          )}
        </div>

        <section className="mt-4 grid gap-2.5 sm:grid-cols-5" aria-label="Faculty overview">
          <div className="relative isolate overflow-hidden rounded-[18px] bg-[#17392f] px-4 py-3.5 text-white shadow-[0_20px_45px_-36px_rgba(23,57,47,0.8)] sm:col-span-3">
            <div aria-hidden="true" className="absolute -right-5 -top-12 -z-10 size-28 rounded-full border border-white/10" />
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#d6ef79]">Faculty directory</p>
            <p className="mt-1 font-display text-lg font-bold tracking-[-0.03em]">
              {loading ? "Loading directory..." : `${items.length} ${items.length === 1 ? "faculty member" : "faculty members"} across ${activeDepartmentCount} ${activeDepartmentCount === 1 ? "department" : "departments"}`}
            </p>
            <p className="mt-0.5 text-xs text-white/65">Organized by department with office hours and contact info.</p>
          </div>
          <div className="flex min-w-0 items-center justify-between gap-3 rounded-[18px] border border-[#e2e8de] bg-[#eef7cc] px-4 py-3.5 text-[#17392f] sm:col-span-2">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#526c3d]">Current view</p>
              <p className="mt-1 truncate font-display text-base font-bold tracking-[-0.02em]">{selectedDepartmentName}</p>
              <p className="mt-0.5 truncate text-xs text-[#526c5d]">
                {loading ? "Preparing list..." : `${filtered.length} ${filtered.length === 1 ? "profile" : "profiles"} shown`}
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-[#17392f] px-2.5 py-1 text-[11px] font-bold tabular-nums text-[#d6ef79]">
              {loading ? "—" : filtered.length}
            </span>
          </div>
        </section>

        <section className="workspace-panel mt-5 rounded-[20px] p-4 sm:p-5" aria-label="Filter faculty">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-md">
              <label className="sr-only" htmlFor="faculty-search">Search faculty</label>
              <svg aria-hidden="true" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#849189]" fill="none" height="17" viewBox="0 0 24 24" width="17"><circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.7" /><path d="m16 16 4.5 4.5" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7" /></svg>
              <input
                className="w-full rounded-xl border border-[#d6ded1] bg-white py-2.5 pl-10 pr-3.5 text-sm outline-none transition focus:border-[#245444] focus:ring-4 focus:ring-[#245444]/10"
                id="faculty-search"
                placeholder="Search by name, faculty ID, designation, or subject..."
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            {search && (
              <button
                className="w-fit rounded-lg border border-[#d6ded1] bg-white px-3 py-2 text-xs font-semibold text-[#245444] transition hover:bg-[#eff2e9]"
                onClick={() => setSearch("")}
                type="button"
              >
                Clear search
              </button>
            )}
          </div>

          <div className="mt-3.5 flex flex-nowrap gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0" role="group" aria-label="Filter by department">
            {FACULTY_DEPARTMENTS.map((department) => {
              const count = departmentCounts[department.code] ?? 0;
              const isSelected = selectedDepartment === department.code;
              return (
                <button
                  className={`min-h-9 shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition sm:min-h-0 sm:px-3 ${isSelected ? "bg-[#17392f] text-[#d6ef79]" : count > 0 ? "border border-[#dce3d6] bg-white text-[#354f45] hover:border-[#17392f]" : "border border-[#e7ece3] bg-[#f7f8f3] text-[#8b9890] hover:border-[#cbd4cb]"}`}
                  key={department.code}
                  onClick={() => setSelectedDepartment(department.code)}
                  title={department.name}
                  type="button"
                >
                  {department.code} ({count})
                </button>
              );
            })}
          </div>
        </section>

        {error && <p className="mt-5 rounded-xl border border-[#e4b7aa] bg-[#fbefea] px-4 py-3 text-sm text-[#8b3c2a]" role="alert">{error}</p>}
        {notice && <p className="mt-5 rounded-xl border border-[#cbd4cb] bg-[#eff2e9] px-4 py-3 text-sm text-[#245444]" role="status">{notice}</p>}

        {loading ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3" role="status">
            <span className="sr-only">Loading faculty members...</span>
            {[0, 1, 2].map((key) => <div className="h-44 animate-pulse rounded-[20px] bg-white/75" key={key} />)}
          </div>
        ) : grouped.length === 0 ? (
          <div className="workspace-panel mt-6 rounded-[20px] p-8 text-center">
            <p className="font-display text-lg font-semibold text-[#17392f]">
              {items.length === 0 ? "No faculty members added yet" : "No faculty members match this filter"}
            </p>
            <p className="mt-1.5 text-sm text-[#63756d]">
              {items.length === 0
                ? isAdmin
                  ? "Start building the departmental directory by adding the first faculty member."
                  : "Departmental faculty details will appear here once an administrator adds them."
                : "Try selecting another department or clearing your search."}
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-7">
            {grouped.map((group) => (
              <section key={group.code} aria-labelledby={`dept-heading-${group.code}`}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#dde3d8] pb-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="rounded-lg bg-[#17392f] px-2.5 py-1 font-mono text-xs font-bold tracking-wider text-[#d6ef79]">{group.code}</span>
                    <h2 className="font-display text-lg font-bold tracking-[-0.025em] text-[#17392f]" id={`dept-heading-${group.code}`}>{group.name}</h2>
                  </div>
                  <span className="text-xs font-semibold text-[#63756d]">{group.members.length} {group.members.length === 1 ? "member" : "members"}</span>
                </div>

                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
                  {group.members.map((member) => (
                    <article
                      className="workspace-panel dash-rise group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-[20px] p-4 transition duration-200 hover:-translate-y-0.5 hover:border-[#b9cca2]"
                      key={member._id}
                      onClick={() => navigate(`/faculty/${member._id}`)}
                      onKeyDown={(event) => {
                        if (event.target !== event.currentTarget) return;
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          navigate(`/faculty/${member._id}`);
                        }
                      }}
                      tabIndex={0}
                    >
                      <div>
                        <div className="flex items-start gap-3.5">
                          <FacultyAvatar item={member} />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded-md bg-[#eef7cc] px-2 py-0.5 font-mono text-[11px] font-bold text-[#3f5a1d]">{member.facultyCode}</span>
                              {member.isDepartmentHead && (
                                <span className="rounded-full bg-[#17392f] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#d6ef79]">Dept. Head</span>
                              )}
                            </div>
                            <h3 className="mt-1.5 break-words font-display text-base font-bold leading-snug tracking-[-0.02em] text-[#17392f] group-hover:text-[#245444]">
                              {member.name}
                            </h3>
                            <p className="mt-0.5 break-words text-xs font-semibold text-[#526c3d]">{member.designation}</p>
                          </div>
                        </div>

                        {member.specialization && (
                          <p className="mt-3 line-clamp-2 text-xs leading-5 text-[#526c5d]">{member.specialization}</p>
                        )}

                        <dl className="mt-3 space-y-1.5 border-t border-[#e7ece3] pt-3 text-xs text-[#63756d]">
                          {member.officeRoom && (
                            <div className="flex items-center gap-2">
                              <Icon className="size-3.5 shrink-0 text-[#8b9890]" name="door" />
                              <dd className="truncate">{member.officeRoom}{member.officeHours ? ` · ${member.officeHours}` : ""}</dd>
                            </div>
                          )}
                          {!member.officeRoom && member.officeHours && (
                            <div className="flex items-center gap-2">
                              <Icon className="size-3.5 shrink-0 text-[#8b9890]" name="clock" />
                              <dd className="truncate">{member.officeHours}</dd>
                            </div>
                          )}
                          {member.email && (
                            <div className="flex items-center gap-2" onClick={(event) => event.stopPropagation()}>
                              <Icon className="size-3.5 shrink-0 text-[#8b9890]" name="text" />
                              <dd className="min-w-0 truncate">
                                <a className="font-medium text-[#245444] underline decoration-[#cbd4cb] underline-offset-2 hover:text-[#17392f]" href={`mailto:${member.email}`}>{member.email}</a>
                              </dd>
                            </div>
                          )}
                          {member.phone && (
                            <div className="flex items-center gap-2" onClick={(event) => event.stopPropagation()}>
                              <Icon className="size-3.5 shrink-0 text-[#8b9890]" name="user" />
                              <dd className="truncate">
                                <a className="font-medium text-[#354f45] hover:underline" href={`tel:${member.phone}`}>{member.phone}</a>
                              </dd>
                            </div>
                          )}
                        </dl>
                      </div>

                      <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[#e7ece3] pt-3">
                        <span className="text-[11px] font-semibold text-[#526c5d] group-hover:text-[#17392f]">View profile →</span>
                        {isAdmin && (
                          <div className="flex items-center gap-1.5" onClick={(event) => event.stopPropagation()}>
                            <Link
                              aria-label={`Edit ${member.name}`}
                              className="inline-flex min-h-9 items-center rounded-md border border-[#cbd4cb] bg-white px-3 py-1.5 text-xs font-semibold text-[#245444] transition hover:bg-[#eff2e9] sm:min-h-0 sm:px-2.5 sm:py-1 sm:text-[11px]"
                              to={`/faculty/edit/${member._id}`}
                            >
                              Edit
                            </Link>
                            <button
                              aria-label={`Delete ${member.name}`}
                              className="inline-flex min-h-9 items-center rounded-md border border-[#d5a899] bg-white px-3 py-1.5 text-xs font-semibold text-[#8b3c2a] transition hover:bg-[#fbefea] sm:min-h-0 sm:px-2.5 sm:py-1 sm:text-[11px]"
                              onClick={() => setDeleteTarget(member)}
                              type="button"
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

        {deleteTarget && (
          <ConfirmDialog
            busy={deleting}
            confirmLabel="Delete"
            message={`“${deleteTarget.name}” (${deleteTarget.facultyCode}) will be permanently removed from the ${deleteTarget.department} directory.`}
            onCancel={() => setDeleteTarget(null)}
            onConfirm={confirmDelete}
            title="Remove faculty member?"
          />
        )}
      </main>
    </WorkspaceLayout>
  );
}
