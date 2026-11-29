import { useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  ExternalLink,
  GitBranch,
  Pencil,
  Search,
  RefreshCw,
} from "lucide-react";
import { api } from "../../api";
import {
  sessionRecord,
  statusLabels,
  type MachineSession,
} from "../machines/MachineStudio";
import { alurBase } from "../../paths";
import ArtifactWorkspace from "../artifacts/ArtifactWorkspace";
import SessionArtifacts from "../artifacts/SessionArtifacts";
import {
  readArtifactRegistry,
  type Artifact,
  type ArtifactRegistry,
} from "../artifacts/artifacts";
import {
  money,
  machineTemplates,
  type MachineCard,
  type PublisherCandidate,
  type PublisherDocument,
  type PublisherProduct,
} from "./publisher";

type MachineEntry = {
  id: string;
  title: string;
  product?: PublisherProduct;
  artifact?: Artifact;
  candidate?: PublisherCandidate;
  sessions?: MachineSession[];
};
/** Identity is explicit: never merge machines merely because their display names match. */
export function machineEntries(
  products: PublisherProduct[],
  artifacts: Artifact[],
  candidates: PublisherCandidate[],
  sessions: MachineSession[] = [],
): MachineEntry[] {
  const used = new Set<string>();
  const entries: MachineEntry[] = products.map((product) => {
    const candidate = candidates.find((c) => c.productId === product.id);
    const artifact = artifacts.find(
      (a) => a.id === (candidate?.artifactId || product.id),
    );
    if (artifact) used.add(artifact.id);
    return {
      id: product.id,
      title: product.title,
      product,
      artifact,
      candidate,
    };
  });
  entries.push(
    ...artifacts
      .filter((a) => !used.has(a.id))
      .map((artifact) => ({
        id: artifact.id,
        title: artifact.name,
        artifact,
        candidate: candidates.find((c) => c.artifactId === artifact.id),
      })),
  );
  for (const candidate of candidates) {
    if (
      !entries.some(
        (entry) =>
          entry.candidate?.id === candidate.id ||
          entry.product?.id === candidate.productId,
      )
    )
      entries.push({
        id: candidate.artifactId,
        title: candidate.title,
        candidate,
      });
  }
  const recentSessions = [...sessions].sort(
    (a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at),
  );
  for (const session of recentSessions) {
    let entry = entries.find(
      (e) =>
        (!!session.source_product &&
          e.product?.id === session.source_product) ||
        (!!session.machine_key && e.id === session.machine_key),
    );
    if (!entry) {
      const id = "session:" + (session.machine_key || session.id);
      entry = entries.find((e) => e.id === id);
      if (!entry) {
        entry = {
          id,
          title: session.brand + " " + session.model,
          sessions: [],
        };
        entries.push(entry);
      }
    }
    entry.sessions = [...(entry.sessions || []), session];
  }
  return entries;
}
export default function UnifiedMachineLibrary({
  document,
  products,
  candidates,
  busy,
  signed,
  authReady,
  onLogin,
  onEdit,
  onAdd,
  onRegister,
  onOpenWorkflow,
  requestedMachine,
  active = true,
}: {
  requestedMachine?: { id: string; key: number };
  active?: boolean;
  document: PublisherDocument;
  products: PublisherProduct[];
  candidates: PublisherCandidate[];
  busy: boolean;
  signed: boolean;
  authReady: boolean;
  onLogin: () => void;
  onEdit: (card: MachineCard) => void;
  onAdd: (product: PublisherProduct) => void;
  onRegister: (candidate: PublisherCandidate) => void;
  onOpenWorkflow?: () => void;
}) {
  const [registry, setRegistry] = useState<ArtifactRegistry | null>(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [retry, setRetry] = useState(0),
    [query, setQuery] = useState(""),
    [selected, setSelected] = useState(""),
    [detailTab, setDetailTab] = useState<"publication" | "source" | "sessions">(
      "publication",
    ),
    [sessions, setSessions] = useState<MachineSession[]>([]),
    [sessionError, setSessionError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    fetch(alurBase + "artifacts/registry.json", {
      credentials: "same-origin",
      signal: controller.signal,
    })
      .then(async (r) => {
        if (!r.ok)
          throw Error(
            "Versi model belum dapat dimuat (HTTP " + r.status + ").",
          );
        return readArtifactRegistry(await r.json());
      })
      .then((data) => {
        if (!controller.signal.aborted) setRegistry(data);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [retry]);
  useEffect(() => {
    if (!signed || !authReady) {
      setSessions([]);
      return;
    }
    if (!active) return;
    const controller = new AbortController();
    setSessionError("");
    api("machines", undefined, true, controller.signal)
      .then((data) => {
        if (!Array.isArray(data.sessions))
          throw Error("Daftar pekerjaan tidak valid.");
        if (!controller.signal.aborted)
          setSessions(data.sessions.map(sessionRecord));
      })
      .catch((e) => {
        if (!controller.signal.aborted) setSessionError(e.message);
      });
    return () => controller.abort();
  }, [signed, authReady, retry, active, requestedMachine?.key]);
  const entries = useMemo(
    () =>
      machineEntries(products, registry?.artifacts || [], candidates, sessions),
    [products, registry, candidates, sessions],
  );
  const appliedRequest = useRef<number | null>(null);
  const [focusedSession, setFocusedSession] = useState<string | undefined>();
  useEffect(() => {
    if (!requestedMachine || appliedRequest.current === requestedMachine.key)
      return;
    const entry = entries.find(
      (e) =>
        e.id === requestedMachine.id ||
        e.sessions?.some((session) => session.id === requestedMachine.id),
    );
    if (!entry) return;
    appliedRequest.current = requestedMachine.key;
    setSelected(entry.id);
    setQuery("");
    const session = entry.sessions?.find((s) => s.id === requestedMachine.id);
    setFocusedSession(session?.id);
    setDetailTab(
      session ? "sessions" : entry.product ? "publication" : "source",
    );
  }, [requestedMachine, entries]);
  const filtered = entries.filter((entry) =>
    (entry.title + " " + entry.id)
      .toLowerCase()
      .includes(query.toLowerCase().trim()),
  );
  const current = entries.find((entry) => entry.id === selected) || filtered[0];
  const card = document.items.find(
    (item): item is MachineCard =>
      item.type === "machine" && item.productId === current?.product?.id,
  );
  function choose(entry: MachineEntry) {
    setSelected(entry.id);
    setFocusedSession(undefined);
    setDetailTab(
      entry.product
        ? "publication"
        : entry.artifact || entry.candidate
          ? "source"
          : "sessions",
    );
  }
  return (
    <div className="machine-library">
      <div className="machine-library-toolbar">
        <label className="machine-library-search">
          <Search size={18} />
          <input
            aria-label="Cari mesin"
            placeholder="Cari nama atau identitas mesin…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelected("");
            }}
          />
        </label>
        <span className="publisher-badge">{entries.length} mesin</span>
        <button
          className="publisher-button ghost"
          aria-label="Muat ulang daftar mesin"
          onClick={() => setRetry((n) => n + 1)}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Muat ulang
        </button>
        {onOpenWorkflow && (
          <button className="publisher-button" onClick={onOpenWorkflow}>
            Buka Workflow
          </button>
        )}
      </div>
      {loading && (
        <p className="publisher-note" role="status">
          Memuat versi dan sumber model…
        </p>
      )}
      {error && (
        <div className="publisher-info" role="alert">
          {error} Mesin terdaftar tetap dapat dikelola.{" "}
          <button
            className="publisher-button ghost"
            onClick={() => setRetry((n) => n + 1)}
          >
            <RefreshCw size={15} />
            Muat ulang versi
          </button>
        </div>
      )}
      {sessionError && (
        <p className="publisher-info" role="alert">
          Hasil pekerjaan belum dapat dimuat: {sessionError}{" "}
          <button
            className="publisher-button ghost"
            onClick={() => setRetry((n) => n + 1)}
          >
            Coba lagi
          </button>
        </p>
      )}
      <div className="machine-library-layout">
        <aside className="machine-library-list" aria-label="Semua mesin">
          {filtered.map((entry) => {
            const entryCard = document.items.find(
              (item) =>
                item.type === "machine" && item.productId === entry.product?.id,
            );
            return (
              <button
                key={entry.id}
                className="machine-library-item"
                aria-pressed={current?.id === entry.id}
                onClick={() => choose(entry)}
              >
                <Box size={22} />
                <span>
                  <strong>{entry.title}</strong>
                  <small>
                    {entry.product
                      ? entryCard?.visible
                        ? "Kartu tampil pada draf"
                        : "Terdaftar · kartu tersembunyi"
                      : entry.artifact?.status === "incomplete"
                        ? "Sumber belum lengkap"
                        : entry.artifact || entry.candidate
                          ? "Draf · menunggu review"
                          : statusLabels[
                              entry.sessions?.[0]?.status || "queued"
                            ]}
                  </small>
                  {entry.artifact && (
                    <small>{entry.artifact.versions.length} versi sumber</small>
                  )}
                  {!!entry.sessions?.length && (
                    <small>{entry.sessions.length} sesi pekerjaan</small>
                  )}
                </span>
              </button>
            );
          })}
          {!filtered.length && (
            <p className="publisher-note">
              Tidak ada mesin yang cocok dengan pencarian.
            </p>
          )}
        </aside>
        {current ? (
          <section
            className="machine-library-detail"
            aria-label={"Detail " + current.title}
          >
            <header className="machine-library-heading">
              <div>
                <p className="publisher-eyebrow">
                  MESIN /{" "}
                  {current.product
                    ? "TERDAFTAR"
                    : current.artifact || current.candidate
                      ? "ARTEFAK"
                      : "PEKERJAAN"}
                </p>
                <h2>{current.title}</h2>
                <p>
                  {current.product?.description ||
                    current.artifact?.description}
                </p>
              </div>
              <span className="publisher-badge">
                {current.product
                  ? "Terdaftar"
                  : current.artifact?.status === "incomplete"
                    ? "Belum lengkap"
                    : current.artifact || current.candidate
                      ? "Menunggu review"
                      : statusLabels[current.sessions?.[0]?.status || "queued"]}
              </span>
            </header>
            <div
              className="publisher-tabs"
              role="tablist"
              aria-label="Detail mesin"
            >
              <button
                role="tab"
                aria-selected={detailTab === "publication"}
                onClick={() => setDetailTab("publication")}
              >
                <Pencil size={16} />
                Publikasi & akses
              </button>
              <button
                role="tab"
                aria-selected={detailTab === "source"}
                onClick={() => setDetailTab("source")}
              >
                <GitBranch size={16} />
                Model & versi
              </button>
              {!!current.sessions?.length && (
                <button
                  role="tab"
                  aria-selected={detailTab === "sessions"}
                  onClick={() => setDetailTab("sessions")}
                >
                  Hasil pekerjaan ({current.sessions.length})
                </button>
              )}
            </div>
            {detailTab === "sessions" ? (
              <div className="artifact-workspace artifact-embedded">
                <SessionArtifacts
                  signed={signed}
                  authReady={authReady}
                  onLogin={onLogin}
                  suppliedSessions={current.sessions || []}
                  initialSessionId={focusedSession}
                  onRefresh={() => setRetry((n) => n + 1)}
                />
              </div>
            ) : detailTab === "publication" ? (
              <div className="publisher-card">
                {current.product ? (
                  <>
                    <h3>Pengaturan kartu mesin</h3>
                    <p className="publisher-note">
                      {card
                        ? card.visible
                          ? "Kartu ditampilkan pada draf halaman."
                          : "Kartu disembunyikan pada draf halaman."
                        : "Mesin terdaftar belum memiliki kartu halaman."}{" "}
                      Perubahan publik berlaku setelah Anda menayangkannya.
                    </p>
                    {card && (
                      <div className="publisher-publish-summary">
                        <div>
                          <span>Akses</span>
                          <strong>
                            {card.access === "free"
                              ? "Gratis"
                              : money(card.priceIdr)}
                          </strong>
                        </div>
                        <div>
                          <span>Workspace</span>
                          <strong>
                            {
                              machineTemplates.find(
                                (t) => t.id === card.template,
                              )?.label
                            }
                          </strong>
                        </div>
                      </div>
                    )}
                    <button
                      className="publisher-button primary"
                      disabled={busy}
                      onClick={() =>
                        card ? onEdit(card) : onAdd(current.product!)
                      }
                    >
                      <Pencil size={16} />
                      {card
                        ? "Atur publikasi, harga & tampilan"
                        : "Tambahkan kartu ke draf"}
                    </button>
                    {!current.product.sourceReady && (
                      <p className="publisher-note">
                        Sumber model belum siap ditayangkan. Kartu dapat tetap
                        disimpan tersembunyi.
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <h3>Model belum masuk koleksi terdaftar</h3>
                    <p className="publisher-note">
                      Tinjau model dan versi sumber, lalu setujui versi yang
                      siap. Pendaftaran membuat kartu draf tersembunyi; tidak
                      menayangkan model otomatis.
                    </p>
                    {current.candidate ? (
                      <button
                        className="publisher-button primary"
                        disabled={busy || current.candidate.registered}
                        onClick={() => onRegister(current.candidate!)}
                      >
                        {current.candidate.registered
                          ? "Sudah terdaftar"
                          : "Review & daftarkan"}
                      </button>
                    ) : (
                      <p className="publisher-info">
                        Belum ada versi kandidat siap pendaftaran untuk mesin
                        ini. Lanjutkan pekerjaan dan lengkapi sumbernya melalui
                        Workflow.
                      </p>
                    )}
                  </>
                )}
              </div>
            ) : (
              <>
                {current.artifact && registry ? (
                  <ArtifactWorkspace
                    key={current.artifact.id}
                    embedded
                    artifactId={current.artifact.id}
                    suppliedRegistry={registry}
                    signed={signed}
                    authReady={authReady}
                    onLogin={onLogin}
                  />
                ) : (
                  <div className="publisher-card">
                    <h3>
                      {current.product
                        ? "Workspace mesin terdaftar"
                        : "Versi sumber belum tersedia"}
                    </h3>
                    <p className="publisher-note">
                      Riwayat versi sumber belum terdaftar pada Artefak untuk
                      mesin ini.
                    </p>
                    {current.candidate && (
                      <a
                        className="publisher-button"
                        href={current.candidate.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <ExternalLink size={16} />
                        Buka sumber kandidat
                      </a>
                    )}
                    {current.product?.sourceReady ? (
                      <a
                        className="publisher-button"
                        href={
                          "/workspace.html?product=" +
                          encodeURIComponent(current.product.id) +
                          "&template=" +
                          encodeURIComponent(
                            card?.template ||
                              current.product.workspace_template ||
                              "studio-dark",
                          )
                        }
                        target="_blank"
                        rel="noreferrer"
                      >
                        <ExternalLink size={16} />
                        Buka workspace
                      </a>
                    ) : (
                      <p className="publisher-info">
                        Model dapat dibuka setelah paket sumber atau tautan
                        hasil pekerjaan tersedia.
                      </p>
                    )}
                  </div>
                )}
              </>
            )}
          </section>
        ) : null}
      </div>
    </div>
  );
}
