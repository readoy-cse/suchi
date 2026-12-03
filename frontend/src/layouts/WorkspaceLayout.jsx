import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../features/auth/useAuth.js";
import { api } from "../lib/api.js";

const emptyMemberSummary = { hasCohort: false, cohort: null, totalCount: 0, newCount: 0, latestNewStudents: [] };

export function WorkspaceLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState("");
  const [manageOpen, setManageOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ top: 72, right: 16 });
  const [pendingCount, setPendingCount] = useState(0);
  const [memberSummary, setMemberSummary] = useState(emptyMemberSummary);
  const [dismissedPopupKey, setDismissedPopupKey] = useState(() => window.sessionStorage.getItem("suchi_dismissed_members_key") ?? "");

  async function handleLogout() {
    setError("");
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (logoutError) {
      setError(logoutError.message);
    }
  }

  const navClass = ({ isActive }) => `shrink-0 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a75a3b] ${isActive ? "bg-[#17392f] text-white" : "text-[#354f45] hover:bg-[#eff2e9] hover:text-[#17392f]"}`;
  const sidebarLinkClass = ({ isActive }) => `flex min-h-10 items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a75a3b] ${isActive ? "bg-[#17392f] font-semibold text-white" : "text-[#354f45] hover:bg-[#eff2e9] hover:text-[#17392f]"}`;

  const canManage = user.role === "admin" || user.role === "cr";
  const profileInitial = user.name?.trim().charAt(0).toLocaleUpperCase() || "?";

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!canManage) return undefined;
    let active = true;
    const refreshCounts = () => {
      api("/submissions/pending")
        .then(({ items }) => { if (active) setPendingCount(items.length); })
        .catch(() => {});
      api("/members/summary")
        .then((summary) => { if (active) setMemberSummary(summary); })
        .catch(() => {});
    };
    const handleMembersViewed = () => {
      refreshCounts();
    };
    refreshCounts();
    const interval = window.setInterval(refreshCounts, 60 * 1000);
    window.addEventListener("suchi:members-viewed", handleMembersViewed);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("suchi:members-viewed", handleMembersViewed);
    };
  }, [canManage]);

  const newMemberCount = user.role === "cr" ? memberSummary.newCount : 0;
  const pendingCrCount = user.role === "admin" ? (memberSummary.pendingCrCount ?? 0) : 0;
  const membersBadgeCount = newMemberCount || pendingCrCount;
  const totalBadgeCount = pendingCount + membersBadgeCount;
  const popupKey = `${memberSummary.newCount}:${memberSummary.latestNewStudents[0]?.id ?? ""}`;
  const showMemberPopup = user.role === "cr" && memberSummary.newCount > 0 && location.pathname !== "/members" && dismissedPopupKey !== popupKey;

  function dismissMemberPopup() {
    window.sessionStorage.setItem("suchi_dismissed_members_key", popupKey);
    setDismissedPopupKey(popupKey);
  }

  function closeManageMenu() { setManageOpen(false); }

  function positionMenu(event, width, height) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const rightEdge = Math.max(12, Math.min(window.innerWidth - 12, bounds.right));
    setMenuPosition({
      top: Math.max(12, Math.min(bounds.bottom + 8, window.innerHeight - height - 12)),
      right: Math.max(12, Math.min(window.innerWidth - width - 12, window.innerWidth - rightEdge)),
    });
  }

  return (
    <div className="workspace-canvas min-h-screen overflow-x-clip text-[#17392f]">
      <header className="sticky top-0 z-40 border-b border-[#d8ddd5]/80 bg-[#fbfbf8]/90 shadow-[0_4px_18px_-16px_rgba(23,57,47,0.6)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-8 sm:py-4">
          <Link className="flex items-center gap-3" to="/" aria-label="Suchi dashboard">
            <span className="font-bengali text-[29px] font-bold leading-none tracking-tight text-[#17392f]">সূচি</span>
            <span aria-hidden="true" className="flex flex-col gap-[3px] pt-1"><i className="h-[2px] w-4 rounded-full bg-[#a75a3b]"/><i className="h-[2px] w-3 rounded-full bg-[#17392f]"/><i className="h-[2px] w-2 rounded-full bg-[#17392f]"/></span>
          </Link>
          <div className="ml-auto flex items-center gap-2 lg:hidden">
            <button aria-label={`${mobileMenuOpen ? "Close" : "Open"} navigation menu${totalBadgeCount > 0 ? `, ${totalBadgeCount} items needing attention` : ""}`} aria-expanded={mobileMenuOpen} aria-controls="mobile-navigation" className="relative grid size-10 place-items-center rounded-lg border border-[#cbd4cb] bg-white text-[#17392f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a75a3b]" type="button" onClick={() => setMobileMenuOpen((open) => !open)}>
              {mobileMenuOpen ? <svg aria-hidden="true" fill="none" height="20" viewBox="0 0 20 20" width="20"><path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8"/></svg> : <svg aria-hidden="true" fill="none" height="20" viewBox="0 0 20 20" width="20"><path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8"/></svg>}
              {canManage && totalBadgeCount > 0 && <span aria-hidden="true" className="absolute -right-1 -top-1 grid min-h-5 min-w-5 place-items-center rounded-full border-2 border-[#fbfbf8] bg-[#b6422d] px-1 text-[10px] font-extrabold leading-none text-white">{totalBadgeCount > 9 ? "9+" : totalBadgeCount}</span>}
            </button>
            <Link aria-label={`${user.name}'s profile`} className="grid size-10 place-items-center rounded-full border border-[#cbd4cb] bg-white text-sm font-bold text-[#17392f] hover:bg-[#eff2e9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a75a3b]" to="/account">
              {profileInitial}
            </Link>
          </div>
          <nav className="ml-auto hidden items-center justify-end gap-1 lg:flex" aria-label="Main navigation">
            <NavLink className={navClass} end to="/">Home</NavLink>
            <NavLink className={navClass} to="/routines">Classes</NavLink>
            <NavLink className={navClass} to="/exams">Exams</NavLink>
            <NavLink className={navClass} to="/notices">Notices</NavLink>
            <NavLink className={navClass} to="/events">Events</NavLink>
            <NavLink className={navClass} to="/faculty">Faculty</NavLink>
            {canManage && (
              <>
                <button aria-expanded={manageOpen} aria-haspopup="true" className={`flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold hover:bg-[#eff2e9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a75a3b] ${manageOpen ? "bg-[#eff2e9] text-[#17392f]" : "text-[#354f45]"}`} onClick={(event) => { positionMenu(event, 232, user.role === "admin" ? 425 : 320); setManageOpen((open) => !open); setProfileOpen(false); }} type="button">
                  {user.role === "admin" ? "Admin" : "CR"}{totalBadgeCount > 0 && <span className="grid min-h-5 min-w-5 place-items-center rounded-full bg-[#b6422d] px-1 text-[10px] font-extrabold leading-none text-white">{totalBadgeCount > 9 ? "9+" : totalBadgeCount}</span>} <svg aria-hidden="true" className={`transition-transform ${manageOpen ? "rotate-180" : ""}`} fill="none" height="12" viewBox="0 0 12 12" width="12"><path d="m2.5 4.5 3.5 3 3.5-3" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5"/></svg>
                </button>
                {manageOpen && <div className="fixed z-[100] w-58 rounded-xl border border-[#d8ddd5] bg-[#fbfbf8] p-2 shadow-xl" style={menuPosition}>
                  <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-[#63756d]">Create new</p>
                  <NavLink onClick={closeManageMenu} className={({ isActive }) => `block rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-[#eff2e9] ${isActive ? "bg-[#eff2e9] text-[#17392f]" : "text-[#354f45]"}`} to="/routines/create">Class routine</NavLink>
                  <NavLink onClick={closeManageMenu} className={({ isActive }) => `block rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-[#eff2e9] ${isActive ? "bg-[#eff2e9] text-[#17392f]" : "text-[#354f45]"}`} to="/exams/create">Exam schedule</NavLink>
                  <NavLink onClick={closeManageMenu} className={({ isActive }) => `block rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-[#eff2e9] ${isActive ? "bg-[#eff2e9] text-[#17392f]" : "text-[#354f45]"}`} to="/notices/create">Notice</NavLink>
                  {user.role === "admin" && <NavLink onClick={closeManageMenu} className={({ isActive }) => `block rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-[#eff2e9] ${isActive ? "bg-[#eff2e9] text-[#17392f]" : "text-[#354f45]"}`} to="/faculty/create">Faculty member</NavLink>}
                  <NavLink onClick={closeManageMenu} className={({ isActive }) => `flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-[#eff2e9] ${isActive ? "bg-[#eff2e9] text-[#17392f]" : "text-[#354f45]"}`} to="/submissions/review"><span>Review submissions</span>{pendingCount > 0 && <span className="rounded-full bg-[#b6422d] px-2 py-0.5 text-[10px] font-bold text-white">{pendingCount > 9 ? "9+" : pendingCount}</span>}</NavLink>
                  <NavLink onClick={closeManageMenu} className={({ isActive }) => `flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-[#eff2e9] ${isActive ? "bg-[#eff2e9] text-[#17392f]" : "text-[#354f45]"}`} to="/members">
                    <span>Members</span>
                    {membersBadgeCount > 0 ? <span className="rounded-full bg-[#b6422d] px-2 py-0.5 text-[10px] font-bold text-white">{newMemberCount > 0 ? `+${newMemberCount > 9 ? "9+" : newMemberCount}` : `${pendingCrCount > 9 ? "9+" : pendingCrCount} CR`}</span> : <span className="text-[11px] font-semibold text-[#63756d]">{memberSummary.totalCount}</span>}
                  </NavLink>
                  <NavLink onClick={closeManageMenu} className={({ isActive }) => `block rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-[#eff2e9] ${isActive ? "bg-[#eff2e9] text-[#17392f]" : "text-[#354f45]"}`} to="/notifications">Telegram delivery</NavLink>
                  {user.role === "admin" && <NavLink onClick={closeManageMenu} className={({ isActive }) => `mt-2 block border-t border-[#e3e6df] px-3 py-3 text-sm font-semibold hover:bg-[#eff2e9] ${isActive ? "text-[#17392f]" : "text-[#354f45]"}`} to="/users">Manage users</NavLink>}
                </div>}
              </>
            )}
            <button aria-label={`Open ${user.name}'s profile menu`} aria-expanded={profileOpen} aria-haspopup="true" className="relative grid size-10 shrink-0 place-items-center rounded-full border border-[#cbd4cb] bg-white text-sm font-bold text-[#17392f] hover:bg-[#eff2e9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a75a3b]" type="button" onClick={(event) => { positionMenu(event, 240, 200); setProfileOpen((open) => !open); setManageOpen(false); }}>
              {profileInitial}
            </button>
            {profileOpen && <div className="fixed z-[100] w-60 rounded-xl border border-[#d8ddd5] bg-[#fbfbf8] p-2 shadow-xl" style={menuPosition}>
              <div className="border-b border-[#e3e6df] px-3 py-2"><p className="truncate text-sm font-semibold">{user.name}</p><p className="truncate text-xs text-[#63756d]">{user.email}</p></div>
              <Link className="block rounded-lg px-3 py-2.5 text-sm font-medium text-[#354f45] hover:bg-[#eff2e9]" onClick={() => setProfileOpen(false)} to="/account">Account & password</Link>
              <Link className="block rounded-lg px-3 py-2.5 text-sm font-medium text-[#354f45] hover:bg-[#eff2e9]" onClick={() => setProfileOpen(false)} to="/submissions/mine">My contributions</Link>
              <Link className="block rounded-lg px-3 py-2.5 text-sm font-medium text-[#245444] hover:bg-[#eff2e9]" onClick={() => setProfileOpen(false)} to="/telegram-invite">Telegram channel</Link>
              <button className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-[#8b3c2a] hover:bg-[#fbefea]" type="button" onClick={() => { setProfileOpen(false); handleLogout(); }}>Sign out</button>
            </div>}
          </nav>
        </div>
      </header>
      {mobileMenuOpen && (
        <>
          <div aria-hidden="true" className="fixed inset-0 z-[90] bg-[#10271f]/40 backdrop-blur-[2px] lg:hidden" onClick={() => setMobileMenuOpen(false)} />
          <aside aria-label="Mobile navigation" className="fixed inset-y-0 right-0 z-[100] flex w-72 max-w-[84vw] flex-col border-l border-[#d8ddd5] bg-[#fbfbf8] shadow-2xl lg:hidden" id="mobile-navigation">
            <div className="flex items-center justify-between border-b border-[#e3e6df] px-4 py-3.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#17392f] text-xs font-bold text-[#d6ef79]">{profileInitial}</span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#17392f]">{user.name}</p>
                  <p className="truncate text-[11px] text-[#63756d]">{user.role.toUpperCase()}</p>
                </div>
              </div>
              <button aria-label="Close navigation menu" className="grid size-9 shrink-0 place-items-center rounded-lg text-[#354f45] hover:bg-[#eff2e9] hover:text-[#17392f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a75a3b]" onClick={() => setMobileMenuOpen(false)} type="button">
                <svg aria-hidden="true" fill="none" height="18" viewBox="0 0 20 20" width="18"><path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" /></svg>
              </button>
            </div>

            <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Sidebar links">
              <div>
                <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#a75a3b]">Menu</p>
                <div className="space-y-0.5">
                  <NavLink onClick={() => setMobileMenuOpen(false)} className={sidebarLinkClass} end to="/">Home</NavLink>
                  <NavLink onClick={() => setMobileMenuOpen(false)} className={sidebarLinkClass} to="/routines">Classes</NavLink>
                  <NavLink onClick={() => setMobileMenuOpen(false)} className={sidebarLinkClass} to="/exams">Exams</NavLink>
                  <NavLink onClick={() => setMobileMenuOpen(false)} className={sidebarLinkClass} to="/notices">Notices</NavLink>
                  <NavLink onClick={() => setMobileMenuOpen(false)} className={sidebarLinkClass} to="/events">Events</NavLink>
                  <NavLink onClick={() => setMobileMenuOpen(false)} className={sidebarLinkClass} to="/faculty">Faculty</NavLink>
                </div>
              </div>

              {canManage && (
                <div className="border-t border-[#e7eae4] pt-4">
                  <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#a75a3b]">{user.role === "admin" ? "Admin" : "CR"}</p>
                  <div className="space-y-0.5">
                    <NavLink onClick={() => setMobileMenuOpen(false)} className={sidebarLinkClass} to="/routines/create">Create class routine</NavLink>
                    <NavLink onClick={() => setMobileMenuOpen(false)} className={sidebarLinkClass} to="/exams/create">Create exam schedule</NavLink>
                    <NavLink onClick={() => setMobileMenuOpen(false)} className={sidebarLinkClass} to="/notices/create">Create notice</NavLink>
                    {user.role === "admin" && <NavLink onClick={() => setMobileMenuOpen(false)} className={sidebarLinkClass} to="/faculty/create">Add faculty member</NavLink>}
                    <NavLink onClick={() => setMobileMenuOpen(false)} className={sidebarLinkClass} to="/submissions/review">
                      <span>Review submissions</span>
                      {pendingCount > 0 && <span className="rounded-full bg-[#b6422d] px-2 py-0.5 text-[10px] font-bold leading-none text-white">{pendingCount > 9 ? "9+" : pendingCount}</span>}
                    </NavLink>
                    <NavLink onClick={() => setMobileMenuOpen(false)} className={sidebarLinkClass} to="/members">
                      <span>Members</span>
                      {membersBadgeCount > 0 ? <span className="rounded-full bg-[#b6422d] px-2 py-0.5 text-[10px] font-bold leading-none text-white">{newMemberCount > 0 ? `+${newMemberCount > 9 ? "9+" : newMemberCount}` : `${pendingCrCount > 9 ? "9+" : pendingCrCount} CR`}</span> : <span className="text-[11px] font-semibold opacity-70">{memberSummary.totalCount}</span>}
                    </NavLink>
                    <NavLink onClick={() => setMobileMenuOpen(false)} className={sidebarLinkClass} to="/notifications">Telegram delivery</NavLink>
                    {user.role === "admin" && <NavLink onClick={() => setMobileMenuOpen(false)} className={sidebarLinkClass} to="/users">Manage users</NavLink>}
                  </div>
                </div>
              )}

              <div className="border-t border-[#e7eae4] pt-4">
                <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#a75a3b]">Account</p>
                <div className="space-y-0.5">
                  <NavLink onClick={() => setMobileMenuOpen(false)} className={sidebarLinkClass} to="/account">Account & password</NavLink>
                  <NavLink onClick={() => setMobileMenuOpen(false)} className={sidebarLinkClass} to="/submissions/mine">My contributions</NavLink>
                  <NavLink onClick={() => setMobileMenuOpen(false)} className={sidebarLinkClass} to="/telegram-invite">Telegram channel</NavLink>
                </div>
              </div>
            </nav>

            <div className="border-t border-[#e3e6df] p-3">
              <button className="flex min-h-10 w-full items-center justify-center rounded-xl border border-[#e8c6ba] bg-[#fbefea] px-4 py-2 text-sm font-semibold text-[#8b3c2a] transition hover:bg-[#f7dfd6]" type="button" onClick={() => { setMobileMenuOpen(false); handleLogout(); }}>Sign out</button>
            </div>
          </aside>
        </>
      )}
      {error && <p className="mx-auto max-w-7xl px-5 pt-4 text-sm text-red-700 sm:px-8" role="alert">{error}</p>}
      {children}
      {showMemberPopup && (
        <aside aria-label="New student registration notice" className="fixed bottom-4 right-4 z-50 w-[min(23rem,calc(100vw-2rem))] rounded-[20px] border border-[#17392f]/15 bg-[#fbfbf8] p-4 shadow-[0_24px_60px_-20px_rgba(23,57,47,0.55)]" role="status">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef7cc] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#3f5a1d]">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-[#526c3d]" />
                CR Tools · Members
              </span>
              <h2 className="mt-2 font-display text-base font-bold text-[#17392f]">
                {memberSummary.newCount} new {memberSummary.newCount === 1 ? "student" : "students"} signed in
              </h2>
            </div>
            <button aria-label="Dismiss new student notice" className="grid size-8 shrink-0 place-items-center rounded-lg text-[#63756d] hover:bg-[#eff2e9] hover:text-[#17392f]" onClick={dismissMemberPopup} type="button">
              <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 20 20" width="16"><path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" /></svg>
            </button>
          </div>
          {memberSummary.cohort && (
            <p className="mt-1 text-xs text-[#63756d]">
              {memberSummary.cohort.department} · Batch {memberSummary.cohort.batch} · Sec {memberSummary.cohort.section}
            </p>
          )}
          {memberSummary.latestNewStudents.length > 0 && (
            <ul className="mt-2.5 space-y-1 rounded-xl bg-[#f4f6f0] px-3 py-2 text-xs text-[#17392f]">
              {memberSummary.latestNewStudents.map((student) => (
                <li className="flex items-center justify-between gap-2" key={student.id}>
                  <span className="truncate font-semibold">{student.name}</span>
                  {student.studentId && <span className="shrink-0 font-mono text-[11px] text-[#526c3d]">{student.studentId}</span>}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#63756d]">{memberSummary.totalCount} total listed</span>
            <div className="flex gap-2">
              <button className="rounded-lg border border-[#cbd4cb] px-3 py-1.5 text-xs font-semibold text-[#354f45] hover:bg-[#eff2e9]" onClick={dismissMemberPopup} type="button">Dismiss</button>
              <Link className="rounded-lg bg-[#17392f] px-3.5 py-1.5 text-xs font-bold text-[#d6ef79] hover:bg-[#245444]" to="/members">View Members</Link>
            </div>
          </div>
        </aside>
      )}
      <footer className="mx-auto mt-12 max-w-7xl px-4 pb-7 sm:px-8">
        <div className="flex flex-col gap-3 border-t border-[#d8ddd5]/80 pt-5 text-xs text-[#63756d] sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Suchi <span aria-hidden="true" className="px-1.5 text-[#a75a3b]">·</span> Made for better class communication</p>
          <Link className="w-fit font-semibold text-[#245444] underline decoration-[#a8b9ac] underline-offset-4 transition hover:text-[#a75a3b] hover:decoration-[#a75a3b]" to="/the-people-behind-suchi">The people behind Suchi <span aria-hidden="true">↗</span></Link>
        </div>
      </footer>
    </div>
  );
}
