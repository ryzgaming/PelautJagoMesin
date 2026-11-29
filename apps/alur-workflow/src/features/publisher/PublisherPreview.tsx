import type { CSSProperties } from "react";
import { Box, Link2, Video } from "lucide-react";
import { money, type PublisherDocument } from "./publisher";
const previews=new Set(['shinko-gj-sim','man-l2330h','tanabe-h74','alfa-laval-mab206s']);
/** Draft presentation only: no publication, checkout or model loading. */
export default function PublisherPreview({document}:{document:PublisherDocument}) {
 const items=document.items.filter(item=>item.visible);
 const featured=items.find(item=>item.type==='machine');
 return <div className={'publisher-public-preview '+document.theme} style={{'--page-accent':document.accent} as CSSProperties} aria-label="Pratinjau draf halaman publik">
  <header className="publisher-preview-brand"><span className="publisher-preview-logo">{document.profile.logoText}</span><strong>{document.profile.name}</strong><small>ID / EN</small></header>
  <section className="publisher-preview-hero">
   <p className="publisher-preview-eyebrow">MARINE ENGINEERING, MADE TANGIBLE</p>
   <h2>Engineering.<br/><span>Reimagined.</span></h2>
   <p className="publisher-preview-bio">{document.profile.bio}</p>
   <div className="publisher-preview-actions">{featured&&<span className="publisher-preview-button">{featured.access==='free'?'Eksplorasi workspace':'Lihat akses mesin'}</span>}<span>Lihat koleksi</span></div>
   <p className="publisher-preview-audience">Untuk taruna. Cadet. Marine engineer.</p>
   {featured&&<div className="publisher-preview-feature"><div><span>{featured.title}</span><small>PRATINJAU</small></div>{previews.has(featured.productId)?<img src={'/foto/'+featured.productId+'-desktop.png'} alt={featured.title} onError={e=>{e.currentTarget.hidden=true}}/>:<Box aria-hidden="true"/>}</div>}
   <div className="publisher-preview-social">{document.profile.youtube&&<span>YouTube</span>}{document.profile.instagram&&<span>Instagram</span>}</div>
  </section>
  <section className="publisher-preview-experience"><p className="publisher-preview-eyebrow">PERSPEKTIF BARU UNTUK BELAJAR</p><h3>Setiap komponen.<br/>Sebuah pemahaman baru.</h3><p>Buka lapisan, ikuti gerakan, dan temukan bagaimana setiap bagian bekerja bersama.</p></section>
  <section className="publisher-preview-collection"><p className="publisher-preview-eyebrow">THE ENGINE ROOM COLLECTION</p><h3>Pilih mesin.<br/>Mulai memahami.</h3><div className="publisher-preview-cards">{items.map(item=><article className={'publisher-preview-card '+item.type} key={item.id}>
   {item.type==='machine'&&previews.has(item.productId)?<img src={'/foto/'+item.productId+'-desktop.png'} alt={item.title} onError={e=>{e.currentTarget.hidden=true}}/>:item.type==='video'?<Video aria-hidden="true"/>:item.type==='machine'?<Box aria-hidden="true"/>:<Link2 aria-hidden="true"/>}
   <div><strong>{item.title}</strong>{item.type==='machine'&&<span className="publisher-preview-tag">{item.access==='free'?'GRATIS':money(item.priceIdr)}</span>}{item.description&&<p>{item.description}</p>}{item.type==='machine'&&<span className="publisher-preview-button">{item.access==='free'?'Buka workspace':'Lihat akses'}</span>}</div>
  </article>)}</div>{!items.length&&<p>Belum ada konten yang ditampilkan.</p>}</section>
  <p className="publisher-preview-footer">Pratinjau draf · bukan halaman yang sedang tayang</p>
 </div>;
}
