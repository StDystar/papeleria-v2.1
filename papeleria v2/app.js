/* ---------- BASE DE DATOS (localStorage) ---------- */
const DB = {
    // Usuarios
    getUsers() {
        const u = localStorage.getItem('tienda_users');
        return u ? JSON.parse(u) : [
            { id: 1, nombre: 'Admin', email: 'admin@tienda.com', password: 'diascanelsingao', rol: 'admin' }
        ];
    },
    saveUsers(users) { localStorage.setItem('tienda_users', JSON.stringify(users)); },
 
    // Productos
    getProducts() {
        const p = localStorage.getItem('tienda_products');
        return p ? JSON.parse(p) : [];
    },
    saveProducts(products) { localStorage.setItem('tienda_products', JSON.stringify(products)); },
 
    // Carrito (por usuario)
    getCart(userId) {
        const c = localStorage.getItem('tienda_cart_' + userId);
        return c ? JSON.parse(c) : [];
    },
    saveCart(userId, cart) { localStorage.setItem('tienda_cart_' + userId, JSON.stringify(cart)); },
};
 
/* ---------- AUTENTICACIÓN ---------- */
const Auth = {
    getSession() {
        const s = sessionStorage.getItem('tienda_session');
        return s ? JSON.parse(s) : null;
    },
    setSession(user) { sessionStorage.setItem('tienda_session', JSON.stringify(user)); },
    clearSession() { sessionStorage.removeItem('tienda_session'); },
    isLoggedIn() { return !!this.getSession(); },
    isAdmin() { const s = this.getSession(); return s && s.rol === 'admin'; },
 
    login(email, password) {
        const users = DB.getUsers();
        const user = users.find(u => u.email === email && u.password === password);
        if (user) { this.setSession(user); return { ok: true, user }; }
        return { ok: false, error: 'Correo o contraseña incorrectos.' };
    },
 
    register(nombre, email, password) {
        const users = DB.getUsers();
        if (users.find(u => u.email === email)) return { ok: false, error: 'Este correo ya está registrado.' };
        const newUser = { id: Date.now(), nombre, email, password, rol: 'cliente' };
        users.push(newUser);
        DB.saveUsers(users);
        return { ok: true, user: newUser };
    },
 
    logout() { this.clearSession(); window.location.href = 'index.html'; }
};
 
/* ---------- CARRITO ---------- */
const Cart = {
    get() {
        const session = Auth.getSession();
        if (!session) return [];
        return DB.getCart(session.id);
    },
    save(cart) {
        const session = Auth.getSession();
        if (!session) return;
        DB.saveCart(session.id, cart);
        this.updateBadge();
    },
    add(productId) {
        if (!Auth.isLoggedIn()) { window.location.href = 'login.html'; return; }
        const products = DB.getProducts();
        const product = products.find(p => p.id === productId);
        if (!product) return;
        const cart = this.get();
        const existing = cart.find(i => i.id === productId);
        if (existing) { existing.cantidad++; } 
        else { cart.push({ id: product.id, nombre: product.nombre, precio: product.precio, imagen: product.imagen, cantidad: 1 }); }
        this.save(cart);
        showToast('✓ ' + product.nombre + ' añadido al carrito');
    },
    remove(productId) {
        const cart = this.get().filter(i => i.id !== productId);
        this.save(cart);
    },
    updateQty(productId, delta) {
        const cart = this.get();
        const item = cart.find(i => i.id === productId);
        if (!item) return;
        item.cantidad += delta;
        if (item.cantidad <= 0) this.remove(productId);
        else this.save(cart);
    },
    total() { return this.get().reduce((sum, i) => sum + i.precio * i.cantidad, 0); },
    count() { return this.get().reduce((sum, i) => sum + i.cantidad, 0); },
    clear() { this.save([]); },
    updateBadge() {
        const badge = document.getElementById('cart-badge');
        if (badge) {
            const n = this.count();
            badge.textContent = n;
            badge.style.display = n > 0 ? 'flex' : 'none';
        }
    }
};
 
/* ---------- UI HELPERS ---------- */
function showToast(msg) {
    let t = document.getElementById('toast');
    if (!t) {
        t = document.createElement('div');
        t.id = 'toast';
        t.className = 'toast';
        document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._timeout);
    t._timeout = setTimeout(() => t.classList.remove('show'), 2500);
}
 
/* ---------- NAVBAR DINÁMICA ---------- */
function buildNav() {
    const session = Auth.getSession();
    const cartCount = Cart.count();
    const isAdmin = session && session.rol === 'admin';
 
    // Construye ítems comunes
    const items = [
        { href: 'index.html', label: 'Inicio' },
        { href: 'productos.html', label: 'Productos' },
        { href: 'redes.html', label: 'Redes sociales' },
        { href: 'contacto.html', label: 'Contacto' },
    ];
 
    if (session) {
        if (isAdmin) items.push({ href: 'admin.html', label: '⚙ Admin' });
        items.push({ href: 'carrito.html', label: '🛒 Carrito', badge: cartCount });
        items.push({ href: '#', label: session.nombre, onclick: 'Auth.logout()' });
    } else {
        items.push({ href: 'login.html', label: 'Iniciar sesión' });
    }
 
    const ul = document.getElementById('main-nav-ul');
    if (!ul) return;
    ul.innerHTML = '';
    items.forEach(item => {
        const li = document.createElement('li');
        li.innerHTML = `
            <a href="${item.href}" ${item.onclick ? `onclick="${item.onclick}; return false;"` : ''}>
                ${item.label}
                ${item.badge ? `<span class="badge" id="cart-badge" style="display:${item.badge > 0 ? 'flex' : 'none'}">${item.badge}</span>` : ''}
            </a>`;
        if (item.badge) li.querySelector('a').classList.add('cart-btn');
        ul.appendChild(li);
    });
}
 
document.addEventListener('DOMContentLoaded', () => {
    buildNav();
    Cart.updateBadge();
});