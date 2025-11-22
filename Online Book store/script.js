// === BookBarn Frontend (vanilla JS) ===
// Features:
// - Product detail modal
// - Categories & filters
// - Login / Signup (frontend only, localStorage)
// - Admin panel (add / edit / delete books in localStorage)
// - Cart persistence in localStorage
// - Checkout flow → saves orders to localStorage
// - Smooth UI animations & responsive

/* -----------------------
   Utilities & Storage
   ----------------------- */
const LS_KEYS = { BOOKS: 'bb_books', CART: 'bb_cart', USERS: 'bb_users', AUTH: 'bb_auth', ORDERS: 'bb_orders' };

const sampleBooks = [
  { id: genId(), title: "The Midnight Library", author: "Matt Haig", price: 399, rating: 4.1, category: "Fiction", cover: "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?q=60&w=500&auto=format&fit=crop" },
  { id: genId(), title: "Sapiens", author: "Yuval Noah Harari", price: 599, rating: 4.6, category: "Non-fiction", cover: "https://images.unsplash.com/photo-1512820790803-83ca734da794?q=60&w=500&auto=format&fit=crop" },
  { id: genId(), title: "The Kite Runner", author: "Khaled Hosseini", price: 299, rating: 4.3, category: "Fiction", cover: "https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?q=60&w=500&auto=format&fit=crop" },
  { id: genId(), title: "Educated", author: "Tara Westover", price: 499, rating: 4.5, category: "Memoir", cover: "https://images.unsplash.com/photo-1528207776546-365bb710ee93?q=60&w=500&auto=format&fit=crop" }
  
];

function save(key, v){ localStorage.setItem(key, JSON.stringify(v)); }
function load(key){ try { return JSON.parse(localStorage.getItem(key)); } catch(e){ return null; } }
function genId(){ return 'id_' + Math.random().toString(36).slice(2,9); }

// init storage
if(!load(LS_KEYS.BOOKS)) save(LS_KEYS.BOOKS, sampleBooks);
if(!load(LS_KEYS.USERS)) save(LS_KEYS.USERS, [{ id: genId(), username: 'admin', password: 'admin', isAdmin: true }]);
if(!load(LS_KEYS.CART)) save(LS_KEYS.CART, {});
if(!load(LS_KEYS.ORDERS)) save(LS_KEYS.ORDERS, []);

/* -----------------------
   Elements
   ----------------------- */
const bookGrid = document.getElementById('bookGrid');
const categoryFilter = document.getElementById('categoryFilter');
const sortSelect = document.getElementById('sortSelect');
const searchInput = document.getElementById('search');
const cartBtn = document.getElementById('cartBtn');
const cartCount = document.getElementById('cartCount');
const cartPanel = document.getElementById('cartPanel');
const cartItemsDiv = document.getElementById('cartItems');
const cartTotalEl = document.getElementById('cartTotal');
const clearCartBtn = document.getElementById('clearCart');
const checkoutBtn = document.getElementById('checkoutBtn');

const productModal = document.getElementById('productModal');
const productDetails = document.getElementById('productDetails');

const authModal = document.getElementById('authModal');
const authBody = document.getElementById('authBody');
const openLogin = document.getElementById('openLogin');
const openSignup = document.getElementById('openSignup');
const authArea = document.getElementById('authArea');
const userArea = document.getElementById('userArea');
const userLabel = document.getElementById('userLabel');
const logoutBtn = document.getElementById('logoutBtn');
const openAdmin = document.getElementById('openAdmin');
const openAdminPanel = document.getElementById('openAdminPanel');
const adminPanel = document.getElementById('adminPanel');
const adminList = document.getElementById('adminList');

const checkoutModal = document.getElementById('checkoutModal');
const checkoutForm = document.getElementById('checkoutForm');

document.getElementById('year').innerText = new Date().getFullYear();

/* -----------------------
   State helpers
   ----------------------- */
function getBooks(){ return load(LS_KEYS.BOOKS) || []; }
function setBooks(b){ save(LS_KEYS.BOOKS, b); }
function getCart(){ return load(LS_KEYS.CART) || {}; }
function setCart(c){ save(LS_KEYS.CART, c); updateCartUI(); }
function getUsers(){ return load(LS_KEYS.USERS) || []; }
function setUsers(u){ save(LS_KEYS.USERS, u); }
function getAuth(){ return load(LS_KEYS.AUTH) || null; }
function setAuth(a){ save(LS_KEYS.AUTH, a); }
function getOrders(){ return load(LS_KEYS.ORDERS) || []; }
function setOrders(o){ save(LS_KEYS.ORDERS, o); }

/* -----------------------
   Render initial UI
   ----------------------- */
function populateCategories(){
  const books = getBooks();
  const cats = ['All', ...new Set(books.map(b=>b.category))];
  categoryFilter.innerHTML = cats.map(c=>`<option value="${c}">${c}</option>`).join('');
}
function renderBooks(){
  const books = getBooks();
  let list = books.slice();

  // filters
  const cat = categoryFilter.value || 'All';
  if(cat !== 'All') list = list.filter(b=>b.category === cat);

  const q = searchInput.value.trim().toLowerCase();
  if(q) list = list.filter(b => b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q));

  // TODO: add more filter checkboxes (bestseller/new/sale) - simple placeholders
  // sorting
  const sort = sortSelect.value;
  if(sort === 'price-asc') list.sort((a,b)=>a.price-b.price);
  if(sort === 'price-desc') list.sort((a,b)=>b.price-a.price);
  if(sort === 'rating') list.sort((a,b)=>b.rating-b.rating);

  bookGrid.innerHTML = list.map(bookCardHTML).join('') || '<div class="empty">No books found.</div>';
  attachCardListeners();
}
function bookCardHTML(b){
  return `
    <div class="card" data-id="${b.id}">
      <img src="${b.cover||''}" alt="${escapeHtml(b.title)}">
      <h4>${escapeHtml(b.title)}</h4>
      <div class="meta">${escapeHtml(b.author)} • <strong>₹${b.price}</strong></div>
      <div class="row">
        <div class="meta">⭐ ${b.rating||4}</div>
        <div>
          <button class="btn addBtn" data-add="${b.id}">Add</button>
          <button class="btn ghost detailsBtn" data-id="${b.id}">Details</button>
        </div>
      </div>
    </div>`;
}
function attachCardListeners(){
  // add buttons
  document.querySelectorAll('.addBtn').forEach(btn=>{
    btn.onclick = (e) => {
      const id = e.currentTarget.dataset.add;
      addToCart(id);
      pulseCart();
    };
  });
  document.querySelectorAll('.detailsBtn').forEach(btn=>{
    btn.onclick = (e)=> openProductModal(e.currentTarget.dataset.id);
  });
  document.querySelectorAll('.card img').forEach(img=>{
    img.onclick = ()=> img.parentElement.querySelector('.detailsBtn').click();
  });
}

/* -----------------------
   Product modal
   ----------------------- */
function openProductModal(id){
  const b = getBooks().find(x=>x.id===id);
  if(!b) return;
  productDetails.innerHTML = `
    <div style="display:flex;gap:18px;align-items:flex-start">
      <img src="${b.cover||''}" style="width:160px;height:220px;object-fit:cover;border-radius:8px" />
      <div style="flex:1">
        <h2 style="margin:0 0 6px">${escapeHtml(b.title)}</h2>
        <div class="meta">${escapeHtml(b.author)} • ${escapeHtml(b.category)}</div>
        <p style="margin:10px 0">${escapeHtml(b.description || 'No description available.')}</p>
        <div style="margin-top:12px" class="row">
          <div><strong>₹${b.price}</strong></div>
          <div>
            <button class="btn" id="modalAdd" data-id="${b.id}">Add to cart</button>
            <button class="btn ghost" id="modalBuy">Buy now</button>
          </div>
        </div>
      </div>
    </div>
  `;
  productModal.classList.remove('hidden');

  document.getElementById('modalAdd').onclick = ()=> { addToCart(b.id); productModal.classList.add('hidden'); };
  document.getElementById('modalBuy').onclick = ()=> { productModal.classList.add('hidden'); openCheckout(); };
}

/* -----------------------
   Cart
   ----------------------- */
function addToCart(id){
  const c = getCart();
  c[id] = (c[id] || 0) + 1;
  setCart(c);
}
function removeFromCart(id){
  const c = getCart();
  delete c[id];
  setCart(c);
}
function changeQty(id, qty){
  const c = getCart();
  if(qty<=0) delete c[id]; else c[id]=qty;
  setCart(c);
}
function updateCartUI(){
  const c = getCart();
  const books = getBooks();
  const entries = Object.keys(c).map(id=>{
    const book = books.find(b=>b.id===id);
    return { id, book, qty: c[id] };
  }).filter(x=>x.book);

  cartItemsDiv.innerHTML = entries.length ? entries.map(e=>`
    <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px">
      <img src="${e.book.cover||''}" style="width:56px;height:74px;object-fit:cover;border-radius:6px"/>
      <div style="flex:1">
        <div style="font-weight:600">${escapeHtml(e.book.title)}</div>
        <div class="meta">₹${e.book.price} × ${e.qty}</div>
        <div style="margin-top:6px">
          <button class="btn ghost" data-dec="${e.id}">-</button>
          <button class="btn ghost" data-inc="${e.id}">+</button>
          <button class="btn ghost" data-rem="${e.id}">Remove</button>
        </div>
      </div>
      <div>₹${e.book.price * e.qty}</div>
    </div>`).join('') : '<div class="meta">Your cart is empty.</div>';

  // attach cart buttons
  cartItemsDiv.querySelectorAll('[data-inc]').forEach(btn=> btn.onclick = ()=> { changeQty(btn.dataset.inc, getCart()[btn.dataset.inc]+1); });
  cartItemsDiv.querySelectorAll('[data-dec]').forEach(btn=> btn.onclick = ()=> { changeQty(btn.dataset.dec, (getCart()[btn.dataset.dec]||1)-1); });
  cartItemsDiv.querySelectorAll('[data-rem]').forEach(btn=> btn.onclick = ()=> { removeFromCart(btn.dataset.rem); });

  const total = entries.reduce((s,e)=>s + e.book.price * e.qty, 0);
  cartTotalEl.innerText = total || 0;
  cartCount.innerText = entries.reduce((s,e)=>s+e.qty,0) || 0;
}

/* -----------------------
   Authentication (frontend)
   ----------------------- */
function showAuthForm(mode='login'){
  authBody.innerHTML = mode === 'login' ? `
    <h3>Login</h3>
    <form id="loginForm">
      <input id="loginUser" placeholder="Username" required />
      <input id="loginPass" placeholder="Password" type="password" required />
      <div class="form-actions">
        <button class="btn">Login</button>
        <button type="button" class="btn ghost" id="toSignup">Create account</button>
      </div>
    </form>` :
    `<h3>Sign up</h3>
    <form id="signupForm">
      <input id="suUser" placeholder="Username" required />
      <input id="suPass" placeholder="Password" type="password" required />
      <label style="font-size:13px"><input id="isAdminCheck" type="checkbox"/> Register as admin</label>
      <div class="form-actions">
        <button class="btn">Sign up</button>
        <button type="button" class="btn ghost" id="toLogin">Have account?</button>
      </div>
    </form>`;

  authModal.classList.remove('hidden');

  // bind events
  const lf = document.getElementById('loginForm');
  if(lf) lf.onsubmit = (e)=> { e.preventDefault(); login(document.getElementById('loginUser').value, document.getElementById('loginPass').value); };

  const sf = document.getElementById('signupForm');
  if(sf) sf.onsubmit = (e)=> { e.preventDefault(); signup(document.getElementById('suUser').value, document.getElementById('suPass').value, document.getElementById('isAdminCheck').checked); };

  document.getElementById('toSignup')?.addEventListener('click', ()=> showAuthForm('signup'));
  document.getElementById('toLogin')?.addEventListener('click', ()=> showAuthForm('login'));
}
function login(u,p){
  const users = getUsers();
  const found = users.find(x=>x.username===u && x.password===p);
  if(!found){ alert('Invalid credentials'); return; }
  setAuth({ id: found.id, username: found.username, isAdmin: !!found.isAdmin });
  authModal.classList.add('hidden');
  refreshAuthUI();
}
function signup(u,p,isAdmin){
  const users = getUsers();
  if(users.find(x=>x.username===u)){ alert('Username taken'); return; }
  const user = { id: genId(), username: u, password: p, isAdmin: !!isAdmin };
  users.push(user); setUsers(users);
  setAuth({ id: user.id, username: user.username, isAdmin: user.isAdmin });
  authModal.classList.add('hidden');
  refreshAuthUI();
}
function logout(){
  setAuth(null); refreshAuthUI();
}
function refreshAuthUI(){
  const auth = getAuth();
  if(auth){
    authArea.classList.add('hidden');
    userArea.classList.remove('hidden');
    userLabel.innerText = auth.username;
    if(auth.isAdmin) { document.getElementById('openAdmin').classList.remove('hidden'); openAdminPanel.classList.remove('hidden'); }
    else { document.getElementById('openAdmin').classList.add('hidden'); openAdminPanel.classList.add('hidden'); }
  } else {
    authArea.classList.remove('hidden');
    userArea.classList.add('hidden');
  }
}

/* -----------------------
   Admin panel
   ----------------------- */
function openAdminPanelUI(){
  if(!getAuth() || !getAuth().isAdmin){ alert('Admin access only'); return; }
  adminPanel.classList.remove('hidden');
  renderAdminList();
  // fill form
  document.getElementById('adminForm').onsubmit = function(e){
    e.preventDefault();
    const id = document.getElementById('bookId').value;
    const title = document.getElementById('titleInput').value.trim();
    const author = document.getElementById('authorInput').value.trim();
    const category = document.getElementById('categoryInput').value.trim() || 'General';
    const price = parseFloat(document.getElementById('priceInput').value) || 0;
    const rating = parseFloat(document.getElementById('ratingInput').value) || 4.0;
    const cover = document.getElementById('coverInput').value.trim();

    let books = getBooks();
    if(id){
      // update
      books = books.map(b => b.id === id ? { ...b, title, author, category, price, rating, cover } : b);
    } else {
      books.unshift({ id: genId(), title, author, category, price, rating, cover });
    }
    setBooks(books);
    populateCategories(); renderBooks(); renderAdminList();
    this.reset();
    document.getElementById('bookId').value = '';
  };

  document.getElementById('resetAdmin').onclick = ()=> { document.getElementById('adminForm').reset(); document.getElementById('bookId').value = ''; };
}
function renderAdminList(){
  const books = getBooks();
  adminList.innerHTML = books.map(b=>`
    <div style="display:flex;gap:12px;align-items:center;padding:10px;border-radius:8px;margin-bottom:8px;background:#fbfbff">
      <img src="${b.cover||''}" style="width:56px;height:72px;object-fit:cover;border-radius:6px">
      <div style="flex:1">
        <div style="font-weight:600">${escapeHtml(b.title)}</div>
        <div class="meta">${escapeHtml(b.author)} • ${escapeHtml(b.category)} • ₹${b.price}</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px">
        <button class="btn" data-edit="${b.id}">Edit</button>
        <button class="btn ghost" data-del="${b.id}">Delete</button>
      </div>
    </div>`).join('');

  adminList.querySelectorAll('[data-edit]').forEach(btn=> btn.onclick = ()=> {
    const id = btn.dataset.edit;
    const b = getBooks().find(x=>x.id===id);
    if(!b) return;
    document.getElementById('bookId').value = b.id;
    document.getElementById('titleInput').value = b.title;
    document.getElementById('authorInput').value = b.author;
    document.getElementById('categoryInput').value = b.category;
    document.getElementById('priceInput').value = b.price;
    document.getElementById('ratingInput').value = b.rating;
    document.getElementById('coverInput').value = b.cover;
  });

  adminList.querySelectorAll('[data-del]').forEach(btn=> btn.onclick = ()=> {
    if(!confirm('Delete this book?')) return;
    const id = btn.dataset.del;
    const books = getBooks().filter(x=>x.id!==id);
    setBooks(books); renderAdminList(); populateCategories(); renderBooks();
  });
}

/* -----------------------
   Checkout
   ----------------------- */
function openCheckout(){
  if(!Object.keys(getCart()).length){ alert('Cart empty'); return; }
  checkoutModal.classList.remove('hidden');
}
function placeOrder(evt){
  evt.preventDefault();
  const fullname = document.getElementById('fullname').value.trim();
  const email = document.getElementById('email').value.trim();
  const address = document.getElementById('address').value.trim();
  const cart = getCart();
  const books = getBooks();
  const items = Object.keys(cart).map(id=>({ book: books.find(b=>b.id===id), qty: cart[id] })).filter(x=>x.book);
  if(!items.length){ alert('Cart empty'); checkoutModal.classList.add('hidden'); return; }

  const total = items.reduce((s,i)=> s + i.book.price * i.qty, 0);
  const order = { id: genId(), name: fullname, email, address, items, total, date: new Date().toISOString() };
  const orders = getOrders(); orders.push(order); setOrders(orders);
  // clear cart
  setCart({});
  checkoutModal.classList.add('hidden');
  alert('Order placed! (saved locally)');
}

/* -----------------------
   Events & bindings
   ----------------------- */
document.addEventListener('click', function(e){
  if(e.target.matches('[data-close]') || e.target.closest('[data-close]')) {
    productModal.classList.add('hidden'); authModal.classList.add('hidden'); adminPanel.classList.add('hidden'); checkoutModal.classList.add('hidden');
  }
  if(e.target.matches('[data-close-panel]')) cartPanel.classList.add('hidden');
});
cartBtn.onclick = ()=> cartPanel.classList.toggle('hidden');
openLogin.onclick = ()=> showAuthForm('login');
openSignup.onclick = ()=> showAuthForm('signup');
logoutBtn.onclick = ()=> logout();
openAdmin.onclick = ()=> openAdminPanelUI();
openAdminPanel.onclick = ()=> openAdminPanelUI();

searchInput.oninput = debounce(()=> renderBooks(), 180);
categoryFilter.onchange = ()=> renderBooks();
sortSelect.onchange = ()=> renderBooks();

clearCartBtn.onclick = ()=> { if(confirm('Clear cart?')) setCart({}); };
checkoutBtn.onclick = ()=> openCheckout();

checkoutForm.onsubmit = placeOrder;
document.getElementById('cancelCheckout').onclick = ()=> checkoutModal.classList.add('hidden');

productModal.addEventListener('click', (e)=> { if(e.target === productModal) productModal.classList.add('hidden'); });
authModal.addEventListener('click', (e)=> { if(e.target === authModal) authModal.classList.add('hidden'); });
adminPanel.addEventListener('click', (e)=> { if(e.target === adminPanel) adminPanel.classList.add('hidden'); });
checkoutModal.addEventListener('click', (e)=> { if(e.target === checkoutModal) checkoutModal.classList.add('hidden'); });

/* -----------------------
   Helpers & small effects
   ----------------------- */
function pulseCart(){ cartBtn.animate([{ transform:'scale(1)'},{ transform:'scale(1.08)'},{ transform:'scale(1)' }],{ duration:220 }); }
function escapeHtml(s){ if(!s) return ''; return String(s).replace(/[&<>"']/g, c=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"}[c])); }
function debounce(fn, wait){ let t; return function(...a){ clearTimeout(t); t = setTimeout(()=> fn.apply(this,a), wait); }; }

/* -----------------------
   Initial load
   ----------------------- */
populateCategories();
renderBooks();
updateCartUI();
refreshAuthUI();

/* Expose some functions for modal buttons (cleaner than inline attributes) */
window.addToCart = addToCart;
window.openProductModal = openProductModal;
window.openAdminPanelUI = openAdminPanelUI;
window.showAuthForm = showAuthForm;
