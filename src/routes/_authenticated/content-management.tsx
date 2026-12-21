import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

type ContentRow = Tables<"website_content">;
type Notice = Tables<"notices">;

export const Route = createFileRoute("/_authenticated/content-management")({
  head: () => ({
    meta: [
      { title: "Content Dashboard | Holy Faith School Champawat" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: ContentManagementPage,
});

function ContentManagementPage() {
  const [content, setContent] = useState<ContentRow[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [notices, setNotices] = useState<Notice[]>([]);
  const [noticeDrafts, setNoticeDrafts] = useState<
    Record<string, { title: string; detail: string }>
  >({});
  const [noticeTitle, setNoticeTitle] = useState("");
  const [noticeDetail, setNoticeDetail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    setError(null);
    const [contentResult, contentDraftResult, noticeResult, noticeDraftResult] = await Promise.all([
      supabase.from("website_content").select("*").order("section").order("label"),
      supabase.from("website_content_drafts").select("*"),
      supabase.from("notices").select("*").order("created_at", { ascending: false }),
      supabase.from("notice_drafts").select("*"),
    ]);
    if (
      contentResult.error ||
      contentDraftResult.error ||
      noticeResult.error ||
      noticeDraftResult.error
    ) {
      setError(
        contentResult.error?.message ??
          contentDraftResult.error?.message ??
          noticeResult.error?.message ??
          noticeDraftResult.error?.message ??
          "Could not load content.",
      );
    } else {
      setContent(contentResult.data);
      setNotices(noticeResult.data);
      const draftsByKey = new Map(
        contentDraftResult.data.map((draft) => [draft.content_key, draft.draft_value]),
      );
      setDrafts(
        Object.fromEntries(
          contentResult.data.map((row) => [
            row.id,
            draftsByKey.get(row.content_key) ?? row.published_value,
          ]),
        ),
      );
      setNoticeDrafts(
        Object.fromEntries(
          noticeResult.data.map((notice) => {
            const draft = noticeDraftResult.data.find((item) => item.notice_id === notice.id);
            return [
              notice.id,
              { title: draft?.title ?? notice.title, detail: draft?.detail ?? notice.detail },
            ];
          }),
        ),
      );
    }
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const updateContent = async (row: ContentRow, publish: boolean) => {
    const draftValue = drafts[row.id] ?? row.published_value;
    const { error: draftError } = await supabase.from("website_content_drafts").upsert(
      {
        content_key: row.content_key,
        draft_value: draftValue,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "content_key" },
    );
    if (draftError) {
      setError(draftError.message);
      return;
    }
    const { error: updateError } = publish
      ? await supabase
          .from("website_content")
          .update({
            published_value: draftValue,
            is_published: true,
            updated_at: new Date().toISOString(),
          })
          .eq("id", row.id)
      : { error: null };
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setMessage(publish ? `${row.label} published.` : `${row.label} saved as a draft.`);
    await load();
  };

  const unpublishContent = async (row: ContentRow) => {
    const { error: updateError } = await supabase
      .from("website_content")
      .update({ is_published: false })
      .eq("id", row.id);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setMessage(`${row.label} is no longer public.`);
    await load();
  };

  const createNotice = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    const { data: notice, error: insertError } = await supabase
      .from("notices")
      .insert({
        title: noticeTitle.trim(),
        detail: noticeDetail.trim(),
        is_published: false,
      })
      .select("id")
      .single();
    if (insertError) {
      setError(insertError.message);
      return;
    }
    const { error: draftError } = await supabase.from("notice_drafts").insert({
      notice_id: notice.id,
      title: noticeTitle.trim(),
      detail: noticeDetail.trim(),
    });
    if (draftError) {
      setError(draftError.message);
      return;
    }
    setNoticeTitle("");
    setNoticeDetail("");
    setMessage("Notice saved as a draft.");
    await load();
  };

  const saveNoticeDraft = async (notice: Notice) => {
    const draft = noticeDrafts[notice.id] ?? { title: notice.title, detail: notice.detail };
    const { error: updateError } = await supabase.from("notice_drafts").upsert(
      {
        notice_id: notice.id,
        title: draft.title.trim(),
        detail: draft.detail.trim(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "notice_id" },
    );
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setMessage("Notice draft saved.");
    await load();
  };

  const setNoticePublished = async (notice: Notice, isPublished: boolean) => {
    const draft = noticeDrafts[notice.id] ?? { title: notice.title, detail: notice.detail };
    const { error: draftError } = await supabase.from("notice_drafts").upsert(
      {
        notice_id: notice.id,
        title: draft.title.trim(),
        detail: draft.detail.trim(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "notice_id" },
    );
    if (draftError) {
      setError(draftError.message);
      return;
    }
    const { error: updateError } = await supabase
      .from("notices")
      .update({
        ...(isPublished ? { title: draft.title.trim(), detail: draft.detail.trim() } : {}),
        is_published: isPublished,
        updated_at: new Date().toISOString(),
      })
      .eq("id", notice.id);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setMessage(isPublished ? "Notice published." : "Notice unpublished.");
    await load();
  };

  const deleteNotice = async (notice: Notice) => {
    if (!window.confirm(`Permanently delete “${notice.title}”?`)) return;
    const { error: deleteError } = await supabase.from("notices").delete().eq("id", notice.id);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    setMessage("Notice deleted.");
    await load();
  };

  const sections = [...new Set(content.map((row) => row.section))];

  return (
    <main className="container-page py-8 md:py-10">
      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          Owner workspace
        </p>
        <h2 className="mt-2 font-serif text-3xl font-semibold text-[#4f1920]">Website content</h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
          Save a draft to keep edits private. Publish only when you are ready for visitors to see
          your changes.
        </p>
      </header>

      {error && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="mb-4 text-sm font-medium text-secondary">
          {message}
        </p>
      )}
      {loading ? (
        <p className="text-sm text-muted-foreground">Loading saved content…</p>
      ) : (
        <div className="space-y-8">
          {sections.map((section) => (
            <section
              key={section}
              id={sectionId(section)}
              className="scroll-mt-6 rounded-2xl border border-[#e3d8c5] bg-[#fffdf8] p-5 shadow-sm md:p-7"
            >
              <h3 className="mb-5 font-serif text-2xl font-semibold text-[#4f1920]">{section}</h3>
              <div className="grid gap-5">
                {content
                  .filter((row) => row.section === section)
                  .map((row) => (
                    <div key={row.id} className="rounded-xl border border-border/70 bg-white p-4">
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <label htmlFor={row.id} className="text-sm font-semibold">
                          {row.label}
                        </label>
                        <span className="text-xs text-muted-foreground">
                          {row.is_published ? "Published" : "Unpublished"}
                        </span>
                      </div>
                      <textarea
                        id={row.id}
                        value={drafts[row.id] ?? ""}
                        onChange={(event) =>
                          setDrafts((current) => ({ ...current, [row.id]: event.target.value }))
                        }
                        rows={row.content_key === "social_links" ? 4 : 3}
                        className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm leading-relaxed outline-none focus:border-primary"
                      />
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => void updateContent(row, false)}
                          className="rounded-md border border-[#8d6a53] px-3 py-2 text-sm font-medium text-[#59151f] hover:bg-[#f7f1e5]"
                        >
                          Save draft
                        </button>
                        <button
                          type="button"
                          onClick={() => void updateContent(row, true)}
                          className="rounded-md bg-[#59151f] px-3 py-2 text-sm font-semibold text-white hover:bg-[#70212c]"
                        >
                          Publish changes
                        </button>
                        {row.is_published && (
                          <button
                            type="button"
                            onClick={() => void unpublishContent(row)}
                            className="rounded-md border border-border px-3 py-2 text-sm hover:bg-muted"
                          >
                            Unpublish
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </section>
          ))}

          <section
            id="notices"
            className="scroll-mt-6 rounded-2xl border border-[#e3d8c5] bg-[#fffdf8] p-5 shadow-sm md:p-7"
          >
            <h3 className="font-serif text-2xl font-semibold text-[#4f1920]">
              Notices and announcements
            </h3>
            <form onSubmit={(event) => void createNotice(event)} className="mt-5 grid gap-3">
              <input
                required
                maxLength={160}
                value={noticeTitle}
                onChange={(event) => setNoticeTitle(event.target.value)}
                placeholder="Notice title"
                className="rounded-md border border-border bg-white px-3 py-2 text-sm"
              />
              <textarea
                required
                maxLength={2000}
                rows={3}
                value={noticeDetail}
                onChange={(event) => setNoticeDetail(event.target.value)}
                placeholder="Announcement details"
                className="rounded-md border border-border bg-white px-3 py-2 text-sm"
              />
              <button className="w-fit rounded-md bg-[#59151f] px-4 py-2 text-sm font-semibold text-white">
                Save notice draft
              </button>
            </form>
            <ul className="mt-6 space-y-3">
              {notices.map((notice) => (
                <li key={notice.id} className="rounded-lg border border-border bg-white p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="grid min-w-0 flex-1 gap-2">
                      <input
                        aria-label="Notice title"
                        value={noticeDrafts[notice.id]?.title ?? notice.title}
                        onChange={(event) =>
                          setNoticeDrafts((current) => ({
                            ...current,
                            [notice.id]: {
                              title: event.target.value,
                              detail: current[notice.id]?.detail ?? notice.detail,
                            },
                          }))
                        }
                        maxLength={160}
                        className="rounded border border-border px-2 py-1.5 text-sm font-semibold"
                      />
                      <textarea
                        aria-label="Notice details"
                        value={noticeDrafts[notice.id]?.detail ?? notice.detail}
                        onChange={(event) =>
                          setNoticeDrafts((current) => ({
                            ...current,
                            [notice.id]: {
                              title: current[notice.id]?.title ?? notice.title,
                              detail: event.target.value,
                            },
                          }))
                        }
                        maxLength={2000}
                        rows={3}
                        className="rounded border border-border px-2 py-1.5 text-sm"
                      />
                      <p className="mt-2 text-xs text-muted-foreground">
                        {notice.is_published ? "Published" : "Draft"}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void saveNoticeDraft(notice)}
                        className="rounded-md border border-border px-3 py-1.5 text-xs font-medium"
                      >
                        Save draft
                      </button>
                      <button
                        type="button"
                        onClick={() => void setNoticePublished(notice, !notice.is_published)}
                        className="rounded-md border border-border px-3 py-1.5 text-xs font-medium"
                      >
                        {notice.is_published ? "Unpublish" : "Publish"}
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteNotice(notice)}
                        className="rounded-md border border-destructive/40 px-3 py-1.5 text-xs text-destructive"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </main>
  );
}

function sectionId(section: string) {
  if (section === "Contact information") return "contact";
  if (section === "School information") return "school";
  if (section === "Admissions") return "admissions";
  return section.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-");
}
