/*
 * Bind to a new private Google Sheet. Run initializeLeadSheet once,
 * then deploy as a web app executing as you, accessible to Anyone.
 * The shared secret authenticates server requests. Never share it publicly.
 */
const HEADERS=['Inquiry ID','Received at (UTC)','Name','Email','Business','Interest','Message','Lead status','Confirmation email','Owner notification','Follow-up date','Notes'];
const TAB='Inquiries';
function initializeLeadSheet(){
  const ss=SpreadsheetApp.getActiveSpreadsheet();
  if(!ss)throw new Error('Open the Apps Script editor from the lead spreadsheet.');
  const props=PropertiesService.getScriptProperties();
  props.setProperty('LEAD_SHEET_ID',ss.getId());
  if(!props.getProperty('SHEETS_WEBHOOK_SECRET'))props.setProperty('SHEETS_WEBHOOK_SECRET',Utilities.getUuid().replace(/-/g,'')+Utilities.getUuid().replace(/-/g,''));
  const tab=ss.getSheetByName(TAB)||ss.insertSheet(TAB);
  if(tab.getLastRow()===0){
    tab.getRange(1,1,1,HEADERS.length).setValues([HEADERS]).setBackground('#132B49').setFontColor('#FFFFFF').setFontWeight('bold');
    tab.setFrozenRows(1);
    tab.setColumnWidths(1,HEADERS.length,150);
    tab.setColumnWidth(7,350);
    tab.setColumnWidth(12,300);
    tab.getRange('G:G').setWrap(true);
    tab.getRange('L:L').setWrap(true);
  } else if(tab.getRange(1,1,1,HEADERS.length).getValues()[0].join('|')!==HEADERS.join('|')){
    throw new Error('Inquiries tab has different headers. Use a new tab or spreadsheet.');
  }
}
function json(value){return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);}
function safeCell(value){const s=String(value||'');return /^[\s]*[=+\-@]/.test(s)?"'"+s:s;}
function safeEqual(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;}
function doPost(e){
  let lock;let acquired=false;
  try{
    if(!e||!e.postData||e.postData.contents.length>16000)return json({ok:false,code:'INVALID'});
    const body=JSON.parse(e.postData.contents);
    const props=PropertiesService.getScriptProperties();
    const secret=props.getProperty('SHEETS_WEBHOOK_SECRET');
    if(!secret||!safeEqual(body.secret,secret))return json({ok:false,code:'UNAUTHORIZED'});
    const tab=SpreadsheetApp.openById(props.getProperty('LEAD_SHEET_ID')).getSheetByName(TAB);
    if(!tab)return json({ok:false,code:'NOT_CONFIGURED'});
    const id=body.action==='store'?body.lead?.id:body.id;
    if(typeof id!=='string'||!/^[0-9a-f-]{36}$/i.test(id))return json({ok:false,code:'INVALID'});
    lock=LockService.getScriptLock();acquired=lock.tryLock(6000);
    if(!acquired)return json({ok:false,code:'BUSY'});
    const last=tab.getLastRow();
    const match=last>1?tab.getRange(2,1,last-1,1).createTextFinder(id).matchEntireCell(true).findNext():null;
    if(body.action==='status'){
      if(!match)return json({ok:false,code:'NOT_FOUND'});
      const statuses=['Pending','Sent','Failed'];
      if(!statuses.includes(body.confirmation)||!statuses.includes(body.notification))return json({ok:false,code:'INVALID'});
      const old=tab.getRange(match.getRow(),9,1,2).getValues()[0];
      tab.getRange(match.getRow(),9,1,2).setValues([[old[0]==='Sent'?'Sent':body.confirmation,old[1]==='Sent'?'Sent':body.notification]]);
      SpreadsheetApp.flush();return json({ok:true});
    }
    if(body.action!=='store'||!body.lead)return json({ok:false,code:'INVALID'});
    const l=body.lead;
    if(!['Free consultation','Workshop request','Something else'].includes(l.interest)||typeof l.name!=='string'||l.name.length>100||typeof l.email!=='string'||l.email.length>254||typeof l.business!=='string'||l.business.length>150||typeof l.message!=='string'||l.message.length>3000)return json({ok:false,code:'INVALID'});
    if(match){
      const row=tab.getRange(match.getRow(),1,1,10).getValues()[0];
      if(String(row[3]).toLowerCase()!==l.email.toLowerCase())return json({ok:false,code:'INVALID'});
      return json({ok:true,confirmation:row[8],notification:row[9]});
    }
    // Rate limits are enforced against stored rows, with an additional best-effort IP fingerprint cache.
    const rows=last>1?tab.getRange(2,2,last-1,3).getValues():[];
    const cutoff=Date.now()-86400000;
    const today=rows.filter(r=>new Date(r[0]).getTime()>cutoff);
    const cache=CacheService.getScriptCache();
    const fingerprint=String(body.fingerprint||'').slice(0,64);
    const ipKey='lead:'+fingerprint;const count=Number(cache.get(ipKey)||0);
    if(today.length>=50||today.filter(r=>String(r[2]).toLowerCase()===l.email.toLowerCase()).length>=3||count>=5)return json({ok:false,code:'RATE_LIMIT'});
    tab.appendRow([id,new Date().toISOString(),safeCell(l.name),safeCell(l.email),safeCell(l.business),safeCell(l.interest),safeCell(l.message),'New','Pending','Pending','','']);
    if(fingerprint)cache.put(ipKey,String(count+1),3600);
    SpreadsheetApp.flush();return json({ok:true,confirmation:'Pending',notification:'Pending'});
  }catch(err){return json({ok:false,code:'ERROR'});}
  finally{if(acquired)lock.releaseLock();}
}
