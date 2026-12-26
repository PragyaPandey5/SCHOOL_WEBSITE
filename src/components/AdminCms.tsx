import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { getAdminUser, supabase } from "@/integrations/supabase/client";
import { generateId } from "@/lib/generateId";
import type { Tables } from "@/integrations/supabase/types";

type Enquiry = Tables<"admission_enquiries">;
type ContactMessage = Tables<"contact_messages">;
type Notice = Tables<"notices">;
type GalleryImage = Tables<"gallery_images">;
type StaffMember = Tables<"staff">;
type SchoolEvent = Tables<"events">;
type AuditEntry = Tables<"audit_log">;
type Tab = "enquiries" | "messages" | "notices" | "gallery" | "faculty" | "events" | "activity";

const tabs: Array<{ id: Tab; label: string }> = [
  { id: "enquiries", label: "Enquiries" },
  { id: "messages", label: "Messages" },
  { id: "notices", label: "Notices" },
  { id: "gallery", label: "Gallery" },
  { id: "faculty", label: "Faculty" },
  { id: "events", label: "Events" },
  { id: "activity", label: "Activity" },
];

const inputClass =
  "w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary";

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : "The request could not be completed.";
}

function csvCell(value: unknown): string {
  let text = value === null || value === undefined ? "" : String(value);
  if (/^[\s]*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function downloadCsv(filename: string, columns: string[], rows: unknown[][]) {
  const contents = [columns, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
  const blob = new Blob(["\uFEFF", contents], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function StatusCounts({ rows }: { rows: Array<{ status: string }> }) {
  const statuses = ["new", "contacted", "admitted", "resolved", "closed"];
  return (
    <dl className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
      {statuses.map((status) => (
        <div key={status} className="rounded-lg border border-border bg-surface p-3">
          <dt className="text-xs capitalize text-muted-foreground">{status}</dt>
          <dd className="mt-1 text-xl font-semibold">
            {rows.filter((row) => row.status === status).length}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function PaginationControls({
  page,
  pageCount,
  onChange,
}: {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
}) {
  return (
    <nav
      className="flex items-center justify-between gap-3 border-t border-border p-3"
      aria-label="Table pages"
    >
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        className="min-h-11 rounded-md border border-border px-3 text-sm disabled:opacity-50"
      >
        Previous
      </button>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        Page {page} of {pageCount}
      </p>
      <button
        type="button"
        disabled={page >= pageCount}
        onClick={() => onChange(page + 1)}
        className="min-h-11 rounded-md border border-border px-3 text-sm disabled:opacity-50"
      >
        Next
      </button>
    </nav>
  );
}

function publicImageUrl(path: string | null): string {
  return path
    ? supabase.storage.from("school-media").getPublicUrl(path).data.publicUrl
    : "/images/school-photo-placeholder.svg";
}

async function uploadMedia(file: File, folder: string): Promise<string> {
  const allowedTypes = new Set(["image/avif", "image/jpeg", "image/png", "image/webp"]);
  if (!allowedTypes.has(file.type)) {
    throw new Error("Choose an AVIF, JPEG, PNG, or WebP image.");
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error("Images must be 10 MB or smaller.");
  }

  const extension = file.name.match(/\.[a-z0-9]+$/i)?.[0].toLowerCase() ?? "";
  const path = `${folder}/${generateId()}${extension}`;
  const { error } = await supabase.storage.from("school-media").upload(path, file, {
    contentType: file.type,
    upsert: false,
  });
  if (error) throw new Error(`Supabase Storage upload failed: ${error.message}`);
  return path;
}

async function resizeFacultyPhoto(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / bitmap.width);
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Image preview could not be prepared.");
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => (result ? resolve(result) : reject(new Error("Image could not be prepared."))),
      "image/webp",
      0.82,
    );
  });
  return new File([blob], `${file.name.replace(/\.[^.]+$/, "") || "photo"}.webp`, {
    type: "image/webp",
  });
}

export function AdminCms() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>("enquiries");
  const [email, setEmail] = useState("");
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [gallery, setGallery] = useState<GalleryImage[]>([]);
  const [faculty, setFaculty] = useState<StaffMember[]>([]);
  const [events, setEvents] = useState<SchoolEvent[]>([]);
  const [auditEntries, setAuditEntries] = useState<AuditEntry[]>([]);
  const [noticeEdit, setNoticeEdit] = useState<Notice | null>(null);
  const [galleryEdit, setGalleryEdit] = useState<GalleryImage | null>(null);
  const [facultyEdit, setFacultyEdit] = useState<StaffMember | null>(null);
  const [facultyCategory, setFacultyCategory] = useState("staff");
  const [facultyPhoto, setFacultyPhoto] = useState<File | null>(null);
  const [facultyPhotoPreview, setFacultyPhotoPreview] = useState<string | null>(null);
  const [facultyRemovePhoto, setFacultyRemovePhoto] = useState(false);
  const [eventEdit, setEventEdit] = useState<SchoolEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [enquirySearch, setEnquirySearch] = useState("");
  const [enquiryStatus, setEnquiryStatus] = useState("");
  const [enquiryGrade, setEnquiryGrade] = useState("");
  const [enquiryPage, setEnquiryPage] = useState(1);
  const [messageSearch, setMessageSearch] = useState("");
  const [messageStatus, setMessageStatus] = useState("");
  const [messagePage, setMessagePage] = useState(1);
  const pageSize = 20;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const results = await Promise.all([
        supabase.from("admission_enquiries").select("*").order("created_at", { ascending: false }),
        supabase.from("contact_messages").select("*").order("created_at", { ascending: false }),
        supabase.from("notices").select("*").order("created_at", { ascending: false }),
        supabase.from("gallery_images").select("*").order("sort_order", { ascending: true }),
        supabase.from("staff").select("*").order("sort_order", { ascending: true }),
        supabase.from("events").select("*").order("event_date", { ascending: false }),
        supabase.from("audit_log").select("*").order("created_at", { ascending: false }).limit(200),
      ]);
      const failed = results.find((result) => result.error);
      if (failed?.error) throw failed.error;
      setEnquiries(results[0].data);
      setMessages(results[1].data);
      setNotices(results[2].data);
      setGallery(results[3].data);
      setFaculty(results[4].data);
      setEvents(results[5].data);
      setAuditEntries(results[6].data);
    } catch (loadError) {
      const message = messageOf(loadError);
      if (import.meta.env.DEV) console.warn("Unable to load admin content.", loadError);
      setEnquiries([]);
      setMessages([]);
      setNotices([]);
      setGallery([]);
      setFaculty([]);
      setEvents([]);
      setAuditEntries([]);
      setError(message);
      toast.error(`Unable to load admin content: ${message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    getAdminUser()
      .then((user) => {
        if (user) setEmail(user.email ?? "");
      })
      .catch((authError: unknown) => {
        const message = messageOf(authError);
        if (import.meta.env.DEV) console.warn("Unable to verify the admin account.", authError);
        setError(message);
        toast.error(`Unable to verify the admin account: ${message}`);
      });
    void load();
  }, [load]);

  const matchingEnquiries = enquiries.filter((item) => {
    const query = enquirySearch.trim().toLowerCase();
    const matchesText =
      !query ||
      [item.student_name, item.parent_name, item.phone, item.email].some((value) =>
        value.toLowerCase().includes(query),
      );
    return (
      matchesText &&
      (!enquiryStatus || item.status === enquiryStatus) &&
      (!enquiryGrade || item.grade === enquiryGrade)
    );
  });
  const matchingMessages = messages.filter((item) => {
    const query = messageSearch.trim().toLowerCase();
    return (
      (!query ||
        [item.name, item.phone, item.email].some((value) => value.toLowerCase().includes(query))) &&
      (!messageStatus || item.status === messageStatus)
    );
  });
  const enquiryPageCount = Math.max(1, Math.ceil(matchingEnquiries.length / pageSize));
  const messagePageCount = Math.max(1, Math.ceil(matchingMessages.length / pageSize));
  const visibleEnquiries = matchingEnquiries.slice(
    (enquiryPage - 1) * pageSize,
    enquiryPage * pageSize,
  );
  const visibleMessages = matchingMessages.slice(
    (messagePage - 1) * pageSize,
    messagePage * pageSize,
  );

  const perform = async (
    operation: () => Promise<{ error: { message: string } | null }>,
    success: string,
  ) => {
    try {
      const result = await operation();
      if (result.error) throw new Error(result.error.message);
      toast.success(success);
      await load();
    } catch (operationError) {
      const message = messageOf(operationError);
      console.error("Admin content operation failed.", operationError);
      toast.error(message);
    }
  };

  const signOut = async () => {
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      toast.error(`Unable to sign out: ${signOutError.message}`);
      return;
    }
    await navigate({ to: "/auth" });
  };

  const saveNotice = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const id = String(form.get("id") ?? "");
    const title = String(form.get("title") ?? "").trim();
    const body = String(form.get("body") ?? "").trim();
    const isPublished = form.get("is_published") === "on";
    if (!title || !body) {
      toast.error("Enter a notice title and message.");
      return;
    }
    const values = {
      title,
      body,
      detail: body,
      is_published: isPublished,
      published_at: new Date().toISOString(),
    };
    const result = id
      ? await supabase.from("notices").update(values).eq("id", id)
      : await supabase.from("notices").insert(values);
    if (result.error) {
      toast.error(result.error.message);
      return;
    }
    formElement.reset();
    setNoticeEdit(null);
    toast.success(id ? "Notice updated." : "Notice saved.");
    await load();
  };

  const saveFaculty = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const id = String(form.get("id") ?? "");
    const name = String(form.get("name") ?? "").trim();
    const designation = String(form.get("designation") ?? "").trim();
    const category = facultyCategory;
    const sortOrder = Number(form.get("sort_order") ?? 0);
    const isPublished = form.get("is_published") === "on";
    if (!name || !designation) {
      toast.error("Enter the staff member's name and designation.");
      return;
    }
    if (
      (category === "manager" || category === "principal") &&
      !facultyPhoto &&
      (facultyRemovePhoto || !facultyEdit?.photo_path)
    ) {
      toast.error("A photo is required for Manager or Principal profiles.");
      return;
    }
    try {
      const photoPath = facultyPhoto
        ? await uploadMedia(await resizeFacultyPhoto(facultyPhoto), "faculty")
        : facultyRemovePhoto
          ? null
          : undefined;
      const values = {
        name,
        designation,
        category,
        sort_order: sortOrder,
        is_published: isPublished,
      };
      const result = id
        ? await supabase
            .from("staff")
            .update(photoPath !== undefined ? { ...values, photo_path: photoPath } : values)
            .eq("id", id)
        : await supabase.from("staff").insert({ ...values, photo_path: photoPath ?? null });
      if (result.error) throw result.error;
      formElement.reset();
      setFacultyEdit(null);
      setFacultyCategory("staff");
      setFacultyPhoto(null);
      setFacultyPhotoPreview(null);
      setFacultyRemovePhoto(false);
      toast.success(id ? "Faculty profile updated." : "Faculty profile added.");
      await load();
    } catch (saveError) {
      const message = messageOf(saveError);
      console.error("Unable to save faculty profile.", saveError);
      toast.error(message);
    }
  };

  const saveEvent = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const id = String(form.get("id") ?? "");
    const title = String(form.get("title") ?? "").trim();
    const description = String(form.get("description") ?? "").trim();
    const eventDate = String(form.get("event_date") ?? "");
    const isPublished = form.get("is_published") === "on";
    if (!title || !eventDate) {
      toast.error("Enter an event title and date.");
      return;
    }
    const values = { title, description, event_date: eventDate, is_published: isPublished };
    const result = id
      ? await supabase.from("events").update(values).eq("id", id)
      : await supabase.from("events").insert(values);
    if (result.error) {
      toast.error(result.error.message);
      return;
    }
    formElement.reset();
    setEventEdit(null);
    toast.success(id ? "Event updated." : "Event created.");
    await load();
  };

  const deleteRow = async (
    table:
      | "notices"
      | "gallery_images"
      | "staff"
      | "events"
      | "admission_enquiries"
      | "contact_messages",
    id: string,
    label: string,
    path?: string | null,
  ) => {
    if (!window.confirm(`Permanently delete this ${label}?`)) return;
    await perform(
      async () => {
        const result = await supabase.from(table).delete().eq("id", id);
        if (result.error) return result;
        if (path) {
          const { error: storageError } = await supabase.storage
            .from("school-media")
            .remove([path]);
          if (storageError) throw storageError;
        }
        return result;
      },
      `${label[0].toUpperCase()}${label.slice(1)} deleted.`,
    );
  };

  const uploadGalleryImage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const id = String(form.get("id") ?? "");
    const file = form.get("image");
    const caption = String(form.get("caption") ?? "").trim();
    const category = String(form.get("category") ?? "").trim() || "General";
    if (id) {
      const { error: updateError } = await supabase
        .from("gallery_images")
        .update({
          caption,
          category,
          is_published: form.get("is_published") === "on",
          sort_order: Number(form.get("sort_order") ?? 0),
        })
        .eq("id", id);
      if (updateError) {
        toast.error(updateError.message);
        return;
      }
      formElement.reset();
      setGalleryEdit(null);
      toast.success("Gallery image updated.");
      await load();
      return;
    }
    if (!(file instanceof File) || file.size === 0) {
      toast.error("Choose an image to upload.");
      return;
    }
    try {
      const imagePath = await uploadMedia(file, "gallery");
      const { error: insertError } = await supabase.from("gallery_images").insert({
        image_path: imagePath,
        caption,
        category,
        is_published: form.get("is_published") === "on",
        sort_order: Number(form.get("sort_order") ?? 0),
      });
      if (insertError) {
        const { error: cleanupError } = await supabase.storage
          .from("school-media")
          .remove([imagePath]);
        if (cleanupError) console.error("Unable to remove unused uploaded image.", cleanupError);
        throw insertError;
      }
      formElement.reset();
      setGalleryEdit(null);
      toast.success("Gallery image uploaded.");
      await load();
    } catch (uploadError) {
      const message = messageOf(uploadError);
      console.error("Unable to upload gallery image.", uploadError);
      toast.error(message);
    }
  };

  const updateEnquiry = async (id: string, values: Pick<Enquiry, "status" | "internal_notes">) => {
    await perform(
      () => supabase.from("admission_enquiries").update(values).eq("id", id),
      "Enquiry updated.",
    );
  };

  const updateMessage = async (id: string, status: string, internal_notes: string) => {
    await perform(
      () => supabase.from("contact_messages").update({ status, internal_notes }).eq("id", id),
      "Message updated.",
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-surface">
        <div className="container-page flex flex-wrap items-center justify-between gap-3 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              Holy Faith School
            </p>
            <h1 className="font-serif text-2xl font-semibold">Admin dashboard</h1>
          </div>
          <div className="flex items-center gap-4 text-sm">
            {email && <span className="text-muted-foreground">{email}</span>}
            <button
              type="button"
              onClick={() => void signOut()}
              className="font-semibold underline"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="container-page py-8">
        <nav className="mb-6 flex flex-wrap gap-2" aria-label="Admin content tabs" role="tablist">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-11 rounded-md border px-4 py-2 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
                activeTab === tab.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-surface hover:bg-surface-2"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {error && (
          <p
            role="alert"
            className="mb-5 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
          >
            {error}
          </p>
        )}
        {loading ? (
          <p role="status" className="py-12 text-center text-muted-foreground">
            Loading school records…
          </p>
        ) : (
          <section role="tabpanel" aria-label={tabs.find((tab) => tab.id === activeTab)?.label}>
            {activeTab === "enquiries" && (
              <div className="rounded-xl border border-border bg-surface">
                <div className="flex flex-wrap items-center justify-between gap-3 p-5">
                  <h2 className="font-serif text-2xl font-semibold">Admission enquiries</h2>
                  <button
                    type="button"
                    disabled={matchingEnquiries.length === 0}
                    onClick={() =>
                      downloadCsv(
                        "holy-faith-admission-enquiries.csv",
                        [
                          "Student",
                          "Parent",
                          "Class",
                          "Phone",
                          "Email",
                          "Message",
                          "Status",
                          "Internal notes",
                          "Created at",
                        ],
                        matchingEnquiries.map((item) => [
                          item.student_name,
                          item.parent_name,
                          item.grade,
                          item.phone,
                          item.email,
                          item.message,
                          item.status,
                          item.internal_notes,
                          item.created_at,
                        ]),
                      )
                    }
                    className="min-h-11 rounded-md border border-border px-4 py-2 text-sm font-semibold disabled:opacity-50"
                  >
                    Export CSV
                  </button>
                </div>
                <div className="px-5">
                  <StatusCounts rows={enquiries} />
                </div>
                <div className="grid gap-3 px-5 pb-4 sm:grid-cols-3">
                  <label className="text-xs font-semibold text-muted-foreground">
                    Search name, phone or email
                    <input
                      type="search"
                      value={enquirySearch}
                      onChange={(event) => {
                        setEnquirySearch(event.target.value);
                        setEnquiryPage(1);
                      }}
                      className={`${inputClass} mt-1`}
                    />
                  </label>
                  <label className="text-xs font-semibold text-muted-foreground">
                    Filter by status
                    <select
                      value={enquiryStatus}
                      onChange={(event) => {
                        setEnquiryStatus(event.target.value);
                        setEnquiryPage(1);
                      }}
                      className={`${inputClass} mt-1`}
                    >
                      <option value="">All statuses</option>
                      {["new", "contacted", "admitted", "closed"].map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs font-semibold text-muted-foreground">
                    Filter by class
                    <select
                      value={enquiryGrade}
                      onChange={(event) => {
                        setEnquiryGrade(event.target.value);
                        setEnquiryPage(1);
                      }}
                      className={`${inputClass} mt-1`}
                    >
                      <option value="">All classes</option>
                      {[...new Set(enquiries.map((item) => item.grade))].sort().map((grade) => (
                        <option key={grade} value={grade}>
                          {grade}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="overflow-x-auto">
                  {matchingEnquiries.length ? (
                    <table className="w-full min-w-[760px] text-left text-sm">
                      <thead className="bg-surface-2">
                        <tr>
                          <th className="p-3">Student / parent</th>
                          <th className="p-3">Class</th>
                          <th className="p-3">Contact</th>
                          <th className="p-3">Status / internal notes</th>
                          <th className="p-3">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibleEnquiries.map((item) => (
                          <tr key={item.id} className="border-t border-border align-top">
                            <td className="p-3">
                              <strong>{item.student_name}</strong>
                              <br />
                              {item.parent_name}
                              <p className="mt-1 whitespace-pre-line text-xs text-muted-foreground">
                                {item.message}
                              </p>
                            </td>
                            <td className="p-3">{item.grade}</td>
                            <td className="p-3">
                              <a href={`tel:${item.phone}`} className="underline">
                                {item.phone}
                              </a>
                              <br />
                              <a href={`mailto:${item.email}`} className="underline">
                                {item.email}
                              </a>
                            </td>
                            <td className="space-y-2 p-3">
                              <select
                                className={inputClass}
                                value={item.status}
                                onChange={(e) =>
                                  void updateEnquiry(item.id, {
                                    status: e.target.value,
                                    internal_notes: item.internal_notes,
                                  })
                                }
                              >
                                <option value="new">New</option>
                                <option value="contacted">Contacted</option>
                                <option value="admitted">Admitted</option>
                                <option value="closed">Closed</option>
                              </select>
                              <textarea
                                className={inputClass}
                                rows={2}
                                defaultValue={item.internal_notes}
                                aria-label={`Internal notes for ${item.student_name}`}
                                onBlur={(e) =>
                                  e.currentTarget.value !== item.internal_notes &&
                                  void updateEnquiry(item.id, {
                                    status: item.status,
                                    internal_notes: e.currentTarget.value,
                                  })
                                }
                              />
                            </td>
                            <td className="p-3">
                              <button
                                type="button"
                                className="text-destructive underline"
                                onClick={() =>
                                  void deleteRow("admission_enquiries", item.id, "enquiry")
                                }
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="p-8 text-center text-muted-foreground">
                      {enquiries.length
                        ? "No enquiries match these filters."
                        : "No admission enquiries yet."}
                    </p>
                  )}
                </div>
                <PaginationControls
                  page={enquiryPage}
                  pageCount={enquiryPageCount}
                  onChange={setEnquiryPage}
                />
              </div>
            )}

            {activeTab === "messages" && (
              <div className="rounded-xl border border-border bg-surface">
                <div className="flex flex-wrap items-center justify-between gap-3 p-5">
                  <h2 className="font-serif text-2xl font-semibold">Contact messages</h2>
                  <button
                    type="button"
                    disabled={matchingMessages.length === 0}
                    onClick={() =>
                      downloadCsv(
                        "holy-faith-contact-messages.csv",
                        [
                          "Name",
                          "Email",
                          "Phone",
                          "Message",
                          "Status",
                          "Internal notes",
                          "Created at",
                        ],
                        matchingMessages.map((item) => [
                          item.name,
                          item.email,
                          item.phone,
                          item.message,
                          item.status,
                          item.internal_notes,
                          item.created_at,
                        ]),
                      )
                    }
                    className="min-h-11 rounded-md border border-border px-4 py-2 text-sm font-semibold disabled:opacity-50"
                  >
                    Export CSV
                  </button>
                </div>
                <div className="px-5">
                  <StatusCounts rows={messages} />
                </div>
                <div className="grid gap-3 px-5 pb-4 sm:grid-cols-2">
                  <label className="text-xs font-semibold text-muted-foreground">
                    Search name, phone or email
                    <input
                      type="search"
                      value={messageSearch}
                      onChange={(event) => {
                        setMessageSearch(event.target.value);
                        setMessagePage(1);
                      }}
                      className={`${inputClass} mt-1`}
                    />
                  </label>
                  <label className="text-xs font-semibold text-muted-foreground">
                    Filter by status
                    <select
                      value={messageStatus}
                      onChange={(event) => {
                        setMessageStatus(event.target.value);
                        setMessagePage(1);
                      }}
                      className={`${inputClass} mt-1`}
                    >
                      <option value="">All statuses</option>
                      {["new", "contacted", "resolved"].map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="overflow-x-auto">
                  {matchingMessages.length ? (
                    <table className="w-full min-w-[680px] text-left text-sm">
                      <thead className="bg-surface-2">
                        <tr>
                          <th className="p-3">Name</th>
                          <th className="p-3">Contact</th>
                          <th className="p-3">Message</th>
                          <th className="p-3">Status</th>
                          <th className="p-3">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibleMessages.map((item) => (
                          <tr key={item.id} className="border-t border-border align-top">
                            <td className="p-3">{item.name}</td>
                            <td className="p-3">
                              {item.email}
                              <br />
                              {item.phone}
                            </td>
                            <td className="p-3 whitespace-pre-line">{item.message}</td>
                            <td className="p-3">
                              <select
                                className={inputClass}
                                value={item.status}
                                onChange={(e) =>
                                  void updateMessage(item.id, e.target.value, item.internal_notes)
                                }
                              >
                                <option value="new">New</option>
                                <option value="contacted">Contacted</option>
                                <option value="resolved">Resolved</option>
                              </select>
                              <textarea
                                className={inputClass}
                                rows={2}
                                defaultValue={item.internal_notes}
                                aria-label={`Internal notes for ${item.name}`}
                                onBlur={(e) =>
                                  e.currentTarget.value !== item.internal_notes &&
                                  void updateMessage(item.id, item.status, e.currentTarget.value)
                                }
                              />
                            </td>
                            <td className="p-3">
                              <button
                                type="button"
                                className="text-destructive underline"
                                onClick={() =>
                                  void deleteRow("contact_messages", item.id, "message")
                                }
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="p-8 text-center text-muted-foreground">
                      {messages.length
                        ? "No messages match these filters."
                        : "No contact messages yet."}
                    </p>
                  )}
                </div>
                <PaginationControls
                  page={messagePage}
                  pageCount={messagePageCount}
                  onChange={setMessagePage}
                />
              </div>
            )}

            {activeTab === "notices" && (
              <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
                <form
                  key={noticeEdit?.id ?? "new-notice"}
                  onSubmit={saveNotice}
                  className="space-y-4 rounded-xl border border-border bg-surface p-5"
                >
                  <h2 className="font-serif text-2xl font-semibold">
                    {noticeEdit ? "Edit notice" : "Create a notice"}
                  </h2>
                  <input name="id" type="hidden" value={noticeEdit?.id ?? ""} readOnly />
                  <label className="block text-sm font-medium">
                    Title
                    <input
                      name="title"
                      required
                      maxLength={160}
                      defaultValue={noticeEdit?.title ?? ""}
                      className={`${inputClass} mt-1`}
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Notice body
                    <textarea
                      name="body"
                      required
                      maxLength={5000}
                      rows={6}
                      defaultValue={noticeEdit?.body ?? ""}
                      className={`${inputClass} mt-1`}
                    />
                  </label>
                  <label className="flex min-h-11 items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      name="is_published"
                      defaultChecked={noticeEdit?.is_published ?? false}
                    />{" "}
                    Publish publicly
                  </label>
                  <div className="flex gap-2">
                    <button className="min-h-11 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
                      {noticeEdit ? "Update notice" : "Save notice"}
                    </button>
                    {noticeEdit && (
                      <button
                        type="button"
                        className="min-h-11 rounded-md border border-border px-4 py-2"
                        onClick={() => setNoticeEdit(null)}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
                <div className="space-y-3">
                  <h2 className="font-serif text-2xl font-semibold">Saved notices</h2>
                  {notices.length ? (
                    notices.map((notice) => (
                      <article
                        key={notice.id}
                        className="rounded-xl border border-border bg-surface p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <h3 className="font-semibold">{notice.title}</h3>
                            <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">
                              {notice.body}
                            </p>
                            <p className="mt-2 text-xs text-muted-foreground">
                              {notice.is_published ? "Published" : "Draft"} ·{" "}
                              {new Date(notice.published_at).toLocaleDateString("en-IN")}
                            </p>
                          </div>
                          <div className="flex gap-3">
                            <button
                              type="button"
                              className="text-sm underline"
                              onClick={() => setNoticeEdit(notice)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="text-sm text-destructive underline"
                              onClick={() => void deleteRow("notices", notice.id, "notice")}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </article>
                    ))
                  ) : (
                    <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
                      No notices yet.
                    </p>
                  )}
                </div>
              </div>
            )}

            {activeTab === "gallery" && (
              <div className="space-y-6">
                <form
                  key={galleryEdit?.id ?? "new-gallery"}
                  onSubmit={uploadGalleryImage}
                  className="grid gap-4 rounded-xl border border-border bg-surface p-5 sm:grid-cols-2"
                >
                  <h2 className="font-serif text-2xl font-semibold sm:col-span-2">
                    {galleryEdit ? "Edit gallery image" : "Upload gallery image"}
                  </h2>
                  <input name="id" type="hidden" value={galleryEdit?.id ?? ""} readOnly />
                  {!galleryEdit && (
                    <label className="block text-sm font-medium">
                      Image
                      <input
                        name="image"
                        type="file"
                        accept="image/avif,image/jpeg,image/png,image/webp"
                        required
                        className={`${inputClass} mt-1`}
                      />
                    </label>
                  )}
                  <label className="block text-sm font-medium">
                    Category
                    <input
                      name="category"
                      required
                      maxLength={80}
                      defaultValue={galleryEdit?.category ?? ""}
                      className={`${inputClass} mt-1`}
                      placeholder="School events"
                    />
                  </label>
                  <label className="block text-sm font-medium sm:col-span-2">
                    Caption
                    <input
                      name="caption"
                      maxLength={240}
                      defaultValue={galleryEdit?.caption ?? ""}
                      className={`${inputClass} mt-1`}
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Display order
                    <input
                      name="sort_order"
                      type="number"
                      defaultValue={galleryEdit?.sort_order ?? 0}
                      className={`${inputClass} mt-1`}
                    />
                  </label>
                  <label className="flex min-h-11 items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      name="is_published"
                      defaultChecked={galleryEdit?.is_published ?? false}
                    />{" "}
                    Publish publicly
                  </label>
                  <div className="flex gap-2 sm:col-span-2">
                    <button className="min-h-11 w-fit rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
                      {galleryEdit ? "Update image" : "Upload image"}
                    </button>
                    {galleryEdit && (
                      <button
                        type="button"
                        className="min-h-11 rounded-md border border-border px-4 py-2"
                        onClick={() => setGalleryEdit(null)}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
                {gallery.length ? (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {gallery.map((image) => (
                      <article
                        key={image.id}
                        className="overflow-hidden rounded-xl border border-border bg-surface"
                      >
                        <img
                          src={publicImageUrl(image.image_path)}
                          alt={image.caption || `${image.category} photo`}
                          width={1200}
                          height={900}
                          loading="lazy"
                          className="aspect-[4/3] w-full object-cover"
                        />
                        <div className="space-y-2 p-4">
                          <h3 className="font-semibold">{image.caption || image.category}</h3>
                          <p className="text-xs text-muted-foreground">
                            {image.category} · {image.is_published ? "Published" : "Draft"}
                          </p>
                          <div className="flex gap-3">
                            <button
                              type="button"
                              className="text-sm underline"
                              onClick={() => setGalleryEdit(image)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="text-sm text-destructive underline"
                              onClick={() =>
                                void deleteRow(
                                  "gallery_images",
                                  image.id,
                                  "image",
                                  image.image_path,
                                )
                              }
                            >
                              Delete image
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
                    No gallery images uploaded.
                  </p>
                )}
              </div>
            )}

            {activeTab === "faculty" && (
              <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
                <form
                  key={facultyEdit?.id ?? "new-faculty"}
                  onSubmit={saveFaculty}
                  className="space-y-4 rounded-xl border border-border bg-surface p-5"
                >
                  <h2 className="font-serif text-2xl font-semibold">
                    {facultyEdit ? "Edit faculty profile" : "Add faculty profile"}
                  </h2>
                  <input name="id" type="hidden" value={facultyEdit?.id ?? ""} readOnly />
                  <label className="block text-sm font-medium">
                    Name
                    <input
                      name="name"
                      required
                      maxLength={120}
                      defaultValue={facultyEdit?.name ?? ""}
                      className={`${inputClass} mt-1`}
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Designation
                    <input
                      name="designation"
                      required
                      maxLength={120}
                      defaultValue={facultyEdit?.designation ?? ""}
                      className={`${inputClass} mt-1`}
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Category
                    <select
                      name="category"
                      value={facultyCategory}
                      onChange={(event) => setFacultyCategory(event.target.value)}
                      className={`${inputClass} mt-1`}
                    >
                      <option value="manager">Manager</option>
                      <option value="principal">Principal</option>
                      <option value="staff">Teacher / Staff</option>
                    </select>
                  </label>
                  <div className="space-y-2 text-sm font-medium">
                    <span>Photo</span>
                    {(facultyPhotoPreview || (!facultyRemovePhoto && facultyEdit?.photo_path)) && (
                      <img
                        src={facultyPhotoPreview ?? publicImageUrl(facultyEdit?.photo_path ?? null)}
                        alt="Selected staff photo preview"
                        width={160}
                        height={160}
                        className="size-40 rounded-lg border border-border bg-white object-contain p-2"
                      />
                    )}
                    <input
                      name="photo"
                      type="file"
                      accept="image/avif,image/jpeg,image/png,image/webp"
                      className={`${inputClass} mt-1`}
                      onChange={(event) => {
                        const file = event.target.files?.[0] ?? null;
                        setFacultyPhoto(file);
                        setFacultyRemovePhoto(false);
                        setFacultyPhotoPreview(file ? URL.createObjectURL(file) : null);
                      }}
                    />
                    <div className="flex gap-3">
                      {facultyEdit?.photo_path && (
                        <button
                          type="button"
                          className="text-sm underline"
                          onClick={() => {
                            setFacultyPhoto(null);
                            setFacultyPhotoPreview(null);
                            setFacultyRemovePhoto(true);
                          }}
                        >
                          Remove
                        </button>
                      )}
                      {facultyPhotoPreview && (
                        <button
                          type="button"
                          className="text-sm underline"
                          onClick={() => {
                            document
                              .querySelector<HTMLInputElement>('input[name="photo"]')
                              ?.click();
                          }}
                        >
                          Replace
                        </button>
                      )}
                    </div>
                  </div>
                  <label className="block text-sm font-medium">
                    Display order
                    <input
                      name="sort_order"
                      type="number"
                      defaultValue={facultyEdit?.sort_order ?? 0}
                      className={`${inputClass} mt-1`}
                    />
                  </label>
                  <label className="flex min-h-11 items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      name="is_published"
                      defaultChecked={facultyEdit?.is_published ?? false}
                    />{" "}
                    Show on website
                  </label>
                  <div className="flex gap-2">
                    <button className="min-h-11 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
                      {facultyEdit ? "Update profile" : "Save profile"}
                    </button>
                    {facultyEdit && (
                      <button
                        type="button"
                        className="min-h-11 rounded-md border border-border px-4 py-2"
                        onClick={() => {
                          setFacultyEdit(null);
                          setFacultyCategory("staff");
                          setFacultyPhoto(null);
                          setFacultyPhotoPreview(null);
                          setFacultyRemovePhoto(false);
                        }}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
                <div className="space-y-3">
                  <h2 className="font-serif text-2xl font-semibold">Faculty profiles</h2>
                  {faculty.length ? (
                    faculty.map((person) => (
                      <article
                        key={person.id}
                        className="flex items-center gap-4 rounded-xl border border-border bg-surface p-4"
                      >
                        <img
                          src={publicImageUrl(person.photo_path)}
                          alt=""
                          width={96}
                          height={96}
                          loading="lazy"
                          className="size-20 rounded-lg object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <h3 className="font-semibold">{person.name}</h3>
                          <p className="text-sm text-muted-foreground">
                            {person.designation} · {person.category}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {person.is_published ? "Published" : "Draft"}
                          </p>
                        </div>
                        <div className="flex gap-3">
                          <button
                            type="button"
                            className="text-sm underline"
                            onClick={() => {
                              setFacultyEdit(person);
                              setFacultyCategory(person.category ?? "staff");
                              setFacultyPhoto(null);
                              setFacultyPhotoPreview(null);
                              setFacultyRemovePhoto(false);
                            }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="text-sm text-destructive underline"
                            onClick={() =>
                              void deleteRow(
                                "staff",
                                person.id,
                                "faculty profile",
                                person.photo_path,
                              )
                            }
                          >
                            Delete
                          </button>
                        </div>
                      </article>
                    ))
                  ) : (
                    <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
                      No faculty profiles yet.
                    </p>
                  )}
                </div>
              </div>
            )}

            {activeTab === "events" && (
              <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
                <form
                  key={eventEdit?.id ?? "new-event"}
                  onSubmit={saveEvent}
                  className="space-y-4 rounded-xl border border-border bg-surface p-5"
                >
                  <h2 className="font-serif text-2xl font-semibold">
                    {eventEdit ? "Edit event" : "Create an event"}
                  </h2>
                  <input name="id" type="hidden" value={eventEdit?.id ?? ""} readOnly />
                  <label className="block text-sm font-medium">
                    Title
                    <input
                      name="title"
                      required
                      maxLength={160}
                      defaultValue={eventEdit?.title ?? ""}
                      className={`${inputClass} mt-1`}
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Description
                    <textarea
                      name="description"
                      maxLength={3000}
                      rows={4}
                      defaultValue={eventEdit?.description ?? ""}
                      className={`${inputClass} mt-1`}
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    Event date
                    <input
                      name="event_date"
                      type="date"
                      required
                      defaultValue={eventEdit?.event_date ?? ""}
                      className={`${inputClass} mt-1`}
                    />
                  </label>
                  <label className="flex min-h-11 items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      name="is_published"
                      defaultChecked={eventEdit?.is_published ?? false}
                    />{" "}
                    Publish publicly
                  </label>
                  <div className="flex gap-2">
                    <button className="min-h-11 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
                      {eventEdit ? "Update event" : "Save event"}
                    </button>
                    {eventEdit && (
                      <button
                        type="button"
                        className="min-h-11 rounded-md border border-border px-4 py-2"
                        onClick={() => setEventEdit(null)}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
                <div className="space-y-3">
                  <h2 className="font-serif text-2xl font-semibold">School events</h2>
                  {events.length ? (
                    events.map((item) => (
                      <article
                        key={item.id}
                        className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border bg-surface p-4"
                      >
                        <div>
                          <time
                            dateTime={item.event_date}
                            className="text-xs font-semibold text-primary"
                          >
                            {new Date(`${item.event_date}T00:00:00`).toLocaleDateString("en-IN")}
                          </time>
                          <h3 className="mt-1 font-semibold">{item.title}</h3>
                          <p className="mt-1 text-sm text-muted-foreground">{item.description}</p>
                          <p className="mt-2 text-xs text-muted-foreground">
                            {item.is_published ? "Published" : "Draft"}
                          </p>
                        </div>
                        <div className="flex gap-3">
                          <button
                            type="button"
                            className="text-sm underline"
                            onClick={() => setEventEdit(item)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="text-sm text-destructive underline"
                            onClick={() => void deleteRow("events", item.id, "event")}
                          >
                            Delete
                          </button>
                        </div>
                      </article>
                    ))
                  ) : (
                    <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
                      No events yet.
                    </p>
                  )}
                </div>
              </div>
            )}

            {activeTab === "activity" && (
              <div className="overflow-hidden rounded-xl border border-border bg-surface">
                <div className="border-b border-border px-5 py-4">
                  <h2 className="font-serif text-2xl font-semibold">Activity</h2>
                </div>
                <div className="divide-y divide-border">
                  {auditEntries.map((entry) => (
                    <div
                      key={entry.id}
                      className="grid gap-1 px-5 py-3 text-sm sm:grid-cols-[1fr_1fr_2fr]"
                    >
                      <span className="font-medium capitalize">{entry.action}</span>
                      <span className="text-muted-foreground">{entry.table_name}</span>
                      <span className="text-muted-foreground">
                        {entry.record_id ?? "—"} · {new Date(entry.created_at).toLocaleString()}
                      </span>
                    </div>
                  ))}
                  {auditEntries.length === 0 && (
                    <p className="p-8 text-center text-muted-foreground">
                      No activity recorded yet.
                    </p>
                  )}
                </div>
              </div>
            )}
          </section>
        )}
      </main>
      <Toaster position="top-right" richColors />
    </div>
  );
}
