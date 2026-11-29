export type WorkspaceMode = 'beranda' | 'editor' | 'tim' | 'atur' | 'halaman' | 'penjualan';
export type ProductionPanelTab = 'production' | 'local';
export type WorkspaceView='canvas'|'stages'|'activity'|'results'|'artifacts';
export type WorkspaceRoute = {mode:WorkspaceMode,panel:ProductionPanelTab|null,view?:WorkspaceView};
const modes=new Set(['beranda','editor','tim','atur','halaman','penjualan']);
/** Compatibility URLs open an Alur panel; they never reinstate the retired pages. */
export function resolveWorkspaceRoute(search:string,start='halaman'):WorkspaceRoute {
 const params=new URLSearchParams(search),requested=params.get('mode');
 if(requested==='preview'||requested==='artefak')return {mode:'editor',panel:null,view:'artifacts'};
 if(requested==='agen'||requested==='lokal')return {mode:'editor',panel:requested==='lokal'?'local':'production'};
 const candidate=requested??start;
 const mode=(modes.has(candidate)?candidate:'editor') as WorkspaceMode;
 const panel=params.get('panel');
 const view=params.get('view');
 return {mode,panel:mode==='editor'&&(panel==='production'||panel==='local')?panel:null,...(mode==='editor'&&['canvas','stages','activity','results','artifacts'].includes(view??'')?{view:view as WorkspaceView}:{})};
}
