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
function closeChooser(){
 if(journal){window.rdmWordStudyJournalBridge?.closeChooser();return;}
 if(typeof window.closeStudyResourcesPanelSoft==="function")window.closeStudyResourcesPanelSoft();
 else {const btn=document.getElementById("closeStudyResourcesPanel");btn?.click();}
}
function openPanel(title,html,key){
 if(journal)return window.rdmWordStudyJournalBridge?.openPanel(title,html);
 return window.openStudyResourcePanel?.(title,html,"Scripture Word Study",key,{updateExisting:true});
}
function openEntry(row){
 const name=row.word.charAt(0).toUpperCase()+row.word.slice(1);
 return openPanel("Word Study: "+name,api.renderEntry({entry:row}),"scripture-word-study::"+row.word);
}
function openSearch(prefill){
 const panel=openPanel("Scripture Word Study",
 '<p>Look up an English word or phrase in either Bible translation. Historical and contextual meanings are distinguished from one another.</p>'+
 '<p><strong>Development preview:</strong> six curated examples only. The three complete dictionary sources are not yet installed.</p>'+
 '<form data-rdm-ws-form><label for="rdmWordStudyQuery">Word or phrase</label><input id="rdmWordStudyQuery" type="search" maxlength="100" required autocomplete="off" placeholder="e.g. conversation"><button type="submit">Search</button></form>'+
 '<div data-rdm-ws-result aria-live="polite"></div>'+
 '<p><small>Example words: conversation, prevent, enmity, forbearance, covetousness, dissipation.</small></p>'+
 '<details><summary>Dictionary sources in development</summary><ul>'+Object.values(api.catalog).map(s=>'<li>'+s.name+' — '+s.status+'</li>').join("")+'</ul></details>',
 "scripture-word-study-search");
 if(!panel)return;
 const form=panel.querySelector("[data-rdm-ws-form]"),input=panel.querySelector("#rdmWordStudyQuery"),result=panel.querySelector("[data-rdm-ws-result]");
 if(!form||!input||!result)return;
 function submit(query){
 const found=api.search(query);result.replaceChildren();
 if(found.entry){openEntry(found.entry);return;}
 const message=document.createElement("p");message.textContent=found.suggestions.length?"Choose a matching word:":"No verified entry in this preview. Try another spelling.";result.append(message);
 for(const word of found.suggestions){const b=document.createElement("button");b.type="button";b.textContent=word;b.addEventListener("click",()=>{input.value=word;submit(word)});result.append(b);}
 }
 form.addEventListener("submit",event=>{event.preventDefault();event.stopPropagation();submit(input.value);});
 if(prefill){input.value=prefill;submit(prefill);}
}
let selected="";
button.addEventListener("pointerdown",()=>{selected=selectedPassageWord();});
button.addEventListener("click",event=>{event.preventDefault();event.stopPropagation();const pref=selectedPassageWord()||selected;selected="";closeChooser();openSearch(pref);});
})();
