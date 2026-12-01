import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Field, FieldGroup, FormAlerts, FormShell, Icon, SubmitBar } from "../../components/form/FormKit.jsx";
import { WorkspaceLayout } from "../../layouts/WorkspaceLayout.jsx";
import { api } from "../../lib/api.js";
import { compressFacultyPhoto, FACULTY_DEPARTMENTS, FACULTY_DESIGNATIONS } from "./faculty.constants.js";
import { FacultyAvatar } from "./FacultyPage.jsx";

const initialValues = {
  name: "",
  facultyCode: "",
  department: "",
  designation: "",
  isDepartmentHead: false,
  email: "",
  phone: "",
  officeRoom: "",
  officeHours: "",
  specialization: "",
  bio: "",
  profileUrl: "",
  photo: "",
};

const departmentOptions = FACULTY_DEPARTMENTS.map((department) => ({
  value: department.code,
  label: `${department.code} — ${department.name}`,
}));

export function FacultyFormPage({ mode = "create" }) {
  const isEdit = mode === "edit";
  const { id } = useParams();
  const navigate = useNavigate();
  const [values, setValues] = useState(initialValues);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isEdit || !id) return undefined;
    let active = true;
    api(`/faculty/${id}`)
      .then(({ item }) => {
        if (!active) return;
        setValues({
          name: item.name ?? "",
          facultyCode: item.facultyCode ?? "",
          department: item.department ?? "",
          designation: item.designation ?? "",
          isDepartmentHead: Boolean(item.isDepartmentHead),
          email: item.email ?? "",
          phone: item.phone ?? "",
          officeRoom: item.officeRoom ?? "",
          officeHours: item.officeHours ?? "",
          specialization: item.specialization ?? "",
          bio: item.bio ?? "",
          profileUrl: item.profileUrl ?? "",
          photo: item.photo ?? "",
        });
      })
      .catch((loadError) => {
        if (active) setError(loadError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [id, isEdit]);

  const update = (name) => (event) => {
    const nextValue = event.target.type === "checkbox" ? event.target.checked : event.target.value;
    setValues((current) => ({ ...current, [name]: nextValue }));
  };

  async function handlePhotoUpload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setPhotoError("");
    setProcessingPhoto(true);
    try {
      const compressed = await compressFacultyPhoto(file);
      setValues((current) => ({ ...current, photo: compressed }));
    } catch (uploadError) {
      setPhotoError(uploadError.message);
    } finally {
      setProcessingPhoto(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const { item } = await api(isEdit ? `/faculty/${id}` : "/faculty", {
        method: isEdit ? "PATCH" : "POST",
        body: JSON.stringify(values),
      });
      navigate(`/faculty/${item._id}`, { replace: true });
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  const requiredFields = [values.name, values.facultyCode, values.department, values.designation];
  const requiredDone = requiredFields.filter((value) => String(value).trim().length > 0).length;
  const photoUrlInputValue = values.photo.startsWith("data:") ? "" : values.photo;

  return (
    <WorkspaceLayout>
      <main className="mx-auto max-w-4xl px-5 py-6 sm:px-8 sm:py-8">
        {loading ? (
          <p className="mt-8 text-sm text-[#63756d]" role="status">Loading faculty profile...</p>
        ) : (
          <FormShell
            eyebrow={isEdit ? "Edit faculty member" : "New faculty member"}
            title={isEdit ? `Edit ${values.name || "faculty profile"}` : "Add faculty member"}
            description="Add departmental faculty information, faculty ID, office details, and a profile photo."
            backTo="/faculty"
            backLabel="Back to faculty directory"
            required={{ done: requiredDone, total: requiredFields.length }}
            onSubmit={handleSubmit}
            footer={
              <SubmitBar
                hint={requiredDone === requiredFields.length ? "All required fields are filled — ready to save." : `${requiredFields.length - requiredDone} required field${requiredFields.length - requiredDone === 1 ? "" : "s"} left.`}
                submitLabel={isEdit ? "Save changes" : "Save faculty member"}
                saving={saving || processingPhoto}
                icon={isEdit ? "check" : "send"}
                secondary={isEdit ? <Link className="inline-flex items-center rounded-full border border-[#e1e6dc] bg-white px-4 py-2 text-xs font-semibold text-[#526c5d] transition hover:border-[#17392f] hover:text-[#17392f]" to={`/faculty/${id}`}>Cancel</Link> : null}
              />
            }
          >
            <FieldGroup step={1} title="Identity & department" columns={2}>
              <Field
                id="faculty-name"
                name="name"
                label="Full name"
                icon="user"
                required
                minLength={2}
                maxLength={100}
                placeholder="e.g. Dr. Ayesha Rahman"
                value={values.name}
                onChange={update("name")}
              />
              <Field
                id="faculty-code"
                name="facultyCode"
                label="Faculty ID / Short code"
                icon="hash"
                required
                minLength={2}
                maxLength={24}
                placeholder="e.g. CSE-104 or AR"
                hint="Shown as a badge on cards and schedules."
                value={values.facultyCode}
                onChange={update("facultyCode")}
              />
              <Field
                id="faculty-department"
                name="department"
                label="Department"
                icon="book"
                required
                options={departmentOptions}
                value={values.department}
                onChange={update("department")}
              />
              <Field
                id="faculty-designation"
                name="designation"
                label="Designation"
                icon="tag"
                required
                options={FACULTY_DESIGNATIONS}
                value={values.designation}
                onChange={update("designation")}
              />

              <div className="sm:col-span-2">
                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#e3e8de] bg-[#f8f9f5] px-3.5 py-2.5 text-sm font-medium text-[#17392f] transition hover:border-[#cbd4cb]" htmlFor="faculty-head">
                  <input
                    checked={values.isDepartmentHead}
                    className="size-4 rounded border-[#cbd4cb] accent-[#17392f]"
                    id="faculty-head"
                    name="isDepartmentHead"
                    onChange={update("isDepartmentHead")}
                    type="checkbox"
                  />
                  <span>
                    <span className="block font-semibold">Department Head</span>
                    <span className="block text-xs font-normal text-[#63756d]">Highlight and list this member at the top of their department.</span>
                  </span>
                </label>
              </div>
            </FieldGroup>

            <FieldGroup step={2} title="Profile photo" columns={2}>
              <div className="sm:col-span-2 flex flex-wrap items-center gap-4 rounded-2xl border border-[#e3e8de] bg-[#f8f9f5] p-4">
                <FacultyAvatar item={{ name: values.name || "F", photo: values.photo }} size="lg" />
                <div className="min-w-0 flex-1 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#17392f] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#245444]" htmlFor="faculty-photo-upload">
                      <Icon className="size-3.5" name="plus" />
                      {processingPhoto ? "Processing photo..." : values.photo ? "Replace photo" : "Upload photo"}
                    </label>
                    <input
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      disabled={processingPhoto}
                      id="faculty-photo-upload"
                      onChange={handlePhotoUpload}
                      type="file"
                    />
                    {values.photo && (
                      <button
                        className="rounded-lg border border-[#d5a899] bg-white px-3 py-2 text-xs font-semibold text-[#8b3c2a] transition hover:bg-[#fbefea]"
                        onClick={() => { setValues((current) => ({ ...current, photo: "" })); setPhotoError(""); }}
                        type="button"
                      >
                        Remove photo
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-[#718078]">
                    Upload a PNG, JPG, or WebP photo (automatically resized for fast loading), or paste an image URL below.
                  </p>
                  {photoError && <p className="text-xs font-medium text-[#8b3c2a]" role="alert">{photoError}</p>}
                </div>
              </div>

              <Field
                id="faculty-photo-url"
                name="photo"
                label="Or photo URL"
                icon="link"
                type="url"
                maxLength={2048}
                placeholder="https://example.edu/photo.jpg"
                span="full"
                hint={values.photo.startsWith("data:") ? "Uploaded photo is attached. Pasting a URL will replace it." : undefined}
                value={photoUrlInputValue}
                onChange={update("photo")}
              />
            </FieldGroup>

            <FieldGroup step={3} title="Contact & office hours" columns={2}>
              <Field
                id="faculty-email"
                name="email"
                label="Email"
                icon="text"
                type="email"
                maxLength={254}
                placeholder="faculty@university.edu"
                value={values.email}
                onChange={update("email")}
              />
              <Field
                id="faculty-phone"
                name="phone"
                label="Phone"
                icon="user"
                maxLength={40}
                placeholder="+880 1XXX-XXXXXX"
                value={values.phone}
                onChange={update("phone")}
              />
              <Field
                id="faculty-room"
                name="officeRoom"
                label="Office room"
                icon="door"
                maxLength={80}
                placeholder="e.g. Room 402, AB-1"
                value={values.officeRoom}
                onChange={update("officeRoom")}
              />
              <Field
                id="faculty-hours"
                name="officeHours"
                label="Office hours"
                icon="clock"
                maxLength={120}
                placeholder="e.g. Sun & Tue, 2:00 PM – 4:00 PM"
                value={values.officeHours}
                onChange={update("officeHours")}
              />
            </FieldGroup>

            <FieldGroup step={4} title="Academic profile" columns={2}>
              <Field
                id="faculty-specialization"
                name="specialization"
                label="Specialization / Courses taught"
                icon="spark"
                maxLength={300}
                placeholder="e.g. Machine Learning, Algorithms, CSE-201"
                span="full"
                value={values.specialization}
                onChange={update("specialization")}
              />
              <Field
                id="faculty-profile-url"
                name="profileUrl"
                label="Academic profile URL"
                icon="link"
                type="url"
                maxLength={2048}
                placeholder="https://scholar.google.com/..."
                span="full"
                value={values.profileUrl}
                onChange={update("profileUrl")}
              />
              <Field
                id="faculty-bio"
                name="bio"
                label="Bio or notes"
                icon="note"
                type="textarea"
                maxLength={1500}
                rows={4}
                placeholder="Brief academic background, advising notes, or lab info."
                span="full"
                value={values.bio}
                onChange={update("bio")}
              />
            </FieldGroup>

            <FormAlerts error={error} />
          </FormShell>
        )}
      </main>
    </WorkspaceLayout>
  );
}
