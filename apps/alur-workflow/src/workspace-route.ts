export type WorkspaceMode = 'editor' | 'tim' | 'atur' | 'halaman' | 'penjualan' | 'mesin';
export type WorkspaceView = 'canvas' | 'activity' | 'results';
export type WorkspaceRoute = {mode:WorkspaceMode,panel:null,view?:WorkspaceView,machine?:string};
const modes = new Set(['editor','tim','atur','halaman','penjualan','mesin']);
/** Preserve old bookmarks without restoring removed screens or deleting their data. */
export function resolveWorkspaceRoute(search:string,start='halaman'):WorkspaceRoute {
 const params=new URLSearchParams(search), requested=params.get('mode')??start;
 if(['preview','artefak','agen','lokal'].includes(requested))return {mode:'mesin',panel:null};
 if(requested==='beranda')return {mode:'halaman',panel:null};
 const mode=(modes.has(requested)?requested:'editor') as WorkspaceMode;
 if(mode==='mesin'){
  const machine=params.get('machine');
  if(machine && /^[a-z0-9][a-z0-9_-]{0,127}$/.test(machine))return {mode,panel:null,machine};
 }
 const view=params.get('view');
 if(mode==='editor'&&(view==='artifacts'||['production','local'].includes(params.get('panel')??'')))return {mode:'mesin',panel:null};
 if(mode==='editor'&&view==='stages')return {mode:'editor',panel:null,view:'canvas'};
 return {mode,panel:null,...(mode==='editor'&&['canvas','activity','results'].includes(view??'')?{view:view as WorkspaceView}:{})};
}
