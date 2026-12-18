import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { ferryChristmasArtworkBase64 } from './artwork';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const closesAt = Date.parse('2026-12-25T13:30:00+07:00');
const expiresAt = Date.parse('2026-12-25T19:00:00+07:00');
const digest = (value: string) => createHash('sha256').update(value).digest();
function invitationValid(invite: string) {
  const secrets = [process.env.PRIVATE_FERRY_INVITE_CODE, process.env.PRIVATE_FERRY_SHARE_CODE];
  return secrets.some(secret => typeof secret === 'string' && secret.length >= 24 && timingSafeEqual(digest(invite), digest(secret)));
}
function bookingEnabled() {
  return process.env.PRIVATE_FERRY_BOOKINGS_ENABLED === 'true' && (process.env.PRIVATE_FERRY_BACKEND_KEY?.length ?? 0) >= 32;
}
function reply(status: number, data: Record<string, unknown>) {
  return Response.json(data, { status, headers: {'Cache-Control':'private, no-store', 'X-Robots-Tag':'noindex, nofollow, noarchive', 'Referrer-Policy':'no-referrer', 'X-Content-Type-Options':'nosniff'} });
}
// No public form endpoint, no ticket tokens or member records returned to the browser.
export async function POST(request: Request, {params}: {params: Promise<{invite: string}>}) {
  const {invite} = await params;
  if (!invitationValid(invite) || Date.now() >= closesAt || !bookingEnabled()) return reply(404,{error:'Not found'});
  const origin=request.headers.get('origin');
  if (origin !== 'https://www.grandmajazz.com' && origin !== 'https://grandmajazz.com') return reply(403,{error:'Open the private invitation in Safari or Chrome, then try again.'});
  if (!request.headers.get('content-type')?.startsWith('application/json')) return reply(415,{error:'Invalid submission.'});
  let data: any;
  try {
    const raw=await request.text();
    if(raw.length>2048) return reply(400,{error:'Invalid submission.'});
    data=JSON.parse(raw);
  } catch {return reply(400,{error:'Invalid submission.'});}
  if (!data || typeof data.family!=='string' || typeof data.email!=='string' || typeof data.phone!=='string' || data.family.length>100 || data.email.length>160 || data.phone.length>35 || data.termsAccepted!==true || data.ageConfirmed!==true) return reply(400,{error:'Please complete all fields and confirmations.'});
  const phone = data.phone.replace(/[\s().-]/g, '');
  if (!/^\+?\d{6,15}$/.test(phone)) return reply(400,{error:'Enter a valid mobile number, including your country code if needed.'});
  try {
    const platform=(process.env.EVENTS_PLATFORM_ORIGIN || 'https://185-111-159-228.sslip.io').replace(/\/+$/,'');
    if (!platform.startsWith('https://')) return reply(503,{error:'Reservations are temporarily unavailable. Contact AC.'});
    const signal=AbortSignal.timeout(12000);
    const send=(family:string)=>fetch(platform+'/events/api/v1/private/ferry/register',{method:'POST',headers:{'Content-Type':'application/json','X-GJ-Ferry-Key':process.env.PRIVATE_FERRY_BACKEND_KEY!},body:JSON.stringify({family,email:data.email,phone:data.phone,termsAccepted:true,ageConfirmed:true}),cache:'no-store',redirect:'error',signal});
    let response=await send(data.family);
    let result=await response.json().catch(()=>null);
    // Older booking servers reject cosmetic spacing differences. Preserve the exact
    // submitted name first; retry only after the backend explicitly rejects identity
    // (its transaction has rolled back). Never retry a conflict, timeout or outage.
    const cleanedName=data.family.normalize('NFC').replace(/[\u00ad\u200b\u200e\u200f\u202a-\u202e\u2060\u2066-\u2069\ufeff]/g,'').replace(/\s+/g,' ').trim();
    if (response.status===400 && result?.error==='Use your exact active Family name and the email you joined with, or join the Family first.' && cleanedName && cleanedName!==data.family && !signal.aborted) {
      response=await send(cleanedName);
      result=await response.json().catch(()=>null);
    }
    if (response.status===201 && result?.ok===true) return reply(201,{ok:true,duplicate:result.duplicate===true});
    if ([400,409].includes(response.status) && typeof result?.error==='string') return reply(response.status,{error:result.error.slice(0,240)});
    if (response.status===429) return reply(429,{error:'Please wait a few minutes before trying again. If you still need help, contact AC.'});
  } catch {/* Never fall back to a second reservation after an uncertain response. */}
  return reply(503,{error:'We could not verify your reservation yet. Please retry using the same details or contact AC; do not make a payment until confirmed.'});
}

export async function GET(_request: Request, { params }: { params: Promise<{ invite: string }> }) {
  const { invite } = await params;
  const validInvite = invitationValid(invite);
  const headers = new Headers({
    'Cache-Control': 'private, no-store, max-age=0',
    'X-Robots-Tag': 'noindex, nofollow, noarchive',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
  });
  const now = Date.now();
  if (!validInvite || now >= expiresAt) {
    return new Response('Not found', { status: 404, headers });
  }
  if (new URL(_request.url).searchParams.get('art') === '1') {
    headers.set('Content-Type', 'image/jpeg');
    return new Response(new Uint8Array(Buffer.from(ferryChristmasArtworkBase64, 'base64')), { headers });
  }
  const nonce = randomBytes(16).toString('base64');
  headers.set('Content-Type', 'text/html; charset=utf-8');
  headers.set('Content-Security-Policy', "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; script-src 'nonce-" + nonce + "'; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'");
  const direct = bookingEnabled();
  const bankAccount = process.env.PRIVATE_FERRY_SCB_ACCOUNT || '';
  const promptPay = process.env.PRIVATE_FERRY_PROMPTPAY_PHONE || '';
  let monzoLink = '';
  try {
    const url = new URL(process.env.PRIVATE_FERRY_MONZO_PAYMENT_URL || '');
    if (url.protocol === 'https:' && url.hostname === 'monzo.me' && !url.username && !url.password && url.pathname.endsWith('/45.28')) {
      monzoLink = url.href.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
    }
  } catch { /* Do not show an unconfigured payment link. */ }
  const booking = now < closesAt ? `
  <section><h2>Request your seat</h2><p>Every guest must register separately using their existing Family name, even if AC has already agreed to their seat. This gives us an accurate guest list of ten places.</p>
  <form id="booking">
    <label for="family">Your Family name</label><input id="family" name="family" required maxlength="100" autocomplete="nickname" placeholder="e.g. Sister Sena" aria-describedby="family-hint"><p id="family-hint" class="small">Enter the full name exactly as it appears on your Family brick, including the title. Do not join again if you already have a brick.</p>
    <label for="email">Email used to join the Family</label><input id="email" name="email" type="email" required maxlength="160" autocomplete="email">
    <label for="phone">Your WhatsApp / mobile number</label><input id="phone" name="phone" type="tel" required minlength="7" maxlength="35" autocomplete="tel" placeholder="Include your country code"><p class="small">Not yet in the Family? <a href="/family/" target="_blank" rel="noopener noreferrer">Join the Family</a>, then return to this private invitation and reserve your seat. Each guest must use their own Family brick and email.</p>
    ${direct ? '<label class="check"><input name="ageConfirmed" type="checkbox" required> I confirm I am an adult and meet the event age requirement.</label><label class="check"><input name="termsAccepted" type="checkbox" required> I agree to the individual reservation and payment terms and to use of my details for this event only.</label>' : ''}
    <button type="submit">${direct ? 'Reserve my seat' : 'Send my reservation'}</button>
    <p id="booking-message" class="small" role="status" aria-live="polite">${direct ? 'Your Family identity must match the email you joined with. After a successful reservation, your personal Family brick and trip details will be queued for email delivery.' : 'This opens your completed reservation in WhatsApp. Press Send to register your details with AC. Each guest needs their own Family name and email. AC will confirm your place personally.'}</p>
  <p class="small">Need help reserving? <a href="https://wa.me/66948605652" target="_blank" rel="noopener noreferrer">Message AC privately</a>. If you opened this invitation inside Instagram, try opening it in Safari or Chrome. A message is not an automatic reservation.</p></form><noscript><p>JavaScript is required to prepare a request. Contact <a href="https://wa.me/66948605652" rel="noreferrer">AC on WhatsApp</a> with your Family name, email and mobile number.</p></noscript></section>
  ${direct ? `  <script nonce="${nonce}">document.getElementById('booking').addEventListener('submit',async function(e){e.preventDefault();const f=e.currentTarget;const status=document.getElementById('booking-message');const button=f.querySelector('button');button.disabled=true;status.textContent='Checking your Family reservation…';try{const r=await fetch(location.pathname,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({family:f.elements.family.value.trim(),email:f.elements.email.value.trim(),phone:f.elements.phone.value.trim(),ageConfirmed:f.elements.ageConfirmed.checked,termsAccepted:f.elements.termsAccepted.checked})});const result=await r.json();if(r.ok&&result.ok){status.textContent=result.duplicate?'Your seat is already reserved. No additional booking has been made.':'Your seat is reserved. Your Family brick confirmation has been queued for email delivery.';button.textContent='Seat reserved';return;}status.textContent=result.error||'Unable to verify your seat. Please contact AC.';}catch{status.textContent='Connection interrupted. Retry with the same details or contact AC.';}button.disabled=false;});</script>` : `  <script nonce="${nonce}">document.getElementById('booking').addEventListener('submit',function(e){e.preventDefault();const f=e.currentTarget;const family=f.elements.family.value.trim();const email=f.elements.email.value.trim();const phone=f.elements.phone.value.trim();if(!family||!email||!phone){f.elements.family.focus();return;}const message=['Ferry Christmas — seat request','Family name: '+family,'Family email: '+email,'Mobile: '+phone,'1 guest · ฿2,000','Please register my seat and confirm payment arrangements.'].join('\\n');window.location.assign('https://wa.me/66948605652?text='+encodeURIComponent(message));});</script>`}` : '<section><h2>Bookings are closed</h2><p>See you on the water.</p></section>';
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive"><title>Ferry Christmas · A personal invitation from Sister Joy &amp; Brother Ac</title><style>
  *{box-sizing:border-box}body{margin:0;background:#101010;color:#F5F1E6;font:16px/1.65 system-ui,sans-serif}main{max-width:680px;margin:auto;padding:24px 20px 56px}header{text-align:center;padding:22px 0}h1,h2{font-family:Georgia,serif;font-weight:400;line-height:1.1}h1{font-size:clamp(2.8rem,9vw,4.6rem);margin:.35em 0;color:#F5F1E6}h2{font-size:2rem;margin:0 0 14px}.accent,.eyebrow,a{color:#B49B73}.eyebrow{letter-spacing:.18em;text-transform:uppercase;font-size:.72rem}.tagline{font:italic 1.35rem Georgia,serif;margin:0 0 20px}.invitation-art{display:block;width:100%;max-width:460px;height:auto;margin:0 auto 24px;border-radius:10px}.hero,.gallery{display:block;width:100%;height:auto;border-radius:10px}.hero{aspect-ratio:16/10;object-fit:cover;margin:28px auto 8px;max-width:560px}.gallery{aspect-ratio:16/10;object-fit:cover;margin:32px auto 8px;max-width:560px}section{padding:36px 0;border-bottom:1px solid #454239}dl{display:grid;grid-template-columns:1fr 2fr;gap:12px 20px}dt{color:#b9b1a4}dd{margin:0}p{margin:12px 0}.price{font-size:1.6rem;color:#B49B73}.small{font-size:.87rem;color:#c3baaa}label{display:block;margin-top:16px;font-weight:600}input{width:100%;background:#25241f;border:1px solid #6b6254;color:#fff;border-radius:8px;padding:14px;font:inherit}button{width:100%;margin:12px 0 0;padding:16px;background:#B49B73;color:#101010;border:0;border-radius:8px;font:600 1rem system-ui;cursor:pointer}button:hover{background:#F5F1E6}button:disabled{opacity:.6;cursor:default}.check{display:flex;gap:12px;align-items:flex-start;font-weight:400}.check input{width:auto;margin-top:6px;accent-color:#B49B73}.payment-option{padding:16px 0;border-top:1px solid #454239}.payment-option h3{font-weight:500;color:#B49B73;font-size:1.15rem;margin:0 0 8px}.payment-button{display:block;text-align:center;margin:14px 0;padding:14px;background:#B49B73;color:#101010;border-radius:8px;font-weight:600;text-decoration:none}.payment-button:hover{background:#F5F1E6}a:hover{text-decoration:none}:focus-visible{outline:2px solid #F5F1E6;outline-offset:4px}footer{text-align:center;padding-top:24px}.notice{border:1px solid #65553d;border-radius:8px;padding:12px 16px;color:#B49B73}
  </style></head><body><main><header><div class="eyebrow">A personal invitation from Sister Joy &amp; Brother Ac</div><h1>Ferry <span class="accent">Christmas</span></h1><p class="tagline">Same Family. Different tide.</p></header>
  <img class="invitation-art" src="?art=1" width="1122" height="1402" alt="Ferry Christmas — Same Family. Different Tide.">
  
  <section><p class="notice">Private event · Invitation only · Family members</p><h2>Christmas on the water.</h2><p>A beach stop, a swim, a custom Christmas playlist, a little flower power, a little quiz on the water and, most importantly, a small selection of our Family. AC and Joy will be joining as guests.</p><img class="hero" loading="lazy" src="/events/uploads/0a4773cf57ad0bc4875e085542c205e9.webp" alt="Happy Dugong boat from above"></section><section><h2>The details.</h2><dl><dt>Date</dt><dd>Friday, 25 December 2026</dd><dt>Meet</dt><dd>1:30 pm</dd><dt>Depart</dt><dd>2 pm</dd><dt>Return</dt><dd>7 pm</dd><dt>Meeting point</dt><dd><a href="https://www.google.com/maps/search/?api=1&amp;query=Klong+Mudong+Pier%2C+Phuket" target="_blank" rel="noopener noreferrer">Klong Mudong Pier, Phuket</a></dd><dt>Boat</dt><dd><a href="https://www.instagram.com/happydugongboat/" target="_blank" rel="noopener noreferrer">Happy Dugong</a> · crew &amp; onboard bathroom</dd><dt>Capacity</dt><dd>10 guest seats total</dd></dl><p class="price">฿2,000 per person</p><p>Includes the cruise and food only. Register your seat below before making a payment. Even if AC has already confirmed your seat verbally, please complete the form.</p></section>
  ${booking}<section id="payment"><h2>Payment.</h2><p>Once your reservation is confirmed, choose one of the following payment methods. The amount is ฿2,000 per guest, or £45.28 via Monzo.</p><div class="payment-option"><h3>Cash · ฿2,000</h3><p>Pay Brother Ac personally.</p></div><div class="payment-option"><h3>Monzo · £45.28</h3><p>Pay online with the exact amount and Ferry Christmas reference pre-filled.</p>${monzoLink ? `<a class="payment-button" href="${monzoLink}" target="_blank" rel="noopener noreferrer">Pay with Monzo · £45.28</a>` : `<p class="small">Contact Brother Ac for the verified Monzo payment link.</p>`}</div><div class="payment-option"><h3>SCB bank transfer · ฿2,000</h3><dl><dt>Bank</dt><dd>SCB</dd><dt>Account</dt><dd>${/^\d[\d-]{7,16}$/.test(bankAccount) ? bankAccount : "Request from Brother Ac"}</dd></dl>${/^\d{10}$/.test(promptPay) ? `<p class="small"><strong>PromptPay: ${promptPay}</strong> — not yet verified. Do not transfer to this number until Brother Ac confirms the displayed recipient and linked account. Use the SCB account instead if unsure.</p>` : ""}</div><p class="small">Please verify the recipient before transferring and send your receipt privately to Brother Ac along with your Family name. A reservation is not payment confirmation.</p><img class="gallery" loading="lazy" src="/events/uploads/e4acc1dd49b936abd98c2f4d2cfa5d62.webp" alt="Happy Dugong boat by the beach"></section><footer class="small">Please keep this invitation within the invited Family. See you on the water.</footer></main></body></html>`, { headers });
}
