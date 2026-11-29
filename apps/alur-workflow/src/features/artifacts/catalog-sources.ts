export type CatalogSourceVersion={id:string;label:string;commit:string;sourceVerified:boolean;summary:string;links:Record<string,string>};
export type CatalogSource={productId:string;name:string;previewUrl:string;sourceAvailability:'repository'|'private-storage';sourceNotice:string;componentCount:null;masterSourceAvailable:false;previewIsVersionPinned:false;versions:CatalogSourceVersion[];links:Record<string,string>};
export type CatalogSources={schemaVersion:1;repository:string;buildCommit:string;workingTreeDirty:boolean;products:CatalogSource[]};
const knownIds=new Set(['shinko-gj-sim','man-l2330h','tanabe-h74','alfa-laval-mab206s']);
const fullCommit=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v);
function sourceLinks(value:unknown,repository:string,commit:string){
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const links=Object.values(value);
 return links.length>0&&links.every(url=>{
  if(typeof url!=='string')return false;
  const prefix=`https://github.com/${repository}/blob/${commit}/`;
  if(!url.startsWith(prefix))return false;
  const path=url.slice(prefix.length);
  return path.length>0&&!/[?#%\\]/.test(path)&&path.split('/').every(part=>!!part&&part!=='.'&&part!=='..');
 });
}
export function readCatalogSources(value:unknown):CatalogSources{
 const data=value as CatalogSources;
 if(!data||data.schemaVersion!==1||data.repository!=='ryzgaming/PelautJagoMesin'||!fullCommit(data.buildCommit)||typeof data.workingTreeDirty!=='boolean'||!Array.isArray(data.products))throw new Error('Sumber katalog belum valid.');
 const ids=new Set<string>();
 for(const source of data.products){
  if(!source||!knownIds.has(source.productId)||ids.has(source.productId)||typeof source.name!=='string'||typeof source.sourceNotice!=='string'||source.previewUrl!=='/workspace.html?product='+source.productId||!['repository','private-storage'].includes(source.sourceAvailability)||source.componentCount!==null||source.masterSourceAvailable!==false||source.previewIsVersionPinned!==false||!Array.isArray(source.versions)||!sourceLinks(source.links,data.repository,data.buildCommit))throw new Error('Identitas sumber katalog belum valid.');
  ids.add(source.productId);
  if(source.sourceAvailability==='private-storage'&&source.versions.length)throw new Error('Runtime privat belum mempunyai versi repo yang terverifikasi.');
  if(source.productId!=='shinko-gj-sim'&&source.sourceAvailability!=='private-storage')throw new Error('Sumber model premium belum tersedia di repo ini.');
  const versions=new Set<string>();
  for(const version of source.versions){
   if(!version||!/^repo-[a-f0-9]{12}$/.test(version.id)||versions.has(version.id)||version.commit!==data.buildCommit||version.id!=='repo-'+version.commit.slice(0,12)||version.sourceVerified!==true||typeof version.label!=='string'||typeof version.summary!=='string'||!sourceLinks(version.links,data.repository,version.commit))throw new Error('Snapshot sumber harus menunjuk commit repo yang terverifikasi.');
   versions.add(version.id);
  }
 }
 return data;
}
/** Manual, portable instructions. Creating this text does not run an external agent. */
export function makeCatalogHandoff(registry:CatalogSources,source:CatalogSource,provider:string,task:string,versionId?:string){
 readCatalogSources(registry);
 const registered=registry.products.find(item=>item.productId===source.productId);
 if(!registered||JSON.stringify(registered)!==JSON.stringify(source))throw new Error('Sumber mesin tidak terdaftar.');
 const version=versionId?source.versions.find(item=>item.id===versionId):source.versions[0];
 if(versionId&&!version)throw new Error('Versi sumber tidak tersedia.');
 return `# Serah terima mesin OrangMesin\n\nPekerja tujuan: ${provider}\nMesin: ${source.name}\nIdentitas produk: ${source.productId}\nRepo: https://github.com/${registry.repository}\nCommit sumber repo: ${version?.commit||registry.buildCommit}\nVersi model: ${version?version.label:'Belum terdaftar; commit repo bukan versi runtime privat.'}\nPreview berizin: ${source.previewUrl}\n\n## Tugas\n${task.trim()||'Audit sumber yang tersedia dan usulkan peningkatan yang dapat diverifikasi.'}\n\n## Ketersediaan sumber\n${source.sourceNotice}\nMaster Blender: belum tersedia dalam registri ini. Jumlah komponen: belum diverifikasi. Jangan mengisi angka, hash atau revisi rekaan.\n${source.sourceAvailability==='private-storage'?'Sebelum mengubah geometri/runtime, dapatkan ekspor sumber model melalui jalur berizin dari pemilik. Jangan menyamakan halaman katalog atau adapter UI dengan model asli. Jangan memasukkan kunci, token, URL Storage privat atau isi premium ke instruksi publik.':'Checkout commit sumber; mulai dari berkas simulator yang ditautkan. Jangan menganggap sumber lama sudah mengikuti pemisahan folder paket Yanmar.'}\n\n## Mulai dan batas perubahan\nBaca AGENTS.md dan agensi/ADOPSI-AI.md pada commit repo. Preview mengikuti workspace aktif dan aturan akses, bukan snapshot versi yang dipilih. Jangan melewati autentikasi atau hak akses untuk melihat model. Simpan baseline sebelum memisahkan model/data, runtime, UI dan agensi. Perubahan UI harus menjaga model dan mekanisme. Buat kandidat di branch tugas dengan manifest, hash sumber/hasil, catatan perubahan dan QA independen; jangan menimpa versi dasar atau menerbitkan kandidat tanpa review pemilik. Status katalog yang sudah ada bukan persetujuan atas revisi baru.\n\n## Hasil\nSumber yang dapat diedit, versi yang dapat diambil ulang dari GitHub, temuan yang belum selesai, dan bukti sebelum-sesudah desktop serta HP. Model interaktif wajib tampil langsung di Alur → Mesin → Preview, melalui paket atau sumber berizin yang dapat dimuat di halaman itu. Tautan eksternal saja bukan hasil selesai; bila model belum dapat dimuat inline, tandai preview sebagai pending. Jangan mengaku agen telah berjalan hanya karena instruksi ini disiapkan.\n\n## Sumber GitHub\n${Object.entries(version?.links||source.links).map(([label,url])=>`- ${label}: ${url}`).join('\n')}\n`;
}
