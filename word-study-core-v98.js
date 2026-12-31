/* Scripture Word Study - isolated candidate v0.1. Not a complete dictionary.
   No Bible translation text, network requests, personal-data writes or external code. */
(function(root){
"use strict";
const catalog=Object.freeze({
  webster1828:{name:"Webster's 1828 Dictionary",status:"Historical text; digital edition CC BY-SA 4.0",url:"https://www.crosswire.org/sword/modules/ModInfo.jsp?modName=Webster1828"},
  wright1884:{name:"Wright's Bible Word-Book (1884)",status:"Original edition identified; transcription not imported",url:"https://openlibrary.org/books/OL23281028M/The_Bible_word-book"},
  webster1913:{name:"Webster's Revised Unabridged Dictionary (1913)",status:"Public-domain CrossWire edition",url:"https://www.crosswire.org/sword/modules/ModInfo.jsp?modName=Webster1913"}
});
const seed=[
  {
    "word": "conversation",
    "pos": "noun",
    "aliases": [
      "conversations"
    ],
    "meaning": "Conduct, behaviour, or manner of living; also an exchange of spoken thoughts.",
    "contexts": [
      {
        "ref": "1 Peter 2:12",
        "edition": "KJV",
        "meaning": "The way a person lives and behaves, especially in their dealings with other people."
      },
      {
        "ref": "Philippians 1:27",
        "edition": "KJV",
        "meaning": "Conduct worthy of the gospel."
      }
    ],
    "sources": [
      {
        "id": "webster1828",
        "kind": "summary",
        "text": "Older usage includes moral conduct and a person's manner of life; the ordinary conversational sense is spoken discourse."
      }
    ]
  },
  {
    "word": "prevent",
    "pos": "verb",
    "aliases": [
      "prevented",
      "preventing",
      "preventeth"
    ],
    "meaning": "In older English, to go before or precede; in ordinary modern usage, to stop something from happening.",
    "contexts": [
      {
        "ref": "1 Thessalonians 4:15",
        "edition": "KJV",
        "meaning": "To precede or go before. The passage describes the order of events, not an attempt to stop the dead in Christ."
      }
    ],
    "sources": [
      {
        "id": "webster1828",
        "kind": "summary",
        "text": "The historical dictionary records several older senses including preceding, anticipating and going before, apart from hindering."
      }
    ]
  },
  {
    "word": "enmity",
    "pos": "noun",
    "aliases": [],
    "meaning": "Hostility, ill will, or being opposed to another as an enemy.",
    "contexts": [
      {
        "ref": "James 4:4",
        "edition": "KJV",
        "meaning": "Being in opposition to God through friendship with the world."
      },
      {
        "ref": "Romans 8:7",
        "edition": "KJV",
        "meaning": "Hostility toward God in the carnal mind."
      }
    ],
    "sources": [
      {
        "id": "webster1828",
        "kind": "summary",
        "text": "A settled disposition of hostility, the opposite of friendship."
      },
      {
        "id": "webster1913",
        "kind": "summary",
        "text": "The state of being an enemy, with hostility and ill will among related ideas."
      }
    ]
  },
  {
    "word": "forbearance",
    "pos": "noun",
    "aliases": [],
    "meaning": "Patient restraint; holding back from an action, response, or punishment.",
    "contexts": [
      {
        "ref": "Romans 2:4",
        "edition": "WEB & KJV",
        "meaning": "God's patient restraint in dealing with people, in a passage that connects His goodness with repentance."
      }
    ],
    "sources": []
  },
  {
    "word": "covetousness",
    "pos": "noun",
    "aliases": [
      "covetous"
    ],
    "meaning": "An excessive desire to acquire or possess something, particularly another person's possessions or material wealth.",
    "contexts": [
      {
        "ref": "Jeremiah 6:13",
        "edition": "WEB & KJV",
        "meaning": "Greed or an improper desire for gain."
      },
      {
        "ref": "1 Thessalonians 2:5",
        "edition": "WEB & KJV",
        "meaning": "Greed concealed under a pretext."
      }
    ],
    "sources": []
  },
  {
    "word": "dissipation",
    "pos": "noun",
    "aliases": [],
    "meaning": "Wasteful or uncontrolled indulgence, especially in pleasures or excess.",
    "contexts": [
      {
        "ref": "Ephesians 5:18",
        "edition": "WEB",
        "meaning": "Reckless indulgence associated with drunkenness."
      }
    ],
    "sources": []
  }
];
function normalize(value){return String(value??"").normalize("NFKC").toLowerCase().replace(/[’‘]/g,"'").trim().replace(/^[^a-z0-9]+|[^a-z0-9]+$/g,"").replace(/\s+/g," ");}
function escapeHtml(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function buildIndex(records){
 const index=new Map(), canonical=new Map();
 for(const record of records){
  const word=normalize(record.word);if(!word||word.length>100)continue;
  const clean={word,pos:String(record.pos||""),meaning:String(record.meaning||""),aliases:Array.isArray(record.aliases)?record.aliases.map(normalize).filter(Boolean):[],contexts:Array.isArray(record.contexts)?record.contexts.filter(c=>c&&typeof c.ref==="string"&&typeof c.meaning==="string"):[],sources:Array.isArray(record.sources)?record.sources.filter(s=>s&&Object.prototype.hasOwnProperty.call(catalog,s.id)&&typeof s.text==="string"):[]};
  if(!canonical.has(word))canonical.set(word,clean);
  else{const cur=canonical.get(word);cur.sources.push(...clean.sources);cur.contexts.push(...clean.contexts);cur.aliases.push(...clean.aliases);if(!cur.meaning)cur.meaning=clean.meaning;}
 }
 for(const [word,row] of canonical)index.set(word,row);
 for(const row of canonical.values())for(const alias of row.aliases)if(!index.has(alias))index.set(alias,row);
 return {index,canonical};
}
function search(query,source=seed){const q=normalize(query);const {index,canonical}=buildIndex(source);if(!q||q.length>100)return {query:q,entry:null,suggestions:[]};const exact=index.get(q)||null;const suggestions=exact?[]:Array.from(canonical.keys()).filter(w=>w.startsWith(q)).sort().slice(0,12);return {query:q,entry:exact,suggestions};}
function renderEntry(result){
 const e=result.entry;if(!e){return '<p>No verified entry in this preview. Try another spelling.</p>';}
 const out=['<article class="rdm-word-study-entry"><h4>'+escapeHtml(e.word.charAt(0).toUpperCase()+e.word.slice(1))+'</h4>'];
 if(e.pos)out.push('<p><em>'+escapeHtml(e.pos)+'</em></p>');
 if(e.meaning)out.push('<h4>Plain-English meaning</h4><p>'+escapeHtml(e.meaning)+'</p>');
 if(e.contexts.length){out.push('<h4>Meaning in Scripture</h4>');for(const c of e.contexts){out.push('<p><button type="button" class="cross-ref-link" data-ref="'+escapeHtml(c.ref)+'">'+escapeHtml(c.ref)+'</button> <small>'+escapeHtml(c.edition)+'</small></p><p>'+escapeHtml(c.meaning)+'</p>');}}
 if(e.sources.length){out.push('<h4>Historical dictionary notes</h4>');for(const s of e.sources){out.push('<p><strong>'+escapeHtml(catalog[s.id].name)+'</strong> ('+escapeHtml(s.kind==="summary"?"summary":"source entry")+')<br>'+escapeHtml(s.text)+'</p>');}}
 out.push('<p><small>Read each verse in its surrounding context. Definitions are study aids, not replacements for Scripture.</small></p></article>');return out.join("");
}
const api=Object.freeze({catalog,seed,normalize,search,renderEntry,buildIndex});
if(typeof module==="object"&&module.exports)module.exports=api;
root.RDMScriptureWordStudy=api;
})(typeof globalThis!=="undefined"?globalThis:this);
