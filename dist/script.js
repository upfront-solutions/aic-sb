const menu=document.querySelector('.menu-toggle'),nav=document.querySelector('#navigation');
function closeMenu(){menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Open menu');nav.classList.remove('open')}
menu.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')==='true';if(open)closeMenu();else{menu.setAttribute('aria-expanded','true');menu.setAttribute('aria-label','Close menu');nav.classList.add('open')}});
nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',closeMenu));
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});
document.querySelectorAll('[data-inquiry]').forEach(a=>a.addEventListener('click',()=>document.getElementById('type').value=a.dataset.inquiry));
document.getElementById('inquiry-form').addEventListener('submit',e=>{e.preventDefault();document.getElementById('form-status').textContent='Your inquiry is ready for preview. No information has been submitted.'});
document.getElementById('year').textContent=new Date().getFullYear();
