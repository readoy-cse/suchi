import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { WorkspaceLayout } from "../../layouts/WorkspaceLayout.jsx";
import { useAuth } from "../auth/useAuth.js";
import { CommentsPanel } from "../comments/CommentsPanel.jsx";
import { ConfirmDialog } from "../../components/ConfirmDialog.jsx";
import { api } from "../../lib/api.js";
import { Field, FieldGroup, FormAlerts, FormShell, Icon, SubmitBar } from "../../components/form/FormKit.jsx";
import { FeedCard } from "../../components/FeedCard.jsx";

const submissionTypes = ["event", "news", "suggestion"];
const recentWindowMs = 3 * 24 * 60 * 60 * 1000;

function StatusLabel({ status }) {
  const styles = {
    pending: "bg-[#f5edcf] text-[#775d17]",
    approved: "bg-[#dcebdd] text-[#285b3b]",
    rejected: "bg-[#f6e1d9] text-[#8b3c2a]",
  };
  const label = status === "approved" ? "Published" : status[0].toUpperCase() + status.slice(1);
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}>{label}</span>;
}

const submissionAccents = { event: "green", news: "green", suggestion: "green" };
const submissionIcons = { event: "calendar", news: "megaphone", suggestion: "bulb" };

function SubmissionCard({ item, actions, withComments = false, showContributor = false, allowCommenting = true }) {
  const type = String(item.type ?? "").toLowerCase();
  return (
    <FeedCard
      accent={submissionAccents[type] ?? "green"}
      icon={submissionIcons[type] ?? "note"}
      kind={item.type}
      badge={item.status !== "approved" ? <StatusLabel status={item.status} /> : null}
      date={item.eventDate ?? item.publishedAt ?? item.createdAt}
      title={item.title}
      meta={[
        showContributor ? item.submittedBy?.name ?? "Unknown contributor" : null,
        item.eventDate ? new Date(item.eventDate).toLocaleString() : null,
        item.location,
      ]}
      body={item.description}
      link={item.resourceUrl}
      note={item.status === "rejected" && item.reviewNote ? `Review note: ${item.reviewNote}` : null}
      actions={actions}
    >
      {withComments && <CommentsPanel contentType="submission" contentId={item._id} allowCommenting={allowCommenting} />}
    </FeedCard>
  );
}

function CollectionState({ loading, error, empty, children }) {
  if (loading) return <p className="py-10 text-sm text-[#63756d]" role="status">Loading...</p>;
  if (error) return <p className="py-6 text-sm text-red-700" role="alert">{error}</p>;
  if (empty) return <p className="border-y border-[#d8ddd5] py-8 text-sm text-[#63756d]">{empty}</p>;
  return children;
}

export function EventsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showPreviousEvents, setShowPreviousEvents] = useState(false);
  const now = new Date();
  const orderedItems = [...items].sort((left, right) => new Date(right.createdAt ?? right.publishedAt ?? 0) - new Date(left.createdAt ?? left.publishedAt ?? 0));
  const recentItems = orderedItems.filter((item) => new Date(item.createdAt ?? item.publishedAt ?? 0) >= new Date(now.getTime() - recentWindowMs));
  const previousItems = orderedItems.filter((item) => new Date(item.createdAt ?? item.publishedAt ?? 0) < new Date(now.getTime() - recentWindowMs));
  const visibleItems = showPreviousEvents ? previousItems : recentItems;
  const upcomingEvent = items
    .filter((item) => item.type === "event" && item.eventDate && new Date(item.eventDate) > now)
    .sort((left, right) => new Date(left.eventDate) - new Date(right.eventDate))[0];
  const latestUpdate = [...items].sort((left, right) => new Date(right.createdAt ?? right.publishedAt ?? 0) - new Date(left.createdAt ?? left.publishedAt ?? 0))[0];
  const highlightedUpdate = upcomingEvent ?? latestUpdate;

  useEffect(() => {
    let active = true;
    api("/submissions/published")
      .then(({ items: published }) => {
        if (active) setItems(published);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  return (
    <WorkspaceLayout>
      <main className="mx-auto max-w-7xl px-5 py-6 sm:px-8 sm:py-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#a75a3b]">Class community</p>
        <h1 className="mt-3 font-display text-3xl font-semibold sm:text-4xl">Events, news & suggestions</h1>
        <p className="mt-2 text-sm text-[#63756d]">Only approved posts appear here.</p>
        <section className="mt-4 grid gap-2.5 sm:grid-cols-5" aria-label="Community updates overview">
          <div className="relative isolate overflow-hidden rounded-[18px] bg-[#17392f] px-4 py-3.5 text-white shadow-[0_20px_45px_-36px_rgba(23,57,47,0.8)] sm:col-span-3">
            <div aria-hidden="true" className="absolute -right-5 -top-12 -z-10 size-28 rounded-full border border-white/10" />
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#d6ef79]">Class community</p>
            <p className="mt-1 font-display text-lg font-bold tracking-[-0.03em]">{items.length} published {items.length === 1 ? "update" : "updates"}</p>
            <p className="mt-0.5 text-xs text-white/65">Events, news and useful updates from classmates.</p>
          </div>
          <div className="flex min-w-0 items-center justify-between gap-3 rounded-[18px] border border-[#e2e8de] bg-[#eef7cc] px-4 py-3.5 text-[#17392f] sm:col-span-2">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#526c3d]">{upcomingEvent ? "Next event" : "Latest update"}</p>
              {highlightedUpdate ? <>
                <p className="mt-1 truncate font-display text-base font-bold tracking-[-0.02em]">{highlightedUpdate.title}</p>
                <p className="mt-0.5 truncate text-xs text-[#526c5d]">{[highlightedUpdate.type, highlightedUpdate.eventDate && new Date(highlightedUpdate.eventDate).toLocaleString(), highlightedUpdate.location].filter(Boolean).join(" · ") || "Recently published"}</p>
              </> : <p className="mt-1 font-display text-base font-bold">Nothing to highlight yet.</p>}
            </div>
          </div>
        </section>
        <div className="mt-6">
          <CollectionState loading={loading} error={error} empty={items.length === 0 && !loading && !error ? "Nothing has been published yet." : ""}>
            {showPreviousEvents ? (
              <div className="divide-y divide-[#d8ddd5] border-y border-[#d8ddd5]">
                {visibleItems.map((item) => {
                  const date = item.eventDate ?? item.createdAt ?? item.publishedAt;
                  return <article className="flex items-center justify-between gap-4 py-4" key={item._id}>
                    <Link className="min-w-0 flex-1 truncate font-semibold text-[#17392f] hover:text-[#a75a3b]" to={`/events/${item._id}?previous=1`}>{item.title}</Link>
                    <time className="shrink-0 text-sm text-[#63756d]" dateTime={date}>{new Date(date).toLocaleDateString()}</time>
                  </article>;
                })}
              </div>
            ) : <div className="space-y-2.5">{visibleItems.map((item) => <SubmissionCard key={item._id} item={item} withComments showContributor />)}</div>}
          </CollectionState>
        </div>
        {!loading && !error && previousItems.length > 0 && <div className="mt-5 flex justify-end">
          <button className="group inline-flex items-center gap-1.5 rounded-xl border border-[#245444] bg-[#17392f] px-3 py-2 text-xs font-bold text-[#e7f5b3] shadow-[0_8px_20px_-10px_rgba(23,57,47,0.8)] transition hover:-translate-y-0.5 hover:bg-[#245444] hover:shadow-[0_12px_24px_-12px_rgba(23,57,47,0.9)] focus:outline-none focus:ring-2 focus:ring-[#a75a3b] focus:ring-offset-2" type="button" onClick={() => setShowPreviousEvents((shown) => !shown)}><span aria-hidden="true" className="grid size-4 place-items-center rounded-full bg-[#d6ef79] text-[10px] leading-none text-[#17392f] transition-transform group-hover:scale-110">{showPreviousEvents ? "↑" : "↗"}</span>{showPreviousEvents ? "Latest events" : "Previous events"}</button>
        </div>}
      </main>
    </WorkspaceLayout>
  );
}

export function SubmissionDetailPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api("/submissions/published")
      .then(({ items }) => {
        const publishedItem = items.find((entry) => entry._id === id);
        if (!publishedItem) throw new Error("This published post could not be found.");
        if (active) setItem(publishedItem);
      })
      .catch((loadError) => { if (active) setError(loadError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  return <WorkspaceLayout>
    <main className="mx-auto max-w-3xl px-5 py-6 sm:px-8 sm:py-8">
      <Link className="text-sm font-semibold text-[#245444] underline underline-offset-4" to="/events">Back to events</Link>
      {loading ? <p className="py-12 text-sm text-[#63756d]" role="status">Loading details...</p> : error ? <p className="mt-6 text-sm text-red-700" role="alert">{error}</p> : item && <>
        <header className="mt-6 border-b border-[#d8ddd5] pb-5">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a75a3b]">Class community · {item.type}</p>
          <h1 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">{item.title}</h1>
        </header>
        <div className="mt-6"><SubmissionCard item={item} withComments showContributor allowCommenting={searchParams.get("previous") !== "1"} /></div>
      </>}
    </main>
  </WorkspaceLayout>;
}

export function SubmissionFormPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get("edit");
  const [values, setValues] = useState({ title: "", type: "event", description: "", eventDate: "", location: "", resourceUrl: "" });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(Boolean(editId));
  const [saving, setSaving] = useState(false);
  const canPublish = user.role === "admin" || user.role === "cr";

  useEffect(() => {
    if (!editId) return undefined;
    let active = true;
    api("/submissions/mine")
      .then(({ items }) => {
        const item = items.find((record) => record._id === editId);
        if (!item) throw new Error("This contribution is no longer available to edit.");
        if (active) setValues({ title: item.title, type: item.type, description: item.description, eventDate: item.eventDate ? new Date(item.eventDate).toISOString().slice(0, 16) : "", location: item.location ?? "", resourceUrl: item.resourceUrl ?? "" });
      })
      .catch((loadError) => { if (active) setError(loadError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [editId]);

  function updateField(event) {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const { item } = await api(editId ? `/submissions/${editId}` : "/submissions", {
        method: editId ? "PATCH" : "POST",
        body: JSON.stringify({ ...values, eventDate: values.eventDate ? new Date(values.eventDate).toISOString() : "" }),
      });
      setMessage(item.status === "approved" ? "Published successfully." : "Sent for review. You can track its status in My items.");
      if (!editId) setValues({ title: "", type: "event", description: "", eventDate: "", location: "", resourceUrl: "" });
      navigate(item.status === "approved" ? "/events" : "/submissions/mine", { replace: true });
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <WorkspaceLayout>
      <main className="mx-auto max-w-4xl px-5 py-6 sm:px-8 sm:py-8">
        {loading ? <p className="mt-8 text-sm text-[#63756d]" role="status">Loading submission...</p> : (() => {
          const requiredDone = [values.title, values.type, values.description].filter((value) => String(value).trim().length > 0).length;
          const update = (name) => (event) => setValues((current) => ({ ...current, [name]: event.target.value }));

          return (
            <FormShell
              eyebrow={canPublish ? "Publish to class" : "Student contribution"}
              title={editId ? "Edit pending submission" : "Share an update"}
              description={canPublish ? "Posts by Admin and CR go live in the class feed immediately." : "Student posts are reviewed by a CR or Admin before they appear in the class feed."}
              backTo="/events"
              backLabel="Back to feed"
              required={{ done: requiredDone, total: 3 }}
              onSubmit={handleSubmit}
              footer={<SubmitBar
                hint={canPublish ? "This post will be visible to the whole class." : "You can track the review status under My items."}
                submitLabel={editId ? "Save changes" : canPublish ? "Publish" : "Submit for review"}
                saving={saving}
                icon={editId ? "check" : "send"}
              />}
            >
              <FieldGroup step={1} title="What are you sharing?" columns={2}>
                <Field id="submission-title" name="title" label="Title" icon="text" required minLength={3} maxLength={160} placeholder="Say it in one line" span="full" value={values.title} onChange={update("title")} />
                <Field id="submission-type" name="type" label="Type" icon="tag" required options={submissionTypes.map((option) => option[0].toUpperCase() + option.slice(1))} span="full" value={values.type ? values.type[0].toUpperCase() + values.type.slice(1) : ""} onChange={(event) => setValues((current) => ({ ...current, type: event.target.value.toLowerCase() }))} />
                <Field id="submission-description" name="description" label="Description" icon="note" required maxLength={10000} rows={7} placeholder="Give the class the full picture — what, why, and who it is for." hint="Line breaks are kept as written." span="full" value={values.description} onChange={update("description")} />
              </FieldGroup>

              <FieldGroup step={2} title="When & where" columns={2}>
                <Field id="submission-date" name="eventDate" label="Event date and time" icon="calendar" type="datetime-local" value={values.eventDate} onChange={update("eventDate")} />
                <Field id="submission-location" name="location" label="Location" icon="pin" maxLength={160} placeholder="Room, campus or online" value={values.location} onChange={update("location")} />
                <Field id="submission-resource" name="resourceUrl" label="Resource URL" icon="link" type="url" maxLength={2048} placeholder="https://" span="full" value={values.resourceUrl} onChange={update("resourceUrl")} />
              </FieldGroup>

              <FormAlerts error={error} notice={message} />
            </FormShell>
          );
        })()}
      </main>
    </WorkspaceLayout>
  );
}

export function MySubmissionsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [withdrawTarget, setWithdrawTarget] = useState(null);

  async function loadItems() {
    setLoading(true);
    setError("");
    try {
      const result = await api("/submissions/mine");
      setItems(result.items);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadItems(); }, []);

  async function withdraw(item) {
    try {
      await api(`/submissions/${item._id}`, { method: "DELETE" });
      setItems((current) => current.filter((entry) => entry._id !== item._id));
      setWithdrawTarget(null);
    } catch (withdrawError) {
      setError(withdrawError.message);
      setWithdrawTarget(null);
    }
  }

  return (
    <WorkspaceLayout>
      <main className="mx-auto max-w-7xl px-5 py-6 sm:px-8 sm:py-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#a75a3b]">Your contributions</p>
        <h1 className="mt-3 font-display text-3xl font-semibold">My submissions</h1>
        <div className="mt-5">
          <CollectionState loading={loading} error={error} empty={items.length === 0 && !loading && !error ? "You haven’t submitted anything yet." : ""}>
            <div className="space-y-2.5">{items.map((item) => <SubmissionCard key={item._id} item={item} actions={<><Link className="inline-flex min-h-9 items-center rounded-md border border-[#cbd4cb] bg-white/70 px-3 py-1.5 text-xs font-semibold text-[#245444] transition hover:bg-white sm:min-h-0 sm:px-2.5 sm:py-1 sm:text-[11px]" to={`/contribute?edit=${item._id}`}>Edit</Link>{item.status === "pending" && <button className="inline-flex min-h-9 items-center rounded-md border border-[#d5a899] bg-white/70 px-3 py-1.5 text-xs font-semibold text-[#8b3c2a] transition hover:bg-white sm:min-h-0 sm:px-2.5 sm:py-1 sm:text-[11px]" type="button" onClick={() => setWithdrawTarget(item)}>Withdraw</button>}</>} />)}</div>
          </CollectionState>
        </div>
        {withdrawTarget && <ConfirmDialog title="Withdraw this contribution?" message={`“${withdrawTarget.title}” will be removed from your pending submissions.`} confirmLabel="Withdraw" onCancel={() => setWithdrawTarget(null)} onConfirm={() => withdraw(withdrawTarget)} />}
      </main>
    </WorkspaceLayout>
  );
}

export function ReviewQueuePage() {
  const [items, setItems] = useState([]);
  const [notes, setNotes] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api("/submissions/pending")
      .then(({ items: pending }) => { if (active) setItems(pending); })
      .catch((loadError) => { if (active) setError(loadError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function review(item, decision) {
    setError("");
    try {
      await api(`/submissions/${item._id}/review`, { method: "PATCH", body: JSON.stringify({ decision, reviewNote: notes[item._id] ?? "" }) });
      setItems((current) => current.filter((entry) => entry._id !== item._id));
    } catch (reviewError) {
      setError(reviewError.message);
    }
  }

  return (
    <WorkspaceLayout>
      <main className="mx-auto max-w-7xl px-5 py-6 sm:px-8 sm:py-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#a75a3b]">Moderation</p>
        <h1 className="mt-3 font-display text-3xl font-semibold">Review queue</h1>
        <p className="mt-2 text-sm text-[#63756d]">Approving a post makes it visible in the class feed.</p>
        <CollectionState loading={loading} error={error} empty={items.length === 0 && !loading && !error ? "The review queue is clear." : ""}>
          {items.map((item) => (
            <article className="group relative mb-3 overflow-hidden rounded-[22px] border border-white/70 bg-white/85 p-4 shadow-[0_24px_55px_-44px_rgba(23,57,47,0.55)] backdrop-blur-sm transition hover:shadow-[0_28px_60px_-40px_rgba(23,57,47,0.5)] sm:p-5" key={item._id}>
              <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-[#d6ef79] via-[#245444] to-[#17392f]" />
              <div className="pl-2.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef7cc] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#4a6a33]"><Icon name="megaphone" className="size-3" />{item.type}</span>
                  <h2 className="text-lg font-semibold">{item.title}</h2>
                </div>
                <p className="mt-1 text-xs text-[#849189]">Submitted by {item.submittedBy?.name ?? "Unknown contributor"}</p>
                <p className="mt-3 whitespace-pre-line text-sm leading-6 text-[#354f45]">{item.description}</p>
                {(item.eventDate || item.location) && <p className="mt-3 inline-flex flex-wrap items-center gap-2 rounded-full bg-[#f2f6ec] px-3 py-1.5 text-xs font-medium text-[#44584e]"><Icon name="calendar" className="size-3.5" />{[item.eventDate && new Date(item.eventDate).toLocaleString(), item.location].filter(Boolean).join(" · ")}</p>}

                <div className="mt-5 grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
                  <div className="relative rounded-[16px] border border-[#dde3d8] bg-white/70 px-3.5 pb-2.5 pt-2 transition-all focus-within:border-[#245444] focus-within:bg-white focus-within:shadow-[0_0_0_4px_rgba(36,84,68,0.10)]">
                    <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#7b8a82]" htmlFor={`review-note-${item._id}`}>
                      <Icon name="note" className="size-[13px]" />Review note
                      <span className="text-[9px] font-semibold normal-case tracking-normal text-[#a3ada7]">optional</span>
                    </label>
                    <textarea className="mt-1 block w-full resize-y border-0 bg-transparent p-0 text-sm font-medium leading-6 text-[#17392f] outline-none placeholder:font-normal placeholder:text-[#a8b2ab]" id={`review-note-${item._id}`} rows={2} maxLength={500} placeholder="Shared with the contributor when you reject this post." value={notes[item._id] ?? ""} onChange={(event) => setNotes((current) => ({ ...current, [item._id]: event.target.value }))} />
                    <p className="mt-1 text-right text-[10px] font-semibold tabular-nums text-[#a8b2ab]">{(notes[item._id] ?? "").length}/500</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:flex">
                    <button className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-[#17392f] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#245444] focus:outline-none focus:ring-2 focus:ring-[#a75a3b] focus:ring-offset-2" type="button" onClick={() => review(item, "approved")}><Icon name="check" className="size-4" />Approve</button>
                    <button className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border border-[#d5a899] px-4 py-2.5 text-sm font-bold text-[#8b3c2a] transition hover:bg-[#fbefea] focus:outline-none focus:ring-2 focus:ring-[#a75a3b] focus:ring-offset-2" type="button" onClick={() => review(item, "rejected")}><Icon name="cross" className="size-4" />Reject</button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </CollectionState>
      </main>
    </WorkspaceLayout>
  );
}
