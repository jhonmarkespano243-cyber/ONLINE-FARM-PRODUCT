/* ==========================================================
   FARM PRODUCTS ONLINE  -  app.js
   How this file is organised:
     1. Images          5. Small helpers
     2. Product data    6. Reusable pieces (icons, cards, nav)
     3. Filter options  7. Screens (what each page looks like)
     4. App state       8. Actions (what each button does)
                        9. Event listeners + start-up
   ========================================================== */


/* ---------- 1. IMAGES (files inside the "images" folder) ---------- */
const IMAGES = {
  logo:     'images/logo.png',
  farmer:   'images/farmer.jpg',
  basket:   'images/basket.jpg',
  tomatoes: 'images/tomatoes.jpg',
  spinach:  'images/spinach.jpg',
  rice:     'images/rice.jpg',
  eggs:     'images/eggs.jpg',
  mangoes:  'images/mangoes.jpg',
};


/* ---------- 2. PRODUCT DATA (edit or add products here) ---------- */
const PRODUCTS = [
  { id: 1, name: 'Fresh Tomatoes', category: 'Veggies', price: 35, image: 'tomatoes',
    farm: 'Juan’s Farm', location: 'Pajo', inStock: true,
    description: 'Ripe, juicy tomatoes picked this morning from local farms.',
    nutrition: ['Vitamin C', 'Lycopene', 'Potassium'] },

  { id: 2, name: 'Organic Spinach', category: 'Veggies', price: 48, image: 'spinach',
    farm: 'Maria’s Greens', location: 'Consolacion', inStock: true,
    description: 'Tender organic spinach, grown without chemicals and cut fresh.',
    nutrition: ['Iron', 'Vitamin K', 'Folate'] },

  { id: 3, name: 'White Rice', category: 'Rice', price: 70, image: 'rice',
    farm: 'Santos Rice Farm', location: 'Cordova', inStock: true,
    description: 'Clean, fragrant white rice, freshly milled.',
    nutrition: ['Carbohydrates', 'Manganese', 'Energy'] },

  { id: 4, name: 'White Eggs', category: 'Eggs', price: 70, image: 'eggs',
    farm: 'Dela Cruz Poultry', location: 'Liloan', inStock: false,   // out of stock on purpose (demo)
    description: 'Farm eggs collected daily from free-range hens.',
    nutrition: ['Protein', 'Vitamin B12', 'Choline'] },

  { id: 5, name: 'Freshly Harvested Mangoes', category: 'Fruits', price: 65, image: 'mangoes',
    farm: 'Juan’s Farm', location: 'Pajo', inStock: true,
    description: 'Freshly harvested today, sweet and ripe, directly from local farms.',
    nutrition: ['Vitamin A', 'Vitamin C', 'Fiber'] },
];


/* ---------- 3. FILTER & SORT OPTIONS ---------- */
const CATEGORIES   = ['All', 'Veggies', 'Fruits', 'Rice', 'Eggs'];
const PRICE_RANGES = [                       // [min, max, label shown on screen]
  [0, 1000000, '₱0 - ₱500+'],
  [0, 50,      '₱0 - ₱50'],
  [50, 100,    '₱50 - ₱100'],
];
const SORT_OPTIONS = ['Popular', 'Price: Low to High', 'Price: High to Low', 'Name A-Z'];


/* ---------- 4. APP STATE (everything the app remembers) ---------- */
const state = {
  screen: 'login',        // which page is showing
  userName: null,         // null = logged out
  role: 'Customer',       // Customer or Farmer
  productId: null,        // product open on the detail page
  quantity: 1,            // quantity chosen on the detail page
  showAdded: false,       // shows the "Added!" bubble
  category: 'All',        // products filters
  priceRangeIndex: 0,
  inStockOnly: false,
  sortIndex: 0,
  searchText: '',
  farmFilter: '',
  cart: {},               // { productId: quantity }
  favorites: {},          // { productId: true }
  orders: [],             // list of placed orders
};

// These parts are saved in the browser so they survive a refresh.
const SAVED_KEYS = ['userName', 'role', 'cart', 'favorites', 'orders'];

function saveState() {
  try {
    const data = {};
    SAVED_KEYS.forEach(key => data[key] = state[key]);
    localStorage.setItem('farmApp', JSON.stringify(data));
  } catch (e) { /* storage not available: ignore */ }
}

function loadState() {
  try {
    Object.assign(state, JSON.parse(localStorage.getItem('farmApp') || '{}'));
    if (state.userName) state.screen = 'home';   // already logged in
  } catch (e) { /* nothing saved yet */ }
}


/* ---------- 5. SMALL HELPERS ---------- */
const $ = selector => document.querySelector(selector);

// Makes user-typed text safe to put inside HTML.
function escapeHtml(text) {
  return String(text).replace(/[&<>"]/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

const findProduct = id => PRODUCTS.find(p => p.id == id);
const cartCount   = () => Object.values(state.cart).reduce((sum, n) => sum + n, 0);
const cartTotal   = () => Object.keys(state.cart)
                            .reduce((sum, id) => sum + findProduct(id).price * state.cart[id], 0);

// Small message that pops up for 1.8 seconds.
function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.className = 'show';
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.className = '', 1800);
}

// Switch to another screen (optionally changing some state first).
function goTo(screen, changes = {}) {
  Object.assign(state, changes);
  state.screen = screen;
  render();
  if ($('.screen')) $('.screen').scrollTop = 0;
}

// Products that match the current search, filters and sort.
function getVisibleProducts() {
  const [minPrice, maxPrice] = PRICE_RANGES[state.priceRangeIndex];
  const list = PRODUCTS.filter(p =>
    (state.category === 'All' || p.category === state.category) &&
    p.price >= minPrice && p.price <= maxPrice &&
    (!state.inStockOnly || p.inStock) &&
    (!state.farmFilter || p.farm === state.farmFilter) &&
    p.name.toLowerCase().includes(state.searchText.toLowerCase())
  );
  if (state.sortIndex === 1) list.sort((a, b) => a.price - b.price);
  if (state.sortIndex === 2) list.sort((a, b) => b.price - a.price);
  if (state.sortIndex === 3) list.sort((a, b) => a.name.localeCompare(b.name));
  return list;
}

// Opens a pop-up sheet from the bottom; tapping the dark area closes it.
function openModal(innerHtml) {
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.innerHTML = `<div>${innerHtml}</div>`;
  modal.onclick = event => { if (event.target === modal) modal.remove(); };
  $('#app').appendChild(modal);
  return modal;
}


/* ---------- 6. REUSABLE PIECES ---------- */
const ICON_PATHS = {
  back:   '<path d="M15 5l-7 7 7 7"/>',
  cart:   '<path d="M3 4h3l2.5 11h10l2-8H7"/><circle cx="9" cy="20" r="1.3"/><circle cx="18" cy="20" r="1.3"/>',
  user:   '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.5 3.5-7 8-7s8 2.5 8 7"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  chat:   '<path d="M4 5h16v11H9l-5 4z"/>',
  home:   '<path d="M3 11l9-8 9 8M5 10v10h14V10"/>',
  box:    '<path d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10"/>',
  orders: '<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM9 8h6M9 12h6"/>',
  lock:   '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>',
};
const icon = (name, size = 26) =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}">${ICON_PATHS[name]}</svg>`;

// Cart icon with the orange number badge.
function cartButton() {
  const badge = cartCount() ? `<span class="badge">${cartCount()}</span>` : '';
  return `<button class="icon-btn" data-action="goTo" data-value="cart">${icon('cart')}${badge}</button>`;
}

// Bottom navigation bar (Home, Products, Cart, Orders, Profile).
function bottomNav() {
  const tabs = [
    ['home', 'Home', 'home'], ['products', 'Products', 'box'], ['cart', 'Cart', 'cart'],
    ['orders', 'Orders', 'orders'], ['profile', 'Profile', 'user'],
  ];
  const buttons = tabs.map(([screen, label, iconName]) => {
    const active = state.screen === screen ? 'on' : '';
    const badge  = screen === 'cart' && cartCount()
      ? `<span class="badge" style="right:2px">${cartCount()}</span>` : '';
    return `<button class="nav-item ${active}" data-action="goTo" data-value="${screen}">
              ${icon(iconName)}${label}${badge}
            </button>`;
  });
  return `<div class="nav">${buttons.join('')}</div>`;
}

// One product card (used on Home and Products).
function productCard(p) {
  const heartClass = state.favorites[p.id] ? 'on' : '';
  return `
    <div class="product-card">
      <div class="img-wrap">
        <img src="${IMAGES[p.image]}" alt="${p.name}" data-action="openProduct" data-value="${p.id}">
        <button class="heart ${heartClass}" data-action="toggleFavorite" data-value="${p.id}">♥</button>
      </div>
      <b data-action="openProduct" data-value="${p.id}">${p.name}</b>
      <div class="price">₱${p.price} <small>/ kg</small></div>
      <div class="muted">${p.inStock ? p.farm : 'Out of stock'}</div>
      <button class="add-btn" data-action="addToCart" data-value="${p.id}" ${p.inStock ? '' : 'disabled'}>
        ${p.inStock ? 'Add to Cart' : 'Unavailable'}
      </button>
    </div>`;
}

// The grid of cards (re-drawn alone while typing in the search box).
function productGrid() {
  const list = getVisibleProducts();
  return list.length
    ? list.map(productCard).join('')
    : '<div class="empty-msg" style="grid-column:1/3">No products match your filters.</div>';
}

// Green page header with a title (Cart, Orders, Profile).
const simpleHeader = title => `<div class="header" style="padding-bottom:30px"><h1>${title}</h1></div>
                               <div style="height:16px"></div>`;


/* ---------- 7. SCREENS (each returns the HTML of one page) ---------- */
const screens = {

  // ----- Login -----
  login: () => `
    <div class="screen login-screen">
      <div class="login-banner" style="background-image:url(${IMAGES.farmer})"></div>
      <div class="login-card">
        <img class="logo" src="${IMAGES.logo}" alt="logo">
        <h2 style="font-size:28px;margin:14px 0 6px">Farm Products Online</h2>

        <div class="field">${icon('user', 24)}
          <input id="loginUser" placeholder="Email / Phone Number" autocomplete="username"></div>
        <div class="field">${icon('lock', 24)}
          <input id="loginPass" type="password" placeholder="Password" autocomplete="current-password"></div>

        <button class="main-btn" style="height:54px;font-size:18px" data-action="login">Login</button>
        <button class="link-btn" style="margin-top:20px" data-action="forgotPassword">Forgot Password?</button>
        <button class="link-btn" data-action="register" data-value="Customer">Register as <b>Customer</b></button>
        <button class="link-btn" data-action="register" data-value="Farmer">Register as Farmer</button>

        <div class="role-cards">
          <button style="background:#e8742f" data-action="register" data-value="Customer">
            <img src="${IMAGES.basket}" alt="">I am a Customer</button>
          <button style="background:#f5d417;color:#111" data-action="register" data-value="Farmer">
            <img src="${IMAGES.mangoes}" alt="">I am a Farmer/Seller</button>
        </div>
      </div>
    </div>`,

  // ----- Home -----
  home: () => `
    <div class="screen">
      <div class="header">
        <div class="row">
          <div class="row">
            <img class="logo" src="${IMAGES.logo}" alt="">
            <b style="font-size:21px;line-height:1.15">Farm<br>Products<br>Online</b>
          </div>
          <button class="icon-btn" data-action="openChat">${icon('chat')}
            <span class="badge" style="width:10px;min-width:10px;height:10px;top:4px;right:4px"></span></button>
        </div>
        <h1 style="font-size:32px;margin-top:18px">Welcome, ${escapeHtml(state.userName || 'User')} 🌱</h1>
        <div class="search-bar">${icon('search', 20)}
          <input id="homeSearch" placeholder="Search fresh produce…" value="${escapeHtml(state.searchText)}">
          ${cartButton()}
        </div>
      </div>

      <div class="banner">
        <h2>Fresh from our farmers to your table!</h2>
        <img src="${IMAGES.basket}" alt="">
        <div class="banner-links">
          <button data-action="goTo" data-value="products">✔ Browse Products</button>
          <button data-action="goTo" data-value="orders">🧺 My Orders</button>
        </div>
      </div>

      <div class="row" style="padding:16px 18px 0">
        <button class="orange-btn" data-action="goTo" data-value="products">📦 Browse Products</button>
        <button class="orange-btn" data-action="goTo" data-value="farmers">🎁 Our Farmers</button>
      </div>

      <h3>Featured Products</h3>
      <div class="grid">${PRODUCTS.slice(0, 4).map(productCard).join('')}</div>
      ${bottomNav()}
    </div>`,

  // ----- Products list -----
  products: () => {
    const categoryChips = CATEGORIES.map(name =>
      `<button class="chip ${state.category === name ? 'on' : ''}"
               data-action="setCategory" data-value="${name}">${name}</button>`).join('');
    const farmRow = state.farmFilter
      ? `<div data-action="clearFarm" style="cursor:pointer">
           <span>Farm: <b class="chip" style="padding:0">${escapeHtml(state.farmFilter)}</b></span><span>✕</span></div>`
      : '';
    return `
      <div class="screen">
        <div class="header" style="padding-bottom:70px">
          <div class="row">
            <button class="icon-btn" data-action="goTo" data-value="home">${icon('back')}</button>
            <button class="icon-btn" data-action="goTo" data-value="profile">${icon('user')}</button>
          </div>
        </div>

        <div class="filters">
          <div><input id="productSearch" placeholder="🔍 Search products" value="${escapeHtml(state.searchText)}"
                      style="width:100%;border:0;outline:0;background:none"></div>
          <div><span>Categories:</span>${categoryChips}</div>
          <div data-action="nextPriceRange" style="cursor:pointer">
            <span>Price Range: <b class="chip" style="padding:0">${PRICE_RANGES[state.priceRangeIndex][2]}</b></span><span>›</span></div>
          <div data-action="toggleInStock" style="cursor:pointer">
            <span>Availability: ${state.inStockOnly ? 'In Stock Only' : 'All'}</span><span>›</span></div>
          ${farmRow}
        </div>

        <div class="product-area">
          <div class="row" style="padding:0 18px 14px">
            <b data-action="nextSort" style="font-size:19px;cursor:pointer">Sort by: ${SORT_OPTIONS[state.sortIndex]}</b>
            <button class="small-btn" data-action="goTo" data-value="cart">Cart (${cartCount()})</button>
          </div>
          <div class="grid" id="productGrid">${productGrid()}</div>
        </div>
        ${bottomNav()}
      </div>`;
  },

  // ----- Product detail -----
  detail: () => {
    const p = findProduct(state.productId);
    const tags = p.nutrition.map(n => `<span class="tag">${n}</span>`).join('');
    return `
      <div class="screen detail-screen">
        <div class="header olive row">
          <button class="icon-btn" data-action="goTo" data-value="products">${icon('back')}</button>
          <div class="row">
            <button class="icon-btn" data-action="goTo" data-value="products">${icon('search')}</button>
            ${cartButton()}
          </div>
        </div>

        <img class="hero-img" src="${IMAGES[p.image]}" alt="${p.name}" style="border-radius:30px 30px 0 0;margin-top:-1px">

        <div class="sheet">
          <h2 style="font-size:25px">${p.name}</h2>
          <div class="row" style="margin:8px 0">
            <div class="price" style="font-size:34px;color:#b5cf1a">₱${p.price} / kg</div>
            <button class="small-btn" style="background:var(--orange);padding:6px 12px;font-size:12px"
                    data-action="viewShop" data-value="${p.farm}">View shop</button>
          </div>

          <div class="row">
            <span class="farm-pill" data-action="viewShop" data-value="${p.farm}">
              🧑‍🌾 <b style="font-weight:600">${p.farm}</b> — <span style="color:#5ba233">${p.location}</span></span>
            <div class="qty">
              <button data-action="changeQuantity" data-value="-1">−</button>
              <span class="qty-num">${state.quantity}</span>
              <button class="plus" data-action="changeQuantity" data-value="1">+</button>
            </div>
          </div>

          <p style="margin:18px 0;font-size:17px;line-height:1.4">${p.description}</p>
          <b style="font-size:18px">Nutrition Highlights</b>
          <div style="margin-top:6px">${tags}</div>

          <div style="position:relative">
            <span class="added-bubble ${state.showAdded ? 'show' : ''}">Added! ✓</span>
            <button class="main-btn" data-action="addQuantityToCart"
                    ${p.inStock ? '' : 'disabled style="background:#999"'}>
              ${p.inStock ? 'Add to Cart' : 'Out of stock'}</button>
          </div>
        </div>
      </div>`;
  },

  // ----- Cart -----
  cart: () => {
    const ids = Object.keys(state.cart);
    const rows = ids.map(id => {
      const p = findProduct(id);
      const qty = state.cart[id];
      return `
        <div class="list-item">
          <img src="${IMAGES[p.image]}" alt="">
          <div class="grow">
            <b>${p.name}</b>
            <div class="price" style="font-size:16px">₱${p.price} / kg</div>
            <div class="muted">₱${p.price * qty} subtotal</div>
          </div>
          <div class="qty">
            <button data-action="changeCartQuantity" data-value="${id}:-1">−</button>
            <span>${qty}</span>
            <button class="plus" data-action="changeCartQuantity" data-value="${id}:1">+</button>
          </div>
        </div>`;
    }).join('');

    const content = ids.length
      ? `${rows}
         <div class="total-row"><span>Total</span><span>₱${cartTotal()}</span></div>
         <div style="padding:0 18px"><button class="main-btn" style="margin-top:4px" data-action="checkout">Checkout</button></div>`
      : `<div class="empty-msg">Your cart is empty 🧺<br><br>
         <button class="small-btn" data-action="goTo" data-value="products">Browse Products</button></div>`;
    return `<div class="screen">${simpleHeader('My Cart')}${content}${bottomNav()}</div>`;
  },

  // ----- Orders -----
  orders: () => {
    const content = state.orders.length
      ? state.orders.map(o => `
          <div class="list-item" style="display:block">
            <div class="row"><b>Order #${o.id}</b><span class="tag" style="margin:0">${o.status}</span></div>
            <div class="muted" style="margin:4px 0">${o.date}</div>
            <div>${o.items}</div>
            <b style="color:#5ba233">Total ₱${o.total}</b>
          </div>`).join('')
      : '<div class="empty-msg">No orders yet.</div>';
    return `<div class="screen">${simpleHeader('My Orders')}${content}${bottomNav()}</div>`;
  },

  // ----- Profile -----
  profile: () => {
    const name = state.userName || 'User';
    const favoriteCount = Object.keys(state.favorites).filter(id => state.favorites[id]).length;
    return `
      <div class="screen">
        ${simpleHeader('Profile')}
        <div class="profile-box">
          <div class="avatar">${escapeHtml(name[0].toUpperCase())}</div>
          <h2>${escapeHtml(name)}</h2>
          <div class="muted">${escapeHtml(state.role)}</div>
        </div>
        <div class="list-item"><span class="grow">Favorites</span><b>${favoriteCount}</b></div>
        <div class="list-item"><span class="grow">Orders placed</span><b>${state.orders.length}</b></div>
        <div class="list-item" data-action="goTo" data-value="farmers" style="cursor:pointer">
          <span class="grow">Our Farmers</span>›</div>
        <div style="padding:0 18px"><button class="main-btn" data-action="logout">Log out</button></div>
        ${bottomNav()}
      </div>`;
  },

  // ----- Our Farmers -----
  farmers: () => {
    const farmNames = [...new Set(PRODUCTS.map(p => p.farm))];
    const rows = farmNames.map(farm => {
      const farmProducts = PRODUCTS.filter(p => p.farm === farm);
      const count = farmProducts.length;
      return `
        <div class="list-item" data-action="viewShop" data-value="${farm}" style="cursor:pointer">
          <img src="${IMAGES[farmProducts[0].image]}" alt="">
          <div class="grow"><b>${farm}</b>
            <div class="muted">📍 ${farmProducts[0].location} · ${count} product${count > 1 ? 's' : ''}</div></div>›
        </div>`;
    }).join('');
    return `
      <div class="screen">
        <div class="header" style="padding-bottom:30px">
          <div class="row">
            <button class="icon-btn" data-action="goTo" data-value="home">${icon('back')}</button>
            <h1>Our Farmers</h1><span style="width:40px"></span>
          </div>
        </div>
        <div style="height:16px"></div>${rows}${bottomNav()}
      </div>`;
  },
};

// Draws the current screen into the page.
function render() {
  $('#app').innerHTML = screens[state.screen]() + '<div id="toast"></div>';
  saveState();
}


/* ---------- 8. ACTIONS (one function per button) ----------
   In the HTML, a button has data-action="name" and data-value="something".
   When tapped, the function with that name below runs.            */
const actions = {

  goTo: screen => goTo(screen),

  // --- Products & favorites ---
  openProduct:    id => goTo('detail', { productId: +id, quantity: 1, showAdded: false }),
  toggleFavorite: id => { state.favorites[id] = !state.favorites[id]; render(); },

  addToCart: id => {
    state.cart[id] = (state.cart[id] || 0) + 1;
    render();
    showToast('Added to cart 🛒');
  },

  // --- Product detail page ---
  changeQuantity: change => { state.quantity = Math.max(1, state.quantity + +change); render(); },

  addQuantityToCart: () => {
    state.cart[state.productId] = (state.cart[state.productId] || 0) + state.quantity;
    state.showAdded = true;
    render();
    setTimeout(() => { state.showAdded = false; if (state.screen === 'detail') render(); }, 1800);
  },

  viewShop: farm => goTo('products', { farmFilter: farm, category: 'All' }),

  // --- Filters on the Products page ---
  setCategory:    name => { state.category = name; render(); },
  nextPriceRange: () => { state.priceRangeIndex = (state.priceRangeIndex + 1) % PRICE_RANGES.length; render(); },
  toggleInStock:  () => { state.inStockOnly = !state.inStockOnly; render(); },
  nextSort:       () => { state.sortIndex = (state.sortIndex + 1) % SORT_OPTIONS.length; render(); },
  clearFarm:      () => { state.farmFilter = ''; render(); },

  // --- Cart & checkout ---
  changeCartQuantity: value => {
    const [id, change] = value.split(':');
    state.cart[id] += +change;
    if (state.cart[id] < 1) delete state.cart[id];     // remove item at zero
    render();
  },

  checkout: () => {
    const ids = Object.keys(state.cart);
    state.orders.unshift({
      id: 1001 + state.orders.length,
      status: 'Preparing',
      date: new Date().toLocaleString(),
      items: ids.map(id => `${findProduct(id).name} ×${state.cart[id]}`).join(', '),
      total: cartTotal(),
    });
    state.cart = {};
    goTo('orders');
    showToast('Order placed ✅');
  },

  // --- Account ---
  login: () => {
    const user = $('#loginUser').value.trim();
    const pass = $('#loginPass').value;
    if (!user || !pass) return showToast('Enter email/phone and password');
    state.userName = user.split('@')[0];
    goTo('home');
  },

  logout: () => {
    state.userName = null;
    state.cart = {};
    saveState();
    goTo('login');
  },

  forgotPassword: () => {
    const modal = openModal(`
      <h2>Reset password</h2>
      <div class="field"><input id="resetUser" placeholder="Email / Phone Number"></div>
      <button class="main-btn" id="resetSend">Send reset link</button>`);
    modal.querySelector('#resetSend').onclick = () => {
      if (!modal.querySelector('#resetUser').value.trim()) return showToast('Enter your email or phone');
      modal.remove();
      showToast('Reset link sent 📧');
    };
  },

  register: role => {
    const modal = openModal(`
      <h2>Register as ${role}</h2>
      <div class="field"><input id="regName" placeholder="Full name"></div>
      <div class="field"><input id="regUser" placeholder="Email / Phone Number"></div>
      <div class="field"><input id="regPass" type="password" placeholder="Password"></div>
      <button class="main-btn" id="regSubmit">Create account</button>`);
    modal.querySelector('#regSubmit').onclick = () => {
      const name = modal.querySelector('#regName').value.trim();
      const user = modal.querySelector('#regUser').value.trim();
      const pass = modal.querySelector('#regPass').value;
      if (!name || !user || !pass) return showToast('Please fill all fields');
      state.userName = name;
      state.role = role;
      modal.remove();
      goTo('home');
      showToast('Welcome, ' + name + '!');
    };
  },

  // --- Support chat pop-up ---
  openChat: () => {
    const modal = openModal(`
      <h2>Chat with support</h2>
      <div id="chatMessages" style="min-height:90px;margin:12px 0">
        <div class="tag">Hi! How can we help you today?</div></div>
      <div class="field"><input id="chatInput" placeholder="Type a message…">
        <button id="chatSend" style="font-weight:700;color:var(--orange)">Send</button></div>`);
    const input = modal.querySelector('#chatInput');
    const sendMessage = () => {
      if (!input.value.trim()) return;
      modal.querySelector('#chatMessages').insertAdjacentHTML('beforeend', `
        <div style="text-align:right;margin-top:6px">
          <span class="tag" style="background:var(--yellow);color:#111">${escapeHtml(input.value)}</span></div>
        <div class="tag" style="margin-top:6px">Thanks! A farmer will reply soon 🌱</div>`);
      input.value = '';
    };
    modal.querySelector('#chatSend').onclick = sendMessage;
    input.onkeydown = event => { if (event.key === 'Enter') sendMessage(); };
  },
};


/* ---------- 9. EVENT LISTENERS + START-UP ---------- */

// Any tap on an element with data-action runs the matching function above.
document.addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (button && actions[button.dataset.action]) {
    actions[button.dataset.action](button.dataset.value);
  }
});

// Typing in the Products search box updates the grid live.
document.addEventListener('input', event => {
  if (event.target.id === 'productSearch') {
    state.searchText = event.target.value;
    $('#productGrid').innerHTML = productGrid();
  }
});

// Pressing Enter: search on Home, or log in on the Login page.
document.addEventListener('keydown', event => {
  if (event.key !== 'Enter') return;
  if (event.target.id === 'homeSearch') { state.searchText = event.target.value; goTo('products'); }
  if (event.target.id === 'loginUser' || event.target.id === 'loginPass') actions.login();
});

loadState();
render();
