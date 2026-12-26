// временно
import { readFileSync, existsSync } from 'node:fs';
export async function stub(page){
const js = b => ({ contentType: 'text/javascript', body: b });
if (!existsSync('src/goals.js')) await page.route('**/src/goals.js', r => r.fulfill(js(`
export const GOALS=Array.from({length:6},(_,i)=>({id:'g'+i,need:10*(i+1),reward:50,value:t=>t.kills||0}));
export const summary=r=>({box:r.box.id,heat:r.heat,endless:r.endless,stars:0,score:r.score,loops:r.n+1,left:r.left||0,candle:r.candle,...r.stats,bestCombo:r.bestCombo,byMatch:{}});
export const emptyTotals=()=>({runs:0,kills:0});export const addTotals=(t,s)=>({...t,runs:t.runs+1,kills:t.kills+s.kills});
export const newGoals=(t,s,d)=>GOALS.filter(g=>!d.includes(g.id)&&g.value(t)>=g.need).map(g=>g.id);
export const makeOrder=i=>({i,kind:'kill',arg:'mote',need:40,reward:30,got:0});export const orderGain=(o,s)=>s.byFoe[o.arg]||0;
export const starsOf=()=>2;export const sparksOf=s=>Math.round(s.score/100);export const daily=d=>({seed:1,box:'kitchen',heat:0,pool:null,label:null});`)));
if (!existsSync('src/names.js')) await page.route('**/src/names.js', r => r.fulfill(js(`export const NAMES={ru:{matches:{plain:['Простая','Горит ровно и честно','Больше: шире огонь'],long:['Каминная','За ней тянется долгий след','Больше: длиннее след'],fat:['Толстая','Жжёт широко, ходит медленно','']},boxes:{kitchen:['Кухня','Капает кран. Капли гасят спичку']},orders:{kill:['Сожги {n}: {x}','']},foes:{mote:['Тенёк','']}}};`)));
if (!readFileSync('src/boxes.js', 'utf8').includes('HEATS')) await page.route('**/src/boxes.js', r => r.fulfill(js(readFileSync('src/boxes.js', 'utf8') + `\nexport const HEATS=Array.from({length:11},(_,i)=>({id:'h'+i}));`)));
if (!readFileSync('src/matches.js', 'utf8').includes('LABELS')) await page.route('**/src/matches.js', r => r.fulfill(js(readFileSync('src/matches.js', 'utf8') + `\nexport const LABELS=[{id:'l0',mods:{},goal:null},{id:'l1',mods:{wax:3},goal:'g1'}];`)));
}
