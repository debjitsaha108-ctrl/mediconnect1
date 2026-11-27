const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const URL = require('url');
const ROOT = __dirname;
const DATA = path.join(ROOT, 'data');
const PORT = process.env.PORT || 3000;
const MIME = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml'};
function read(name) { return JSON.parse(fs.readFileSync(path.join(DATA,name),'utf8')); }
function write(name,data) { fs.writeFileSync(path.join(DATA,name), JSON.stringify(data,null,2)); }
function send(res,status,obj) { res.writeHead(status, {'Content-Type':'application/json; charset=utf-8','Access-Control-Allow-Origin':'*'}); res.end(JSON.stringify(obj)); }
function body(req) { return new Promise((resolve,reject)=>{let s='';req.on('data',c=>{s+=c;if(s.length>1e6) reject(new Error('Request too large'));});req.on('end',()=>{try{resolve(s?JSON.parse(s):{});}catch(e){reject(e);}});}); }
function distanceKm(a,b,c,d) { const R=6371, rad=x=>x*Math.PI/180; const x=rad(c-a),y=rad(d-b); const h=Math.sin(x/2)**2+Math.cos(rad(a))*Math.cos(rad(c))*Math.sin(y/2)**2; return 2*R*Math.asin(Math.sqrt(h)); }
const services = [
 {id:'doctor',name:'Doctor appointment',desc:'Book an in-person consultation',icon:'🩺',color:'blue'},
 {id:'hospital',name:'Hospital services',desc:'Find hospitals and facilities',icon:'🏥',color:'mint'},
 {id:'diagnostics',name:'Lab tests & scans',desc:'Book tests and diagnostics',icon:'🧪',color:'peach'},
 {id:'pharmacy',name:'Pharmacy',desc:'Request medicines from a pharmacy',icon:'💊',color:'lavender'},
 {id:'ambulance',name:'Ambulance',desc:'Request non-emergency transport',icon:'🚑',color:'pink'},
 {id:'homecare',name:'Home healthcare',desc:'Nursing and home sample collection',icon:'🏡',color:'mint'}
];
const server = http.createServer(async (req,res)=>{
 const parsed = URL.parse(req.url,true), pathname=parsed.pathname;
 if(req.method==='OPTIONS'){res.writeHead(204,{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET,POST,OPTIONS','Access-Control-Allow-Headers':'Content-Type'});return res.end();}
 if(pathname==='/api/health') return send(res,200,{ok:true,app:'MediConnect API',version:'1.0.0'});
 if(pathname==='/api/services') return send(res,200,{services});
 if(pathname==='/api/hospitals' && req.method==='GET'){
  let rows=read('hospitals.json'), q=(parsed.query.q||'').toLowerCase(), city=(parsed.query.city||'').toLowerCase(), service=parsed.query.service||'', specialty=(parsed.query.specialty||'').toLowerCase();
  rows=rows.filter(h=>(!q||[h.name,h.city,h.address,...h.specialties].join(' ').toLowerCase().includes(q))&&(!city||h.city.toLowerCase().includes(city)||h.pincode.includes(city))&&(!service||h.services.includes(service))&&(!specialty||h.specialties.some(s=>s.toLowerCase().includes(specialty))));
  const lat=Number(parsed.query.lat),lng=Number(parsed.query.lng),hasLoc=Number.isFinite(lat)&&Number.isFinite(lng)&&parsed.query.lat!==undefined&&parsed.query.lng!==undefined;
  if(hasLoc){rows=rows.map(h=>({...h,distanceKm:Number(distanceKm(lat,lng,h.lat,h.lng).toFixed(1))})).sort((a,b)=>a.distanceKm-b.distanceKm);}
  const radius=Number(parsed.query.radius||50); if(hasLoc&&radius>0) rows=rows.filter(h=>h.distanceKm<=radius);
  return send(res,200,{results:rows,total:rows.length,locationUsed:hasLoc});
 }
 if(pathname==='/api/bookings' && req.method==='POST'){
  try{
   const b=await body(req);
   const required=['patientName','phone','service','providerId','date','time'];
   const missing=required.filter(k=>!String(b[k]||'').trim());
   if(missing.length) return send(res,400,{error:'Please complete all required fields.',missing});
   if(!/^[6-9]\d{9}$/.test(String(b.phone).replace(/\s/g,''))) return send(res,400,{error:'Enter a valid 10-digit Indian mobile number.'});
   const all=read('bookings.json'), booking={id:'MC-'+crypto.randomBytes(4).toString('hex').toUpperCase(),...b,status:'Request received',createdAt:new Date().toISOString()};
   all.unshift(booking);write('bookings.json',all);return send(res,201,{booking});
  }catch(e){return send(res,400,{error:e.message});}
 }
 if(pathname==='/api/bookings' && req.method==='GET'){
  const phone=String(parsed.query.phone||''); if(!phone) return send(res,400,{error:'Phone number is required.'});
  const rows=read('bookings.json').filter(b=>b.phone===phone);return send(res,200,{results:rows});
 }
 if(pathname.startsWith('/api/')) return send(res,404,{error:'API route not found'});
 let file=pathname==='/'?path.join(ROOT,'public','index.html'):path.join(ROOT,'public',path.normalize(pathname).replace(/^(\.\.[/\\])+/,'')); 
 if(!file.startsWith(path.join(ROOT,'public'))) {res.writeHead(403);return res.end('Forbidden');}
 fs.readFile(file,(err,data)=>{if(err){res.writeHead(404,{'Content-Type':'text/plain'});return res.end('Not found');}res.writeHead(200,{'Content-Type':MIME[path.extname(file)]||'application/octet-stream'});res.end(data);});
});
server.listen(PORT,()=>console.log(`MediConnect running at http://localhost:${PORT}`));
