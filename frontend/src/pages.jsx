import React, {useState} from 'react';
import {Link, useParams} from 'react-router-dom';
import {Activity, ArrowRight, ArrowUpRight, BarChart3, CheckCircle2, CircleAlert, ClipboardList, Clock3, FileText, LocateFixed, Map, MapPin, Navigation, ScanLine, Send, ShieldCheck, Sparkles, Camera, Building2, Search, Filter, Phone, Mail, Globe, CalendarDays, TrendingUp} from 'lucide-react';
import {useApi, Load, PageHeading, Badge, Scene, CategoryIcon, IssueRow, Empty, categoryIcons, api} from './components';
import {MapView} from './MapView';
import CityIllustration from './CityIllustration';
import {ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, LineChart, Line} from 'recharts';

const cities=['Noida','Greater Noida','Ghaziabad','Delhi','Gurugram'];
const categories=Object.keys(categoryIcons);
const steps=[[Camera,'Capture','Add a photo of the issue.'],[ScanLine,'Detect','Review AI-assisted classification.'],[LocateFixed,'Locate','Confirm the issue location.'],[Building2,'Connect','Find the suggested authority.'],[FileText,'Report','Review your complaint letter.'],[Activity,'Resolve','Follow status updates.']];
export function Home(){
 const stats=useApi('/analytics'), reports=useApi('/issues');
 const tiles=[['Total reports','total',ClipboardList,'blue'],['Resolved','resolved',CheckCircle2,'green'],['In progress','in_progress',Clock3,'orange'],['Critical issues','critical',CircleAlert,'red']];
 return <main className="shell home">
  <section className="hero"><div className="hero-copy"><div className="hero-kicker"><span/> NCR CIVIC NETWORK</div><h1>Your City Deserves Better.<br/><em>Make Every Issue Count.</em></h1><p>An AI-powered civic reporting platform that connects citizens with municipal authorities to identify, report and resolve infrastructure problems.</p>
   <div className="hero-actions"><Link to="/report" className="button primary"><MapPin size={18}/> Report an Issue <ArrowRight size={17}/></Link><Link to="/map" className="button secondary"><Map size={18}/> Explore Live Issues</Link></div>
  </div><div className="hero-visual"><div className="visual-label"><span className="live-dot"/> NCR CITY VIEW</div><CityIllustration/><div className="visual-caption"><Navigation size={14}/> National Capital Region</div></div></section>
  <section className="overview"><div className="section-heading"><div><div className="eyebrow"><span className="eyedot"/> NETWORK SNAPSHOT</div><h2>At a glance</h2></div><span className="live-label"><span className="live-dot"/> {reports.data?.every(i=>i.demo)?'Demo dataset':'Database overview'}</span></div>
   <Load {...stats}><div className="stat-grid">{tiles.map(([label,key,Icon,color])=><div className="stat-card" key={key}><div className={'stat-icon '+color}><Icon size={23} strokeWidth={1.8}/></div><div><span>{label}</span><strong>{stats.data?.[key]??0}</strong></div></div>)}</div></Load>
  </section>
  <section className="home-recent"><div className="recent-panel"><div className="panel-head"><div><div className="eyebrow"><span className="eyedot"/> PUBLIC FEED</div><h2>Recent reports</h2></div><Link className="text-link" to="/dashboard">View dashboard <ArrowRight size={16}/></Link></div>
   <Load {...reports}><div className="recent-list">{reports.data?.slice(0,5).map(i=><Link className="recent-item" key={i.id} to={'/issues/'+i.id}><Scene category={i.category}/><div className="recent-info"><strong>{i.title}</strong><span><MapPin size={13}/>{i.locality}, {i.city}</span></div><Badge value={i.status}/><ArrowUpRight size={16} className="muted"/></Link>)}</div></Load>
  </div><div className="map-panel"><div className="panel-head"><div><div className="eyebrow"><span className="eyedot"/> GEOGRAPHIC VIEW</div><h2>Live issue map</h2></div><Link to="/map" className="icon-link" aria-label="Open live map"><ArrowUpRight size={18}/></Link></div><Load {...reports}><MapView issues={reports.data||[]} compact/></Load><Link to="/map" className="map-bottom">Explore the map <ArrowRight size={16}/></Link></div></section>
  <section className="how-section"><div className="section-heading"><div><div className="eyebrow"><span className="eyedot"/> THE PROCESS</div><h2>How CivicEye works</h2></div></div><div className="steps-grid">{steps.map(([Icon,title,desc],idx)=><div className="step-card" key={title}><span className="step-number">0{idx+1}</span><Icon size={24}/><h3>{title}</h3><p>{desc}</p></div>)}</div></section>
  <section className="how-section"><div className="section-heading"><div><div className="eyebrow"><span className="eyedot"/> ISSUE COVERAGE</div><h2>Supported categories</h2></div></div><div className="category-list">{categories.map(c=><Link to={'/dashboard?category='+encodeURIComponent(c)} key={c}><CategoryIcon category={c} size={17}/>{c}</Link>)}</div></section>
 </main>
}
function Select({label,value,onChange,options,placeholder}){return <label className="field">{label}<select value={value} onChange={e=>onChange(e.target.value)}><option value="">{placeholder||'All'}</option>{options.map(o=><option key={o} value={o}>{o}</option>)}</select></label>}
export {Select,cities,categories};
export function Dashboard(){
 const initial=new URLSearchParams(window.location.search);
 const [filters,setFilters]=useState({city:'',category:initial.get('category')||'',severity:'',status:'',start:'',end:'',q:''});
 const query=new URLSearchParams(Object.entries(filters).filter(([,v])=>v)).toString();
 const reports=useApi('/issues'+(query?'?'+query:'')), stats=useApi('/analytics');
 const change=(k,v)=>setFilters(f=>({...f,[k]:v}));
 return <main className="shell inner"><PageHeading eyebrow="PUBLIC MONITORING" title="Civic dashboard" description="Explore reported infrastructure issues across the NCR." ><Link to="/analytics" className="button secondary"><BarChart3 size={17}/> View analytics</Link></PageHeading>
 <Load {...stats}><div className="stat-grid dashboard-stats">{[['Total reports','total',ClipboardList,'blue'],['Pending','pending',Clock3,'orange'],['In progress','in_progress',Activity,'blue'],['Resolved','resolved',CheckCircle2,'green'],['Critical','critical',CircleAlert,'red']].map(([label,k,Icon,color])=><div className="stat-card" key={k}><div className={'stat-icon '+color}><Icon size={21}/></div><div><span>{label}</span><strong>{stats.data?.[k]}</strong></div></div>)}</div></Load>
 <section className="surface"><div className="surface-title"><h2>Complaint register</h2><Link className="text-link" to="/map">Open map <ArrowRight size={16}/></Link></div>
 <div className="filters"><label className="field search-field">Search<div><Search size={16}/><input placeholder="ID, issue or locality" value={filters.q} onChange={e=>change('q',e.target.value)}/></div></label>
 <Select label="City" value={filters.city} onChange={v=>change('city',v)} options={cities}/><Select label="Category" value={filters.category} onChange={v=>change('category',v)} options={categories}/>
 <Select label="Severity" value={filters.severity} onChange={v=>change('severity',v)} options={['Low','Medium','High','Critical']}/>
 <Select label="Status" value={filters.status} onChange={v=>change('status',v)} options={['Reported','Submitted to Authority','Acknowledged','In Progress','Resolved','Rejected','Reopened']}/>
 <label className="field">From<input type="date" value={filters.start} onChange={e=>change('start',e.target.value)}/></label><label className="field">To<input type="date" value={filters.end} onChange={e=>change('end',e.target.value)}/></label>
 <button className="button secondary" onClick={()=>setFilters({city:'',category:'',severity:'',status:'',start:'',end:'',q:''})}>Clear filters</button></div>
 <Load {...reports}>{reports.data?.length?<div className="table-scroll"><table><thead><tr>{['Complaint ID','Issue category','Location','City','Date reported','Priority','Authority','Status'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{reports.data.map(i=><tr key={i.id}><td><Link className="text-link" to={'/issues/'+i.id}>{i.id}</Link><small>{i.demo&&'DEMO DATA'}</small></td><td>{i.category}</td><td>{i.locality}</td><td>{i.city}</td><td>{i.reported}</td><td><Badge value={i.severity}/></td><td>{i.authority}</td><td><Badge value={i.status}/></td></tr>)}</tbody></table></div>:<Empty>No reports match these filters.</Empty>}</Load></section></main>
}
export function LiveMap(){
 const [city,setCity]=useState(''),[category,setCategory]=useState('');
 const query=new URLSearchParams(Object.entries({city,category}).filter(([,v])=>v)).toString();
 const data=useApi('/issues'+(query?'?'+query:''));
 return <main className="shell inner"><PageHeading eyebrow="GEOGRAPHIC VIEW" title="Live issue map" description="Explore approximate report locations across the National Capital Region."/>
 <div className="surface"><div className="filters"><Select label="City" value={city} onChange={setCity} options={cities}/><Select label="Category" value={category} onChange={setCategory} options={categories}/></div>
 <Load {...data}><MapView issues={data.data||[]}/></Load><div className="legend">{[['#e45150','Critical'],['#ef913b','High'],['#eab83c','Medium / Low'],['#24a47b','Resolved']].map(([c,l])=><span key={l}><i style={{background:c}}/>{l}</span>)}</div></div>
 <div className="surface spaced"><h2>Area overview</h2><Load {...data}><div className="area-list">{cities.map(c=><div key={c}><span>{c}</span><strong>{data.data?.filter(i=>i.city===c).length||0} reports</strong></div>)}</div></Load></div></main>
}
export function Detail(){
 const {id}=useParams(), state=useApi('/issues/'+id), i=state.data;
 return <main className="shell inner"><Link className="text-link back-link" to="/dashboard">← Back to dashboard</Link><Load {...state}>{i&&<>
 <PageHeading eyebrow={i.id+(i.demo?' · DEMO DATA':'')} title={i.title} description={i.locality+', '+i.city}><Badge value={i.status}/></PageHeading>
 <div className="detail-grid"><section className="surface"><Scene category={i.category} large/><h2>Issue description</h2><p>{i.description}</p><div className="detail-facts"><span>Category <strong>{i.category}</strong></span><span>Priority <Badge value={i.severity}/></span><span>Authority <strong>{i.authority}</strong></span><span>Department <strong>{i.department}</strong></span><span>Reported <strong>{i.reported}</strong></span></div></section>
 <section className="surface"><h2>Location</h2><MapView issues={[i]} compact/><h2 className="spaced">Status timeline</h2><div className="timeline">{i.timeline.map((t,n)=><div key={n}><strong>{t.status}</strong><small>{t.date} · {t.note}</small></div>)}</div></section></div></>}</Load></main>
}
export function Authorities(){
 const state=useApi('/authorities');
 return <main className="shell inner"><PageHeading eyebrow="AUTHORITY DIRECTORY" title="Municipal Authorities" description="Contact information for NCR authorities. Verify the appropriate complaint channel before sending."/>
 <Load {...state}><div className="authority-grid">{state.data?.map(a=><article className="surface authority-card" key={a.city}><div className="stat-icon blue"><Building2 size={22}/></div><div className="eyebrow">{a.city}</div><h2>{a.name}</h2>
 <div className="contact-lines"><span><Phone size={16}/>{a.phone||'Not verified'}</span><span><Mail size={16}/>{a.email||'Not verified'} · {a.contact_type}</span>{a.address&&<span><MapPin size={16}/>{a.address}</span>}</div>
 <p className="muted">Source checked {a.verified||'— Not verified'}</p><div className="authority-actions"><a className="button secondary" href={a.portal||a.website} target="_blank" rel="noreferrer"><Globe size={16}/> Civic services <ArrowUpRight size={15}/></a><a className="text-link" href={a.source} target="_blank" rel="noreferrer">Source <ArrowUpRight size={14}/></a></div>
 <small>Website is the starting point for official complaint services. Contact emails may be for general enquiries.</small></article>)}</div></Load></main>
}
export function Analytics(){
 const state=useApi('/analytics');const [summary,setSummary]=useState(''),[busy,setBusy]=useState(false);
 const summarize=async()=>{setBusy(true);try{const r=await api('/summary',{method:'POST'});setSummary(r.summary)}catch(e){setSummary(e.message)}finally{setBusy(false)}};
 return <main className="shell inner"><PageHeading eyebrow="NETWORK INSIGHTS" title="Civic analytics" description="Database-derived trends and recurring issue locations."/>
 <Load {...state}>{state.data&&<><div className="stat-grid dashboard-stats">{[['Resolution rate',state.data.resolution_rate+'%'],['Average resolution',state.data.average_resolution_days==null?'—':state.data.average_resolution_days+' days'],['Top category',state.data.categories[0]?.name||'—']].map(([l,v])=><div className="stat-card" key={l}><div className="stat-icon blue"><TrendingUp size={21}/></div><div><span>{l}</span><strong className="stat-text">{v}</strong></div></div>)}</div>
 <div className="detail-grid"><section className="surface"><h2>Reports by city</h2><div className="chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={state.data.cities}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="name" fontSize={11}/><YAxis allowDecimals={false}/><Tooltip/><Bar dataKey="count" fill="#2678ba" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></div></section>
 <section className="surface"><h2>Monthly trend</h2><div className="chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={state.data.months}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="name" fontSize={11}/><YAxis allowDecimals={false}/><Tooltip/><Line dataKey="count" stroke="#168c86" strokeWidth={3}/></LineChart></ResponsiveContainer></div></section></div>
 <section className="surface spaced"><div className="surface-title"><h2>Recurring problems</h2><button className="button secondary" onClick={summarize} disabled={busy}><Sparkles size={16}/> {busy?'Summarizing…':'Summarize'}</button></div>
 {state.data.recurring.length?state.data.recurring.map(r=><p key={r.city+r.locality+r.category}>{r.locality}, {r.city} · {r.category} · {r.count} reports</p>):<Empty>No recurring category and locality combinations yet. At least two reports are required.</Empty>}{summary&&<div className="notice">{summary}</div>}</section></>}</Load></main>
}
export function About(){return <main className="shell inner"><PageHeading eyebrow="ABOUT THE PLATFORM" title="About CivicEye" description="See the Problem. Report the Issue. Improve Your City."/><section className="surface prose"><h2>Independent civic reporting</h2><p>CivicEye helps citizens document infrastructure problems, prepare complaints and explore public issue trends across the NCR.</p><p>Authority suggestions are indicative. Confirm the jurisdiction and use the authority’s official channel to submit a complaint. CivicEye is independent of government authorities.</p><p>Reports labelled DEMO DATA are fictional examples. AI results require citizen review.</p><Link className="button primary" to="/report">Prepare a report <ArrowRight size={16}/></Link></section></main>}
