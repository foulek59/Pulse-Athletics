const $ = s => document.querySelector(s);
let products = [], cart = JSON.parse(localStorage.getItem('pulse-cart') || '[]');
const money = cents => (cents/100).toLocaleString('fr-FR',{style:'currency',currency:'EUR'});
async function init(){
  try { const r=await fetch('/api/products'); products=await r.json(); renderProducts(); renderCart(); }
  catch { $('#products').innerHTML='<p>La boutique est momentanément indisponible.</p>'; }
}
function renderProducts(){ $('#products').innerHTML=products.map((p,i)=>`<article class="product"><div class="product-art"><span class="tag">${p.badge}</span><span class="product-symbol">${['↗','≈','⤴','⌁','◉','✳'][i%6]}</span></div><div class="product-info"><h3>${p.name}</h3><p>${p.description}</p><div class="product-row"><span class="price">${money(p.price)}</span><button class="add" data-add="${p.id}">Ajouter +</button></div></div></article>`).join('');
 document.querySelectorAll('[data-add]').forEach(b=>b.addEventListener('click',()=>add(b.dataset.add))); }
function save(){localStorage.setItem('pulse-cart',JSON.stringify(cart));renderCart()}
function add(id){const line=cart.find(x=>x.id===id);if(line)line.quantity=Math.min(10,line.quantity+1);else cart.push({id,quantity:1});save();openCart()}
function change(id,delta){const line=cart.find(x=>x.id===id);if(!line)return;line.quantity+=delta;if(line.quantity<=0)cart=cart.filter(x=>x.id!==id);save()}
function renderCart(){const count=cart.reduce((s,x)=>s+x.quantity,0);$('#cart-count').textContent=count;const detailed=cart.map(x=>({...x,product:products.find(p=>p.id===x.id)})).filter(x=>x.product);const subtotal=detailed.reduce((s,x)=>s+x.product.price*x.quantity,0);$('#subtotal').textContent=money(subtotal);$('#cart-items').innerHTML=detailed.length?detailed.map(x=>`<div class="cart-line"><div><strong>${x.product.name}</strong><small>${money(x.product.price)} · ${x.product.category}</small></div><div class="qty"><button data-minus="${x.id}">−</button><span>${x.quantity}</span><button data-plus="${x.id}">+</button></div></div>`).join(''):'<p style="color:#777;padding:25px 0">Ton panier est encore vide.</p>';document.querySelectorAll('[data-minus]').forEach(b=>b.onclick=()=>change(b.dataset.minus,-1));document.querySelectorAll('[data-plus]').forEach(b=>b.onclick=()=>change(b.dataset.plus,1));}
function openCart(){$('#cart').classList.add('open');$('#overlay').classList.remove('hidden')}
function closeCart(){$('#cart').classList.remove('open');$('#overlay').classList.add('hidden')}
$('#open-cart').onclick=openCart;$('#close-cart').onclick=closeCart;$('#overlay').onclick=closeCart;
$('#checkout').onclick=async()=>{const error=$('#cart-error');error.textContent='';if(!cart.length){error.textContent='Ajoute au moins un article.';return}const button=$('#checkout');button.disabled=true;button.textContent='Préparation du paiement…';try{const r=await fetch('/api/create-checkout-session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({items:cart})});const data=await r.json();if(!r.ok)throw new Error(data.error||'Erreur de paiement');location.href=data.url;}catch(e){error.textContent=e.message;}finally{button.disabled=false;button.innerHTML='Paiement sécurisé <span>→</span>'}};
init();
