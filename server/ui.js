export const UI = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>VoiceQA</title><style>
body{font-family:system-ui,sans-serif;max-width:720px;margin:24px auto;padding:0 12px;color:#1a1a1a}
h1{margin:0}small{color:#666}#log{border:1px solid #ddd;border-radius:8px;padding:12px;min-height:260px;max-height:50vh;overflow:auto;margin:12px 0}
.u{color:#0b57d0;margin:8px 0}.a{margin:8px 0}.steps{font-size:13px;background:#f6f8fa;border-radius:6px;padding:6px 10px;margin:4px 0}
.ok{color:#137333}.bad{color:#b00020}button,input,select{font-size:16px;padding:8px}#t{width:60%}#mic.on{background:#fbbc04}
</style></head><body>
<h1>VoiceQA</h1><small>Speak a test in English, Tamil or Tanglish. Runs only on the built-in demo shop (<a href="/login" target="_blank">/login</a>).</small>
<div id="log"></div>
<div><button id="mic">🎤 Speak</button> <select id="lang"><option value="en-IN">English / Tanglish</option><option value="ta-IN">Tamil</option></select>
<input id="t" placeholder="or type a test, e.g. Login pannu, invalid OTP kudu, error varudha nu check pannu"> <button id="send">Send</button></div>
<p><small>Try: "Login pannu, invalid OTP kudu, error message varudha nu check pannu". Say "yes" or "aama" when it asks to file a bug.</small></p>
<script>
const sid=Math.random().toString(36).slice(2),log=document.getElementById('log'),t=document.getElementById('t');
const add=(c,h)=>{const d=document.createElement('div');d.className=c;d.innerHTML=h;log.appendChild(d);log.scrollTop=log.scrollHeight};
const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
function speak(x){try{const u=new SpeechSynthesisUtterance(x);u.lang='en-IN';speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}}
async function send(text){if(!text.trim())return;add('u','You: '+esc(text));t.value='';
 const r=await fetch('/api/chat',{method:'POST',body:JSON.stringify({sessionId:sid,text})}).then(r=>r.json());
 if(r.run){add('steps','<b class="'+(r.run.status==='PASSED'?'ok':'bad')+'">'+r.run.status+'</b><ol>'+r.run.results.map(x=>'<li class="'+(x.ok?'ok':'bad')+'">'+esc(x.step)+': '+esc(x.detail)+'</li>').join('')+'</ol>'+(r.run.screenshot?'<img src="'+r.run.screenshot+'" width="320">':''))}
 add('a','VoiceQA: '+esc(r.reply));speak(r.reply)}
document.getElementById('send').onclick=()=>send(t.value);t.onkeydown=e=>{if(e.key==='Enter')send(t.value)};
const SR=window.SpeechRecognition||window.webkitSpeechRecognition,mic=document.getElementById('mic');
if(!SR){mic.disabled=true;mic.title='Use Chrome for speech input'}else{mic.onclick=()=>{const r=new SR();r.lang=document.getElementById('lang').value;r.interimResults=false;r.maxAlternatives=1;
 mic.classList.add('on');r.onresult=e=>{send(e.results[0][0].transcript)};r.onend=()=>mic.classList.remove('on');r.onerror=()=>mic.classList.remove('on');r.start()}}
</script></body></html>`;
