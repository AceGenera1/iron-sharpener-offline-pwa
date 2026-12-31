/* Offline build-stage importer; not shipped in app runtime.
 * Usage: node tools/word-study-import.cjs SOURCE FORMAT INPUT OUTPUT
 * SOURCE: webster1828 | webster1913 | wright1884
 * FORMAT: csv | imp | jsonl (reviewed original transcription)
 * OUTPUT: standalone source-specific normalized JSON; preserve provenance.
 * Large full imports are not enabled until license, sample validation and offline tests pass. */
"use strict";
const ALLOWED=new Set(["webster1828","webster1913","wright1884"]);
function normalizeHeadword(word){return String(word??"").normalize("NFKC").toLowerCase().trim().replace(/[’‘]/g,"'").replace(/\s+/g," ");}
function csvRows(data){
 let rows=[],row=[],field="",quoted=false,atStart=true;
 data=String(data).replace(/^\uFEFF/,"");
 for(let i=0;i<data.length;i++){let c=data[i];if(quoted){if(c==='"'){if(data[i+1]==='"'){field+='"';i++;}else{quoted=false;}}else field+=c;continue;}
 if(c==='"'&&atStart){quoted=true;atStart=false;continue;}
 if(c===","){row.push(field);field="";atStart=true;continue;}
 if(c==="\r"||c==="\n"){if(c==="\r"&&data[i+1]==="\n")i++;row.push(field);rows.push(row);row=[];field="";atStart=true;continue;}
 field+=c;atStart=false;}
 if(quoted)throw new Error("Unclosed quoted CSV field");
 if(field||row.length){row.push(field);rows.push(row);}return rows;
}
function fromCSV(data){
 const rows=csvRows(data);if(rows.length<2)throw new Error("Empty CSV");
 const cols=rows.shift().map(s=>s.trim().toLowerCase());
 const w=cols.findIndex(c=>/^(word|headword|term|key)$/.test(c)),d=cols.findIndex(c=>/^(definition|text|body|entry)$/.test(c));
 if(w<0||d<0)throw new Error("Expected explicit word and definition columns");
 return rows.map((r,i)=>({word:r[w],definition:r[d],sourceLocator:"CSV row "+(i+2)}));
}
function fromIMP(data){
 const records=[];let current=null;for(const line of String(data).replace(/^\uFEFF/,"").split(/\r?\n/)){if(line.startsWith("$$$")){if(current)records.push(current);current={word:line.slice(3).trim(),definition:"",sourceLocator:"SWORD entry "+line.slice(3).trim()};}else if(current){current.definition+=(current.definition?"\n":"")+line;}}if(current)records.push(current);if(!records.length)throw new Error("No SWORD IMP entry markers");return records;
}
function fromJSONL(data){return String(data).split(/\r?\n/).filter(x=>x.trim()).map((x,i)=>{const r=JSON.parse(x);if(typeof r.word!=="string"||typeof r.definition!=="string"||typeof r.sourceLocator!=="string"||!r.sourceLocator.trim()||r.reviewed!==true)throw new Error("Unreviewed or missing source locator at JSONL line "+(i+1));return r;});}
function plainText(s){
 // Dictionary input may contain inline formatting and malformed legacy HTML. No markup is rendered.
 // Actual source remains in upstream archive. Decode only known safe text entities.
 return String(s??"").replace(/<\s*(script|style)\b[^>]*>[\s\S]*?<\/\s*\1\s*>/gi,"").replace(/<\s*br\s*\/?\s*>|<\/\s*(p|div|li|blockquote)\s*>/gi,"\n").replace(/<[^>]*>/g,"").replace(/&(?:nbsp|amp|lt|gt|quot|apos|#39);/g,m=>({"&nbsp;":" ","&amp;":"&","&lt;":"<","&gt;":">","&quot;":'"',"&apos;":"'","&#39;":"'"}[m])).trim();
}
function convert(source,format,input){
 if(!ALLOWED.has(source))throw new Error("Unknown dictionary source");
 if(source==="wright1884"&&format!=="jsonl")throw new Error("Wright OCR requires reviewed, page-located JSONL");
 const read={csv:fromCSV,imp:fromIMP,jsonl:fromJSONL}[format];if(!read)throw new Error("Unsupported input format");
 const normalized=[];let rejected=0;for(const r of read(input)){const word=normalizeHeadword(r.word),definition=plainText(r.definition);if(!word||word.length>150||!definition||!r.sourceLocator){rejected++;continue;}normalized.push({word,source,definition,sourceLocator:r.sourceLocator});}
 normalized.sort((a,b)=>a.word.localeCompare(b.word,"en"));return {schemaVersion:1,source,entryCount:normalized.length,rejected,entries:normalized};
}
module.exports={convert,csvRows,fromCSV,fromIMP,fromJSONL,plainText};
if(typeof require==="function"&&require.main===module){const fs=require("node:fs");const [source,format,input,output]=process.argv.slice(2);if(!output){console.error("Usage: node tools/word-study-import.cjs SOURCE FORMAT INPUT OUTPUT");process.exit(2);}const data=convert(source,format,fs.readFileSync(input,"utf8"));if(!data.entryCount)throw new Error("No usable entries; refusing to write empty dictionary");fs.writeFileSync(output,JSON.stringify(data));console.log(JSON.stringify({source,entries:data.entryCount,rejected:data.rejected}));}
