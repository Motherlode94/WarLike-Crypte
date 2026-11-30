// Fonctions pures du coffre : aucune donnée n'est lue ni écrite ici. Chargé avant app.js, et testé avec Node.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CrypteTools=api})(typeof self!=='undefined'?self:globalThis,function(){
'use strict';
const IDLE_CHOICES=Object.freeze([1,2,5,10]),DEFAULT_IDLE=2,MAX_HISTORY=3,OLD_DAYS=365,DAY=86400000;
const SYMBOLS='!@#$%^&*_-+',LETTERS='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz',DIGITS='23456789';
// Adresse web : http ou https uniquement. « exemple.org » devient « https://exemple.org ».
function safeUrl(value){if(typeof value!=='string')return '';let s=value.trim();if(!s||s.length>500||/\s/.test(s))return '';if(!/^[a-z][a-z0-9+.-]*:/i.test(s))s='https://'+s;try{const u=new URL(s);return (u.protocol==='https:'||u.protocol==='http:')&&u.hostname.includes('.')&&!u.username&&!u.password?u.href:''}catch{return ''}}
function strength(value){if(!value)return 'none';const classes=[/[a-z]/,/[A-Z]/,/[0-9]/,/[^A-Za-z0-9]/].filter(r=>r.test(value)).length;return value.length>=20&&classes>=3?'strong':value.length>=12&&classes>=3?'medium':'weak'}
// Garde les champs historiques tels quels et ne conserve les champs facultatifs que s'ils sont valides.
function cleanItem(x){const out={id:x.id,title:x.title,user:x.user,password:x.password,notes:x.notes};if(Number.isFinite(x.updated))out.updated=x.updated;const url=safeUrl(x.url);if(url)out.url=url;if(typeof x.category==='string'){const c=x.category.trim().slice(0,40);if(c)out.category=c}if(x.favorite===true)out.favorite=true;if(Array.isArray(x.history)){const h=x.history.filter(e=>e&&typeof e.password==='string'&&e.password&&e.password.length<=500&&Number.isFinite(e.date)).slice(0,MAX_HISTORY).map(e=>({password:e.password,date:e.date}));if(h.length)out.history=h}return out}
function idleMinutes(settings){const n=settings&&settings.idleMinutes;return IDLE_CHOICES.includes(n)?n:DEFAULT_IDLE}
function sortItems(items){return [...items].sort((a,b)=>(b.favorite===true)-(a.favorite===true)||a.title.localeCompare(b.title,'fr'))}
function categories(items){return [...new Set(items.map(i=>i.category).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr'))}
function filterItems(items,query='',category=''){const q=String(query).toLocaleLowerCase('fr').trim();return items.filter(i=>(!category||i.category===category)&&(!q||[i.title,i.user,i.url||'',i.category||''].some(t=>t.toLocaleLowerCase('fr').includes(q))))}
// Mémorise l'ancien mot de passe quand il change (les MAX_HISTORY plus récents).
function nextHistory(old,password,now){const past=old&&Array.isArray(old.history)?old.history:[];if(!old||!old.password||old.password===password)return past.slice(0,MAX_HISTORY);return [{password:old.password,date:Number.isFinite(old.updated)?old.updated:now},...past].slice(0,MAX_HISTORY)}
// Contrôle indicatif : mots de passe réutilisés, faibles, absents ou inchangés depuis plus d'un an.
function audit(items,now){const groups=new Map();for(const i of items)if(i.password){if(!groups.has(i.password))groups.set(i.password,[]);groups.get(i.password).push(i)}const ref=i=>({id:i.id,title:i.title});const reused=[...groups.values()].filter(g=>g.length>1).map(g=>sortItems(g).map(ref));return {total:items.length,reused,weak:sortItems(items.filter(i=>i.password&&strength(i.password)==='weak')).map(ref),empty:sortItems(items.filter(i=>!i.password)).map(ref),old:sortItems(items.filter(i=>i.password&&Number.isFinite(i.updated)&&now-i.updated>OLD_DAYS*DAY)).map(ref)}}
function alphabet(symbols=true){return LETTERS+DIGITS+(symbols?SYMBOLS:'')}
return {IDLE_CHOICES,DEFAULT_IDLE,MAX_HISTORY,OLD_DAYS,safeUrl,strength,cleanItem,idleMinutes,sortItems,categories,filterItems,nextHistory,audit,alphabet};
});
