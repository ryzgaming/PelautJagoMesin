export type ArtifactVersion={id:string;label:string;commit:string;package?:string;parentVersion?:string;summary:string;sourceVerified:boolean;modelRevision:string;componentCount:number;componentCountUnit?:'components'|'selectable-assemblies';modelIntegrity:Record<string,string>;previewUrl:string;previewMinimalUrl:string;integrityUrl:string;links:Record<string,string>};
export type Artifact={id:string;name:string;description:string;category?:string;package:string;status:'review-not-catalog'|'incomplete';origin:'imported-baseline'|string;qa:string;notes:string[];versions:ArtifactVersion[];sourceUrl?:string;externalWorkspaceUrl?:string};
export type ArtifactRegistry={schemaVersion:1;repository:string;buildCommit:string;workingTreeDirty:boolean;artifacts:Artifact[]};
export const providers=['GPT / Codex','Claude Code','Gemini / Antigravity','AI lainnya'] as const;
const id=(s:unknown):s is string=>typeof s==='string'&&/^[-a-z0-9]+$/.test(s);
function preview(path:unknown,artifact:string,version:string){return typeof path==='string'&&path.startsWith(`/alur/artifacts/${artifact}/${version}/`)&&/^\/[a-zA-Z0-9_./-]+$/.test(path)&&!path.includes('..')&&!path.includes('//')}
export function externalWorkspaceUrl(value:unknown):string|null{
 if(typeof value!=="string"||value.length>2048)return null;
 try{const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password?u.href:null}catch{return null}
}
export function readArtifactRegistry(value:unknown):ArtifactRegistry{
 const data=value as ArtifactRegistry;
 if(!data||data.schemaVersion!==1||data.repository!=='ryzgaming/PelautJagoMesin'||!/^[a-f0-9]{40}$/.test(data.buildCommit)||!Array.isArray(data.artifacts))throw new Error('Daftar artefak tidak valid.');
 const seen=new Set<string>();
 for(const a of data.artifacts){
  if(!id(a.id)||seen.has(a.id)||!Array.isArray(a.versions)||!Array.isArray(a.notes)||!['review-not-catalog','incomplete'].includes(a.status))throw new Error('Identitas artefak tidak valid.');seen.add(a.id);
  if(a.category!==undefined&&(typeof a.category!=='string'||!a.category.trim()||a.category.length>80))throw new Error('Kategori artefak tidak valid.');
  if(a.sourceUrl&&!new RegExp('^https://github\\.com/'+data.repository+'/tree/[a-f0-9]{40}/').test(a.sourceUrl))throw new Error('Sumber artefak belum lengkap harus menunjuk commit GitHub.');
  if(a.externalWorkspaceUrl!==undefined&&!externalWorkspaceUrl(a.externalWorkspaceUrl))throw new Error("Tautan workspace eksternal tidak valid.");
  const versions=new Set<string>();
  for(const v of a.versions){
   if(!id(v.id)||versions.has(v.id)||!/^[a-f0-9]{40}$/.test(v.commit)||!preview(v.previewUrl,a.id,v.id)||!preview(v.integrityUrl,a.id,v.id))throw new Error('Versi artefak tidak valid.');versions.add(v.id);
   if(!Number.isSafeInteger(v.componentCount)||v.componentCount<0||(v.componentCountUnit!==undefined&&!['components','selectable-assemblies'].includes(v.componentCountUnit)))throw new Error('Jumlah atau satuan inventaris artefak tidak valid.');
   if(!v.links||Object.values(v.links).some(url=>!url.startsWith(`https://github.com/${data.repository}/`)||!url.includes(`/${v.commit}/`)))throw new Error('Sumber artefak harus menunjuk commit GitHub.');
  }
  if(a.status==='incomplete'&&a.versions.length)throw new Error('Artefak belum lengkap tidak boleh memiliki preview siap pakai.');
 }
 return data;
}
export function makeHandoff(registry:ArtifactRegistry,artifact:Artifact,version:ArtifactVersion,provider:string,task:string){
 if(!artifact.versions.some(v=>v.id===version.id)||!version.sourceVerified)throw new Error('Serah terima memerlukan versi commit yang sudah dipublikasikan.');
 return `# Serah terima artefak OrangMesin\n\nPekerja tujuan: ${provider}\nMesin: ${artifact.name}\nArtefak: ${artifact.id}\nVersi dasar: ${version.id}\nRepo: https://github.com/${registry.repository}\nCommit sumber: ${version.commit}\nPaket: ${version.package||artifact.package}\nStatus: draf review, BELUM disetujui masuk katalog.\n\n## Tugas\n${task.trim()||'Tinjau paket dan temuan QA, lalu usulkan perbaikan yang dapat diverifikasi.'}\n\n## Mulai\nAmbil repo dan checkout commit sumber di atas. Jalankan git lfs pull untuk ${version.package||artifact.package}; pastikan yang diambil binary asli, bukan pointer. Baca AGENTS.md, agensi/ADOPSI-AI.md dan README paket. Aturan proyek terbaru untuk handoff ini dipatok terpisah dari baseline model: https://github.com/${registry.repository}/blob/${registry.buildCommit}/docs/perombakan/KONTRAK.md . Dokumen kontrak ini mungkin belum ada pada checkout baseline lama; ambil dari URL tersebut dan ikuti arahan pemilik yang lebih baru. Periksa kemampuan alat; jangan mengaku agent berjalan bila hanya menyiapkan tugas manual.\n\n## Batas perubahan\nModel, runtime, UI dan agensi terpisah. Jangan menimpa baseline ${version.id}. Buat kandidat pada branch tugas yang tepat, pertahankan identitas komponen, catat parentVersion, source commit, hash input/output dan bagian yang berubah. Jika hanya UI/efek, geometri harus tetap sama kecuali pemilik meminta perubahan model.\n\n## Hash model dasar\n${Object.entries(version.modelIntegrity).map(([p,h])=>`${p}: sha256:${h}`).join('\n')}\n\n## Hasil yang harus diserahkan\nSumber yang bisa diedit, generator/input, manifest aset+SHA-256, versi runtime/UI, catatan perubahan, temuan terbuka, serta QA independen sesuai cakupan. Untuk visual, sertakan sebelum-sesudah desktop dan HP dengan kamera/pose/waktu yang sama. Simpan di GitHub dan usulkan PR; daftarkan versi kandidat di agensi/artefak/registry.json menggunakan commit penuh. Jangan memakai chat privat atau localhost sebagai satu-satunya hasil. Model interaktif wajib tampil langsung di Alur → Mesin → Preview, memakai paket lokal yang dapat dimuat. Tautan eksternal saja bukan hasil selesai; jika paket belum tersedia, tandai preview sebagai pending. Jangan menerbitkan katalog tanpa persetujuan pemilik atas revisi yang sama.\n\n## Sumber\n${Object.entries(version.links).map(([name,url])=>`- ${name}: ${url}`).join('\n')}\n`;
}
