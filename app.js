const $=s=>document.querySelector(s);
const state={lat:null,lng:null,city:'Ahmedabad, Gujarat',service:''};
const serviceData=[
 ['doctor','Doctor appointment','Book an in-person consultation','🩺','blue'],
 ['hospital','Hospital services','Find hospitals and facilities','🏥','mint'],
 ['diagnostics','Lab tests & scans','Book tests and diagnostics','🧪','peach'],
 ['pharmacy','Pharmacy','Request medicines from a pharmacy','💊','lavender'],
 ['ambulance','Ambulance','Request non-emergency transport','🚑','pink'],
 ['homecare','Home healthcare','Nursing and home sample collection','🏡','mint']
];
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2800);}
function renderServices(){
 $('#serviceGrid').innerHTML=serviceData.map(s=>`<article class="service-card" data-service="${s[0]}"><div class="service-icon ${s[4]}">${s[3]}</div><div><h3>${s[1]}</h3><p>${s[2]}</p></div><span class="service-arrow">→</span></article>`).join('');
 document.querySelectorAll('.service-card').forEach(el=>el.addEventListener('click',()=>{state.service=el.dataset.service;$('#serviceFilter').value=state.service;$('#providers').scrollIntoView({behavior:'smooth'});loadProviders();}));
}
function queryParams(){
 const p=new URLSearchParams();const q=$('#providerSearch').value.trim();if(q)p.set('q',q);
 if(state.service||$('#serviceFilter').value)p.set('service',state.service||$('#serviceFilter').value);
 if(state.lat!==null){p.set('lat',state.lat);p.set('lng',state.lng);p.set('radius',$('#radiusFilter').value);}
 return p.toString();
}
async function loadProviders(){
 const grid=$('#providerGrid');grid.innerHTML='<div class="loading">Finding healthcare providers…</div>';
 try{
  const r=await fetch('/api/hospitals?'+queryParams());const data=await r.json();
  $('#resultCount').textContent=`${data.total} sample ${data.total===1?'provider':'providers'}`;
  $('#providerSub').textContent=state.lat!==null?'Providers sorted by distance from your current location.':'Explore sample providers in Ahmedabad. Use your location to sort by distance.';
  if(!data.results.length){grid.innerHTML='<div class="empty">No matching providers found. Try a different search or wider radius.</div>';return;}
  grid.innerHTML=data.results.map(h=>`<article class="provider-card"><div class="provider-top"><div class="provider-avatar">${h.type==='Diagnostic Centre'?'🧪':h.type==='Clinic'?'🩺':'🏥'}</div><div><h3>${esc(h.name)}</h3><div class="kind">${esc(h.type)} · ${esc(h.city)}</div></div></div><div class="provider-meta"><span class="meta-chip">★ ${h.rating} (${h.reviews})</span><span class="meta-chip">${esc(h.hours)}</span>${h.distanceKm!==undefined?`<span class="meta-chip">${h.distanceKm} km away</span>`:''}</div><div class="specialty-list">${esc(h.specialties.join(' · '))}</div><div class="provider-bottom"><span class="verified">Demo listing · Not verified</span><button class="book-btn" data-id="${esc(h.id)}" data-name="${esc(h.name)}">Request booking →</button></div></article>`).join('');
  grid.querySelectorAll('.book-btn').forEach(b=>b.addEventListener('click',()=>openBooking(b.dataset.id,b.dataset.name,state.service||$('#serviceFilter').value||'doctor')));
 }catch(e){grid.innerHTML='<div class="empty">Could not load providers. Please check that the server is running.</div>';}
}
function openBooking(id,name,service){
 $('#providerId').value=id;$('#serviceType').value=service;$('#modalProvider').textContent=name;
 const s=serviceData.find(x=>x[0]===service);$('#modalTitle').textContent=`Request ${s?s[1].toLowerCase():'a booking'}`;
 $('#formMessage').textContent='';$('#bookingModal').classList.add('open');
}
function closeBooking(){$('#bookingModal').classList.remove('open');}
async function locate(){
 if(!navigator.geolocation){toast('Location is not supported by this browser.');return;}
 $('#locateBtn').textContent='Locating…';
 navigator.geolocation.getCurrentPosition(pos=>{
  state.lat=pos.coords.latitude;state.lng=pos.coords.longitude;state.city='Your current location';
  $('#locationLabel').textContent='Current location detected';$('#locateBtn').textContent='Location enabled';
  toast('Location detected. Showing nearby sample providers.');loadProviders();
 },err=>{$('#locateBtn').textContent='Use my location';toast(err.code===1?'Location permission denied. You can search by city or PIN code.':'Unable to detect location. Try again.');},{enableHighAccuracy:true,timeout:10000,maximumAge:60000});
}
$('#locateBtn').addEventListener('click',locate);
$('#searchBtn').addEventListener('click',()=>{$('#providerSearch').value=$('#searchInput').value;loadProviders();$('#providers').scrollIntoView({behavior:'smooth'});});
$('#searchInput').addEventListener('keydown',e=>{if(e.key==='Enter')$('#searchBtn').click();});
$('#providerSearch').addEventListener('input',()=>loadProviders());
$('#serviceFilter').addEventListener('change',()=>{state.service='';loadProviders();});
$('#radiusFilter').addEventListener('change',loadProviders);
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',closeBooking));
$('#bookingModal').addEventListener('click',e=>{if(e.target===$('#bookingModal'))closeBooking();});
$('#date').min=new Date().toISOString().slice(0,10);
$('#bookingForm').addEventListener('submit',async e=>{
 e.preventDefault();const payload={patientName:$('#patientName').value.trim(),phone:$('#phone').value.trim(),service:$('#serviceType').value,providerId:$('#providerId').value,date:$('#date').value,time:$('#time').value,notes:$('#notes').value.trim()};
 const msg=$('#formMessage');msg.textContent='Submitting request…';
 try{const r=await fetch('/api/bookings',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});const data=await r.json();if(!r.ok)throw new Error(data.error||'Booking failed');msg.innerHTML=`Request received. Your reference is <b>${esc(data.booking.id)}</b>. The provider must confirm availability separately.`;toast('Booking request submitted');$('#bookingForm').reset();$('#date').min=new Date().toISOString().slice(0,10);}
 catch(err){msg.textContent=err.message;}
});
$('#myBookings').addEventListener('click',async()=>{
 const phone=prompt('Enter the mobile number used for your booking:');if(!phone)return;
 try{const r=await fetch('/api/bookings?phone='+encodeURIComponent(phone));const d=await r.json();if(!r.ok)throw new Error(d.error);alert(d.results.length?d.results.map(b=>`${b.id} · ${b.service} · ${b.date} ${b.time} · ${b.status}`).join('\\n'):'No bookings found for this number.');}catch(e){toast(e.message);}
});
renderServices();loadProviders();
