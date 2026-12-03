import { Link } from "react-router-dom";

const ICONS = {
  text: <path d="M5 7h14M5 12h9M5 17h5" />,
  book: <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15Zm0 15A2.5 2.5 0 0 0 6.5 23H20" />,
  hash: <path d="M5 9h14M5 15h14M10 4 8 20M16 4l-2 16" />,
  user: <><circle cx="12" cy="8" r="3.4" /><path d="M5.5 20a6.5 6.5 0 0 1 13 0" /></>,
  calendar: <><rect x="4" y="5" width="16" height="15" rx="3" /><path d="M4 10h16M9 3v4M15 3v4" /></>,
  clock: <><circle cx="12" cy="12" r="8" /><path d="M12 8v4.6l3 1.9" /></>,
  door: <><path d="M5 20h14M8 20V5h8v15" /><circle cx="13.6" cy="12.5" r="0.9" /></>,
  note: <><rect x="6" y="4" width="12" height="16" rx="2.5" /><path d="M9 9h6M9 13h6M9 17h3" /></>,
  link: <><path d="M9.6 14.4 14.4 9.6" /><path d="M12.6 7.6 14 6.2a4 4 0 0 1 5.6 5.6l-1.4 1.4" /><path d="M11.4 16.4 10 17.8A4 4 0 0 1 4.4 12.2l1.4-1.4" /></>,
  tag: <><path d="M4 10.8V5.4A1.4 1.4 0 0 1 5.4 4h5.4L20 13.2 13.2 20z" /><circle cx="8" cy="8" r="1.1" /></>,
  pin: <><path d="M12 21s6-5.4 6-10.2A6 6 0 0 0 6 10.8C6 15.6 12 21 12 21Z" /><circle cx="12" cy="10.6" r="2.1" /></>,
  spark: <path d="M12 3v4m0 10v4M3 12h4m10 0h4M5.6 5.6l2.8 2.8m7.2 7.2 2.8 2.8m0-12.8-2.8 2.8m-7.2 7.2-2.8 2.8" />,
  plus: <path d="M12 5v14M5 12h14" />,
  check: <path d="m5 13 4 4L19 7" />,
  cross: <path d="M6 6l12 12M18 6 6 18" />,
  send: <path d="M4 12l16-7-7 16-2.2-6.8z" />,
  arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
  chevron: <path d="m6 9 6 6 6-6" />,
  back: <path d="M19 12H5m6 6-6-6 6-6" />,
  megaphone: <><path d="M4 11v3l9 4V7z" /><path d="M13 9h3a3 3 0 0 1 0 6h-3" /></>,
  bulb: <><path d="M9 17h6M10 21h4" /><path d="M12 3a6 6 0 0 1 3.5 10.9V17h-7v-3.1A6 6 0 0 1 12 3Z" /></>,
};

export function BackLink({ to, children }) {
  return (
    <Link
      className="group inline-flex items-center gap-1.5 rounded-full border border-[#e1e6dc] bg-white px-3.5 py-2 text-xs font-semibold text-[#245444] shadow-sm transition hover:border-[#17392f] hover:bg-[#17392f] hover:text-white focus:outline-none focus:ring-2 focus:ring-[#a75a3b] focus:ring-offset-2"
      to={to}
    >
      <Icon className="size-3.5 transition-transform group-hover:-translate-x-0.5" name="back" />
      {children}
    </Link>
  );
}

export function Icon({ name, className = "size-[15px]" }) {
  const glyph = ICONS[name];
  if (!glyph) return null;
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{glyph}</svg>
  );
}

/* Shared tokens — mirrors the dashboard's panel / pill / border language. */
const CONTROL =
  "w-full rounded-xl border border-[#e3e8de] bg-white px-3 py-2 text-sm font-medium text-[#17392f] outline-none transition placeholder:font-normal placeholder:text-[#a8b2ab] focus:border-[#245444] focus:ring-4 focus:ring-[#245444]/10 [color-scheme:light]";
function spanOf(span) {
  if (span === "full") return "sm:col-span-2 lg:col-span-3";
  if (span === "half") return "sm:col-span-2 lg:col-span-1";
  return "";
}

function SelectControl({ id, name, value, required, onChange, children }) {
  return (
    <div className="relative">
      <select className={`${CONTROL} cursor-pointer appearance-none pr-9`} id={id} name={name} required={required} value={value} onChange={onChange}>
        {children}
      </select>
      <Icon className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-[#9aa79f]" name="chevron" />
    </div>
  );
}

export function FormShell({ eyebrow, title, description, backTo, backLabel, required, footer, onSubmit, children }) {
  const total = required?.total ?? 0;
  const done = required?.done ?? 0;
  const ratio = total ? Math.min(done / total, 1) : 0;

  return (
    <form className="dash-rise mt-4" onSubmit={onSubmit}>
      <header className="relative isolate overflow-hidden rounded-[20px] bg-[#17392f] px-5 py-4 text-white shadow-[0_30px_70px_-55px_rgba(23,57,47,0.9)] sm:px-6 sm:py-5">
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(80%_120%_at_100%_0%,rgba(214,239,121,0.2),transparent_55%)]" />
        <div aria-hidden="true" className="dash-grid absolute inset-0 -z-10 opacity-[0.07]" />
        <div aria-hidden="true" className="absolute -right-20 -top-24 -z-10 size-72 rounded-full border border-white/10" />
        <div aria-hidden="true" className="absolute -right-6 -top-10 -z-10 size-44 rounded-full border border-[#d6ef79]/25" />

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {eyebrow && (
              <span className="inline-block rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#d6ef79]">{eyebrow}</span>
            )}
            <h2 className="mt-2.5 font-display text-xl font-extrabold leading-tight tracking-[-0.04em] sm:text-2xl">{title}</h2>
            {description && <p className="mt-1.5 max-w-xl text-[13px] leading-5 text-white/60">{description}</p>}
          </div>
          {backTo && (
            <Link
              className="group inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white transition hover:border-white/40 hover:bg-white/10"
              to={backTo}
            >
              <Icon className="size-3.5 transition-transform group-hover:-translate-x-0.5" name="back" />
              {backLabel ?? "Back"}
            </Link>
          )}
        </div>

        {total > 0 && (
          <div className="mt-4 flex items-center gap-3">
            <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/15">
              <div className="h-full rounded-full bg-[#d6ef79] transition-[width] duration-500 ease-out" style={{ width: `${ratio * 100}%` }} />
            </div>
            <span className="shrink-0 text-[11px] font-bold tabular-nums text-white/60">{done}/{total} required</span>
          </div>
        )}
      </header>

      <section className="workspace-panel mt-3 overflow-hidden rounded-[20px]">
        <div className="p-4 sm:p-5">{children}</div>
        {footer && <div className="border-t border-[#e8ece4] bg-[#f7f8f3]/70 px-4 py-3 sm:px-5">{footer}</div>}
      </section>
    </form>
  );
}

export function FieldGroup({ step, title, columns = 2, children }) {
  return (
    <section className="mt-5 first:mt-0">
      <div className="mb-2.5 flex items-center gap-2.5">
        <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#a75a3b]">
          {step ? `${String(step).padStart(2, "0")} · ` : ""}{title}
        </p>
        <span aria-hidden="true" className="h-px flex-1 bg-[#e8ece4]" />
      </div>
      <div className={`grid gap-3 ${columns === 3 ? "sm:grid-cols-2 lg:grid-cols-3" : "sm:grid-cols-2"}`}>{children}</div>
    </section>
  );
}

function FieldLabel({ htmlFor, icon, label, required, as = "label" }) {
  const Tag = as;
  return (
    <Tag className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-[#526c5d]" htmlFor={htmlFor}>
      {icon && <Icon className="size-3.5 shrink-0 text-[#9aa79f]" name={icon} />}
      <span className="truncate">{label}</span>
      {required && <span aria-hidden="true" className="text-[#a75a3b]">*</span>}
    </Tag>
  );
}

export function Field({ id, name, label, value = "", onChange, type = "text", required = false, icon, hint, options, maxLength, minLength, placeholder, span, rows }) {
  const spanClass = spanOf(span);

  if (options) {
    return (
      <div className={spanClass}>
        <FieldLabel htmlFor={id} icon={icon} label={label} required={required} />
        <SelectControl id={id} name={name} required={required} value={value} onChange={onChange}>
          <option disabled value="">Select {String(label).toLowerCase()}</option>
          {options.map((option) => {
            const optionValue = typeof option === "string" ? option : option.value;
            const optionLabel = typeof option === "string" ? option : option.label;
            return <option key={optionValue} value={optionValue}>{optionLabel}</option>;
          })}
        </SelectControl>
        {hint && <p className="mt-1 text-[11px] text-[#9aa79f]">{hint}</p>}
      </div>
    );
  }

  if (type === "textarea") {
    return (
      <div className={spanClass || "sm:col-span-2 lg:col-span-3"}>
        <FieldLabel htmlFor={id} icon={icon ?? "note"} label={label} required={required} />
        <textarea className={`${CONTROL} block resize-y leading-6`} id={id} name={name} required={required} maxLength={maxLength} rows={rows ?? 4} placeholder={placeholder} value={value} onChange={onChange} />
        {(hint || maxLength) && (
          <div className="mt-1 flex items-center justify-between gap-3">
            <span className="text-[11px] text-[#9aa79f]">{hint}</span>
            {maxLength && <span className="shrink-0 text-[10px] font-semibold tabular-nums text-[#a8b2ab]">{String(value).length}/{maxLength}</span>}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={spanClass}>
      <FieldLabel htmlFor={id} icon={icon} label={label} required={required} />
      <input className={CONTROL} id={id} name={name} type={type} required={required} maxLength={maxLength} minLength={minLength} placeholder={placeholder} value={value} onChange={onChange} />
      {hint && <p className="mt-1 text-[11px] text-[#9aa79f]">{hint}</p>}
    </div>
  );
}

export function SemesterField({ id, name = "semester", label = "Semester", icon = "calendar", required = false, options = [], value = "", adding = false, onSelect, onStartAdding, onCustomChange, placeholder, span }) {
  const ADD_NEW = "__add_new__";
  const selectId = `${id}-select`;

  return (
    <div className={spanOf(span)}>
      <FieldLabel htmlFor={adding ? id : selectId} icon={icon} label={label} required={required} />
      <SelectControl
        id={selectId}
        name={adding ? undefined : name}
        required={required && !adding}
        value={adding ? ADD_NEW : value}
        onChange={(event) => {
          if (event.target.value === ADD_NEW) onStartAdding?.();
          else onSelect?.(event.target.value);
        }}
      >
        <option disabled value="">Select semester</option>
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
        <option value={ADD_NEW}>+ Add a new semester</option>
      </SelectControl>
      {adding && (
        <input
          aria-label="New semester name"
          className={`${CONTROL} mt-2`}
          id={id}
          name={name}
          maxLength={50}
          minLength={2}
          placeholder={placeholder ?? "e.g. Spring 2026"}
          required={required}
          value={value}
          onChange={onCustomChange}
        />
      )}
    </div>
  );
}

export function FormAlerts({ error, notice }) {
  if (!error && !notice) return null;
  return (
    <div className="mt-4 space-y-2">
      {error && (
        <p className="flex items-start gap-2 rounded-xl border border-[#e8c6ba] bg-[#fdf2ee] px-3 py-2.5 text-[13px] font-medium text-[#8b3c2a]" role="alert">
          <Icon className="mt-0.5 size-3.5 shrink-0" name="cross" />{error}
        </p>
      )}
      {notice && (
        <p className="flex items-start gap-2 rounded-xl border border-[#c7d8ab] bg-[#f3f8e6] px-3 py-2.5 text-[13px] font-medium text-[#2c5a3c]" role="status">
          <Icon className="mt-0.5 size-3.5 shrink-0" name="check" />{notice}
        </p>
      )}
    </div>
  );
}

export function SubmitBar({ hint, submitLabel, savingLabel, saving, icon = "send", secondary }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <p className="text-xs text-[#718078]">{hint}</p>
      <div className="flex flex-wrap items-center gap-2">
        {secondary}
        <button
          className="group inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-full bg-[#17392f] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#245444] focus:outline-none focus:ring-2 focus:ring-[#a75a3b] focus:ring-offset-2 disabled:opacity-60 sm:min-h-0 sm:w-auto"
          type="submit"
          disabled={saving}
        >
          {saving ? savingLabel ?? "Saving..." : submitLabel}
          <Icon className="size-3.5 transition-transform group-hover:translate-x-0.5" name={icon} />
        </button>
      </div>
    </div>
  );
}
