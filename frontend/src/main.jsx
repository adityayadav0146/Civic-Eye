import React from 'react';
import {createRoot} from 'react-dom/client';
import {BrowserRouter, Routes, Route, Navigate} from 'react-router-dom';
import {Header, Footer} from './components';
import {Home, Dashboard, LiveMap, Detail, Authorities, Analytics, About} from './pages';
import Report from './Report';
import './styles.css';
function App(){return <BrowserRouter><Header/><Routes>
 <Route path="/" element={<Home/>}/><Route path="/report" element={<Report/>}/>
 <Route path="/dashboard" element={<Dashboard/>}/><Route path="/map" element={<LiveMap/>}/>
 <Route path="/issues/:id" element={<Detail/>}/><Route path="/authorities" element={<Authorities/>}/>
 <Route path="/analytics" element={<Analytics/>}/><Route path="/about" element={<About/>}/>
 <Route path="*" element={<Navigate to="/" replace/>}/>
 </Routes><Footer/></BrowserRouter>}
createRoot(document.getElementById('root')).render(<App/>);
