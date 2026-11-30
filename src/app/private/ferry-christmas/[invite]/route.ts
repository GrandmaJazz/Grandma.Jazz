import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { ferryChristmasArtworkBase64 } from './artwork';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const closesAt = Date.parse('2026-12-25T13:30:00+07:00');
const expiresAt = Date.parse('2026-12-25T19:00:00+07:00');
const digest = (value: string) => createHash('sha256').update(value).digest();

export async function GET(_request: Request, { params }: { params: Promise<{ invite: string }> }) {
  const { invite } = await params;
  const secrets = [process.env.PRIVATE_FERRY_INVITE_CODE, process.env.PRIVATE_FERRY_SHARE_CODE];
  const validInvite = secrets.some(secret => typeof secret === 'string' && secret.length >= 24 && timingSafeEqual(digest(invite), digest(secret)));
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
  headers.set('Content-Security-Policy', "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; script-src 'nonce-" + nonce + "'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'");
  const booking = now < closesAt ? `
  <section><h2>Request your seat</h2><p>Every guest must register separately using their existing Family name, even if AC has already agreed to their seat. This gives us an accurate guest list of ten places.</p>
  <form id="booking">
    <label for="family">Your Family name</label><input id="family" name="family" required maxlength="100" autocomplete="nickname" placeholder="Your existing Family name">
    <label for="email">Email used to join the Family</label><input id="email" name="email" type="email" required maxlength="160" autocomplete="email">
    <label for="phone">Your WhatsApp / mobile number</label><input id="phone" name="phone" type="tel" required minlength="7" maxlength="35" autocomplete="tel" placeholder="Include your country code"><p class="small">Not yet in the Family? <a href="/family/" target="_blank" rel="noopener noreferrer">Join the Family</a>, then return here.</p>
    <button type="submit">Send my reservation</button>
    <p class="small">This opens your completed reservation in WhatsApp. Press Send to register your details with AC. Each guest needs their own Family name and email. AC will confirm your place personally.</p>
  </form><noscript><p>JavaScript is required to prepare a request. Contact <a href="https://wa.me/66948605652" rel="noreferrer">AC on WhatsApp</a> with your Family name, email and mobile number.</p></noscript></section>
  <script nonce="${nonce}">document.getElementById('booking').addEventListener('submit',function(e){e.preventDefault();const f=e.currentTarget;const family=f.elements.family.value.trim();const email=f.elements.email.value.trim();const phone=f.elements.phone.value.trim();if(!family||!email||!phone){f.elements.family.focus();return;}const message=['Ferry Christmas — seat request','Family name: '+family,'Family email: '+email,'Mobile: '+phone,'1 guest · ฿2,000','Please register my seat and confirm payment arrangements.'].join('\\n');window.location.assign('https://wa.me/66948605652?text='+encodeURIComponent(message));});</script>` : '<section><h2>Bookings are closed</h2><p>See you on the water.</p></section>';
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive"><title>Ferry Christmas · Private invitation</title><style>
  *{box-sizing:border-box}body{margin:0;background:#101010;color:#F5F1E6;font:16px/1.65 system-ui,sans-serif}main{max-width:680px;margin:auto;padding:24px 20px 56px}header{text-align:center;padding:22px 0}h1,h2{font-family:Georgia,serif;font-weight:400;line-height:1.1}h1{font-size:clamp(2.8rem,9vw,4.6rem);margin:.35em 0;color:#F5F1E6}h2{font-size:2rem;margin:0 0 14px}.accent,.eyebrow,a{color:#B49B73}.eyebrow{letter-spacing:.18em;text-transform:uppercase;font-size:.72rem}.tagline{font:italic 1.35rem Georgia,serif;margin:0 0 20px}.invitation-art{display:block;width:100%;max-width:460px;height:auto;margin:0 auto 24px;border-radius:10px}.hero,.gallery{display:block;width:100%;height:auto;border-radius:10px}.hero{aspect-ratio:16/10;object-fit:cover;margin:28px auto 8px;max-width:560px}.gallery{aspect-ratio:16/10;object-fit:cover;margin:32px auto 8px;max-width:560px}section{padding:36px 0;border-bottom:1px solid #454239}dl{display:grid;grid-template-columns:1fr 2fr;gap:12px 20px}dt{color:#b9b1a4}dd{margin:0}p{margin:12px 0}.price{font-size:1.6rem;color:#B49B73}.small{font-size:.87rem;color:#c3baaa}label{display:block;margin-top:16px;font-weight:600}input{width:100%;background:#25241f;border:1px solid #6b6254;color:#fff;border-radius:8px;padding:14px;font:inherit}button{width:100%;margin:12px 0 0;padding:16px;background:#B49B73;color:#101010;border:0;border-radius:8px;font:600 1rem system-ui;cursor:pointer}button:hover{background:#F5F1E6}a:hover{text-decoration:none}:focus-visible{outline:2px solid #F5F1E6;outline-offset:4px}footer{text-align:center;padding-top:24px}.notice{border:1px solid #65553d;border-radius:8px;padding:12px 16px;color:#B49B73}
  </style></head><body><main><header><div class="eyebrow">Grandma Jazz Family · Private invitation</div><h1>Ferry <span class="accent">Christmas</span></h1><p class="tagline">Same Family. Different tide.</p></header>
  <img class="invitation-art" src="?art=1" width="1122" height="1402" alt="Ferry Christmas — Same Family. Different Tide.">
  
  <section><p class="notice">Private event · Invitation only · Family members</p><h2>Christmas on the water.</h2><p>A beach stop, a swim, a custom Christmas playlist, a little flower power, a little quiz on the water and, most importantly, a small selection of our Family. AC and Joy will be joining as guests.</p><img class="hero" loading="lazy" src="/events/uploads/0a4773cf57ad0bc4875e085542c205e9.webp" alt="Happy Dugong boat from above"></section><section><h2>The details.</h2><dl><dt>Date</dt><dd>Friday, 25 December 2026</dd><dt>Meet</dt><dd>1:30 pm</dd><dt>Depart</dt><dd>2 pm</dd><dt>Return</dt><dd>7 pm</dd><dt>Meeting point</dt><dd><a href="https://www.google.com/maps/search/?api=1&amp;query=Klong+Mudong+Pier%2C+Phuket" target="_blank" rel="noopener noreferrer">Klong Mudong Pier, Phuket</a></dd><dt>Boat</dt><dd><a href="https://www.instagram.com/happydugongboat/" target="_blank" rel="noopener noreferrer">Happy Dugong</a> · crew &amp; onboard bathroom</dd><dt>Capacity</dt><dd>10 guest seats total</dd></dl><p class="price">฿2,000 per person</p><p>Includes the cruise and food only. Register your seat below before making a payment. Even if AC has already confirmed your seat verbally, please complete the form.</p></section>
  ${booking}<section><h2>Payment.</h2><p>Once AC confirms your reservation, pay ฿2,000 per guest in person or transfer to the following Thai account.</p><dl><dt>Bank</dt><dd>SCB</dd><dt>Account</dt><dd>418-016928-1</dd><dt>PromptPay</dt><dd>0948605652</dd></dl><p class="small">Check the recipient name with AC before transferring. For Monzo or international payment, contact AC directly for the verified payment link and amount. Send your payment receipt privately to AC with your Family name. A transfer is not an automatic seat confirmation.</p><img class="gallery" loading="lazy" src="/events/uploads/e4acc1dd49b936abd98c2f4d2cfa5d62.webp" alt="Happy Dugong boat by the beach"></section><footer class="small">Please keep this invitation within the invited Family. See you on the water.</footer></main></body></html>`, { headers });
}
