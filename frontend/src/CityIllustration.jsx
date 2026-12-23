import React from 'react';

const project = (a,b,z=0) => [320+(a-b)*0.88, 47+(a+b)*0.43-z];
const points = p => p.map(v=>v.join(',')).join(' ');
function Box({a,b,w,d,h,colors}) {
  const p=(x,y,z=0)=>project(x,y,z);
  const roof=[p(a,b,h),p(a+w,b,h),p(a+w,b+d,h),p(a,b+d,h)];
  const left=[p(a,b+d,h),p(a+w,b+d,h),p(a+w,b+d),p(a,b+d)];
  const right=[p(a+w,b,h),p(a+w,b+d,h),p(a+w,b+d),p(a+w,b)];
  const windows=[];
  for(let z=6;z<h-3;z+=8) {
    for(let x=a+3;x<a+w-2;x+=6) windows.push(<polygon key={`l${x}${z}`} points={points([p(x,b+d,z),p(x+2.6,b+d,z),p(x+2.6,b+d,z+3),p(x,b+d,z+3)])} fill="#d7ebfa" opacity=".8"/>);
    for(let y=b+3;y<b+d-2;y+=6) windows.push(<polygon key={`r${y}${z}`} points={points([p(a+w,y,z),p(a+w,y+2.6,z),p(a+w,y+2.6,z+3),p(a+w,y,z+3)])} fill="#c8e1f4" opacity=".7"/>);
  }
  return <g><polygon points={points(left)} fill={colors[0]}/><polygon points={points(right)} fill={colors[1]}/><polygon points={points(roof)} fill={colors[2]} stroke="#eff8ff" strokeWidth="1.3"/>{windows}</g>;
}
const palettes=[['#70a7d3','#477fb3','#d2e8f8'],['#8bb5d7','#568dbd','#e4f1fb'],['#5d98c6','#3975a8','#bedff4'],['#a7c4df','#729dc3','#eaf5fc']];
const buildings=[
 [20,18,22,22,37,1],[55,14,19,21,58,0],[85,15,19,20,35,2],[117,18,22,22,49,0],[150,18,17,22,32,1],
 [16,54,22,23,46,2],[54,52,20,22,29,1],[89,51,19,24,65,0],[121,54,21,20,38,3],[154,53,22,22,48,2],
 [18,90,20,21,30,1],[52,88,22,23,50,0],[88,88,23,22,36,3],[123,90,19,20,53,2],[157,89,20,23,31,1],
 [17,125,23,22,39,0],[55,125,19,22,25,3],[91,124,20,24,43,2],[122,126,21,20,28,1],[156,126,20,21,39,0],
 [20,160,21,19,25,3],[55,159,20,21,34,2],[90,160,20,19,22,1],[123,158,20,22,32,0],[156,159,22,20,23,3]
].sort((a,b)=>(a[0]+a[1])-(b[0]+b[1]));
function Tree({a,b}) {
 const [x,y]=project(a,b);
 return <g><ellipse cx={x+3} cy={y+1} rx="8" ry="3" fill="#81b9bb" opacity=".45"/><path d={`M${x} ${y}v-10`} stroke="#568b8c" strokeWidth="2"/><ellipse cx={x} cy={y-13} rx="6" ry="9" fill="#65a9a2"/><ellipse cx={x-2} cy={y-16} rx="3" ry="5" fill="#85c2ae"/></g>;
}
export default function CityIllustration(){
 const pins=[[60,68,'#f37862'],[127,104,'#f1a438'],[91,169,'#1671c9']];
 return <svg className="city-art" viewBox="0 0 640 330" role="img" aria-label="Illustrated NCR city with civic issue markers">
  <defs><pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#8cb9da" strokeWidth=".7" opacity=".45"/></pattern><filter id="ground-shadow"><feGaussianBlur stdDeviation="9"/></filter></defs>
  <rect width="640" height="330" fill="url(#grid)"/>
  <ellipse cx="321" cy="255" rx="242" ry="34" fill="#669bc4" opacity=".22" filter="url(#ground-shadow)"/>
  <polygon points={points([project(0,0),project(192,0),project(192,192),project(0,192)])} fill="#b4d4e9" stroke="#91bcd9" strokeWidth="2"/>
  <polygon points={points([project(0,192),project(192,192),project(192,192,-6),project(0,192,-6)])} fill="#86b3d2"/>
  <polygon points={points([project(192,0),project(192,192),project(192,192,-6),project(192,0,-6)])} fill="#73a5ca"/>
  {[0,44,79,115,151,187].map(n=><g key={n} stroke="#e3f0f8" strokeWidth="5"><path d={`M${project(n,0)} L${project(n,192)}`}/><path d={`M${project(0,n)} L${project(192,n)}`}/></g>)}
  {buildings.map(([a,b,w,d,h,c],i)=><Box key={i} {...{a,b,w,d,h}} colors={palettes[c]}/>)}
  {[[4,30],[4,45],[8,78],[8,110],[8,145],[8,180],[42,180],[78,180],[114,180],[150,180],[185,180],[185,145],[185,108],[185,74],[185,40]].map(([a,b],i)=><Tree key={i} {...{a,b}}/>)}
  {pins.map(([a,b,c],i)=>{const [x,y]=project(a,b);return <g key={i} transform={`translate(${x} ${y-51})`}><ellipse cy="51" rx="10" ry="4" fill="#234e70" opacity=".25"/><path d="M0 46C-4 37-17 24-17 14a17 17 0 1 1 34 0C17 24 4 37 0 46Z" fill={c} stroke="white" strokeWidth="2.5"/><circle cy="14" r="5.5" fill="white"/></g>})}
 </svg>;
}
