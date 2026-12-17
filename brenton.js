let brentonState = 'idle';
window.openBrentonReader = function () {
  if (brentonState !== 'idle') return;
  brentonState = 'loading';
  const script = document.createElement('script');
  script.src = 'data/brenton.js?v=1';
  script.onload = () => {
    brentonState = 'ready';
    initializeBrenton();
  };
  script.onerror = () => {
    brentonState = 'idle';
    document.querySelector('#br-notice').textContent = 'Could not load Brenton. Switch views to retry.';
  };
  document.head.append(script);
};
window.addEventListener('load', () => {
  if (location.hash !== '#septuagint') return;
  const view = document.querySelector('#view-mode');
  view.value = 'septuagint';
  view.dispatchEvent(new Event('change'));
});
function initializeBrenton() {
  const $ = selector => document.querySelector('#br-reader ' + selector);
  const edition = $('#br-edition'), book = $('#br-book'), chapter = $('#br-chapter'), verse = $('#br-verse');
  const notice = $('#br-notice'), hits = $('#br-hits'), main = $('#br-rows');
  const english = window.MARANATHA_BRENTON;
  const greek = window.MARANATHA_TRANSLATIONS?.['lxx-swete']?.books;
  if (!english || !greek) {
    notice.textContent = 'Missing edition data. Open online once or use the complete offline folder.';
    $('nav').hidden = $('form').hidden = true;
    return;
  }
  const paired = () => edition.value === 'pair';
  const books = () => edition.value === 'grc' ? greek : english;
  const current = () => books()[book.selectedIndex];
  const rows = c => c.rows || c.segments.map(s => [s.kind === 'verse' ? s.l : '', s.t]);
  function options(select, labels) {
    select.replaceChildren(...labels.map((label,i) => new Option(label, i)));
  }
  function cell(lang, label, text) {
    const div = document.createElement('div'), tag = document.createElement('small');
    tag.textContent = (lang === 'en' ? 'Brenton' : 'Swete') + (label ? ' · ' + label : ' · Unnumbered');
    const p = document.createElement('p');
    tag.className = 'hint';
    p.className = 'lxx-text';
    p.lang = lang;
    p.textContent = text || '[No text supplied]';
    div.append(tag, p);
    return div;
  }
  // Proposed Genesis correspondences, independent of the Canon pilot.
  const lengths = [31,25,24,26,32,22,24,22,29,32,32,20,18,24,21,
    16,27,33,38,18,34,24,20,67,34,35,46,22,35,43,54,33,20,31,29,43,36,30,23,23,
    57,38,34,34,28,34,31,22,33,26];
  const genesis = data => data.find(b => b.id === 'GEN');
  function source(data, n) {
    const c = genesis(data)?.chapters.find(x => x.n === String(n));
    const a = c && rows(c);
    const size = data === greek ? ({2:24,5:31,15:18,16:15,32:32,36:42,37:35,45:27}[n] || lengths[n-1]) : lengths[n-1];
    const labels = Array.from({length:size}, (_,i) => String(i+1));
    if (n===31) {
      if (data===greek) labels.splice(50,4,'52','53','54','55');
      else labels[50]='50a';
    }
    if (n===35 && data===english) labels.splice(20,2,'22','');
    if (c?.n !== String(n) || !a || a.length !== size || a.some(([v,t],i) => v !== labels[i] || !t))
      throw new Error('Unexpected Genesis source structure');
    return a.map(([v,t]) => [n + ':' + (v || 'unnumbered'),t]);
  }
  function groups(n) {
    const g = source(greek,n), e = source(english,n);
    const result = [];
    // The departure of Jacob crosses the chapter break in Greek.
    if (n===31 || n===32) {
      const prevG = n===31 ? g : source(greek,31);
      const nextG = n===32 ? g : source(greek,32);
      const nextE = n===32 ? e : source(english,32);
      const boundary = [[prevG.at(-1),nextG[0]],nextE.slice(0,2)];
      if (n===32) return [boundary,...g.slice(1).map((v,i)=>[[v],[e[i+2]]])];
      return [...g.slice(0,50).map((v,i)=>[[v],[e[i]]]),
        [[],[e[50]]], [[g[50]],[e[51]]], [g.slice(51,53),e.slice(52)], boundary];
    }
    const combined = {30:[9],45:[5],46:[12],47:[4],50:[12]};
    for (let i=0; i<e.length; i++) {
      if ((n===2 || n===5) && i===g.length) {
        result.push([[source(greek,n+1)[0]], [e[i],source(english,n+1)[0]]]);
      } else if ((n===3 || n===6) && i===0) {
        result.push([[g[0]], [source(english,n-1).at(-1),e[0]]]);
      } else if (n===8 && i===2) {
        result.push([g.slice(2,4),[e[2]]], [[g[4]],e.slice(3,5)]);
        i=4;
      } else if (combined[n]?.includes(i+1)) {
        result.push([g.slice(i,i+2),e.slice(i,i+2)]);
        i++;
      } else if ([15,16,36,37,45].includes(n) && i===g.length-1) {
        result.push([[g[i]],e.slice(i)]);
        break;
      } else result.push([[g[i]],[e[i]]]);
    }
    return result;
  }
  const exodus = data => data.find(b => b.id === 'EXO');
  const exSizes = [22,25,22,31,23,30,29,28,35,29,10,51,22,31,27,36,16,27,25,26,
    37,30,33,18,40,37,21,38,46,38,18,34,23,35,32,38,21,27,23,32];
  function exSource(data,n) {
    const chapter = exodus(data).chapters[n-1];
    const a = rows(chapter);
    const size = data===greek ? ({4:31,7:25,8:32,17:12,21:36,22:31,24:12,25:39,
      28:39,29:45,32:35,35:35,36:40}[n] || exSizes[n-1]) :
      ({28:43,32:35,35:35,40:38}[n] || exSizes[n-1]);
    const labels = Array.from({length:size},(_,i)=>String(i+1));
    if (data===greek && n===4) labels.splice(25,1);
    if (data===english) {
      if (n===25) labels[5]='5a';
      if (n===28) labels.splice(22,7,'29','29a');
      if (n===32) labels.splice(8,1);
      if (n===35) labels.splice(7,12,'9','10','11','12','12a','13','14','16','19');
      if (n===40) labels.splice(6,27,'8','9','10',...labels.slice(11,27),'29','33');
    }
    if (chapter.n!==String(n) || a.length!==labels.length ||
        a.some(([v,t],i)=>v!==labels[i] || !t)) throw Error('Unexpected Exodus labels');
    return a.map(([v,t])=>[n+':'+v,t]);
  }
  // One-based source positions, not verse numbers. Each exception consumes
  // [Greek rows, English rows] before ordinary one-to-one reading resumes.
  const exBlocks = {
    16:{13:[2,2]},17:{12:[1,5]},24:{12:[1,7]},
    25:{34:[2,1],39:[1,2]},28:{25:[2,1]},29:{45:[1,2]},
    31:{8:[2,2]},32:{8:[2,1]},35:{12:[3,1],18:[2,1],20:[2,2]},36:{25:[2,1],38:[2,1]},
    40:{6:[1,2],8:[2,1]}
  };
  function exGroups(n) {
    const g=exSource(greek,n), e=exSource(english,n);
    const list=[];
    let i=0, j=0;
    function take(a,b) {
      if (i+a>g.length || j+b>e.length) throw Error('Incomplete Exodus group');
      list.push([g.slice(i,i+a),e.slice(j,j+b)]);
      i+=a;
      j+=b;
    }
    if (n===8 || n===22) {
      const prior=exSource(english,n-1).slice(n===8 ? -4 : -1);
      prior.forEach(v=>list.push([[g[i++]],[v]]));
    }
    while (i<g.length) {
      if ((n===4 && j===25) || (n===25 && j===5)) take(0,1);
      take(...(exBlocks[n]?.[i+1] || [1,1]));
    }
    if (n===7 || n===21) {
      const next=exSource(greek,n+1);
      for (let k=0;k<(n===7 ? 4 : 1);k++) list.push([[next[k]],[e[j++]]]);
    }
    if (j!==e.length) throw Error('Unused Exodus text');
    return list;
  }
  const levSizes = [17,16,17,35,26,23,38,36,24,20,47,8,59,57,33,34,16,30,37,27,24,33,44,23,55,46,34];
  const leviticus = data => data.find(b => b.id === 'LEV');
  function levSource(data,n) {
    const c = leviticus(data).chapters[n-1];
    const a = rows(c);
    const size = data===greek ? ({5:19,6:40,7:27}[n] || levSizes[n-1]) : levSizes[n-1];
    if (c.n!==String(n) || a.length!==size || a.some(([v,t],i)=>v!==String(i+1) || !t))
      throw Error('Unexpected Leviticus labels');
    return a.map(([v,t])=>[n+':'+v,t]);
  }
  function levGroups(n) {
    const g=levSource(greek,n), e=levSource(english,n);
    const zip = (a,b) => {
      if (a.length!==b.length) throw Error('Incomplete bilingual group');
      return a.map((v,i)=>[[v],[b[i]]]);
    };
    // Show each crossing from both native chapters. Search uses the native prefix.
    if (n===5) return zip(g.concat(levSource(greek,6).slice(0,7)),e);
    if (n===6) return zip(g,[...levSource(english,5).slice(19),...e,...levSource(english,7).slice(0,10)]);
    if (n===7) return [...zip([...levSource(greek,6).slice(30),...g.slice(0,26)],e.slice(0,36)),
      [[g[26]],e.slice(36)]];
    // Keyed by first Swete verse, values are Greek and English group sizes.
    const blocks = {
      1:{1:[2,2]},
      8:{7:[2,2],18:[2,1],20:[2,2],22:[2,2],30:[1,2]},
      19:{30:[2,2]},26:{34:[2,2]}
    }[n];
    return groupedRows(g,e,blocks);
  }
  function groupedRows(g,e,blocks={}) {
    const result=[];
    let i=0,j=0;
    while (i<g.length) {
      const [a,b]=blocks[i+1] || [1,1];
      if (i+a>g.length || j+b>e.length) throw Error('Incomplete bilingual group');
      result.push([g.slice(i,i+a),e.slice(j,j+b)]);
      i+=a;
      j+=b;
    }
    if (j!==e.length) throw Error('Unused English text');
    return result;
  }
  function levNotice(n) {
    if ([5,6,7].includes(n)) return 'Overlapping passages appear in both native chapters. Swete 6 spans Brenton 5:20–7:10.';
    if (n===8) return 'The ordination account has different verse divisions in the two editions.';
    if ([1,19,27].includes(n)) return 'Some Greek source text appears incomplete or repeated.';
    return '';
  }
  const numSizes = [54,34,51,49,31,27,89,26,23,36,35,16,33,45,41,35,28,32,22,29,
    35,41,30,26,18,65,23,31,39,17,54,42,56,29,34,13];
  const numbers = data => data.find(b => b.id === 'NUM');
  function numSource(data,n) {
    const c = numbers(data).chapters[n-1];
    const a = rows(c);
    const size = data===greek ? ({12:15,13:34,16:50,17:13,21:34,24:25,27:22,30:16}[n] || numSizes[n-1]) : numSizes[n-1];
    const labels = Array.from({length:size},(_,i)=>String(i+1));
    if (data===greek && n===6) labels.splice(23,4,'27','24','25','26');
    if (data===greek && n===10) labels.splice(33,3,'35','36','34');
    if (data===english && n===24) labels.splice(15,11,'',...labels.slice(15,25));
    if (c.n!==String(n) || a.length!==size || a.some(([v,t],i)=>v!==labels[i] || !t))
      throw Error('Unexpected Numbers labels');
    return a.map(([v,t])=>[n+':'+(v || 'unnumbered'),t]);
  }
  function numGroups(n) {
    const g=numSource(greek,n), e=numSource(english,n);
    // Keep cross-boundary passages reachable from either native chapter.
    if (n===12) g.push(numSource(greek,13)[0]);
    if (n===13) e.unshift(numSource(english,12).at(-1));
    if (n===16) e.push(...numSource(english,17).slice(0,15));
    if (n===17) g.unshift(...numSource(greek,16).slice(35));
    // Positions refer to source order. Each pair counts Greek and English rows.
    const blocks = {
      1:{9:[2,2]},6:{24:[4,4]},14:{2:[2,2]},15:{19:[2,2]},
      21:{19:[2,1],22:[1,2],28:[2,2],34:[1,2]},24:{15:[1,2]},
      27:{3:[2,1],6:[2,2],8:[1,2],22:[1,2]},28:{29:[2,2]},
      30:{4:[2,2],16:[1,2]}
    }[n];
    return groupedRows(g,e,blocks);
  }
  function numNotice(n) {
    const notes = {
      6:'The blessing appears in a different order. Both source orders are retained.',
      10:'Swete 35, 36, 34 follow the wording of Brenton 34, 35, 36 respectively.',
      12:'Brenton 12:16 continues in Swete 13:1.',
      13:'Swete 13:1 corresponds to Brenton 12:16.',
      16:'Swete 16:36–50 continues into Brenton 17:1–15.',
      17:'Brenton 17:1–15 begins in Swete 16. Swete 17:1 contains only “XVII”.',
      19:'Swete 19:1 contains only “XIX” in this source.',
      24:'The unnumbered words of Balaam follow Brenton 24:15.',
      33:'The Greek ending appears incomplete.'
    };
    return notes[n] || '';
  }
  const deuSizes = [46,37,29,49,33,25,26,20,29,22,32,31,19,28,23,22,20,22,21,20,23,29,26,22,19,19,26,68,29,20,30,52,29,12];
  const deuteronomy = data => data.find(b => b.id === 'DEU');
  function deuSource(data,n) {
    const c=deuteronomy(data).chapters[n-1];
    const a=rows(c);
    const greekSide=data===greek;
    const size=greekSide ? ({12:32,13:18,16:21,18:19,21:21,22:30,23:25,31:29}[n] || deuSizes[n-1])
      : n===14 ? 29 : deuSizes[n-1];
    const gaps=greekSide ? ({23:[2,12],25:[16]}[n] || []) : n===14 ? [14] : [];
    const labels=Array.from({length:size},(_,i)=>i+1).filter(v=>!gaps.includes(v)).map(String);
    if (c.n!==String(n) || a.length!==labels.length || a.some(([v,t],i)=>
      v!==labels[i] || (greekSide && n===25 && v==='19' ? t!=='' : !t)))
      throw Error('Unexpected Deuteronomy labels or text');
    return a.map(([v,t])=>[n+':'+v,t]);
  }
  function deuGroups(n) {
    const g=deuSource(greek,n), e=deuSource(english,n);
    if (n===12 || n===22) e.push(deuSource(english,n+1)[0]);
    if (n===13 || n===23) g.unshift(deuSource(greek,n-1).at(-1));
    if (n===23) {
      // The shifted Greek labels skip 2 and 12; keep the English entries alone.
      const byRef=new Map(g.map(row=>[row[0],row]));
      return e.map((v,i)=>{
        const match=byRef.get(i===0 ? '22:30' : '23:'+i);
        return [match ? [match] : [],[v]];
      });
    }
    if (n===25) {
      // Greek 18 contains the closing charge. Keep the empty 19 marker visible.
      return [...groupedRows(g.slice(0,15),e.slice(0,15)),[[],[e[15]]],
        [[g[15]],[e[16]]],[g.slice(16),e.slice(17)]];
    }
    const blocks={
      3:{8:[2,2]},5:{17:[2,2]},6:{3:[2,2]},16:{21:[1,2]},
      18:{19:[1,4]},21:{21:[1,3]},31:{29:[1,2]}
    }[n];
    return groupedRows(g,e,blocks);
  }
  function deuNotice(n) {
    return ({
      5:'The commandments in 17–18 appear in opposite orders. Both orders are preserved.',
      12:'Swete 12:32 corresponds to Brenton 13:1.',
      13:'Brenton 13:1 corresponds to Swete 12:32.',
      14:'Brenton skips label 14. Swete 14–28 follow Brenton 15–29.',
      22:'Swete 22:30 corresponds to Brenton 23:1.',
      23:'Brenton 23:1 begins in Swete 22:30. Brenton 23:3 and 23:13 have no proposed Greek counterpart.',
      25:'Brenton 25:16 is unpaired. Swete 25:18 includes the ending and 25:19 is empty.',
      32:'The Greek opening appears incomplete.'
    })[n] || '';
  }
  const pilots = [
    {book:genesis(english),sizes:lengths,groups},
    {book:exodus(english),sizes:exSizes,groups:exGroups,notice:exNotice},
    {book:leviticus(english),sizes:levSizes,groups:levGroups,notice:levNotice},
    {book:numbers(english),sizes:numSizes,groups:numGroups,notice:numNotice},
    {book:deuteronomy(english),sizes:deuSizes,groups:deuGroups,notice:deuNotice}
  ];
  const pilot = () => pilots[book.selectedIndex];
  const chapterSizes = () => pilot().sizes;
  const pairedGroups = n => pilot().groups(n);
  const pairedName = () => pilot().book.label;
  function exNotice(n) {
    if ([7,8,21,22].includes(n)) return 'Passages crossing the chapter boundary appear in both chapters.' +
      (n===7 || n===21 ? ' The Greek source appears incomplete in places.' : '');
    if (n===4 || n===25) return 'Brenton ' + (n===4 ? '4:26' : '25:5a') + ' has no clear Greek counterpart.';
    if (n===20) return 'Swete 20:1 contains only “XX” in this digital source. Verse 13 also appears incomplete.';
    if ([2,5,6,26,34].includes(n)) return 'The Greek source appears incomplete in places.';
    return '';
  }
  function comparison(n) {
    let list;
    try { list = pairedGroups(n); }
    catch {
      notice.textContent = 'Source labels changed. Select an individual edition.';
      return;
    }
    notice.textContent = pairedName() + ' ' + n + ' · Proposed correspondence awaiting human review. ' +
      (pilot().notice ? pilot().notice(n) : [2,3,5,6,32].includes(n) ? 'A passage spanning the chapter boundary appears in both chapters.' :
       n===8 ? 'Verses 3–5 have different divisions. The Greek ending is incomplete.' :
       n===9 ? 'The Greek opening is incomplete.' :
       n===15 ? 'Swete 15:18 includes the list in Brenton 15:19–21.' :
       n===31 ? 'Brenton 50a is unpaired. The final group continues into chapter 32.' :
       n===35 ? 'Brenton skips label 21 and includes an unnumbered paragraph after 22.' :
       ({29:'20',42:'13',45:'4',50:'1'})[n] ? 'Greek source appears incomplete at verse ' +
         ({29:'20',42:'13',45:'4',50:'1'})[n] + '.' : '');
    list.forEach((sides,i) => {
      const row = document.createElement('article');
      row.tabIndex = -1;
      const labels = sides.map(side => side.map(([v]) => v).join(', ') || '—');
      const title = labels[0] === labels[1] ? labels[0] : 'Swete ' + labels[0] + ' / Brenton ' + labels[1];
      verse.add(new Option(title,i));
      sides.forEach((side,j) => {
        const column = document.createElement('div');
        if (!side.length) column.textContent = 'Swete · No proposed counterpart';
        side.forEach(([v,t]) => column.append(cell(j ? 'en' : 'grc',v,t)));
        row.append(column);
      });
      main.append(row);
    });
  }
  function render() {
    main.replaceChildren();
    verse.replaceChildren(new Option('Choose…', ''));
    if (paired()) return comparison(chapter.selectedIndex+1);
    const b = current(), c = b.chapters[chapter.selectedIndex];
    const records = rows(c);
    notice.textContent = [b.label + ' ' + c.n, ...(b.notices || [])].join(' · ');
    records.forEach(([v,t],i) => {
      const row = document.createElement('article');
      row.tabIndex = -1;
      if (v) verse.add(new Option(v, i));
      row.append(cell(edition.value === 'grc' ? 'grc' : 'en', v, t));
      if (edition.value === 'en' && b.id === 'PRO' && c.n === '30' && v === '1' && !t) {
        const note = document.createElement('small');
        note.textContent = 'Source note: See chapter 24 for the content of chapter 30.';
        row.firstChild.append(note);
      }
      main.append(row);
    });
  }
  function chapters() {
    if (paired()) {
      hits.replaceChildren();
      $('input').placeholder = 'Greek or English · ' + pairedName();
    }
    options(chapter, paired() ? chapterSizes().map((_,i) => String(i+1)) : current().chapters.map(c => c.n));
    render();
  }
  function reset() {
    hits.replaceChildren();
    options(book, (paired() ? pilots.map(p=>p.book) : books()).map(b => b.label + ' · ' + b.id));
    chapters();

    if (!paired()) $('input').placeholder = '';
  }
  function jump() {
    if (!verse.value) return;
    const target = main.children[Number(verse.value)];
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start'});
  }
  edition.onchange = reset;
  book.onchange = chapters;
  chapter.onchange = render;
  $('#br-jump').onclick = jump;
  const fold = s => s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/ς/g,'σ');
  $('form').onsubmit = event => {
    event.preventDefault();
    hits.replaceChildren();
    const q = fold($('input').value.trim());
    if (!q) return;
    let count = 0;
    if (paired()) {
      try {
        chapterSizes().forEach((_,ci) => {
          pairedGroups(ci+1).forEach((sides,i) => {
            const match = sides.flat().find(([v,t]) => v.startsWith((ci+1)+':') && fold(t).includes(q));
            if (!match || ++count > 50) return;
            const button = document.createElement('button');
            button.textContent = pairedName() + ' ' + match[0] + ' — ' + match[1].slice(0,100);
            button.onclick = () => {
              chapter.selectedIndex = ci;
              render();
              verse.value = String(i);
              jump();
            };
            hits.append(button);
          });
        });
      } catch {
        hits.textContent = 'Source labels changed. Search an individual edition.';
        return;
      }
      hits.prepend(count + ' matching groups' + (count > 50 ? ' · First 50 shown' : ''));
      return;
    }
    books().forEach((b,bi) => b.chapters.forEach((c,ci) => rows(c).forEach(([v,t],i) => {
      if (!t || !fold(t).includes(q) || ++count > 50) return;
      const button = document.createElement('button');
      button.textContent = b.label + ' ' + c.n + (v ? ':' + v : '') + ' — ' + t.slice(0,100);
      button.onclick = () => {
        book.selectedIndex = bi;
        chapters();
        chapter.selectedIndex = ci;
        render();
        verse.value = String(i);
        main.children[i].focus();
        main.children[i].scrollIntoView();
      };
      hits.append(button);
    })));
    hits.prepend(count + ' matches' + (count > 50 ? ' · First 50 shown' : ''));
  };
  reset();
}
