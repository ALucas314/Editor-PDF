const $=s=>document.querySelector(s); let S=1.3;
let docs=[],pages=[],tool='text',hist=[],rid=0;
pdfjsLib.GlobalWorkerOptions.workerSrc='./assets/vendor/pdf.worker.min.js';
const FAM={Helvetica:'Helvetica,Arial,sans-serif',Times:'"Times New Roman",Times,serif',Courier:'"Courier New",Courier,monospace'};
const FN={Helvetica:['Helvetica','HelveticaBold','HelveticaOblique','HelveticaBoldOblique'],Times:['TimesRoman','TimesRomanBold','TimesRomanItalic','TimesRomanBoldItalic'],Courier:['Courier','CourierBold','CourierOblique','CourierBoldOblique']};
const fnt=()=>({f:$('#fam').value,b:$('#bb').classList.contains('on'),i:$('#bi').classList.contains('on')});
const css=a=>`font-family:${FAM[a.f||'Helvetica']};font-weight:${a.b?700:400};font-style:${a.i?'italic':'normal'}`;
function inferFont(item,styles){
  const st=styles?.[item.fontName]||{};
  const raw=String(st.fontFamily||item.fontName||'').toLowerCase();
  let f='Helvetica';
  if(/times|serif|georgia|garamond|cambria|palatino/.test(raw))f='Times';
  else if(/courier|mono|consolas|menlo|typewriter/.test(raw))f='Courier';
  const name=String(item.fontName||'').toLowerCase();
  return {f,b:/bold|black|heavy|demi/.test(raw+' '+name),i:/italic|oblique/.test(raw+' '+name),family:st.fontFamily||''};
}
function editor(ov,o){
  const i=document.createElement('textarea');i.className='ti';i.wrap='off';i.rows=1;i.value=o.v||'';
  i.style.cssText=`left:${o.x}px;top:${o.y}px;font-size:${o.s*S}px;color:${o.c};background:${o.bg};${o.fo?.family?`font-family:${JSON.stringify(o.fo.family)},${FAM[o.fo.f||'Helvetica']};`:''}${css(o.fo)}`;
  const fit=()=>{i.style.height='auto';i.style.width='20px';i.style.height=i.scrollHeight+'px';i.style.width=Math.max(i.scrollWidth+10,o.w||0,70)+'px'};
  let done=false;const end=()=>{if(done)return;done=true;const v=i.value;i.remove();o.commit(v)};
  i.oninput=fit;i.onblur=end;
  i.onkeydown=k=>{if(k.key==='Enter'&&(k.ctrlKey||k.metaKey)){k.preventDefault();i.blur()}if(k.key==='Escape'){done=true;i.remove()}};
  ov.append(i);fit();setTimeout(()=>{i.focus();i.select()},0);
}
let pend=null;
function imgEl(p,ov,a){
  const d=document.createElement('div');d.className='t im';const pos=()=>{d.style.left=a.x+'px';d.style.top=a.y+'px';d.style.width=a.w+'px';d.style.height=a.h+'px'};pos();
  d.innerHTML=`<img src="${a.img.url}" alt=""><i class="rz"></i>`;
  d.onpointerdown=e=>{
    e.preventDefault();e.stopPropagation();
    const rz=e.target.classList.contains('rz'),sx=e.clientX,sy=e.clientY,o={x:a.x,y:a.y,w:a.w},r=a.h/a.w;
    d.setPointerCapture(e.pointerId);
    d.onpointermove=m=>{const dx=m.clientX-sx,dy=m.clientY-sy;if(rz){a.w=Math.max(24,o.w+dx);a.h=a.w*r}else{a.x=o.x+dx;a.y=o.y+dy}pos()};
    d.onpointerup=()=>{d.onpointermove=d.onpointerup=null};
  };
  d.ondblclick=()=>{p.a.splice(p.a.indexOf(a),1);texts(p,ov)};
  ov.append(d);
}
$('#img').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  if(!pages.length){toast('Abra um PDF primeiro');return}
  try{
    const bm=await createImageBitmap(f),jpg=f.type==='image/jpeg',c=document.createElement('canvas');
    c.width=bm.width;c.height=bm.height;c.getContext('2d').drawImage(bm,0,0);
    const blob=await new Promise(r=>c.toBlob(r,jpg?'image/jpeg':'image/png',.92));
    pend={kind:jpg?'jpg':'png',bytes:new Uint8Array(await blob.arrayBuffer()),nw:bm.width,nh:bm.height,url:URL.createObjectURL(blob)};
    setTool('img');
  }catch(err){toast('Não consegui abrir esta imagem')}
};
function toast(m){const t=$('#toast');t.textContent=m;t.className='s';clearTimeout(toast.i);toast.i=setTimeout(()=>t.className='',2600)}
async function load(file,replace){
  if(!file)return;
  try{
    const b=new Uint8Array(await file.arrayBuffer());
    const pdf=await pdfjsLib.getDocument({data:b.slice()}).promise;
    if(replace){docs=[];pages=[];hist=[]}
    const d=docs.push({b,pdf})-1;
    for(let i=1;i<=pdf.numPages;i++)pages.push({d,i,a:[]});
    render();
  }catch(e){toast('Não consegui abrir este PDF (protegido por senha ou corrompido?)')}
}
$('#open').onchange=e=>{load(e.target.files[0],true);e.target.value=''};
$('#add').onchange=e=>{load(e.target.files[0],false);e.target.value=''};
addEventListener('dragover',e=>e.preventDefault());
addEventListener('drop',e=>{e.preventDefault();const f=e.dataTransfer.files[0];if(f&&f.type==='application/pdf')load(f,!pages.length)});
const HINTS={img:'Clique na página onde quer colocar a imagem. Depois arraste para mover, use o quadradinho do canto para redimensionar e dê dois cliques para remover.',text:'Clique na página e digite. Enter pula linha. Ctrl+Enter ou clicar fora confirma.',edit:'Clique em um trecho do PDF (contorno tracejado) e altere. Enter pula linha; Ctrl+Enter ou clicar fora confirma; apagar tudo remove o trecho.',draw:'Segure e arraste sobre a página para desenhar.'};
function setTool(t){tool=t;$('#hint').textContent=HINTS[t];$('#bt').classList.toggle('on',t==='text');$('#be').classList.toggle('on',t==='edit');$('#bd').classList.toggle('on',t==='draw');document.querySelectorAll('.ov').forEach(o=>o.className='ov '+t)}
$('#bt').onclick=()=>setTool('text');$('#bb').onclick=$('#bi').onclick=e=>e.currentTarget.classList.toggle('on');$('#bd').onclick=()=>setTool('draw');$('#be').onclick=()=>setTool('edit');setTool('text');
$('#un').onclick=()=>{const p=hist.pop();if(p){p.a.pop();render()}};
function ink(p,sheet){
  const c=sheet.querySelector('.ink'),x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);x.lineCap=x.lineJoin='round';
  for(const a of p.a)if(a.t==='d'){x.strokeStyle=a.c;x.lineWidth=a.w;x.beginPath();a.pts.forEach(([px,py],k)=>k?x.lineTo(px,py):x.moveTo(px,py));if(a.pts.length===1)x.lineTo(a.pts[0][0]+.1,a.pts[0][1]);x.stroke()}
}
function texts(p,ov){
  ov.querySelectorAll('.t').forEach(n=>n.remove());
  for(const a of p.a){
    if(a.t==='i')imgEl(p,ov,a);
    if(a.t==='e'){const r=document.createElement('div');r.className='t';r.style.cssText=`left:${a.x}px;top:${a.y}px;width:${a.w}px;height:${a.h}px;background:#fff`;ov.append(r)}
    if(a.t==='t'||(a.t==='e'&&a.v)){const e=a.t==='e',d=document.createElement('div');d.className='t';d.textContent=a.v;d.style.cssText=`left:${a.x}px;top:${e?a.bl-a.s*S*.95:a.y}px;font-size:${a.s*S}px;color:${e?'#000':a.c};${css(a)}`;ov.append(d)}
  }
}
async function render(){
  const my=++rid,box=$('#pages');box.innerHTML='';
  $('#empty').hidden=pages.length>0;$('#dl').disabled=!pages.length;
  for(const [n,p] of pages.entries()){
    const pg=await docs[p.d].pdf.getPage(p.i),vp=pg.getViewport({scale:S});
    const tc=await pg.getTextContent(),items=tc.items.filter(t=>t.str&&t.str.trim()).map(t=>{const m=pdfjsLib.Util.transform(vp.transform,t.transform),fh=Math.hypot(m[2],m[3]),fo=inferFont(t,tc.styles);return{x:m[4],y:m[5]-fh*.95,w:Math.max(2,Math.abs(t.width*S)),h:Math.max(2,fh),bl:m[5],s:fh/S,v:t.str,fo}});
    if(my!==rid)return;
    const w=document.createElement('div');w.className='page';
    w.innerHTML=`<div class="bar"><span>Página ${n+1} de ${pages.length}</span><span><button data-a="up" title="Mover para cima">↑</button> <button data-a="dn" title="Mover para baixo">↓</button> <button data-a="rm" title="Excluir página">🗑</button></span></div><div class="wrap"><div class="sheet" style="width:${vp.width}px;height:${vp.height}px"><canvas class="pdf"></canvas><canvas class="ink"></canvas><div class="ov ${tool}"></div></div></div>`;
    box.append(w);
    const sheet=w.querySelector('.sheet'),cv=w.querySelector('.pdf'),ic=w.querySelector('.ink'),ov=w.querySelector('.ov');
    cv.width=ic.width=vp.width;cv.height=ic.height=vp.height;
    w.querySelector('.bar').onclick=e=>{
      const a=e.target.dataset.a;if(!a)return;
      if(a==='up'&&n>0)[pages[n-1],pages[n]]=[pages[n],pages[n-1]];
      else if(a==='dn'&&n<pages.length-1)[pages[n+1],pages[n]]=[pages[n],pages[n+1]];
      else if(a==='rm'){if(pages.length===1&&!confirm('Excluir a única página?'))return;pages.splice(n,1)}
      else return;
      render();
    };
    texts(p,ov);ink(p,sheet);
    bind(p,sheet,ov,items);
    pg.render({canvasContext:cv.getContext('2d'),viewport:vp});
  }
}
function bind(p,sheet,ov,items){
  let cur=null;
  for(const it of items){
    const hl=document.createElement('div');hl.className='hl';hl.style.cssText=`left:${it.x+0.5}px;top:${it.y+0.5}px;width:${Math.max(1,it.w-1)}px;height:${Math.max(1,it.h-1)}px`;
    hl.onpointerdown=e=>{
      e.preventDefault();e.stopPropagation();
      const fo=it.fo||fnt();editor(ov,{x:it.x,y:it.bl-it.s*S*.95,s:it.s,c:'#000',bg:'#fff',w:it.w+8,v:it.v,fo,commit:v=>{if(v!==it.v){p.a.push(Object.assign({t:'e',x:it.x,y:it.y,w:it.w,h:it.h,bl:it.bl,s:it.s,v},fo));hist.push(p);texts(p,ov)}}});
    };
    ov.append(hl);
  }
  const pos=e=>{const r=ov.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
  ov.onpointerdown=e=>{
    if(e.target!==ov)return;
    e.preventDefault();
    const [x,y]=pos(e),c=$('#col').value,s=+$('#sz').value;
    if(tool==='img'){if(!pend)return;const W=ov.clientWidth,H=ov.clientHeight,w=Math.min(W*.35,pend.nw),hh=w*pend.nh/pend.nw;p.a.push({t:'i',x:Math.min(Math.max(0,x-w/2),W-w),y:Math.min(Math.max(0,y-hh/2),H-hh),w,h:hh,img:pend});hist.push(p);texts(p,ov);setTool('text');return}
    if(tool==='text'){
      const fo=fnt();editor(ov,{x,y,s,c,bg:'rgba(37,99,235,.08)',fo,commit:v=>{if(v.trim()){p.a.push(Object.assign({t:'t',x,y,s,c,v},fo));hist.push(p);texts(p,ov)}}});
    }else{
      cur={t:'d',c,w:Math.max(1.5,s/6*S),pts:[[x,y]],start:[x,y],moved:false};p.a.push(cur);ov.setPointerCapture(e.pointerId);
    }
  };
  ov.onpointermove=e=>{if(!cur)return;const q=pos(e);if(Math.hypot(q[0]-cur.start[0],q[1]-cur.start[1])>2)cur.moved=true;cur.pts.push(q);if(cur.moved)ink(p,sheet)};
  ov.onpointerup=ov.onpointercancel=()=>{if(cur){if(cur.moved)hist.push(p);else p.a.pop();ink(p,sheet)}cur=null};
}
$('#dl').onclick=async()=>{
  const btn=$('#dl');btn.disabled=true;
  try{
    
    
    const {PDFDocument,StandardFonts,rgb}=PDFLib,out=await PDFDocument.create(),f=await out.embedFont(StandardFonts.Helvetica),src={};
    const fc={},gf=async a=>{const n=FN[a.f||'Helvetica'][(a.b?1:0)+(a.i?2:0)];return fc[n]||(fc[n]=await out.embedFont(StandardFonts[n]))};
    const col=h=>rgb(parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255);
    for(const p of pages){
      src[p.d]=src[p.d]||await PDFDocument.load(docs[p.d].b,{ignoreEncryption:true});
      const [pg]=await out.copyPages(src[p.d],[p.i-1]);out.addPage(pg);const h=pg.getHeight();
      for(const a of p.a){
        if(a.t==='e'){pg.drawRectangle({x:a.x/S,y:h-(a.y+a.h)/S,width:a.w/S,height:a.h/S,color:rgb(1,1,1)});if(a.v){try{pg.drawText(a.v,{x:a.x/S,y:h-a.bl/S,size:a.s,lineHeight:a.s*1.2,font:await gf(a),color:rgb(0,0,0)})}catch(e){toast('Alguns caracteres do texto não são suportados e foram ignorados')}}}else if(a.t==='t'){try{pg.drawText(a.v,{x:a.x/S,y:h-a.y/S-a.s*.95,size:a.s,lineHeight:a.s*1.2,font:await gf(a),color:col(a.c)})}catch(e){toast('Alguns caracteres do texto não são suportados e foram ignorados')}}
        else if(a.t==='i'){const im=a.img.kind==='jpg'?await out.embedJpg(a.img.bytes):await out.embedPng(a.img.bytes);pg.drawImage(im,{x:a.x/S,y:h-(a.y+a.h)/S,width:a.w/S,height:a.h/S})}
        else for(let k=1;k<a.pts.length;k++)pg.drawLine({start:{x:a.pts[k-1][0]/S,y:h-a.pts[k-1][1]/S},end:{x:a.pts[k][0]/S,y:h-a.pts[k][1]/S},thickness:a.w/S,color:col(a.c),lineCap:1});
      }
    }
    const u=URL.createObjectURL(new Blob([await out.save()],{type:'application/pdf'})),a=document.createElement('a');a.href=u;a.download='documento-editado.pdf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);
  }catch(e){if(!e||e.code!=='declined')toast('Não foi possível gerar o PDF.')}
  finally{btn.disabled=!pages.length}
};
