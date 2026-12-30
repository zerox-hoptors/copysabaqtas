// Built-in question bank: games work for all subjects even without AI or an account.
import { BANK as bank } from '../shared/bank.js';
export type Question={q:string;options:string[];answer:number;why:string};
export type GameSet={title:string;subject:string;questions:Question[];pairs:[string,string][]};
export function shuffle<T>(a:readonly T[]):T[]{const r=[...a];for(let i=r.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[r[i],r[j]]=[r[j],r[i]]}return r}
export function bankSet(subject:string):GameSet{const b=bank[subject]||bank['Қазақ тілі'];return{title:subject,subject,pairs:b.p,questions:b.q.map(([q,right,x,y,z,why])=>{const options=shuffle([right,x,y,z]);return{q,options,answer:options.indexOf(right),why}})}}
