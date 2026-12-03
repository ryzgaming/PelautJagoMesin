// Mirror Vite's raw source imports for the existing esbuild DOM fixtures.
const fs=require('node:fs'),path=require('node:path');
module.exports={name:'orangmesin-raw-source',setup(build){
 build.onResolve({filter:/\?raw$/},args=>({path:path.resolve(args.resolveDir,args.path.slice(0,-4)),namespace:'om-raw'}));
 build.onLoad({filter:/.*/,namespace:'om-raw'},args=>({contents:fs.readFileSync(args.path,'utf8'),loader:'text'}));
}};
