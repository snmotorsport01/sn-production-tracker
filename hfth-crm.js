(() => {
 const root=document.querySelector('#hfthLeadDesk');if(!root)return;
 const stages={NEW:'รอติดต่อ',CONTACTED:'ติดต่อแล้ว',OFFERED:'เสนอราคา',RESERVED:'จองแล้ว',CLOSED:'ปิดรายการ',DO_NOT_CONTACT:'งดติดต่อ'};
 const test=window.snHfthPreview;
 const el=(tag,value)=>{const n=document.createElement(tag);if(value!=null)n.textContent=value;return n;};
 const x=el('details'), summary=el('summary','รายชื่อผู้สนใจสินค้า');x.append(summary);root.append(x);
 const old=document.querySelector('#crmPhase0Original');if(old) old.style.display='none';
 const tabs=el('div');tabs.style.cssText='display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px';
 const leadsTab=el('button','ผู้สนใจ');const buyersTab=el('button','ลูกค้าที่ซื้อแล้ว');
 for(const tab of [leadsTab,buyersTab]){tab.type='button';tabs.append(tab);}root.prepend(tabs);
 const buyers=el('section');buyers.hidden=true;root.append(buyers);
 const renderBuyers=async()=>{
  buyers.replaceChildren(el('p','กำลังโหลดใบขายและรายการรับประกัน…'));
  try{const d=await api('crmBuyerList');buyers.replaceChildren();
   if(!d.configured){buyers.append(el('p','ยังเชื่อม Finance หรือทะเบียนรับประกันไม่ได้ · ไม่แสดงรายชื่อจำลอง'));return;}
   if(!d.items.length){buyers.append(el('p','ยังไม่พบใบขายหรือรายการลงทะเบียนรับประกัน'));return;}
   for(const b of d.items)buyers.append(el('p',[b.product,b.vehicle,b.name,(b.source==='WARRANTY'?'รับประกัน':'Finance')+' #'+b.orderRef,(b.evidenceDate?(b.source==='WARRANTY'?'ลงทะเบียน ':'วันที่เอกสาร ')+String(b.evidenceDate).slice(0,10):'')].filter(Boolean).join(' · ')));
  }catch(e){buyers.replaceChildren(el('p',e.message));}
 };
 const tab=(mode)=>{const lead=mode==='lead';x.hidden=!lead;buyers.hidden=lead;leadsTab.setAttribute('aria-pressed',String(lead));buyersTab.setAttribute('aria-pressed',String(!lead));if(lead){x.open=true;reload();}else renderBuyers();};
 leadsTab.addEventListener('click',()=>tab('lead'));buyersTab.addEventListener('click',()=>tab('buyer'));
 const intro=el('p',test?'โหมดทดลอง · ใช้ข้อมูลสมมุติเท่านั้น ไม่ได้บันทึกลง ERP':'สำหรับทีม SN เท่านั้น · บันทึกเฉพาะผู้ที่อนุญาตให้ติดต่อเรื่องสินค้าที่เลือก ไม่รวมคนเล่นกิจกรรมแจกของ');
 x.append(intro);
 const notice=el('p');notice.setAttribute('role','status');x.append(notice);
 const form=el('form');form.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;align-items:end';
 const field=(label,n)=>{const l=el('label',label);l.append(el('br'),n);form.append(l);return n;};
 const sel=(pairs)=>{const n=el('select');for(const [key,value] of pairs){const o=el('option',value);o.value=key;n.append(o);}return n;};
 const inp=(max,required)=>{const i=el('input');i.maxLength=max;i.required=required;i.autocomplete='off';return i;};
 const prod=field('สินค้า',sel([['AURA','AURA'],['AXIS','AXIS']]));
 const name=field('ชื่อเรียก (ไม่บังคับ)',inp(80,false));
 const car=field('รุ่นรถ / ปี',inp(100,true));
 const type=field('ช่องทาง',sel([['LINE','LINE'],['PHONE','โทรศัพท์'],['EMAIL','อีเมล']]));
 const contact=field('ข้อมูลติดต่อ',inp(100,true));
 const consent=el('input');consent.type='checkbox';consent.required=true;
 const optin=el('label','ยืนยันว่าลูกค้าอนุญาตให้ SN ติดต่อเรื่องสินค้าที่เลือก ');optin.append(consent);form.append(optin);
 const send=el('button','บันทึกรายชื่อ');send.type='submit';form.append(send);x.append(form);
 const filter=sel([['','ทุกสินค้า'],['AURA','AURA'],['AXIS','AXIS']]);x.append(el('hr'),filter);
 const list=el('div');x.append(list);
 const api=async (action,body) => {
  if(test)return test(action,body);
  if(typeof window.snFetch!=='function'||typeof API_URL!=='string')throw Error('ไม่พบการเชื่อมต่อ ERP');
  const u=new URL(API_URL);
  const payload=body?{...body,action}:null;
  if(!payload){u.searchParams.set('api',action);if(action==='crmHfthList'&&filter.value)u.searchParams.set('product',filter.value);}
  let d;try{d=await (await window.snFetch(u.href,payload?{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(payload)}:undefined)).json();}
  catch(e){throw Error('เชื่อมต่อ CRM ไม่สำเร็จ');}
  if(!d||d.success!==true)throw Error(d?.code===401||d?.code===403?'ไม่มีสิทธิ์ใช้ CRM':d?.error||'CRM ยังไม่พร้อมใช้งาน');
  return d;
 };
 let ticket=0;
 const reload=async()=>{
  const seq=++ticket;list.replaceChildren(el('p','กำลังโหลด…'));
  try{const d=await api('crmHfthList');if(seq!==ticket)return;list.replaceChildren();
   if(!test){const banner=document.getElementById('crmBanner');if(banner)banner.hidden=true;}
   if(d.buyerSourceConnected===false)list.append(el('p','แหล่งลูกค้าจาก Finance และรับประกันยังไม่พร้อม'));
   const items=(d.items||[]).filter(i=>!filter.value||i.product===filter.value);
   if(!items.length){list.append(el('p','ยังไม่มีรายชื่อ'));return;}
   for(const lead of items){
    const card=el('article');card.style.cssText='padding:10px 0;border-bottom:1px solid #444';
    card.append(el('strong',[lead.product,lead.vehicle].filter(Boolean).join(' · ')),el('p',[lead.name,lead.contact,lead.heardFrom,stages[lead.status]||lead.status].filter(Boolean).join(' · ')));
    if(lead.status==='NEW'&&lead.nextContactAt){card.append(el('p','ติดต่อภายใน: '+new Date(lead.nextContactAt).toLocaleString('th-TH',{timeZone:'Asia/Bangkok'})));}
    if(lead.status!=='DO_NOT_CONTACT'){
     const stage=sel(Object.entries(stages));stage.value=lead.status;
     const save=el('button','อัปเดตสถานะ');save.type='button';card.append(stage,save);
     save.addEventListener('click',async()=>{if(stage.value===lead.status)return;
      if(stage.value==='DO_NOT_CONTACT'&&!window.confirm('ยืนยันงดติดต่อและล้างชื่อกับช่องทางติดต่อ?'))return;
      save.disabled=true;
      try{await api('crmHfthSave',{id:lead.id,version:lead.version,status:stage.value});notice.textContent='บันทึกสถานะแล้ว';await reload();}
      catch(e){notice.textContent=e.message;save.disabled=false;}
     });
    }
    list.append(card);
   }
  }catch(e){if(seq===ticket)list.replaceChildren(el('p',e.message));}
 };
 x.addEventListener('toggle',()=>{if(x.open)reload();});filter.addEventListener('change',reload);
 form.addEventListener('submit',async ev=>{ev.preventDefault();send.disabled=true;notice.textContent='';
  try{const chosen=prod.value;await api('crmHfthSave',{product:chosen,name:name.value,vehicle:car.value,contactType:type.value,contact:contact.value,consent:consent.checked});form.reset();prod.value=chosen;notice.textContent='บันทึกแล้ว';await reload();}
  catch(e){notice.textContent=e.message;}finally{send.disabled=false;}
 });
 tab('lead');
})();
