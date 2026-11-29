import { useCallback, useEffect, useRef, useState } from "react";
import { Bot, LogIn, LogOut, RefreshCw, Save, Sparkles, SlidersHorizontal, Palette, Globe, Plug, UserRound } from "lucide-react";
import { api, ApiError } from "../../api";
import "./settings.css";
import WorkerQuota from "./WorkerQuota";
import { WorkspaceAppearance } from "../workflow/WorkspaceAppearance";

type Worker = "claude" | "codex";
type Settings = {
  primary_worker: Worker;
  claude_enabled: boolean;
  codex_enabled: boolean;
  takeover_minutes: number;
};
type View = {
  settings: Settings & { updated_at: string | null };
  workers: Record<Worker, string | null>;
  primary_alive: boolean;
  queue: Record<"queued" | "running" | "review" | "needs_evidence" | "failed", number>;
  active: { id: string; brand: string; model: string; worker: Worker | null; updated_at: string | null }[];
};

export const startModeKey = "alur-start-mode";
const names: Record<Worker, string> = { claude: "Claude", codex: "Codex (ChatGPT)" };
const short: Record<Worker, string> = { claude: "Claude", codex: "Codex" };
const takeoverChoices = [30, 45, 60, 75, 90, 120, 180, 360];
const queueLabels: [keyof View["queue"], string][] = [
  ["queued", "Menunggu"],
  ["running", "Dikerjakan"],
  ["review", "Siap direview"],
  ["needs_evidence", "Bukti kurang"],
  ["failed", "Terhenti"],
];

const pick = (s: Settings): Settings => ({
  primary_worker: s.primary_worker,
  claude_enabled: s.claude_enabled,
  codex_enabled: s.codex_enabled,
  takeover_minutes: s.takeover_minutes,
});
type StartMode = "halaman" | "editor" | "mesin";
type Section = "general" | "appearance" | "public" | "workers" | "integrations" | "account";
const sections = [
  {id:"general", label:"Umum", icon:SlidersHorizontal},
  {id:"appearance", label:"Tampilan", icon:Palette},
  {id:"public", label:"Halaman & akses", icon:Globe},
  {id:"workers", label:"AI & pekerja", icon:Bot},
  {id:"integrations", label:"Integrasi", icon:Plug},
  {id:"account", label:"Akun", icon:UserRound},
] as const;
const repository = "https://github.com/ryzgaming/PelautJagoMesin";
/** Preferensi lama tetap dipakai; pengunjung admin baru membuka pengelola halaman. */
export function readStart(): StartMode {
  try {
    const value = localStorage.getItem(startModeKey);
    return value === "mesin" || value === "editor" ? value : "halaman";
  } catch {
    return "halaman";
  }
}

export default function SettingsStudio({
  signed,
  onLogin,
  onAuthExpired,
  onLogout,
  onOpen,
  onOpenPublisherTab,
  active = true,
}: {
  signed: boolean;
  active?: boolean;
  onLogin: () => void;
  onAuthExpired: () => void;
  onLogout: () => void;
  onOpen: (mode: "halaman" | "mesin" | "editor" | "tim" | "penjualan") => void;
  onOpenPublisherTab?: (tab: "profile" | "appearance") => void;
}) {
  const savedSettings = useRef<Settings | null>(null);
  const authGeneration = useRef(0);
  const loadGeneration = useRef(0);
  const loadAbort = useRef<AbortController | null>(null);
  const saveInFlight = useRef(false);
  const [section, setSection] = useState<Section>("general");
  const [preferenceNotice, setPreferenceNotice] = useState("");
  const [view, setView] = useState<View | null>(null),
    [draft, setDraft] = useState<Settings | null>(null),
    [loading, setLoading] = useState(false),
    [saving, setSaving] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [start, setStart] = useState(readStart),
    [now, setNow] = useState(Date.now());

  const fail = useCallback(
    (e: unknown) => {
      if (e instanceof ApiError && e.status === 401) {
        onAuthExpired();
        return "Sesi berakhir. Masuk kembali untuk membuka pengaturan.";
      }
      return (e as Error).message || "Pengaturan belum dapat dimuat.";
    },
    [onAuthExpired],
  );
  // Auth boundaries invalidate reads and writes from the previous account.
  useEffect(() => {
    authGeneration.current++;
    saveInFlight.current = false;
    setSaving(false);
    if (!signed) {
      setView(null);
      setDraft(null);
      savedSettings.current = null;
      setError("");
      setNotice("");
    }
    return () => { authGeneration.current++; };
  }, [signed]);
  const load = useCallback(async () => {
    if (!signed || !active || saveInFlight.current) return;
    loadAbort.current?.abort();
    const controller = new AbortController();
    loadAbort.current = controller;
    const request = ++loadGeneration.current;
    const account = authGeneration.current;
    const current = () => request === loadGeneration.current && account === authGeneration.current && !controller.signal.aborted;
    setLoading(true);
    try {
      const next = (await api("machines-settings", undefined, true, controller.signal)) as View;
      if (!current()) return;
      const previous = savedSettings.current;
      savedSettings.current = pick(next.settings);
      setView(next);
      setDraft((value) => !value || (previous && (Object.keys(value) as (keyof Settings)[]).every(key => value[key] === previous[key])) ? pick(next.settings) : value);
      setError("");
      setNow(Date.now());
    } catch (e) {
      if (current()) setError(fail(e));
    } finally {
      if (current()) setLoading(false);
    }
  }, [signed, active, fail]);
  useEffect(() => {
    setLoading(false);
    if (signed && active) void load();
    const timer = signed && active ? window.setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 60000) : undefined;
    return () => {
      window.clearInterval(timer);
      ++loadGeneration.current;
      loadAbort.current?.abort();
      loadAbort.current = null;
    };
  }, [signed, active, load]);

  const changed =
    !!view &&
    !!draft &&
    (Object.keys(draft) as (keyof Settings)[]).some((key) => draft[key] !== view.settings[key]);
  async function save() {
    if (!signed || !draft || saveInFlight.current) return;
    const account = authGeneration.current;
    saveInFlight.current = true;
    // A pre-save GET must never overwrite the accepted write response.
    ++loadGeneration.current;
    loadAbort.current?.abort();
    setLoading(false);
    setSaving(true);
    setNotice("");
    try {
      const next = (await api("machines-settings", draft)) as View;
      if (account !== authGeneration.current) return;
      savedSettings.current = pick(next.settings);
      setView(next);
      setDraft(pick(next.settings));
      setError("");
      setNow(Date.now());
      setNotice("Pengaturan tersimpan. Pekerja mengikuti aturan baru mulai klaim berikutnya.");
    } catch (e) {
      if (account === authGeneration.current) setError(fail(e));
    } finally {
      if (account === authGeneration.current) {
        saveInFlight.current = false;
        setSaving(false);
      }
    }
  }
  function chooseStart(mode: StartMode) {
    setStart(mode);
    try {
      localStorage.setItem(startModeKey, mode);
      setPreferenceNotice("Halaman pembuka disimpan di perangkat ini.");
    } catch { setPreferenceNotice("Pilihan diterapkan untuk sesi ini. Penyimpanan perangkat tidak tersedia."); }
  }

  const backup: Worker = draft?.primary_worker === "claude" ? "codex" : "claude";
  const set = (patch: Partial<Settings>) => {
    setNotice("");
    setDraft((current) => (current ? { ...current, ...patch } : current));
  };

  function openPublisher(tab: "profile" | "appearance") {
    if (onOpenPublisherTab) onOpenPublisherTab(tab); else onOpen("halaman");
  }
  return (
    <section className="agent-studio settings-studio" aria-labelledby="settings-title">
      <header className="settings-top">
        <p className="agent-eyebrow">PREFERENSI & LAYANAN</p>
        <h1 id="settings-title">Pengaturan</h1>
        <p>Sesuaikan ruang kerja, halaman publik, dan cara tim memproduksi mesin.</p>
      </header>
      <div className="settings-layout">
        <nav className="settings-categories" aria-label="Kategori pengaturan">
          {sections.map(({id,label,icon:Icon})=><button type="button" key={id} aria-current={section===id?"page":undefined} onClick={()=>setSection(id)}><Icon size={18}/><span>{label}</span>{id==="workers"&&changed&&<i className="settings-dirty" aria-label="Perubahan belum disimpan"/>}</button>)}
        </nav>
        <div className="settings-content">
          {section==="general"&&<section className="agent-card settings-card" aria-labelledby="settings-general">
            <div className="settings-section-intro"><span className="settings-kicker">PERANGKAT INI</span><h2 id="settings-general">Mulai dari tempat yang tepat</h2><p>Pilih halaman yang dibuka saat Anda masuk ke Alur tanpa tautan khusus.</p></div>
            <div className="settings-field"><span className="settings-label">Halaman pembuka</span><div className="settings-segment" role="radiogroup" aria-label="Halaman pembuka">
              {([["halaman","Halaman"],["mesin","Mesin"],["editor","Alur"]] as const).map(([mode,label])=><button key={mode} type="button" role="radio" aria-checked={start===mode} onClick={()=>chooseStart(mode)}>{label}</button>)}
            </div><small>Preferensi ini tersimpan otomatis di browser ini.</small></div>
            {preferenceNotice&&<p className="machine-notice" role="status">{preferenceNotice}</p>}
            <div className="settings-row"><div><h3>Ruang kerja Anda</h3><p>Halaman untuk mengelola situs; Mesin untuk produksi dan review; Alur untuk menyusun workflow.</p></div><button type="button" className="secondary" onClick={()=>onOpen(start)}>Buka {start==="editor"?"Alur":start==="mesin"?"Mesin":"Halaman"}</button></div>
          </section>}
          {section==="appearance"&&<>
            <WorkspaceAppearance/>
            <p className="settings-help">Template Alur diterapkan langsung dan disimpan di perangkat ini.</p>
            <section className="agent-card settings-card" aria-labelledby="settings-other-appearance"><h2 id="settings-other-appearance">Tampilan lainnya</h2>
              <div className="settings-row"><div><h3>Halaman publik OrangMesin</h3><p>Atur tema, aksen warna, dan identitas halaman yang dilihat pengunjung.</p></div><button type="button" className="secondary" onClick={()=>openPublisher("appearance")}>Atur tampilan</button></div>
              <div className="settings-row"><div><h3>Workspace mesin</h3><p>Pilih template antarmuka per mesin melalui pengaturan publikasinya. Model dan mekanisme tetap terpisah.</p></div><button type="button" className="secondary" onClick={()=>onOpen("mesin")}>Atur mesin</button></div>
            </section>
          </>}
          {section==="public"&&<section className="agent-card settings-card" aria-labelledby="settings-public"><div className="settings-section-intro"><span className="settings-kicker">ORANGMESIN</span><h2 id="settings-public">Halaman & akses pengunjung</h2><p>Perubahan situs disiapkan sebagai draf dan ditayangkan dari pengelola halaman.</p></div>
            <div className="settings-row"><div><h3>Profil & media sosial</h3><p>Nama, deskripsi, logo teks, serta tautan YouTube dan Instagram.</p></div><button type="button" className="secondary" onClick={()=>openPublisher("profile")}>Edit profil</button></div>
            <div className="settings-row"><div><h3>Konten & urutan halaman</h3><p>Susun kartu mesin, tautan, dan video; pilih konten yang ditampilkan.</p></div><button type="button" className="secondary" onClick={()=>onOpen("halaman")}>Kelola halaman</button></div>
            <div className="settings-row"><div><h3>Publikasi, harga & template mesin</h3><p>Review versi model, tentukan akses gratis atau berbayar, lalu pilih template workspace.</p></div><button type="button" className="secondary" onClick={()=>onOpen("mesin")}>Kelola mesin</button></div>
            <div className="settings-row"><div><h3>Penjualan</h3><p>Lihat riwayat transaksi dan status pembayaran yang tercatat.</p></div><button type="button" className="secondary" onClick={()=>onOpen("penjualan")}>Buka penjualan</button></div>
            <div className="settings-row"><div><h3>Akses pelanggan & afiliasi</h3><p>Kelola hak akses, periksa pembayaran, dan administrasi afiliasi melalui layanan pengelola.</p></div><a className="secondary" href="/admin.html" target="_blank" rel="noreferrer">Kelola layanan</a></div>
            <a className="settings-external" href="/" target="_blank" rel="noreferrer">Lihat halaman publik</a>
          </section>}
          {section==="workers"&&<>
            <section className="agent-card settings-card"><div className="settings-section-intro"><span className="settings-kicker">PRODUKSI MESIN</span><h2>AI, peran & worker</h2><p>Model AI dipilih pada langkah workflow. Aturan di bawah menentukan worker yang boleh mengambil pekerjaan.</p></div><div className="settings-actions"><button className="secondary" type="button" onClick={()=>onOpen("editor")}>Atur workflow</button><button className="secondary" type="button" onClick={()=>onOpen("tim")}>Lihat peran tim</button></div><p className="settings-help">Mengaktifkan worker memberi izin mengambil antrean. Worker perlu dijalankan pada host yang terhubung; statusnya mengikuti laporan terakhir.</p></section>
      {!signed ? (
        <section className="agent-card settings-card">
          <h2>Pekerja produksi</h2>
          <p>Masuk dengan akun pemilik untuk mengatur pekerja dan melihat antrean.</p>
          <button type="button" className="primary" onClick={onLogin}>
            <LogIn size={16} /> Masuk
          </button>
        </section>
      ) : (
        <>
          {error && (
            <p className="machine-error" role="alert">
              {error}
            </p>
          )}
          <section className="agent-card settings-card" aria-labelledby="settings-workers">
            <div className="agent-section-heading">
              <h2 id="settings-workers">Pekerja produksi</h2>
              <button type="button" aria-label="Muat ulang pengaturan" onClick={() => void load()} disabled={loading}>
                <RefreshCw size={16} className={loading ? "agent-spin" : ""} />
              </button>
            </div>
            {!draft || !view ? (
              <p role="status">{loading ? "Memuat pengaturan…" : "Pengaturan belum dimuat."}</p>
            ) : (
              <>
                <div className="settings-field">
                  <span className="settings-label">Pekerja utama</span>
                  <div className="settings-segment" role="radiogroup" aria-label="Pekerja utama">
                    {(["claude", "codex"] as Worker[]).map((worker) => (
                      <button
                        key={worker}
                        type="button"
                        role="radio"
                        disabled={saving}
                        aria-checked={draft.primary_worker === worker}
                        onClick={() => set({ primary_worker: worker })}
                      >
                        {worker === "claude" ? <Sparkles size={15} /> : <Bot size={15} />}
                        {short[worker]}
                      </button>
                    ))}
                  </div>
                  <small>
                    {short[draft.primary_worker]} diprioritaskan mengambil pekerjaan baru. {short[backup]} hanya cadangan: mengambil
                    alih bila {short[draft.primary_worker]} berhenti di tengah pekerjaan, atau tidak aktif selama
                    waktu di bawah.
                  </small>
                </div>

                {(["claude", "codex"] as Worker[]).map((worker) => {
                  const key = worker === "claude" ? "claude_enabled" : "codex_enabled";
                  const on = draft[key];
                  return (
                    <div className="settings-worker-block" key={worker}>
                    <div className="settings-worker">
                      <div>
                        <strong>
                          {names[worker]}
                          <span className="settings-role">
                            {draft.primary_worker === worker ? "Utama" : "Cadangan"}
                          </span>
                        </strong>
                        <small>
                          {worker === "claude" ? "Pekerja Claude yang terhubung" : "Pekerja Codex yang terhubung"}
                        </small>
                      </div>
                      <label className="settings-switch">
                        <input
                          type="checkbox"
                          disabled={saving}
                          checked={on}
                          onChange={(e) => set({ [key]: e.target.checked } as Partial<Settings>)}
                        />
                        <span aria-hidden="true" />
                        <span className="sr-only">{names[worker]} aktif</span>
                        <em>{on ? "Aktif" : "Dijeda"}</em>
                      </label>
                    </div>
                    <WorkerQuota
                      worker={worker}
                      settings={view.settings}
                      checkin={view.workers[worker]}
                      sessions={view.active.map((a) => ({ ...a, updated_at: a.updated_at ?? "", status: "running" }))}
                      now={now}
                      countToday={false}
                      compact
                    />
                    </div>
                  );
                })}

                <label className="settings-field">
                  <span className="settings-label">Cadangan mengambil alih bila pekerja utama tidak aktif selama</span>
                  <select
                    value={draft.takeover_minutes}
                    disabled={saving}
                    onChange={(e) => set({ takeover_minutes: Number(e.target.value) })}
                  >
                    {[...new Set([...takeoverChoices, draft.takeover_minutes])]
                      .sort((a, b) => a - b)
                      .map((minutes) => (
                        <option key={minutes} value={minutes}>
                          {minutes < 60 || minutes % 60 ? `${minutes} menit` : `${minutes / 60} jam`}
                        </option>
                      ))}
                  </select>
                  {draft.primary_worker === "claude" && (
                    <small>Jika worker Claude dijadwalkan per jam, pilih jeda lebih dari 60 menit.</small>
                  )}
                </label>

                {!draft.claude_enabled && !draft.codex_enabled && (
                  <p className="machine-warning">Kedua pekerja dijeda. Mesin baru akan menunggu di antrean.</p>
                )}
                {draft.primary_worker === "claude" && draft.takeover_minutes <= 60 && draft.codex_enabled && (
                  <p className="machine-warning">
                    Jika Claude dijadwalkan per jam, Codex dapat mengambil antrean di sela jadwalnya.
                  </p>
                )}
                <div className="settings-actions">
                  <button type="button" className="primary" onClick={() => void save()} disabled={!changed || saving}>
                    <Save size={16} /> {saving ? "Menyimpan…" : "Simpan pengaturan"}
                  </button>
                  {changed && (
                    <button type="button" className="secondary" disabled={saving} onClick={() => setDraft(pick(view.settings))}>
                      Batal
                    </button>
                  )}
                </div>
                {notice && (
                  <p className="machine-notice" role="status">
                    {notice}
                  </p>
                )}
              </>
            )}
          </section>

          {view && (
            <section className="agent-card settings-card" aria-labelledby="settings-queue">
              <h2 id="settings-queue">Antrean produksi</h2>
              <p className="settings-state">
                {view.primary_alive
                  ? `${short[view.settings.primary_worker]} (utama) aktif.`
                  : `${short[view.settings.primary_worker]} (utama) belum terdeteksi aktif. Pengambilalihan mengikuti izin dan jeda yang tersimpan.`}
              </p>
              <dl className="settings-queue">
                {queueLabels.map(([key, label]) => (
                  <div key={key} className={key}>
                    <dt>{label}</dt>
                    <dd>{view.queue[key]}</dd>
                  </div>
                ))}
              </dl>
              {view.active.length > 0 && (
                <ul className="settings-active">
                  {view.active.map((row) => (
                    <li key={row.id}>
                      <strong>
                        {row.brand} {row.model}
                      </strong>
                      <small>{row.worker ? `Dikerjakan ${short[row.worker]}` : "Dikerjakan"}</small>
                    </li>
                  ))}
                </ul>
              )}
              <button type="button" className="secondary" onClick={() => onOpen("mesin")}>
                Buka Mesin
              </button>
            </section>
          )}
        </>
      )}

          </>}
          {section==="integrations"&&<section className="agent-card settings-card" aria-labelledby="settings-integrations"><div className="settings-section-intro"><span className="settings-kicker">LAYANAN & SUMBER</span><h2 id="settings-integrations">Integrasi</h2><p>Buka pengaturan yang tersedia atau panduan layanan untuk menyambungkan produksi.</p></div>
            <div className="settings-row"><div><h3>GitHub · sumber bersama</h3><p>Model, runtime, UI, referensi, dan instruksi agen dikelompokkan di repositori PelautJagoMesin.</p></div><a className="secondary" href={repository} target="_blank" rel="noreferrer">Buka repositori</a></div>
            <div className="settings-row"><div><h3>Worker Blender & agen AI</h3><p>Ikuti kontrak worker, konfigurasi host, dan pemeriksaan hasil sebelum menjalankan produksi otomatis.</p></div><a className="secondary" href={repository+"/blob/cloudflare-store/apps/alur-workflow/worker/README.md"} target="_blank" rel="noreferrer">Panduan worker</a></div>
            <div className="settings-row"><div><h3>Konektor workflow</h3><p>Tambahkan dan uji layanan yang digunakan pada langkah Alur. Koneksi mengikuti kemampuan penyedia.</p></div><button className="secondary" type="button" onClick={()=>onOpen("editor")}>Buka Alur</button></div>
            <div className="settings-row"><div><h3>Pembayaran & layanan akun</h3><p>Konfigurasi penyedia dan kunci rahasia dikelola di server. Ikuti panduan operasional untuk perubahan layanan.</p></div><a className="secondary" href={repository+"/blob/cloudflare-store/docs/operations/README.md"} target="_blank" rel="noreferrer">Panduan layanan</a></div>
          </section>}
          {section==="account"&&<section className="agent-card settings-card" aria-labelledby="settings-account"><div className="settings-section-intro"><span className="settings-kicker">SESI ALUR</span><h2 id="settings-account">Akun & sesi</h2><p>{signed?"Anda masuk ke sesi pengelola Alur. Hak akses diperiksa oleh server pada setiap tindakan.":"Masuk untuk menyimpan pengaturan produksi dan mengelola halaman publik."}</p></div>
            {signed?<button type="button" className="secondary settings-logout" onClick={onLogout}><LogOut size={16}/>Keluar dari akun</button>:<button type="button" className="primary" onClick={onLogin}><LogIn size={16}/>Masuk</button>}
            <p className="settings-help">Preferensi tampilan dan halaman pembuka tetap tersimpan di perangkat ini setelah keluar.</p>
          </section>}
        </div>
      </div>
    </section>
  );
}
