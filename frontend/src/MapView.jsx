import React from 'react';
import {MapContainer, TileLayer, CircleMarker, Popup, useMap} from 'react-leaflet';
import {Link} from 'react-router-dom';
import 'leaflet/dist/leaflet.css';
export function MapView({issues=[],compact=false}){
 return <MapContainer className={compact?'map-view compact':'map-view'} center={[28.58,77.23]} zoom={compact?9:10} scrollWheelZoom={!compact} zoomControl={!compact} dragging={!compact} attributionControl={true}>
  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'/>
  {issues.map(i=><CircleMarker key={i.id} center={[i.latitude,i.longitude]} radius={compact?7:10} pathOptions={{color:'#fff',weight:2,fillColor:i.status==='Resolved'?'#24a47b':i.severity==='Critical'?'#e45150':i.severity==='High'?'#ef913b':'#eab83c',fillOpacity:1}}>
   <Popup><strong>{i.title}</strong><br/>{i.locality}, {i.city}<br/>{i.id} · {i.severity} · {i.status}<br/>{i.demo&&<strong>DEMO DATA<br/></strong>}<Link to={'/issues/'+i.id}>View report →</Link></Popup>
  </CircleMarker>)}
 </MapContainer>
}
