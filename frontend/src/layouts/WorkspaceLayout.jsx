import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../features/auth/useAuth.js";
import { api } from "../lib/api.js";

export function WorkspaceLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [manageOpen, setManageOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ top: 72, right: 16 });
  const [pendingCount, setPendingCount] = useState(0);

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
  const mobileNavClass = ({ isActive }) => `block min-w-0 rounded-lg px-3 py-2.5 text-[13px] font-semibold leading-5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a75a3b] ${isActive ? "bg-[#17392f] text-white" : "text-[#354f45] hover:bg-[#eff2e9] hover:text-[#17392f]"}`;

  const canManage = user.role === "admin" || user.role === "cr";
  const profileInitial = user.name?.trim().charAt(0).toLocaleUpperCase() || "?";

  useEffect(() => {
    if (!canManage) return undefined;
    let active = true;
    const refreshPendingCount = () => {
      api("/submissions/pending")
        .then(({ items }) => { if (active) setPendingCount(items.length); })
        .catch(() => {});
    };
    refreshPendingCount();
    const interval = window.setInterval(refreshPendingCount, 60 * 1000);
    return () => { active = false; window.clearInterval(interval); };
  }, [canManage]);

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
    <div className="workspace-canvas min-h-screen text-[#17392f]">
      <header className="sticky top-0 z-40 border-b border-[#d8ddd5]/80 bg-[#fbfbf8]/90 shadow-[0_4px_18px_-16px_rgba(23,57,47,0.6)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-8 sm:py-4">
          <Link className="flex items-center gap-3" to="/" aria-label="Suchi dashboard">
            <span className="font-bengali text-[29px] font-bold leading-none tracking-tight text-[#17392f]">সূচি</span>
            <span aria-hidden="true" className="flex flex-col gap-[3px] pt-1"><i className="h-[2px] w-4 rounded-full bg-[#a75a3b]"/><i className="h-[2px] w-3 rounded-full bg-[#17392f]"/><i className="h-[2px] w-2 rounded-full bg-[#17392f]"/></span>
          </Link>
          <div className="ml-auto flex items-center gap-2 lg:hidden">
            <button aria-label={`${mobileMenuOpen ? "Close" : "Open"} navigation menu${pendingCount > 0 ? `, ${pendingCount} pending submissions` : ""}`} aria-expanded={mobileMenuOpen} aria-controls="mobile-navigation" className="relative grid size-10 place-items-center rounded-lg border border-[#cbd4cb] bg-white text-[#17392f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a75a3b]" type="button" onClick={() => setMobileMenuOpen((open) => !open)}>
              {mobileMenuOpen ? <svg aria-hidden="true" fill="none" height="20" viewBox="0 0 20 20" width="20"><path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8"/></svg> : <svg aria-hidden="true" fill="none" height="20" viewBox="0 0 20 20" width="20"><path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8"/></svg>}
              {canManage && pendingCount > 0 && <span aria-hidden="true" className="absolute -right-1 -top-1 grid min-h-5 min-w-5 place-items-center rounded-full border-2 border-[#fbfbf8] bg-[#b6422d] px-1 text-[10px] font-extrabold leading-none text-white">{pendingCount > 9 ? "9+" : pendingCount}</span>}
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
                <button aria-expanded={manageOpen} aria-haspopup="true" className={`flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold hover:bg-[#eff2e9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a75a3b] ${manageOpen ? "bg-[#eff2e9] text-[#17392f]" : "text-[#354f45]"}`} onClick={(event) => { positionMenu(event, 224, user.role === "admin" ? 380 : 270); setManageOpen((open) => !open); setProfileOpen(false); }} type="button">
                  {user.role === "admin" ? "Admin" : "Class Rep"}{pendingCount > 0 && <span className="grid min-h-5 min-w-5 place-items-center rounded-full bg-[#b6422d] px-1 text-[10px] font-extrabold leading-none text-white">{pendingCount > 9 ? "9+" : pendingCount}</span>} <svg aria-hidden="true" className={`transition-transform ${manageOpen ? "rotate-180" : ""}`} fill="none" height="12" viewBox="0 0 12 12" width="12"><path d="m2.5 4.5 3.5 3 3.5-3" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5"/></svg>
                </button>
                {manageOpen && <div className="fixed z-[100] w-56 rounded-xl border border-[#d8ddd5] bg-[#fbfbf8] p-2 shadow-xl" style={menuPosition}>
                  <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-[#63756d]">Create new</p>
                  <NavLink onClick={closeManageMenu} className={({ isActive }) => `block rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-[#eff2e9] ${isActive ? "bg-[#eff2e9] text-[#17392f]" : "text-[#354f45]"}`} to="/routines/create">Class routine</NavLink>
                  <NavLink onClick={closeManageMenu} className={({ isActive }) => `block rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-[#eff2e9] ${isActive ? "bg-[#eff2e9] text-[#17392f]" : "text-[#354f45]"}`} to="/exams/create">Exam schedule</NavLink>
                  <NavLink onClick={closeManageMenu} className={({ isActive }) => `block rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-[#eff2e9] ${isActive ? "bg-[#eff2e9] text-[#17392f]" : "text-[#354f45]"}`} to="/notices/create">Notice</NavLink>
                  {user.role === "admin" && <NavLink onClick={closeManageMenu} className={({ isActive }) => `block rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-[#eff2e9] ${isActive ? "bg-[#eff2e9] text-[#17392f]" : "text-[#354f45]"}`} to="/faculty/create">Faculty member</NavLink>}
                  <NavLink onClick={closeManageMenu} className={({ isActive }) => `flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-[#eff2e9] ${isActive ? "bg-[#eff2e9] text-[#17392f]" : "text-[#354f45]"}`} to="/submissions/review"><span>Review submissions</span>{pendingCount > 0 && <span className="rounded-full bg-[#b6422d] px-2 py-0.5 text-[10px] font-bold text-white">{pendingCount > 9 ? "9+" : pendingCount}</span>}</NavLink>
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
        {mobileMenuOpen && <nav id="mobile-navigation" className="border-t border-[#e3e6df] bg-[#fbfbf8] px-4 py-3 lg:hidden" aria-label="Mobile navigation">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-1.5 sm:grid-cols-3">
            <NavLink onClick={() => setMobileMenuOpen(false)} className={mobileNavClass} end to="/">Home</NavLink>
            <NavLink onClick={() => setMobileMenuOpen(false)} className={mobileNavClass} to="/routines">Classes</NavLink>
            <NavLink onClick={() => setMobileMenuOpen(false)} className={mobileNavClass} to="/exams">Exams</NavLink>
            <NavLink onClick={() => setMobileMenuOpen(false)} className={mobileNavClass} to="/notices">Notices</NavLink>
            <NavLink onClick={() => setMobileMenuOpen(false)} className={mobileNavClass} to="/events">Events</NavLink>
            <NavLink onClick={() => setMobileMenuOpen(false)} className={mobileNavClass} to="/faculty">Faculty</NavLink>
            {canManage && <>
              <NavLink onClick={() => setMobileMenuOpen(false)} className={mobileNavClass} to="/routines/create">Create class</NavLink>
              <NavLink onClick={() => setMobileMenuOpen(false)} className={mobileNavClass} to="/exams/create">Create exam</NavLink>
              <NavLink onClick={() => setMobileMenuOpen(false)} className={mobileNavClass} to="/notices/create">Create notice</NavLink>
              {user.role === "admin" && <NavLink onClick={() => setMobileMenuOpen(false)} className={mobileNavClass} to="/faculty/create">Add faculty</NavLink>}
              <NavLink onClick={() => setMobileMenuOpen(false)} className={mobileNavClass} to="/submissions/review">Review submissions{pendingCount > 0 ? ` (${pendingCount})` : ""}</NavLink>
              <NavLink onClick={() => setMobileMenuOpen(false)} className={mobileNavClass} to="/notifications">Telegram delivery</NavLink>
              {user.role === "admin" && <NavLink onClick={() => setMobileMenuOpen(false)} className={mobileNavClass} to="/users">Manage users</NavLink>}
            </>}
            <NavLink onClick={() => setMobileMenuOpen(false)} className={mobileNavClass} to="/account">Account</NavLink>
            <NavLink onClick={() => setMobileMenuOpen(false)} className={mobileNavClass} to="/submissions/mine">My contributions</NavLink>
            <NavLink onClick={() => setMobileMenuOpen(false)} className={mobileNavClass} to="/telegram-invite">Telegram channel</NavLink>
            <button className="rounded-lg px-3 py-2 text-left text-sm font-semibold text-[#8b3c2a] hover:bg-[#fbefea]" type="button" onClick={() => { setMobileMenuOpen(false); handleLogout(); }}>Sign out</button>
          </div>
        </nav>}
      </header>
      {error && <p className="mx-auto max-w-7xl px-5 pt-4 text-sm text-red-700 sm:px-8" role="alert">{error}</p>}
      {children}
      <footer className="mx-auto mt-12 max-w-7xl px-4 pb-7 sm:px-8">
        <div className="flex flex-col gap-3 border-t border-[#d8ddd5]/80 pt-5 text-xs text-[#63756d] sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Suchi <span aria-hidden="true" className="px-1.5 text-[#a75a3b]">·</span> Made for better class communication</p>
          <Link className="w-fit font-semibold text-[#245444] underline decoration-[#a8b9ac] underline-offset-4 transition hover:text-[#a75a3b] hover:decoration-[#a75a3b]" to="/the-people-behind-suchi">The people behind Suchi <span aria-hidden="true">↗</span></Link>
        </div>
      </footer>
    </div>
  );
}
