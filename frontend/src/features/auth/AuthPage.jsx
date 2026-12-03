import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ACADEMIC_DEPARTMENTS } from "./academic.constants.js";
import { useAuth } from "./useAuth.js";

const initialValues = {
  name: "",
  studentId: "",
  department: "",
  batch: "",
  section: "",
  registerAs: "student",
  email: "",
  password: "",
};

export function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState(initialValues);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setShowPassword(false);
    setError("");
  }, [mode]);

  function updateField(event) {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (isRegister) {
        await register({
          name: values.name,
          studentId: values.studentId,
          department: values.department,
          batch: values.batch,
          section: values.section,
          registerAs: values.registerAs,
          email: values.email,
          password: values.password,
        });
        navigate("/telegram-invite", { replace: true, state: { firstSignUp: true } });
        return;
      } else {
        await login({ email: values.email, password: values.password });
        navigate("/", { replace: true });
      }
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="workspace-canvas grid min-h-screen text-[#17392f] md:grid-cols-[minmax(300px,0.82fr)_1.18fr]">
      <aside className="flex flex-col justify-between bg-[#17392f] px-8 py-8 text-[#f4f4ef] sm:px-12 sm:py-12 md:min-h-screen md:px-14 md:py-14">
        <Link className="flex w-fit items-center gap-3" to="/login" aria-label="Suchi home">
          <span className="font-bengali text-3xl font-bold leading-none tracking-tight text-[#f4f4ef]">সূচি</span>
          <span aria-hidden="true" className="flex flex-col gap-[3px] pt-1"><i className="h-[2px] w-4 rounded-full bg-[#d6ef79]"/><i className="h-[2px] w-3 rounded-full bg-white/80"/><i className="h-[2px] w-2 rounded-full bg-white/80"/></span>
        </Link>
        <div className="my-12 max-w-sm">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-[#d6ef79]">Campus, in context</p>
          <h1 className="font-display text-4xl font-semibold leading-tight sm:text-5xl">Light up every update.</h1>
          <p className="mt-5 text-sm leading-6 text-white/65">A thoughtful home for the things happening in your academic world.</p>
        </div>
        <p className="text-xs text-white/55">Built for your class community</p>
      </aside>

      <section className="flex items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-md">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#a75a3b]">{isRegister ? "Create student account" : "Welcome back"}</p>
          <h2 className="mt-3 font-display text-3xl font-semibold">{isRegister ? "Join Suchi" : "Sign in to Suchi"}</h2>
          <p className="mt-2 text-sm leading-6 text-[#63756d]">{isRegister ? "Register with your academic email to get started." : "Use your registered email and password."}</p>

          <form className="mt-8 space-y-4" onSubmit={handleSubmit}>
            {isRegister && (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium" htmlFor="name">Full name</label>
                    <input className="w-full rounded-lg border border-[#cbd4cb] bg-white px-3.5 py-3 text-sm outline-none focus:border-[#245444] focus:ring-2 focus:ring-[#245444]/20" id="name" name="name" autoComplete="name" minLength={2} maxLength={80} required value={values.name} onChange={updateField} />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium" htmlFor="studentId">Student ID number</label>
                    <input className="w-full rounded-lg border border-[#cbd4cb] bg-white px-3.5 py-3 text-sm outline-none focus:border-[#245444] focus:ring-2 focus:ring-[#245444]/20" id="studentId" name="studentId" minLength={2} maxLength={40} placeholder="e.g. 2252091086" required value={values.studentId} onChange={updateField} />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium" htmlFor="department">Department</label>
                  <select className="w-full rounded-lg border border-[#cbd4cb] bg-white px-3.5 py-3 text-sm outline-none focus:border-[#245444] focus:ring-2 focus:ring-[#245444]/20" id="department" name="department" required value={values.department} onChange={updateField}>
                    <option disabled value="">Select your department</option>
                    {ACADEMIC_DEPARTMENTS.map((department) => (
                      <option key={department} value={department}>{department}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium" htmlFor="batch">Batch</label>
                    <input className="w-full rounded-lg border border-[#cbd4cb] bg-white px-3.5 py-3 text-sm outline-none focus:border-[#245444] focus:ring-2 focus:ring-[#245444]/20" id="batch" name="batch" maxLength={20} placeholder="e.g. 58" required value={values.batch} onChange={updateField} />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium" htmlFor="section">Section</label>
                    <input className="w-full rounded-lg border border-[#cbd4cb] bg-white px-3.5 py-3 text-sm outline-none focus:border-[#245444] focus:ring-2 focus:ring-[#245444]/20" id="section" name="section" maxLength={20} placeholder="e.g. A" required value={values.section} onChange={updateField} />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium" htmlFor="registerAs">Register as</label>
                  <select className="w-full rounded-lg border border-[#cbd4cb] bg-white px-3.5 py-3 text-sm outline-none focus:border-[#245444] focus:ring-2 focus:ring-[#245444]/20" id="registerAs" name="registerAs" required value={values.registerAs} onChange={updateField}>
                    <option value="student">Student</option>
                    <option value="cr">Class Representative</option>
                  </select>
                  {values.registerAs === "cr" && (
                    <p className="mt-1.5 rounded-lg border border-[#e8d6a6] bg-[#fbf4df] px-3 py-2 text-xs text-[#795c18]">
                      Your account will start as Student until an Admin approves your Class Representative request.
                    </p>
                  )}
                </div>
              </>
            )}
            <div>
              <label className="mb-1.5 block text-sm font-medium" htmlFor="email">Email</label>
              <input className="w-full rounded-lg border border-[#cbd4cb] bg-white px-3.5 py-3 text-sm outline-none focus:border-[#245444] focus:ring-2 focus:ring-[#245444]/20" id="email" name="email" type="email" autoComplete="email" maxLength={254} required value={values.email} onChange={updateField} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium" htmlFor="password">Password</label>
              <div className="relative">
                <input className="w-full rounded-lg border border-[#cbd4cb] bg-white py-3 pl-3.5 pr-11 text-sm outline-none focus:border-[#245444] focus:ring-2 focus:ring-[#245444]/20" id="password" name="password" type={showPassword ? "text" : "password"} autoComplete={isRegister ? "new-password" : "current-password"} minLength={isRegister ? 8 : undefined} maxLength={72} required value={values.password} onChange={updateField} />
                <button
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-md text-[#63756d] transition hover:bg-[#eff2e9] hover:text-[#17392f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245444]"
                  onClick={() => setShowPassword((visible) => !visible)}
                  type="button"
                >
                  {showPassword ? (
                    <svg aria-hidden="true" className="size-[18px]" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24">
                      <path d="M3 3l18 18" />
                      <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                      <path d="M9.9 5.1A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a16.8 16.8 0 0 1-4.1 4.9" />
                      <path d="M6.6 6.6C3.9 8.5 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 4.4-1" />
                    </svg>
                  ) : (
                    <svg aria-hidden="true" className="size-[18px]" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24">
                      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
              {isRegister && <p className="mt-1.5 text-xs text-[#849189]">Use at least 8 characters.</p>}
            </div>
            {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
            <button className="w-full rounded-lg bg-[#17392f] px-4 py-3 text-sm font-semibold text-white hover:bg-[#245444] focus:outline-none focus:ring-2 focus:ring-[#a75a3b] disabled:cursor-not-allowed disabled:opacity-60" type="submit" disabled={submitting}>
              {submitting ? "Please wait..." : isRegister ? "Create account" : "Sign in"}
            </button>
          </form>

          <p className="mt-6 text-sm text-[#63756d]">
            {isRegister ? "Already registered? " : "New to Suchi? "}
            <Link className="font-semibold text-[#245444] underline decoration-[#9aa99e] underline-offset-4 hover:text-[#a75a3b]" to={isRegister ? "/login" : "/register"}>
              {isRegister ? "Sign in" : "Create a student account"}
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
