// Favoris, catégories, site web, historique, contrôle du coffre, délai de verrouillage et compatibilité d'un ancien coffre.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ headless:true, ...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH,args:['--no-sandbox']}:{}) });
const page = await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
const PHRASE='WarLike-Phrase-De-Test-2026!',KEY='warlike.crypte.local.v1';
const unlock=async()=>{await page.locator('#master').fill(PHRASE);await page.locator('#unlockButton').click();await page.locator('#unlocked').waitFor({state:'visible'})};
const saved=async()=>page.waitForFunction(()=>document.querySelector('#saveError')?.textContent?.includes('Enregistré'));
const add=async(title,password,extra={})=>{await page.locator('#add').click();await page.locator('#itemTitle').fill(title);await page.locator('#itemPassword').fill(password);if(extra.url)await page.locator('#itemUrl').fill(extra.url);if(extra.category)await page.locator('#itemCategory').fill(extra.category);if(extra.favorite)await page.locator('#itemFavorite').check();await page.locator('#entryForm button[type="submit"]').click();await saved()};
const titles=()=>page.locator('#entries .entry span').allInnerTexts();
try {
 await page.goto('http://127.0.0.1:8765/',{waitUntil:'load'});
 // Un coffre créé avant ce lot (fiches sans champs facultatifs, sans réglages) doit s'ouvrir tel quel.
 const legacy=await page.evaluate(async({phrase})=>{const enc=new TextEncoder(),b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))),salt=crypto.getRandomValues(new Uint8Array(32)),iv=crypto.getRandomValues(new Uint8Array(12));const seed=await crypto.subtle.importKey('raw',enc.encode(phrase),'PBKDF2',false,['deriveKey']);const k=await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},seed,{name:'AES-GCM',length:256},false,['encrypt']);const vault={items:[{id:'old-1',title:'Ancienne fiche',user:'moi@example.org',password:'azerty',notes:'',updated:Date.now()-500*86400000}],createdAt:1};const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode('warlike.crypte.v1')},k,enc.encode(JSON.stringify(vault)));return JSON.stringify({schema:'warlike.crypte.v1',kdf:'PBKDF2-SHA256',iterations:600000,salt:b64(salt),iv:b64(iv),data:b64(data)})},{phrase:PHRASE});
 await page.evaluate(([k,v])=>localStorage.setItem(k,v),[KEY,legacy]);await page.reload({waitUntil:'load'});await unlock();
 assert.deepEqual(await titles(),['Ancienne fiche']);assert.equal(await page.locator('#idleMinutes').inputValue(),'2');assert.equal(await page.locator('#categoryWrap').isHidden(),true);
 await page.getByRole('button',{name:/Ancienne fiche/}).click();assert.equal(await page.locator('#itemPassword').inputValue(),'azerty');assert.equal(await page.locator('#historyWrap').isHidden(),true);
 // Site web, catégorie, favori.
 await add('Zèbre Banque','Tr3s-Longue-Phrase-Unique!',{url:'banque.example',category:'Argent',favorite:true});
 assert.equal(await page.locator('#itemUrl').inputValue(),'https://banque.example/');
 await add('Jeu en ligne','azerty',{category:'Jeux'});
 assert.deepEqual(await titles(),['★ Zèbre Banque','Ancienne fiche','Jeu en ligne']);
 await page.locator('#add').click();await page.locator('#itemTitle').fill('Mauvaise adresse');await page.locator('#itemUrl').fill('javascript:alert(1)');await page.locator('#entryForm button[type="submit"]').click();
 assert.match(await page.locator('#saveError').innerText(),/Adresse invalide/);assert.equal((await titles()).length,3);
 await page.locator('#categoryFilter').selectOption('Jeux');assert.deepEqual(await titles(),['Jeu en ligne']);assert.match(await page.locator('#entryCount').innerText(),/1 sur 3/);
 await page.locator('#categoryFilter').selectOption('');await page.locator('#search').fill('banque.example');assert.deepEqual(await titles(),['★ Zèbre Banque']);await page.locator('#search').fill('');
 // Contrôle du coffre.
 await page.locator('#audit').click();const audit=await page.locator('#auditResult').innerText();
 assert.match(audit,/Même mot de passe sur 2 fiches/);assert.match(audit,/faible \(2\)/);assert.match(audit,/plus d’un an \(1\)/);assert.equal(audit.includes('azerty'),false);
 await page.locator('#auditResult button',{hasText:'Jeu en ligne'}).first().click();assert.equal(await page.locator('#itemTitle').inputValue(),'Jeu en ligne');
 // Historique : l'ancien mot de passe est gardé et peut être remis.
 await page.locator('#itemPassword').fill('Nouveau-Mot-De-Passe-2026!!');await page.locator('#entryForm button[type="submit"]').click();await saved();
 assert.equal(await page.locator('#historyWrap').isHidden(),false);assert.equal((await page.locator('#auditResult').innerText()).includes('Même mot de passe'),false);
 await page.locator('#historyWrap summary').click();await page.locator('#history button').first().click();assert.equal(await page.locator('#itemPassword').inputValue(),'azerty');
 // Générateur sans symboles.
 await page.locator('#passwordSymbols').uncheck();await page.locator('#generate').click();assert.match(await page.locator('#itemPassword').inputValue(),/^[A-Za-z0-9]{24}$/);
 // Délai de verrouillage enregistré dans le coffre chiffré.
 await page.locator('#idleMinutes').selectOption('10');await page.waitForFunction(()=>document.querySelector('#saveError')?.textContent?.includes('10 minute'));
 const stored=await page.evaluate(k=>localStorage.getItem(k),KEY);for(const secret of ['azerty','banque.example','Argent','Jeu en ligne','idleMinutes'])assert.ok(!stored.includes(secret),'plaintext leaked: '+secret);
 await page.locator('#lock').click();assert.equal(await page.locator('#itemUrl').inputValue(),'');assert.equal(await page.locator('#itemCategory').inputValue(),'');assert.equal(await page.locator('#auditResult').innerText(),'');assert.equal(await page.locator('#history').innerText(),'');
 await page.reload({waitUntil:'load'});await unlock();
 assert.equal(await page.locator('#idleMinutes').inputValue(),'10');assert.deepEqual(await titles(),['★ Zèbre Banque','Ancienne fiche','Jeu en ligne']);
 await page.getByRole('button',{name:/Jeu en ligne/}).click();assert.equal(await page.locator('#itemPassword').inputValue(),'Nouveau-Mot-De-Passe-2026!!');assert.equal(await page.locator('#itemCategory').inputValue(),'Jeux');
 if(process.env.SHOT)await page.screenshot({path:process.env.SHOT,fullPage:true});
 await page.setViewportSize({width:390,height:800});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'horizontal overflow on mobile');
 assert.deepEqual(errors,[],'unexpected browser errors');
 console.log('PASS: legacy vault, favorites, categories, website, audit, history, generator and idle delay');
} finally { await browser.close(); }
