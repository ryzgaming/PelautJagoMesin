import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Box,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Eye,
  GripVertical,
  Info,
  LayoutGrid,
  Link2,
  LoaderCircle,
  LogIn,
  Palette,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  ShoppingBag,
  Trash2,
  UserRound,
  Video,
  X,
} from "lucide-react";
import { api, ApiError } from "../../api";
import PublisherPreview from "./PublisherPreview";
import UnifiedMachineLibrary from "./UnifiedMachineLibrary";
import {
  cloneDocument,
  documentError,
  documentSignature,
  normalizeDocument,
  machineTemplates,
  money,
  pageThemes,
  readPublisherEnvelope,
  safePublisherUrl,
  type MachineCard,
  type PublisherCandidate,
  type PublisherCard,
  type PublisherDocument,
  type PublisherEnvelope,
  type PublisherProduct,
} from "./publisher";
import "./publisher.css";

type Tab = "content" | "appearance" | "profile";
type Modal =
  | { kind: "add" }
  | { kind: "choose-machine" }
  | { kind: "edit"; card: PublisherCard; fresh: boolean }
  | { kind: "delete"; card: PublisherCard }
  | { kind: "publish" }
  | { kind: "reload" }
  | { kind: "preview" }
  | { kind: "register"; candidate: PublisherCandidate; addToPage?: boolean }
  | { kind: "trash" | "restore"; machineId: string; title: string };
type Props = {
  signed: boolean;
  authReady?: boolean;
  active?: boolean;
  section?: "halaman" | "penjualan" | "mesin";
  onOpenMachines?: (productId?: string) => void;
  requestedMachine?: { id: string; key: number };
  onOpenWorkflow?: () => void;
  requestedTab?: { tab: "profile" | "appearance"; key: number };
  onLogin: () => void;
  onAuthExpired: () => void;
  onOpenArtifacts?: () => void;
};
const labels: Record<Tab, string> = {
  content: "Konten",
  appearance: "Tampilan",
  profile: "Profil",
};
const tabIcons = {
  content: LayoutGrid,
  appearance: Palette,
  profile: UserRound,
};
const statusLabel: Record<string, string> = {
  paid: "Dibayar",
  pending: "Menunggu pembayaran",
  failed: "Gagal",
  expired: "Kedaluwarsa",
  cancelled: "Dibatalkan",
  refunded: "Dikembalikan",
  settlement: "Dibayar",
  capture: "Dibayar",
};
const date = (value: string | null) => {
  if (!value) return "Belum pernah ditayangkan";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? "Waktu tidak tersedia"
    : d.toLocaleString("id-ID");
};

function ModalFrame({
  title,
  children,
  onClose,
  busy = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  busy?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null,
      element = ref.current;
    const focusables = () =>
      Array.from(
        element?.querySelectorAll<HTMLElement>(
          'button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),a[href],[tabindex="0"]',
        ) || [],
      ).filter((x) => !x.hidden);
    const frame = requestAnimationFrame(() => focusables()[0]?.focus());
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        if (!busy) onClose();
      }
      if (e.key === "Tab") {
        const items = focusables(),
          first = items[0],
          last = items.at(-1);
        if (!first) {
          e.preventDefault();
          element?.focus();
        } else if (
          e.shiftKey &&
          (document.activeElement === first ||
            !element?.contains(document.activeElement))
        ) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    element?.addEventListener("keydown", key);
    return () => {
      cancelAnimationFrame(frame);
      element?.removeEventListener("keydown", key);
      if (previous?.isConnected) previous.focus();
    };
  }, [onClose, busy]);
  return (
    <div
      className="publisher-modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <section
        ref={ref}
        className="publisher-modal"
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <header className="publisher-modal-header">
          <h2>{title}</h2>
          <button
            type="button"
            className="publisher-icon-button"
            aria-label="Tutup dialog"
            onClick={onClose}
            disabled={busy}
          >
            <X size={20} />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}

function CardEditor({
  card,
  fresh,
  products,
  busy,
  onSave,
  onDelete,
  onClose,
}: {
  card: PublisherCard;
  fresh: boolean;
  products: PublisherProduct[];
  busy: boolean;
  onSave: (card: PublisherCard) => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const [edited, setEdited] = useState<PublisherCard>(card),
    [error, setError] = useState("");
  const machine = edited.type === "machine" ? edited : null,
    product = machine ? products.find((p) => p.id === machine.productId) : null;
  const change = (patch: Partial<PublisherCard>) =>
    setEdited((current) => ({ ...current, ...patch }) as PublisherCard);
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const next = {
      ...edited,
      title: edited.title.trim(),
      description: edited.description.trim(),
    };
    if (!next.title) {
      setError("Isi judul kartu.");
      return;
    }
    if (next.type !== "machine" && !safePublisherUrl(next.url.trim())) {
      setError("Gunakan URL http, https, mailto, atau tel yang valid.");
      return;
    }
    if (
      next.type === "machine" &&
      next.access === "paid" &&
      (!Number.isSafeInteger(next.priceIdr) || next.priceIdr < 1)
    ) {
      setError("Isi nominal rupiah bulat positif.");
      return;
    }
    onSave(next.type === "machine" ? next : { ...next, url: next.url.trim() });
  }
  return (
    <form onSubmit={submit}>
      <div className="publisher-modal-body">
        <fieldset disabled={busy} style={{ border: 0, padding: 0, margin: 0 }}>
          <label className="publisher-field">
            Judul kartu
            <input
              name="title"
              value={edited.title}
              maxLength={120}
              required
              onChange={(e) => change({ title: e.target.value })}
            />
          </label>
          <label className="publisher-field">
            Deskripsi singkat
            <textarea
              name="description"
              value={edited.description}
              maxLength={500}
              onChange={(e) => change({ description: e.target.value })}
            />
          </label>
          {machine ? (
            <>
              <p
                className="publisher-note"
                style={{ marginTop: 0, marginBottom: 18 }}
              >
                <Box size={17} />
                <span>
                  {product?.title || machine.productId}
                  <br />
                  <small>Model terdaftar · {machine.productId}</small>
                </span>
              </p>
              <div className="publisher-pair">
                <label className="publisher-field">
                  Akses
                  <select
                    name="access"
                    value={machine.access}
                    onChange={(e) => {
                      const access = e.target.value as "free" | "paid";
                      change({
                        access,
                        priceIdr:
                          access === "free"
                            ? 0
                            : machine.priceIdr || product?.price_idr || 1,
                      });
                    }}
                  >
                    <option value="free">Gratis</option>
                    <option value="paid">Berbayar</option>
                  </select>
                </label>
                <label className="publisher-field">
                  Harga (Rp)
                  <input
                    name="price"
                    type="number"
                    min="1"
                    max={Number.MAX_SAFE_INTEGER}
                    step="1"
                    required={machine.access === "paid"}
                    disabled={machine.access === "free" || busy}
                    value={machine.access === "paid" ? machine.priceIdr : ""}
                    placeholder="Gratis"
                    onChange={(e) =>
                      change({ priceIdr: Number(e.target.value) })
                    }
                  />
                </label>
              </div>
              <label className="publisher-field">
                Template workspace
                <select
                  name="template"
                  value={machine.template}
                  onChange={(e) =>
                    change({
                      template: e.target.value as MachineCard["template"],
                    })
                  }
                >
                  {machineTemplates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <small>
                  Pengaturan tampilan tidak mengubah model atau mekanismenya.
                </small>
              </label>
              {!product?.sourceReady && (
                <p className="publisher-info" style={{ marginBottom: 18 }}>
                  Sumber model belum siap. Kartu boleh disimpan sebagai draf
                  tersembunyi; publikasi menunggu sumber yang lengkap.
                </p>
              )}
            </>
          ) : (
            <label className="publisher-field">
              URL tujuan
              <input
                name="url"
                value={edited.type !== "machine" ? edited.url : ""}
                required
                maxLength={2048}
                placeholder="https://..."
                onChange={(e) => change({ url: e.target.value })}
              />
            </label>
          )}
          <label className="publisher-check">
            <input
              type="checkbox"
              name="visible"
              checked={edited.visible}
              disabled={busy || (machine !== null && !product?.sourceReady)}
              onChange={(e) => change({ visible: e.target.checked })}
            />
            <span>
              Tampilkan di halaman publik setelah perubahan ditayangkan.
            </span>
          </label>
          {machine && (
            <p className="publisher-info">
              Harga baru berlaku untuk pembelian berikutnya. Menyembunyikan
              kartu tidak menghapus akses pembeli yang sudah memilikinya.
            </p>
          )}
          {error && (
            <p role="alert" className="publisher-note">
              {error}
            </p>
          )}
        </fieldset>
      </div>
      <footer className="publisher-modal-footer">
        {!fresh ? (
          <button
            type="button"
            className="publisher-button danger"
            onClick={onDelete}
            disabled={busy}
          >
            <Trash2 size={16} />
            Hapus dari halaman
          </button>
        ) : (
          <span />
        )}
        <div>
          <button
            type="button"
            className="publisher-button ghost"
            onClick={onClose}
            disabled={busy}
          >
            Batal
          </button>
          <button
            className="publisher-button primary"
            type="submit"
            disabled={busy}
          >
            Terapkan ke draf
          </button>
        </div>
      </footer>
    </form>
  );
}

function CandidateReview({
  candidate,
  busy,
  dirty,
  error,
  onRegister,
  onClose,
}: {
  candidate: PublisherCandidate;
  busy: boolean;
  dirty: boolean;
  error: string;
  onRegister: () => void;
  onClose: () => void;
}) {
  const [reviewed, setReviewed] = useState(false);
  return (
    <>
      <div className="publisher-modal-body">
        <p>
          <strong>{candidate.title}</strong>
        </p>
        <p>
          Periksa model pada versi yang dikunci berikut sebelum menyetujuinya.
          Pendaftaran membuat kartu draf tersembunyi; model belum masuk halaman
          publik.
        </p>
        <div className="publisher-candidate-version">
          <span>{candidate.versionId}</span>
          <code>{candidate.commit}</code>
          <a
            className="publisher-button"
            href={candidate.sourceUrl}
            target="_blank"
            rel="noreferrer"
          >
            <ExternalLink size={16} />
            Periksa sumber versi ini
          </a>
        </div>
        <label className="publisher-check">
          <input
            type="checkbox"
            checked={reviewed}
            disabled={busy}
            onChange={(e) => setReviewed(e.target.checked)}
          />
          <span>
            Saya sudah meninjau versi ini dan menyetujui kesiapan model untuk
            didaftarkan.
          </span>
        </label>
        <p className="publisher-info">
          Setelah terdaftar, atur harga, template workspace, dan tampilkan
          kartunya sebelum menayangkan perubahan.
        </p>
        {!candidate.sourceReady && (
          <p className="publisher-note">
            Paket model versi ini belum tersedia pada layanan. Pendaftaran
            menunggu sumber siap.
          </p>
        )}
        {dirty && (
          <p className="publisher-note">
            Simpan perubahan draf terlebih dahulu, lalu buka kembali pendaftaran
            model ini.
          </p>
        )}
        {error && (
          <p className="publisher-note" role="alert">
            {error}
          </p>
        )}
      </div>
      <footer className="publisher-modal-footer">
        <span />
        <div>
          <button
            className="publisher-button ghost"
            onClick={onClose}
            disabled={busy}
          >
            Batal
          </button>
          <button
            className="publisher-button primary"
            onClick={onRegister}
            disabled={!reviewed || busy || dirty || !candidate.sourceReady}
          >
            {busy ? <LoaderCircle size={17} /> : <Check size={17} />}Daftarkan
            sebagai draf
          </button>
        </div>
      </footer>
    </>
  );
}

export default function PublisherStudio({
  signed,
  authReady = true,
  active = true,
  section = "halaman",
  onLogin,
  onAuthExpired,
  onOpenArtifacts,
  onOpenMachines,
  onOpenWorkflow,
  requestedTab,
  requestedMachine,
}: Props) {
  const [view, setView] = useState<PublisherEnvelope | null>(null),
    [document, setDocument] = useState<PublisherDocument | null>(null),
    [loading, setLoading] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [conflict, setConflict] = useState(false),
    [tab, setTab] = useState<Tab>("content"),
    [modal, setModal] = useState<Modal | null>(null),
    [dragged, setDragged] = useState<string | null>(null);
  useEffect(() => {
    if (requestedTab) setTab(requestedTab.tab);
  }, [requestedTab?.key]);
  const [machineVisited, setMachineVisited] = useState(section === "mesin");
  useEffect(() => {
    if (section === "mesin") setMachineVisited(true);
  }, [section]);
  const epoch = useRef(0),
    readController = useRef<AbortController | null>(null),
    lock = useRef(false),
    pending = useRef<{ key: string; id: string } | null>(null),
    alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      readController.current?.abort();
    };
  }, []);
  const close = useCallback(() => {
    if (!lock.current) setModal(null);
  }, []);
  const dirty =
    !!view &&
    !!document &&
    JSON.stringify(document) !== JSON.stringify(view.draft);
  const invalid = useMemo(
    () => (document && view ? documentError(document, view.products) : ""),
    [document, view],
  );
  const products = view?.products || [];
  const fail = useCallback(
    (e: unknown) => {
      if (e instanceof ApiError && e.status === 401) {
        onAuthExpired();
        return "Sesi berakhir. Masuk kembali untuk mengelola halaman.";
      }
      if (e instanceof ApiError && e.status === 409) {
        setConflict(true);
        return "Draf berubah di sesi lain. Perubahan Anda tetap ada di editor. Muat versi server sebelum menyimpan ulang.";
      }
      return (e as Error).message || "Perubahan belum dapat diproses.";
    },
    [onAuthExpired],
  );
  const load = useCallback(async () => {
    if (!signed) return;
    const generation = ++epoch.current;
    readController.current?.abort();
    const controller = new AbortController();
    readController.current = controller;
    setLoading(true);
    setError("");
    try {
      const result = readPublisherEnvelope(
        await api("publisher", undefined, true, controller.signal),
      );
      if (
        !alive.current ||
        generation !== epoch.current ||
        controller.signal.aborted
      )
        return;
      setView(result);
      setDocument(cloneDocument(result.draft));
      pending.current = null;
      setConflict(false);
      setNotice("");
    } catch (e) {
      if (!controller.signal.aborted && generation === epoch.current)
        setError(fail(e));
    } finally {
      if (generation === epoch.current) setLoading(false);
    }
  }, [signed, fail]);
  useEffect(() => {
    if (!signed) {
      epoch.current++;
      readController.current?.abort();
      setView(null);
      setDocument(null);
      setModal(null);
      pending.current = null;
      setLoading(false);
      return;
    }
    if (authReady && active && !view) void load();
  }, [signed, authReady, active]);
  useEffect(() => {
    const before = (event: BeforeUnloadEvent) => {
      if (dirty) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", before);
    return () => window.removeEventListener("beforeunload", before);
  }, [dirty]);
  function change(next: PublisherDocument) {
    if (lock.current) return;
    setDocument(next);
    setNotice("");
    setError("");
    setConflict(false);
  }
  function requestId(key: string) {
    if (pending.current?.key !== key)
      pending.current = { key, id: crypto.randomUUID() };
    return pending.current.id;
  }
  async function persist(publish: boolean) {
    if (lock.current || !view || !document) return;
    if (invalid) {
      setError(invalid);
      return;
    }
    lock.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    const generation = epoch.current,
      snapshot = normalizeDocument(document);
    let latest = view;
    try {
      if (JSON.stringify(snapshot) !== JSON.stringify(view.draft)) {
        const key = "save:" + view.revision + ":" + JSON.stringify(snapshot);
        latest = readPublisherEnvelope(
          await api("publisher", {
            action: "save",
            expectedRevision: view.revision,
            requestId: requestId(key),
            document: snapshot,
          }),
        );
        if (!alive.current || generation !== epoch.current) return;
        if (documentSignature(latest.draft) !== documentSignature(snapshot))
          throw new ApiError(
            "Draf server berbeda dari perubahan yang Anda simpan.",
            409,
          );
        pending.current = null;
        setView(latest);
        setDocument(cloneDocument(latest.draft));
      } else {
        setDocument(cloneDocument(view.draft));
      }
      if (publish) {
        const key = "publish:" + latest.revision;
        latest = readPublisherEnvelope(
          await api("publisher", {
            action: "publish",
            expectedRevision: latest.revision,
            requestId: requestId(key),
          }),
        );
        if (!alive.current || generation !== epoch.current) return;
        pending.current = null;
        setView(latest);
        setDocument(cloneDocument(latest.draft));
        setModal(null);
        setNotice("Perubahan berhasil ditayangkan di OrangMesin.");
      } else
        setNotice("Draf tersimpan di server. Halaman publik belum berubah.");
      setConflict(false);
    } catch (e) {
      if (alive.current && generation === epoch.current) setError(fail(e));
    } finally {
      lock.current = false;
      if (alive.current) setBusy(false);
    }
  }
  async function registerCandidate(candidate: PublisherCandidate, addToPage = false) {
    if (lock.current || !view || dirty || !candidate.sourceReady) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    const generation = epoch.current;
    try {
      const result = readPublisherEnvelope(
        await api("publisher", {
          action: "register",
          candidateId: candidate.id,
          versionId: candidate.versionId,
          reviewed: true,
          expectedRevision: view.revision,
          requestId: requestId(
            "register:" +
              view.revision +
              ":" +
              candidate.id +
              ":" +
              candidate.versionId,
          ),
        }),
      );
      if (!alive.current || generation !== epoch.current) return;
      pending.current = null;
      setView(result);
      setDocument(cloneDocument(result.draft));
      const addedCard = result.draft.items.find((item): item is MachineCard => item.type === "machine" && item.productId === candidate.productId);
      setModal(addToPage && addedCard ? {kind:"edit",card:{...addedCard,visible:true},fresh:false} : null);

      setConflict(false);
      setNotice(
        "Model terdaftar sebagai kartu draf tersembunyi. Atur kartu sebelum menayangkannya.",
      );
    } catch (e) {
      if (alive.current && generation === epoch.current) setError(fail(e));
    } finally {
      lock.current = false;
      if (alive.current) setBusy(false);
    }
  }
  async function archiveMachine(action: "trash" | "restore", machineId: string) {
    if (lock.current || !view || dirty) return;
    lock.current = true;
    setBusy(true); setError(""); setNotice("");
    const generation = epoch.current;
    try {
      const result = readPublisherEnvelope(await api("publisher", {
        action, machineId, expectedRevision: view.revision,
        requestId: requestId(action + ":" + view.revision + ":" + machineId),
      }));
      if (!alive.current || generation !== epoch.current) return;
      pending.current = null;
      setView(result); setDocument(cloneDocument(result.draft)); setModal(null); setConflict(false);
      setNotice(action === "trash" ? "Mesin dipindahkan ke Sampah. Sumber dan data pekerjaan tetap tersimpan." : "Mesin dipulihkan. Kartu halaman tetap tersembunyi sampai Anda menambahkannya kembali.");
    } catch (e) {
      if (alive.current && generation === epoch.current) setError(fail(e));
    } finally {
      lock.current = false;
      if (alive.current) setBusy(false);
    }
  }
  function edit(card: PublisherCard, fresh = false) {
    setModal({ kind: "edit", card: { ...card }, fresh });
  }
  function applyCard(card: PublisherCard) {
    if (!document) return;
    const exists = document.items.some((item) => item.id === card.id);
    change({
      ...document,
      items: exists
        ? document.items.map((item) => (item.id === card.id ? card : item))
        : [...document.items, card],
    });
    setModal(null);
  }
  function toggle(card: PublisherCard) {
    if (!document) return;
    if (
      card.type === "machine" &&
      !card.visible &&
      !products.find((p) => p.id === card.productId)?.sourceReady
    ) {
      setError("Sumber mesin belum siap untuk ditayangkan.");
      return;
    }
    change({
      ...document,
      items: document.items.map((item) =>
        item.id === card.id ? { ...item, visible: !item.visible } : item,
      ),
    });
  }
  function move(cardId: string, delta: number) {
    if (!document) return;
    const items = [...document.items],
      index = items.findIndex((item) => item.id === cardId),
      target = index + delta;
    if (index < 0 || target < 0 || target >= items.length) return;
    [items[index], items[target]] = [items[target], items[index]];
    change({ ...document, items });
  }
  function drop(targetId: string) {
    if (!document || !dragged) return;
    const items = [...document.items],
      from = items.findIndex((item) => item.id === dragged),
      to = items.findIndex((item) => item.id === targetId);
    if (from >= 0 && to >= 0 && from !== to) {
      const [item] = items.splice(from, 1);
      items.splice(to, 0, item);
      change({ ...document, items });
    }
    setDragged(null);
  }
  function newLink(type: "link" | "video") {
    edit(
      {
        id: crypto.randomUUID(),
        type,
        title: "",
        description: "",
        visible: false,
        url: "",
      },
      true,
    );
  }
  function newMachine(product: PublisherProduct, addToPage = false) {
    const existing = document?.items.find((item): item is MachineCard => item.type === "machine" && item.productId === product.id);
    if (existing) { edit({...existing,visible:addToPage && product.sourceReady ? true : existing.visible}); return; }
    edit(
      {
        id: crypto.randomUUID(),
        type: "machine",
        title: product.title,
        description: product.description || "",
        visible: addToPage && product.sourceReady,
        productId: product.id,
        access: product.is_free ? "free" : "paid",
        priceIdr: product.is_free ? 0 : product.price_idr || 1,
        template: product.workspace_template || "studio-dark",
      },
      true,
    );
  }
  const unusedProducts = products.filter(
    (p) =>
      !view?.archivedMachines?.some(machine => machine.productIds.includes(p.id)) &&
      !document?.items.some(
        (item) => item.type === "machine" && item.productId === p.id,
      ),
  );
  const renderedRows = (items: PublisherCard[]) => (
    <div className="publisher-list">
      {items.map((card) => (
        <article
          className={
            "publisher-row" + (dragged === card.id ? " is-dragging" : "")
          }
          key={card.id}
          draggable={!busy}
          onDragStart={(e) => {
            setDragged(card.id);
            e.dataTransfer.setData("text/plain", card.id);
            e.dataTransfer.effectAllowed = "move";
          }}
          onDragOver={(e) => {
            if (dragged) e.preventDefault();
          }}
          onDrop={(e) => {
            e.preventDefault();
            drop(card.id);
          }}
          onDragEnd={() => setDragged(null)}
        >
          <div className="publisher-reorder">
            <button
              type="button"
              aria-label={"Naikkan " + card.title}
              onClick={() => move(card.id, -1)}
              disabled={busy || document?.items[0]?.id === card.id}
            >
              <ChevronUp size={15} />
            </button>
            <GripVertical size={13} aria-hidden="true" />
            <button
              type="button"
              aria-label={"Turunkan " + card.title}
              onClick={() => move(card.id, 1)}
              disabled={busy || document?.items.at(-1)?.id === card.id}
            >
              <ChevronDown size={15} />
            </button>
          </div>
          <div className="publisher-thumb">
            {card.type === "machine" ? (
              <Box size={25} />
            ) : card.type === "video" ? (
              <Video size={23} />
            ) : (
              <Link2 size={23} />
            )}
          </div>
          <button
            type="button"
            className="publisher-row-copy"
            onClick={() =>
              card.type === "machine" && onOpenMachines
                ? onOpenMachines(card.productId)
                : edit(card)
            }
            disabled={busy}
          >
            <strong>{card.title}</strong>
            <small>
              {card.type === "machine"
                ? card.access === "free"
                  ? "Gratis"
                  : money(card.priceIdr)
                : card.type === "video"
                  ? "Video"
                  : "Tautan"}{" "}
              · {card.visible ? "Ditampilkan pada draf" : "Disembunyikan"}
            </small>
          </button>
          {card.type === "machine" && onOpenMachines ? (
            <span className="publisher-badge">
              {card.visible ? "Tampil" : "Tersembunyi"}
            </span>
          ) : (
            <>
              <button
                type="button"
                className="publisher-switch"
                role="switch"
                aria-checked={card.visible}
                aria-label={"Tampilkan " + card.title}
                onClick={() => toggle(card)}
                disabled={busy}
              >
                <span />
              </button>
            </>
          )}
          <button
            type="button"
            className="publisher-icon-button"
            aria-label={"Atur " + card.title}
            onClick={() =>
              card.type === "machine" && onOpenMachines
                ? onOpenMachines(card.productId)
                : edit(card)
            }
            disabled={busy}
          >
            <Pencil size={17} />
          </button>
        </article>
      ))}
    </div>
  );

  if (!authReady)
    return (
      <section className="publisher-studio" aria-label="Pengelola OrangMesin">
        <div className="publisher-login">
          <p role="status">Memeriksa akses pemilik…</p>
        </div>
      </section>
    );
  if (!signed)
    return (
      <section className="publisher-studio" aria-label="Pengelola OrangMesin">
        <div className="publisher-login publisher-card">
          <p className="publisher-eyebrow">ALUR / KELOLA ORANGMESIN</p>
          <h1>Halaman Anda. Kendali Anda.</h1>
          <p>
            Masuk sebagai pemilik untuk mengatur konten, harga, tampilan, dan
            publikasi mesin.
          </p>
          <button className="publisher-button primary" onClick={onLogin}>
            <LogIn size={17} />
            Masuk sebagai pemilik
          </button>
        </div>
      </section>
    );
  return (
    <section
      className="publisher-studio"
      aria-label="Pengelola OrangMesin"
      aria-busy={busy || loading}
    >
      <header className="publisher-header">
        <div>
          <p className="publisher-eyebrow">ALUR / ORANGMESIN</p>
          <h2>
            {section === "penjualan"
              ? "Penjualan"
              : section === "mesin"
                ? "Semua mesin"
                : "Kelola halaman publik"}
          </h2>
          <p>
            {dirty
              ? "Perubahan belum disimpan"
              : view
                ? view.publishedRevision < view.revision
                  ? "Draf tersimpan · belum ditayangkan"
                  : "Perubahan sudah ditayangkan"
                : "Memuat pengaturan…"}
            {view && (
              <span className="publisher-status-secondary">
                {" "}
                · Revisi {view.revision}
              </span>
            )}
          </p>
        </div>
        <div className="publisher-actions">
          <a
            className="publisher-button ghost publisher-public-link"
            href="/"
            target="_blank"
            rel="noreferrer"
            aria-label="Buka halaman publik"
          >
            <ExternalLink size={17} />
            <span>Lihat publik</span>
          </a>
          <button
            type="button"
            className="publisher-button"
            onClick={() => void persist(false)}
            disabled={!dirty || busy || loading || !!invalid}
          >
            <Save size={17} />
            Simpan draf
          </button>
          <button
            type="button"
            className="publisher-button primary"
            onClick={() => setModal({ kind: "publish" })}
            disabled={!document || busy || loading || !!invalid}
          >
            <Check size={17} />
            Tayangkan perubahan
          </button>
        </div>
      </header>
      {error && (
        <div className="publisher-error" role="alert">
          <p>{error}</p>
          {conflict ? (
            <button
              className="publisher-button"
              onClick={() => setModal({ kind: "reload" })}
              disabled={busy}
            >
              <RefreshCw size={16} />
              Muat versi server
            </button>
          ) : (
            !view && (
              <button
                className="publisher-button"
                onClick={() => void load()}
                disabled={loading}
              >
                <RefreshCw size={16} />
                Coba lagi
              </button>
            )
          )}
        </div>
      )}
      {notice && (
        <p className="publisher-notice" role="status">
          {notice}
        </p>
      )}
      {invalid && (
        <div className="publisher-error" role="status">
          <p>{invalid}</p>
        </div>
      )}
      {loading && !view ? (
        <div className="publisher-login">
          <p role="status">
            <LoaderCircle size={18} /> Memuat draf dan katalog…
          </p>
        </div>
      ) : document && view ? (
        <div
          className={
            "publisher-layout" + (section !== "halaman" ? " sales" : "")
          }
        >
          <main className="publisher-main">
            <div className="publisher-intro">
              <p className="publisher-eyebrow">
                {section === "penjualan"
                  ? "AKSES & TRANSAKSI"
                  : section === "mesin"
                    ? "KOLEKSI & PRODUKSI"
                    : "RUANG MILIK ANDA"}
              </p>
              <h1>
                {section === "penjualan"
                  ? "Penjualan dalam satu tempat."
                  : section === "mesin"
                    ? "Semua mesin. Satu tempat."
                    : "Satu halaman. Semua mesin."}
              </h1>
              <p>
                {section === "penjualan"
                  ? "Riwayat pembayaran yang tercatat pada layanan. Akses pembeli mengikuti status pembayaran yang terverifikasi."
                  : section === "mesin"
                    ? "Kelola mesin terdaftar, model dalam pengerjaan, versi sumber, dan akses publik dari daftar yang sama."
                    : "Susun koleksi, atur akses, dan tentukan apa yang dilihat pengunjung."}
              </p>
            </div>
            <div hidden={section !== "mesin"}>
              {section === "mesin" || machineVisited ? (
                <UnifiedMachineLibrary
                  active={active && section === "mesin"}
                  document={document}
                  products={products}
                  candidates={view.candidates || []}
                  busy={busy}
                  signed={signed}
                  authReady={authReady}
                  onLogin={onLogin}
                  onEdit={(card) => edit(card)}
                  onAdd={newMachine}
                  onAddToPage={(product) => newMachine(product, true)}
                  archivedMachines={view.archivedMachines || []}
                  onTrash={(machineId,title) => setModal({kind:"trash",machineId,title})}
                  onRestore={(machineId,title) => setModal({kind:"restore",machineId,title})}
                  onRegister={(candidate,addToPage) =>
                    setModal({ kind: "register", candidate, addToPage })
                  }
                  onOpenWorkflow={onOpenWorkflow}
                  requestedMachine={requestedMachine}
                />
              ) : null}
            </div>
            {section === "mesin" ? null : section === "penjualan" ? (
              <>
                <section className="publisher-card">
                  <div className="publisher-section-head">
                    <div>
                      <h2>Riwayat transaksi</h2>
                      <p>Menampilkan {view.orders.length} transaksi terbaru.</p>
                    </div>
                    <button
                      className="publisher-icon-button"
                      title="Muat ulang transaksi"
                      aria-label="Muat ulang transaksi"
                      onClick={() =>
                        dirty ? setModal({ kind: "reload" }) : void load()
                      }
                      disabled={loading || busy}
                    >
                      <RefreshCw size={18} />
                    </button>
                  </div>
                  {view.orders.length ? (
                    <div className="publisher-table-wrap">
                      <table className="publisher-table">
                        <thead>
                          <tr>
                            <th>Mesin</th>
                            <th>Nominal</th>
                            <th>Status</th>
                            <th>Waktu</th>
                          </tr>
                        </thead>
                        <tbody>
                          {view.orders.map((order) => (
                            <tr key={order.id}>
                              <td>
                                {products.find((p) => p.id === order.product_id)
                                  ?.title || order.product_id}
                                <br />
                                <small className="publisher-muted">
                                  {order.id.slice(0, 8)}
                                </small>
                              </td>
                              <td>{money(order.amount_idr)}</td>
                              <td>
                                <span
                                  className={
                                    "publisher-badge" +
                                    (["paid", "settlement", "capture"].includes(
                                      order.status,
                                    )
                                      ? " live"
                                      : "")
                                  }
                                >
                                  {statusLabel[order.status] || order.status}
                                </span>
                              </td>
                              <td>{date(order.created_at)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="publisher-empty">
                      <ShoppingBag size={35} />
                      <h2>Belum ada transaksi</h2>
                      <p>
                        Transaksi akan muncul setelah pembeli membuat pesanan
                        melalui halaman publik.
                      </p>
                    </div>
                  )}
                </section>
                <p className="publisher-note">
                  <Info size={17} />
                  Mengubah harga tidak mengubah nominal pesanan yang sudah
                  dibuat. Pengaturan harga tidak otomatis mengaktifkan layanan
                  pembayaran.
                </p>
              </>
            ) : (
              <>
                <div
                  className="publisher-tabs"
                  role="tablist"
                  aria-label="Pengaturan halaman"
                >
                  {(Object.keys(labels) as Tab[]).map((t) => {
                    const Icon = tabIcons[t];
                    return (
                      <button
                        type="button"
                        role="tab"
                        key={t}
                        aria-selected={tab === t}
                        onClick={() => setTab(t)}
                      >
                        <Icon size={17} />
                        {labels[t]}
                      </button>
                    );
                  })}
                </div>
                {tab === "content" && (
                  <>
                    <div className="publisher-section-head">
                      <div>
                        <h2>Konten halaman</h2>
                        <p>
                          {document.items.filter((item) => item.visible).length}{" "}
                          kartu ditampilkan ·{" "}
                          {
                            document.items.filter((item) => !item.visible)
                              .length
                          }{" "}
                          disembunyikan
                        </p>
                      </div>
                      <button
                        className="publisher-button ghost publisher-mobile-preview"
                        onClick={() => setModal({ kind: "preview" })}
                      >
                        <Eye size={16} />
                        Pratinjau
                      </button>
                    </div>
                    {renderedRows(document.items)}
                    {!document.items.length && (
                      <p className="publisher-note">
                        Belum ada konten. Tambahkan tautan atau kartu mesin.
                      </p>
                    )}
                    <button
                      className="publisher-add"
                      disabled={busy || document.items.length >= 100}
                      onClick={() => setModal({ kind: "add" })}
                    >
                      <Plus size={18} />
                      Tambah konten
                    </button>
                    <p className="publisher-note">
                      <GripVertical size={17} />
                      Geser kartu atau gunakan tombol naik/turun untuk mengubah
                      urutan.
                    </p>
                    {(onOpenMachines || onOpenArtifacts) && (
                      <button
                        className="publisher-button ghost"
                        onClick={() => (onOpenMachines || onOpenArtifacts)?.()}
                      >
                        <Box size={17} />
                        Kelola semua mesin dan versi
                      </button>
                    )}
                  </>
                )}
                {tab === "appearance" && (
                  <div className="publisher-stack">
                    <section className="publisher-card">
                      <div className="publisher-section-head">
                        <div>
                          <h2>Karakter halaman Anda</h2>
                          <p>Pilih template untuk halaman publik OrangMesin.</p>
                        </div>
                        <Palette size={22} />
                      </div>
                      <div className="publisher-swatches">
                        {pageThemes.map((theme) => (
                          <button
                            key={theme.id}
                            className="publisher-swatch"
                            aria-pressed={document.theme === theme.id}
                            disabled={busy}
                            onClick={() =>
                              change({ ...document, theme: theme.id })
                            }
                          >
                            <div
                              className={"publisher-swatch-picture " + theme.id}
                            >
                              <i />
                              <i />
                              <i />
                            </div>
                            <span>{theme.label}</span>
                          </button>
                        ))}
                      </div>
                    </section>
                    <section className="publisher-card">
                      <h2 style={{ marginBottom: 17 }}>Warna aksen</h2>
                      <div className="publisher-color-options">
                        {["#bbf36a", "#8bdfcd", "#b7b7ff", "#ffd184"].map(
                          (color) => (
                            <button
                              key={color}
                              className="publisher-color"
                              style={{ background: color }}
                              aria-label={"Aksen " + color}
                              aria-pressed={
                                document.accent.toLowerCase() === color
                              }
                              disabled={busy}
                              onClick={() =>
                                change({ ...document, accent: color })
                              }
                            />
                          ),
                        )}
                        <input
                          aria-label="Warna aksen khusus"
                          type="color"
                          value={document.accent}
                          disabled={busy}
                          onChange={(e) =>
                            change({ ...document, accent: e.target.value })
                          }
                        />
                      </div>
                    </section>
                    <p className="publisher-info">
                      Template halaman dan template workspace mesin diatur
                      terpisah. Untuk mengubah workspace satu mesin, buka
                      pengaturan kartunya.
                    </p>
                  </div>
                )}
                {tab === "profile" && (
                  <section className="publisher-card">
                    <div className="publisher-section-head">
                      <div>
                        <h2>Identitas OrangMesin</h2>
                        <p>Profil yang menyambut pengunjung Anda.</p>
                      </div>
                    </div>
                    <fieldset
                      disabled={busy}
                      style={{ border: 0, padding: 0, margin: 0 }}
                    >
                      <div className="publisher-pair">
                        <label className="publisher-field">
                          Nama halaman
                          <input
                            maxLength={80}
                            value={document.profile.name}
                            onChange={(e) =>
                              change({
                                ...document,
                                profile: {
                                  ...document.profile,
                                  name: e.target.value,
                                },
                              })
                            }
                          />
                        </label>
                        <label className="publisher-field">
                          Teks logo
                          <input
                            maxLength={8}
                            value={document.profile.logoText}
                            onChange={(e) =>
                              change({
                                ...document,
                                profile: {
                                  ...document.profile,
                                  logoText: e.target.value,
                                },
                              })
                            }
                          />
                        </label>
                      </div>
                      <label className="publisher-field">
                        Deskripsi halaman
                        <textarea
                          maxLength={500}
                          value={document.profile.bio}
                          onChange={(e) =>
                            change({
                              ...document,
                              profile: {
                                ...document.profile,
                                bio: e.target.value,
                              },
                            })
                          }
                        />
                      </label>
                      <label className="publisher-field">
                        Tautan YouTube
                        <input
                          type="url"
                          maxLength={2048}
                          value={document.profile.youtube}
                          placeholder="https://youtube.com/@..."
                          onChange={(e) =>
                            change({
                              ...document,
                              profile: {
                                ...document.profile,
                                youtube: e.target.value,
                              },
                            })
                          }
                        />
                      </label>
                      <label className="publisher-field">
                        Tautan Instagram
                        <input
                          type="url"
                          maxLength={2048}
                          value={document.profile.instagram}
                          placeholder="https://instagram.com/..."
                          onChange={(e) =>
                            change({
                              ...document,
                              profile: {
                                ...document.profile,
                                instagram: e.target.value,
                              },
                            })
                          }
                        />
                      </label>
                      <p className="publisher-note">
                        <Info size={17} />
                        Simpan draf untuk menyimpan di server. Tayangkan
                        perubahan saat profil siap dilihat pengunjung.
                      </p>
                    </fieldset>
                  </section>
                )}
              </>
            )}
          </main>
          {section === "halaman" && (
            <aside className="publisher-preview-rail">
              <div className="publisher-preview-sticky">
                <div className="publisher-preview-label">
                  <span>PRATINJAU DRAF</span>
                  <span className="publisher-badge">MOBILE</span>
                </div>
                <div className="publisher-device">
                  <div className="publisher-device-screen">
                    <PublisherPreview document={document} />
                  </div>
                </div>
                <p className="publisher-preview-caption">
                  Pratinjau mengikuti draf Anda.
                  <br />
                  Terakhir tayang: {date(view.publishedAt)}
                </p>
              </div>
            </aside>
          )}
        </div>
      ) : null}
      {modal && document && view && (
        <ModalFrame
          title={
            modal.kind === "trash" ? "Hapus mesin?" : modal.kind === "restore" ? "Pulihkan mesin?" : modal.kind === "edit"
              ? "Pengaturan konten"
              : modal.kind === "add"
                ? "Tambahkan ke halaman"
                : modal.kind === "choose-machine"
                  ? "Pilih mesin terdaftar"
                  : modal.kind === "delete"
                    ? "Hapus kartu dari draf?"
                    : modal.kind === "publish"
                      ? "Tayangkan perubahan?"
                      : modal.kind === "reload"
                        ? "Muat draf dari server?"
                        : modal.kind === "register"
                          ? "Daftarkan versi hasil review?"
                          : "Pratinjau draf"
          }
          onClose={close}
          busy={busy}
        >
          {(modal.kind === "trash" || modal.kind === "restore") && <>
            <div className="publisher-modal-body">
              <p><strong>{modal.title}</strong></p>
              <p>{modal.kind === "trash" ? "Pindahkan mesin ke Sampah dan hapus kartunya dari draf halaman. Berkas model, sumber GitHub, pekerjaan, dan akses pembeli tetap tersimpan. Mesin dapat dipulihkan." : "Kembalikan mesin ke daftar Mesin. Kartu halaman dipulihkan dalam keadaan tersembunyi; tidak otomatis ditayangkan."}</p>
              {modal.kind === "trash" && <p className="publisher-info">Mesin yang masih tayang perlu disembunyikan melalui Publikasi & akses, lalu Tayangkan perubahan terlebih dahulu.</p>}
              {dirty && <p className="publisher-note">Tutup dialog dan simpan draf terlebih dahulu agar perubahan Anda tidak tertimpa.</p>}
              {error && <p className="publisher-note" role="alert">{error}</p>}
            </div>
            <footer className="publisher-modal-footer"><span/><div><button className="publisher-button ghost" onClick={close} disabled={busy}>Batal</button><button className={"publisher-button " + (modal.kind === "trash" ? "danger" : "primary")} disabled={busy || dirty} onClick={()=>void archiveMachine(modal.kind as "trash" | "restore",modal.machineId)}>{busy ? "Memproses…" : modal.kind === "trash" ? "Pindahkan ke Sampah" : "Pulihkan mesin"}</button></div></footer>
          </>}
          {modal.kind === "edit" && (
            <CardEditor
              key={modal.card.id}
              card={modal.card}
              fresh={modal.fresh}
              products={products}
              busy={busy}
              onSave={applyCard}
              onDelete={() => setModal({ kind: "delete", card: modal.card })}
              onClose={close}
            />
          )}
          {modal.kind === "add" && (
            <div className="publisher-modal-body publisher-type-list">
              <button
                className="publisher-type-option"
                onClick={() => {
                  if (onOpenMachines) {
                    close();
                    onOpenMachines();
                  } else setModal({ kind: "choose-machine" });
                }}
              >
                <Box size={25} />
                <span>
                  <strong>Mesin</strong>
                  <small>
                    Model terdaftar, akses, harga, dan pilihan workspace.
                  </small>
                </span>
              </button>
              <button
                className="publisher-type-option"
                onClick={() => newLink("link")}
              >
                <Link2 size={25} />
                <span>
                  <strong>Tautan</strong>
                  <small>Kontak, media sosial, atau halaman lain.</small>
                </span>
              </button>
              <button
                className="publisher-type-option"
                onClick={() => newLink("video")}
              >
                <Video size={25} />
                <span>
                  <strong>Video</strong>
                  <small>Tautkan video pembelajaran atau demonstrasi.</small>
                </span>
              </button>
            </div>
          )}
          {modal.kind === "choose-machine" && (
            <div className="publisher-modal-body publisher-type-list">
              {unusedProducts.map((product) => (
                <button
                  key={product.id}
                  className="publisher-type-option"
                  onClick={() => newMachine(product)}
                >
                  <Box size={24} />
                  <span>
                    <strong>{product.title}</strong>
                    <small>
                      {product.sourceReady
                        ? "Sumber model tersedia"
                        : "Sumber model belum siap; kartu disimpan tersembunyi"}
                    </small>
                  </span>
                </button>
              ))}
              {!unusedProducts.length && (
                <div className="publisher-empty">
                  <Box size={32} />
                  <p>
                    Semua mesin terdaftar sudah memiliki kartu. Model berikutnya
                    dimulai dari Artefak dan proses review.
                  </p>
                  {(onOpenMachines || onOpenArtifacts) && (
                    <button
                      className="publisher-button"
                      onClick={() => {
                        close();
                        (onOpenMachines || onOpenArtifacts)?.();
                      }}
                    >
                      Buka semua mesin
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
          {modal.kind === "delete" && (
            <>
              <div className="publisher-modal-body">
                <p>
                  Hapus “{modal.card.title}” dari draf halaman? Model dan akses
                  pembeli tetap tersimpan. Halaman publik berubah setelah draf
                  ditayangkan.
                </p>
              </div>
              <footer className="publisher-modal-footer">
                <span />
                <div>
                  <button className="publisher-button ghost" onClick={close}>
                    Batal
                  </button>
                  <button
                    className="publisher-button danger"
                    onClick={() => {
                      change({
                        ...document,
                        items: document.items.filter(
                          (item) => item.id !== modal.card.id,
                        ),
                      });
                      close();
                    }}
                  >
                    Hapus dari halaman
                  </button>
                </div>
              </footer>
            </>
          )}
          {modal.kind === "publish" && (
            <>
              <div className="publisher-modal-body">
                <p>
                  Profil, urutan kartu, akses, harga, dan pilihan template
                  berikut akan tampil di OrangMesin.
                </p>
                <div className="publisher-publish-summary">
                  <div>
                    <span>Kartu terlihat</span>
                    <strong>
                      {document.items.filter((item) => item.visible).length}
                    </strong>
                  </div>
                  <div>
                    <span>Mesin gratis</span>
                    <strong>
                      {
                        document.items.filter(
                          (item) =>
                            item.type === "machine" &&
                            item.visible &&
                            item.access === "free",
                        ).length
                      }
                    </strong>
                  </div>
                  <div>
                    <span>Mesin berbayar</span>
                    <strong>
                      {
                        document.items.filter(
                          (item) =>
                            item.type === "machine" &&
                            item.visible &&
                            item.access === "paid",
                        ).length
                      }
                    </strong>
                  </div>
                  <div>
                    <span>Template halaman</span>
                    <strong>
                      {pageThemes.find((t) => t.id === document.theme)?.label}
                    </strong>
                  </div>
                </div>
                <p className="publisher-info">
                  {dirty
                    ? "Draf akan disimpan terlebih dahulu, lalu revisi yang sama ditayangkan."
                    : "Yang ditayangkan adalah draf server yang sedang Anda lihat."}{" "}
                  Akses pembeli lama tetap berlaku.
                </p>
                {error && (
                  <p className="publisher-note" role="alert">
                    {error}
                  </p>
                )}
              </div>
              <footer className="publisher-modal-footer">
                <span />
                <div>
                  <button
                    className="publisher-button ghost"
                    onClick={close}
                    disabled={busy}
                  >
                    Batal
                  </button>
                  <button
                    className="publisher-button primary"
                    onClick={() => void persist(true)}
                    disabled={busy || !!invalid}
                  >
                    {busy ? <LoaderCircle size={17} /> : <Check size={17} />}
                    Tayangkan sekarang
                  </button>
                </div>
              </footer>
            </>
          )}
          {modal.kind === "reload" && (
            <>
              <div className="publisher-modal-body">
                <p>
                  Perubahan yang belum disimpan pada editor ini akan diganti
                  dengan draf terbaru dari server. Gunakan Batal jika ingin
                  mempertahankan isian Anda.
                </p>
              </div>
              <footer className="publisher-modal-footer">
                <span />
                <div>
                  <button className="publisher-button ghost" onClick={close}>
                    Batal
                  </button>
                  <button
                    className="publisher-button primary"
                    onClick={() => {
                      close();
                      void load();
                    }}
                  >
                    Ganti dengan versi server
                  </button>
                </div>
              </footer>
            </>
          )}
          {modal.kind === "register" && (
            <CandidateReview
              key={modal.candidate.id}
              candidate={modal.candidate}
              busy={busy}
              dirty={dirty}
              error={error}
              onRegister={() => void registerCandidate(modal.candidate,modal.addToPage)}
              onClose={close}
            />
          )}
          {modal.kind === "preview" && (
            <div className="publisher-modal-body publisher-preview-modal">
              <PublisherPreview document={document} />
            </div>
          )}
        </ModalFrame>
      )}
    </section>
  );
}
