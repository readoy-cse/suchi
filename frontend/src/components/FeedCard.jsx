import { Icon } from "./form/FormKit.jsx";

/**
 * Shared card for the /events and /notices feeds.
 * Accent palette is borrowed from the dashboard metric tiles so the feeds
 * read as part of the same system while still having an identity of their own.
 */
const ACCENTS = {
  lime: {
    rail: "bg-[#c3e25f]",
    surface: "border-[#e0ecbe] bg-[#f5fae6] hover:border-[#c3e25f]",
    chip: "bg-[#4f6b22]",
    badge: "bg-[#e7f3c4] text-[#3f5a1d]",
    glow: "bg-[#d6ef79]/35",
  },
  clay: {
    rail: "bg-[#c98a6c]",
    surface: "border-[#f0ded4] bg-[#fdf7f3] hover:border-[#d9a38e]",
    chip: "bg-[#c98a6c]",
    badge: "bg-[#f7e8df] text-[#a75a3b]",
    glow: "bg-[#c98a6c]/12",
  },
  green: {
    rail: "bg-[#17392f]",
    surface: "border-[#d7e1d7] bg-[#eff4ee] hover:border-[#17392f]",
    chip: "bg-[#17392f]",
    badge: "bg-[#17392f] text-[#d6ef79]",
    glow: "bg-[#17392f]/10",
  },
  sky: {
    rail: "bg-[#6e9aa3]",
    surface: "border-[#d6e5e8] bg-[#eef5f6] hover:border-[#6e9aa3]",
    chip: "bg-[#2f5a63]",
    badge: "bg-[#dfecee] text-[#2f5a63]",
    glow: "bg-[#8fb6bd]/25",
  },
};

export function accentFor(key, map, fallback = "green") {
  return map[String(key ?? "").toLowerCase()] ?? fallback;
}

function DateBlock({ date, chip }) {
  if (!date) return null;
  const value = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(value.getTime())) return null;
  return (
    <div className="w-10 shrink-0 overflow-hidden rounded-lg border border-white/80 bg-white text-center shadow-sm">
      <p className={`py-0.5 text-[9px] font-bold uppercase tracking-[0.14em] text-white ${chip}`}>
        {value.toLocaleDateString(undefined, { month: "short" })}
      </p>
      <p className="py-0.5 font-display text-base font-extrabold leading-tight text-[#17392f]">{value.getDate()}</p>
    </div>
  );
}

export function FeedCard({
  accent = "green",
  icon,
  kind,
  date,
  title,
  badge,
  meta = [],
  body,
  link,
  linkLabel = "Open resource",
  note,
  actions,
  children,
}) {
  const tone = ACCENTS[accent] ?? ACCENTS.green;
  const metaLine = meta.filter(Boolean);

  return (
    <article className={`feed-card-${accent} group dash-rise relative overflow-hidden rounded-[18px] border shadow-[0_16px_36px_-34px_rgba(23,57,47,0.5)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_22px_46px_-34px_rgba(23,57,47,0.55)] ${tone.surface}`}>
      <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1 ${tone.rail}`} />
      <span aria-hidden="true" className={`absolute -right-16 -top-20 size-40 rounded-full blur-3xl transition-opacity duration-500 group-hover:opacity-100 ${tone.glow} opacity-70`} />

      <div className="relative p-3.5 pl-5 sm:p-4 sm:pl-5">
        <div className="flex flex-wrap items-start gap-3">
          <DateBlock chip={tone.chip} date={date} />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {kind && (
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.16em] ${tone.badge}`}>
                  {icon && <Icon className="size-3" name={icon} />}
                  {kind}
                </span>
              )}
              {badge}
            </div>
            <h2 className="mt-1 font-display text-[15px] font-bold leading-snug tracking-[-0.03em] text-[#17392f] sm:text-base">{title}</h2>
            {metaLine.length > 0 && (
              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-[#718078]">
                {metaLine.map((entry, index) => (
                  <span key={index} className="inline-flex items-center gap-1.5">
                    {index > 0 && <span aria-hidden="true" className="text-[#c3ccc6]">·</span>}
                    {entry}
                  </span>
                ))}
              </p>
            )}
          </div>

          {actions && <div className="flex w-full shrink-0 flex-wrap gap-1.5 border-t border-black/5 pt-2.5 sm:w-auto sm:border-t-0 sm:pt-0">{actions}</div>}
        </div>

        {body && <p className="mt-2.5 whitespace-pre-line text-[13px] leading-[1.6] text-[#3d5a4e]">{body}</p>}

        {link && (
          <a
            className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-white/90 bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-[#245444] transition hover:border-[#17392f] hover:bg-[#17392f] hover:text-white"
            href={link}
            target="_blank"
            rel="noreferrer"
          >
            <Icon className="size-3.5" name="link" />
            {linkLabel}
          </a>
        )}

        {note && <p className="mt-2.5 rounded-lg border-l-2 border-[#d46a4c] bg-white/70 px-3 py-1.5 text-[13px] text-[#8b3c2a]">{note}</p>}

        {children}
      </div>
    </article>
  );
}
