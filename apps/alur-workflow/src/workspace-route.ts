export type WorkspaceMode = 'beranda' | 'editor' | 'tim' | 'atur';
export type ProductionPanelTab = 'production' | 'local';
export type WorkspaceRoute = {mode:WorkspaceMode,panel:ProductionPanelTab|null};
const modes=new Set(['beranda','editor','tim','atur']);
/** Compatibility URLs open an Alur panel; they never reinstate the retired pages. */
export function resolveWorkspaceRoute(search:string,start='beranda'):WorkspaceRoute {
 const params=new URLSearchParams(search),requested=params.get('mode');
 if(requested==='agen'||requested==='lokal')return {mode:'editor',panel:requested==='lokal'?'local':'production'};
 const candidate=requested??start;
 const mode=(modes.has(candidate)?candidate:'editor') as WorkspaceMode;
 const panel=params.get('panel');
 return {mode,panel:mode==='editor'&&(panel==='production'||panel==='local')?panel:null};
}
