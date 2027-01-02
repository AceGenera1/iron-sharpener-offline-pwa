(function(){
"use strict";
const plan=window.RDMOneStoryPlan;if(!plan||document.documentElement.classList.contains("obs")||new URLSearchParams(location.search).has("obs"))return;
const g=id=>document.getElementById(id),journal=!!g("toolSmiths"),anchor=g("rdmWordStudyOpen")||g(journal?"toolSmiths":"openSmithsResource");
if(!anchor)return;
const key="rdm-one-story-progress-v1";
const esc=v=>String(v??"").replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
const valid=n=>Number.isInteger(n)&&n>=1&&n<=365;
function read(){try{const p=JSON.parse(localStorage.getItem(key)||"{}");return {day:valid(p.day)?p.day:1,done:Array.isArray(p.done)?[...new Set(p.done.filter(valid))]:[]};}catch(_){return {day:1,done:[]}}}
let state=read(),status="";
function save(next){try{localStorage.setItem(key,JSON.stringify(next));state=next;status="Progress saved on this device.";return true;}catch(_){status="Could not save progress. Export a progress backup before leaving.";return false}}
const current=()=>plan.days[state.day-1];
// Only style these two new resources, over the legacy theme's high-specificity rules.
function shade(node,styles){if(!node?.style)return;for(const [name,value] of Object.entries(styles))node.style.setProperty(name,value,"important")}
function styleStudyPanel(panel){
 if(!panel?.querySelectorAll)return;
 if(panel.classList?.contains("rdm-os-panel")||panel.classList?.contains("rdm-ws-panel")){
  // Match approved 700 text weight on Teaching and Journal, regardless of device or theme.
  panel.querySelectorAll(".resource-panel-body,.resource-panel-body *,.resourceFloatHead button,.teacher-pop-head button").forEach(el=>shade(el,{"font-weight":"700"}));
 }
 panel.querySelectorAll(".rdm-os-intro,.rdm-os-intro *,.rdm-os-deeper").forEach(el=>shade(el,{"font-weight":"700","font-family":"Segoe UI Variable, Segoe UI, system-ui, sans-serif","font-size":"inherit","line-height":"1.5"}));
 const dark=document.body.classList.contains("dark"),ink=dark?"#C99B68":"#1C1A18", edge=dark?"#705B45":"#947651";
 const computed=typeof getComputedStyle==="function"?getComputedStyle(panel).backgroundColor:"";
 const paper=computed&&computed!=="rgba(0, 0, 0, 0)"&&computed!=="transparent"?computed:dark?"#1E3A4D":"#D2B68E";
 const control=dark?"#102535":"#BDA17A", selected=dark?"#B98657":"#634633",selectedInk=dark?"#102535":"#F5E5C9";
 panel.querySelectorAll(".resource-panel-body,.resourceResult,.rdm-os,.rdm-os-progress,.rdm-os-row,.rdm-os-refs,.rdm-os-pickers,.rdm-os-picker,.rdm-os-picker>div,.rdm-os-backup,[data-rdm-ws-form],[data-rdm-ws-result],[data-rdm-ws-suggestions],.rdm-word-study-entry,.rdm-word-study-entry section,.rdm-ws-panel details,.rdm-os details:not(.rdm-os-picker)").forEach(el=>shade(el,{"background":paper,"background-image":"none","color":ink,"-webkit-text-fill-color":ink,"box-shadow":"none"}));
 panel.querySelectorAll(".rdm-os-picker summary,.rdm-os-picker button,.rdm-os-backup button").forEach(el=>{const active=el.getAttribute("aria-current")==="true";shade(el,{"background":active?selected:control,"background-image":"none","color":active?selectedInk:ink,"-webkit-text-fill-color":active?selectedInk:ink,"border":"1px solid "+edge,"border-radius":"10px","box-shadow":"none"})});
 panel.querySelectorAll("a[href]").forEach(el=>shade(el,{"color":dark?"#C99B68":"#634633","-webkit-text-fill-color":dark?"#C99B68":"#634633","text-decoration":"underline"}));
 panel.querySelectorAll(".rdm-os-progress progress").forEach(el=>shade(el,{"background":paper,"accent-color":selected,"color":selected,"border-color":edge}));
}
window.rdmStyleStudyPanel=styleStudyPanel;
if(typeof MutationObserver==="function")new MutationObserver(()=>document.querySelectorAll(".rdm-os-panel,.rdm-ws-panel").forEach(styleStudyPanel)).observe(document.body,{attributes:true,attributeFilter:["class"]});

const mobile=()=>matchMedia("(max-width: 1100px)").matches||document.body.classList.contains("rdm-mobile-app-shell")||document.body.classList.contains("rdm-dj-mobile-shell");
function chooserClose(){if(!mobile())return;if(journal)window.rdmWordStudyJournalBridge?.closeChooser();else if(typeof window.closeStudyResourcesPanelSoft==="function")window.closeStudyResourcesPanelSoft();else g("closeStudyResourcesPanel")?.click()}
function close(panel){panel?.querySelector(".resource-close,.teacher-pop-close")?.click()}
function refs(arr){return '<div class="rdm-os-refs">'+arr.map(r=>'<button class="cross-ref-link" type="button" data-ref="'+esc(r)+'">'+esc(r)+'</button>').join("")+'</div>'}
function tools(w,d){return w.lookups.map((x,i)=>{if(x.kind==="doctrine"&&d.doctrineTopics.some(t=>t.id===x.item.id))return "";const buttons=x.kind==="backgrounds"?x.nativeTopics.map((t,j)=>'<button type="button" data-os-lookup="'+i+'" data-os-subtopic="'+j+'" class="secondary">Look up '+esc(t.title)+'</button>').join(" "):'<button type="button" data-os-lookup="'+i+'" class="secondary">'+esc(x.button)+'</button>';return '<li><strong>'+esc(x.topic)+'</strong> · '+esc(x.source)+'<br>'+buttons+'</li>'}).join("")}
async function openHistorical(x,panel,button){
 if(!x)return;const error=panel.querySelector("[data-os-lookup-status]");if(error)error.textContent="";
 button.disabled=true;
 try{
  const bridge=journal?window.rdmWordStudyJournalBridge:window.rdmOneStoryNative;
  if(!bridge)throw Error();
  let ok;
  if(x.kind==="doctrine")ok=await (journal?bridge.openDoctrine:window.rdmOpenOneStoryDoctrine)(x.item);
  else if(x.kind==="backgrounds")ok=await bridge.openBackground(x.nativeTopics[Number(button.dataset.osSubtopic||0)].id);
  else if(x.kind==="dictionary")ok=await bridge.openDictionary(x.file.split("/")[0],x.key);
  else if(x.kind==="nave")ok=await bridge.openNave(x.file.split("/").pop().replace(/\.json$/,""),x.sections);
  else if(x.kind==="overview")ok=await bridge.openOverview(x.file.split("/").pop().replace(/\.json$/,""));
  else if(x.kind==="commentary")ok=await bridge.openCommentary(x.commentaryKind,x.groups);
  else if(x.kind==="xref")ok=await window.rdmOpenNativeCrossRefs(x.ref);
  else throw Error();
  if(ok===false)throw Error();
 }catch(_){if(error)error.textContent="Could not load this resource. Check offline setup or try again."}
 finally{button.disabled=false}
}
function panelHTML(d,w){
 const completed=state.done.includes(d.day);
 return '<div class="rdm-os">'+(d.day===1?'<p class="rdm-os-intro"><strong>One Story: A Year of Discovering God Through His Word</strong><br>One Story was created out of a desire to see how the Word of God connects from one end to the other. Journey through all 66 books in a year, exploring how passages, truths, and God’s redemptive story intertwine from Genesis to Revelation. Discover those connections for yourself, deepen your understanding and relationship with Jesus, and let His Word take root in your heart as you learn to live it out. Read, explore and reflect at your own pace. Begin with prayer.</p>':'')+
 '<div class="rdm-os-progress"><progress value="'+state.done.length+'" max="365" aria-label="Reading plan progress"></progress><p>'+state.done.length+' of 365 days completed</p><div class="rdm-os-row"><button type="button" class="secondary" data-os-action="complete">'+(completed?"✓ Reading complete — mark unread":"Mark reading complete")+'</button></div></div>'+
 '<div class="rdm-os-row"><button class="secondary" data-os-action="prev" type="button" '+(d.day===1?"disabled":"")+'>← Previous</button><button class="secondary" data-os-action="next" type="button" '+(d.day===365?"disabled":"")+'>Next →</button></div>'+
 '<div class="rdm-os-row rdm-os-pickers"><details class="rdm-os-picker"><summary>Week '+w.week+'</summary><div role="group" aria-label="Choose week">'+plan.weeks.map(q=>'<button type="button" class="secondary" data-os-week="'+q.week+'" '+(q.week===w.week?'aria-current="true"':'')+'>Week '+q.week+'</button>').join("")+'</div></details><details class="rdm-os-picker"><summary>Day '+d.day+'</summary><div role="group" aria-label="Choose day">'+plan.days.filter(q=>q.week===w.week).map(q=>'<button type="button" class="secondary" data-os-day="'+q.day+'" '+(q.day===d.day?'aria-current="true"':'')+'>Day '+q.day+(state.done.includes(q.day)?" (done)":"")+'</button>').join("")+'</div></details></div>'+
 '<h3>Day '+d.day+' · '+esc(d.title)+'</h3><p><strong>Week '+w.week+': '+esc(w.title)+'</strong></p><p>'+esc(w.context)+'</p>'+
 (d.readLinks.length?'<h4>'+(d.kind==="final"?"Optional rereading":"Read")+'</h4>'+refs(d.readLinks):"")+
 '<h4>Doctrine focus</h4><p>'+esc(d.doctrine||d.title)+'</p><div class="rdm-os-row">'+d.doctrineTopics.map((t,i)=>'<button class="secondary" type="button" data-os-doctrine="'+i+'">'+esc(t.title)+'</button>').join("")+'</div>'+
 (d.word?'<h4>Word study</h4><p>'+esc(d.word)+'</p>'+refs(d.wordLinks)+'<button class="secondary" type="button" data-os-word="'+esc(d.wordTerm)+'">Look up '+esc(d.wordTerm)+'</button>':"")+
 (d.crossLinks.length?'<h4>Go deeper (optional)</h4><p class="rdm-os-deeper">'+esc(d.deeperReason)+'</p>'+refs(d.crossLinks):"")+
 '<details><summary>Historical context and study resources (optional)</summary><ul>'+tools(w,d)+'</ul><p data-os-lookup-status role="status"></p></details>'+
 '<h4>Discover and journal (optional)</h4><p>'+esc(d.discover)+'</p>'+
 '<p>What truth from today’s reading do you want to carry into your life? Choose a verse to reread, recall in your own words, and pray over.</p><p><strong>Live it out:</strong> '+esc(d.application)+'</p>'+
 (journal?'':'<button class="secondary" data-os-action="journal" type="button">Journal Day '+d.day+'</button><p>Open this day in the Disciple Journal. Your writing is yours to keep, and journaling is optional.</p>')+
 (d.closing?'<p>'+esc(d.closing)+'</p>':"")+
 '<section class="rdm-os-backup" aria-label="Study progress backup"><h4>Back up study progress</h4><p>Export a small progress file to keep your completed days and current place. Import merges completed days without deleting your journal entries.</p><div class="rdm-os-row"><button class="secondary" data-os-action="export" type="button">Export progress</button><button class="secondary" data-os-action="import" type="button">Import progress</button><input data-os-import type="file" accept=".json,application/json" hidden></div><p role="status" aria-live="polite" data-os-status>'+esc(status)+'</p></section></div>' 
}
let mounted=null;
function openPlan(){state=read();chooserClose();const d=current(),w=plan.weeks[d.week-1],html=panelHTML(d,w);
 const panel=journal?window.rdmWordStudyJournalBridge?.openPanel("One Story Bible Study",html):window.openStudyResourcePanel?.("One Story Bible Study",html,"One Story","one-story",{updateExisting:true});
 if(!panel)return false;mounted=panel;panel.classList?.add("rdm-os-panel");styleStudyPanel(panel);
 panel.querySelectorAll("[data-os-week]").forEach(b=>b.addEventListener("click",()=>select((Number(b.dataset.osWeek)-1)*7+1)));
 panel.querySelectorAll("[data-os-day]").forEach(b=>b.addEventListener("click",()=>select(Number(b.dataset.osDay))));
 panel.querySelectorAll("[data-os-action]").forEach(b=>b.addEventListener("click",()=>{
  switch(b.dataset.osAction){case "prev":return select(d.day-1);case "next":return select(d.day+1);
  case "complete":{const latest=read();const done=latest.done.includes(d.day)?latest.done.filter(n=>n!==d.day):[...latest.done,d.day];return change({day:d.day,done});}
  case "journal":{
    if(!journal){
      const latest=read();save({day:d.day,done:latest.done});
      location.assign("./personal-study.html?oneStoryDay="+encodeURIComponent(d.day));return;
    }
    save({day:d.day,done:read().done});close(panel);updatePrompt();
    const prompt=g("rdmOneStoryPromptText")?.closest("details");if(prompt)prompt.open=true;
    if(mobile())document.querySelector('#rdmDjMobileNav [data-dj-action="journal"]')?.click();
    // Never switch mode or start an entry automatically: an existing draft may be open.
    const field=g("freewrite");if(field&&field.getClientRects().length){field.focus({preventScroll:true});field.scrollIntoView({block:"center",behavior:"instant"});}
    return;
  }
  case "import":panel.querySelector("[data-os-import]")?.click();return;
  case "export":{const a=document.createElement("a"),url=URL.createObjectURL(new Blob([JSON.stringify({format:"iron-sharpener-one-story-v1",...read()},null,2)],{type:"application/json"}));a.href=url;a.download="Iron-Sharpener-One-Story-Progress.json";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);const el=panel.querySelector("[data-os-status]");if(el)el.textContent="Progress file ready to download.";return;}
  }
 }));
 panel.querySelector("[data-os-import]")?.addEventListener("change",async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>100000)throw Error();const p=JSON.parse(await f.text());if(p.format!=="iron-sharpener-one-story-v1"||!valid(p.day)||!Array.isArray(p.done)||!p.done.every(valid))throw Error();state=read();change({day:p.day,done:[...new Set([...state.done,...p.done])]});}catch(_){panel.querySelector("[data-os-status]").textContent="Invalid progress backup. Nothing was changed.";}});
 panel.querySelectorAll("[data-os-lookup]").forEach(b=>b.addEventListener("click",()=>openHistorical(w.lookups[Number(b.dataset.osLookup)],panel,b)));
 panel.querySelectorAll("[data-os-word]").forEach(b=>b.addEventListener("click",()=>{window.rdmOpenScriptureWordStudy?.(b.dataset.osWord)}));
 panel.querySelectorAll("[data-os-doctrine]").forEach(b=>b.addEventListener("click",async()=>{const item=d.doctrineTopics[Number(b.dataset.osDoctrine)];if(!item)return;try{const opener=journal?window.rdmWordStudyJournalBridge?.openDoctrine:window.rdmOpenOneStoryDoctrine;if(!opener)throw Error();const ok=await opener(item);if(ok===false)throw Error();}catch(_){const el=panel.querySelector("[data-os-status]");if(el)el.textContent="Doctrine could not load. Check your offline resources or try again.";}}));
 updatePrompt();return true;
}
function select(day){if(valid(day))change({day,done:read().done})}
function change(next){if(save(next)){openPlan();updatePrompt()}else if(mounted){const el=mounted.querySelector("[data-os-status]");if(el)el.textContent=status;}}
function updatePrompt(){if(!journal)return;const el=g("rdmOneStoryPromptText");if(!el)return;state=read();const d=current();el.textContent="Day "+d.day+" · "+d.title+" — "+d.discover+"\nWhat truth from today’s reading do you want to carry into your life? Choose a verse to reread, recall in your own words, and pray over.\nLive it out: "+d.application;}
const button=document.createElement("button");button.type="button";button.id="rdmOneStoryOpen";button.className=anchor.className;const title=document.createElement("strong"),sub=document.createElement("span");title.textContent="One Story Bible Study";sub.textContent="Discover Scripture’s connections through a year of guided Bible study.";button.append(title,sub);anchor.after(button);button.addEventListener("click",openPlan);
if(journal&&g("freewrite")){const detail=document.createElement("details");detail.className="rdm-os-journal-prompt";detail.innerHTML='<summary>One Story · Optional daily reflection</summary><p id="rdmOneStoryPromptText"></p><p>Write freely below, or simply reflect on the question. Nothing is required.</p><button type="button" class="secondary" id="rdmOneStoryJournalOpen">Open today’s study</button>';g("freewrite").before(detail);g("rdmOneStoryJournalOpen").addEventListener("click",openPlan);updatePrompt();}
window.addEventListener("storage",e=>{if(e.key===key)updatePrompt()});
if(journal){
 const day=Number(new URLSearchParams(location.search).get("oneStoryDay"));
 if(valid(day)){
   const resume=()=>{const latest=read();if(!save({day,done:latest.done}))return;
     if(openPlan()){const url=new URL(location.href);url.searchParams.delete("oneStoryDay");history.replaceState(history.state,"",url);}
   };
   if(document.readyState!=="complete")window.addEventListener("load",resume,{once:true});
   else setTimeout(resume,0);
 }
}
})();
