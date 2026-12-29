'use strict';
const $ = id => document.getElementById(id);
const sectionPrefix = 'ironSharpenerUnified.sectionNotes.v182.';
const teachingDraftKey=sectionPrefix+'manualTeachingDraft.v80';
const teachingDraftMarker=sectionPrefix+'manualTeachingDraftInitialized.v80';
const teachingMarks = 'ironSharpenerUnified.marks.';
const journal = 'ironSharpenerDiscipleJournal.';
const pending = 'iron-restore-v212.pending';
const maxBackup = 50 * 1024 * 1024;
const colors = '(gold|blue|green|red|purple|amber)';
const color = new RegExp('^(highlight-)?' + colors + '$');
const spanClass = new RegExp('^(vnum|verseNum|verseText|wordToken|inline-(underline|circle|box|highlight-' + colors + '|mark-' + colors + ')|rdm-inline-mark-' + colors + ')$');
const positive = x => /^\d{1,3}$/.test(String(x)) && Number(x) > 0;
const book = x => typeof x === 'string' && /^[1-3]?[ A-Za-z]{3,35}$/.test(x);
const int = x => Number.isSafeInteger(x) && x >= 0;
const obj = x => !!x && typeof x === 'object' && !Array.isArray(x);
const str = x => typeof x === 'string';
const tf = x => typeof x === 'boolean';
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
function requireThat(ok, message) { if (!ok) throw new Error(message); }
function shape(x, keys) { return obj(x) && Object.keys(x).every(k => keys.includes(k)); }
function safeTree(value, depth = 0) {
  requireThat(depth < 24, 'Backup data is nested too deeply.');
  if (value && typeof value === 'object') for (const [k,v] of Object.entries(value)) {
    requireThat(!['constructor','prototype','__proto__'].includes(k), 'Unsupported backup field.');
    safeTree(v, depth+1);
  }
}
function safeInline(html) {
  requireThat(str(html) && html.length < 20000, 'Invalid inline Scripture marking.');
  // Parse inside an inert template. Rebuild only known spans and text into a clean tree.
  const input = document.createElement('template');
  input.innerHTML = html;
  const clean = document.createElement('template');
  function add(nodes, parent, depth) {
    requireThat(depth < 16, 'Inline Scripture marking is nested too deeply.');
    for (const node of nodes) {
      if (node.nodeType === Node.TEXT_NODE) { parent.append(document.createTextNode(node.data)); continue; }
      requireThat(node.namespaceURI === 'http://www.w3.org/1999/xhtml' && node.localName === 'span', 'Unrecognized markup in Scripture marking.');
      const span = document.createElement('span');
      const classes = [...node.classList];
      requireThat(classes.length > 0 && classes.every(c => spanClass.test(c)), 'Unrecognized Scripture marking style.');
      for (const {name,value} of node.attributes) {
        if (name === 'class') continue;
        requireThat(['data-verse','data-word','data-v'].includes(name) && /^\d{1,3}$/.test(value), 'Unrecognized Scripture marking attribute.');
        span.setAttribute(name,value);
      }
      span.className = classes.join(' ');
      add(node.childNodes, span, depth+1);
      parent.append(span);
    }
  }
  add(input.content.childNodes, clean.content, 0);
  return clean.innerHTML;
}
function ref(r) {
  return obj(r) && book(r.book) && positive(r.chapter) && positive(r.start) && positive(r.end) && +r.start <= +r.end;
}
function section(r) {
  const fields = ['teachingNotes','crossRefs','applicationNotes','clipNotes'];
  const picks = r?.picks;
  const canonicalKey = ref(r) ? [r.book,r.chapter,r.start,r.end,...(Array.isArray(picks)?[picks.join(',')]:[])].join('|') : '';
  const validKey = r?.archived === true
    ? int(r.archivedAt) && r.archivedAt > 0 && r.key === 'archive|' + canonicalKey + '|' + r.archivedAt
    : r?.key === canonicalKey;
  const validPicks = picks === undefined || (Array.isArray(picks) && picks.length>=2 && picks.length<+r.end - +r.start + 1 &&
    picks[0]===+r.start && picks.at(-1)===+r.end && picks.every((n,i)=>Number.isInteger(n)&&n>0&&(!i||n>picks[i-1])));
  requireThat(ref(r) && validPicks && validKey &&
    shape(r.fields,fields) && fields.every(k => shape(r.fields[k],['value','updatedAt','deleted']) &&
      str(r.fields[k].value) && int(r.fields[k].updatedAt) && tf(r.fields[k].deleted)) &&
    int(r.updatedAt) && shape(r,['key','book','chapter','start','end','range','picks','fields','updatedAt','build','archived','archivedAt','superseded']) &&
    (r.archived === undefined || tf(r.archived)) && (r.archivedAt === undefined || int(r.archivedAt)) &&
    (r.build === undefined || str(r.build)) && (r.superseded === undefined || (Array.isArray(r.superseded) && r.superseded.every(x => shape(x,['key','field','stamp']) && str(x.key) && x.key.length < 300 && fields.includes(x.field) && int(x.stamp)))) && (str(r.range) || int(r.range)), 'Unsupported Teaching note record.');
  return r;
}
function teachingDraft(r) {
  const fields=['teachingNotes','crossRefs','applicationNotes','clipNotes'];
  const vals=x=>shape(x,fields)&&fields.every(k=>str(x[k]));
  const t=r?.state, picks=t?.picks;
  const validPicks=picks===undefined||(Array.isArray(picks)&&picks.length>=2&&picks.length<+t.end-+t.start+1&&picks[0]===+t.start&&picks.at(-1)===+t.end&&picks.every((n,i)=>Number.isInteger(n)&&n>0&&(!i||n>picks[i-1])));
  requireThat(shape(r,['state','values','archiveKey','savedSignature'])&&ref(t)&&shape(t,['book','chapter','start','end','range','picks'])&&['5','10','full','custom'].includes(t.range)&&validPicks&&vals(r.values)&&str(r.archiveKey)&&str(r.savedSignature),'Unsupported Teaching working draft.');
  const canonical=[t.book,t.chapter,t.start,t.end,...(Array.isArray(picks)?[picks.join(',')]:[])].join('|');
  requireThat(!r.archiveKey||(r.archiveKey.startsWith('archive|'+canonical+'|')&&/^\d+$/.test(r.archiveKey.split('|').at(-1))&&int(Number(r.archiveKey.split('|').at(-1)))),'Invalid Teaching draft archive reference.');
  if(r.savedSignature){const previous=JSON.parse(r.savedSignature);safeTree(previous);requireThat(vals(previous),'Invalid Teaching draft saved version.');}
  return r;
}
function entry(r,draft = false) {
  const keys = ['id','version','createdAt','updatedAt','studyDate','reference','journalFocusVerses','ref','title','mode','notes','tags','favorite','reviewLater','editingSavedEntry'];
  requireThat(shape(r,keys) && ref(r.ref) && ((draft && r.id === null) || (str(r.id) && /^[A-Za-z0-9_-]{1,100}$/.test(r.id))) &&
    ['version','updatedAt','studyDate','reference','title','mode','tags'].every(k => str(r[k])) &&
    (str(r.createdAt) || (draft && r.createdAt === undefined)) &&
    obj(r.notes) && Object.values(r.notes).every(str) &&
    (r.journalFocusVerses === undefined || (Array.isArray(r.journalFocusVerses) && r.journalFocusVerses.every(positive))) &&
    ['favorite','reviewLater','editingSavedEntry'].every(k => r[k] === undefined || tf(r[k])),
    'Unsupported Journal entry or draft.');
  return r;
}
function unique(records,key) {
  const map = new Map();
  for (const r of records) {
    requireThat(!map.has(r[key]) || same(map.get(r[key]),r), 'Conflicting duplicate records in the backup.');
    map.set(r[key],r);
  }
  return map;
}
function jMarks(value) {
  requireThat(obj(value),'Invalid Journal marks.');
  for (const [key,m] of Object.entries(value)) {
    const [b,ch,v,w,...extra] = key.split('|');
    requireThat(book(b) && positive(ch) && positive(v) && (!w || /^w\d{1,4}$/.test(w)) && !extra.length &&
      shape(m,['highlight','underline','circle','box','inlineHtml']), 'Invalid Journal mark.');
    for (const [k,s] of Object.entries(m)) {
      if (k === 'inlineHtml') m[k] = safeInline(s);
      else requireThat(tf(s) || s === 'highlight' || (str(s) && color.test(s)), 'Unknown Journal mark color.');
    }
  }
  return value;
}
function tMarks(value) {
  const lists = ['highlighted','underlined','circled','boxed','pointedVerses','focused'];
  requireThat(shape(value,[...lists,'pointed','highlights','inlineHtml','markColors']), 'Invalid Teaching marks.');
  for (const key of lists) if (Object.hasOwn(value,key)) {
    requireThat(Array.isArray(value[key]) ? value[key].every(positive) : key === 'focused' && positive(value[key]), 'Invalid Teaching verse mark.');
  }
  if (Object.hasOwn(value,'pointed')) requireThat(value.pointed === '' || positive(value.pointed),'Invalid pointed verse.');
  if (Object.hasOwn(value,'highlights')) requireThat(obj(value.highlights) &&
    Object.entries(value.highlights).every(([k,v]) => positive(k) && str(v) && v.startsWith('highlight-') && color.test(v)), 'Unknown Teaching highlight.');
  if (Object.hasOwn(value,'inlineHtml')) {
    requireThat(obj(value.inlineHtml),'Invalid Teaching inline mark.');
    for (const [k,v] of Object.entries(value.inlineHtml)) {
      requireThat(positive(k),'Invalid Teaching verse number.');
      value.inlineHtml[k] = safeInline(v);
    }
  }
  if (Object.hasOwn(value,'markColors')) {
    requireThat(shape(value.markColors,['underline','circle','box']) &&
      Object.values(value.markColors).every(group => obj(group) &&
        Object.entries(group).every(([k,v]) => positive(k) && str(v) && color.test(v))), 'Invalid Teaching mark color.');
  }
  return value;
}
async function prepare(file) {
  // Some Android download managers rename the custom extension to .json or .bin.
  // The actual format, schema, record counts and checksum are authoritative,
  // not the filename or MIME type. Never import an arbitrary JSON document.
  requireThat(file && file.size > 0, 'Choose an Iron Sharpener backup file.');
  requireThat(file.size <= maxBackup,'Backup exceeds the 50 MiB limit.');
  let d;
  try { d = JSON.parse(await file.text()); }
  catch (_) { throw new Error('This file is not a readable Iron Sharpener backup.'); }
  const p = d?.payload;
  requireThat(d?.format === 'iron-sharpener-portable-backup' && d.schemaVersion === 1 &&
    shape(p,['teaching','discipleJournal','localStorage']) && shape(p.teaching,['sections','legacyWorkspace']) &&
    shape(p.discipleJournal,['entries']) && obj(p.localStorage), 'Unsupported backup format.');
  const {sections,legacyWorkspace} = p.teaching, {entries} = p.discipleJournal;
  requireThat([sections,legacyWorkspace,entries].every(Array.isArray), 'Invalid backup collections.');
  for (const [k,n] of Object.entries({teachingSections:sections.length,legacyTeachingRecords:legacyWorkspace.length,
    journalEntries:entries.length,localStorageRecords:Object.keys(p.localStorage).length})) {
    requireThat(d.counts?.[k] === n,'Backup record counts do not match.');
  }
  requireThat(d.integrity?.algorithm === 'SHA-256' && /^[a-f\d]{64}$/i.test(d.integrity.payloadDigest), 'Backup has no valid integrity checksum.');
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(p)));
  const digest = Array.from(new Uint8Array(hash), n => n.toString(16).padStart(2,'0')).join('');
  requireThat(digest === d.integrity.payloadDigest.toLowerCase(),'Backup integrity check failed.');
  safeTree(p);
  requireThat(!legacyWorkspace.length,'This pilot cannot restore older Teaching workspace notes. It will not import a partial copy.');
  const s = unique(sections.map(section),'key'), j = unique(entries.map(r=>entry(r)),'id'), local = new Map();
  for (const [k,v] of Object.entries(p.localStorage)) {
    requireThat(str(v),'Invalid stored record.');
    if (k.startsWith(sectionPrefix+'record.')) {
      const r = section(JSON.parse(v)); safeTree(r);
      requireThat(k === sectionPrefix+'record.'+encodeURIComponent(r.key),'Teaching record key does not match.');
      local.set(k,v);
      if (!s.has(r.key)) s.set(r.key,r);
    } else if (k === teachingDraftKey) {
      const draft=teachingDraft(JSON.parse(v));safeTree(draft);local.set(k,JSON.stringify(draft));
    } else if (k === teachingDraftMarker) {
      requireThat(v==='1','Invalid Teaching draft initialization marker.');local.set(k,v);
    } else if (k === sectionPrefix+'index' || k === sectionPrefix+'migrationComplete') {
      continue; // Rebuild the index from recovered records.
    } else if (k.startsWith(teachingMarks)) {
      requireThat(/^ironSharpenerUnified\.marks\.[1-3]?[ A-Za-z]{3,35}\.\d{1,3}\.\d{1,3}-\d{1,3}$/.test(k),'Invalid Teaching marks key.');
      const m = JSON.parse(v); safeTree(m);
      local.set(k,JSON.stringify(tMarks(m)));
    } else if (k === journal+'entries') {
      const arr = JSON.parse(v); safeTree(arr);
      requireThat(Array.isArray(arr),'Invalid Journal fallback entries.');
      for (const r of arr) {
        entry(r);
        requireThat(!j.has(r.id) || same(j.get(r.id),r),'Conflicting Journal fallback entries.');
        j.set(r.id,r);
      }
    } else if (k === journal+'draft' || k === journal+'verseMarks' || k === journal+'lastRef') {
      const r = JSON.parse(v); safeTree(r);
      if (k.endsWith('.draft')) entry(r,true);
      else if (k.endsWith('.verseMarks')) jMarks(r);
      else requireThat(ref(r),'Invalid Journal position.');
      local.set(k,JSON.stringify(r));
    } else {
      const choices = {theme:['light','dark'],sectionSize:['5','10','full','custom'],desktopHistoryExpanded:['yes','no']};
      const suffix = k.startsWith(journal) ? k.slice(journal.length) : '';
      requireThat(Object.hasOwn(choices,suffix) && choices[suffix].includes(v),'Backup contains a setting this pilot does not recognize.');
      local.set(k,v);
    }
  }
  if (s.size) {
    for (const [key,r] of s) {
      const k = sectionPrefix+'record.'+encodeURIComponent(key);
      if (!local.has(k)) local.set(k,JSON.stringify(r));
    }
    const index = [...s.keys()];
    local.set(sectionPrefix+'index',JSON.stringify(index));
    local.set(sectionPrefix+'migrationComplete','1');
  }
  const meaningful = s.size || j.size || [...local.keys()].some(k=>k.startsWith(teachingMarks)||k===journal+'draft'||k===journal+'verseMarks'||k===teachingDraftKey&&Object.values(JSON.parse(local.get(k)).values).some(v=>v.trim()));
  requireThat(meaningful,'No recoverable notes, entries, draft, or marks found.');
  return {s,j,local,digest};
}
const schema = [
  ['iron-sharpener-teaching-section-notes-v2','sections','key'],
  ['ironSharpenerDiscipleJournalDB','entries','id'],
  ['iron-sharpener-teaching-workspace-v1','notes',null]
];
function dbOpen([name,store,key]) {
  return new Promise((resolve,reject)=>{
    const q = indexedDB.open(name,1);
    let blocked = false;
    q.onblocked = () => {blocked=true;reject(new Error('Close other Iron Sharpener tabs before restoring.'));};
    q.onerror = () => reject(q.error);
    q.onupgradeneeded = () => {
      if (blocked) {q.transaction.abort();return;}
      if (!key || q.result.objectStoreNames.contains(store)) return;
      const st = q.result.createObjectStore(store,{keyPath:key});
      if (key === 'id') for (const i of ['updatedAt','reference']) st.createIndex(i,i);
    };
    q.onsuccess = () => {
      if (blocked) q.result.close();
      else { q.result.onversionchange = () => q.result.close(); resolve(q.result); }
    };
  });
}
function transact(db, store, mode, action) {
  return new Promise((resolve,reject)=>{
    const tx = db.transaction(store,mode);
    let failure;
    tx.onabort = () => reject(failure || tx.error || new Error('Database transaction was interrupted.'));
    tx.oncomplete = resolve;
    try { action(tx.objectStore(store), error => {failure = error; tx.abort();}); }
    catch(error) {failure=error; tx.abort();}
  });
}
function pristineSection(raw) {
  try {
    const r = section(raw);
    return r.updatedAt === 0 && !r.archived && !r.archivedAt &&
      Object.values(r.fields).every(f=>f.value === '' && f.updatedAt === 0 && f.deleted === false);
  } catch { return false; }
}
function pristineLocal(key,value) {
  if (value === null) return true;
  if (key.startsWith('ironSharpenerUnified.notes.')) return value === '';
  if (key.startsWith(sectionPrefix+'record.')) {
    try {return pristineSection(JSON.parse(value));} catch {return false;}
  }
  if (key === teachingDraftKey) {
    try{return Object.values(teachingDraft(JSON.parse(value)).values).every(v=>!v.trim());}catch{return false;}
  }
  if (key === journal+'draft') {
    try {
      const r=entry(JSON.parse(value),true);
      return r.id === null && r.title === '' && r.tags === '' &&
        !r.favorite && !r.reviewLater && !r.editingSavedEntry &&
        !r.journalFocusVerses?.length && Object.values(r.notes).every(v=>v === '');
    } catch { return false; }
  }
  return !(key.startsWith(teachingMarks) || ['entries','draft','verseMarks'].some(s => key === journal+s));
}
function assertLocalEmpty() {
  requireThat(!localStorage.getItem(pending) && !localStorage.getItem('iron-restore-pilot.in-progress'),
    'A restore was interrupted or is open in another tab. Keep your backup. If no restore is running, use a new empty browser profile; do not clear your regular profile.');
  const used = Object.keys(localStorage).some(k => !pristineLocal(k,localStorage.getItem(k)));
  requireThat(!used,'This profile already has Iron Sharpener data. Nothing will be overwritten.');
}
function pristineStore(records,i) {
  return i === 0 ? records.every(pristineSection) : records.length === 0;
}
async function restore(plan) {
  const dbs=[], written=[], localWrites=[];
  const editing = pending;
  assertLocalEmpty();
  try {
    for (const cfg of schema) dbs.push(await dbOpen(cfg));
    for (let i=0;i<dbs.length;i++) {
      const name=schema[i][1];
      if (!dbs[i].objectStoreNames.contains(name)) continue;
      await transact(dbs[i],name,'readonly',(st,abort)=>{
        const q=st.getAll();
        q.onsuccess=()=>{ if (!pristineStore(q.result,i)) abort(new Error('This profile already has Iron Sharpener data. Nothing will be overwritten.')); };
      });
    }
    assertLocalEmpty();
    localStorage.setItem(editing,'1');
    localWrites.push([editing,null,'1']);
    for (const [i,records] of [plan.s,plan.j].entries()) {
      const name=schema[i][1];
      const prior=new Map();
      await transact(dbs[i],name,'readwrite',(st,abort)=>{
        const read=st.getAll();
        read.onsuccess=()=>{
          if (!pristineStore(read.result,i)) {abort(new Error('Iron Sharpener data appeared during restore.'));return;}
          try {
            if (i === 0) for (const r of read.result) prior.set(r.key,r);
            for (const [key,r] of records) {
              if (prior.has(key)) st.put(r); else st.add(r);
            }
          } catch (error) {abort(error);}
        };
      });
      written.push([i,records,prior]);
    }
    for (const [k,v] of plan.local) {
      const previous=localStorage.getItem(k);
      requireThat(pristineLocal(k,previous),'Iron Sharpener data appeared during restore.');
      localStorage.setItem(k,v);
      localWrites.push([k,previous,v]);
    }
    localStorage.removeItem(editing);
  } catch (error) {
    let rollbackOk = true;
    for (const [k,prior,ours] of localWrites.reverse()) {
      if (k === editing) continue;
      try { if (localStorage.getItem(k) === ours) {
        if (prior === null) localStorage.removeItem(k); else localStorage.setItem(k,prior);
      } else rollbackOk=false; } catch { rollbackOk=false; }
    }
    for (const [i,records,prior] of written.reverse()) try {
      let conflict=false;
      await transact(dbs[i],schema[i][1],'readwrite',(st)=>{
        for(const [key,ours] of records) {
          const q=st.get(key);q.onsuccess=()=>{ if (!same(q.result,ours)) { conflict=true; return; } if (prior.has(key)) st.put(prior.get(key)); else st.delete(key); };
        }
      });
      if (conflict) rollbackOk=false;
    } catch { rollbackOk=false; }
    if (!rollbackOk) throw new Error('Restore was interrupted and could not be fully rolled back. Keep the backup and switch to a new empty profile. Do not clear your regular profile.');
    if (localWrites.length) localStorage.removeItem(editing);
    throw error;
  } finally {for (const db of dbs) db.close();}
}
const isAllowed = ['https://iron.restoreddailyministries.org'].includes(location.origin) && isSecureContext;
const input=$('backup'), button=$('restore'), status=$('status');
let selected=null, stamp=0;
const say=(message,result='')=>{status.textContent=message;status.dataset.result=result;};
const explain=e=>e instanceof Error ? e.message : String(e);
if (!isAllowed || !navigator.locks || !indexedDB || !crypto.subtle) {
  input.disabled=true;
  say('Restore requires the official Iron Sharpener site, in a browser that supports local recovery.','blocked');
} else {
  input.addEventListener('change',async()=>{
    const token=++stamp;
    selected=null;button.disabled=true;
    const file=input.files[0];
    if (!file) {say('No backup selected.');return;}
    say('Checking backup…');
    try {
      const plan=await prepare(file);
      if(stamp!==token)return;
      selected={file,digest:plan.digest};
      const summary='Backup checked. No data changed.\nTeaching sections: '+plan.s.size+'\nSaved Journal entries: '+plan.j.size+
        '\nTeaching working draft: '+(plan.local.has(teachingDraftKey)&&Object.values(JSON.parse(plan.local.get(teachingDraftKey)).values).some(v=>v.trim())?'yes':'no')+
        '\nJournal draft: '+(plan.local.has(journal+'draft')?'yes':'no')+
        '\nTeaching passages with marks: '+[...plan.local.keys()].filter(k=>k.startsWith(teachingMarks)).length+
        '\nJournal marks: '+(plan.local.has(journal+'verseMarks')?'yes':'no');
      try { assertLocalEmpty(); }
      catch(e) {
        say(summary+'\n\n'+explain(e)+' Use a new empty profile to restore this file.','blocked');
        return;
      }
      say(summary,'ready');
      button.disabled=false;
    } catch (e) {if(stamp===token)say('Restore unavailable: '+explain(e),'rejected');}
  });
  try { assertLocalEmpty(); } catch(e) { say(explain(e),'blocked'); }
  button.addEventListener('click',async()=>{
    if (!selected || button.disabled) return;
    const choice=selected;
    input.disabled=button.disabled=true;
    say('Restoring into this empty browser profile. Keep this tab open…');
    try {
      await navigator.locks.request('iron-restore-v212.app',{mode:'exclusive',ifAvailable:true},async lock=>{
        requireThat(lock,'Close the other Iron Sharpener tabs, then select your backup again.');
        const plan=await prepare(choice.file);
        requireThat(choice.digest===plan.digest,'Backup changed after preview. Please select it again.');
        await restore(plan);
      });
      say('Restore complete. Open Teaching or Journal below to check your recovered data.','restored');
      $('apps').hidden=false;
    } catch(e) {say('Restore stopped: '+explain(e),'rejected');}
    finally {selected=null;input.value='';input.disabled=false;}
  });
}
