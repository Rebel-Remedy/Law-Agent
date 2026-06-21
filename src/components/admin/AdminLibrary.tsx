"use client";

import { useEffect, useState } from "react";

interface Doc {
  id: string;
  fileName: string;
  title: string | null;
  topic: string | null;
  jurisdiction: string | null;
  ingestionStatus: string;
  ingestionError: string | null;
  state: string;
  _count: { chunks: number };
}
interface Media {
  id: string;
  fileName: string;
  title: string | null;
  mediaType: string;
  ingestionStatus: string;
  state: string;
  playbackEnabled: boolean;
  _count: { segments: number };
}

export default function AdminLibrary() {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [media, setMedia] = useState<Media[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  async function load() {
    const d = await fetch("/api/admin/library").then((r) => r.json());
    setDocs(d.documents ?? []);
    setMedia(d.media ?? []);
  }
  useEffect(() => {
    load();
  }, []);

  async function upload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setUploading(true);
    const res = await fetch("/api/admin/library", { method: "POST", body: form });
    setUploading(false);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      alert(err.error || "Upload failed");
      return;
    }
    (e.target as HTMLFormElement).reset();
    load();
  }

  async function patch(id: string, kind: "document" | "media", body: Record<string, unknown>) {
    setBusy(id);
    await fetch(`/api/admin/library/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, ...body }),
    });
    setBusy(null);
    load();
  }

  return (
    <div className="space-y-8">
      <form onSubmit={upload} className="rounded-xl border bg-white p-4">
        <h3 className="font-semibold text-slate-900">Upload to private library</h3>
        <p className="mt-1 text-xs text-slate-500">
          Files are stored in private storage outside the web root. Supported:
          PDF, DOCX, TXT, MD, HTML, CSV, images (OCR), audio, video.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <input name="file" type="file" required className="text-sm" />
          <input name="title" placeholder="Title" className="rounded border px-2 py-1.5 text-sm" />
          <input name="topic" placeholder="Topic (e.g. landlord/tenant)" className="rounded border px-2 py-1.5 text-sm" />
          <input name="jurisdiction" placeholder="Jurisdiction (e.g. KS)" className="rounded border px-2 py-1.5 text-sm" />
        </div>
        <button disabled={uploading} className="mt-3 rounded bg-indigo-600 px-4 py-1.5 text-sm text-white disabled:opacity-50">
          {uploading ? "Uploading…" : "Upload"}
        </button>
      </form>

      <div>
        <h3 className="mb-2 font-semibold text-slate-900">Documents</h3>
        <div className="overflow-x-auto rounded-xl border bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-3 py-2">File</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Chunks</th>
                <th className="px-3 py-2">State</th>
                <th className="px-3 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {docs.map((d) => (
                <tr key={d.id} className="border-t align-top">
                  <td className="px-3 py-2">
                    <div className="font-medium">{d.title || d.fileName}</div>
                    <div className="text-xs text-slate-500">
                      {[d.topic, d.jurisdiction].filter(Boolean).join(" · ")}
                    </div>
                    {d.ingestionError && <div className="text-xs text-red-600">{d.ingestionError}</div>}
                  </td>
                  <td className="px-3 py-2">{d.ingestionStatus}</td>
                  <td className="px-3 py-2">{d._count.chunks}</td>
                  <td className="px-3 py-2">{d.state}</td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap gap-1">
                      <button disabled={busy === d.id} onClick={() => patch(d.id, "document", { action: "ingest" })} className="rounded bg-indigo-100 px-2 py-0.5 text-indigo-700">Ingest</button>
                      <button onClick={() => patch(d.id, "document", { action: "set_state", state: "TRUSTED" })} className="rounded bg-green-100 px-2 py-0.5 text-green-700">Trust</button>
                      <button onClick={() => patch(d.id, "document", { action: "set_state", state: "DISABLED" })} className="rounded bg-slate-100 px-2 py-0.5 text-slate-700">Disable</button>
                    </div>
                  </td>
                </tr>
              ))}
              {docs.length === 0 && (
                <tr><td className="px-3 py-3 text-slate-500" colSpan={5}>No documents.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h3 className="mb-2 font-semibold text-slate-900">Media</h3>
        <div className="overflow-x-auto rounded-xl border bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-3 py-2">File</th>
                <th className="px-3 py-2">Type</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Segments</th>
                <th className="px-3 py-2">Playback</th>
                <th className="px-3 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {media.map((m) => (
                <tr key={m.id} className="border-t">
                  <td className="px-3 py-2">{m.title || m.fileName}</td>
                  <td className="px-3 py-2">{m.mediaType}</td>
                  <td className="px-3 py-2">{m.ingestionStatus}</td>
                  <td className="px-3 py-2">{m._count.segments}</td>
                  <td className="px-3 py-2">{m.playbackEnabled ? "On" : "Off"}</td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap gap-1">
                      <button onClick={() => patch(m.id, "media", { action: "ingest" })} className="rounded bg-indigo-100 px-2 py-0.5 text-indigo-700">Transcribe</button>
                      <button onClick={() => patch(m.id, "media", { action: "set_state", state: "TRUSTED" })} className="rounded bg-green-100 px-2 py-0.5 text-green-700">Trust</button>
                      <button onClick={() => patch(m.id, "media", { action: "toggle_playback", playbackEnabled: !m.playbackEnabled })} className="rounded bg-slate-100 px-2 py-0.5 text-slate-700">Toggle play</button>
                    </div>
                  </td>
                </tr>
              ))}
              {media.length === 0 && (
                <tr><td className="px-3 py-3 text-slate-500" colSpan={6}>No media.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
