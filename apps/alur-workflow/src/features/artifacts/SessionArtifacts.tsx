import { useEffect, useState } from "react";
import { ExternalLink, RefreshCw } from "lucide-react";
import { api } from "../../api";
import {
  sessionRecord,
  detailRecord,
  statusLabels,
  type MachineSession,
  type Detail,
} from "../machines/MachineStudio";
export function reviewLink(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const u = new URL(value);
    return u.protocol === "https:" && !u.username && !u.password
      ? u.href
      : null;
  } catch {
    return null;
  }
}
export default function SessionArtifacts({
  signed,
  authReady,
  onLogin,
  onOpenMachine,
  suppliedSessions,
  initialSessionId,
  onRefresh,
}: {
  suppliedSessions?: MachineSession[];
  initialSessionId?: string;
  onRefresh?: () => void;
  signed: boolean;
  authReady: boolean;
  onLogin?: () => void;
  onOpenMachine?: (id: string) => void;
}) {
  const [sessions, setSessions] = useState<MachineSession[]>([]),
    [selected, setSelected] = useState(""),
    [detail, setDetail] = useState<Detail | null>(null),
    [error, setError] = useState(""),
    [refresh, setRefresh] = useState(0),
    [loading, setLoading] = useState(false);
  useEffect(() => {
    if (initialSessionId) setSelected(initialSessionId);
  }, [initialSessionId]);
  useEffect(() => {
    if (suppliedSessions) {
      setSessions(suppliedSessions);
      setSelected((id) =>
        suppliedSessions.some((s) => s.id === id)
          ? id
          : suppliedSessions[0]?.id || "",
      );
      return;
    }
    setSessions([]);
    setDetail(null);
    setError("");
    if (!signed || !authReady) return;
    const controller = new AbortController();
    setLoading(true);
    api("machines", undefined, true, controller.signal)
      .then((data) => {
        if (
          typeof data.account_id !== "string" ||
          !Array.isArray(data.sessions)
        )
          throw Error("Daftar sesi tidak valid.");
        const rows = data.sessions.map(sessionRecord);
        setSessions(rows);
        setSelected((id) =>
          rows.some((s: MachineSession) => s.id === id)
            ? id
            : rows.find((s: MachineSession) => s.status === "review")?.id ||
              rows[0]?.id ||
              "",
        );
      })
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [signed, authReady, refresh, suppliedSessions, initialSessionId]);
  useEffect(() => {
    setDetail(null);
    setError("");
    if (!signed || !authReady || !selected) return;
    const controller = new AbortController();
    api(
      "machines?id=" + encodeURIComponent(selected),
      undefined,
      true,
      controller.signal,
    )
      .then((data) => {
        if (!controller.signal.aborted) setDetail(detailRecord(data));
      })
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      });
    return () => controller.abort();
  }, [signed, authReady, selected, refresh]);
  const link = reviewLink(detail?.session.result_url);
  if (!authReady) return <p role="status">Memeriksa akses sesi…</p>;
  if (!signed)
    return (
      <div className="artifact-notice">
        <p>
          Masuk untuk melihat hasil pekerjaan dan catatan agen milik akunmu.
        </p>
        {onLogin && <button onClick={onLogin}>Masuk</button>}
      </div>
    );
  return (
    <section
      className="artifact-session-results"
      aria-label="Hasil sesi produksi"
    >
      <div className="artifact-session-header">
        <div>
          <h3>Hasil pekerjaan</h3>
          <p>
            Riwayat sesi tetap tersedia. Tautan lama belum tentu merupakan
            artefak GitHub yang terverifikasi.
          </p>
        </div>
        <button
          onClick={() => {
            setRefresh((n) => n + 1);
            onRefresh?.();
          }}
          aria-label="Muat ulang hasil pekerjaan"
          disabled={loading}
        >
          <RefreshCw size={16} />
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {loading ? (
        <p role="status">Memuat sesi…</p>
      ) : !sessions.length ? (
        <p>Belum ada sesi produksi tersimpan.</p>
      ) : (
        <>
          <label>
            Sesi produksi
            <select
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
            >
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.brand} {s.model} · {statusLabels[s.status]}
                </option>
              ))}
            </select>
          </label>
          {detail && (
            <div className="artifact-session-detail">
              <div className="artifact-handoff-actions">
                {link && (
                  <a href={link} target="_blank" rel="noreferrer">
                    Buka hasil sesi <ExternalLink size={15} />
                  </a>
                )}
                {onOpenMachine && (
                  <button onClick={() => onOpenMachine(detail.session.id)}>
                    Detail & revisi pekerjaan
                  </button>
                )}
              </div>
              {!link && (
                <p>Belum ada tautan HTTPS hasil review yang dapat dibuka.</p>
              )}
              {detail.memory.map((m) => (
                <details key={m.role + ":" + m.revision}>
                  <summary>
                    {m.role} · {m.status}
                  </summary>
                  <p>{m.summary}</p>
                  {m.open_questions.length > 0 && (
                    <ul>
                      {m.open_questions.map((q, i) => (
                        <li key={i}>{q}</li>
                      ))}
                    </ul>
                  )}
                </details>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
