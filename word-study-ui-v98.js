/* Native resource integration candidate. Uses existing resource panels, not a new storage layer. */
(function(){
"use strict";
const api=window.RDMScriptureWordStudy;if(!api)return;
const journal=!!document.getElementById("toolSmiths");
const anchor=document.getElementById(journal?"toolSmiths":"openSmithsResource");
if(!anchor||document.getElementById("rdmWordStudyOpen"))return;
const button=document.createElement("button");button.type="button";button.id="rdmWordStudyOpen";button.className=anchor.className;
const title=document.createElement("strong");title.textContent="Scripture Word Study";
const subtitle=document.createElement("span");subtitle.textContent="Understand difficult Bible words, historical meanings and Scripture context.";
button.append(title,subtitle);anchor.after(button);
function selectedPassageWord(){
 const selection=window.getSelection?.();if(!selection||selection.isCollapsed)return "";
 const passage=document.getElementById("passage");if(!passage||!passage.contains(selection.anchorNode)||!passage.contains(selection.focusNode))return "";
 const word=api.normalize(selection.toString());return /^[a-z][a-z' -]{0,59}$/.test(word)?word:"";
}
const mobile=()=>matchMedia("(max-width: 1100px)").matches||document.body.classList.contains("rdm-mobile-app-shell")||document.body.classList.contains("rdm-dj-mobile-shell");
function closeChooser(){if(!mobile())return;
 if(journal){window.rdmWordStudyJournalBridge?.closeChooser();return;}
 if(typeof window.closeStudyResourcesPanelSoft==="function")window.closeStudyResourcesPanelSoft();
 else {const btn=document.getElementById("closeStudyResourcesPanel");btn?.click();}
}
function openPanel(title,html,key){
 const panel=journal?window.rdmWordStudyJournalBridge?.openPanel(title,html):window.openStudyResourcePanel?.(title,html,"Scripture Word Study",key,{updateExisting:true});
 panel?.classList.add("rdm-ws-panel");if(panel)window.rdmStyleStudyPanel?.(panel);return panel;
}
function openEntry(found){
 const row=found.entry;
 const name=row.word.charAt(0).toUpperCase()+row.word.slice(1);
 return openPanel("Word Study: "+name,api.renderEntry(found),"scripture-word-study::"+row.word);
}
function openSearch(prefill){
 const panel=openPanel("Scripture Word Study",
 '<p>Find historical meanings and Scripture context.</p>'+
 '<form data-rdm-ws-form><label for="rdmWordStudyQuery">Word or phrase</label><input id="rdmWordStudyQuery" type="text" inputmode="search" maxlength="100" required autocomplete="off" placeholder="e.g. forbearance"><button type="submit">Search</button></form>'+
 '<div data-rdm-ws-suggestions aria-live="polite"></div><div data-rdm-ws-result aria-live="polite"></div>'+
 '<p><small>Example words: behavior, collateral, hostility, forbearance, covetousness, dissipation.</small></p>'+
 '<details><summary>Dictionary coverage and credits</summary><p>Development preview: 1828 and 1913 definition excerpts; Wright includes 486 reviewed summaries or definition excerpts and 1,257 cross-checked links to the original scanned pages.</p><ul>'+Object.values(api.catalog).map(s=>'<li><a href="'+s.url+'" target="_blank" rel="noopener">'+s.name+'</a> — '+s.status+'</li>').join("")+'</ul><p><small>1828 digital edition by akaitsurugi/webster1828, adapted under <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>. 1913 digital edition prepared by MICRA, Inc. and distributed by CrossWire as public domain. Both datasets contain definition excerpts.</small></p></details>',
 "scripture-word-study-search");
 if(!panel)return;
 const input=panel.querySelector("#rdmWordStudyQuery");
 if(prefill&&input){input.value=prefill;submitSearch(panel,prefill);}
}
// Handle events from the actual visible native panel, including after a legacy
// style or panel refresh replaces the original input and buttons.
const requests=new WeakMap();
const controls=panel=>({input:panel.querySelector("#rdmWordStudyQuery"),suggestions:panel.querySelector("[data-rdm-ws-suggestions]"),result:panel.querySelector("[data-rdm-ws-result]")});
function nextRequest(panel){const id=(requests.get(panel)||0)+1;requests.set(panel,id);return id}
function showSuggestions(words,message,target){
 target.replaceChildren();const p=document.createElement("p");p.textContent=message;target.append(p);
 for(const word of words){const b=document.createElement("button");b.type="button";b.className="secondary";b.textContent=word;b.dataset.wsWord=word;target.append(b);}
}
function refreshSuggestions(panel){
 const {input,suggestions,result}=controls(panel);if(!input||!suggestions||!result)return;
 nextRequest(panel);suggestions.replaceChildren();result.replaceChildren();
 const q=api.normalize(input.value);if(q.length<3)return;
 try{const found=api.suggestDictionaries(q);
   showSuggestions(found.suggestions,found.suggestions.length?"Choose a matching word:":"No matching words yet. Try Search.",suggestions);
   window.rdmStyleStudyPanel?.(panel);
 }catch(_){suggestions.textContent="Unable to load suggestions. Try Search.";}
}
async function submitSearch(panel,query){
 const {input,suggestions,result}=controls(panel);if(!input||!suggestions||!result)return;
 suggestions.replaceChildren();const id=nextRequest(panel);result.textContent="Searching dictionaries…";
 let found;try{found=await api.searchDictionaries(query);}catch(_){if(id===requests.get(panel))result.textContent="Unable to load this definition. Try again or prepare offline resources.";return;}
 if(id!==requests.get(panel)||!panel.isConnected||controls(panel).result!==result)return;
 result.replaceChildren();
 if(found.entry){result.innerHTML=api.renderEntry(found);window.rdmStyleStudyPanel?.(panel);if(journal)window.rdmWordStudyJournalBridge?.wireLinks(result);input.blur();result.style.scrollMarginTop="96px";result.scrollIntoView({block:"start",behavior:"instant"});return;}
 showSuggestions(found.suggestions,found.suggestions.length?"Choose a matching word:":"No matching entry. Try another spelling.",result);if(found.unavailable?.length)result.append(" Some dictionaries could not be loaded. Reconnect or prepare offline resources.");window.rdmStyleStudyPanel?.(panel);
}
function onSearchInput(event){
 const target=event.target;if(target?.id!=="rdmWordStudyQuery")return;
 const panel=target.closest(".rdm-ws-panel");if(panel)refreshSuggestions(panel);
}
document.addEventListener("input",onSearchInput,true);
document.addEventListener("compositionend",onSearchInput,true);
document.addEventListener("submit",event=>{
 const form=event.target;if(!form?.matches("[data-rdm-ws-form]"))return;
 const panel=form.closest(".rdm-ws-panel");if(!panel)return;
 event.preventDefault();event.stopPropagation();submitSearch(panel,controls(panel).input.value);
},true);
document.addEventListener("click",event=>{
 const target=event.target?.closest?.("[data-ws-word],[data-rdm-ws-form] button");if(!target)return;
 const panel=target.closest(".rdm-ws-panel");if(!panel)return;
 const input=controls(panel).input;if(!input)return;
 event.preventDefault();event.stopPropagation();
 if(target.dataset.wsWord)input.value=target.dataset.wsWord;
 submitSearch(panel,input.value);
},true);

let directToken=0;
window.rdmOpenScriptureWordStudy=async function(word){const t=++directToken;try{const found=await api.searchDictionaries(word);if(t!==directToken)return;if(found.entry){openEntry(found);return;}}catch(_){}if(t===directToken)openSearch(word)};
let selected="";
button.addEventListener("pointerdown",()=>{selected=selectedPassageWord();});
button.addEventListener("click",event=>{event.preventDefault();event.stopPropagation();const pref=selectedPassageWord()||selected;selected="";closeChooser();openSearch(pref);});
})();
