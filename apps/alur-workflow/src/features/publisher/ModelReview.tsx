import {useEffect,useRef,useState} from 'react';
import {alurBase} from '../../paths';

export const reviewProducts = new Set(['tanabe-h74','alfa-laval-mab206s','shinko-gj-sim']);
const revision = 'r09';

export default function ModelReview({productId,title}:{productId:string;title:string}) {
  const [opened,setOpened] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(()=>{
    if(!opened)return;
    const close=(e:MessageEvent)=>{
      if(frame.current && e.source===frame.current.contentWindow && e.data?.type==='orangmesin:close-review')setOpened(false);
    };
    window.addEventListener('message',close);
    return ()=>window.removeEventListener('message',close);
  },[opened]);
  const label = revision.replace('-', ' ').toUpperCase();
  const path = alurBase+'api/model-review?'+new URLSearchParams({product:productId,revision});
  return <section className="artifact-viewer owner-machine-preview" aria-label={'Kandidat '+label+' '+title}>
    <div><strong>{title} · kandidat {label}</strong>
      {opened && <button onClick={()=>setOpened(false)}>Tutup kandidat</button>}
    </div>
    {opened ? <iframe ref={frame} key={path} src={path} sandbox="allow-scripts" title={'Kandidat '+label+' '+title} allowFullScreen/>
      : <div className="machine-model-empty"><h3>Kandidat {label} untuk review pemilik</h3>
        <p>R09 Academy: 28/42/49 langkah sesuai mesin, pilihan bab, fokus lokal, gerak/aliran demonstrasi, kuis, dan narasi suara lokal jika tersedia. Perbaikan R08 tetap dipertahankan. Gangguan ilustratif; QA independen dan GPU belum terverifikasi.</p>
        <button onClick={()=>setOpened(true)}>Buka kandidat {label}</button>
      </div>}
  </section>;
}
