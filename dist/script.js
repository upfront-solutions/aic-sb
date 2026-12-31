const menu=document.querySelector('.menu-toggle'),nav=document.querySelector('#navigation');
function closeMenu(){menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Open menu');nav.classList.remove('open')}
menu.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')==='true';if(open)closeMenu();else{menu.setAttribute('aria-expanded','true');menu.setAttribute('aria-label','Close menu');nav.classList.add('open')}});
nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',closeMenu));
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});
document.querySelectorAll('[data-inquiry]').forEach(a=>a.addEventListener('click',()=>document.getElementById('type').value=a.dataset.inquiry));
const inquiryForm=document.getElementById('inquiry-form');
const inquiryStatus=document.getElementById('form-status');
let pendingId=null,lastPayload=null;
inquiryForm.addEventListener('submit',async e=>{
  e.preventDefault();
  const button=inquiryForm.querySelector('button[type="submit"]');
  if(button.disabled)return;
  const payload=Object.fromEntries(new FormData(inquiryForm));
  const serialized=JSON.stringify(payload);
  if(!pendingId||lastPayload!==serialized){pendingId=crypto.randomUUID();lastPayload=serialized;}
  button.disabled=true;inquiryStatus.textContent='Sending your inquiry...';
  try{
    const response=await fetch('/api/consultation',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,id:pendingId})});
    const result=await response.json();
    if(!response.ok||!result.ok)throw Error(result.error||'Please try again.');
    inquiryStatus.textContent=result.confirmationSent?'Thank you! Your inquiry has been received. Please check your email for confirmation.':'Thank you! Your inquiry has been received. We will be in touch.';
    inquiryForm.reset();pendingId=null;lastPayload=null;
  }catch(error){inquiryStatus.textContent=error.message||'We could not send your inquiry. Please try again.';}
  finally{button.disabled=false;}
});
document.getElementById('year').textContent=new Date().getFullYear();
