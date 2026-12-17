import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
const dom = await JSDOM.fromFile('index.html', {
  resources:'usable', runScripts:'dangerously',
  beforeParse(w) {
    w.matchMedia = () => ({ matches:false, addEventListener() {}, removeEventListener() {} });
    Object.defineProperty(w, 'localStorage', {value:{getItem:()=>null,setItem(){},removeItem(){}}});
    w.scrollTo = () => {};
    w.HTMLElement.prototype.scrollIntoView = function() { w.last = this; }; }
});
const w = dom.window;
await new Promise(resolve => w.addEventListener('load', resolve));
const view = w.document.querySelector('#view-mode');
function switchView(value) {
  view.value = value;
  view.dispatchEvent(new w.Event('change'));
}
const $ = s => w.document.querySelector('#br-reader ' + s);
assert.equal(w.MARANATHA_BRENTON, undefined);
switchView('septuagint');
for (let i=0; i<300 && !$('article'); i++) await new Promise(resolve=>setTimeout(resolve,30));
assert.equal(w.document.querySelector('#results').hidden,true);
const change = (s,v) => { $(s).value = v; $(s).onchange(); };
assert.equal($('#br-rows').children.length,31);
assert.equal($('article').children.length,2);
assert.match($('article').textContent,/ΕΝ ΑΡΧΗ/);
assert.match($('article').textContent,/In the beginning God made/);
$('#br-verse').value = '24';
$('#br-jump').click();
assert.equal(w.last,$('#br-rows').children[24]);
for (const [lang,q] of [['en','unsightly and unfurnished'],['grc','εν αρχη']]) {
  change('#br-edition',lang);
  assert.equal($('article').children.length,1);
  $('input').value = q;
  $('form button').click();
  $('#br-hits button').click();
  assert.equal(w.last,$('#br-rows').children[lang === 'en' ? 1 : 0]);
}
change('#br-edition','en');
const books = w.MARANATHA_BRENTON;
assert.equal(books.length,53);
change('#br-book',books.findIndex(b=>b.id==='PRO'));
change('#br-chapter',books.find(b=>b.id==='PRO').chapters.findIndex(c=>c.n==='30'));
assert.match($('article').textContent,/No text supplied/);
switchView('canon');
assert.equal(w.document.querySelector('#br-reader').hidden,true);
assert.equal(w.document.querySelector('#results').hidden,false);
switchView('septuagint');
assert.match($('article').textContent,/No text supplied/);
change('#br-edition','pair');
assert.equal($('#br-rows').children.length,31);
const greek = w.MARANATHA_TRANSLATIONS['lxx-swete'].books.find(b=>b.id==='GEN');
const english = books.find(b=>b.id==='GEN');
assert.equal($('#br-chapter').options.length,50);
for(let n=1;n<=50;n++) {
  change('#br-chapter',n-1);
  const root = $('#br-rows');
  for(const [lang,source] of [['grc',greek],['en',english]]) {
    const c = source.chapters[n-1];
    const expected = lang==='grc' ? c.segments.map(v=>v.t) : c.rows.map(v=>v[1]);
    const actual = [...root.querySelectorAll('p[lang='+lang+']')]
      .filter(p=>p.previousElementSibling.textContent.includes(' · '+n+':')).map(p=>p.textContent);
    assert.deepEqual(actual, Array.from(expected));
  }
  assert.equal($('#br-verse').options.length,root.children.length+1);
  if(n===2 || n===5) assert.match(root.lastChild.textContent,new RegExp('Swete · '+(n+1)+':1'));
  if(n===31) {
    assert.match(root.children[50].textContent,/No proposed counterpart/);
    assert.match(root.children[50].textContent,/31:50a/);
    assert.match(root.lastChild.textContent,/32:2/);
  }
  if(n===32) {
    assert.match(root.lastChild.textContent,/Swete · 32:32/);
    assert.match(root.lastChild.textContent,/Brenton · 32:33/);
  }
  if(n===35) assert.match(root.children[21].textContent,/35:unnumbered/);
  if([16,36,37,45].includes(n)) assert.equal(root.lastChild.querySelectorAll('p[lang=en]').length,2);
  if(n===8) {
    assert.equal(root.children[2].querySelectorAll('p[lang=grc]').length,2);
    assert.equal(root.children[3].querySelectorAll('p[lang=en]').length,2);
  }
  if(n===15) assert.equal(root.lastChild.querySelectorAll('p[lang=en]').length,4);
}
for (const [q,label] of [['the two were naked','2:25'],['the sons of Jacob were twelve','35:unnumbered'],['ἐκάθισεν ἡ κιβωτὸς','8:4']]) {
  $('input').value=q;
  $('form button').click();
  $('#br-hits button').click();
  assert.ok(w.last.textContent.includes(label));
}
change('#br-book',1);
assert.equal($('#br-chapter').options.length,40);
const exG = w.MARANATHA_TRANSLATIONS['lxx-swete'].books.find(b=>b.id==='EXO');
const exE = books.find(b=>b.id==='EXO');
for(let n=1;n<=40;n++) {
  change('#br-chapter',n-1);
  const root=$('#br-rows');
  assert.ok(root.children.length,'Exodus '+n);
  for(const [lang,b] of [['grc',exG],['en',exE]]) {
    const c=b.chapters[n-1];
    const expected=lang==='grc' ? c.segments.map(v=>[v.l,v.t]) : c.rows;
    const visible=[...root.querySelectorAll('p[lang='+lang+']')].map(p=>
      [p.previousElementSibling.textContent.split(' · ')[1],p.textContent])
      .filter(([v])=>v.startsWith(n+':'));
    assert.equal(JSON.stringify(visible),JSON.stringify(expected.map(([v,t])=>[n+':'+v,t])));
  }
  if(n===7 || n===8) assert.ok([...root.children].some(el=>el.textContent.includes('Swete · 8:1') && el.textContent.includes('Brenton · 7:26')));
  if(n===21 || n===22) assert.ok([...root.children].some(el=>el.textContent.includes('Swete · 22:1') && el.textContent.includes('Brenton · 21:37')));
  if(n===25) assert.match(root.children[5].textContent,/25:5a/);
  if(n===20) assert.match($('#br-notice').textContent,/XX/);
  if(n===31 || n===35) {
    const group=root.children[n===31 ? 7 : 16];
    assert.equal(group.querySelectorAll('p[lang=grc]').length,2);
    assert.equal(group.querySelectorAll('p[lang=en]').length,2);
  }
  if(n===40) assert.match(root.lastChild.textContent,/40:38/);
}
for (const query of ['bring up the frogs','ἀνάγαγε τοὺς βατράχους']) {
  $('input').value=query;
  $('form button').click();
  $('#br-hits button').click();
  assert.match(w.last.textContent,/Brenton · 8:1/);
}
change('#br-book',2);
assert.equal($('#br-chapter').options.length,27);
const levG=w.MARANATHA_TRANSLATIONS['lxx-swete'].books.find(b=>b.id==='LEV');
const levE=books.find(b=>b.id==='LEV');
for(let n=1;n<=27;n++) {
  change('#br-chapter',n-1);
  const root=$('#br-rows');
  assert.equal($('#br-verse').options.length,root.children.length+1);
  for(const [lang,b] of [['grc',levG],['en',levE]]) {
    const c=b.chapters[n-1];
    const expected=lang==='grc' ? c.segments.map(v=>[v.l,v.t]) : c.rows;
    const visible=[...root.querySelectorAll('p[lang='+lang+']')].map(p=>
      [p.previousElementSibling.textContent.split(' · ')[1],p.textContent])
      .filter(([v])=>v.startsWith(n+':'));
    assert.equal(JSON.stringify(visible),JSON.stringify(expected.map(([v,t])=>[n+':'+v,t])));
  }
  function checkPair(g,e) {
    assert.ok([...root.children].some(el=>el.textContent.includes('Swete · '+g) && el.textContent.includes('Brenton · '+e)),g+' / '+e);
  }
  if(n===5 || n===6) checkPair('6:7','5:26');
  if(n===6 || n===7) checkPair('6:40','7:10');
  if(n===7) checkPair('7:27','7:38');
  if(n===8) {
    checkPair('8:24','8:23');
    checkPair('8:30','8:29');
    checkPair('8:31','8:31');
  }
  $('#br-verse').selectedIndex=root.children.length;
  $('#br-jump').click();
  assert.equal(w.last,root.lastChild);
}
for (const [query,n] of [['wilfully overlook',5],['Ψυχὴ ἐὰν ἁμάρτῃ καὶ παριδὼν',6]]) {
  $('input').value=query;
  $('form button').click();
  const hit=[...$('#br-hits').querySelectorAll('button')].find(el=>el.textContent.startsWith('Leviticus '+(n===5?'5:21':'6:2')+' '));
  assert.ok(hit,query);
  hit.click();
  assert.equal($('#br-chapter').selectedIndex,n-1);
  assert.match(w.last.textContent,/Brenton · 5:21/);
  assert.match(w.last.textContent,/Swete · 6:2/);
}
change('#br-book',3);
assert.equal($('#br-chapter').options.length,36);
const numG=w.MARANATHA_TRANSLATIONS['lxx-swete'].books.find(b=>b.id==='NUM');
const numE=books.find(b=>b.id==='NUM');
for(let n=1;n<=36;n++) {
  change('#br-chapter',n-1);
  const root=$('#br-rows');
  assert.equal($('#br-verse').options.length,root.children.length+1);
  for(const [lang,b] of [['grc',numG],['en',numE]]) {
    const c=b.chapters[n-1];
    const expected=lang==='grc' ? c.segments.map(v=>[v.l,v.t]) : c.rows;
    const visible=[...root.querySelectorAll('p[lang='+lang+']')].map(p=>
      [p.previousElementSibling.textContent.split(' · ')[1],p.textContent])
      .filter(([v])=>v.startsWith(n+':'));
    assert.equal(JSON.stringify(visible),JSON.stringify(expected.map(([v,t])=>[n+':'+(v || 'unnumbered'),t])));
  }
  function checkPair(g,e) {
    assert.ok([...root.children].some(el=>el.textContent.includes('Swete · '+g) && el.textContent.includes('Brenton · '+e)),g+' / '+e);
  }
  if(n===6) assert.equal(root.lastChild.querySelectorAll('p').length,8);
  if(n===10) checkPair('10:34','10:36');
  if(n===12 || n===13) checkPair('13:1','12:16');
  if(n===16 || n===17) checkPair('16:50','17:15');
  if(n===17) checkPair('17:13','17:28');
  if(n===21) checkPair('21:34','21:35');
  if(n===24) checkPair('24:15','24:unnumbered');
  if(n===27) checkPair('27:22','27:23');
  $('#br-verse').selectedIndex=root.children.length;
  $('#br-jump').click();
  assert.equal(w.last,root.lastChild);
}
for (const [q,n] of [['from Aseroth',12],['ἐξῆρεν ὁ λαὸς ἐξ Ἁσηρώθ',13]]) {
  $('input').value=q;
  $('form button').click();
  const hit=[...$('#br-hits').querySelectorAll('button')].find(el=>el.textContent.startsWith('Numbers '+(n===12?'12:16':'13:1')+' '));
  assert.ok(hit,q);
  hit.click();
  assert.equal($('#br-chapter').selectedIndex,n-1);
  assert.match(w.last.textContent,/Brenton · 12:16/);
}
change('#br-book',4);
assert.equal($('#br-chapter').options.length,34);
const deuG=w.MARANATHA_TRANSLATIONS['lxx-swete'].books.find(b=>b.id==='DEU');
const deuE=books.find(b=>b.id==='DEU');
for(let n=1;n<=34;n++) {
  change('#br-chapter',n-1);
  const root=$('#br-rows');
  assert.equal($('#br-verse').options.length,root.children.length+1);
  for(const [lang,b] of [['grc',deuG],['en',deuE]]) {
    const c=b.chapters[n-1];
    const expected=lang==='grc' ? c.segments.map(v=>[v.l,v.t || '[No text supplied]']) : c.rows;
    const visible=[...root.querySelectorAll('p[lang='+lang+']')].map(p=>
      [p.previousElementSibling.textContent.split(' · ')[1],p.textContent])
      .filter(([v])=>v.startsWith(n+':'));
    assert.equal(JSON.stringify(visible),JSON.stringify(expected.map(([v,t])=>[n+':'+(v || 'unnumbered'),t])));
  }
  function checkPair(g,e) {
    assert.ok([...root.children].some(el=>el.textContent.includes('Swete · '+g) && el.textContent.includes('Brenton · '+e)),g+' / '+e);
  }
  if(n===5) checkPair('5:17','5:18');
  if(n===12 || n===13) checkPair('12:32','13:1');
  if(n===14) checkPair('14:28','14:29');
  if(n===18) checkPair('18:19','18:22');
  if(n===22 || n===23) checkPair('22:30','23:1');
  if(n===23) {
    for(const i of [2,12]) assert.match(root.children[i].textContent,/No proposed counterpart/);
    checkPair('23:25','23:26');
  }
  if(n===25) {
    assert.match(root.children[15].textContent,/No proposed counterpart/);
    assert.match(root.lastChild.textContent,/No text supplied/);
  }
  $('#br-verse').selectedIndex=root.children.length;
  $('#br-jump').click();
  assert.equal(w.last,root.lastChild);
}
for (const [q,n] of [['Every word that I command you this day',13],['Πᾶν ῥῆμα ὃ ἐγὼ ἐντέλλομαι',12]]) {
  $('input').value=q;
  $('form button').click();
  const hit=[...$('#br-hits').querySelectorAll('button')].find(el=>el.textContent.startsWith('Deuteronomy '+(n===12?'12:32':'13:1')+' '));
  assert.ok(hit,q);
  hit.click();
  assert.equal($('#br-chapter').selectedIndex,n-1);
  assert.match(w.last.textContent,/Brenton · 13:1/);
}
for (const [index,id,count] of [[5,'JOS',24],[6,'JDG',21],[7,'RUT',4],[8,'1SA',31],[9,'2SA',24],[10,'1KI',22],[11,'2KI',25],[12,'1CH',29],[13,'2CH',36],[14,'EZR',10],[15,'NEH',13],[16,'TOB',14],[17,'JDT',16],[19,'1MA',16],[20,'2MA',15],[21,'JOB',42],[22,'PSA',150]]) {
  change('#br-book',index);
  assert.equal($('#br-chapter').options.length,count);
  const greekBook=w.MARANATHA_TRANSLATIONS['lxx-swete'].books.find(b=>b.id===id);
  const englishBook=books.find(b=>b.id===id);
  for(let n=1;n<=count;n++) {
    change('#br-chapter',n-1);
    const root=$('#br-rows');
    assert.ok(root.children.length,id+' '+n);
    for(const [lang,b] of [['grc',greekBook],['en',englishBook]]) {
      const c=b.chapters[n-1];
      const expected=lang==='grc' ? c.segments.map(v=>[v.l,v.t || '[No text supplied]']) : c.rows;
      const actual=[...root.querySelectorAll('p[lang='+lang+']')].map(p=>
        [p.previousElementSibling.textContent.split(' · ')[1],p.textContent]).filter(([v])=>v.startsWith(c.n+':'));
      assert.equal(JSON.stringify(actual),JSON.stringify(expected.map(([v,t])=>[c.n+':'+(v || 'unnumbered'),t])));
    }
    if(id==='1SA' && n===17) {
      for(let j=11;j<31;j++) assert.match(root.children[j].textContent,/No proposed counterpart/);
      assert.match(root.children[31].textContent,/Swete · 17:32/);
    }
    if(id==='PSA') {
      if(n===118) assert.equal([...root.children].filter(el=>el.textContent.includes('No proposed counterpart')).length,9);
      if(n===92) assert.equal(root.firstChild.querySelectorAll('p[lang=grc]').length,2);
    }
    const cross={'JOB15':['16:unnumbered','15:35'],'JOB16':['16:unnumbered','15:35'],
      'JOB39':['39:35','40:5'],'JOB40':['39:31','40:1'],'TOB5':['6:1','5:22'],'TOB6':['6:1','5:22'],
      'JDT15':['15:14','16:1'],'JDT16':['15:14','16:1'],'1CH5':['6:1','5:27'],'1CH6':['6:15','5:41'],
      '2CH1':['2:1','1:18'],'2CH2':['2:1','1:18'],
      '2CH13':['14:1','13:23'],'2CH14':['14:1','13:23'],
      'NEH7':['17:79','7:69'],'NEH12':['22:22','12:22'],
      '1SA20':['20:43','21:1'],'1SA21':['20:43','21:1'],
      '2SA18':['18:33','19:1'],'2SA19':['18:33','19:1'],'1KI4':['4:20','5:1'],
      '1KI5':['4:20','5:1'],'2KI11':['11:21','12:1'],'2KI12':['11:21','12:1']}[id+n];
    if(cross) assert.ok([...root.children].some(el=>el.textContent.includes('Swete · '+cross[0]) &&
      el.textContent.includes('Brenton · '+cross[1])));
    if(id==='NEH' && n===12) {
      assert.match($('#br-chapter').selectedOptions[0].textContent,/Brenton 12 .*Swete 22/);
      assert.equal([...root.children].filter(el=>el.textContent.includes('No proposed counterpart')).length,7);
    }
    const maccabees={
      '1MA1':[['25','25,26']], '1MA4':[['7','7,8']],
      '1MA9':[['24','24,25'],['25','26'],['26','27'],['28','28']],
      '1MA15':[['35','35,unnumbered']], '2MA4':[['27,28','27,28']],
      '2MA7':[['35','35,36'],['36','37'],['38','38']],
      '2MA11':[['29','29,30']], '2MA13':[['10,11','10,11']]
    };
    for(const [g,e] of maccabees[id+n] || []) {
      const expected=[...g.split(',').map(v=>'Swete · '+n+':'+v),
        ...e.split(',').map(v=>'Brenton · '+n+':'+v)];
      assert.ok([...root.children].some(row=>
        [...row.querySelectorAll('small')].map(tag=>tag.textContent).join('|')===expected.join('|')),id+' '+n+':'+g);
    }
    const pairs={'PSA88':['84','48'],'PSA115':['5','6'],'PSA118':['31','131'],
      'PSA144':['14','13a'],'JOB42':['17e','17e'],'JDT16':['7','8'],'1CH16':['93','39'],'2CH4':['220','20'],'EZR2':['21','22'],'1KI6':['17','16'],'1KI22':['4','5'],'1SA17':['41','40'],'1SA18':['28','29'],'1KI10':['23','22a'],
      '2SA23':['30a','37a'],'2KI25':['11','11'],'JOS6':['4','5'],'JOS9':['8','2f'],'JOS10':['15','14'],
      'JOS19':['48a','47a'],'JOS24':['30a','31a'],'JDG5':['31','unnumbered'],'JDG14':['3','unnumbered']};
    const pair=pairs[id+n];
    if(pair) assert.ok([...root.children].some(el=>el.textContent.includes('Swete · '+n+':'+pair[0]) &&
      el.textContent.includes('Brenton · '+n+':'+pair[1])));
    $('#br-verse').selectedIndex=root.children.length;
    $('#br-jump').click();
    assert.equal(w.last,root.lastChild);
  }
  for(const query of [greekBook.chapters[0].segments[0].t.slice(0,22),englishBook.chapters[0].rows[0][1].slice(0,24)]) {
    $('input').value=query;
    $('form button').click();
    $('#br-hits button').click();
    assert.equal($('#br-chapter').selectedIndex,0);
    assert.equal(w.last,$('#br-rows').firstChild);
  }
  if(id==='JOB' || id==='PSA') {
    const n=id==='JOB' ? 40 : 118;
    const label=id==='JOB' ? '1' : '28';
    const query=englishBook.chapters[n-1].rows.find(([v])=>v===label)[1];
    $('input').value=query;
    $('form button').click();
    const matches=[...$('#br-hits').querySelectorAll('button')].filter(el=>el.textContent.includes(n+':'+label+' —'));
    assert.equal(matches.length,1);
    matches[0].click();
    assert.equal($('#br-chapter').selectedIndex,n-1);
    assert.ok(w.last.textContent.includes(query));
    assert.match(w.last.textContent,id==='JOB' ? /Swete · 39:31/ : /No proposed counterpart/);
  }
  if(id==='1MA' || id==='2MA') {
    const [n,label]=id==='1MA' ? [15,''] : [7,'37'];
    const query=englishBook.chapters[n-1].rows.find(([v])=>v===label)[1];
    $('input').value=query;
    $('form button').click();
    $('#br-hits button').click();
    assert.equal($('#br-chapter').selectedIndex,n-1);
    assert.ok(w.last.textContent.includes(query));
    assert.match(w.last.textContent,id==='1MA' ? /Swete · 15:35/ : /Swete · 7:36/);
  }
  const first=englishBook.chapters[0].rows[0];
  const saved=first[0];
  first[0]='changed';
  change('#br-chapter',0);
  assert.equal($('#br-rows').children.length,0);
  first[0]=saved;
}
change('#br-book',18);
const estG=w.MARANATHA_TRANSLATIONS['lxx-swete'].books.find(b=>b.id==='EST');
const estE=books.find(b=>b.id==='ESG');
assert.equal($('#br-chapter').options.length,10);
for(let n=1;n<=10;n++) {
  change('#br-chapter',n-1);
  const root=$('#br-rows');
  assert.ok(root.children.length,'Esther '+n);
  for(const [lang,b] of [['grc',estG],['en',estE]]) {
    const expected=b.chapters.filter(c=>c.n===String(n) || (n===1 && c.n==='prologue')).flatMap(c=>
      (c.rows || c.segments.map(v=>[v.l,v.t])).map(([v,t])=>[c.n+':'+(v||'unnumbered'),t]));
    const actual=[...root.querySelectorAll('p[lang='+lang+']')].map(p=>
      [p.previousElementSibling.textContent.split(' · ')[1],p.textContent])
      .filter(([v])=>v.startsWith(n+':') || v.startsWith('prologue:'));
    assert.equal(JSON.stringify(actual),JSON.stringify(expected));
  }
  if(n===4 || n===5) assert.ok([...root.children].some(el=>el.textContent.includes('Swete · 4:16b') && el.textContent.includes('Brenton · 5:2b')));
  $('#br-verse').selectedIndex=root.children.length;
  $('#br-jump').click();
  assert.equal(w.last,root.lastChild);
}
for (const [q,n] of [[estG.chapters[0].segments[0].t,1],[estG.chapters[4].segments[46].t,4],[estE.chapters[4].rows[0][1],5]]) {
  $('input').value=q;
  $('form button').click();
  assert.equal($('#br-hits').querySelectorAll('button').length,1);
  $('#br-hits button').click();
  assert.equal($('#br-chapter').selectedIndex,n-1);
  assert.ok(w.last.textContent.includes(q));
}
estG.chapters[4].segments[26].l='11a';
change('#br-chapter',3);
assert.equal($('#br-rows').children.length,0);
change('#br-book',4);
deuG.chapters[22].segments[1].l='2';
change('#br-chapter',22);
assert.equal($('#br-rows').children.length,0);
change('#br-book',3);
numG.chapters[5].segments[23].l='24';
change('#br-chapter',5);
assert.equal($('#br-rows').children.length,0);
change('#br-book',2);
levE.chapters[4].rows[19][0]='changed';
change('#br-chapter',5);
assert.equal($('#br-rows').children.length,0);
change('#br-book',1);
exE.chapters[24].rows[5][0]='6';
change('#br-chapter',24);
assert.equal($('#br-rows').children.length,0);
change('#br-book',0);
english.chapters[7].rows[0][0]='unexpected';
change('#br-chapter',7);
assert.equal($('#br-rows').children.length,0);
dom.window.close();
console.log('PASS Genesis through Psalms source text, boundary groups, bilingual search, label guard and native navigation');
