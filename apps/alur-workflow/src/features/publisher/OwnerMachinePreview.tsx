import {isPreservedDraftProduct} from './review-runtime/preserved-payload';
import { useEffect, useRef, useState } from "react";
import { Box, Maximize2, Minimize2, Play, RefreshCw } from "lucide-react";
import { alurBase } from "../../paths";
import { isReviewProduct, isTempaDraftProduct } from "./review-runtime/assemble";
import {
  preparePremiumWorkspace,
  prepareShinkoWorkspace,
  studioFiles,
  shinkoFiles,
} from "../../../../../dist/assets/premium-workspace.js";
import { machineTemplates, type MachineTemplate } from "./publisher";
const channel = "orangmesin:machine-template";
const legacyProducts = new Set([
  "shinko-gj-sim",
  "man-l2330h",
  "tanabe-h74",
  "alfa-laval-mab206s",
]);
/** Preview uses the owner cookie. Raw model HTML only enters an opaque sandbox. */
export default function OwnerMachinePreview({
  productId,
  title,
  template,
  onTemplateChange,
}: {
  productId: string;
  title: string;
  template: MachineTemplate;
  onTemplateChange: (template: MachineTemplate) => void;
}) {
  const [html, setHtml] = useState(""),
    [loading, setLoading] = useState(false),
    [error, setError] = useState(""),
    [expanded, setExpanded] = useState(false),
    [nativeFullscreen, setNativeFullscreen] = useState(false);
  const [variant,setVariant]=useState<"tempa"|"simulation">("tempa");
  const candidate = isPreservedDraftProduct(productId);
  const [quality, setQuality] = useState(() => {
    const preset = new URLSearchParams(globalThis.location?.search).get("quality");
    return preset === "ringan" || preset === "seimbang" ? preset : "detail";
  });
  const renderQuality = candidate ? quality : undefined;
  const frame = useRef<HTMLIFrameElement>(null),
    container = useRef<HTMLDivElement>(null),
    controller = useRef<AbortController | null>(null),
    templateRef = useRef(template);
  templateRef.current = template;
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if(isReviewProduct(productId)||isTempaDraftProduct(productId))return;
    frame.current?.contentWindow?.postMessage(
      { channel, version: 1, type: "preference", templateId: template, renderQuality },
      "*",
    );
  }, [template,productId,renderQuality]);
  useEffect(() => {
    const message = (event: MessageEvent) => {
      const data = event.data;
      if(event.source===frame.current?.contentWindow&&event.origin==="null"&&data?.type==="orangmesin:close-review") {
        closePreview(); return;
      }
      if (
        event.source !== frame.current?.contentWindow ||
        event.origin !== "null" ||
        data?.channel !== channel ||
        data.version !== 1
      )
        return;
      if (data.type === "request")
        frame.current?.contentWindow?.postMessage(
          {
            channel,
            version: 1,
            type: "preference",
            templateId: templateRef.current,
            renderQuality,
          },
          "*",
        );
      else if (
        data.type === "change" &&
        machineTemplates.some((item) => item.id === data.templateId)
      )
        onTemplateChange(data.templateId);
    };
    window.addEventListener("message", message);
    return () => window.removeEventListener("message", message);
  }, [onTemplateChange,renderQuality]);
  useEffect(() => {
    const changed = () =>
      setNativeFullscreen(document.fullscreenElement === container.current);
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") setExpanded(false);
    };
    document.addEventListener("fullscreenchange", changed);
    window.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("fullscreenchange", changed);
      window.removeEventListener("keydown", key);
    };
  }, []);
  async function open() {
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    setLoading(true);
    setError("");
    setHtml("");
    try {
      if(isReviewProduct(productId)||isTempaDraftProduct(productId)||isPreservedDraftProduct(productId)) {
        const {loadReview}=await import("./review-runtime/load");
        const prepared=await loadReview(alurBase,productId,current.signal,productId==='shinko-gj-sim'?variant:'simulation',renderQuality);
        if(!current.signal.aborted)setHtml(prepared);
        return;
      }
      if (!legacyProducts.has(productId))
        throw Error(
          "Preview model ini menunggu paket versi yang terdaftar di Artefak.",
        );
      const response = await fetch(alurBase + "api/product-preview", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
        signal: current.signal,
      });
      if (!response.ok)
        throw Error(
          response.status === 401
            ? "Sesi admin berakhir. Masuk kembali lalu muat ulang preview."
            : response.status === 403
              ? "Akses pemilik untuk model ini belum tersedia."
              : response.status === 404
                ? "Sumber model belum tersedia pada layanan."
                : "Preview belum dapat dimuat. Coba lagi setelah layanan tersedia.",
        );
      const data = (await response.json()) as Record<string, unknown>;
      if (
        data?.kind !== "legacy" ||
        data.productId !== productId ||
        data.renderer !==
          (productId === "shinko-gj-sim" ? "shinko" : "premium") ||
        typeof data.html !== "string" ||
        !data.html.trim()
      )
        throw Error("Respons preview model tidak valid.");
      const files = data.renderer === "shinko" ? shinkoFiles : studioFiles;
      const assets = Object.fromEntries(
        await Promise.all(
          files.map(async (name) => {
            const asset = await fetch("/assets/" + name, {
              credentials: "same-origin",
              signal: current.signal,
            });
            if (!asset.ok)
              throw Error(
                "Pustaka workspace belum tersedia. Muat ulang preview.",
              );
            return [name, await asset.text()];
          }),
        ),
      );
      const prepared =
        data.renderer === "shinko"
          ? prepareShinkoWorkspace(data.html, assets, templateRef.current)
          : preparePremiumWorkspace(
              data.html,
              productId,
              assets,
              templateRef.current,
            );
      if (!current.signal.aborted) setHtml(prepared);
    } catch (e) {
      if (!current.signal.aborted)
        setError((e as Error).message || "Preview gagal dimuat.");
    } finally {
      if (!current.signal.aborted) setLoading(false);
    }
  }
  function closePreview(){
    controller.current?.abort();
    if(document.fullscreenElement===container.current)void document.exitFullscreen?.().catch(()=>{});
    setExpanded(false);setNativeFullscreen(false);setHtml("");setLoading(false);setError("");
  }
  async function fullscreen() {
    if (nativeFullscreen) {
      await document.exitFullscreen?.();
      return;
    }
    if (expanded) {
      setExpanded(false);
      return;
    }
    try {
      if (container.current?.requestFullscreen) {
        await container.current.requestFullscreen();
        return;
      }
    } catch {}
    setExpanded(true);
  }
  return (
    <div
      ref={container}
      className={
        "artifact-viewer owner-machine-preview" +
        (expanded ? " is-expanded" : "")
      }
    >
      <div className={candidate ? "man-preview-tools" : undefined}>
        <strong>{title} · {productId==="shinko-gj-sim"&&variant==="tempa"?"Draf model Tempa":isPreservedDraftProduct(productId) ? "Kandidat MAN R02 · review privat" : isTempaDraftProduct(productId) ? "Draf Tempa R01 · geometri" : isReviewProduct(productId) ? "R12 review privat" : "workspace aktif"}</strong>
        {candidate && (
          <select aria-label="Kualitas grafis MAN" value={quality}
            onChange={event => setQuality(event.target.value)}>
            <option value="ringan">Ringan · 1×</option>
            <option value="seimbang">Seimbang · 1,25×</option>
            <option value="detail">Detail · 2×</option>
          </select>
        )}
        {productId==="shinko-gj-sim"&&<select aria-label="Model Shinko" value={variant} onChange={e=>{closePreview();setVariant(e.target.value==="simulation"?"simulation":"tempa");}}><option value="tempa">Model Tempa (draf)</option><option value="simulation">Simulasi lama (R12)</option></select>}
        {html && (
          <button
            onClick={() => void fullscreen()}
            aria-label={
              expanded || nativeFullscreen
                ? "Tutup layar penuh"
                : "Layar penuh preview"
            }
          >
            {expanded || nativeFullscreen ? (
              <Minimize2 size={16} />
            ) : (
              <Maximize2 size={16} />
            )}{" "}
            <span>{expanded || nativeFullscreen ? "Tutup layar penuh" : "Layar penuh"}</span>
          </button>
        )}
        {html && <button onClick={closePreview}>Tutup preview</button>}
      </div>
      {html ? (
        <iframe
          ref={frame}
          srcDoc={html}
          sandbox="allow-scripts"
          title={"Preview " + title}
          allow="fullscreen; autoplay"
          allowFullScreen
        />
      ) : (
        <div className="machine-model-empty">
          <Box size={38} />
          <h3>
            {error
              ? "Preview belum dapat dibuka"
              : loading
                ? "Memuat workspace…"
                : "Preview mesin siap dibuka"}
          </h3>
          <p>
            {error ||
              (productId==="shinko-gj-sim"&&variant==="tempa"?"Model cor Tempa, urai dan potongan. Varian mechanical seal; tur/aliran lama belum dipetakan ke geometri ini.":isTempaDraftProduct(productId)?"Tekan START untuk membuka potongan dan melihat ilustrasi aliran oli serta air tawar. Gunakan Urai atau X-ray untuk memeriksa rakitan.":"Model dimuat saat Anda membukanya. Akses pemilik diperiksa melalui sesi admin Alur.")}
          </p>
          {error && (
            <span className="owner-preview-error" role="alert">
              {error}
            </span>
          )}
          <button onClick={() => void open()} disabled={loading}>
            {error ? <RefreshCw size={17} /> : <Play size={17} />}{" "}
            {loading ? "Memuat…" : error ? "Coba lagi" : "Muat preview"}
          </button>
        </div>
      )}
    </div>
  );
}
