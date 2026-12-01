import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ConfirmDialog } from "../../components/ConfirmDialog.jsx";
import { Icon } from "../../components/form/FormKit.jsx";
import { WorkspaceLayout } from "../../layouts/WorkspaceLayout.jsx";
import { api } from "../../lib/api.js";
import { useAuth } from "../auth/useAuth.js";
import { DEPARTMENT_NAMES } from "./faculty.constants.js";
import { FacultyAvatar } from "./FacultyPage.jsx";

export function FacultyDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user.role === "admin";
  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    api(`/faculty/${id}`)
      .then(({ item }) => { if (active) setMember(item); })
      .catch((loadError) => { if (active) setError(loadError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  async function deleteMember() {
    if (!member) return;
    setDeleting(true);
    setError("");
    try {
      await api(`/faculty/${member._id}`, { method: "DELETE" });
      navigate("/faculty", { replace: true });
    } catch (deleteError) {
      setError(deleteError.message);
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  return (
    <WorkspaceLayout>
      <main className="mx-auto max-w-4xl px-5 py-6 sm:px-8 sm:py-8">
        <Link
          className="group inline-flex items-center gap-1.5 rounded-full border border-[#e1e6dc] bg-white px-3.5 py-2 text-xs font-semibold text-[#245444] shadow-sm transition hover:border-[#17392f] hover:bg-[#17392f] hover:text-white focus:outline-none focus:ring-2 focus:ring-[#a75a3b] focus:ring-offset-2"
          to={member?.department ? `/faculty?department=${member.department}` : "/faculty"}
        >
          <Icon className="size-3.5 transition-transform group-hover:-translate-x-0.5" name="back" />
          Back to faculty directory
        </Link>
        {loading ? (
          <p className="py-12 text-sm text-[#63756d]" role="status">Loading faculty profile...</p>
        ) : error && !member ? (
          <p className="mt-6 rounded-xl border border-[#e4b7aa] bg-[#fbefea] px-4 py-3 text-sm text-[#8b3c2a]" role="alert">{error}</p>
        ) : member && (
          <>
            <header className="workspace-panel mt-5 flex flex-col items-start justify-between gap-4 rounded-[22px] p-5 sm:flex-row sm:p-7">
              <div className="flex min-w-0 flex-col items-start gap-4 sm:flex-row sm:gap-5">
                <FacultyAvatar item={member} size="lg" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-[#17392f] px-2.5 py-1 font-mono text-xs font-bold text-[#d6ef79]">{member.facultyCode}</span>
                    <span className="rounded-full bg-[#eef7cc] px-2.5 py-1 text-xs font-bold text-[#3f5a1d]">{member.department}</span>
                    {member.isDepartmentHead && (
                      <span className="rounded-full bg-[#f6e6dd] px-2.5 py-1 text-xs font-bold text-[#a75a3b]">Department Head</span>
                    )}
                  </div>
                  <h1 className="mt-2.5 font-display text-2xl font-bold tracking-[-0.03em] text-[#17392f] sm:text-3xl">{member.name}</h1>
                  <p className="mt-1 text-sm font-semibold text-[#526c3d]">
                    {member.designation} · {DEPARTMENT_NAMES[member.department] ?? member.department}
                  </p>
                </div>
              </div>

              {isAdmin && (
                <div className="flex w-full shrink-0 gap-2 sm:w-auto">
                  <Link className="inline-flex min-h-10 flex-1 items-center justify-center rounded-lg border border-[#cbd4cb] bg-white px-3.5 py-2 text-sm font-semibold leading-none text-[#245444] hover:bg-[#eff2e9] sm:min-h-9 sm:flex-none" to={`/faculty/edit/${member._id}`}>Edit</Link>
                  <button className="inline-flex min-h-10 flex-1 items-center justify-center rounded-lg border border-[#d5a899] bg-white px-3.5 py-2 text-sm font-semibold leading-none text-[#8b3c2a] hover:bg-[#fbefea] disabled:opacity-60 sm:min-h-9 sm:flex-none" disabled={deleting} onClick={() => setConfirmDelete(true)} type="button">Delete</button>
                </div>
              )}
            </header>

            {error && <p className="mt-4 text-sm text-red-700" role="alert">{error}</p>}

            <section className="workspace-panel mt-4 rounded-[22px] p-5 sm:p-7" aria-label="Faculty contact and academic details">
              <h2 className="font-display text-lg font-semibold">Contact & academic details</h2>
              <dl className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-[#63756d]">Faculty ID / Short code</dt>
                  <dd className="mt-1 font-mono text-sm font-semibold text-[#17392f]">{member.facultyCode}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-[#63756d]">Department</dt>
                  <dd className="mt-1 text-sm text-[#17392f]">{member.department} — {DEPARTMENT_NAMES[member.department] ?? member.department}</dd>
                </div>
                {member.email && (
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-[#63756d]">Email</dt>
                    <dd className="mt-1 break-all text-sm"><a className="font-semibold text-[#245444] underline underline-offset-4" href={`mailto:${member.email}`}>{member.email}</a></dd>
                  </div>
                )}
                {member.phone && (
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-[#63756d]">Phone</dt>
                    <dd className="mt-1 text-sm"><a className="font-semibold text-[#245444] underline underline-offset-4" href={`tel:${member.phone}`}>{member.phone}</a></dd>
                  </div>
                )}
                {member.officeRoom && (
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-[#63756d]">Office room</dt>
                    <dd className="mt-1 text-sm text-[#17392f]">{member.officeRoom}</dd>
                  </div>
                )}
                {member.officeHours && (
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-[#63756d]">Office hours</dt>
                    <dd className="mt-1 text-sm text-[#17392f]">{member.officeHours}</dd>
                  </div>
                )}
                {member.specialization && (
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-[#63756d]">Specialization & courses</dt>
                    <dd className="mt-1 whitespace-pre-line text-sm leading-6 text-[#17392f]">{member.specialization}</dd>
                  </div>
                )}
                {member.profileUrl && (
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-[#63756d]">Academic profile / website</dt>
                    <dd className="mt-1 break-all text-sm">
                      <a className="font-semibold text-[#245444] underline underline-offset-4" href={member.profileUrl} rel="noreferrer" target="_blank">{member.profileUrl}</a>
                    </dd>
                  </div>
                )}
                {member.bio && (
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-[#63756d]">Bio / Additional notes</dt>
                    <dd className="mt-1 whitespace-pre-line text-sm leading-6 text-[#354f45]">{member.bio}</dd>
                  </div>
                )}
              </dl>
            </section>
          </>
        )}

        {confirmDelete && member && (
          <ConfirmDialog
            busy={deleting}
            confirmLabel="Delete"
            message={`“${member.name}” (${member.facultyCode}) will be permanently removed from the directory.`}
            onCancel={() => setConfirmDelete(false)}
            onConfirm={deleteMember}
            title="Remove faculty member?"
          />
        )}
      </main>
    </WorkspaceLayout>
  );
}
