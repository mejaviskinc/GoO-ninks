'use strict';
(async()=>{
 if(!window.GN_CONFIG||!window.supabase?.createClient)return;
 const api=window.supabase.createClient(GN_CONFIG.url,GN_CONFIG.publishableKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const el=(tag,cls,txt)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(txt!==undefined)x.textContent=txt;return x};
 const put=(parent,tag,cls,txt)=>{const x=el(tag,cls,txt);parent.append(x);return x};
 const validUrl=v=>{try{const u=new URL(v);return ['https:','http:'].includes(u.protocol)?u.href:null}catch{return null}};
 const loc=()=>{try{return JSON.parse(localStorage.getItem('goo-ninks-lang')||'"id"')}catch{return 'id'}};
 const langTexts={id:['Promosi spesial','Jurnal & artikel','Kirim permintaan','Saya setuju dihubungi tentang permintaan ini.','Permintaan berhasil dikirim','Nama','Email / WhatsApp','Kebutuhan atau pertanyaan'],
 en:['Special offers','Stories & journal','Send inquiry','I agree to be contacted about this inquiry.','Inquiry submitted','Name','Email / WhatsApp','Your request'],
 nl:['Speciale aanbiedingen','Verhalen & artikelen','Verstuur aanvraag','Ik stem in met contact over deze aanvraag.','Aanvraag verzonden','Naam','E-mail / WhatsApp','Uw vraag'],
 ko:['특별 프로모션','스토리 & 기사','문의 보내기','문의 관련 연락에 동의합니다.','문의가 접수되었습니다.','이름','이메일 / WhatsApp','문의 사항']};
 let t=langTexts[loc()]||langTexts.id;
 let products=[];
 const mediaLabels={
  id:{previous:'Foto sebelumnya',next:'Foto berikutnya',photo:'Foto',video:'Video',gallery:'Galeri produk'},
  en:{previous:'Previous photo',next:'Next photo',photo:'Photo',video:'Video',gallery:'Product gallery'},
  nl:{previous:'Vorige foto',next:'Volgende foto',photo:'Foto',video:'Video',gallery:'Productgalerij'},
  ko:{previous:'이전 사진',next:'다음 사진',photo:'사진',video:'동영상',gallery:'제품 갤러리'}
 };
 const labels=()=>mediaLabels[loc()]||mediaLabels.id;
 const isVideoUrl=url=>/\.(mp4|webm)(?:[?#]|$)/i.test(url);
 const productMedia=(row,imagesOnly=false)=>{
  const raw=[row.image_url,...String(row.gallery_media||'').split(/\r?\n/)];
  const urls=[...new Set(raw.map(x=>validUrl(String(x).trim())).filter(Boolean))];
  return imagesOnly?urls.filter(url=>!isVideoUrl(url)):urls;
 };
 const swipe=(target,onMove)=>{
  let startX=null,startY=null,swipedAt=0;
  target.addEventListener('touchstart',e=>{
   if(e.touches.length!==1)return;
   startX=e.touches[0].clientX;startY=e.touches[0].clientY;
  },{passive:true});
  target.addEventListener('touchend',e=>{
   if(startX===null)return;
   const dx=(e.changedTouches[0]?.clientX??startX)-startX;
   const dy=(e.changedTouches[0]?.clientY??startY)-startY;
   startX=null;startY=null;
   if(Math.abs(dx)<42||Math.abs(dx)<Math.abs(dy)*1.2)return;
   swipedAt=Date.now();onMove(dx<0?1:-1);
  },{passive:true});
  target.addEventListener('click',e=>{
   if(Date.now()-swipedAt<550){e.preventDefault();e.stopPropagation()}
  },true);
 };
 const cardSlides=new WeakMap();
 const autoMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
 function photos(){
  document.querySelectorAll('#productGrid .product').forEach(card=>{
   const btn=card.querySelector('[data-open]');if(!btn)return;
   const row=products.find(x=>x.sku===btn.dataset.open);if(!row)return;
   const visual=btn.closest('.product-visual');if(!visual)return;
   const quick=card.querySelector('[data-add]');if(quick)quick.hidden=!!row.preorder;
   visual.querySelectorAll('.product-label,.gn-product-category').forEach(node=>node.remove());
   let preorder=card.querySelector('.gn-card-preorder');
   if(row.preorder&&!preorder){preorder=el('span','gn-card-preorder','PREORDER');card.querySelector('.gn-clean-meta')?.append(preorder)}
   if(preorder)preorder.hidden=!row.preorder;
   if(visual.querySelector('.gn-product-gallery'))return;
   const urls=productMedia(row,true);
   if(!urls.length)return;
   visual.classList.add('gn-has-gallery');
   const gallery=put(visual,'div','gn-product-gallery');
   gallery.setAttribute('aria-label',labels().gallery+' '+row.product_name);
   const img=put(gallery,'img','gn-photo');
   img.loading='lazy';img.decoding='async';img.alt=row.product_name;
   let active=0,lastChange=Date.now(),loading=false;
   const render=()=>{
    img.src=urls[active];img.alt=row.product_name+' — '+labels().photo+' '+(active+1);
   };
   const go=direction=>{
    if(loading)return;
    lastChange=Date.now();
    const index=(active+direction+urls.length)%urls.length;
    const next=new Image();loading=true;
    next.onload=()=>{loading=false;if(!gallery.isConnected)return;active=index;render()};
    next.onerror=()=>{loading=false;active=index};
    next.src=urls[index];
   };
   if(urls.length>1){
    swipe(visual,go);
    btn.addEventListener('keydown',e=>{
     if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();go(e.key==='ArrowRight'?1:-1)}
    });
    cardSlides.set(gallery,now=>{if(now-lastChange>=2000)go(1)});
   }
   render();
  });
 }
 // A single timer is shared by all visible cards; removed cards never retain timers.
 window.setInterval(()=>{
  if(document.hidden||autoMotion.matches||document.querySelector('#detailModal.open'))return;
  const now=Date.now();
  document.querySelectorAll('#productGrid .gn-product-gallery').forEach(gallery=>{
   if(gallery.closest('.product')?.hidden)return;
   const rect=gallery.getBoundingClientRect();
   if(rect.width&&rect.height&&rect.bottom>0&&rect.top<window.innerHeight)cardSlides.get(gallery)?.(now);
  });
 },200);
 function detailMedia(item){
  const visual=document.querySelector('#detailImage');if(!visual||!item)return;
  const urls=productMedia(item);
  if(urls.length){
   visual.replaceChildren();
   visual.classList.add('gn-detail-gallery-active');
   const gallery=put(visual,'div','gn-detail-gallery');
   gallery.setAttribute('role','region');
   gallery.setAttribute('aria-label',labels().gallery+' '+item.product_name);
   const stage=put(gallery,'div','gn-detail-stage');
   const counter=urls.length>1?put(stage,'span','gn-detail-count'):null;
   const thumbs=urls.length>1?put(gallery,'div','gn-detail-thumbnails'):null;
   let active=0;
   const thumbButtons=[];
   const render=()=>{
    stage.querySelector('.gn-detail-photo,.gn-detail-video')?.remove();
    const url=urls[active],video=isVideoUrl(url);
    const media=el(video?'video':'img',video?'gn-detail-video':'gn-detail-photo');
    if(video){media.src=url;media.controls=true;media.playsInline=true;media.preload='metadata'}
    else{media.src=url;media.alt=item.product_name+' — '+labels().photo+' '+(active+1);media.loading='eager';media.decoding='async'}
    stage.prepend(media);
    if(counter)counter.textContent=(active+1)+' / '+urls.length;
    thumbButtons.forEach((b,i)=>{
     b.classList.toggle('is-active',i===active);
     b.setAttribute('aria-current',i===active?'true':'false');
     b.setAttribute('aria-pressed',i===active?'true':'false');
    });
   };
   const go=index=>{active=(index+urls.length)%urls.length;render()};
   if(urls.length>1){
    const previous=put(stage,'button','gn-detail-arrow gn-detail-arrow-prev','‹');
    previous.type='button';previous.setAttribute('aria-label',labels().previous);
    const next=put(stage,'button','gn-detail-arrow gn-detail-arrow-next','›');
    next.type='button';next.setAttribute('aria-label',labels().next);
    previous.addEventListener('click',()=>go(active-1));
    next.addEventListener('click',()=>go(active+1));
    urls.forEach((url,i)=>{
     const b=put(thumbs,'button','gn-detail-thumb');
     b.type='button';
     b.setAttribute('aria-label',(isVideoUrl(url)?labels().video:labels().photo)+' '+(i+1));
     if(isVideoUrl(url))put(b,'span','gn-detail-thumb-video','▶');
     else{const image=put(b,'img');image.src=url;image.alt='';image.loading='lazy';image.decoding='async'}
     b.addEventListener('click',()=>go(i));
     thumbButtons.push(b);
    });
    swipe(stage,delta=>go(active+delta));
    gallery.tabIndex=0;
    gallery.addEventListener('keydown',e=>{
     if(e.target.tagName==='VIDEO')return;
     if(e.key==='ArrowRight'){e.preventDefault();go(active+1)}
     if(e.key==='ArrowLeft'){e.preventDefault();go(active-1)}
    });
   }
   render();
  }else{
   visual.classList.remove('gn-detail-gallery-active');
  }
  const buy=document.getElementById('addToCartBtn');
  let preorder=document.getElementById('gnPreorderInquiry');
  if(!preorder){preorder=el('a','primary-btn gn-preorder-inquiry','Tanyakan Preorder via WhatsApp ↗');preorder.id='gnPreorderInquiry';preorder.target='_blank';preorder.rel='noopener noreferrer';buy?.insertAdjacentElement('afterend',preorder)}
  preorder.hidden=!item.preorder;if(buy)buy.hidden=!!item.preorder;
  if(item.preorder){
   preorder.href='https://wa.me/6285740393953?text='+encodeURIComponent('Halo GoO Ninks, saya ingin preorder '+item.product_name+' (SKU '+item.sku+'). Estimasi pengerjaan '+Number(item.preorder_lead_days||14)+' hari. Mohon konfirmasi harga, stok dan tenggat pengiriman.');
  }
 }
 async function inventory(){
  const inventoryFields='sku,catalog_id,product_name,price,stock,visible,image_url,category,archived,preorder,preorder_lead_days,gallery_media';
  let {data,error}=await api.from('gn_inventory').select(inventoryFields);
  // Older production schemas may not yet have the optional gallery_media column.
  // Retry the catalog query without that field so one gallery migration cannot blank the whole storefront.
  if(error && /gallery_media|column/i.test([error.message,error.details,error.hint].filter(Boolean).join(' '))){
   console.warn('Inventory gallery field unavailable; retrying core catalog fields.',error);
   ({data,error}=await api.from('gn_inventory').select('sku,catalog_id,product_name,price,stock,visible,image_url,category,archived,preorder,preorder_lead_days'));
  }
  if(error){
   console.error('GoO Ninks inventory could not be loaded:',{code:error.code,message:error.message,details:error.details,hint:error.hint});
   const grid=document.querySelector('#productGrid');
   if(grid){grid.replaceChildren();const note=el('p','catalog-load-error','Katalog belum dapat dimuat. Silakan muat ulang halaman beberapa saat lagi.');note.setAttribute('role','status');grid.append(note)}
   return;
  }
  products=data||[];
  if(typeof PRODUCTS!=='undefined'){
   const known=new Set(PRODUCTS.map(p=>p.id));
   products.forEach(row=>{
    const catalogId=row?.catalog_id||row?.sku;
    if(!row?.sku||known.has(catalogId)||known.has(row.sku))return;
    const index=PRODUCTS.length;
    PRODUCTS.push({id:catalogId,name:row.product_name||row.sku,price:Number(row.price)||0,i:index,look:'01',visible:false});
    known.add(catalogId);known.add(row.sku);
   });
   let cartSkuChanged=false;PRODUCTS.forEach(p=>{const oldSku=p.id;const r=products.find(x=>(x.catalog_id||x.sku)===oldSku||x.sku===oldSku);if(r){p.id=r.sku;p.name=r.product_name;p.price=r.price;p.stock=r.stock;p.visible=Boolean(r.visible&&!r.archived&&(r.preorder||r.stock===null||Number(r.stock)>=1));p.image_url=validUrl(r.image_url);p.category=r.category;p.preorder=r.preorder;p.preorder_lead_days=r.preorder_lead_days;if(oldSku!==r.sku){cart.forEach(item=>{if(item.id===oldSku){item.id=r.sku;cartSkuChanged=true}})}}else p.visible=false});if(cartSkuChanged)persist();window.GN_INVENTORY_READY=true;if(typeof renderProducts==='function')renderProducts();if(typeof window.GN_SYNC_CART_STOCK==='function')window.GN_SYNC_CART_STOCK();else if(typeof renderCart==='function')renderCart();
   const routeId=window.GN_PRODUCT_PAGE_ID||new URLSearchParams(location.search).get('product');
   if(routeId){const target=PRODUCTS.find(p=>p.id===routeId);if(target){openDetail(routeId);const row=products.find(x=>x.sku===routeId);if(row)detailMedia(row)}}
  }
  const grid=document.querySelector('#productGrid');if(!grid)return;
  photos();new MutationObserver(photos).observe(grid,{childList:true});
  if(document.body.dataset.page==='collection'){
    const wrap=document.querySelector('.catalog-controls');let selected='all';
    const cats=[...new Set(products.filter(x=>x.visible&&!x.archived&&(x.stock===null||Number(x.stock)>=1)).map(x=>x.category).filter(Boolean))];
    if(wrap&&cats.length>1){
     const chooser=el('div','gn-category-filters');chooser.setAttribute('aria-label','Filter kategori produk');
     const labels=['Semua Kategori',...cats];
     labels.forEach((label,i)=>{const b=el('button',i===0?'gn-category-chip active':'gn-category-chip',label);b.type='button';b.dataset.category=i===0?'all':label;chooser.append(b)});
     wrap.insertAdjacentElement('afterend',chooser);
     const apply=()=>{
       let count=0;grid.querySelectorAll('.product').forEach(card=>{
        const sku=card.querySelector('[data-open]')?.dataset.open,product=products.find(x=>x.sku===sku);
        const show=selected==='all'||product?.category===selected;card.hidden=!show;if(show)count++;
       });
       if(document.getElementById('visibleCount'))document.getElementById('visibleCount').textContent=String(count);
     };
     chooser.addEventListener('click',e=>{const b=e.target.closest('[data-category]');if(!b)return;selected=b.dataset.category;chooser.querySelectorAll('button').forEach(el=>el.classList.toggle('active',el===b));apply()});
     new MutationObserver(apply).observe(grid,{childList:true});apply();
    }
   }

  grid.addEventListener('click',e=>{const b=e.target.closest('[data-open]');if(!b)return;const item=products.find(p=>p.sku===b.dataset.open);if(!item)return;requestAnimationFrame(()=>detailMedia(item))});
 }
 const section=(title,klass)=>{const s=el('section',klass),wrap=put(s,'div','gn-inner');put(wrap,'h2','gn-title',title);return [s,wrap]};

 const specialLabels={
  id:{code:'Kode promo',confirm:'Konfirmasi penawaran ↗',message:'Halo GoO Ninks, saya ingin menanyakan promo',footer:'Mohon konfirmasi ketentuan dan harga akhirnya.'},
  en:{code:'Promo code',confirm:'Ask about this offer ↗',message:'Hello GoO Ninks, I would like to ask about the offer',footer:'Please confirm terms and the final price.'},
  nl:{code:'Promocode',confirm:'Vraag naar aanbieding ↗',message:'Hallo GoO Ninks, ik heb een vraag over aanbieding',footer:'Graag voorwaarden en de eindprijs bevestigen.'},
  ko:{code:'프로모션 코드',confirm:'혜택 문의 ↗',message:'안녕하세요 GoO Ninks, 프로모션 문의드립니다',footer:'이용 조건과 최종 가격을 확인해 주세요.'}
 };
 let liveOffers=[];
 const offerLang=()=>specialLabels[loc()]||specialLabels.id;
 function renderSpecialOffers(){
  const box=document.querySelector('#gnSpecialOffers'),empty=document.querySelector('#gnSpecialEmpty');
  if(!box||!empty)return;
  box.replaceChildren();
  const eligible=liveOffers.filter(p=>p&&typeof p.title==='string'&&p.title.trim().length>0);
  empty.hidden=true;box.hidden=eligible.length===0;
  const words=offerLang();
  eligible.forEach(p=>{
   const card=put(box,'article','gn-special-offer');
   const percentage=Number(p.discount_percent);
   const validDiscount=Number.isInteger(percentage)&&percentage>0&&percentage<=100;
   if(validDiscount)put(card,'div','gn-special-offer-discount','-'+percentage+'%');
    else card.classList.add('gn-special-offer--no-discount');
   const body=put(card,'div','gn-special-offer-body');
   put(body,'h3','',p.title);
   if(p.description)put(body,'p','',p.description);
   if(p.code){const code=put(body,'span','gn-special-offer-code');code.textContent=words.code+': '+p.code;}
   const msg=words.message+' "'+p.title+'".'+(p.code?' '+words.code+': '+p.code+'.':'')+' '+words.footer;
   const link=put(body,'a','gn-special-offer-link',words.confirm);
   link.href='https://wa.me/6285740393953?text='+encodeURIComponent(msg);
   link.target='_blank';link.rel='noopener noreferrer';
  });
 }
  async function homeHeroVideo(){
   const video=document.querySelector('#gnHomeHeroVideo');
   const frame=document.querySelector('#gnHeroVisual');
   if(!video||!frame)return;
   const fallback='https://etahuzvozoomklsqepyt.supabase.co/storage/v1/object/public/gooninks-hero-video/hero/b5e0ed24-064d-4152-82c5-185b1a8ec2f7.mp4';
   const reveal=()=>{video.hidden=false;video.removeAttribute('hidden')};
   const play=()=>{const result=video.play();if(result&&typeof result.catch==='function')result.catch(()=>{});};
   const setSource=(source)=>{
    video.pause();
    video.muted=true;video.defaultMuted=true;video.loop=true;
    video.autoplay=true;video.playsInline=true;video.controls=false;
    video.setAttribute('muted','');video.setAttribute('autoplay','');
    video.setAttribute('playsinline','');video.setAttribute('webkit-playsinline','');
    video.preload='auto';
    reveal();
    video.src=source;
    video.load();
    play();
   };
   let fallbackUsed=false;
   video.addEventListener('error',()=>{
    console.warn('GoO Ninks homepage hero video failed:',video.error?.code||'unknown');
    if(!fallbackUsed&&video.currentSrc!==fallback){
     fallbackUsed=true;setSource(fallback);
    }
   });
   video.addEventListener('loadeddata',reveal);
   video.addEventListener('canplay',reveal);
   try{
    const {data,error}=await api.from('gn_home_hero_video')
     .select('id,title,video_url,active')
     .eq('id',1).eq('active',true).maybeSingle();
    if(error)throw error;
    const source=validUrl(data?.video_url)||fallback;
    setSource(source);
   }catch(error){
    console.warn('GoO Ninks hero settings unavailable; using the last approved public video:',error.message);
    setSource(fallback);
   }
   document.addEventListener('visibilitychange',()=>{
    if(document.hidden)video.pause();
    else if(!video.hidden)play();
   });
  }
 async function homeReels(){
   const root=document.querySelector('#gnReelsFeed'),section=document.querySelector('#gooninks-reels');
   if(!root||!section)return;
   const showMessage=(message)=>{root.replaceChildren();const note=put(root,'div','gn-reels-status',message);note.setAttribute('role','status')};
   try{
    const {data,error}=await api.from('gn_home_videos')
     .select('id,title,caption,video_url,duration_seconds')
     .eq('status','published')
     .order('sort_order',{ascending:true})
     .order('created_at',{ascending:false})
     .limit(30);
    if(error)throw error;
    const videos=(data||[]).filter(item=>validUrl(item.video_url));
    if(!videos.length){section.hidden=true;return}
    section.hidden=false;root.replaceChildren();
    const cards=[];
    videos.forEach((item,index)=>{
     const card=put(root,'article','gn-reel-card');card.dataset.reelId=String(item.id);
      card.setAttribute('role','link');card.setAttribute('tabindex','0');card.setAttribute('aria-label','Buka Story '+String(item.title||'GoO Ninks'));
      const openStory=()=>{window.location.href='/story-reels.html#reel-'+encodeURIComponent(String(item.id))};
      card.addEventListener('click',event=>{if(event.target.closest('button'))return;openStory()});
      card.addEventListener('keydown',event=>{if((event.key==='Enter'||event.key===' ')&&!event.target.closest('button')){event.preventDefault();openStory()}});
     card.setAttribute('aria-roledescription','video');
     const video=put(card,'video','gn-reel-video');
     video.dataset.src=validUrl(item.video_url);
     video.muted=true;video.defaultMuted=true;video.loop=true;video.autoplay=false;video.playsInline=true;
     video.setAttribute('playsinline','');video.setAttribute('webkit-playsinline','');
     video.preload='none';
     video.setAttribute('aria-label',String(item.title||'Video GoO Ninks'));
     video.setAttribute('controlslist','nodownload noplaybackrate');
     const shade=put(card,'div','gn-reel-shade');
     const copy=put(shade,'div','gn-reel-copy');
     put(copy,'p','gn-reel-brand','GOO NINKS / VIDEO STORIES');
     put(copy,'h3','',String(item.title||'GoO Ninks'));
     if(item.caption)put(copy,'p','gn-reel-caption',String(item.caption));
     const actions=put(card,'div','gn-reel-actions');
     const play=put(actions,'button','gn-reel-control gn-reel-play','Jeda');
     play.type='button';play.setAttribute('aria-label','Jeda video');play.setAttribute('aria-pressed','false');
     play.addEventListener('click',()=>{
      if(video.paused){video.play().then(()=>{play.textContent='Jeda';play.setAttribute('aria-label','Jeda video');play.setAttribute('aria-pressed','false')}).catch(()=>showMessage('Video belum dapat diputar. Periksa koneksi lalu muat ulang halaman.'))}
      else{video.pause();play.textContent='Putar';play.setAttribute('aria-label','Putar video');play.setAttribute('aria-pressed','true')}
     });
     const sound=put(actions,'button','gn-reel-control gn-reel-sound','Suara mati');
     sound.type='button';sound.setAttribute('aria-label','Aktifkan suara video');sound.setAttribute('aria-pressed','false');
     sound.addEventListener('click',()=>{
      video.muted=!video.muted;
      sound.textContent=video.muted?'Suara mati':'Suara aktif';
      sound.setAttribute('aria-label',video.muted?'Aktifkan suara video':'Matikan suara video');
      sound.setAttribute('aria-pressed',String(!video.muted));
      if(!video.paused)video.play().catch(()=>{});
     });
     const errorNote=put(card,'div','gn-reel-error','Video gagal dimuat. Periksa koneksi internet.');
     errorNote.hidden=true;
     video.addEventListener('error',()=>{errorNote.hidden=false;play.textContent='Coba lagi';play.setAttribute('aria-label','Coba putar ulang video')});
     video.addEventListener('playing',()=>{errorNote.hidden=true;play.textContent='Jeda';play.setAttribute('aria-label','Jeda video')});
     cards.push({card,video,play});
    });
    // Seamless automatic horizontal loop: duplicate the rail once, then scroll by half its width.
    const loopCopies=cards.map(({card})=>{
     const clone=card.cloneNode(true);clone.dataset.loopClone='true';
     const cloneVideo=clone.querySelector('video'),clonePlay=clone.querySelector('.gn-reel-play'),cloneSound=clone.querySelector('.gn-reel-sound');
     if(cloneVideo){cloneVideo.muted=true;cloneVideo.defaultMuted=true;cloneVideo.loop=true;cloneVideo.autoplay=false;cloneVideo.playsInline=true;cloneVideo.preload='none';}
     clone.addEventListener('click',event=>{if(event.target.closest('button'))return;window.location.href='/story-reels.html#reel-'+encodeURIComponent(clone.dataset.reelId||'')});
     clone.addEventListener('keydown',event=>{if((event.key==='Enter'||event.key===' ')&&!event.target.closest('button')){event.preventDefault();window.location.href='/story-reels.html#reel-'+encodeURIComponent(clone.dataset.reelId||'')}});
     if(clonePlay&&cloneVideo)clonePlay.addEventListener('click',()=>{if(cloneVideo.paused){cloneVideo.play().then(()=>{clonePlay.textContent='Jeda';clonePlay.setAttribute('aria-label','Jeda video')}).catch(()=>{})}else{cloneVideo.pause();clonePlay.textContent='Putar';clonePlay.setAttribute('aria-label','Putar video')}});
     if(cloneSound&&cloneVideo)cloneSound.addEventListener('click',()=>{cloneVideo.muted=!cloneVideo.muted;cloneSound.textContent=cloneVideo.muted?'Suara mati':'Suara aktif';cloneSound.setAttribute('aria-label',cloneVideo.muted?'Aktifkan suara video':'Matikan suara video');if(!cloneVideo.paused)cloneVideo.play().catch(()=>{})});
     root.append(clone);return clone;
    });
    const loopPoint=loopCopies[0]?loopCopies[0].offsetLeft-cards[0].card.offsetLeft:0;
    if(loopPoint>0&&!autoMotion.matches){
     root.classList.add('gn-reels-auto-loop');let lastFrame=0,paused=false,raf=0;
     const tick=now=>{
      if(!paused&&!document.hidden){
       const elapsed=lastFrame?Math.min(now-lastFrame,40):16;
       root.scrollLeft+=elapsed*0.028; // about 28 px/second
       if(root.scrollLeft>=loopPoint)root.scrollLeft-=loopPoint;
      }
      lastFrame=now;raf=requestAnimationFrame(tick);
     };
     raf=requestAnimationFrame(tick);
     root.addEventListener('mouseenter',()=>{paused=true});
     root.addEventListener('mouseleave',()=>{paused=false});
     root.addEventListener('touchstart',()=>{paused=true},{passive:true});
     root.addEventListener('touchend',()=>{setTimeout(()=>{paused=false},1200)},{passive:true});
     root.addEventListener('focusin',()=>{paused=true});
     root.addEventListener('focusout',event=>{if(!root.contains(event.relatedTarget))paused=false});
     document.addEventListener('visibilitychange',()=>{if(document.hidden)loopCopies.forEach(card=>card.querySelector('video')?.pause())});
    }
    const loopCards=loopCopies.map(card=>({card,video:card.querySelector('video'),play:card.querySelector('.gn-reel-play')}));
    const allCards=[...cards,...loopCards];
    const activate=(active)=>{
     if(!active.video.getAttribute('src')){active.video.src=active.video.dataset.src||'';active.video.load();}
     active.video.play().then(()=>{active.play.textContent='Jeda';active.play.setAttribute('aria-label','Jeda video')}).catch(()=>{active.play.textContent='Putar';active.play.setAttribute('aria-label','Putar video')});
    };
    if('IntersectionObserver' in window){
     const syncActive=()=>{
      const bounds=root.getBoundingClientRect();let active=null,best=-1;
      allCards.forEach(item=>{
       const rect=item.card.getBoundingClientRect();
       const visible=Math.max(0,Math.min(rect.right,bounds.right)-Math.max(rect.left,bounds.left));
       const ratio=visible/Math.max(1,rect.width);
       const centerDistance=Math.abs((rect.left+rect.right)/2-(bounds.left+bounds.right)/2);
       const score=ratio-centerDistance/Math.max(1,bounds.width)*0.001;
       if(ratio>=0.62&&score>best){active=item;best=score;}
      });
      allCards.forEach(item=>{if(item===active)activate(item);else item.video.pause();});
     };
     const observer=new IntersectionObserver(()=>syncActive(),{root,threshold:[0,0.35,0.62,0.85,1]});
     allCards.forEach(item=>observer.observe(item.card));
     document.addEventListener('visibilitychange',()=>{if(document.hidden)allCards.forEach(item=>item.video.pause());else syncActive()});
     window.addEventListener('resize',syncActive,{passive:true});
    }else if(cards[0])activate(cards[0]);
   }catch(error){
    console.warn('GoO Ninks Reels:',error.message);
    section.hidden=false;
    showMessage('Video belum dapat dimuat. Silakan muat ulang halaman beberapa saat lagi.');
   }
  }

  async function homePhotoCarousel(){
   const root=document.querySelector('#gnHomeCarousel'),track=document.querySelector('#gnHomeCarouselTrack');if(!root||!track)return;
   try{const {data,error}=await api.from('gn_home_carousel').select('id,title,image_url,sort_order').eq('active',true).order('sort_order',{ascending:true}).order('created_at',{ascending:true}).limit(20);if(error)throw error;const photos=(data||[]).filter(p=>validUrl(p.image_url));if(!photos.length)return;
    root.hidden=false;track.replaceChildren();const slides=[];photos.forEach((p,i)=>{const s=put(track,'figure','gn-home-carousel-slide');s.setAttribute('aria-roledescription','slide');const im=put(s,'img');im.src=validUrl(p.image_url);im.alt=String(p.title||'GoO Ninks');im.loading=i?'lazy':'eager';im.decoding='async';slides.push(s)});
    const controls=document.querySelector('#gnHomeCarouselControls'),dots=document.querySelector('#gnHomeCarouselDots'),prev=document.querySelector('#gnHomeCarouselPrev'),next=document.querySelector('#gnHomeCarouselNext'),multi=photos.length>1;controls.hidden=!multi;dots.replaceChildren();let active=0,timer=null,hover=false,focus=false,touch=null;const motion=matchMedia('(prefers-reduced-motion: reduce)');
    const buttons=photos.map((p,i)=>{const b=put(dots,'button','gn-home-carousel-dot');b.type='button';b.setAttribute('aria-label','Foto '+(i+1));b.onclick=()=>go(i);return b});
    const schedule=()=>{clearTimeout(timer);if(multi&&!hover&&!focus&&!motion.matches&&!document.hidden)timer=setTimeout(()=>go(active+1),5500)};
    const go=i=>{active=(i+photos.length)%photos.length;track.style.transform='translate3d(-'+active*100+'%,0,0)';slides.forEach((s,n)=>s.setAttribute('aria-hidden',String(n!==active)));buttons.forEach((b,n)=>{b.classList.toggle('is-active',n===active);b.setAttribute('aria-current',String(n===active))});schedule()};
    if(prev)prev.onclick=()=>go(active-1);if(next)next.onclick=()=>go(active+1);root.onmouseenter=()=>{hover=true;schedule()};root.onmouseleave=()=>{hover=false;schedule()};root.onfocusin=()=>{focus=true;schedule()};root.onfocusout=e=>{if(!root.contains(e.relatedTarget)){focus=false;schedule()}};
    const vp=root.querySelector('.gn-home-carousel-viewport');vp.ontouchstart=e=>touch=e.touches[0]?.clientX??null;vp.ontouchend=e=>{if(touch===null)return;const dx=(e.changedTouches[0]?.clientX??touch)-touch;if(Math.abs(dx)>45&&multi)go(active+(dx<0?1:-1));touch=null};
    document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(timer);else schedule()});motion.addEventListener?.('change',schedule);go(0);
   }catch(e){console.warn('GoO Ninks photo carousel:',e.message)}
  }
    async function promos(){
  if(!document.querySelector('#gnSpecialOffers'))return;
  try{
   const {data,error}=await api.from('gn_promotions')
    .select('title,description,code,discount_percent,start_at,end_at')
    .eq('active',true)
    .order('created_at',{ascending:false})
    .limit(6);
   if(error)throw error;
   const now=Date.now();
   liveOffers=(data||[]).filter(p=>
     (!p.start_at||Date.parse(p.start_at)<=now)&&
     (!p.end_at||Date.parse(p.end_at)>=now)
   ).slice(0,3);
   renderSpecialOffers();
  }catch(error){console.warn('Special Price:',error.message)}
 }
 const dynamicCopy={
  id:{lead:'Custom, seragam, atau kolaborasi?',article:'Baca selengkapnya ↗',error:'Gagal mengirim. Hubungi WhatsApp GoO Ninks.'},
  en:{lead:'Custom orders, uniforms, or collaboration?',article:'Read more ↗',error:'Could not send your inquiry. Contact GoO Ninks on WhatsApp.'},
  nl:{lead:'Maatwerk, uniformen of samenwerking?',article:'Lees meer ↗',error:'Verzenden mislukt. Neem contact op via WhatsApp.'},
  ko:{lead:'맞춤 제작, 유니폼 또는 협업 문의',article:'자세히 보기 ↗',error:'전송에 실패했습니다. WhatsApp으로 문의해 주세요.'}
 };
 const dynamicWords=()=>dynamicCopy[loc()]||dynamicCopy.id;
 function syncDynamicLanguage(){
  t=langTexts[loc()]||langTexts.id;
  const head=document.querySelector('.gn-articles .gn-title');if(head)head.textContent=t[1];
  document.querySelectorAll('.gn-articles .gn-offer strong').forEach(el=>el.textContent=dynamicWords().article);
  const lead=document.querySelector('.gn-lead-box');
  if(lead){
   const title=lead.querySelector('h3');if(title)title.textContent=dynamicWords().lead;
   const inputs=lead.querySelectorAll('form input:not(.gn-honey)');
   if(inputs.length>=3){inputs[0].placeholder=t[5];inputs[1].placeholder=t[6];inputs[2].placeholder=t[7];}
   const label=lead.querySelector('.gn-consent span');if(label)label.textContent=t[3];
   const send=lead.querySelector('.gn-send');if(send)send.textContent=t[2];
  }
  renderSpecialOffers();
 }
 window.addEventListener('gn-language-changed',syncDynamicLanguage);
 async function ads(){
  const page=document.body.dataset.page;
  if(!['home','collection'].includes(page))return;
  try{
   const {data,error}=await api.from('gn_ads')
    .select('title,image_url,video_url,link_url,placement,start_at,end_at,active')
    .eq('active',true).eq('placement',page).limit(20);
   if(error)throw error;
   const now=Date.now();
   const campaigns=(data||[]).filter(ad=>
    (!ad.start_at||Date.parse(ad.start_at)<=now)&&
    (!ad.end_at||Date.parse(ad.end_at)>=now)
   ).map(ad=>({...ad,photo:validUrl(ad.image_url),href:validUrl(ad.link_url)}))
    .filter(ad=>ad.photo);
   if(!campaigns.length)return;
   try{if(sessionStorage.getItem('gn-ad-popup-dismissed')==='1')return}catch(_){}
   const ad=campaigns[0];
   const overlay=put(document.body,'div','gn-ad-popup');
   overlay.setAttribute('role','dialog');
   overlay.setAttribute('aria-modal','true');
   overlay.setAttribute('aria-label','Iklan GoO Ninks');
   const panel=put(overlay,'div','gn-ad-popup-panel');
   const close=put(panel,'button','gn-ad-popup-close','×');
   close.type='button';close.setAttribute('aria-label','Tutup iklan');
   const imageHost=put(panel,ad.href?'a':'div','gn-ad-popup-image-link');
   if(ad.href){imageHost.href=ad.href;imageHost.target='_blank';imageHost.rel='noopener noreferrer sponsored';}
   const image=put(imageHost,'img','gn-ad-popup-image');
   image.src=ad.photo;image.alt=String(ad.title||'Iklan GoO Ninks');
   image.loading='eager';image.decoding='async';
   let closed=false;
   const dismiss=()=>{if(closed)return;closed=true;overlay.classList.remove('is-visible');try{sessionStorage.setItem('gn-ad-popup-dismissed','1')}catch(_){}setTimeout(()=>overlay.remove(),180)};
   close.addEventListener('click',dismiss);
   overlay.addEventListener('click',e=>{if(e.target===overlay)dismiss()});
   document.addEventListener('keydown',function onEscape(e){if(e.key==='Escape'&&!closed){dismiss();document.removeEventListener('keydown',onEscape)}});
   const show=()=>{if(!closed)overlay.classList.add('is-visible')};
   if(document.readyState==='complete')setTimeout(show,700);
   else window.addEventListener('load',()=>setTimeout(show,700),{once:true});
  }catch(error){console.warn('GoO Ninks floating ad:',error.message)}
 }

 async function articles(){
  const page=document.body.dataset.page||'home';if(page!=='journal')return;
  const mount=document.querySelector('#journalMount');if(!mount)return;
  try{
   const {data,error}=await api.from('gn_articles').select('title,slug,excerpt,image_url').eq('status','published').order('created_at',{ascending:false}).limit(page==='journal'?100:3);
   if(error)throw error;
   if(!data?.length){if(mount){mount.replaceChildren();const msg=put(mount,'p','journal-status',tr('journalEmpty'));msg.dataset.i18n='journalEmpty'}return;}
   const [s,w]=section(t[1],'gn-articles');s.id='journal';
   if(page==='journal')w.querySelector('h2').remove();
   const grid=put(w,'div','gn-grid');
   data.forEach(a=>{const card=put(grid,'article','gn-offer'),link=put(card,'a'),img=validUrl(a.image_url);link.href='article.html?slug='+encodeURIComponent(a.slug);if(img){const image=put(link,'img','gn-card-img');image.src=img;image.alt=a.title;image.loading='lazy'}put(link,'h3','',a.title);put(link,'p','',a.excerpt);put(link,'strong','',dynamicWords().article)});
   if(mount)mount.replaceChildren(s);else document.querySelector('#main')?.append(s);
  }catch(error){if(mount){mount.replaceChildren();const msg=put(mount,'p','journal-status',tr('journalError'));msg.dataset.i18n='journalError';const retry=put(mount,'button','outline-btn journal-retry',tr('journalRetry'));retry.dataset.i18n='journalRetry';retry.addEventListener('click',()=>{retry.disabled=true;articles()})}console.warn('Journal:',error.message)}
 }

 function leads(){const contact=document.querySelector('#contact');if(!contact)return;const div=put(contact,'div','gn-lead-box');put(div,'h3','',dynamicWords().lead);const form=put(div,'form','gn-lead-form');const name=put(form,'input');name.placeholder=t[5];name.maxLength=120;name.required=true;name.minLength=2;const address=put(form,'input');address.placeholder=t[6];address.maxLength=254;address.required=true;const interest=put(form,'input');interest.placeholder=t[7];interest.maxLength=160;const honey=put(form,'input','gn-honey');honey.autocomplete='off';honey.tabIndex=-1;const label=put(form,'label','gn-consent');const agree=put(label,'input');agree.type='checkbox';agree.required=true;put(label,'span','',t[3]);const submit=put(form,'button','gn-send',t[2]);submit.type='submit';const note=put(form,'p','gn-message');note.setAttribute('role','status');
 form.addEventListener('submit',async e=>{e.preventDefault();if(honey.value)return;const raw=address.value.trim();const payload={name:name.value.trim(),email:raw.includes('@')?raw:'',phone:raw.includes('@')?'':raw,interest:interest.value.trim(),consent:true,source:'website'};submit.disabled=true;try{const {error}=await api.from('gn_leads').insert(payload);if(error)throw error;note.textContent=t[4];form.reset()}catch(err){console.warn('Lead submission:',err.message);note.textContent=dynamicWords().error}finally{submit.disabled=false}});
 }
 async function articlePage(){const root=document.querySelector('#articleBody');if(!root)return false;const slug=new URLSearchParams(location.search).get('slug');if(!slug||!/^[a-z0-9-]{1,180}$/.test(slug)){root.textContent='Artikel tidak ditemukan';return true}const {data,error}=await api.from('gn_articles').select('title,body,excerpt,image_url,created_at').eq('slug',slug).eq('status','published').maybeSingle();if(error||!data){root.textContent='Artikel tidak ditemukan';return true}root.replaceChildren();document.title=data.title+' | GoO Ninks';document.querySelector('meta[name="description"]')?.setAttribute('content',data.excerpt||data.title);document.querySelector('meta[property="og:title"]')?.setAttribute('content',document.title);document.querySelector('meta[property="og:description"]')?.setAttribute('content',data.excerpt||data.title);const canonical=location.origin+'/article.html?slug='+encodeURIComponent(slug);document.querySelector('link[rel="canonical"]')?.setAttribute('href',canonical);document.querySelector('meta[property="og:url"]')?.setAttribute('content',canonical);put(root,'h1','gn-story-title',data.title);put(root,'small','',new Date(data.created_at).toLocaleDateString('id-ID'));const cover=validUrl(data.image_url);if(cover){const img=put(root,'img','gn-story-image');img.src=cover;img.alt=data.title}put(root,'div','gn-story-body',data.body);return true}
 if(await articlePage()){await inventory();return;}await Promise.allSettled([inventory(),promos(),homePhotoCarousel(),homeHeroVideo(),homeReels(),ads(),articles()]);leads();syncDynamicLanguage();
})();
