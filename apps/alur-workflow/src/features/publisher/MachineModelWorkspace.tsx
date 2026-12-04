import { useEffect, useMemo, useState } from "react";
import {
  Box,
  Columns2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileText,
  GitBranch,
  RefreshCw,
} from "lucide-react";
import { alurBase } from "../../paths";
import {
  providers,
  externalWorkspaceUrl,
  type Artifact,
} from "../artifacts/artifacts";
import {
  readCatalogSources,
  makeCatalogHandoff,
  type CatalogSources,
} from "../artifacts/catalog-sources";
import type { MachineSession } from "../machines/MachineStudio";
import {
  machineTemplates,
  type MachineTemplate,
  type PublisherCandidate,
  type PublisherProduct,
} from "./publisher";
import "../artifacts/artifacts.css";
import "./machine-model-workspace.css";
import OwnerMachinePreview from "./OwnerMachinePreview";
import {isReviewProduct,isTempaDraftProduct} from "./review-runtime/assemble";
import {isObjectDraftProduct} from "./review-runtime/object-payload";
import {isRoomDraftProduct} from "./review-runtime/room-payload";
import manR03Review from "../../../../../produksi/man-l2330h-r03/model/review-manifest.json";
import manR02Review from "../../../../../produksi/man-l2330h-r02/model/review-manifest.json";

type Props = {
  id: string;
  title: string;
  product?: PublisherProduct;
  candidate?: PublisherCandidate;
  artifact?: Artifact;
  sessions?: MachineSession[];
  template?: MachineTemplate;
};
const linkLabels: Record<string, string> = {
  model: "Model & inventaris",
  master: "Master Blender",
  runtime: "Runtime & efek",
  ui: "UI workspace",
  catalog: "Pemetaan katalog",
  handoff: "Panduan adopsi AI",
  workspace: "UI workspace",
  source: "Sumber repositori",
  production: "Generator & input",
  qa: "Bukti QA",
};
function sessionResult(value: unknown) {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}
function draftHandoff(
  { id, title, product, candidate, artifact, sessions = [] }: Props,
  provider: string,
  task: string,
) {
  const session = sessions[0];
  const knownSources = [
    candidate?.sourceUrl,
    artifact?.sourceUrl,
    externalWorkspaceUrl(artifact?.externalWorkspaceUrl),
  ].filter(Boolean);
  return `# Serah terima model OrangMesin\n\nAI tujuan: ${provider}\nMesin: ${title}\nIdentitas: ${id}\n${candidate ? `Versi kandidat: ${candidate.versionId}\nCommit kandidat: ${candidate.commit}\n` : ""}${session ? `Sesi pekerjaan: ${session.id}\nStatus sesi: ${session.status}\n` : ""}\n## Tugas\n${task.trim() || "Periksa sumber yang tersedia, catat bagian yang belum lengkap, dan usulkan perbaikan yang dapat diverifikasi."}\n\n## Sumber yang tersedia\n${knownSources.length ? knownSources.map((url) => "- " + url).join("\n") : "Belum ada sumber model yang terikat commit terverifikasi untuk panel ini."}${product ? `\nWorkspace aktif: /workspace.html?product=${encodeURIComponent(product.id)}\nRute workspace memerlukan pemeriksaan akses; rute ini bukan bukti versi model yang dipatok.` : ""}\n\n## Batas data\n${artifact?.notes?.join("\n") || "Hash model, master Blender, jumlah komponen, dan akurasi OEM belum dapat dipastikan dari metadata ini."}\nJangan mengarang geometri, hash, dokumen OEM, atau riwayat versi. Minta/lengkapi sumber yang belum tersedia sebelum menyatakan model siap.\n\n## Batas perubahan dan hasil\nBaca AGENTS.md dan agensi/ADOPSI-AI.md pada repositori PelautJagoMesin. Pisahkan model, runtime, UI, dan bahan agensi. Simpan hasil serta bukti QA di GitHub pada commit yang dapat diambil kembali. Model interaktif wajib tampil langsung di Alur → Mesin → Preview. Tautan eksternal saja bukan hasil selesai; jika paket belum tersedia, tandai preview sebagai pending. Jelaskan perubahan, sumber, ketidakpastian, dan pengujian desktop/HP. Jangan menimpa baseline atau mengubah status publikasi, harga, maupun akses tanpa persetujuan pemilik. Instruksi ini belum mengirim tugas otomatis ke AI.\n`;
}
/** Same model-detail controls for catalog machines and work that lacks a versioned artifact. */
export default function MachineModelWorkspace(props: Props) {
  const {
    id,
    title,
    product,
    candidate,
    artifact,
    sessions = [],
    template = "studio-dark",
  } = props;
  const manDraft=id==="man-l2330h"&&artifact?.id===id;
  const [manPreview,setManPreview]=useState<"candidate"|"education"|"active">("candidate");
  const manCandidateView=manDraft&&manPreview!=="active";
  const manEducation=manPreview==="education";
  const manReview=manEducation?manR03Review:manR02Review;
  const manLabel=manEducation?"R03 edukasi":"R02";
  const manModelHash=(manReview.refs as Record<string,string>)[manReview.entry];
  const tempaDraft=!!artifact&&artifact.id===id&&isTempaDraftProduct(id);
  const objectDraft=!!artifact&&artifact.id===id&&isObjectDraftProduct(id);
  const roomDraft=!!artifact&&artifact.id===id&&isRoomDraftProduct(id);
  const [tab, setTab] = useState<"preview" | "source" | "handoff">("preview"),
    [catalog, setCatalog] = useState<CatalogSources | null>(null),
    [sourceError, setSourceError] = useState(""),
    [loading, setLoading] = useState(false),
    [retry, setRetry] = useState(0),
    [selectedVersion, setSelectedVersion] = useState(""),
    [chosenTemplate, setChosenTemplate] = useState<MachineTemplate>(template),
    [provider, setProvider] = useState<string>(providers[0]),
    [task, setTask] = useState(""),
    [message, setMessage] = useState("");
  useEffect(() => {
    if (!product) return;
    const controller = new AbortController();
    setLoading(true);
    setSourceError("");
    fetch(alurBase + "artifacts/catalog-sources.json", {
      credentials: "same-origin",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok)
          throw Error(
            "Metadata sumber katalog belum tersedia (HTTP " +
              response.status +
              ").",
          );
        return readCatalogSources(await response.json());
      })
      .then((data) => {
        if (!controller.signal.aborted) setCatalog(data);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setSourceError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [product?.id, retry]);
  useEffect(() => {
    setChosenTemplate(template);
  }, [template]);
  const source = catalog?.products.find(
    (item) => item.productId === product?.id,
  );
  const sourceVersion =
    source?.versions.find((version) => version.id === selectedVersion) ||
    source?.versions.at(-1);
  const externalWorkspace = externalWorkspaceUrl(
    artifact?.externalWorkspaceUrl,
  );
  const result = sessionResult(sessions[0]?.result_url);
  const versionLabel =
    (manCandidateView ? manLabel+" · kandidat belum disetujui" : sourceVersion?.label) ||
    (roomDraft ? "R01 · Kamar Mesin representatif" : objectDraft ? "Kandidat geometri · belum disetujui" : tempaDraft ? "R01 · draf geometri Tempa" : candidate
      ? candidate.versionId + " · kandidat sumber"
      : product
        ? "Workspace aktif · versi model belum tercatat"
        : sessions[0]
          ? "Hasil sesi " +
            sessions[0].id.slice(0, 8) +
            " · versi belum diverifikasi"
          : "Belum ada versi model");
  const links =
    (manCandidateView && artifact?.sourceUrl ? {
      source:artifact.sourceUrl,
      model:artifact.sourceUrl+"/model",
      production:artifact.sourceUrl+"/agensi/produksi",
      qa:artifact.sourceUrl+"/agensi/qa",
    } : null) || sourceVersion?.links ||
    source?.links ||
    (candidate
      ? { source: candidate.sourceUrl }
      : artifact?.sourceUrl
        ? { source: artifact.sourceUrl }
        : {});
  const handoff = useMemo(
    () =>
      manCandidateView
        ? draftHandoff(props,provider,task)+`\n## Kandidat MAN ${manLabel}\nSHA manifest model: ${manModelHash}\n${manReview.componentCount} node mesh dapat dipilih; bukan jumlah BOM OEM.\nPayload privat dimuat melalui runtime kanonis dan endpoint admin Alur, bukan HTML/GLB publik.\nSumber kandidat: ${artifact?.sourceUrl || "Metadata sumber belum dimuat"}\nMaster Blender hanya untuk patch; master seluruh mesin tidak tersedia.\nNomor seri, dimensi detail, timing ilustratif dan seluruh jalur fluida belum terverifikasi.\nKandidat belum disetujui; model katalog aktif, harga dan akses pembeli tetap.\n`
        : source && catalog
        ? makeCatalogHandoff(catalog, source, provider, task, sourceVersion?.id)
        : draftHandoff(props, provider, task),
    [
      source,
      catalog,
      provider,
      task,
      sourceVersion?.id,
      id,
      title,
      candidate,
      artifact,
      sessions,
      manCandidateView,
      manModelHash,
      manLabel,
      manReview.componentCount,
    ],
  );
  async function copy() {
    try {
      await navigator.clipboard.writeText(handoff);
      setMessage("Instruksi disalin. Tempelkan ke AI pilihan Anda.");
    } catch {
      setMessage(
        "Clipboard tidak tersedia. Unduh instruksi atau salin teks lengkap di bawah.",
      );
    }
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob([handoff], { type: "text/markdown;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "handoff-" + id.replace(/[^a-z0-9_-]/gi, "-") + ".md";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage("Instruksi diunduh. Tugas belum dikirim otomatis ke AI.");
  }
  return (
    <section
      className="artifact-workspace artifact-embedded machine-model-workspace"
      aria-label={"Model dan versi " + title}
    >
      <div className="artifact-tabs" role="group" aria-label="Tampilan model">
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
        >
          <FileText size={16} />
          Lanjutkan dengan AI
        </button>
      </div>
      <div className="artifact-version-bar">
        <label>
          Versi yang dibuka
          <select
            aria-label="Versi model"
            disabled={manCandidateView||!source?.versions.length}
            value={manCandidateView ? "current" : sourceVersion?.id || "current"}
            onChange={(event) => {
              setSelectedVersion(event.target.value);
              setMessage("");
            }}
          >
            {!manCandidateView&&source?.versions.length ? (
              source.versions.map((version) => (
                <option value={version.id} key={version.id}>
                  {version.label}
                </option>
              ))
            ) : (
              <option value="current">{versionLabel}</option>
            )}
          </select>
        </label>
        <div className="artifact-revision">
          <GitBranch size={15} />
          {manCandidateView ? (
            <code title={"SHA manifest model: "+manModelHash}>{manModelHash.slice(0,12)}</code>
          ) : sourceVersion ? (
            <code title="Commit sumber repositori">
              {sourceVersion.commit.slice(0, 7)}
            </code>
          ) : candidate ? (
            <code title="Commit kandidat sumber">
              {candidate.commit.slice(0, 7)}
            </code>
          ) : (
            <span>Belum ada commit model terverifikasi</span>
          )}
          <span>{manCandidateView ? manReview.componentCount+" node mesh dapat dipilih" : "Jumlah komponen belum tercatat"}</span>
        </div>
      </div>
      {loading && (
        <p role="status" className="artifact-inline-note">
          Memuat metadata sumber…
        </p>
      )}
      {sourceError && (
        <p role="alert" className="artifact-inline-note">
          {sourceError}{" "}
          <button onClick={() => setRetry((n) => n + 1)}>
            <RefreshCw size={15} />
            Muat ulang sumber
          </button>
        </p>
      )}
      <div hidden={tab !== "preview"}>
        {!tempaDraft&&!objectDraft&&!roomDraft&&!isReviewProduct(product?.id || "") && <div className="artifact-compare-controls">
          <button disabled aria-describedby={"compare-note-" + id}>
            <Columns2 size={16} />
            Bandingkan versi
          </button>
          {product && (
            <label>
              Template workspace
              <select
                aria-label="Template preview workspace"
                value={chosenTemplate}
                onChange={(event) =>
                  setChosenTemplate(event.target.value as MachineTemplate)
                }
              >
                {machineTemplates.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>}
        <p id={"compare-note-" + id} className="artifact-inline-note">
          {manCandidateView ? manEducation ? "R03 edukasi: dudukan kepala dan seal adalah estimasi, bukan dimensi OEM. R02 dan katalog tetap terpisah." : "Kandidat R02 memakai runtime bersama dan aset privat terikat checksum. Model katalog aktif tersedia sebagai pilihan terpisah." : tempaDraft||objectDraft||roomDraft ? "Preview draf melalui runtime bersama; checksum paket diperiksa saat dimuat. Kandidat belum disetujui untuk katalog." : isReviewProduct(product?.id || "") ? "Satu preview privat R12 melalui runtime bersama. Revisi lama tidak dijalankan." : "Perbandingan memerlukan dua versi model dengan preview yang terikat ke sumbernya. Snapshot repositori saja belum menjadi dua versi model."}
        </p>
        {manDraft && <label className="artifact-inline-note">Model yang ditinjau
          <select aria-label="Versi preview MAN" value={manPreview} onChange={e=>setManPreview(e.target.value as "candidate"|"education"|"active")}>
            <option value="candidate">Kandidat R02 (belum disetujui)</option>
            <option value="education">Kandidat R03 edukasi (belum disetujui)</option>
            <option value="active">Model katalog aktif</option>
          </select>
          <span>Kandidat belum menggantikan model katalog. Hash sumber diperiksa saat preview dibuka.</span>
        </label>}
        {product?.sourceReady || tempaDraft || objectDraft || roomDraft || manDraft ? (
          <OwnerMachinePreview
            key={manDraft ? manPreview : product?.id || id}
            productId={manCandidateView ? manEducation ? "man-l2330h-r03" : "man-l2330h-r02" : product?.id || id}
            title={title}
            template={chosenTemplate}
            onTemplateChange={setChosenTemplate}
          />
        ) : (
          <div className="artifact-viewer">
            <div>
              <strong>
                {title} · {versionLabel}
              </strong>
            </div>
            <div className="machine-model-empty">
              <Box size={38} />
              <h3>Model belum dapat ditampilkan di Alur</h3>
              <p>
                {product
                  ? "Sumber model belum tersedia pada layanan. Preview di halaman ini masih menunggu sumber yang dapat dimuat."
                  : "Preview di halaman ini masih menunggu paket model terverifikasi. Tautan eksternal bukan pengganti model yang tampil di Alur."}
              </p>
              {(externalWorkspace || result) && (
                <p>
                  Referensi eksternal tersedia pada tab Versi &amp; sumber.
                  Status model tetap belum lengkap untuk preview di Alur.
                </p>
              )}
            </div>
          </div>
        )}
        <p className="artifact-inline-note">
          {manCandidateView ? "Kandidat review: belum disetujui menggantikan model katalog. Akurasi OEM menyeluruh belum terverifikasi." : product
            ? isReviewProduct(product.id) ? "R12 review privat: panel MCC, eksplor rakitan bernama, X-ray geser, tekanan relatif dan tur sistem. QA independen/OEM belum terverifikasi. Tidak mengubah katalog." : "Preview memakai workspace aktif dan pilihan template di panel ini. Pilihan template preview tidak mengubah draf publikasi atau geometri mesin."
            : "Status review dan publikasi tidak berubah saat membuka panel ini."}
        </p>
      </div>
      {tab === "source" && (
        <div className="artifact-source">
          <div className="artifact-source-summary">
            <h3>{versionLabel}</h3>
            <p>
              {manCandidateView ? "Rekonstruksi enam silinder 750 rpm dengan patch eksterior, internal dan jalur aliran. Geometri privat tetap terpisah dari UI dan runtime bersama." : sourceVersion?.summary ||
                source?.sourceNotice ||
                "Versi model belum dapat dipastikan dari sumber yang tersedia."}
            </p>
            {!manCandidateView&&source?.sourceNotice && sourceVersion && (
              <p>{source.sourceNotice}</p>
            )}
            <p>
              {manCandidateView ? "Master Blender tersedia untuk patch; master seluruh mesin tidak tersedia. Nomor seri dan kelengkapan OEM belum terverifikasi." : source?.masterSourceAvailable
                ? "Lokasi sumber master tercantum pada metadata."
                : "Master Blender belum tercatat sebagai sumber tersedia pada metadata ini."}
            </p>
            <p>
              QA dan akurasi OEM tidak disimpulkan dari tersedianya workspace
              atau kartu katalog.
            </p>
          </div>
          {Object.keys(links).length ? (
            <div className="artifact-link-grid">
              {Object.entries(links).map(([label, url]) => (
                <a key={label} href={url} target="_blank" rel="noreferrer">
                  <FileText size={18} />
                  <span>{linkLabels[label] || label}</span>
                  <ExternalLink size={14} />
                </a>
              ))}
            </div>
          ) : (
            <p className="artifact-notice">
              Belum ada tautan sumber repositori terverifikasi untuk model ini.
            </p>
          )}
          {(externalWorkspace || result) && (
            <section className="artifact-source-summary">
              <h3>Referensi eksternal</h3>
              <p>
                Tautan ini adalah bahan penelusuran. Model belum diimpor sebagai
                paket preview di Alur dan belum dianggap selesai.
              </p>
              <div className="artifact-link-grid">
                {externalWorkspace && (
                  <a href={externalWorkspace} target="_blank" rel="noreferrer">
                    <ExternalLink size={16} />
                    Referensi workspace eksternal
                  </a>
                )}
                {result && result !== externalWorkspace && (
                  <a href={result} target="_blank" rel="noreferrer">
                    <ExternalLink size={16} />
                    Hasil sesi eksternal
                  </a>
                )}
              </div>
            </section>
          )}
          {artifact?.notes?.length ? (
            <details>
              <summary>Batas pemeriksaan dan sumber yang belum lengkap</summary>
              <ul>
                {artifact.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </details>
          ) : null}
        </div>
      )}
      {tab === "handoff" && (
        <div className="artifact-handoff">
          <h3>Lanjutkan model ini dengan AI</h3>
          <p>
            Instruksi mencantumkan sumber yang tersedia dan batas data yang
            belum terverifikasi. Pengiriman ke AI dilakukan manual.
          </p>
          <label>
            AI tujuan
            <select
              value={provider}
              onChange={(event) => setProvider(event.target.value)}
            >
              {providers.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label>
            Tugas revisi
            <textarea
              rows={4}
              value={task}
              onChange={(event) => setTask(event.target.value)}
              placeholder="Contoh: periksa komponen internal, lengkapi sumber yang kurang, lalu usulkan perbaikan."
            />
          </label>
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
          {message && (
            <p role="status" className="artifact-inline-note">
              {message}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
