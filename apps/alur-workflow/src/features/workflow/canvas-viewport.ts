export type SavedViewport = {x:number,y:number,zoom:number};
const memory = new Map<string,SavedViewport>();
const key=(id:string)=>`orangmesin:alur:viewport:${id}`;

/** Viewport is UI state, separate from graph revisions and execution snapshots. */
export function readViewport(id:string):SavedViewport|null {
 const cached=memory.get(id);if(cached)return {...cached};
 try {
  const value=JSON.parse(localStorage.getItem(key(id))??'null');
  if(value&&Number.isFinite(value.x)&&Number.isFinite(value.y)&&Number.isFinite(value.zoom)&&value.zoom>=.15&&value.zoom<=2.5){
   const viewport={x:value.x,y:value.y,zoom:value.zoom};memory.set(id,viewport);return {...viewport};
  }
 } catch { /* Storage can be disabled; the current session remains usable. */ }
 return null;
}
export function saveViewport(id:string,viewport:SavedViewport):void {
 const value={x:viewport.x,y:viewport.y,zoom:viewport.zoom};memory.set(id,value);
 try {localStorage.setItem(key(id),JSON.stringify(value))} catch { /* Memory fallback. */ }
}
