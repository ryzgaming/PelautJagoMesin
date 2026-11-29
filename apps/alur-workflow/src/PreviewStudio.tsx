import { useCallback, useEffect, useState } from "react";
import { Box, ExternalLink, Eye, LogIn, RefreshCw } from "lucide-react";
import { api } from "./api";
import { sessionRecord, statusLabels, type Detail, type MachineSession } from "./features/machines/MachineStudio";
import "./preview.css";

type Preset = {
  id: string;
  label: string;
  url: string;
};

function isAllowedPreviewUrl(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.protocol === "https:") {
      return (
        url.hostname.endsWith(".pelautjagomesin.pages.dev") ||
        url.hostname === "pelautjagomesin.pages.dev" ||
        url.hostname.endsWith(".violetblackbird16.chatgpt.site") ||
        url.hostname === "claude.ai"
      );
    }
    if (url.protocol === "http:") {
      return url.hostname === "127.0.0.1" || url.hostname === "localhost";
    }
    return false;
  } catch {
    return false;
  }
}

function buildPresets(session: MachineSession | null): Preset[] {
  const presets: Preset[] = [];
  if (session?.result_url && isAllowedPreviewUrl(session.result_url)) {
    presets.push({
      id: "cloud-result",
      label: "Preview Cloud (Hasil Sesi)",
      url: session.result_url,
    });
  }
  presets.push(
    {
      id: "local-studio",
      label: "Studio Gelap 3D (Lokal :8766)",
      url: "http://127.0.0.1:8766/ui-workspace/index.html",
    },
    {
      id: "local-minimal",
      label: "UI Ringkas Minimal (Lokal :8766)",
      url: "http://127.0.0.1:8766/ui-workspace/minimal.html",
    },
    {
      id: "local-qa",
      label: "Lembar QA 8 Sudut (Lokal :8766)",
      url: "http://127.0.0.1:8766/agensi/produksi/tools/verification/render-qa.html",
    },
  );
  return presets;
}

export default function PreviewStudio({
  signed,
  authReady,
  onLogin,
  onAuthExpired,
  onOpenMachine,
}: {
  signed: boolean;
  authReady: boolean;
  onLogin: () => void;
  onAuthExpired: () => void;
  onOpenMachine: (id: string) => void;
}) {
  const [sessions, setSessions] = useState<MachineSession[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [detail, setDetail] = useState<Detail | null>(null);
  const [activeUrl, setActiveUrl] = useState<string>("http://127.0.0.1:8766/ui-workspace/index.html");
  const [draftUrl, setDraftUrl] = useState<string>("http://127.0.0.1:8766/ui-workspace/index.html");
  const [frameKey, setFrameKey] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const loadList = useCallback(async () => {
    if (!signed) return;
    setLoading(true);
    setError("");
    try {
      const data = await api("machines");
      const list = Array.isArray(data) ? data.map(sessionRecord) : [];
      setSessions(list);
      if (list.length > 0) {
        const preferred = list.find((s) => s.status === "review") || list[0];
        setSelectedId((prev) => (prev && list.some((x) => x.id === prev) ? prev : preferred.id));
      }
    } catch (e) {
      const err = e as { status?: number; message?: string };
      if (err?.status === 401) {
        onAuthExpired();
      } else {
        setError(err?.message || "Gagal memuat daftar sesi review.");
      }
    } finally {
      setLoading(false);
    }
  }, [signed, onAuthExpired]);

  useEffect(() => {
    if (signed) loadList();
  }, [signed, loadList]);

  useEffect(() => {
    if (!signed || !selectedId) return;
    let active = true;
    api("machines?id=" + encodeURIComponent(selectedId))
      .then((res: Detail) => {
        if (!active) return;
        setDetail(res);
        const presets = buildPresets(res.session);
        if (presets.length > 0) {
          setActiveUrl(presets[0].url);
          setDraftUrl(presets[0].url);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [signed, selectedId]);

  if (!authReady) {
    return (
      <section className="preview-studio">
        <div className="preview-empty">Memeriksa sesi masuk...</div>
      </section>
    );
  }

  if (!signed) {
    return (
      <section className="preview-studio">
        <div className="preview-empty">
          <Eye size={28} />
          <h2>Preview Review Privat</h2>
          <p>Masuk dengan akun pemilik Pelaut Jago Mesin untuk meninjau model 3D hasil produksi sebelum dipublikasikan ke katalog.</p>
          <button className="primary" onClick={onLogin}>
            <LogIn size={16} /> Masuk ke cloud
          </button>
        </div>
      </section>
    );
  }

  const currentSession = detail?.session || sessions.find((s) => s.id === selectedId) || null;
  const presets = buildPresets(currentSession);
  const safeFrameUrl = isAllowedPreviewUrl(activeUrl) ? activeUrl : "";

  return (
    <section className="preview-studio">
      <div className="preview-head">
        <div>
          <h1>
            <Eye size={20} /> Preview Review Model 3D
          </h1>
          <p>
            Tinjau langsung viewer 3D, UI ringkas, lembar QA 8 sudut, dan memori agen sebelum menyetujui rilis ke katalog.
          </p>
        </div>
        <div className="preview-controls">
          <button onClick={loadList} disabled={loading}>
            <RefreshCw size={15} /> {loading ? "Memuat..." : "Muat ulang daftar"}
          </button>
          {currentSession && (
            <button onClick={() => onOpenMachine(currentSession.id)}>
              <Box size={15} /> Buka detail di tab Mesin
            </button>
          )}
        </div>
      </div>

      {error && <p className="error" role="alert">{error}</p>}

      <div className="preview-layout">
        <div className="preview-stage">
          <div className="preview-presets">
            {presets.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={activeUrl === p.url}
                onClick={() => {
                  setActiveUrl(p.url);
                  setDraftUrl(p.url);
                  setFrameKey((k) => k + 1);
                }}
              >
                {p.label}
              </button>
            ))}
          </div>

          <form
            className="preview-toolbar"
            onSubmit={(e) => {
              e.preventDefault();
              if (isAllowedPreviewUrl(draftUrl.trim())) {
                setActiveUrl(draftUrl.trim());
                setFrameKey((k) => k + 1);
              } else {
                setError("URL preview harus berasal dari *.pelautjagomesin.pages.dev atau http://127.0.0.1 / localhost.");
              }
            }}
          >
            <input
              type="url"
              value={draftUrl}
              onChange={(e) => setDraftUrl(e.target.value)}
              placeholder="https://...pelautjagomesin.pages.dev/... atau http://127.0.0.1:8766/..."
            />
            <button type="submit">Muat</button>
            {safeFrameUrl && (
              <a className="btn" href={safeFrameUrl} target="_blank" rel="noreferrer">
                Buka Tab Baru <ExternalLink size={14} />
              </a>
            )}
          </form>

          {safeFrameUrl ? (
            <iframe
              key={frameKey + ":" + safeFrameUrl}
              className="preview-frame"
              src={safeFrameUrl}
              title={currentSession ? `Preview ${currentSession.brand} ${currentSession.model}` : "Preview Model 3D"}
            />
          ) : (
            <div className="preview-empty">URL preview belum dipilih atau tidak diizinkan.</div>
          )}
        </div>

        <aside className="preview-side">
          <div>
            <strong>Daftar Sesi Review ({sessions.length})</strong>
          </div>
          <div className="preview-session-list">
            {sessions.length === 0 ? (
              <p style={{ margin: 0, opacity: 0.75 }}>Belum ada sesi mesin.</p>
            ) : (
              sessions.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className="preview-session-item"
                  aria-current={s.id === selectedId ? "true" : undefined}
                  onClick={() => setSelectedId(s.id)}
                >
                  <span>
                    <strong>{s.brand} {s.model}</strong>
                  </span>
                  <span className="preview-badge">{statusLabels[s.status]}</span>
                </button>
              ))
            )}
          </div>

          {detail?.memory && detail.memory.length > 0 && (
            <>
              <div>
                <strong>Ringkasan Memori &amp; QA ({detail.memory.length} peran)</strong>
              </div>
              <div className="preview-memory-list">
                {detail.memory.map((m) => (
                  <div key={m.role} className="preview-memory-card">
                    <strong>{m.role} · {m.status}</strong>
                    <span>{m.summary}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </aside>
      </div>
    </section>
  );
}
