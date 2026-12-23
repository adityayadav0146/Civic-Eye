import React, {useEffect, useState} from 'react';
import {ArrowLeft, ArrowRight, Camera, Check, ClipboardCopy, Download, FileText, LocateFixed, Mail, MapPin, Send, Sparkles, Upload, X} from 'lucide-react';
import {api, useApi, Load, PageHeading} from './components';
import {cities, categories} from './pages';

const labels=['Photographs','AI analysis','Location','Details','Review'];
export default function Report(){
 const [step,setStep]=useState(0),[files,setFiles]=useState([]),[analysis,setAnalysis]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[locationMode,setLocationMode]=useState('manual'),[coords,setCoords]=useState(null),[letter,setLetter]=useState(''),[mode,setMode]=useState(''),[confirm,setConfirm]=useState(false),[recipient,setRecipient]=useState(''),[handoff,setHandoff]=useState(false);
 const [form,setForm]=useState({city:'Noida',locality:'',street:'',pin:'',category:'Other',severity:'Medium',description:'',name:'',email:'',mobile:'',authority:''});
 const authorities=useApi('/authorities'), config=useApi('/config');
 const authority=authorities.data?.find(a=>a.city===form.city);
 const change=(key,value)=>setForm(f=>({...f,[key]:value}));
 const [previews,setPreviews]=useState([]);
 const [lookup,setLookup]=useState('');
 useEffect(()=>{const urls=files.map(f=>URL.createObjectURL(f));setPreviews(urls);return()=>urls.forEach(u=>URL.revokeObjectURL(u))},[files]);
 function addFiles(list){const incoming=Array.from(list);if(incoming.some(f=>!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>8*1024*1024)){setError('Use JPG, PNG or WEBP images under 8 MB each.');return}
  if(files.length+incoming.length>4){setError('Add up to four photographs.');return}setFiles(f=>[...f,...incoming]);setError('')}
 async function analyze(){setBusy(true);setError('');try{const body=new FormData();files.forEach(f=>body.append('files',f));const a=await api('/analyze',{method:'POST',body});setAnalysis(a);setForm(f=>({...f,category:a.category,severity:a.severity,description:a.mode==='live'?a.description:''}));setStep(1)}catch(e){setError(e.message)}finally{setBusy(false)}}
 function currentLocation(){setError('');if(!navigator.geolocation){setError('Location is unavailable in this browser.');return}setBusy(true);navigator.geolocation.getCurrentPosition(async pos=>{const {latitude,longitude}=pos.coords;setCoords([latitude,longitude]);try{
  const r=await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`);if(!r.ok)throw Error();const j=await r.json();const a=j.address||{};const text=(a.city||a.town||a.county||'').toLowerCase();const city=text.includes('greater noida')?'Greater Noida':text.includes('noida')?'Noida':text.includes('ghaziabad')?'Ghaziabad':/gurugram|gurgaon/.test(text)?'Gurugram':text.includes('delhi')?'Delhi':form.city;
  setForm(f=>({...f,city,locality:a.suburb||a.neighbourhood||a.city_district||'',street:a.road||j.display_name||'',pin:a.postcode||'',authority:''}))
 }catch{setError('Address lookup failed. Enter the address manually.')}finally{setBusy(false)}},()=>{setBusy(false);setError('Location permission was denied or unavailable. Enter the address manually.')},{timeout:12000})}
 async function lookupLocation(){setBusy(true);setLookup('');setError('');try{
  const q=[form.street,form.locality,form.city,form.pin,'India'].filter(Boolean).join(', ');
  const r=await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q='+encodeURIComponent(q));
  if(!r.ok)throw Error();const results=await r.json();
  if(!results.length){setLookup('No matching location found. Check the address and try again.');return}
  setCoords([Number(results[0].lat),Number(results[0].lon)]);
  setLookup('Suggested match · '+results[0].display_name+' · Confirm the address and authority above.');
 }catch{setError('Location lookup is unavailable. You can continue with the manually entered address.')}finally{setBusy(false)}}
 function next(){setError('');if(step===1&&!form.category){setError('Confirm the issue category.');return}
  if(step===2&&(!form.locality.trim()||!form.street.trim()||!/^\d{6}$/.test(form.pin))){setError('Enter a locality, street or landmark, and a six-digit PIN code.');return}
  if(step===3&&!form.description.trim()){setError('Describe the issue before generating your complaint.');return}
  if(step===3){generate();return}setStep(s=>s+1)}
 async function generate(){setBusy(true);setError('');try{const a=await api('/letter',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({authority:form.authority||authority?.name||form.city,category:form.category,location:[form.street,form.locality,form.city,form.pin].join(', '),description:form.description,severity:form.severity,date:new Date().toISOString().slice(0,10),name:form.name,email:form.email,mobile:form.mobile,photos:files.length+' photograph(s), attached separately'})});setLetter(a.letter);setMode(a.mode);setStep(4)}catch(e){setError(e.message)}finally{setBusy(false)}}
 async function copy(){try{await navigator.clipboard.writeText(letter);setError('Complaint copied to clipboard.')}catch{setError('Copy unavailable. Select and copy the letter manually.')}}
 async function pdf(){const {jsPDF}=await import('jspdf');const doc=new jsPDF();const lines=doc.splitTextToSize(letter,175);let y=20;for(const line of lines){if(y>280){doc.addPage();y=20}doc.text(line,18,y);y+=6}doc.save('CivicEye-complaint.pdf')}
 function openMail(){if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)){setError('Enter a valid recipient email.');return}
  window.location.href='mailto:'+encodeURIComponent(recipient)+'?subject='+encodeURIComponent('Civic complaint: '+form.category)+'&body='+encodeURIComponent(letter);setConfirm(false);setHandoff(true);setError('')}
 const input=(key,label,placeholder='',type='text')=><label className="field">{label}<input type={type} value={form[key]} placeholder={placeholder} onChange={e=>change(key,e.target.value)}/></label>;
 return <main className="shell inner"><PageHeading eyebrow="CITIZEN REPORTING" title="Report an issue" description="Document a civic problem and prepare a complaint for the responsible authority."/>
  <div className="report-layout"><section className="surface report-card"><div className="stepper">{labels.map((l,i)=><div key={l} className={i===step?'current':i<step?'done':''}><span>{i<step?<Check size={15}/>:i+1}</span><small>{l}</small></div>)}</div>
   {step===0&&<><h2>Add photographs</h2><p className="muted">Upload up to four clear photos of the issue. Avoid faces and personal details.</p>
    <label className="upload-zone"><Upload size={26}/><strong>Choose photographs</strong><span>JPG, PNG or WEBP · up to 8 MB each</span><input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={e=>{addFiles(e.target.files);e.target.value=''}}/></label>
    <div className="previews">{previews.map((url,i)=><div key={url}><img src={url} alt={'Selected photograph '+(i+1)}/><button onClick={()=>setFiles(f=>f.filter((_,n)=>n!==i))} aria-label="Remove photograph"><X size={15}/></button></div>)}</div>
   </>}
   {step===1&&<><h2>Review issue analysis</h2><div className="notice"><Sparkles size={18}/>{analysis?.mode==='live'?'Gemini analysis · confidence '+Math.round(Number(analysis.confidence)*100)+'%':'Demo result · live AI analysis unavailable. '+(analysis?.ai_error||'Please classify the issue yourself.')}</div>
    <p>{analysis?.mode==='live'?analysis.description:'Confirm the category and priority using your own observations.'}</p>
    <div className="form-grid"><label className="field">Category<select value={form.category} onChange={e=>change('category',e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
    <label className="field">Severity<select value={form.severity} onChange={e=>change('severity',e.target.value)}>{['Low','Medium','High','Critical'].map(c=><option key={c}>{c}</option>)}</select></label></div>
    <p className="muted">Suggested department · {config.data?.departments[form.category]||'Civic Services Department'}</p></>}
   {step===2&&<><h2>Confirm the location</h2><div className="segmented"><button className={locationMode==='manual'?'selected':''} onClick={()=>setLocationMode('manual')}>Enter manually</button><button className={locationMode==='gps'?'selected':''} onClick={()=>{setLocationMode('gps');currentLocation()}}><LocateFixed size={16}/> Use current location</button></div>
    {coords&&<p className="muted">Coordinates obtained. Correct the address below if needed.</p>}
    <div className="form-grid"><label className="field">City<select value={form.city} onChange={e=>setForm(f=>({...f,city:e.target.value,authority:''}))}>{cities.map(c=><option key={c}>{c}</option>)}</select></label>
    {input('locality','Sector / locality','e.g. Sector 62')}{input('street','Street / landmark','Public landmark')}{input('pin','PIN code','Six digits')}</div>
    {locationMode==='manual'&&<button className="button secondary" disabled={busy||!form.locality||!form.street} onClick={lookupLocation}><MapPin size={16}/> Check location on OpenStreetMap</button>}
    {lookup&&<div className="notice">{lookup}</div>}
    <p className="muted">Current location uses OpenStreetMap Nominatim to look up the address. Confirm the city and jurisdiction.</p>
    <label className="field">Responsible authority<input value={form.authority||authority?.name||''} onChange={e=>change('authority',e.target.value)}/></label><p className="muted">This is a suggested authority. Edit it if another body is responsible.</p>
   </>}
   {step===3&&<><h2>Additional information</h2><p className="muted">Describe what you observed. Contact details are optional and used in the draft.</p>
    <label className="field">Issue description<textarea rows="5" value={form.description} onChange={e=>change('description',e.target.value)} placeholder="Describe the visible issue and its impact"/></label>
    <div className="form-grid">{input('name','Name (optional)','Your name')}{input('email','Email (optional)','you@example.com','email')}{input('mobile','Mobile (optional)','Phone number','tel')}</div>
    <div className="notice"><FileText size={18}/> Generating a letter may send the entered details to Gemini when configured.</div></>}
   {step===4&&<><h2>Your complaint is ready. Please review it before sending.</h2><p className="muted">{mode==='live'?'Generated with Gemini':'Template-generated draft'} · Edit any details below.</p>
    <textarea className="letter-box" value={letter} onChange={e=>setLetter(e.target.value)}/>
    <div className="review-actions"><button className="button secondary" onClick={copy}><ClipboardCopy size={16}/> Copy</button><button className="button secondary" onClick={pdf}><Download size={16}/> PDF</button><button className="button secondary" onClick={generate} disabled={busy}><Sparkles size={16}/> Regenerate</button><button className="button primary" onClick={()=>{setRecipient(authority?.email||'');setConfirm(true);setError('')}}><Send size={16}/> Send Email</button></div>
    {authority&&<p>For official submission, visit <a href={authority.portal||authority.website} target="_blank" rel="noreferrer" className="text-link">authority civic services</a>. Directory emails may be general helpdesks.</p>}
    {handoff&&<div className="notice">Email application requested. Delivery has not been confirmed.</div>}
   </>}
   {error&&<div className="notice" role="status">{error}</div>}
   {step<4&&<div className="form-nav">{step>0&&<button className="button secondary" onClick={()=>{setStep(s=>s-1);setError('')}}><ArrowLeft size={16}/> Back</button>}
    <button className="button primary" disabled={busy||(step===0&&!files.length)} onClick={step===0?analyze:next}>{busy?'Working…':step===0?'Analyze photographs':step===3?'Generate complaint':'Continue'} <ArrowRight size={16}/></button></div>}
  </section><aside className="surface report-aside"><div className="stat-icon blue"><Camera size={21}/></div><h3>Reporting guide</h3><p>Use a public landmark to describe the location. Review all AI suggestions and authority details before sharing.</p><div className="aside-rule"/><h3>Independent platform</h3><p>Official submissions are handled by the authority. This workspace prepares a draft and opens your email app after confirmation.</p></aside></div>
  {confirm&&<div className="modal-backdrop" onClick={()=>setConfirm(false)}><div className="modal" role="dialog" aria-modal="true" aria-label="Confirm email" onClick={e=>e.stopPropagation()}><h2>Confirm email handoff</h2><p>Review the recipient and message. Your email app will open for final sending.</p>
   <label className="field">Recipient<input type="email" value={recipient} onChange={e=>setRecipient(e.target.value)}/></label><label className="field">Message<textarea rows="7" value={letter} onChange={e=>setLetter(e.target.value)}/></label>
   {error&&<div className="error">{error}</div>}<div className="review-actions"><button className="button secondary" onClick={()=>setConfirm(false)}>Cancel</button><button className="button primary" onClick={openMail}><Mail size={16}/> Confirm and open email</button></div></div></div>}
 </main>
}
