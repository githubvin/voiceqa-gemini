// Demo shop used as the system under test. All data is synthetic.
// SEEDED BUG: a wrong OTP silently does nothing (no error message is shown).
import http from 'node:http';

const PORT = process.env.PORT || 3000;
const VALID_OTP = '123456';
const products = [
  { id: 1, name: 'Filter Coffee Powder', price: 320 },
  { id: 2, name: 'Madurai Jasmine Soap', price: 95 },
  { id: 3, name: 'Kanjivaram Notebook', price: 180 },
];

const page = (body) => `<!doctype html><html><head><meta charset="utf-8"><title>Demo Shop</title>
<style>body{font-family:sans-serif;max-width:480px;margin:40px auto}input,button{padding:8px;margin:4px 0;width:100%}.err{color:#b00020}</style></head><body>${body}</body></html>`;

const loginPage = () => page(`<h1>Demo Shop Login</h1>
<form id="login" method="POST" action="/login">
<label>Email<input id="email" name="email" type="email"></label>
<label>OTP<input id="otp" name="otp" type="text" inputmode="numeric"></label>
<button id="submit" type="submit">Login</button>
</form>`);

const shopPage = () => page(`<h1 id="welcome">Welcome to Demo Shop</h1><ul>${products
  .map((p) => `<li>${p.name} - Rs ${p.price} <button class="add" data-id="${p.id}">Add to cart</button></li>`)
  .join('')}</ul><p id="cart">Cart: 0 items</p>
<script>let n=0;document.querySelectorAll('.add').forEach(b=>b.onclick=()=>{n++;document.getElementById('cart').textContent='Cart: '+n+' items'})</script>`);

const readBody = (req) => new Promise((r) => { let d = ''; req.on('data', (c) => (d += c)); req.on('end', () => r(d)); });

export async function shopHandler(req, res) {
  if (req.method === 'GET' && (req.url === '/' || req.url === '/login')) {
    res.setHeader('content-type', 'text/html'); return res.end(loginPage());
  }
  if (req.method === 'POST' && req.url === '/login') {
    const form = new URLSearchParams(await readBody(req));
    if (form.get('otp') === VALID_OTP) { res.writeHead(302, { location: '/shop' }); return res.end(); }
    // BUG (intentional): should render "Invalid OTP" but re-renders the page with no message.
    res.setHeader('content-type', 'text/html'); return res.end(loginPage());
  }
  if (req.method === 'GET' && req.url === '/shop') { res.setHeader('content-type', 'text/html'); return res.end(shopPage()); }
  if (req.method === 'GET' && req.url === '/api/products') { res.setHeader('content-type', 'application/json'); return res.end(JSON.stringify(products)); }
  res.statusCode = 404; res.end('not found');
}

import { fileURLToPath } from 'node:url';
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  http.createServer(shopHandler).listen(PORT, () => console.log(`Demo shop on http://localhost:${PORT} (valid OTP ${VALID_OTP})`));
}
