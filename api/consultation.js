'use strict';
const { createHmac } = require('node:crypto');
const { confirmation, notification } = require('../lib/email');
const emailPattern=/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const validId=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const allowedInterests=['Free consultation','Workshop request','Something else'];
function parseLead(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw Error('Invalid request');
  const value=(key,max,required=true)=>{const s=body[key];if(s===undefined&&!required)return '';if(typeof s!=='string'||s.length>max||(required&&!s.trim()))throw Error('Please check your form fields.');return s.trim();};
  const lead={id:value('id',36),name:value('name',100),email:value('email',254).toLowerCase(),business:value('business',150,false),interest:value('interest',40),message:value('message',3000)};
  if(!validId.test(lead.id)||!emailPattern.test(lead.email)||!allowedInterests.includes(lead.interest))throw Error('Please check your form fields.');
  return lead;
}
async function sheet(action, payload) {
  const response=await fetch(process.env.SHEETS_WEBHOOK_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,secret:process.env.SHEETS_WEBHOOK_SECRET,...payload}),signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error('Lead storage unavailable');
  const data=await response.json();
  if(!data.ok)throw Error(data.code==='RATE_LIMIT'?'RATE_LIMIT':'Lead storage unavailable');
  return data;
}
async function send(to,replyTo,email,key) {
  const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':key},body:JSON.stringify({from:process.env.RESEND_FROM,to:[to],reply_to:replyTo,...email}),signal:AbortSignal.timeout(8000)});
  if(!response.ok)throw Error('Email send failed');
  const data=await response.json(); if(!data.id)throw Error('Email send failed');
  return data.id;
}
module.exports=async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({ok:false,error:'Method not allowed.'});}
  if(req.headers.origin && !['https://aic-sb.com','https://www.aic-sb.com',process.env.VERCEL_URL?'https://'+process.env.VERCEL_URL:''].includes(req.headers.origin))return res.status(403).json({ok:false,error:'Request not allowed.'});
  if(!String(req.headers['content-type']||'').startsWith('application/json')||Number(req.headers['content-length']||0)>14000)return res.status(400).json({ok:false,error:'Invalid submission.'});
  let body=req.body;
  try{if(typeof body==='string')body=JSON.parse(body);}catch{return res.status(400).json({ok:false,error:'Invalid submission.'});}
  if(body?.website)return res.status(400).json({ok:false,error:'Invalid submission.'});
  let lead;try{lead=parseLead(body);}catch(e){return res.status(400).json({ok:false,error:e.message});}
  const required=['RESEND_API_KEY','RESEND_FROM','INQUIRY_NOTIFY_TO','SHEETS_WEBHOOK_URL','SHEETS_WEBHOOK_SECRET'];
  if(required.some(k=>!process.env[k]))return res.status(503).json({ok:false,error:'The form is temporarily unavailable. Please try again later.'});
  if(!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(process.env.SHEETS_WEBHOOK_URL))return res.status(503).json({ok:false,error:'The form is temporarily unavailable.'});
  const ip=String(req.headers['x-forwarded-for']||'unknown').split(',')[0].trim();
  const fingerprint=createHmac('sha256',process.env.SHEETS_WEBHOOK_SECRET).update(ip).digest('hex');
  let record;
  try{record=await sheet('store',{lead,fingerprint});}catch(e){return res.status(e.message==='RATE_LIMIT'?429:503).json({ok:false,error:e.message==='RATE_LIMIT'?'Please wait before submitting another inquiry.':'We could not save your inquiry. Please try again.'});}
  const status={confirmation:record.confirmation||'Pending',notification:record.notification||'Pending'};
  // Storage is authoritative: if email fails, preserve the inquiry and report that accurately.
  const tasks=[];
  if(status.confirmation!=='Sent')tasks.push(send(lead.email,process.env.RESEND_REPLY_TO||process.env.INQUIRY_NOTIFY_TO,confirmation(lead),lead.id+'/confirmation').then(()=>status.confirmation='Sent').catch(()=>status.confirmation='Failed'));
  if(status.notification!=='Sent')tasks.push(send(process.env.INQUIRY_NOTIFY_TO,lead.email,notification(lead),lead.id+'/notification').then(()=>status.notification='Sent').catch(()=>status.notification='Failed'));
  await Promise.all(tasks);
  try{await sheet('status',{id:lead.id,...status});}catch{console.error('Inquiry saved but status update failed');}
  return res.status(200).json({ok:true,confirmationSent:status.confirmation==='Sent'});
};
