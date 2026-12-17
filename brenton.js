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
  // Expected native sequences. Ranges count numeric labels only.
  const historyLabels = {
    JOB:{
      2:['1-9 9a 9b 9c 9d 10-13','1-9 9a 9b 9c 9d 9e 10 _ 11-13'],
      7:['1-14 16-21','1-21'],10:['1-21','1-22'],14:['1-6 8-22','1-22'],
      16:['_ _ 1-23','1-22'],19:['1-4 4a 5-29'],23:['1-17','1-13 15 15a 16-17'],
      32:['1-22','1-6 _ 7-22'],33:['1-31 33','1-33'],35:['1-2 4-16'],
      36:['1-28 28a 28b 29-33'],39:['1-35','1-30'],40:['1-27','1-32'],
      41:['1-25','1-26'],42:['1-17 17a 17b 17c 17d 17e']
    },
    '1MA':{
      1:['1-25 27-64','1-64'],4:['1-7 9-61','1-61'],
      9:['1-26 28-73','1-73'],15:['1-41','1-35 _ 36-41']
    },
    '2MA':{7:['1-36 38-42','1-42'],11:['1-29 31-38','1-38']},
    TOB:{
      1:['1-7 9-22','1-22'],4:['1-21','1-7 7a 7b 7c 7d 7e 7f 7g 7h 7i 7k 7l 19-21'],
      6:['1-18','1-17'],7:['1-17','1-18'],10:['1-12','1-13'],
      13:['1-18','1 _ 2-7 7a 7b 7c 11-18'],14:['1-15','1-12 _ 13-15']
    },
    JDT:{3:['1 3-10','1-10'],9:['1-13 19','1-14'],15:['1-14','1-13'],16:['1-25','1-2 _ 3-25']},
    '1CH':{
      1:['1-10 17 24-47 49-54','1-10 17 24-54'],5:['1-26','1-41'],
      6:['1-72 74-81','1-66'],12:['1-7 9-40','1-41'],
      16:['1-23 25-38 93 40-43','1-23 23a 25-36 _ 37-43'],
      20:['1-2 4-8','1-8'],24:['1-23 25-31','1-31'],27:['1-6 8-34','1-34'],
      28:['1-2 4-21','1-21'],29:['1-30','1-10 _ 11-30']
    },
    '2CH':{
      1:['1-17','1-18'],2:['1-18','1-17'],3:['1-11 13-17'],
      4:['1-19 220 21-22','1-22'],6:['1-42','1-14 _ 15-42'],
      11:['1-2 4-15 17-23','1-23'],13:['1-22','1-2 _ 3-23'],14:['1-15','1-14'],
      17:['1-10 111 12-19','1-19'],22:['1-12','1-6 _ 7-9 _ 10-12'],
      24:['1-26','1-27'],27:['1-4 6-9','1-7 9'],31:['1-2 4-21','1-21'],
      33:['1-6 8-25','1-25'],35:['1-19 19a 19b 19c 19d 20-27'],
      36:['1-2 2a 2b 2c 3-4 4a 5 5a 5b 5c 5d 6-23']
    },
    EZR:{
      2:['1-15 17-21 23-38 40-70','1-70'],5:['1-4 6-17','1-7 _ 8-17'],
      6:['1-19 21-22','1-22'],7:['1-28','1-21 _ 22-28'],
      8:['1-4 6-36','1-36'],10:['1-43','1-44']
    },
    NEH:{
      3:['1-6 8-32','1-32'],4:['1-10 12-23','1-5 7-23'],
      7:['1-25 28-67 79 70-73','1-67 69-73'],8:['1-2 4-18','1-18'],
      10:['1-10 12-39','1-39'],11:['1-15 17-19 22-27 30-31 36'],
      12:['1-3 7-8 10-14 22-37 39 42-47','1-3 7-37 39 42-47']
    },
    '1SA':{
      2:['1-36','1-10 _ 11-36'],4:['1-21','1-22'],8:['1-21','1-22'],
      13:['1-21','2-23'],14:['1-51','1-52'],
      17:['1-11 32-49 51-54','1-40 42-49 51-54'],
      18:['1 6-9 12-16 20-28','6-8 12-16 20-29'],
      20:['1-43','1-42'],21:['1-15','1-16'],23:['1-28','1-11 13-28'],
      25:['1-43','1-39 _ 40-44'],30:['1-31','1-28 28a 29-31']
    },
    '2SA':{
      5:['1-25','1-16 16a 17-25'],14:['1-33','1-5 _ 6-33'],
      18:['1-33','1-32'],19:['1-42','1-44'],22:['1-51','1-2 _ 3-51'],
      23:['1-29 31-39 30a 31a','1 _ 2-23 _ 24-29 32-37 37a 37b 37c 38-39'],
      24:['1-25','1-4 _ 5-25']
    },
    '1KI':{
      2:['1-35 35a 35b 35c 35d 35e 35f 35g 35h 35I 35k 35i 35m 35n 35o 36-46 46a 46b 46c 46d 46e 46f 46g 46n 46i 46j 46l',
         '1-35 35a 35b 35c 35d 35e 35f 35g 35h 35i 35k 35l 35m 35n 35o 36-46 46a 46b 46c 46d 46e 46f 46g 46h 46i 46k 46l'],
      3:['1-28','2-28'],4:['1-33','1-19'],5:['1-17','1-4 9-14 14a 14b 15-30 32'],
      6:['1-34','1 1a 1b 1c 1d 2-10 15-17 19-31 34-36 36a'],
      8:['1-11 14-53 53a 54-66'],9:['1-14 26-28','1-9 9a 10-14 26-28'],
      10:['1-33','1-22 22a 22b 22c 23-26 26a 27-29'],
      11:['1-43','1-2 4-22 25-38 40-43'],
      12:['1 3-24 24a 24b 24c 24d 24e 24f 24g 24h 24i 24j 24k 24l 24m 24n 24o 24p 24q 24r 24s 24t 24u 24x 24y 24z 25-33',
          '1 3-16 18-24 24a 24b 24c 24d 24e 24f _ 24g 24h 24i 24k 24l 24m 24n 24o 24p 24q 24r 24s 24t 24u 24x 24y 24z 25-33'],
      13:['1-26 28-34'],14:['1 21-31','21-31'],15:['1-5 7-31 33-34'],
      16:['1-28 28a 28b 28c 28d 28e 28f 28g 28h 29-34'],
      20:['1-10 13-29','1-29'],22:['1-46 51-54','1-5 _ 6-46 51-54']
    },
    '2KI':{
      1:['1-18 18a 18b 18c 18d'],9:['1-37','1-15 _ 16-37'],
      11:['1-21','1-20'],12:['1-21','1-22'],14:['1-28','1-29'],
      19:['1-37','1-32 _ 33-37'],25:['1-9 11-30','1-30']
    },
    JOS:{
      6:['1-27','1-3 5-27'],
      8:['1-12 14-25 27-29'],
      9:['1-33','1-2 2a 2b 2c 2d 2e 2f 3-27'],
      10:['1-42','1-14 16-42'],
      15:['1-59 59a 60-63'],
      19:['1-46 48 48a 47 47a 49-51','1-47 47a 48 48a 49-51'],
      20:['1-3 7-9'],
      21:['1-42 42a 42b 42c 42d 43-45'],
      24:['1-28 31 29 30 30a 32 33 33a 33b','1-31 31a 32 33 33a 33b']
    },
    JDG:{5:['1-31','1-31 _'],14:['1-20','1-3 _ 4-20']}
  };
  function nativeLabels(spec) {
    return spec.split(' ').flatMap(token => {
      if (!token.includes('-')) return [token==='_' ? '' : token];
      const [first,last]=token.split('-').map(Number);
      return Array.from({length:last-first+1},(_,i)=>String(first+i));
    });
  }
  function historicalPilot(id,sizes,blocks,notes) {
    const book=english.find(b=>b.id===id);
    const swete=greek.find(b=>b.id===id);
    function sourceRows(n,j) {
      const [gSpec,eSpec=gSpec]=historyLabels[id]?.[n] || ['1-'+sizes[n-1]];
      const nativeChapter=id==='NEH' && !j ? n+10 : n;
      const c=(j ? book : swete).chapters[n-1];
      const a=rows(c);
      const labels=nativeLabels(j ? eSpec : gSpec);
      const empty=!j && ((id==='1SA' && [13,18].includes(n)) || (id==='1KI' && n===3));
      if(c.n!==String(nativeChapter) || a.length!==labels.length ||
         a.some(([v,t],i)=>v!==labels[i] || (empty && i===0 ? t!=='' : !t)))
        throw Error('Unexpected '+id+' '+n+' source structure');
      return a.map(([v,t])=>[nativeChapter+':'+(v || 'unnumbered'),t]);
    }
    function groups(n) {
      const g=sourceRows(n,0), e=sourceRows(n,1);
      // Chapter boundaries are visible from either source. Keep all labels native.
      if (id==='JOB') {
        if (n===15) g.push(...sourceRows(16,0).slice(0,2));
        if (n===16) e.unshift(sourceRows(15,1).at(-1));
        if (n===39) e.push(...sourceRows(40,1).slice(0,5));
        if (n===40) g.unshift(...sourceRows(39,0).slice(-5));
      }
      if (id==='1SA' && n===8) {
        g.push(sourceRows(9,0)[0]);
        e.push(sourceRows(9,1)[0]);
      }
      if (id==='1SA' && n===9) {
        g.unshift(sourceRows(8,0).at(-1));
        e.unshift(...sourceRows(8,1).slice(-2));
      }
      if (id==='TOB' && n===5) g.push(sourceRows(6,0)[0]);
      if (id==='TOB' && n===6) e.unshift(sourceRows(5,1).at(-1));
      const crossing={'JDT':15,'1SA':20,'2SA':18,'2KI':11}[id];
      if (n===crossing) e.push(sourceRows(n+1,1)[0]);
      if (n===crossing+1) g.unshift(sourceRows(n-1,0).at(-1));
      if (id==='1KI' && n===4) e.push(...sourceRows(5,1).slice(0,12));
      if (id==='1KI' && n===5) g.unshift(...sourceRows(4,0).slice(19));
      const nextGreek={'1CH':[5],'2CH':[1,13]}[id] || [];
      const overlap=id==='1CH' ? 15 : 1;
      if (nextGreek.includes(n)) g.push(...sourceRows(n+1,0).slice(0,overlap));
      if (nextGreek.includes(n-1)) e.unshift(...sourceRows(n-1,1).slice(-overlap));
      // Leave unmatched Brenton rows visible without shifting later pairs.
      const gap={
        '1SA-4':[21,1], '1SA-17':[11,20], '1KI-20':[10,2], '2KI-25':[9,1],
        '1CH-6':[72,1], '1CH-16':[23,1], 'EZR-2':[38,1], 'EZR-8':[4,1],
        'NEH-3':[6,1], 'NEH-7':[25,2], 'NEH-10':[10,1], 'NEH-12':[11,7]
      }[id+'-'+n];
      const missing=gap ? e.splice(...gap) : [];
      const list=groupedRows(g,e,blocks[n]);
      if (gap) {
        const following=e[gap[0]];
        const position=following ? list.findIndex(([,side])=>side[0]===following) : list.length;
        if (position<0) throw Error('Unpaired passage overlaps a group');
        list.splice(position,0,...missing.map(row=>[[],[row]]));
      }
      return list;
    }
    const label=id==='EZR' ? 'Ezra' : ['1CH','2CH','1SA','2SA','1KI','2KI','1MA','2MA'].includes(id) ? swete.label+' / '+book.label : book.label;
    return {book:{...book,label},sizes,groups,notice:n=>
      (id==='NEH' ? 'Swete '+(n+10)+' · Brenton '+n+' (separate Nehemiah edition). ' : '') + (notes[n] || '')};
  }
  function estherPilot() {
    const swete=greek.find(b=>b.id==='EST');
    const book=english.find(b=>b.id==='ESG');
    const sizes=[39,23,22,41,22,14,10,38,30,14];
    const series=(n,suffix)=>Array.from({length:n},(_,i)=>(i+1)+suffix).join(' ');
    const specs={
      0:['1-17'],
      1:['1-22','1 1b 1c 1d 1e 1f 1g 1h 1i 1k 1l 1m 1n 1o 1p 1q 1r 1s 2-22'],
      3:['1-13 '+series(7,'a')+' 14-15','1-13 13a 13b 13c 13d 13e 13f 13g 14-15'],
      4:['1-5 7-17 '+series(30,'a').replace('11a','1a1')+' '+series(16,'b'),
        '1-5 7-17 17a 17b 17c 17d 17e 17f 17g 17h 17i 17k _ 17l 17m 17n 17o 17p 17q 17r 17s 17t 17u 17w 17x 17y 17z'],
      5:['3-14','1 1a 1b 1c 1d 1e 1f 2 2a 2b 3-14'],
      6:['1-13','1-14'],
      8:['1-12 '+series(24,'a')+' 13-17',
        '1-12 12a 12b 12c 12d 12e 12f 12g 12h 12i 12k 12l 12m 12n 12o 12p 12q 12r 12s 12t 12u 12x 13-17'],
      9:['1-4 6-31','1-4 6-29 31-32'],
      10:['1a 2a 3a 1-11','1-3 3a 3b 3c 3d 3e 3f 3g 3h 3i 3k 3l']
    };
    function source(n,j) {
      const c=j ? book.chapters[n-1] : swete.chapters[n];
      const a=rows(c);
      const labels=nativeLabels(specs[n]?.[j] || '1-'+sizes[n-1]);
      if(c.n!==(n ? String(n) : 'prologue') || a.length!==labels.length ||
         a.some(([v,t],i)=>v!==labels[i] || !t)) throw Error('Unexpected Esther source');
      return a.map(([v,t])=>[c.n+':'+(v || 'unnumbered'),t]);
    }
    function audience() {
      return groupedRows(source(4,0).slice(46),source(5,1).slice(0,10),
        {2:[3,1],9:[3,1],13:[2,1],15:[2,1]});
    }
    function groups(n) {
      const g=source(n,0),e=source(n,1);
      if(n===1) g.unshift(...source(0,0));
      if(n===4) return [...groupedRows(g.slice(0,46),e,
        {19:[2,1],21:[2,1],28:[2,1],30:[2,2],33:[2,1],35:[2,1]}),...audience()];
      if(n===5) return [...audience(),...groupedRows(g,e.slice(10))];
      const blocks={6:{13:[1,2]},8:{13:[1,2],14:[2,1],29:[2,1],31:[2,1],34:[2,1]}};
      return groupedRows(g,e,blocks[n]);
    }
    return {book:{...book,label:'Esther'},sizes,groups,notice:n=>({
      1:'The Swete prologue appears alongside the beginning of Brenton chapter 1.',
      4:'The audience with the king continues into Brenton chapter 5.',
      5:'The opening passage begins in Swete chapter 4.',
      8:'The royal letter has different divisions in the two editions.'
    })[n] || ''};
  }
  function psalmPilot() {
    const book=english.find(b=>b.id==='PSA');
    const swete=greek.find(b=>b.id==='PSA');
    const sizes=[6,12,9,9,13,11,18,10,39,7,9,6,7,5,11,15,51,15,10,14,32,6,10,22,12,
      14,9,11,13,25,11,22,23,28,13,40,23,14,18,14,12,5,27,18,12,10,15,21,23,21,
      11,7,9,24,14,12,12,18,14,9,13,12,11,14,20,8,36,37,6,24,20,28,23,11,13,
      21,72,13,20,17,8,19,13,14,17,7,19,53,17,16,16,5,23,11,13,12,9,9,5,8,
      29,22,35,45,48,43,14,31,7,10,10,9,26,9,10,2,29,176,7,8,9,4,8,5,6,
      5,6,8,8,3,18,3,3,21,26,9,8,24,14,10,8,12,15,22,10,11,9,14,9,6];
    const headings=new Set([14,15,16,22,23,24,25,26,27,28,31,32,34,36,42,49,71,72,73,77,78,81,85,86,89,90,92,93,94,95,96,97,98,99,100,102,103,104,105,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,126,127,128,129,130,131,132,133,134,135,136,137,138,140,142,143,144,145,146,147,148,149,150]);
    // Keys are reading positions only. Display labels always come from the dataset.
    const absent={43:[8],54:[6],63:[3],115:[5],117:[4],118:[28,29,30,31,32,33,34,35,51],135:[23]};
    const combined={24:13,47:6,91:15,118:18,119:3};
    function groups(n) {
      const gc=swete.chapters[n-1], ec=book.chapters[n-1];
      if(gc.n!==String(n) || ec.n!==String(n)) throw Error('Unexpected Psalm');
      const g=rows(gc).slice(), e=rows(ec).slice();
      const list=[];
      function take(labelsG,labelsE) {
        const side=(src,labels)=>{
          const count=labels.length;
          const part=src.splice(0,count);
          if(part.length!==count || part.some(([v,t],i)=>v!==labels[i] || !t))
            throw Error('Unexpected Psalm labels');
          return part.map(([v,t])=>[n+':'+(v || 'unnumbered'),t]);
        };
        list.push([side(g,labelsG),side(e,labelsE)]);
      }
      const title=headings.has(n);
      if(title) {
        const count=[92,95].includes(n) ? 2 : 1;
        take(Array(count).fill(''),['1']);
      }
      for(let v=1;v<=sizes[n-1];v++) {
        const label=x=>n===115 && x===5 ? '4a' : n===144 && x===14 ? '13a' : String(n===144 && x>14 ? x-1 : x);
        if(n===89 && v===11) {
          take(['11','12'],['11','12']);
          v++;
          continue;
        }
        const en=[title && v===1 ? '' : label(v)];
        if((v===1 && [10,13,65,70,106,125].includes(n)) || (n===54 && v===20) || (n===145 && v===8)) en.push('');
        if(absent[n]?.includes(v)) {
          take([],en);
          continue;
        }
        let greekLabel=label(v);
        if(n===88 && v===48) greekLabel='84';
        if(n===118 && [131,133].includes(v)) greekLabel=String(v-100);
        if(n===115 && v===6) greekLabel='5';
        if(n===144 && v===14) greekLabel='14';
        if(combined[n]===v || (n===144 && v===14)) en.push(label(++v));
        take([greekLabel],en);
      }
      if(g.length || e.length) throw Error('Unused Psalm text');
      return list;
    }
    return {book,sizes,groups,notice:n=>({
      73:'The Greek digital text appears incomplete at verses 14–15.',
      88:'Swete labels the entry at position 48 as 84.',
      115:'Brenton 4a is unpaired. Swete 5 corresponds to Brenton 6.',
      118:'Brenton 28–35 and 51 are unpaired. Swete labels 31 and 33 later in the psalm are retained.',
      150:'Psalm 151 is available in English only.'
    })[n] || (absent[n] ? 'Some English entries have no proposed Greek counterpart.' : 'Native Septuagint numbering.')};
  }
  const pilots = [
    {book:genesis(english),sizes:lengths,groups},
    {book:exodus(english),sizes:exSizes,groups:exGroups,notice:exNotice},
    {book:leviticus(english),sizes:levSizes,groups:levGroups,notice:levNotice},
    {book:numbers(english),sizes:numSizes,groups:numGroups,notice:numNotice},
    {book:deuteronomy(english),sizes:deuSizes,groups:deuGroups,notice:deuNotice},
    historicalPilot('JOS',[18,24,17,24,15,27,26,27,33,42,23,24,32,15,64,10,18,28,53,6,49,34,16,36],
      {6:{4:[2,1]},7:{17:[2,2]},10:{14:[2,1]},18:{17:[2,2]}},
      {6:'Swete 6:4–5 covers Brenton 6:5. The Greek opening appears incomplete.',
       7:'The Greek wording at 7:17–18 appears incomplete.',
       9:'Swete 9:3–8 corresponds to Brenton 9:2a–2f.',
       10:'Swete 10:14–15 corresponds to Brenton 10:14.',
       19:'The labels around 47 and 48 differ. Both editions retain their own order.',
       24:'The closing account has different labels in the two editions.'}),
    historicalPilot('JDG',[36,23,31,24,31,40,25,35,57,18,40,15,25,20,20,31,13,31,30,48,25],
      {5:{31:[1,2]},7:{22:[2,2]},14:{3:[1,2]},20:{15:[2,2]}},
      {5:'Brenton ends with an unnumbered paragraph about forty years of rest.',
       14:'The unnumbered reply of Sampson follows Brenton 14:3.',
       18:'The Greek source includes editorial material at 18:8.'}),
    historicalPilot('RUT',[22,23,18,22],{},{}),
    historicalPilot('1SA',[28,37,21,22,12,21,17,22,27,27,15,25,22,52,35,23,52,18,24,42,16,23,27,23,45,25,12,25,11,32,13],
      {2:{10:[1,2]},8:{21:[2,3]},9:{1:[2,3]},13:{1:[1,0],21:[1,3]},
       14:{51:[1,2]},15:{12:[2,2]},17:{20:[2,1]},20:{21:[2,2]},18:{1:[1,0],5:[1,0],19:[1,2]},
       23:{11:[2,1]},25:{39:[1,2],43:[1,2]},30:{28:[1,2]}},
      {4:'Brenton 4:22 has no clear Greek counterpart.',8:'The introduction of Kish continues across chapters 8 and 9.',
       9:'The first group begins in chapter 8.',13:'Swete 13:1 is empty. The closing material is combined.',
       17:'Brenton 17:12–31 has no matching block in this Greek source. Swete 40–41 covers Brenton 40.',
       18:'Swete 18:1 is empty. Swete 18:9 is unpaired.',
       20:'Swete 20:43 corresponds to Brenton 21:1.',21:'Brenton 21:1 corresponds to Swete 20:43.'}),
    historicalPilot('2SA',[27,32,39,12,26,23,29,18,13,19,27,31,39,34,37,23,29,32,44,26,22,52,42,26],
      {5:{16:[1,2]},14:{5:[1,2]},19:{43:[1,2]},22:{2:[1,2]},
       23:{1:[1,2],23:[1,2],29:[3,2],37:[4,5]},24:{4:[1,2]}},
      {18:'David’s mourning continues in Brenton 19:1.',19:'Brenton 19:1 corresponds to Swete 18:33.',
       23:'The closing names are grouped because their order and coverage differ.'}),
    historicalPilot('1KI',[53,71,27,19,29,34,50,65,18,33,39,55,33,11,32,42,24,46,21,29,43,51],
      {3:{1:[1,0]},4:{20:[2,1],32:[2,1]},5:{1:[2,1],13:[2,1]},
       6:{8:[1,0],14:[2,2],18:[1,2],30:[2,1],34:[1,2]},9:{9:[1,2]},
       11:{3:[2,1],22:[3,1],38:[2,1]},12:{15:[2,1],29:[1,2],31:[2,1]},
       14:{1:[1,0]},22:{4:[1,2]}},
      {2:'Lettered labels differ between editions.',3:'Swete 3:1 is empty.',
       4:'Swete 4:20–33 continues into Brenton 5:1–14b.',5:'Opening groups begin in Swete chapter 4.',
       6:'Swete 6:8 is unpaired. Construction details use different divisions.',
       14:'Swete 14:1 contains only XIV. Brenton begins at 21.',
       16:'The retained Greek entry at 16:1 contains only XVI.',
       20:'Brenton 20:11–12 has no clear Greek counterpart.'}),
    historicalPilot('2KI',[22,25,27,44,27,33,20,29,38,36,20,22,25,29,38,20,41,37,38,21,26,20,37,20,30],
      {9:{15:[1,2]},14:{28:[1,2]},19:{32:[1,2]}},
      {11:'Swete 11:21 corresponds to Brenton 12:1.',12:'Brenton 12:1 corresponds to Swete 11:21.',
       14:'The succession accounts differ in the closing group.',25:'Brenton 25:10 is unpaired.'}),
    historicalPilot('1CH',[42,55,24,43,41,66,40,40,44,14,47,41,14,17,29,44,27,17,19,8,30,19,32,31,31,32,34,21,31],
      {1:{35:[4,5]},2:{1:[2,2]},12:{4:[1,2],7:[1,2]},16:{35:[1,2]},20:{2:[1,2]},24:{23:[1,2]},
       27:{6:[1,2]},28:{2:[1,2]},29:{10:[1,2]}},
      {1:'The Greek succession list repeats names. Verses 47–51 are grouped.',5:'Brenton 5:27–41 begins Swete 6.',
       6:'Swete 6:1–15 corresponds to Brenton 5:27–41. Brenton 6:58 is unpaired.',
       16:'Brenton 23a is unpaired. The Greek label 93 is retained as supplied.'}),
    historicalPilot('2CH',[18,17,16,22,14,43,22,18,31,19,23,16,24,14,19,14,19,34,11,37,20,14,21,27,28,23,8,27,36,27,21,33,25,33,31,31],
      {6:{14:[1,2]},11:{2:[1,2],14:[1,2]},13:{2:[1,2]},22:{6:[1,2],9:[1,2]},
       24:{26:[1,2]},31:{2:[1,2]},33:{6:[1,2]}},
      {1:'Brenton 1:18 begins Swete 2.',2:'Swete 2:1 corresponds to Brenton 1:18.',
       4:'Greek label 220 is retained as supplied.',13:'Brenton 13:23 begins Swete 14.',
       14:'Swete 14:1 corresponds to Brenton 13:23.',17:'Greek label 111 is retained as supplied.'}),
    historicalPilot('EZR',[11,70,13,24,18,22,29,36,15,44],
      {2:{13:[1,2],20:[1,2]},5:{4:[1,2],6:[1,2]},6:{19:[1,2]},
       7:{21:[1,2]},10:{43:[1,2]}},
      {2:'Brenton 2:39 is unpaired.',8:'Brenton 8:5 is unpaired.'}),
    historicalPilot('NEH',[11,20,32,22,19,19,72,18,38,39,27,41,31],
      {4:{4:[2,1],10:[1,2]},8:{2:[1,2]},12:{5:[1,2]}},
      {3:'Brenton 3:7 is unpaired.',7:'Brenton 7:26–27 is unpaired. Swete label 79 is retained.',
       10:'Brenton 10:11 is unpaired.',12:'Brenton 12:15–21 is unpaired.'}),
    historicalPilot('TOB',[22,14,17,21,22,17,18,21,6,13,19,22,19,16],
      {1:{7:[1,2]},5:{8:[2,1]},6:{11:[3,3]},7:{8:[2,1],10:[1,2],11:[1,2]},
       10:{7:[1,2]},13:{1:[1,2]},14:{12:[1,2]}},
      {4:'Brenton uses lettered labels after 7.',5:'Brenton 5:22 corresponds to Swete 6:1.',
       6:'Swete 6:1 corresponds to Brenton 5:22.'}),
    historicalPilot('JDT',[16,28,10,15,24,21,32,36,14,23,23,20,20,19,13,26],
      {3:{1:[1,2]},16:{2:[1,2],8:[2,1]}},
      {9:'The final Greek label is 19 as supplied.',15:'Swete 15:14 begins the song at Brenton 16:1.',
       16:'The song begins in Swete chapter 15. Brenton has an unnumbered line after 16:2.'}),
    estherPilot(),
    historicalPilot('1MA',[64,70,60,61,68,63,50,32,73,89,74,53,53,49,42,24],
      {1:{25:[1,2]},4:{7:[1,2]},9:{24:[1,2]},15:{35:[1,2]}},
      {1:'Swete 1:25 covers Brenton 1:25–26.',
       4:'Swete 4:7 covers Brenton 4:7–8.',
       9:'Swete 9:24 covers Brenton 9:24–25. The labels agree again at 9:28.',
       15:'The unnumbered English reply follows Brenton 15:35.'}),
    historicalPilot('2MA',[36,32,40,50,27,31,42,36,29,38,38,45,26,46,39],
      {4:{27:[2,2]},7:{35:[1,2]},11:{29:[1,2]},13:{10:[2,2]}},
      {4:'The demand for payment spans verses 27–28 in different divisions.',
       7:'Swete 7:35 covers Brenton 7:35–36. Swete 7:36 corresponds to Brenton 7:37.',
       11:'Swete 11:29 includes the safe conduct in Brenton 11:30.',
       13:'The appeal for help has different divisions in verses 10–11.'}),
    historicalPilot('JOB',[22,19,26,21,27,30,21,22,35,22,20,25,28,22,35,22,16,21,30,29,34,30,17,25,6,14,23,28,25,31,40,23,33,37,15,35,24,41,30,32,26,22],
      {2:{13:[1,2],14:[1,2]},7:{14:[1,2]},10:{21:[1,2]},14:{6:[1,2]},
       15:{35:[3,1]},16:{1:[2,1],6:[2,1]},17:{2:[2,2]},36:{16:[2,2]},32:{6:[1,2]},33:{31:[1,2]},41:{1:[2,3]}},
      {15:'Two unnumbered Swete lines from chapter 16 complete the final group.',
       16:'The opening Greek lines continue Brenton 15:35.',
       39:'Swete 39:31–35 corresponds to Brenton 40:1–5.',
       40:'The opening five English verses begin in Swete 39.'}),
    psalmPilot()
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
        if (!side.length) column.textContent = (j ? 'Brenton' : 'Swete') + ' · No proposed counterpart';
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
    options(chapter, paired() ? chapterSizes().map((_,i) =>
      pilot().book.id==='NEH' ? 'Brenton '+(i+1)+' / Swete '+(i+11) : String(i+1)) : current().chapters.map(c => c.n));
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
            const match = sides.flat().find(([v,t]) =>
              (pilot().book.id==='NEH' || (ci===0 && v.startsWith('prologue:')) || v.startsWith((ci+1)+':')) && fold(t).includes(q));
            if (!match || ++count > 50) return;
            const button = document.createElement('button');
            const sourceName = pilot().book.id==='NEH' ? (sides[0].includes(match) ? 'Swete ' : 'Brenton ') : '';
            button.textContent = pairedName() + ' ' + sourceName + match[0] + ' — ' + match[1].slice(0,100);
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
