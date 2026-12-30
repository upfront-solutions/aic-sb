'use strict';
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function confirmation(lead) {
  const first = lead.name.trim().split(/\s+/)[0];
  const greeting = 'Hi ' + first + ',';
  return {
    subject: 'Thank you for getting in touch | AIC-SB',
    text: greeting + '\n\nThank you for reaching out to AIC-SB. We have received your inquiry and will review what you shared. We will be in touch to discuss your goals and how AI can support your team.\n\nIf you have anything else to add, simply reply to this email.\n\nAIC-SB\nAI Consulting for Small Businesses\nhttps://aic-sb.com/',
    html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0;background:#EAF1FC;color:#132B49;font-family:Arial,sans-serif"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#EAF1FC"><tr><td align="center" style="padding:28px 12px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#fff"><tr><td style="padding:34px 35px 18px;border-top:5px solid #245CFF"><div style="font-family:Georgia,serif;font-size:64px;line-height:1;letter-spacing:-5px;color:#132B49">aic-sb<span style="color:#245CFF">.</span></div><p style="margin:8px 0 0;font-size:10px;letter-spacing:2px;font-weight:400;line-height:1.5">AI CONSULTING FOR SMALL BUSINESSES</p></td></tr><tr><td style="padding:28px 35px 38px"><h1 style="font-family:Georgia,serif;font-weight:400;font-size:34px;line-height:1.18;margin:0 0 26px">Thank you for getting in touch.</h1><p style="font-size:16px;line-height:1.65;margin:0 0 16px">${escape(greeting)}</p><p style="font-size:16px;line-height:1.65;margin:0 0 16px">We have received your inquiry and will review what you shared. We will be in touch to discuss your goals and how AI can support your team.</p><p style="font-size:16px;line-height:1.65;margin:0">If you have anything else to add, simply reply to this email.</p></td></tr><tr><td style="background:#132B49;padding:22px 35px;color:#fff;font-size:13px;line-height:1.6">AIC-SB<br><a href="https://aic-sb.com/" style="color:#D5E3FF;text-decoration:underline">aic-sb.com</a></td></tr></table></td></tr></table></body></html>`
  };
}
function notification(lead) {
  const fields=[['Name',lead.name],['Email',lead.email],['Business',lead.business || 'Not provided'],['Interest',lead.interest],['Message',lead.message]];
  return {subject:'New AIC-SB inquiry: '+lead.interest,text:fields.map(([k,v])=>k+': '+v).join('\n\n'),html:'<div style="font-family:Arial,sans-serif;color:#132B49"><h1>New AIC-SB inquiry</h1>'+fields.map(([k,v])=>'<p><strong>'+escape(k)+':</strong><br>'+escape(v).replace(/\n/g,'<br>')+'</p>').join('')+'</div>'};
}
module.exports={confirmation,notification};
