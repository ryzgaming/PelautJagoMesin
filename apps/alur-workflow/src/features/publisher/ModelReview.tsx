import {useState} from 'react';
import {alurBase} from '../../paths';

export const reviewProducts = new Set(['tanabe-h74','alfa-laval-mab206s','shinko-gj-sim']);
export default function ModelReview({productId,title}:{productId:string;title:string}) {
  const [opened,setOpened] = useState(false);
  const path=alurBase+'api/model-review?product='+encodeURIComponent(productId)+'&revision=r02';
  return <section className="artifact-viewer owner-machine-preview" aria-label={'Kandidat R02 '+title}>
    <div><strong>{title} · kandidat R02</strong>
      {opened && <button onClick={()=>setOpened(false)}>Tutup kandidat</button>}
    </div>
    {opened ? <iframe src={path} sandbox="allow-scripts" title={'Kandidat R02 '+title} allowFullScreen/>
      : <div className="machine-model-empty"><h3>Kandidat R02 untuk review pemilik</h3>
        <p>Bandingkan rakitan, bagian dalam, dan gerak dengan workspace aktif di bawah.</p>
        <button onClick={()=>setOpened(true)}>Buka kandidat R02</button>
      </div>}
  </section>;
}
