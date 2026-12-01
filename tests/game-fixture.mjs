import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

let fixtureId = 0;

// A small DOM/canvas host runs the actual game module without an animation loop.
export async function gameFixture() {
  const noop = () => {};
  const elements = new Map();
  const context = () => new Proxy({}, { get(target,key) {
    if (key in target) return target[key];
    if (key === 'createRadialGradient') return () => ({addColorStop:noop});
    if (key === 'drawImage') return source => assert(source, 'Missing sprite');
    if (key === 'arc') return (x,y,r) => assert(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(r) && r >= 0);
    return noop;
  }});
  function element() {
    const ctx = context();
    return {style:{},classList:{add:noop,remove:noop,toggle:noop},textContent:'',
      parentElement:{clientWidth:375,clientHeight:634},getContext:()=>ctx,
      addEventListener:noop,setAttribute:noop,getBoundingClientRect:()=>({width:100,left:0,top:0,height:100})};
  }
  globalThis.document = {activeElement:{blur:noop},hidden:false,addEventListener:noop,createElement:element,
    getElementById(id) {if(!elements.has(id))elements.set(id,element());return elements.get(id);}};
  globalThis.window = {matchMedia:()=>({matches:false}),addEventListener:noop};
  globalThis.requestAnimationFrame = noop;
  const url = new URL('../src/game.js', import.meta.url);
  const source = (await readFile(url,'utf8')).replace(/from '(\.\/[^']+)'/g,
    (_,path)=>'from '+JSON.stringify(new URL(path,url).href));
  const exports = '\nexport {game,createPlayer,usePickup,updatePlayer,updatePickups,applyMagicBonus,renderer,input,refreshHud,enterFloor,interact,findInteraction,startNewRun};';
  return {...await import('data:text/javascript;base64,'+Buffer.from(source+exports+'\n// fixture '+(++fixtureId)).toString('base64')),elements};
}
