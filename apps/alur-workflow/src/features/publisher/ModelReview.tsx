import {useEffect,useRef,useState} from 'react';
import {alurBase} from '../../paths';

export const reviewProducts = new Set(['tanabe-h74','alfa-laval-mab206s','shinko-gj-sim']);
const revisions = ['r04', 'r04-detail', 'r04-cgi', 'r03', 'r02'] as const;

export default function ModelReview({productId,title}:{productId:string;title:string}) {
  const [opened,setOpened] = useState(false);
  const [revision,setRevision] = useState<(typeof revisions)[number]>('r04');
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
      <div role="group" aria-label="Pilih revisi kandidat">
        {revisions.map(id=><button key={id} aria-pressed={revision===id} onClick={()=>setRevision(id)}>{id.replace('-', ' ').toUpperCase()}</button>)}
        {opened && <button onClick={()=>setOpened(false)}>Tutup kandidat</button>}
      </div>
    </div>
    {opened ? <iframe ref={frame} key={path} src={path} sandbox="allow-scripts" title={'Kandidat '+label+' '+title} allowFullScreen/>
      : <div className="machine-model-empty"><h3>Kandidat {label} untuk review pemilik</h3>
        <p>Pilih revisi untuk memeriksa bentuk rakitan, komponen dan mekanisme. R04 DETAIL membuka hierarki node GLB asli tanpa menambah geometri. R04 CGI masih memerlukan QA WebGL.</p>
        <button onClick={()=>setOpened(true)}>Buka kandidat {label}</button>
      </div>}
  </section>;
}
