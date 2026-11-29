export type PageTheme = "dark" | "light" | "technical";
export type MachineTemplate = "studio-dark" | "light" | "technical";
export type PublisherProfile = {
  name: string;
  bio: string;
  youtube: string;
  instagram: string;
  logoText: string;
};
export type MachineCard = {
  id: string;
  type: "machine";
  title: string;
  description: string;
  visible: boolean;
  productId: string;
  access: "free" | "paid";
  priceIdr: number;
  template: MachineTemplate;
};
export type LinkCard = {
  id: string;
  type: "link" | "video";
  title: string;
  description: string;
  visible: boolean;
  url: string;
};
export type PublisherCard = MachineCard | LinkCard;
export type PublisherDocument = {
  schema: 1;
  profile: PublisherProfile;
  theme: PageTheme;
  accent: string;
  items: PublisherCard[];
};
export type PublisherProduct = {
  id: string;
  title: string;
  category: string;
  description: string;
  price_idr: number;
  is_free: boolean;
  active: boolean;
  workspace_template?: MachineTemplate;
  sourceReady: boolean;
};
export type PublisherOrder = {
  id: string;
  product_id: string;
  amount_idr: number;
  status: string;
  created_at: string;
};
export type PublisherCandidate = {
  id: string;
  artifactId: string;
  versionId: string;
  commit: string;
  title: string;
  productId: string;
  registered: boolean;
  sourceReady: boolean;
  sourceUrl: string;
};
export type PublisherArchivedMachine = {
  machineId: string;
  title: string;
  archivedAt: string;
  productIds: string[];
  artifactIds: string[];
  sessionKeys: string[];
};
export type PublisherEnvelope = {
  revision: number;
  publishedRevision: number;
  updatedAt: string | null;
  publishedAt: string | null;
  draft: PublisherDocument;
  products: PublisherProduct[];
  orders: PublisherOrder[];
  candidates?: PublisherCandidate[];
  archivedMachines?: PublisherArchivedMachine[];
  checkoutEnabled?: boolean;
};
export const pageThemes = [
  { id: "dark", label: "Studio Gelap" },
  { id: "light", label: "Studio Terang" },
  { id: "technical", label: "Teknis" },
] as const;
export const machineTemplates = [
  { id: "studio-dark", label: "Studio Gelap" },
  { id: "light", label: "Studio Terang" },
  { id: "technical", label: "Teknis" },
] as const;
export const money = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
export const cloneDocument = (value: PublisherDocument): PublisherDocument =>
  JSON.parse(JSON.stringify(value));
export function normalizeDocument(value: PublisherDocument): PublisherDocument {
  const doc = cloneDocument(value);
  for (const key of Object.keys(doc.profile) as (keyof PublisherProfile)[]) {
    doc.profile[key] = doc.profile[key].trim();
  }
  doc.items = doc.items.map((item) => ({
    ...item,
    title: item.title.trim(),
    description: item.description.trim(),
    ...(item.type === "machine" ? {} : { url: item.url.trim() }),
  }));
  return doc;
}
// Compare normalized text independent of JSON object-key order.
export function documentSignature(value: PublisherDocument): string {
  const canonical = (x: unknown): unknown =>
    typeof x === "string"
      ? x.trim()
      : Array.isArray(x)
        ? x.map(canonical)
        : x && typeof x === "object"
          ? Object.fromEntries(
              Object.entries(x)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([key, v]) => [key, canonical(v)]),
            )
          : x;
  return JSON.stringify(canonical(value));
}
export function safePublisherUrl(value: string, optional = false) {
  if (!value) return optional;
  if (/[\s\x00-\x1f\x7f\\]/.test(value)) return false;
  try {
    const url = new URL(value);
    return (
      (optional
        ? ["https:", "http:"]
        : ["https:", "http:", "mailto:", "tel:"]
      ).includes(url.protocol) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}
export function documentError(
  doc: PublisherDocument,
  products: PublisherProduct[],
): string {
  doc = normalizeDocument(doc);
  if (!doc.profile.name.trim() || doc.profile.name.length > 80)
    return "Isi nama halaman, maksimal 80 karakter.";
  if (!doc.profile.logoText.trim() || doc.profile.logoText.length > 8)
    return "Isi teks logo, maksimal 8 karakter.";
  if (doc.profile.bio.length > 500)
    return "Deskripsi profil maksimal 500 karakter.";
  if (
    !safePublisherUrl(doc.profile.youtube, true) ||
    !safePublisherUrl(doc.profile.instagram, true) ||
    doc.profile.youtube.length > 2048 ||
    doc.profile.instagram.length > 2048
  )
    return "Periksa tautan sosial pada profil.";
  if (!/^#[a-f\d]{6}$/i.test(doc.accent))
    return "Pilih warna aksen yang valid.";
  if (!pageThemes.some((t) => t.id === doc.theme))
    return "Pilih template halaman yang tersedia.";
  if (doc.items.length > 100) return "Halaman maksimal memuat 100 kartu.";
  const ids = new Set<string>(),
    machines = new Set<string>();
  for (const item of doc.items) {
    if (typeof item.visible !== "boolean")
      return "Periksa pengaturan tampil/sembunyi kartu.";
    if (!item.id || ids.has(item.id)) return "Identitas kartu harus unik.";
    ids.add(item.id);
    if (
      !item.title.trim() ||
      item.title.length > 120 ||
      item.description.length > 500
    )
      return "Periksa judul dan deskripsi kartu.";
    if (item.type === "machine") {
      if (!["free", "paid"].includes(item.access))
        return "Pilih akses gratis atau berbayar.";
      const product = products.find((p) => p.id === item.productId);
      if (!product || machines.has(item.productId))
        return "Mesin harus terdaftar dan hanya boleh mempunyai satu kartu.";
      machines.add(item.productId);
      if (item.visible && !product.sourceReady)
        return `Sumber ${item.title} belum siap untuk dipublikasikan.`;
      if (
        !Number.isSafeInteger(item.priceIdr) ||
        item.priceIdr < 0 ||
        (item.access === "paid" && item.priceIdr < 1) ||
        (item.access === "free" && item.priceIdr !== 0)
      )
        return `Periksa harga ${item.title}. Mesin berbayar memerlukan nominal rupiah bulat positif.`;
      if (!machineTemplates.some((t) => t.id === item.template))
        return "Pilih template workspace yang tersedia.";
    } else if (!safePublisherUrl(item.url) || item.url.length > 2048)
      return `Gunakan URL yang valid untuk ${item.title}.`;
  }
  return "";
}
export function readPublisherEnvelope(value: unknown): PublisherEnvelope {
  if (!value || typeof value !== "object")
    throw Error("Data pengelolaan halaman tidak dapat dibaca.");
  const v = value as PublisherEnvelope;
  const obj = (x: unknown): x is Record<string, unknown> =>
    !!x && typeof x === "object" && !Array.isArray(x);
  const strings = (x: Record<string, unknown>, keys: string[]) =>
    keys.every((k) => typeof x[k] === "string");
  const fail = () => {
    throw Error("Kontrak pengelolaan halaman belum tersedia atau tidak valid.");
  };
  if (
    !Number.isSafeInteger(v.revision) ||
    v.revision < 0 ||
    !Number.isSafeInteger(v.publishedRevision) ||
    v.publishedRevision < 0 ||
    !obj(v.draft) ||
    v.draft.schema !== 1 ||
    !obj(v.draft.profile) ||
    !strings(v.draft.profile, [
      "name",
      "bio",
      "youtube",
      "instagram",
      "logoText",
    ]) ||
    !Array.isArray(v.draft.items) ||
    !Array.isArray(v.products) ||
    !Array.isArray(v.orders)
  )
    return fail();
  if (
    !pageThemes.some((t) => t.id === v.draft.theme) ||
    typeof v.draft.accent !== "string" ||
    !/^#[a-f\d]{6}$/i.test(v.draft.accent)
  )
    return fail();
  for (const item of v.draft.items) {
    if (
      !obj(item) ||
      !strings(item, ["id", "type", "title", "description"]) ||
      typeof item.visible !== "boolean"
    )
      return fail();
    if (item.type === "machine") {
      if (
        !strings(item, ["productId", "access", "template"]) ||
        !["free", "paid"].includes(item.access as string) ||
        !Number.isSafeInteger(item.priceIdr) ||
        !machineTemplates.some((t) => t.id === item.template)
      )
        return fail();
    } else if (
      !["link", "video"].includes(item.type as string) ||
      typeof item.url !== "string"
    )
      return fail();
  }
  for (const p of v.products)
    if (
      !obj(p) ||
      !strings(p, ["id", "title", "category", "description"]) ||
      !Number.isSafeInteger(p.price_idr) ||
      typeof p.is_free !== "boolean" ||
      typeof p.active !== "boolean" ||
      typeof p.sourceReady !== "boolean"
    )
      return fail();
  for (const order of v.orders)
    if (
      !obj(order) ||
      !strings(order, ["id", "product_id", "status", "created_at"]) ||
      !Number.isSafeInteger(order.amount_idr)
    )
      return fail();
  if (v.candidates !== undefined) {
    if (!Array.isArray(v.candidates)) return fail();
    for (const c of v.candidates)
      if (
        !obj(c) ||
        !strings(c, [
          "id",
          "artifactId",
          "versionId",
          "commit",
          "title",
          "productId",
          "sourceUrl",
        ]) ||
        typeof c.registered !== "boolean" ||
        typeof c.sourceReady !== "boolean" ||
        !/^https:\/\/github\.com\//.test(c.sourceUrl) ||
        !safePublisherUrl(c.sourceUrl) ||
        !/^[a-f0-9]{40}$/i.test(c.commit)
      )
        return fail();
  }
  if (v.archivedMachines !== undefined) {
    if (!Array.isArray(v.archivedMachines)) return fail();
    for (const archive of v.archivedMachines) {
      if (!obj(archive) || !strings(archive, ["machineId", "title", "archivedAt"]) || !archive.machineId || archive.machineId.length > 1000 ||
          ![archive.productIds, archive.artifactIds, archive.sessionKeys].every(list => Array.isArray(list) && list.every(id => typeof id === "string"))) return fail();
    }
  }
  return {...v, archivedMachines: v.archivedMachines || []};
}
