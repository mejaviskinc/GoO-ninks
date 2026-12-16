(()=>{'use strict';
const ready=fn=>document.readyState==='loading'?document.addEventListener('DOMContentLoaded',fn,{once:true}):fn();
ready(()=>{
 const feed=document.getElementById('gnReelsFeed');if(!feed)return;
 const cfg=window.GN_CONFIG,client=(cfg&&window.supabase?.createClient)?window.supabase.createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}}):null;
 let modal=null,rail=null,items=[],observer=null,activeIndex=0,viewed=new Set(),visitor='';
 try{visitor=localStorage.getItem('gn-reels-visitor')||'';if(!visitor){visitor=(crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random().toString(36).slice(2));localStorage.setItem('gn-reels-visitor',visitor)}}catch(_){visitor='visitor-'+Math.random().toString(36).slice(2)}
 const rpc=async(name,args)=>{if(!client)throw Error('Statistik belum tersedia');const {data,error}=await client.rpc(name,args);if(error)throw error;return data};
 const fmt=n=>Number(n||0).toLocaleString('id-ID');
 const build=()=>{
  if(modal)return;
  modal=document.createElement('div');modal.className='gn-reel-viewer';modal.hidden=true;modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label','Pemutar video GoO Ninks');
  modal.innerHTML='<button class="gn-viewer-close" type="button" aria-label="Tutup video">×</button><div class="gn-viewer-feed" tabindex="0"></div>';
  document.body.append(modal);rail=modal.querySelector('.gn-viewer-feed');
  modal.querySelector('.gn-viewer-close').addEventListener('click',close);
  modal.addEventListener('click',e=>{if(e.target===modal)close()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal&&!modal.hidden)close()});
 };
 const cards=()=>Array.from(feed.querySelectorAll('.gn-reel-card')).map(card=>({url:card.querySelector('video')?.currentSrc||card.querySelector('video')?.src,title:card.querySelector('h3')?.textContent||'GoO Ninks',caption:card.querySelector('.gn-reel-caption')?.textContent||'',id:card.dataset.reelId||card.querySelector('video')?.dataset.videoId||card.querySelector('video')?.getAttribute('data-id')||card.querySelector('video')?.src||''})).filter(x=>x.url);
 const setCount=(node,n)=>{node.textContent=fmt(n)};
 const recordView=async(item,viewNode)=>{
  if(viewed.has(item.id))return;viewed.add(item.id);
  try{const result=await rpc('gn_reel_view',{p_video_id:item.id});setCount(viewNode,result?.views??result?.view_count??Number(viewNode.dataset.count||0)+1);viewNode.dataset.count=result?.views??result?.view_count??viewNode.textContent}
  catch(_){viewNode.textContent=fmt(Number(viewNode.dataset.count||0));}
 };
 const open=async(index)=>{
  build();items=cards();if(!items.length)return;
  activeIndex=Math.max(0,Math.min(index,items.length-1));viewed=new Set();rail.replaceChildren();
  items.forEach((item,i)=>{
   const page=document.createElement('section');page.className='gn-viewer-page';page.dataset.index=String(i);
   const v=document.createElement('video');v.className='gn-viewer-video';v.src=item.url;v.playsInline=true;v.setAttribute('playsinline','');v.loop=true;v.muted=true;v.preload=i===activeIndex?'auto':'metadata';v.controls=false;
   const shade=document.createElement('div');shade.className='gn-viewer-shade';
   const copy=document.createElement('div');copy.className='gn-viewer-copy';
   const brand=document.createElement('span');brand.className='gn-viewer-brand';brand.textContent='GOO NINKS / STORIES IN MOTION';
   const title=document.createElement('h2');title.textContent=item.title;
   copy.append(brand,title);if(item.caption){const cap=document.createElement('p');cap.textContent=item.caption;copy.append(cap)}
   const actions=document.createElement('div');actions.className='gn-viewer-actions';
   const like=document.createElement('button');like.type='button';like.className='gn-viewer-action gn-viewer-like';like.innerHTML='<span aria-hidden="true">♡</span><b>0</b><small>Suka</small>';
   const share=document.createElement('button');share.type='button';share.className='gn-viewer-action';share.innerHTML='<span aria-hidden="true">↗</span><b>Bagikan</b>';
   const views=document.createElement('div');views.className='gn-viewer-views';views.innerHTML='<span aria-hidden="true">◉</span><b>0</b><small>Views</small>';
   const likeCount=like.querySelector('b'),viewCount=views.querySelector('b');like.dataset.videoId=item.id;
   like.addEventListener('click',async()=>{
    like.disabled=true;
    try{const result=await rpc('gn_reel_toggle_like',{p_video_id:item.id,p_visitor_id:visitor});like.classList.toggle('is-liked',!!result?.liked);like.querySelector('span').textContent=result?.liked?'♥':'♡';setCount(likeCount,result?.likes??result?.like_count??0)}
    catch(_){like.title='Fitur like belum aktif. Terapkan SQL Reels di Supabase.'}
    finally{like.disabled=false}
   });
   share.addEventListener('click',async()=>{
    const url=new URL(location.href);url.hash='reel-'+encodeURIComponent(item.id);
    const payload={title:item.title,text:item.caption||'Tonton video GoO Ninks',url:url.href};
    try{if(navigator.share)await navigator.share(payload);else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url.href);share.querySelector('b').textContent='Tersalin'}else{window.prompt('Salin tautan video ini:',url.href)}}catch(e){if(e.name!=='AbortError')share.querySelector('b').textContent='Gagal'}
   });
   actions.append(like,share,views);shade.append(copy);page.append(v,shade,actions);rail.append(page);
   rpc('gn_reel_get_stats',{p_video_id:item.id}).then(result=>{setCount(likeCount,result?.likes??result?.like_count??0);setCount(viewCount,result?.views??result?.view_count??0);viewCount.dataset.count=String(result?.views??result?.view_count??0)}).catch(()=>{});
  });
  modal.hidden=false;document.body.classList.add('gn-reel-viewer-open');rail.scrollTop=rail.children[activeIndex].offsetTop;
  if(observer)observer.disconnect();
  observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
   const page=entry.target;if(entry.isIntersecting&&entry.intersectionRatio>=.65){
    activeIndex=Number(page.dataset.index);const v=page.querySelector('video');items.forEach((it,i)=>{const other=rail.children[i]?.querySelector('video');if(other&&other!==v)other.pause()});
    v.play().catch(()=>{});
    const id=items[activeIndex].id,views=page.querySelector('.gn-viewer-views b');if(views)recordView(items[activeIndex],views);
   }else if(!entry.isIntersecting)page.querySelector('video')?.pause();
  }),{root:rail,threshold:[.2,.65,.9]});
  Array.from(rail.children).forEach(page=>observer.observe(page));
  const current=rail.children[activeIndex];if(current){current.querySelector('video')?.play().catch(()=>{});const views=current.querySelector('.gn-viewer-views b');if(views)recordView(items[activeIndex],views)}
 };
 const close=()=>{if(!modal||modal.hidden)return;if(observer)observer.disconnect();rail.querySelectorAll('video').forEach(v=>v.pause());modal.hidden=true;document.body.classList.remove('gn-reel-viewer-open')};
 const bindCard=card=>{
  if(card.dataset.viewerBound==='1')return;
  card.dataset.viewerBound='1';
  card.setAttribute('role','button');card.setAttribute('tabindex','0');
  card.setAttribute('aria-label','Buka video '+(card.querySelector('h3')?.textContent||'GoO Ninks'));
  const launch=()=>{const index=Array.from(feed.querySelectorAll('.gn-reel-card')).indexOf(card);const item=cards()[index];if(item)location.href='/story-reels.html#reel-'+encodeURIComponent(item.id)};
  card.addEventListener('click',e=>{
   if(e.target.closest('button'))return;
   e.preventDefault();e.stopPropagation();launch();
  });
  card.addEventListener('keydown',e=>{
   if((e.key==='Enter'||e.key===' ')&&!e.target.closest('button')){
    e.preventDefault();e.stopPropagation();launch();
   }
  });
 };
 const mo=new MutationObserver(()=>feed.querySelectorAll('.gn-reel-card').forEach(bindCard));
 mo.observe(feed,{childList:true,subtree:true});
 feed.querySelectorAll('.gn-reel-card').forEach(bindCard);
});
})();