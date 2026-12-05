import { useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  ExternalLink,
  GitBranch,
  Pencil,
  Search,
  RefreshCw,
  Plus,
  Trash2,
  RotateCcw,
} from "lucide-react";
import { api } from "../../api";
import {
  sessionRecord,
  statusLabels,
  type MachineSession,
} from "../machines/MachineStudio";
import { alurBase } from "../../paths";
import ArtifactWorkspace from "../artifacts/ArtifactWorkspace";
import MachineModelWorkspace from "./MachineModelWorkspace";
import {isTempaDraftProduct} from "./review-runtime/assemble";
import {isObjectDraftProduct} from "./review-runtime/object-payload";
import {isRoomDraftProduct} from "./review-runtime/room-payload";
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
  type PublisherArchivedMachine,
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
  onAddToPage,
  onTrash,
  onRestore,
  archivedMachines = [],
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
  onAddToPage: (product: PublisherProduct) => void;
  onTrash: (machineId:string,title:string) => void;
  onRestore: (machineId:string,title:string) => void;
  archivedMachines?: PublisherArchivedMachine[];
  onRegister: (candidate: PublisherCandidate, addToPage?:boolean) => void;
  onOpenWorkflow?: () => void;
}) {
  const [registry, setRegistry] = useState<ArtifactRegistry | null>(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [retry, setRetry] = useState(0),
    [query, setQuery] = useState(""),
    [selected, setSelected] = useState(""),
    [detailTab, setDetailTab] = useState<"publication" | "source" | "sessions">(
      "source",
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
  const [showTrash,setShowTrash] = useState(false);
  const visibleEntries = entries.filter(entry => !archivedMachines.some(archived => archived.machineId === entry.id || (!!entry.product && archived.productIds.includes(entry.product.id)) || (!!entry.artifact && archived.artifactIds.includes(entry.artifact.id)) || (!!entry.candidate && archived.artifactIds.includes(entry.candidate.artifactId)) || entry.sessions?.some(session => archived.sessionKeys.includes(session.machine_key || session.id))));
  const filtered = visibleEntries.filter((entry) =>
    (entry.title + " " + entry.id + " " + (entry.artifact?.category || ""))
      .toLowerCase()
      .includes(query.toLowerCase().trim()),
  );
  const current = visibleEntries.find((entry) => entry.id === selected) || filtered[0];
  const card = document.items.find(
    (item): item is MachineCard =>
      item.type === "machine" && item.productId === current?.product?.id,
  );
  function choose(entry: MachineEntry) {
    const url = new URL(window.location.href);
    if (url.searchParams.has("machine")) {
      if (entry.artifact) url.searchParams.set("machine", entry.id);
      else url.searchParams.delete("machine");
      window.history.replaceState(window.history.state, "", url);
    }
    setSelected(entry.id);
    setFocusedSession(undefined);
    setDetailTab(
      entry.product || entry.artifact || entry.candidate ? "source" : "sessions",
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
        <span className="publisher-badge">{visibleEntries.length} mesin</span>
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
      <div className="machine-collection-tabs" aria-label="Koleksi mesin"><button className="publisher-button" aria-pressed={!showTrash} onClick={()=>setShowTrash(false)}><Box size={17}/>Semua mesin</button><button className="publisher-button" aria-pressed={showTrash} onClick={()=>setShowTrash(true)}><Trash2 size={17}/>Sampah ({archivedMachines.length})</button></div>
      {showTrash ? <section className="machine-trash" aria-label="Mesin di Sampah"><h2>Sampah</h2><p className="publisher-note">Mesin di sini dapat dipulihkan. Sumber model dan riwayat pekerjaan tetap tersimpan.</p>{archivedMachines.length ? archivedMachines.map(machine=><article className="machine-trash-row" key={machine.machineId}><div><strong>{machine.title}</strong><small>{new Date(machine.archivedAt).toLocaleDateString("id-ID")}</small></div><button className="publisher-button" disabled={busy} onClick={()=>onRestore(machine.machineId,machine.title)}><RotateCcw size={16}/>Pulihkan</button></article>):<p className="publisher-info">Sampah kosong.</p>}</section> : <div className="machine-library-layout">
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
                  {entry.artifact?.category && <small>{entry.artifact.category}</small>}
                  <small>
                    {entry.product
                      ? entryCard?.visible
                        ? "Kartu tampil pada draf"
                        : "Terdaftar · kartu tersembunyi"
                      : entry.artifact?.status === "incomplete"
                        ? isRoomDraftProduct(entry.id) ? "Draf · Kamar Mesin" : entry.id==="man-l2330h" ? "Draf · preview MAN R02" : isTempaDraftProduct(entry.id)||isObjectDraftProduct(entry.id) ? "Draf · preview geometri" : "Preview Alur belum tersedia"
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
            <div className="machine-detail-actions">
              <button className="publisher-button primary" disabled={busy || !!card?.visible || !(current.product?.sourceReady || (!current.product && current.candidate?.sourceReady && !current.candidate.registered))} onClick={()=>current.product ? onAddToPage(current.product) : current.candidate && onRegister(current.candidate,true)}>{card?.visible ? <Box size={17}/> : <Plus size={17}/>} {card?.visible ? "Sudah di draf halaman" : "Tambahkan ke halaman"}</button>
              <button className="publisher-button danger" disabled={busy} onClick={()=>onTrash(current.id,current.title)}><Trash2 size={17}/>Hapus mesin</button>
            </div>
            <p className="publisher-note">{card?.visible ? "Kartu ada di draf. Gunakan Tayangkan perubahan untuk memperbarui halaman publik." : current.product?.sourceReady || current.candidate?.sourceReady ? "Tambahkan mesin ke draf, atur harga dan akses, lalu tayangkan saat siap." : "Penambahan ke halaman menunggu paket sumber yang siap dan review model."}</p>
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
                {current.artifact && current.artifact.versions.length > 0 && registry ? (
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
                  <MachineModelWorkspace key={current.id} id={current.id} title={current.title} product={current.product} candidate={current.candidate} artifact={current.artifact} sessions={current.sessions} template={card?.template||current.product?.workspace_template||'studio-dark'}/>

                )}
              </>
            )}
          </section>
        ) : null}
      </div>}
    </div>
  );
}
