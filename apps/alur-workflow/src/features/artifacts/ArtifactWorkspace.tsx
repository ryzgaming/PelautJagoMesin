import { useEffect, useState } from "react";
import {
  Box,
  GitBranch,
  ExternalLink,
  Copy,
  Download,
  RefreshCw,
  Columns2,
  FileText,
  Eye,
  X,
} from "lucide-react";
import { alurBase } from "../../paths";
import {
  makeHandoff,
  providers,
  readArtifactRegistry,
  type ArtifactRegistry,
} from "./artifacts";
import "./artifacts.css";
import SessionArtifacts from "./SessionArtifacts";

const labels: Record<string, string> = {
  package: "Paket lengkap",
  model: "Model & inventaris",
  master: "Master Blender",
  production: "Generator & input",
  runtime: "Runtime & efek",
  ui: "UI workspace",
  references: "Referensi",
  qa: "Bukti QA",
  handoff: "Instruksi AI",
};
export default function ArtifactWorkspace({
  onClose,
  signed = false,
  authReady = true,
  onLogin,
  onOpenMachine,
  embedded = false,
  artifactId,
  suppliedRegistry,
}: {
  embedded?: boolean;
  artifactId?: string;
  suppliedRegistry?: ArtifactRegistry;
  onClose?: () => void;
  signed?: boolean;
  authReady?: boolean;
  onLogin?: () => void;
  onOpenMachine?: (id: string) => void;
}) {
  const [registry, setRegistry] = useState<ArtifactRegistry | null>(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [retry, setRetry] = useState(0);
  const [selected, setSelected] = useState(""),
    [selectedVersion, setSelectedVersion] = useState(""),
    [compareVersion, setCompareVersion] = useState(""),
    [compare, setCompare] = useState(false),
    [tab, setTab] = useState<"preview" | "source" | "handoff" | "sessions">(
      "preview",
    );
  const [provider, setProvider] = useState<string>(providers[0]),
    [task, setTask] = useState(""),
    [message, setMessage] = useState("");
  useEffect(() => {
    if (suppliedRegistry) {
      setRegistry(suppliedRegistry);
      setLoading(false);
      setError("");
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError("");
    fetch(alurBase + "artifacts/registry.json", {
      credentials: "same-origin",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok)
          throw new Error(
            response.status === 401 || response.status === 403
              ? "Masuk kembali sebagai admin untuk membuka artefak."
              : `Daftar artefak belum tersedia (HTTP ${response.status}).`,
          );
        return readArtifactRegistry(await response.json());
      })
      .then((data) => setRegistry(data))
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [retry, suppliedRegistry]);
  const artifact =
    registry?.artifacts.find((a) => a.id === (artifactId || selected)) ||
    (!artifactId ? registry?.artifacts[0] : undefined);
  useEffect(() => {
    setSelectedVersion("");
    setCompareVersion("");
    setCompare(false);
    setMessage("");
    setTask("");
    setTab("preview");
  }, [artifactId]);
  const version =
    artifact?.versions.find((v) => v.id === selectedVersion) ||
    artifact?.versions.at(-1);
  const previous =
    artifact?.versions.find((v) => v.id === compareVersion) ||
    artifact?.versions[0];
  const comparable = !!version && !!previous && version.id !== previous.id;
  let handoff = "";
  if (registry && artifact && version?.sourceVerified)
    handoff = makeHandoff(registry, artifact, version, provider, task);
  function choose(id: string) {
    setSelected(id);
    setSelectedVersion("");
    setCompareVersion("");
    setCompare(false);
    setMessage("");
    setTask("");
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(handoff);
      setMessage(
        "Instruksi serah terima disalin. Tempelkan ke AI yang dipilih.",
      );
    } catch {
      setMessage(
        "Clipboard tidak tersedia. Gunakan Unduh instruksi atau salin teks di bawah.",
      );
    }
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob([handoff], { type: "text/markdown;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `handoff-${artifact?.id}-${version?.id}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage(
      "Instruksi diunduh; tugas belum dikirim otomatis ke penyedia AI.",
    );
  }
  return (
    <section
      className={"artifact-workspace" + (embedded ? " artifact-embedded" : "")}
      aria-label="Artefak mesin"
    >
      {!embedded && (
        <header className="artifact-header">
          <div>
            <p className="artifact-eyebrow">ALUR / ARTEFAK</p>
            <h1>Model bersama. Versi yang jelas.</h1>
            <p>
              Periksa hasil, buka sumber GitHub, lalu lanjutkan dengan AI
              pilihanmu.
            </p>
          </div>
          {onClose && (
            <button onClick={onClose} aria-label="Tutup artefak">
              <X size={20} />
            </button>
          )}
        </header>
      )}
      {loading ? (
        <p className="artifact-notice" role="status">
          Memuat artefak GitHub…
        </p>
      ) : error ? (
        <div className="artifact-notice" role="alert">
          <p>{error}</p>
          <button onClick={() => setRetry((n) => n + 1)}>
            <RefreshCw size={16} />
            Coba lagi
          </button>
        </div>
      ) : (
        <div className="artifact-layout">
          {!embedded && (
            <aside className="artifact-library" aria-label="Daftar artefak">
              <div className="artifact-library-title">
                <Box size={18} />
                <strong>Model mesin</strong>
                <span>{registry?.artifacts.length}</span>
              </div>
              {registry?.artifacts.map((a) => (
                <button
                  key={a.id}
                  className="artifact-item"
                  aria-pressed={artifact?.id === a.id}
                  onClick={() => choose(a.id)}
                >
                  <Box size={21} />
                  <span>
                    <strong>{a.name}</strong>
                    <small>
                      {a.status === "incomplete"
                        ? "Sumber belum lengkap"
                        : "Draf · belum di katalog"}
                    </small>
                  </span>
                </button>
              ))}
              <p className="artifact-library-note">
                Sumber bersama di GitHub. Persetujuan katalog tetap melalui
                pemilik.
              </p>
            </aside>
          )}
          {artifact && (
            <main className="artifact-main">
              <div className="artifact-heading">
                <div>
                  <h2>{artifact.name}</h2>
                  <p>{artifact.description}</p>
                </div>
                <span className="artifact-status">
                  {artifact.status === "incomplete"
                    ? "Belum lengkap"
                    : "Menunggu review"}
                </span>
              </div>
              <div
                className="artifact-tabs"
                role="group"
                aria-label="Tampilan artefak"
              >
                <button
                  aria-pressed={tab === "preview"}
                  onClick={() => setTab("preview")}
                >
                  <Eye size={16} />
                  Preview
                </button>
                <button
                  aria-pressed={tab === "source"}
                  onClick={() => setTab("source")}
                >
                  <GitBranch size={16} />
                  Versi & sumber
                </button>
                <button
                  aria-pressed={tab === "handoff"}
                  onClick={() => setTab("handoff")}
                  disabled={!version}
                >
                  <FileText size={16} />
                  Lanjutkan dengan AI
                </button>
                {!embedded && (
                  <button
                    aria-pressed={tab === "sessions"}
                    onClick={() => setTab("sessions")}
                  >
                    <GitBranch size={16} />
                    Hasil pekerjaan
                  </button>
                )}
              </div>
              {!embedded && tab === "sessions" && (
                <SessionArtifacts
                  signed={signed}
                  authReady={authReady}
                  onLogin={onLogin}
                  onOpenMachine={onOpenMachine}
                />
              )}
              {!version ? (
                <div className="artifact-notice" hidden={tab === "sessions"}>
                  <h3>Model belum dapat ditampilkan</h3>
                  {artifact.notes.map((note) => (
                    <p key={note}>{note}</p>
                  ))}
                  {artifact.sourceUrl && (
                    <a
                      href={artifact.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Periksa sumber GitHub <ExternalLink size={14} />
                    </a>
                  )}
                </div>
              ) : (
                <>
                  <div
                    className="artifact-version-bar"
                    hidden={tab === "sessions"}
                  >
                    <label>
                      Versi yang dibuka
                      <select
                        aria-label="Versi artefak"
                        value={version.id}
                        onChange={(e) => {
                          setSelectedVersion(e.target.value);
                          setMessage("");
                        }}
                      >
                        {artifact.versions.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="artifact-revision">
                      <GitBranch size={15} />
                      <code>{version.commit.slice(0, 7)}</code>
                      <span>
                        {version.componentCount.toLocaleString("id-ID")}{" "}
                        {version.componentCountUnit === "selectable-assemblies"
                          ? "rakitan dapat dipilih"
                          : "komponen"}
                      </span>
                    </div>
                  </div>
                  <div
                    hidden={tab !== "preview"}
                    className="artifact-preview-content"
                  >
                    <div className="artifact-compare-controls">
                      <button
                        aria-pressed={compare}
                        onClick={() => setCompare((v) => !v)}
                        disabled={artifact.versions.length < 2}
                        aria-describedby={
                          artifact.versions.length < 2
                            ? "artifact-compare-" + artifact.id
                            : undefined
                        }
                      >
                        <Columns2 size={16} />
                        Bandingkan versi
                      </button>
                      {compare && (
                        <label>
                          Pembanding
                          <select
                            aria-label="Versi pembanding"
                            value={previous?.id}
                            onChange={(e) => setCompareVersion(e.target.value)}
                          >
                            {artifact.versions.map((v) => (
                              <option key={v.id} value={v.id}>
                                {v.label}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                    </div>
                    {artifact.versions.length < 2 && (
                      <p
                        id={"artifact-compare-" + artifact.id}
                        className="artifact-inline-note"
                      >
                        Perbandingan tersedia setelah ada minimal dua versi
                        model dengan preview sumber yang terdaftar.
                      </p>
                    )}
                    {compare && !comparable && (
                      <p role="status" className="artifact-inline-note">
                        Pilih versi berbeda untuk membandingkan. Versi yang sama
                        tidak ditampilkan sebagai perubahan.
                      </p>
                    )}
                    <div
                      className={`artifact-viewers${compare && comparable ? " is-comparing" : ""}`}
                    >
                      <div className="artifact-viewer">
                        <div>
                          <strong>{version.label}</strong>
                          <a
                            href={version.previewUrl}
                            target="_blank"
                            rel="noreferrer"
                            aria-label="Buka preview layar penuh"
                          >
                            <ExternalLink size={16} />
                            Layar penuh
                          </a>
                        </div>
                        <iframe
                          key={`${artifact.id}:${version.id}`}
                          src={version.previewUrl}
                          title={`Preview ${artifact.name} ${version.label}`}
                          allow="fullscreen; autoplay"
                          allowFullScreen
                        />
                      </div>
                      {compare && comparable && previous && (
                        <div className="artifact-viewer">
                          <div>
                            <strong>{previous.label}</strong>
                            <a
                              href={previous.previewUrl}
                              target="_blank"
                              rel="noreferrer"
                            >
                              Layar penuh <ExternalLink size={16} />
                            </a>
                          </div>
                          <iframe
                            key={`${artifact.id}:${previous.id}:compare`}
                            src={previous.previewUrl}
                            title={`Pembanding ${artifact.name} ${previous.label}`}
                            allow="fullscreen; autoplay"
                            allowFullScreen
                          />
                        </div>
                      )}
                    </div>
                    <p className="artifact-inline-note">
                      Preview memuat versi sumber yang dipilih. Untuk
                      perbandingan visual, samakan sudut kamera, mode dan waktu
                      animasi. Dua viewer dapat lebih berat di HP.
                    </p>
                  </div>
                  {tab === "source" && (
                    <div className="artifact-source">
                      <div className="artifact-source-summary">
                        <h3>{version.label}</h3>
                        <p>{version.summary}</p>
                        <p>
                          QA: <strong>{artifact.qa}</strong> · Katalog:{" "}
                          <strong>belum disetujui</strong>
                        </p>
                        {!version.sourceVerified && (
                          <p role="status">
                            Preview checkout lokal belum terikat commit bersih.
                            Serah terima dinonaktifkan sampai perubahan
                            dipublikasikan.
                          </p>
                        )}
                        <p>
                          Asal: impor baseline. Tidak ada riwayat run agen yang
                          direka untuk versi lama.
                        </p>
                      </div>
                      <div className="artifact-link-grid">
                        {Object.entries(version.links).map(([key, url]) => (
                          <a
                            key={key}
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <FileText size={18} />
                            <span>{labels[key] || key}</span>
                            <ExternalLink size={14} />
                          </a>
                        ))}
                      </div>
                      <details>
                        <summary>Integritas model & batas pemeriksaan</summary>
                        <ul>
                          {artifact.notes.map((note) => (
                            <li key={note}>{note}</li>
                          ))}
                        </ul>
                        {Object.entries(version.modelIntegrity).map(
                          ([path, hash]) => (
                            <p key={path}>
                              <strong>{path}</strong>
                              <code className="artifact-hash">{hash}</code>
                            </p>
                          ),
                        )}
                        <a
                          href={version.integrityUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Manifest hash paket preview
                        </a>
                      </details>
                    </div>
                  )}
                  {tab === "handoff" && (
                    <div className="artifact-handoff">
                      <h3>Lanjutkan versi ini dengan AI</h3>
                      <p>
                        Instruksi membawa commit dasar, lokasi sumber, batas
                        perubahan dan kriteria QA. Pengiriman ke aplikasi AI
                        dilakukan manual; tidak ada agen yang otomatis berjalan
                        dari tombol ini.
                      </p>
                      <label>
                        AI tujuan
                        <select
                          value={provider}
                          onChange={(e) => setProvider(e.target.value)}
                        >
                          {providers.map((p) => (
                            <option key={p}>{p}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Tugas revisi
                        <textarea
                          value={task}
                          onChange={(e) => setTask(e.target.value)}
                          placeholder="Contoh: poles aliran dan pembakaran, pertahankan geometri serta timing mesin."
                          rows={4}
                        />
                      </label>
                      {handoff ? (
                        <>
                          <div className="artifact-handoff-actions">
                            <button onClick={copy}>
                              <Copy size={16} />
                              Salin instruksi
                            </button>
                            <button onClick={download}>
                              <Download size={16} />
                              Unduh instruksi
                            </button>
                          </div>
                          <details>
                            <summary>Lihat instruksi lengkap</summary>
                            <pre>{handoff}</pre>
                          </details>
                        </>
                      ) : (
                        <p className="artifact-notice">
                          Versi lokal belum dipublikasikan sebagai commit
                          bersih. Pilih baseline atau buka deployment terbaru
                          untuk serah terima yang dapat direproduksi.
                        </p>
                      )}
                      {message && (
                        <p role="status" className="artifact-inline-note">
                          {message}
                        </p>
                      )}
                    </div>
                  )}
                </>
              )}
            </main>
          )}
        </div>
      )}
    </section>
  );
}
