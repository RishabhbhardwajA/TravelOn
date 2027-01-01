const names = ['Honey Glass','Terra','Linen','Ember','The Edit']
const stays = [
 [6,'Palm Court','Candolim, Goa',8450,'Pools'],
 [3,'Cedar Lodge','Gulmarg, Kashmir',6300,'Mountains'],
 [9,'The Courtyard','Jaipur, Rajasthan',5800,'Rooms'],
 [11,'Casa Alba','Assagao, Goa',9200,'Pools'],
 [0,'Pine Hollow','Manali, Himachal',4350,'Mountains'],
 [8,'The Garden Room','Coorg, Karnataka',3950,'Rooms'],
 [10,'Lagoon House','Malé, Maldives',14500,'Beach'],
 [5,'Cliffside Retreat','Varkala, Kerala',7800,'Beach'],
 [7,'The Pavilion','Udaipur, Rajasthan',8900,'Pools'],
 [4,'Rust Cottage','Ooty, Tamil Nadu',4100,'Mountains'],
 [12,'Villa Sol','Alibaug, Maharashtra',7200,'Pools'],
 [13,'The White House','Anjuna, Goa',9500,'Beach']
]
const paths={
 logo:'M1 19 9 5l8 14H1Zm11-9 3-5 8 14h-3M6 19l3-5 3 5',
 heart:'M12 21 3.7 13C-3 6 6 0 12 7 18 0 27 6 20.3 13Z',
 search:'M17 17 22 22M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
 pin:'M12 22S4 14 4 10a8 8 0 1 1 16 0c0 4-8 12-8 12Zm3-12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 filter:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm6 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
 arrow:'M3 12h18m-7-7 7 7-7 7',
 user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21a8 7 0 0 1 16 0',
 menu:'M3 8h18M3 16h18'
}
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`
const photo=i=>`<img src="photos/${photos[i]}" alt="">`
const saved=new Set()
const $=s=>document.querySelector(s)
let v,slide,category,term,limit,wishlist
const price=s=>'₹'+s[3].toLocaleString('en-IN')
function show(content){
 $('dialog section').innerHTML=content
 $('dialog').showModal()
}
function detail(i){
 const s=stays[i]
 show(`${photo(s[0])}<h2>${s[1]}</h2>${s[2]} · ${s[4]}<p>${price(s)} / night</p><button class="solid" onclick="save(${i});detail(${i})">${saved.has(i)?'Remove from wishlist':'Save to wishlist'}</button>`)
}
function save(i){
 if(saved.has(i))saved.delete(i)
 else saved.add(i)
 results()
}
function filters(){
 show(`<h2>Nightly budget</h2><input type="range" min="4000" max="15000" step="100" value="${limit}" oninput="this.nextElementSibling.textContent='Up to ₹'+Number(this.value).toLocaleString('en-IN')"><p>Up to ₹${limit.toLocaleString('en-IN')}</p><button class="solid" onclick="limit=+document.querySelector('dialog input').value;document.querySelector('dialog').close();browse()">Show stays</button>`)
}
function browse(){
 results()
 $('#list').scrollIntoView({behavior:'smooth'})
}
function results(){
 const cats=['All stays','Pools','Mountains','Rooms','Beach']
 $('#tools').innerHTML=cats.map((c,i)=>`<button class="${category===i?'solid':''}" onclick="category=${i};results()">${c}</button>`).join('')+`<button onclick="filters()">${icon('filter')} ${limit<15000?'₹'+limit:'Filters'}</button>`
 const order=[[],[2,1,3,4],[0,4,7,5],[4,3,2,0],[0,5,8,2],[6,1,2,0]][v]
 const ids=[...new Set([...order,...stays.keys()])].filter(i=>{
 const s=stays[i]
 return (!wishlist||saved.has(i))&&s[3]<=limit&&(!category||s[4]===cats[category])&&s.join(' ').toLowerCase().includes(term)
 })
 $('#heading').textContent=wishlist?'Your wishlist':term||category||limit<15000?'Matching stays':['','Popular stays','Handpicked stays','Explore stays','More escapes','The collection'][v]
 $('#reset').hidden=!(wishlist||term||category||limit<15000)
 $('#grid').innerHTML=ids.map(i=>{
 const s=stays[i]
 return `<article><button class="tile" onclick="detail(${i})">${photo(s[0])}<span class="info"><b>${s[1]}</b><small>★ 4.${98-i}</small><span>${s[2]}</span><strong>${price(s)} <em>/ night</em></strong></span></button><button aria-label="Save ${s[1]}" aria-pressed="${saved.has(i)}" class="save glass" onclick="save(${i})">${icon('heart')}</button></article>`
 }).join('')||'<p>No stays to show yet. Try All stays or clear your filters.</p>'
}
function feature(delta=0){
 slide=(slide+delta+4)%4
 const i=[[],[0,1,6,2],[2,0,4,7],[],[1,4,0,6],[6,0,1,2]][v][slide]
 const s=stays[i]
 $('#scene').innerHTML=photo(s[0])+`<div class="caption"><button onclick="detail(${i})">${icon('pin')} ${s[2]}</button><button class="glass" aria-label="Previous" onclick="feature(-1)">${icon('arrow')}</button><button class="glass" aria-label="Next" onclick="feature(1)">${icon('arrow')}</button></div>`
 if(v===4)$('h1').textContent=s[1]
}
function resetList(){
 term='';category=0;limit=15000;wishlist=false
 $('#query').value=''
 results()
}
function render(){
 v=Number(location.hash.slice(1))
 if(![1,2,3,4,5].includes(v))v=1
 slide=0
 document.body.className='v'+v
 $('nav').innerHTML=names.map((n,i)=>`<a href="#${i+1}" class="${v===i+1?'active':''}">0${i+1} <span>${n}</span></a>`).join('')
 const search=`<form class="glass" onsubmit="event.preventDefault();term=document.querySelector('#query').value.trim().toLowerCase();wishlist=false;browse()">${icon('pin')}<input id="query" type="search" placeholder="Search destinations or stays" aria-label="Search destinations or stays"><button class="solid">${icon('search')}<span>Search</span></button></form>`
 const header=`<header><button class="brand" onclick="render()">${icon('logo')}TravelOn</button>${v===3?search:''}<button class="explore" onclick="resetList();browse()">Explore</button><button class="wish" onclick="resetList();wishlist=true;browse()">${icon('heart')}<span>Wishlist</span></button><button class="glass profile" aria-label="Menu" onclick="show('<h2>TravelOn</h2><p>Design preview with sample stays. Account and booking features are available in the main app.</p>')">${icon('menu')}${icon('user')}</button></header>`
 const hero=v===3?'':`<div class="hero"><div id="scene"></div><div class="copy"><aside>${['','TRAVELON COLLECTION','BOUTIQUE STAYS','', 'FEATURED ESCAPE','THE TRAVEL JOURNAL'][v]}</aside><h1>${['','Find your <i>escape.</i>','A place to <br>stay <i>awhile.</i>','','','Weekend<br><i>getaways.</i>'][v]}</h1>${v===4?'<button class="solid" onclick="detail([1,4,0,6][slide])">View stay '+icon('arrow')+'</button>':search}</div>${v===5?'<div class="extra">'+photo(9)+photo(0)+'</div>':''}</div>`
 $('main').innerHTML=header+hero+`<section id="list">${v===4?search:''}<div class="row"><h2 id="heading"></h2><button id="reset" onclick="resetList()">Clear all</button><div id="tools"></div></div><div id="grid"></div></section>`
 if(v!==3)feature()
 resetList()
 window.scrollTo(0,0)
}
window.onhashchange=render
render()
