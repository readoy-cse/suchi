import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ConfirmDialog } from "../../components/ConfirmDialog.jsx";
import { WorkspaceLayout } from "../../layouts/WorkspaceLayout.jsx";
import { api } from "../../lib/api.js";
import { ACADEMIC_DEPARTMENTS } from "../auth/academic.constants.js";
import { useAuth } from "../auth/useAuth.js";

export function MembersPage() {
  const { user } = useAuth();
  const isAdmin = user.role === "admin";
  const [state, setState] = useState({
    hasCohort: true,
    cohort: null,
    totalCount: 0,
    newCount: 0,
    unseenIds: [],
    members: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [onlyCrRequests, setOnlyCrRequests] = useState(false);
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [batchFilter, setBatchFilter] = useState("");
  const [sectionFilter, setSectionFilter] = useState("");
  const [pendingDecision, setPendingDecision] = useState(null);
  const [savingDecision, setSavingDecision] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const params = new URLSearchParams();
    if (isAdmin) {
      if (departmentFilter) params.set("department", departmentFilter);
      if (batchFilter.trim()) params.set("batch", batchFilter.trim());
      if (sectionFilter.trim()) params.set("section", sectionFilter.trim());
    }
    const queryString = params.toString();

    api(`/members${queryString ? `?${queryString}` : ""}`)
      .then((result) => {
        if (!active) return;
        setState({
          hasCohort: Boolean(result.hasCohort),
          cohort: result.cohort ?? null,
          totalCount: result.totalCount ?? 0,
          newCount: result.newCount ?? 0,
          unseenIds: Array.isArray(result.unseenIds) ? result.unseenIds : [],
          members: Array.isArray(result.members) ? result.members : [],
        });
        window.dispatchEvent(new CustomEvent("suchi:members-viewed"));
      })
      .catch((loadError) => {
        if (active) setError(loadError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [isAdmin, departmentFilter, batchFilter, sectionFilter]);

  async function confirmCrDecision() {
    if (!pendingDecision) return;
    const { member, decision } = pendingDecision;
    setSavingDecision(true);
    setError("");
    setNotice("");
    try {
      await api(`/users/${member.id}/cr-request`, {
        method: "PATCH",
        body: JSON.stringify({ decision }),
      });
      setState((current) => {
        const nextMembers = decision === "approved"
          ? current.members.filter((entry) => entry.id !== member.id)
          : current.members.map((entry) => entry.id === member.id ? { ...entry, crRequestStatus: "rejected" } : entry);
        return {
          ...current,
          totalCount: decision === "approved" ? Math.max(0, current.totalCount - 1) : current.totalCount,
          members: nextMembers,
        };
      });
      setNotice(
        decision === "approved"
          ? `${member.name} has been promoted to Class Representative (CR).`
          : `Cancelled CR request for ${member.name}. They will continue as a regular student.`,
      );
      window.dispatchEvent(new CustomEvent("suchi:members-viewed"));
      setPendingDecision(null);
    } catch (decisionError) {
      setError(decisionError.message);
      setPendingDecision(null);
    } finally {
      setSavingDecision(false);
    }
  }

  const unseenSet = new Set(state.unseenIds);
  const pendingCrCount = state.members.filter((member) => member.crRequestStatus === "pending").length;
  const query = search.trim().toLowerCase();
  const filteredMembers = state.members.filter((member) => {
    if (isAdmin && onlyCrRequests && member.crRequestStatus !== "pending") return false;
    if (!query) return true;
    return `${member.name} ${member.studentId} ${member.email}`.toLowerCase().includes(query);
  });
  const activeCount = state.members.filter((member) => member.isActive).length;

  return (
    <WorkspaceLayout>
      <main className="mx-auto max-w-6xl px-5 py-6 sm:px-8 sm:py-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#a75a3b]">{isAdmin ? "Administration · Members" : "CR Tools · Members"}</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-semibold sm:text-4xl">Class members</h1>
            <p className="mt-2 text-sm leading-6 text-[#63756d]">
              {isAdmin
                ? "Registered students across departments, batches, and sections."
                : "Students registered in your department, batch, and section."}
            </p>
          </div>
          {isAdmin ? (
            <Link className="rounded-full border border-[#d9e2d3] bg-white px-3.5 py-2 text-xs font-semibold text-[#245444] shadow-sm transition hover:border-[#17392f] hover:bg-[#17392f] hover:text-white" to="/users">
              Manage all users →
            </Link>
          ) : state.cohort && (
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-[#d9e2d3] bg-white px-3.5 py-2 text-xs font-semibold text-[#17392f] shadow-sm">
              <span>{state.cohort.department}</span>
              <span className="text-[#a75a3b]">·</span>
              <span>Batch {state.cohort.batch}</span>
              <span className="text-[#a75a3b]">·</span>
              <span>Sec {state.cohort.section}</span>
            </div>
          )}
        </div>

        <section className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Member summary">
          <div className="rounded-[18px] bg-[#17392f] px-5 py-4 text-white shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#d6ef79]">Listed students</p>
            <p className="mt-1 font-display text-3xl font-extrabold tracking-[-0.04em]">{loading ? "—" : state.totalCount}</p>
            <p className="mt-0.5 text-xs text-white/65">Total students in {isAdmin ? "current filter" : "your class"}</p>
          </div>
          <div className="rounded-[18px] border border-[#d6e7b3] bg-[#eef7cc] px-5 py-4 text-[#17392f]">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#526c3d]">Newly signed in</p>
            <p className="mt-1 font-display text-3xl font-extrabold tracking-[-0.04em]">{loading ? "—" : state.newCount}</p>
            <p className="mt-0.5 text-xs text-[#526c5d]">New registrations since your last check</p>
          </div>
          <div className="workspace-panel rounded-[18px] px-5 py-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#63756d]">Active accounts</p>
            <p className="mt-1 font-display text-3xl font-extrabold tracking-[-0.04em] text-[#17392f]">{loading ? "—" : activeCount}</p>
            <p className="mt-0.5 text-xs text-[#63756d]">Currently enabled student accounts</p>
          </div>
        </section>

        {error && <p className="mt-5 rounded-xl border border-[#e4b7aa] bg-[#fbefea] px-4 py-3 text-sm text-[#8b3c2a]" role="alert">{error}</p>}
        {notice && <p className="mt-5 rounded-xl border border-[#cbd4cb] bg-[#eff2e9] px-4 py-3 text-sm text-[#245444]" role="status">{notice}</p>}

        {!loading && !state.hasCohort ? (
          <section className="workspace-panel mt-6 rounded-[20px] p-6 sm:p-8">
            <h2 className="font-display text-xl font-semibold text-[#17392f]">Set your department, batch, and section</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-[#63756d]">
              Your CR account does not have a department, batch, and section assigned yet. Add them in your account settings so Suchi can list your classmates here.
            </p>
            <Link className="mt-4 inline-flex rounded-full bg-[#17392f] px-4 py-2.5 text-xs font-bold text-[#d6ef79] transition hover:bg-[#245444]" to="/account">
              Open account settings
            </Link>
          </section>
        ) : (
          <div className="workspace-panel mt-6 overflow-hidden rounded-[20px]">
            <div className="flex flex-col gap-3 bg-[#eaf0e8] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold">Student roster</h2>
                  {!loading && <p className="mt-0.5 text-xs text-[#63756d]">{filteredMembers.length} {filteredMembers.length === 1 ? "student" : "students"} shown</p>}
                </div>
                <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                  {isAdmin && pendingCrCount > 0 && (
                    <button
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${onlyCrRequests ? "border-[#17392f] bg-[#17392f] text-[#d6ef79]" : "border-[#e8d6a6] bg-[#fbf4df] text-[#795c18] hover:bg-[#f7ecc8]"}`}
                      onClick={() => setOnlyCrRequests((active) => !active)}
                      type="button"
                    >
                      CR requests ({pendingCrCount})
                    </button>
                  )}
                  <div className="relative w-full sm:w-64">
                    <label className="sr-only" htmlFor="member-search">Search students</label>
                    <svg aria-hidden="true" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#849189]" fill="none" height="17" viewBox="0 0 24 24" width="17"><circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.7" /><path d="m16 16 4.5 4.5" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7" /></svg>
                    <input
                      className="w-full rounded-lg border border-[#cbd4cb] bg-white py-2 pl-10 pr-3.5 text-sm outline-none focus:border-[#245444] focus:ring-2 focus:ring-[#245444]/20"
                      id="member-search"
                      placeholder="Search name, ID, or email"
                      type="search"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                    />
                  </div>
                </div>
              </div>

              {isAdmin && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <select className="rounded-lg border border-[#cbd4cb] bg-white px-3 py-2 text-xs font-medium text-[#17392f]" aria-label="Filter by department" value={departmentFilter} onChange={(event) => setDepartmentFilter(event.target.value)}>
                    <option value="">All departments</option>
                    {ACADEMIC_DEPARTMENTS.map((dept) => <option key={dept} value={dept}>{dept}</option>)}
                  </select>
                  <input className="rounded-lg border border-[#cbd4cb] bg-white px-3 py-2 text-xs font-medium text-[#17392f]" aria-label="Filter by batch" placeholder="Filter by batch (e.g. 58)" value={batchFilter} onChange={(event) => setBatchFilter(event.target.value)} />
                  <input className="rounded-lg border border-[#cbd4cb] bg-white px-3 py-2 text-xs font-medium text-[#17392f]" aria-label="Filter by section" placeholder="Filter by section (e.g. A)" value={sectionFilter} onChange={(event) => setSectionFilter(event.target.value)} />
                </div>
              )}
            </div>

            {loading ? (
              <p className="p-6 text-sm text-[#63756d]" role="status">Loading class members...</p>
            ) : filteredMembers.length === 0 ? (
              <p className="p-6 text-sm text-[#63756d]">
                {state.members.length === 0 ? "No students have registered in this class yet." : "No students match that search."}
              </p>
            ) : (
              <>
                <ul className="divide-y divide-[#e7eae4] px-3 md:hidden">
                  {filteredMembers.map((member) => {
                    const isNew = unseenSet.has(member.id);
                    return (
                      <li className={`py-3.5 px-2 ${isNew ? "bg-[#f6fae9]" : ""}`} key={member.id}>
                        <div className="flex items-start gap-3">
                          <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#17392f] text-sm font-bold text-[#d6ef79]">
                            {member.name.trim().charAt(0).toUpperCase()}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="truncate text-sm font-semibold text-[#17392f]">{member.name}</p>
                              {isNew && <span className="rounded-full bg-[#d6ef79] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#17392f]">New</span>}
                              {isAdmin && member.crRequestStatus === "pending" && (
                                <span className="rounded-full border border-[#e8d6a6] bg-[#fbf4df] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#795c18]">CR request</span>
                              )}
                            </div>
                            <p className="mt-0.5 font-mono text-xs font-semibold text-[#526c3d]">{member.studentId || "No ID"}</p>
                            <p className="mt-0.5 truncate text-xs text-[#63756d]">{member.email}</p>
                            <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-[#63756d]">
                              <span>Joined {new Date(member.createdAt).toLocaleDateString()}</span>
                              <span className={`rounded-full px-2 py-0.5 font-semibold ${member.isActive ? "bg-[#e9eee4] text-[#245444]" : "bg-[#fbefea] text-[#8b3c2a]"}`}>
                                {member.isActive ? "Active" : "Inactive"}
                              </span>
                            </div>
                            {isAdmin && member.crRequestStatus === "pending" && (
                              <div className="mt-3 flex flex-wrap gap-2">
                                <button
                                  className="min-h-9 rounded-lg bg-[#17392f] px-3 py-1.5 text-xs font-bold text-[#d6ef79] transition hover:bg-[#245444]"
                                  onClick={() => setPendingDecision({ member, decision: "approved" })}
                                  type="button"
                                >
                                  Make CR
                                </button>
                                <button
                                  className="min-h-9 rounded-lg border border-[#d5a899] bg-white px-3 py-1.5 text-xs font-semibold text-[#8b3c2a] transition hover:bg-[#fbefea]"
                                  onClick={() => setPendingDecision({ member, decision: "rejected" })}
                                  type="button"
                                >
                                  Cancel CR request
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead className="border-b border-[#e7eae4] bg-[#f8f9f5] text-[10px] font-bold uppercase tracking-[0.12em] text-[#63756d]">
                      <tr>
                        <th className="px-5 py-3">Student</th>
                        <th className="px-4 py-3">Student ID</th>
                        <th className="px-4 py-3">Email</th>
                        {isAdmin && <th className="px-4 py-3">Cohort</th>}
                        <th className="px-4 py-3">Joined</th>
                        <th className="px-4 py-3">Status</th>
                        {isAdmin && <th className="px-5 py-3 text-right">CR permission</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e7eae4]">
                      {filteredMembers.map((member) => {
                        const isNew = unseenSet.has(member.id);
                        const hasPendingCr = isAdmin && member.crRequestStatus === "pending";
                        return (
                          <tr className={isNew ? "bg-[#f6fae9]" : "hover:bg-[#f7f9f4]"} key={member.id}>
                            <td className="px-5 py-3.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#17392f] text-xs font-bold text-[#d6ef79]">
                                  {member.name.trim().charAt(0).toUpperCase()}
                                </span>
                                <span className="font-semibold text-[#17392f]">{member.name}</span>
                                {isNew && <span className="rounded-full bg-[#d6ef79] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#17392f]">New</span>}
                                {hasPendingCr && (
                                  <span className="rounded-full border border-[#e8d6a6] bg-[#fbf4df] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#795c18]">CR request</span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[#354f45]">{member.studentId || "—"}</td>
                            <td className="px-4 py-3.5 text-xs text-[#63756d]">{member.email}</td>
                            {isAdmin && <td className="px-4 py-3.5 text-xs text-[#63756d]">{[member.department, member.batch && `B-${member.batch}`, member.section && `Sec ${member.section}`].filter(Boolean).join(" · ") || "—"}</td>}
                            <td className="whitespace-nowrap px-4 py-3.5 text-xs text-[#63756d]">{new Date(member.createdAt).toLocaleDateString()}</td>
                            <td className="px-4 py-3.5">
                              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${member.isActive ? "bg-[#e9eee4] text-[#245444]" : "bg-[#fbefea] text-[#8b3c2a]"}`}>
                                {member.isActive ? "Active" : "Inactive"}
                              </span>
                            </td>
                            {isAdmin && (
                              <td className="px-5 py-3.5 text-right">
                                {hasPendingCr ? (
                                  <div className="inline-flex items-center justify-end gap-2 whitespace-nowrap">
                                    <button
                                      className="rounded-lg bg-[#17392f] px-3 py-1.5 text-xs font-bold text-[#d6ef79] transition hover:bg-[#245444]"
                                      onClick={() => setPendingDecision({ member, decision: "approved" })}
                                      type="button"
                                    >
                                      Make CR
                                    </button>
                                    <button
                                      className="rounded-lg border border-[#d5a899] bg-white px-3 py-1.5 text-xs font-semibold text-[#8b3c2a] transition hover:bg-[#fbefea]"
                                      onClick={() => setPendingDecision({ member, decision: "rejected" })}
                                      type="button"
                                    >
                                      Cancel CR request
                                    </button>
                                  </div>
                                ) : (
                                  <Link
                                    className="inline-flex items-center gap-1 rounded-lg border border-[#cbd4cb] bg-white px-3 py-1.5 text-xs font-semibold text-[#245444] shadow-xs transition hover:border-[#17392f] hover:bg-[#17392f] hover:text-white"
                                    to={`/users/${member.id}`}
                                  >
                                    Manage <span aria-hidden="true">→</span>
                                  </Link>
                                )}
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}
        {pendingDecision && (
          <ConfirmDialog
            busy={savingDecision}
            confirmLabel={pendingDecision.decision === "approved" ? "Make CR" : "Cancel CR request"}
            danger={pendingDecision.decision !== "approved"}
            message={
              pendingDecision.decision === "approved"
                ? `Promote ${pendingDecision.member.name} to Class Representative (CR)? They will gain CR permissions for ${pendingDecision.member.department || "their class"}.`
                : `Cancel ${pendingDecision.member.name}'s CR request? They will continue as a regular Student.`
            }
            onCancel={() => setPendingDecision(null)}
            onConfirm={confirmCrDecision}
            title={pendingDecision.decision === "approved" ? "Approve as Class Representative?" : "Cancel CR request?"}
          />
        )}
      </main>
    </WorkspaceLayout>
  );
}
