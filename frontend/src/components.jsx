import React, {useEffect, useState} from 'react';
import {Link, NavLink, useLocation} from 'react-router-dom';
import {Eye, MapPin, Plus, Menu, X, ArrowUpRight, Droplets, Trash2, Construction, Waves, Lamp, Building2, CircleAlert, ArrowRight, LoaderCircle} from 'lucide-react';

export function Logo(){return <Link to="/" className="brand" aria-label="CivicEye home"><svg width="39" height="44" viewBox="0 0 40 44" aria-hidden="true"><path d="M20 1.5C9.5 1.5 2.5 9.3 2.5 19c0 10.2 11.2 18.2 17.5 23.5 6.3-5.3 17.5-13.3 17.5-23.5C37.5 9.3 30.5 1.5 20 1.5Z" fill="#153d70"/><path d="M7.5 18.6c6.7-9.7 18.3-9.7 25 0-6.7 9.7-18.3 9.7-25 0Z" fill="#fff"/><circle cx="20" cy="18.6" r="5.4" fill="#1689ba"/><circle cx="20" cy="18.6" r="2.5" fill="#153d70"/></svg><span>Civic<span className="brand-eye">Eye</span></span></Link>}
export function Header(){
 const [open,setOpen]=useState(false);const location=useLocation();
 useEffect(()=>setOpen(false),[location]);
 const links=[['/','Home'],['/report','Report an Issue'],['/map','Live Map'],['/dashboard','Dashboard'],['/authorities','Authorities'],['/about','About']];
 return <header className="header"><div className="nav-wrap"><Logo/><nav className={open?'nav open':'nav'}>{links.map(([path,label])=><NavLink key={path} to={path} end={path==='/'}>{label}</NavLink>)}</nav><div className="nav-actions"><Link className="button primary nav-cta" to="/report"><Plus size={17}/> New report</Link><button className="menu-btn" onClick={()=>setOpen(!open)} aria-label="Toggle navigation">{open?<X/>:<Menu/>}</button></div></div></header>
}
export async function api(path,options={}){
 const response=await fetch('/api'+path,options);
 if(!response.ok){let detail;try{detail=(await response.json()).detail}catch{} throw new Error(typeof detail==='string'?detail:'Could not complete the request. Please try again.')}
 return response.json();
}
export function useApi(path){
 const [state,setState]=useState({data:null,error:'',loading:true});
 useEffect(()=>{let active=true;setState({data:null,error:'',loading:true});api(path).then(data=>active&&setState({data,error:'',loading:false})).catch(e=>active&&setState({data:null,error:e.message,loading:false}));return()=>{active=false}},[path]);
 return state;
}
export function Load({error,loading,children}){if(loading)return <div className="notice"><LoaderCircle className="spin" size={18}/> Loading civic data…</div>;if(error)return <div className="error">{error} Check that the backend is running.</div>;return children}
export const categoryIcons={'Water Leakage':Droplets,'Garbage':Trash2,'Road Damage':Construction,'Drainage':Waves,'Streetlight':Lamp,'Waterlogging':Waves,'Footpath':Construction,'Public Property':Building2,'Other':CircleAlert};
export function CategoryIcon({category,size=20}){const Icon=categoryIcons[category]||CircleAlert;return <Icon size={size} strokeWidth={1.8}/>}
export function Badge({value,type=''}){return <span className={'badge '+(type||value.toLowerCase().replaceAll(' ','-'))}><i/>{value}</span>}
export function Scene({category,large=false}){
 const water=['Water Leakage','Drainage','Waterlogging'].includes(category), garbage=category==='Garbage', lamp=category==='Streetlight';
 return <svg className={large?'scene large':'scene'} viewBox="0 0 160 100" role="img" aria-label={'Fictional illustration of '+category}>
  <rect width="160" height="100" fill="#dceaf0"/><path d="M0 52L160 46V100H0Z" fill="#b5c5cb"/>
  {[0,1,2,3,4].map((n)=><g key={n}><rect x={n*34-5} y={19+(n%3)*6} width="29" height="32" rx="1" fill={['#a7b8c3','#91aab9','#bdc9cd'][n%3]}/>{[0,1,2].map(r=><path key={r} d={`M${n*34} ${27+(n%3)*6+r*7}h19`} stroke="#e0e8ea" strokeWidth="3"/>)}</g>)}
  <path d="M0 75L160 63V100H0Z" fill="#81939a"/><path d="M0 72L160 60" stroke="#e2ddd0" strokeWidth="5"/>
  {water?<><path d="M24 85Q48 75 75 81T131 78L149 91Q97 100 38 94Z" fill="#659db7"/><path d="M54 86l30 -3m12 7 27 -4" stroke="#b8dce5" strokeWidth="2"/></>:garbage?<><rect x="56" y="45" width="23" height="30" rx="3" fill="#628579"/><path d="M51 75l8-12 12 4 12-3 13 12 14 6-38 4Z" fill="#79786b"/><circle cx="90" cy="75" r="6" fill="#b5a17c"/></>:lamp?<><path d="M80 76V24q0-8 9-8h15" stroke="#526773" strokeWidth="4" fill="none"/><path d="M98 16h14l-3 5H98Z" fill="#677a84"/></>:<><path d="M33 82l19-8 24 5 12-6 29 6-11 12-43 4Z" fill="#566b73"/><path d="M47 82l19 3 9-4 23 2" stroke="#a8b6bb" strokeWidth="2"/></>}
 </svg>
}
export function PageHeading({eyebrow,title,description,children}){return <div className="page-heading"><div><div className="eyebrow"><span className="eyedot"/>{eyebrow}</div><h1>{title}</h1>{description&&<p>{description}</p>}</div>{children}</div>}
export function Footer(){return <footer><div className="footer-inner"><Logo/><span>Independent civic reporting platform · NCR, India</span><Link to="/about">About CivicEye <ArrowUpRight size={14}/></Link></div></footer>}
export function Empty({children}){return <div className="empty">{children}</div>}
export function IssueRow({issue}){return <Link className="issue-row" to={'/issues/'+issue.id}><div className="issue-name"><Scene category={issue.category}/><div><strong>{issue.title}</strong><small>{issue.id} {issue.demo&&'· DEMO DATA'}</small></div></div><span className="row-location"><MapPin size={14}/>{issue.locality}, {issue.city}</span><Badge value={issue.severity}/><Badge value={issue.status}/><ArrowRight className="row-arrow" size={17}/></Link>}
