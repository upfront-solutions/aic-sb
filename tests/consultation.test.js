'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const handler=require('../api/consultation');
const {confirmation}=require('../lib/email');
const env={RESEND_API_KEY:'test-key',RESEND_FROM:'AIC-SB <hello@aic-sb.com>',INQUIRY_NOTIFY_TO:'owner@example.test',SHEETS_WEBHOOK_URL:'https://script.google.com/macros/s/test/exec',SHEETS_WEBHOOK_SECRET:'fake-test-secret'};
Object.assign(process.env,env);
const data={id:'a1234567-1234-1234-1234-123456789abc',name:'Test User',email:'test@example.test',business:'Example Business',interest:'Free consultation',message:'Test inquiry'};
function req(body=data){return {method:'POST',headers:{origin:'https://aic-sb.com','content-type':'application/json','x-forwarded-for':'192.0.2.1'},body};}
function res(){return {headers:{},setHeader(k,v){this.headers[k]=v;},status(code){this.code=code;return this;},json(value){this.value=value;return this;}};}
test('confirmation escapes user input and contains correct brand',()=>{const email=confirmation({...data,name:'<script>'});assert.ok(email.html.includes('&lt;script&gt;'));assert.ok(!email.html.includes('<script>'));assert.ok(email.html.includes('#245CFF'));});
test('invalid email does not call external services',async()=>{global.fetch=()=>{throw Error('Unexpected fetch')};const r=res();await handler(req({...data,email:'invalid'}),r);assert.equal(r.code,400);});
test('missing configuration fails safely',async()=>{delete process.env.RESEND_API_KEY;const r=res();await handler(req(),r);assert.equal(r.code,503);process.env.RESEND_API_KEY=env.RESEND_API_KEY;});
test('saves inquiry before email, sends both and stores status',async()=>{const calls=[];global.fetch=async(url,opt)=>{const body=JSON.parse(opt.body);calls.push({url,body});return {ok:true,json:async()=>url.includes('resend')?{id:'email-id'}:{ok:true}}};const r=res();await handler(req(),r);assert.equal(r.code,200);assert.deepEqual(r.value,{ok:true,confirmationSent:true});assert.equal(calls[0].body.action,'store');assert.equal(calls.filter(c=>c.url.includes('resend')).length,2);assert.equal(calls.at(-1).body.confirmation,'Sent');});
test('email failure still confirms stored lead accurately',async()=>{global.fetch=async(url)=>url.includes('resend')?{ok:false}:{ok:true,json:async()=>({ok:true})};const r=res();await handler(req(),r);assert.equal(r.code,200);assert.equal(r.value.confirmationSent,false);});
test('storage failure does not send emails',async()=>{let calls=0;global.fetch=async()=>{calls++;return {ok:false}};const r=res();await handler(req(),r);assert.equal(r.code,503);assert.equal(calls,1);});
test('rate limit does not send emails',async()=>{global.fetch=async()=>({ok:true,json:async()=>({ok:false,code:'RATE_LIMIT'})});const r=res();await handler(req(),r);assert.equal(r.code,429);});
