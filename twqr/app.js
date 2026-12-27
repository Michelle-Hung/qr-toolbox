{
const $=i=>document.getElementById(i);let text='',blob=null,job=0,from='start',acc=null,logo=null;
let stream=null,run=0;
const halt=()=>{run++;stream?.getTracks().forEach(t=>t.stop());stream=null;$('video').srcObject=null};
const digits=s=>s.normalize('NFKC').replace(/[\s-]/g,'');
function show(v){if(v!=='cam')halt();for(const i of['start','cam','edit','done'])$(i).hidden=i!==v;scrollTo(0,0);$(v).querySelector('h1,h2')?.focus({preventScroll:true})}
const busy=(b,on)=>{on?b.setAttribute('aria-busy','true'):b.removeAttribute('aria-busy')};
const bad=(id,t)=>{for(const i of['bank','acct'])$(i).setAttribute('aria-invalid',i===id);$('err').textContent=t};
const say=(t,bad)=>{$('msg').textContent=t;$('msg').className=bad?'bad':''};
function parse(s){
  s=s.trim();
  if(!/^TWQRP:\/\//i.test(s)){try{s=decodeURIComponent(s)}catch{}}
  const m=s.match(/TWQRP:\/\/[^/]*\/(\d+)\/(\d+)\/V\d+\?(.*)$/is);
  if(!m)throw Error('這不是 TWQR 轉帳碼。可能是付款碼,或某個 App 專用的收款碼,請改用手動輸入。');
  if(m[1]!=='158'||m[2]!=='02')throw Error(({'01':'這是店家購物收款碼','03':'這是繳費碼'}[m[2]]||'這不是個人轉帳碼')+',內容綁定該筆交易或店家,無法轉換。');
  const p={};for(const kv of m[3].trim().split('&')){const i=kv.indexOf('=');if(i<1)continue;let v=kv.slice(i+1);try{v=decodeURIComponent(v)}catch{}p[kv.slice(0,i).toUpperCase()]=v}
  const bank=p.D5||'',acct=p.D6||'';
  if(!/^\d{3}$/.test(bank)||!/^\d{1,16}$/.test(acct)||/^0+$/.test(acct))throw Error('這張碼沒有可讀取的銀行代碼和帳號,請改用手動輸入。');
  const a=p.D1||p.M1||'',amt=/^\d+00$/.test(a)&&+a?String(+a/100):'';
  return{bank,acct,amt,timed:['D12','D97','D98','D99'].some(k=>k in p),odd:!!+a&&!amt}
}
function build(bank,acct,amt){return`TWQRP://${bank}NTTransfer/158/02/V1?D5=${bank}&D6=${acct.padStart(16,'0')}`+(amt?`&D1=${amt}00`:'')+'&D10=901'}
function draw(){
  const id=++job,{bank,acct}=acc,amt=$('amt').value,name=$('name').value.trim();
  const t=build(bank,acct,amt),q=qrcode(0,logo?'H':'M');q.addData(t);q.make();
  const n=q.getModuleCount(),c=document.createElement('canvas'),k=Math.floor(840/(n+8)),w=k*(n+8),h=w+(name&&amt?126:name?76:70);
  c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,h);x.fillStyle='#000';
  for(let r=0;r<n;r++)for(let j=0;j<n;j++)if(q.isDark(r,j))x.fillRect((j+4)*k,(r+4)*k,k,k);
  const ok=()=>{if(jsQR(x.getImageData(0,0,w,h).data,w,h)?.data!==t)return false;if(!logo)return true;
    const y=document.createElement('canvas'),z=y.getContext('2d');y.width=y.height=300;z.drawImage(c,0,0,w,w,0,0,300,300);return jsQR(z.getImageData(0,0,300,300).data,300,300)?.data===t};
  if(!logo){if(!ok())throw Error('產生的 QR Code 檢查失敗,請重試。')}
  else{const clean=x.getImageData(0,0,w,w);let done=false;
    for(const f of[.25,.21,.17]){let m=Math.round(n*f);if(m%2===0)m--;const o=((n-m)/2+4)*k,z=m*k,pad=k*.6,b=z-pad*2,g=Math.min(b/logo.width,b/logo.height),lw=logo.width*g,lh=logo.height*g;
      x.putImageData(clean,0,0);x.fillStyle='#fff';x.fillRect(o,o,z,z);x.imageSmoothingQuality='high';x.drawImage(logo,w/2-lw/2,w/2-lh/2,lw,lh);
      if(done=ok())break}
    x.fillStyle='#000';if(!done)throw Error('放上這張圖片後會掃不到,請換一張。')}
  x.textAlign='center';
  if(name){let z=48;do x.font=`700 ${z}px "PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif`;while(x.measureText(name).width>w-60&&--z>20);x.fillText(name,w/2,w+30,w-60)}
  x.font='600 34px sans-serif';
  const line=name?(amt?`NT$${amt}`:''):`(${bank}) ${acct}`+(amt?`  NT$${amt}`:'');if(line)x.fillText(line,w/2,h-42,w-40);
  text=t;blob=null;$('img').src=c.toDataURL('image/png');c.toBlob(b=>{if(id===job)blob=b});
  $('sa').textContent=`(${bank}) ${acct}`;
}
function use(s){
  const r=parse(s);acc=r;$('amt').value=/^[1-9]\d{0,6}$/.test(r.amt)?r.amt:'';draw();
  $('note').className=r.timed?'ok':'';$('note').textContent=(r.timed?'完成,已移除效期。':'完成。原碼沒有效期欄位,本來可能就不會過期。')+(r.odd?'原碼金額無法辨識,已留空。':r.amt?'已保留原碼的金額。':'');show('done')
}
async function scan(f){
  if(!f)return;show('start');say('');$('cta').textContent='讀取中…';
  const lock=on=>{busy($('ctab'),on);$('live').disabled=$('manual').disabled=on};lock(true);
  try{await new Promise(r=>setTimeout(r,40));await read(f)}finally{lock(false);$('cta').textContent='選擇收款碼截圖'}
}
async function read(f){
  const u=URL.createObjectURL(f);let got;
  try{const im=new Image();im.src=u;await im.decode();
    const c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});
    for(const[m,z]of[[1000,1],[1800,1],[600,1],[350,1],[900,.6],[500,.6]]){const W=im.width*z,H=im.height*z,s=Math.min(m/Math.max(W,H),2);c.width=Math.max(1,W*s|0);c.height=Math.max(1,H*s|0);
      x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,(im.width-W)/2,(im.height-H)/2,W,H,0,0,c.width,c.height);
      got=jsQR(x.getImageData(0,0,c.width,c.height).data,c.width,c.height);if(got&&got.data)break}
  }catch{return say('無法開啟這張圖片,請換成 PNG 或 JPG。',1)}finally{URL.revokeObjectURL(u)}
  if(!got||!got.data)return say('圖片裡找不到 QR Code。請裁切到只剩 QR Code 再試一次。',1);
  try{use(got.data);say('')}catch(e){say(e.message,1)}
}
async function live(){
  halt();show('cam');const my=run;$('view').hidden=false;$('alt').hidden=true;$('hint').textContent='正在開啟相機…';
  let st;try{if(!navigator.mediaDevices?.getUserMedia)throw{name:'Unsupported'};st=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1280},height:{ideal:1280}}})}
  catch(e){if(my!==run)return;$('view').hidden=true;$('alt').hidden=false;$('hint').textContent=(!/^https?:$/.test(location.protocol)||!isSecureContext?'即時掃描要從 https 網址開啟,直接打開檔案不能用。':e.name==='NotAllowedError'?'相機權限沒有開啟。請在瀏覽器的網站設定允許相機,再試一次。':e.name==='NotFoundError'?'這台裝置找不到相機。':e.name==='NotReadableError'?'相機正被其他 App 使用,請關閉後再試。':'這個瀏覽器無法開啟相機,請改用 Safari 或 Chrome。')+'也可以改用拍照。';return}
  if(my!==run)return st.getTracks().forEach(t=>t.stop());
  stream=st;const v=$('video');v.srcObject=st;try{await v.play()}catch{}
  $('hint').textContent='把收款碼放進框內,會自動讀取。';
  const c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});
  const tick=()=>{if(my!==run)return;
    if(v.videoWidth){const n=Math.min(v.videoWidth,v.videoHeight),w=Math.min(n,720);c.width=c.height=w;x.drawImage(v,(v.videoWidth-n)/2,(v.videoHeight-n)/2,n,n,0,0,w,w);
      const g=jsQR(x.getImageData(0,0,w,w).data,w,w);
      if(g?.data)try{use(g.data);say('');return}catch(e){$('hint').textContent=e.message}}
    setTimeout(tick,120)};tick()
}
$('live').onclick=live;
$('retry').onclick=live;$('shoot').onclick=()=>$('photo').click();$('stop').onclick=()=>show('start');
$('photo').onchange=async e=>{await scan(e.target.files[0]);e.target.value=''};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&stream)show('start')});
function edit(v){from=v;$('bank').value=acc?.bank||'';$('acct').value=acc?.acct||'';bad('','');show('edit')}
$('file').onchange=async e=>{await scan(e.target.files[0]);e.target.value=''};
addEventListener('dragover',e=>{e.preventDefault();$('pick').classList.add('over')});
addEventListener('dragleave',()=>$('pick').classList.remove('over'));
addEventListener('drop',e=>{e.preventDefault();$('pick').classList.remove('over');scan(e.dataTransfer.files[0])});
addEventListener('paste',e=>{const f=[...e.clipboardData.files].find(f=>f.type.startsWith('image/'));if(f){e.preventDefault();scan(f)}});
$('manual').onclick=()=>edit('start');$('fix').onclick=()=>edit('done');$('back').onclick=()=>show(from);
$('form').onsubmit=e=>{e.preventDefault();const bank=digits($('bank').value),acct=digits($('acct').value);
  if(!/^\d{3}$/.test(bank)){bad('bank','銀行代碼要 3 位數字。');return $('bank').focus()}
  if(!/^\d{1,16}$/.test(acct)||/^0+$/.test(acct)){bad('acct','帳號要 1 到 16 位數字。');return $('acct').focus()}
  acc={bank,acct};try{draw();$('note').textContent='';say('');show('done')}catch(x){$('err').textContent=x.message}};
$('read').onclick=()=>{try{use($('raw').value);say('')}catch(e){$('err').textContent=e.message}};
const pics=()=>{$('nopic').hidden=!logo;$('pic').textContent=logo?'更換圖片':'選擇中間的圖片'};
$('pic').onclick=()=>$('logo').click();
$('nopic').onclick=()=>{logo=null;$('perr').textContent='';pics();draw()};
$('logo').onchange=async e=>{const f=e.target.files[0];if(!f)return;const old=logo,u=URL.createObjectURL(f);$('perr').textContent='';let im;
  try{im=new Image();im.src=u;await im.decode();if(!im.width)throw 0;const s=Math.min(1,500/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.max(1,im.width*s|0);c.height=Math.max(1,im.height*s|0);
    const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,0,0,c.width,c.height);im=c}
  catch{im=null;$('perr').textContent='無法開啟這張圖片,請換成 PNG 或 JPG。'}
  URL.revokeObjectURL(u);e.target.value='';if(!im||!acc)return;
  logo=im;try{draw()}catch(x){logo=old;$('perr').textContent=x.message;draw()}pics()};
$('name').oninput=()=>draw();
$('amt').oninput=()=>{const v=digits($('amt').value).replace(/\D/g,'').replace(/^0+/,'');if(v!==$('amt').value)$('amt').value=v;draw()};
for(const i of['name','amt'])$(i).onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)e.target.blur()};
$('again').onclick=()=>{acc=null;logo=null;pics();$('perr').textContent='';text='';blob=null;for(const i of['name','amt','raw'])$(i).value='';say('');show('start')};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(text);$('copy').textContent='已複製'}catch{$('copy').textContent='無法複製'}setTimeout(()=>$('copy').textContent='複製 QR Code 文字',1500)};
$('save').hidden=false;$('hold').hidden=true;
for(const i of['bank','acct'])$(i).oninput=()=>bad('','');
$('save').onclick=async()=>{if(!blob)return;busy($('save'),true);try{await store()}finally{busy($('save'),false)}};
async function store(){
  const f=new File([blob],'TWQR.png',{type:'image/png'});
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]})}catch(e){if(e.name!=='AbortError')$('hold').hidden=false}return}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1e4)}
}
