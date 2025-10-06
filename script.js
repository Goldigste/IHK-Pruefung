        const EURO = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });

        const PRODUCTS = [
            { id: 'p1', name: 'Basic T‑Shirt', cat: 'bekleidung', price: 19.9, img: './images/T-Shirt.png', desc: 'Weiches Baumwollshirt – regular fit.' },
            { id: 'p2', name: 'Hoodie', cat: 'bekleidung', price: 49.9, img: './images/Hoodie.png', desc: 'Kuscheliger Kapuzenpulli für jeden Tag.' },
            { id: 'p3', name: 'Kaffeebecher', cat: 'home', price: 12.5, img: './images/KaffeeBecher.png', desc: 'Keramikbecher – spülmaschinenfest.' },
            { id: 'p4', name: 'Bluetooth Kopfhörer', cat: 'technik', price: 89.0, img: './images/BluethoothKopfhörer.png', desc: 'Leichter Over‑Ear mit gutem Klang.' },
            { id: 'p5', name: 'Basecap', cat: 'accessoires', price: 17.0, img: './images/BaseCap.png', desc: 'Verstellbar – atmungsaktiv.' },
            { id: 'p6', name: 'Laptop‑Sleeve', cat: 'accessoires', price: 24.0, img: './images/LapTopTasche.png', desc: 'Schützt dein Notebook unterwegs.' },
            { id: 'p7', name: 'Trainerjacke', cat: 'bekleidung', price: 59.0, img: './images/TrainerJacke.png', desc: 'Sportlich & wetterfest.' },
            { id: 'p8', name: 'Schneiderbrett', cat: 'home', price: 16.0, img: './images/Schneidebrett.png', desc: 'Holzbrett – robust & pflegeleicht.' }
        ];

        const state = {
            items: JSON.parse(localStorage.getItem('cart') || '{}'),
            filter: 'alle',
            search: ''
        };

        const grid = document.getElementById('grid');
        const search = document.getElementById('search');
        const cartBtn = document.getElementById('cartBtn');
        const cart = document.getElementById('cart');
        const closeCart = document.getElementById('closeCart');
        const cartItems = document.getElementById('cartItems');
        const subtotal = document.getElementById('subtotal');

        function save() { localStorage.setItem('cart', JSON.stringify(state.items)); updateCartButton(); }
        function updateCartButton() {
            const count = Object.values(state.items).reduce((a, b) => a + b.qty, 0);
            cartBtn.textContent = `Warenkorb (${count})`;
        }

        function renderProducts() {
            grid.innerHTML = '';
            const q = state.search.toLowerCase();
            PRODUCTS.filter(p => (state.filter === 'alle' || p.cat === state.filter) && (!q || p.name.toLowerCase().includes(q))).forEach(p => {
                const card = document.createElement('article');
                card.className = 'card';
                card.innerHTML = `
          <div class="media">
            <img src="${p.img}" alt="${p.name}"/>
            <span class="badge">${p.cat}</span>
          </div>
          <div class="content">
            <div class="name">${p.name}</div>
            <div class="desc">${p.desc}</div>
            <div class="row">
              <div class="price">${EURO.format(p.price)}</div>
              <div class="actions">
                <button class="btn ghost" data-id="${p.id}" data-action="minus">–</button>
                <button class="btn" data-id="${p.id}" data-action="add">In den Korb</button>
              </div>
            </div>
          </div>`;
                grid.appendChild(card);
            });
        }

        function add(id, n = 1) {
            const prod = PRODUCTS.find(p => p.id === id);
            if (!prod) return;
            state.items[id] = state.items[id] || { id, name: prod.name, price: prod.price, img: prod.img, qty: 0 };
            state.items[id].qty += n;
            if (state.items[id].qty <= 0) delete state.items[id];
            save();
            renderCart();
        }

        function renderCart() {
            cartItems.innerHTML = '';
            let sum = 0;
            Object.values(state.items).forEach(it => {
                sum += it.qty * it.price;
                const row = document.createElement('div');
                row.className = 'item';
                row.innerHTML = `
          <img src="${it.img}" alt="${it.name}"/>
          <div>
            <div style="font-weight:650">${it.name}</div>
            <div class="muted">${EURO.format(it.price)} × ${it.qty}</div>
          </div>
          <div class="qty">
            <button data-id="${it.id}" data-action="dec">–</button>
            <span>${it.qty}</span>
            <button data-id="${it.id}" data-action="inc">+</button>
            <button data-id="${it.id}" data-action="del" title="Entfernen" style="margin-left:8px;border-color:rgba(239,68,68,.6);color:#fecaca">✕</button>
          </div>`;
                cartItems.appendChild(row);
            });
            subtotal.textContent = EURO.format(sum);
        }

        // Event Listeners
        document.body.addEventListener('click', (e) => {
            const a = e.target.closest('button');
            if (!a) return;
            const id = a.dataset.id;
            switch (a.dataset.action) {
                case 'add': add(id, 1); break;
                case 'minus': add(id, -1); break;
                case 'inc': add(id, 1); break;
                case 'dec': add(id, -1); break;
                case 'del': delete state.items[id]; save(); renderCart(); break;
            }
        });

        document.querySelectorAll('.chip[data-cat]').forEach(ch => {
            ch.addEventListener('click', () => {
                document.querySelectorAll('.chip[data-cat]').forEach(c => c.classList.remove('active'));
                ch.classList.add('active');
                state.filter = ch.dataset.cat;
                renderProducts();
            });
        });

        search.addEventListener('input', () => { state.search = search.value; renderProducts(); });

        cartBtn.addEventListener('click', () => { cart.classList.add('open'); cart.setAttribute('aria-hidden', 'false'); renderCart(); });
        document.getElementById('closeCart').addEventListener('click', () => { cart.classList.remove('open'); cart.setAttribute('aria-hidden', 'true'); });
        
        doLogin.addEventListener('click', () => { login.classList.add('open'); login.setAttribute('aria-hidden', 'false'); renderLogin(); });
        document.getElementById('closeLogin').addEventListener('click', () => { login.classList.remove('open'); login.setAttribute('aria-hidden', 'true'); });

        document.getElementById('clear').addEventListener('click', () => { state.items = {}; save(); renderCart(); });
        document.getElementById('checkout').addEventListener('click', () => {
            const payload = { items: state.items, total: subtotal.textContent };
            alert('Demo‑Checkout! Sende diese Daten an dein Backend/WooCommerce API:\n' + JSON.stringify(payload, null, 2));
        });

        // Init
        updateCartButton();
        renderProducts();