import test from 'node:test';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
const T=createRequire(import.meta.url)('../vault-tools.js');
const item=(id,title,password,extra={})=>({id,title,user:'',password,notes:'',...extra});
const DAY=86400000;

test('safeUrl keeps only http and https addresses',()=>{
 assert.equal(T.safeUrl('exemple.org'),'https://exemple.org/');assert.equal(T.safeUrl(' http://exemple.org/a?b=1 '),'http://exemple.org/a?b=1');
 for(const bad of ['javascript:alert(1)','data:text/html,x','file:///etc/passwd','ftp://exemple.org','localhost','a b.org','https://user:pass@exemple.org','','x'.repeat(501),null,42])assert.equal(T.safeUrl(bad),'',String(bad));
});

test('cleanItem keeps old entries unchanged and drops invalid optional fields',()=>{
 const old={id:'1',title:'Mail',user:'a@b.c',password:'p',notes:'n',updated:5};assert.deepEqual(T.cleanItem(old),old);
 assert.deepEqual(T.cleanItem({id:'1',title:'Mail',user:'',password:'',notes:''}),{id:'1',title:'Mail',user:'',password:'',notes:''});
 const full=T.cleanItem(item('2','Banque','p',{url:'banque.example',category:'  Argent  ',favorite:true,history:[{password:'a',date:1},{password:'',date:2},{password:'b'},{password:'c',date:3},{password:'d',date:4},{password:'e',date:5}],extra:'x'}));
 assert.equal(full.url,'https://banque.example/');assert.equal(full.category,'Argent');assert.equal(full.favorite,true);assert.deepEqual(full.history,[{password:'a',date:1},{password:'c',date:3},{password:'d',date:4}]);assert.equal('extra' in full,false);
 const bad=T.cleanItem(item('3','X','p',{url:'javascript:1',category:'   ',favorite:'oui',history:'non',updated:'hier'}));assert.deepEqual(bad,item('3','X','p'));
 assert.equal(T.cleanItem(item('4','X','p',{category:'c'.repeat(60)})).category.length,40);
});

test('favorites first, then alphabetical; categories and filter',()=>{
 const items=[item('1','Zeta','p',{category:'Jeux'}),item('2','alpha','p',{favorite:true,category:'Travail',url:'https://intranet.example/'}),item('3','Beta','p',{user:'moi@exemple.org'}),item('4','Écho','p',{favorite:true,category:'Jeux'})];
 assert.deepEqual(T.sortItems(items).map(i=>i.title),['alpha','Écho','Beta','Zeta']);assert.equal(items[0].title,'Zeta');
 assert.deepEqual(T.categories(items),['Jeux','Travail']);
 assert.deepEqual(T.filterItems(items,'','Jeux').map(i=>i.id),['1','4']);assert.deepEqual(T.filterItems(items,'INTRANET').map(i=>i.id),['2']);
 assert.deepEqual(T.filterItems(items,'travail').map(i=>i.id),['2']);assert.deepEqual(T.filterItems(items,'moi@').map(i=>i.id),['3']);assert.deepEqual(T.filterItems(items,'zeta','Travail'),[]);assert.equal(T.filterItems(items).length,4);
});

test('password history keeps the three most recent previous passwords',()=>{
 assert.deepEqual(T.nextHistory(null,'a',10),[]);
 const v1=item('1','S','un',{updated:100});assert.deepEqual(T.nextHistory(v1,'un',200),[]);
 assert.deepEqual(T.nextHistory(v1,'deux',200),[{password:'un',date:100}]);
 const v4=item('1','S','quatre',{updated:400,history:[{password:'trois',date:300},{password:'deux',date:200},{password:'un',date:100}]});
 assert.deepEqual(T.nextHistory(v4,'cinq',500),[{password:'quatre',date:400},{password:'trois',date:300},{password:'deux',date:200}]);
 assert.deepEqual(T.nextHistory(item('1','S','',{}),'x',9),[]);assert.deepEqual(T.nextHistory(item('1','S','vieux'),'x',9),[{password:'vieux',date:9}]);
});

test('audit reports reused, weak, empty and old passwords without exposing them',()=>{
 const now=1000*DAY,strong='Tr3s-Longue-Phrase-Unique!',other='Autre-Phrase-Tr3s-Longue!!';
 const items=[item('1','B','azerty',{updated:now}),item('2','A','azerty',{updated:now}),item('3','C',strong,{updated:now-400*DAY}),item('4','D','',{}),item('5','E',other,{updated:now-10*DAY})];
 const a=T.audit(items,now);assert.equal(a.total,5);assert.deepEqual(a.reused,[[{id:'2',title:'A'},{id:'1',title:'B'}]]);assert.deepEqual(a.weak.map(r=>r.id),['2','1']);
 assert.deepEqual(a.empty,[{id:'4',title:'D'}]);assert.deepEqual(a.old,[{id:'3',title:'C'}]);assert.equal(JSON.stringify(a).includes('azerty'),false);
 assert.deepEqual(T.audit([],now),{total:0,reused:[],weak:[],empty:[],old:[]});
});

test('idle delay falls back to two minutes; generator alphabet',()=>{
 assert.equal(T.idleMinutes(undefined),2);assert.equal(T.idleMinutes({idleMinutes:5}),5);assert.equal(T.idleMinutes({idleMinutes:3}),2);assert.equal(T.idleMinutes({idleMinutes:'10'}),2);
 assert.ok(/[!@#$]/.test(T.alphabet()));assert.match(T.alphabet(false),/^[A-Za-z0-9]+$/);assert.equal(/[O0Il1]/.test(T.alphabet(false)),false);
 assert.equal(T.strength(''),'none');assert.equal(T.strength('abc'),'weak');assert.equal(T.strength('Abcdefgh1234'),'medium');assert.equal(T.strength('Abcdefgh1234-Abcdefgh'),'strong');
});
