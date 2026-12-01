import {useEffect,useRef,useState} from 'react';
import {alurBase} from '../../paths';
import {enterCandidateFullscreen,leaveCandidateFullscreen} from './candidateFullscreen';

export const reviewProducts = new Set(['tanabe-h74','alfa-laval-mab206s','shinko-gj-sim']);
const revision = 'r11';

export default function ModelReview({productId,title}:{productId:string;title:string}) {
  const [opened,setOpened] = useState(false);
  const [expanded,setExpanded] = useState(false);
  const [nativeFullscreen,setNativeFullscreen] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const container = useRef<HTMLElement>(null);
  const close = () => {
    void leaveCandidateFullscreen(container.current);
    setExpanded(false);setNativeFullscreen(false);setOpened(false);
  };
  useEffect(()=>{
    const host=container.current;
    const changed=()=>setNativeFullscreen(document.fullscreenElement===host);
    const key=(event:KeyboardEvent)=>{if(event.key==='Escape')setExpanded(false);};
    document.addEventListener('fullscreenchange',changed);
    window.addEventListener('keydown',key);
    return ()=>{document.removeEventListener('fullscreenchange',changed);window.removeEventListener('keydown',key);void leaveCandidateFullscreen(host);};
  },[]);
  useEffect(()=>{
    if(!opened)return;
    const message=(e:MessageEvent)=>{
      if(frame.current && e.source===frame.current.contentWindow && e.origin==='null' && e.data?.type==='orangmesin:close-review')close();
    };
    window.addEventListener('message',message);
    return ()=>window.removeEventListener('message',message);
  },[opened]);
  async function fullscreen(){
    if(nativeFullscreen||document.fullscreenElement===container.current){await leaveCandidateFullscreen(container.current);return;}
    if(expanded){setExpanded(false);return;}
    const host=container.current;
    if(host&&await enterCandidateFullscreen(host))return;
    setExpanded(true);
  }
  const label = revision.toUpperCase();
  const path = alurBase+'api/model-review?'+new URLSearchParams({product:productId,revision});
  return <section ref={container} className={'artifact-viewer owner-machine-preview candidate-review'+(expanded?' is-expanded':'')} aria-label={'Kandidat '+label+' '+title}>
    <div><strong>{title} · kandidat {label}</strong>
      {opened && <div className="candidate-review-actions"><button onClick={()=>void fullscreen()} aria-label={expanded||nativeFullscreen?'Tutup layar penuh kandidat':'Layar penuh kandidat'} aria-pressed={expanded||nativeFullscreen}>{expanded||nativeFullscreen?'Keluar layar penuh':'Layar penuh'}</button><button onClick={close}>Tutup kandidat</button></div>}
    </div>
    {opened ? <iframe ref={frame} key={path} src={path} sandbox="allow-scripts" title={'Kandidat '+label+' '+title} allow="fullscreen" allowFullScreen/>
      : <div className="machine-model-empty"><h3>Kandidat {label} untuk review pemilik</h3>
        <p>R11: label komponen ringkas beristilah kamar mesin, garis penunjuk ketika terlihat, daftar/detail opsional. Tur 119 langkah dan fullscreen R10 tetap tersedia. Terminologi belum diaudit independen; GPU dan login pemilik belum terverifikasi.</p>
        <button onClick={()=>setOpened(true)}>Buka kandidat {label}</button>
      </div>}
  </section>;
}
