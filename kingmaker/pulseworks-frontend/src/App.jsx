import React, { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";

const api = axios.create({ baseURL: "/api" });
const INITIAL_FORM = { name: "", email: "", age: "" };
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

function getErrorMessage(error) {
  const message = error?.response?.data?.message;
  return typeof message === "string" && message.trim()
    ? message
    : error instanceof Error
      ? error.message
      : "Something went wrong. Please try again.";
}

function getStudentId(student) {
  return student._id ?? student.id;
}

function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20 21a8 8 0 0 0-16 0" />
      <circle cx="12" cy="8" r="4" />
    </svg>
  );
}

function StudentPhoto({ student, index = 0, preview = false }) {
  const [imageFailed, setImageFailed] = useState(false);
  const imageUrl = student?.imageUrl;
  const initial = student?.name?.trim().charAt(0).toUpperCase() || "?";

  useEffect(() => {
    setImageFailed(false);
  }, [imageUrl]);

  if (imageUrl && !imageFailed) {
    return (
      <img
        className={preview ? "photo-preview-image" : "student-photo"}
        src={imageUrl}
        alt={`${student.name || "Student"} profile`}
        onError={() => setImageFailed(true)}
      />
    );
  }

  return (
    <div
      className={`avatar avatar-${index % 5}${preview ? " photo-preview-fallback" : ""}`}
      aria-label={preview ? "No profile photo selected" : `${student.name || "Student"} initials`}
    >
      {initial}
    </div>
  );
}

function App() {
  const [name, setName] = useState(() => localStorage.getItem("name") || "");
  const [age, setAge] = useState(() => localStorage.getItem("age") || "");
  const [students, setStudents] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [editingStudent, setEditingStudent] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const imageInput = useRef(null);

  useEffect(() => {
    if (!selectedImage) {
      setImagePreview("");
      return undefined;
    }

    const previewUrl = URL.createObjectURL(selectedImage);
    setImagePreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [selectedImage]);

  const loadStudents = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const { data } = await api.get("/users");
      if (!Array.isArray(data)) {
        throw new Error("The server returned an invalid students list.");
      }

      setStudents(data);
      return true;
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  function refreshLocalStorageValues() {
    setName(localStorage.getItem("name") || "");
    setAge(localStorage.getItem("age") || "");
  }

  function updateForm(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function resetForm() {
    setForm(INITIAL_FORM);
    setEditingStudent(null);
    setSelectedImage(null);
    if (imageInput.current) imageInput.current.value = "";
  }

  function chooseImage(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Choose an image file.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError("The image must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }

    setError("");
    setSuccess("");
    setSelectedImage(file);
  }

  function startEditing(student) {
    setEditingStudent(student);
    setForm({
      name: student.name ?? "",
      email: student.email ?? "",
      age: student.age == null ? "" : String(student.age),
    });
    setSelectedImage(null);
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveStudent(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setIsSaving(true);

    const payload = new FormData();
    payload.append("name", form.name.trim());
    payload.append("email", form.email.trim());
    payload.append("age", form.age);
    payload.append("role", editingStudent?.role || "student");
    if (selectedImage) payload.append("image", selectedImage);

    try {
      if (editingStudent) {
        const id = getStudentId(editingStudent);
        await api.put(`/users/${encodeURIComponent(id)}`, payload);
      } else {
        await api.post("/users", payload);
      }

      resetForm();
      if (await loadStudents()) {
        setSuccess(editingStudent ? "Student details updated." : "Student added.");
      }
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsSaving(false);
    }
  }

  async function deleteStudent(student) {
    const id = getStudentId(student);
    if (!id) {
      setError("This student cannot be deleted because it has no ID.");
      return;
    }
    if (!window.confirm(`Delete ${student.name || "this student"}?`)) return;

    setError("");
    setSuccess("");
    setDeletingId(id);

    try {
      await api.delete(`/users/${encodeURIComponent(id)}`, {
        data: { role: "admin" },
      });

      if (editingStudent && getStudentId(editingStudent) === id) resetForm();
      if (await loadStudents()) setSuccess("Student deleted.");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setDeletingId(null);
    }
  }

  const displayedImage = imagePreview || editingStudent?.imageUrl || "";

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Student management home">
          <span className="brand-mark" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span>studentdesk</span>
        </a>
        <div className="topbar-context">
          <span className="context-dot" />
          Student directory
        </div>
      </header>

      <div className="page-content">
        <section className="page-heading" aria-labelledby="page-title">
          <div>
            <p className="eyebrow">STUDENT RECORDS</p>
            <h1 id="page-title">Student management</h1>
            <p className="page-description">
              Add students, update their details, and manage profile photos.
            </p>
          </div>
          <div className="heading-badge">
            <span className="heading-icon" aria-hidden="true">
              <UserIcon />
            </span>
            <span>
              <strong>{students.length}</strong>
              <small>{students.length === 1 ? "student" : "students"} total</small>
            </span>
          </div>
        </section>

        <section className="storage-panel panel" aria-labelledby="storage-title">
          <div>
            <h2 id="storage-title">Browser local storage</h2>
            <p>
              Name: <strong>{name || "Not set"}</strong>
              <span className="storage-separator">|</span>
              Age: <strong>{age || "Not set"}</strong>
            </p>
          </div>
          <button
            className="edit-button"
            type="button"
            onClick={refreshLocalStorageValues}
          >
            Refresh values
          </button>
        </section>

        {error && (
          <div className="error-banner" role="alert">
            <span>{error}</span>
            {!isLoading && students.length === 0 && (
              <button type="button" className="retry-button" onClick={loadStudents}>
                Try again
              </button>
            )}
          </div>
        )}
        {success && <div className="success-banner" role="status">{success}</div>}

        <div className="dashboard-grid">
          <section className="panel form-panel" aria-labelledby="form-title">
            <div className="panel-heading">
              <div className="panel-icon add-icon" aria-hidden="true">
                {editingStudent ? "✎" : "+"}
              </div>
              <div>
                <h2 id="form-title">
                  {editingStudent ? "Edit student" : "Add a student"}
                </h2>
                <p>
                  {editingStudent
                    ? "Update the student profile below."
                    : "Enter student details and choose a profile photo."}
                </p>
              </div>
            </div>

            <form className="user-form" onSubmit={saveStudent}>
              <label className="field">
                <span>Full name</span>
                <input
                  type="text"
                  name="name"
                  placeholder="e.g. Alex Morgan"
                  autoComplete="name"
                  value={form.name}
                  onChange={updateForm}
                  required
                  disabled={isSaving}
                />
              </label>

              <label className="field">
                <span>Email address</span>
                <input
                  type="email"
                  name="email"
                  placeholder="student@example.com"
                  autoComplete="email"
                  value={form.email}
                  onChange={updateForm}
                  required
                  disabled={isSaving}
                />
              </label>

              <label className="field">
                <span>Age</span>
                <input
                  type="number"
                  name="age"
                  placeholder="e.g. 18"
                  min="1"
                  max="120"
                  step="1"
                  value={form.age}
                  onChange={updateForm}
                  required
                  disabled={isSaving}
                />
              </label>

              <div className="photo-upload">
                <span className="field-label">Profile photo</span>
                <div className="photo-upload-row">
                  <div className="photo-preview">
                    {displayedImage ? (
                      <StudentPhoto
                        student={{ name: form.name, imageUrl: displayedImage }}
                        preview
                      />
                    ) : (
                      <StudentPhoto student={{ name: form.name }} preview />
                    )}
                  </div>
                  <label className="field file-field">
                    <span>{editingStudent ? "Choose a replacement image" : "Choose an image"}</span>
                    <input
                      ref={imageInput}
                      type="file"
                      accept="image/*"
                      onChange={chooseImage}
                      disabled={isSaving}
                    />
                    <small>JPG, PNG, or another image format. Maximum 5 MB.</small>
                  </label>
                </div>
              </div>

              <button className="submit-button" type="submit" disabled={isSaving}>
                {isSaving
                  ? "Saving…"
                  : editingStudent
                    ? "Save changes"
                    : "Add student"}
                {!isSaving && <span aria-hidden="true">→</span>}
              </button>
              {editingStudent && (
                <button
                  className="cancel-button"
                  type="button"
                  onClick={resetForm}
                  disabled={isSaving}
                >
                  Cancel editing
                </button>
              )}
            </form>

            <p className="form-note">
              <span aria-hidden="true">✦</span> Profile images are uploaded with
              the student record.
            </p>
          </section>

          <section className="panel users-panel" aria-labelledby="students-title">
            <div className="users-panel-heading">
              <div className="panel-heading">
                <div className="panel-icon list-icon" aria-hidden="true">
                  <UserIcon />
                </div>
                <div>
                  <h2 id="students-title">All students</h2>
                  <p>Your student directory</p>
                </div>
              </div>
              <span className="count-pill">{students.length}</span>
            </div>

            {isLoading ? (
              <div className="list-state" role="status">
                <span className="spinner" />
                Loading students…
              </div>
            ) : students.length === 0 ? (
              <div className="empty-state">
                <div className="empty-art" aria-hidden="true">
                  <div className="empty-initial">S</div>
                  <span>+</span>
                </div>
                <h3>No students yet</h3>
                <p>Add the first student using the form.</p>
              </div>
            ) : (
              <div className="user-list">
                {students.map((student, index) => {
                  const id = getStudentId(student);
                  const name = student.name || "Unnamed student";
                  return (
                    <article
                      className="user-row student-row"
                      key={id ?? `${student.email}-${index}`}
                    >
                      <StudentPhoto student={student} index={index} />
                      <div className="user-details">
                        <h3>{name}</h3>
                        <p>{student.email}</p>
                      </div>
                      <div className="user-meta">
                        <span className="role-pill">{student.role || "student"}</span>
                        {student.age != null && (
                          <span className="user-age">{student.age} yrs</span>
                        )}
                      </div>
                      <div className="student-actions">
                        <button
                          type="button"
                          className="edit-button"
                          onClick={() => startEditing(student)}
                          aria-label={`Edit ${name}`}
                          title={`Edit ${name}`}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="delete-button"
                          onClick={() => deleteStudent(student)}
                          disabled={id == null || deletingId === id}
                          aria-label={`Delete ${name}`}
                          title={`Delete ${name}`}
                        >
                          {deletingId === id ? (
                            <span className="spinner small-spinner" />
                          ) : (
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                              <path d="M4 7h16M10 11v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3" />
                            </svg>
                          )}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <footer className="page-footer">
          <span>StudentDesk</span>
          <span>Student profiles and records.</span>
        </footer>
      </div>
    </main>
  );
}

export default App;
