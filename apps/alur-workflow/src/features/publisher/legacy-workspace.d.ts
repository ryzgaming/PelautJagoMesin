declare module '*assets/premium-workspace.js' {
 export const studioFiles:string[];
 export const shinkoFiles:string[];
 export function prepareShinkoWorkspace(html:string,assets:Record<string,string>,template:string):string;
 export function preparePremiumWorkspace(html:string,id:string,assets:Record<string,string>,template:string):string;
}
