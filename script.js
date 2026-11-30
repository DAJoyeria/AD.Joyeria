document.addEventListener('DOMContentLoaded', () => {
    const PHONE_NUMBER = "573052116530";
    const DEFAULT_WARRANTY = "Garantía de por vida sobre la autenticidad de la plata ley y 30 días por defectos de fabricación en broches, engastes o soldaduras.";


    const fallbackProducts = [
        {
            id: 1,
            nombre: "Arete con circón rosado",
            categoria: "aretes",
            precio: 23000,
            imagen: "Aretes.png/Aretes_rosa_broche_rosca.jpeg",
            disponible: true,
            descripcion: "Arete topo minimalista con circón rosado y seguro de rosca. Un diseño delicado y cómodo que aporta un toque sutil de luz y color, ideal para llevar puesto todos los días sin preocuparte por perderlo.",
            detalles_material: "Plata Ley 925 hipoalergénica, libre de níquel y circón rosado.",
            garantia_producto: ""
        },
        {
            id: 2,
            nombre: "Anillo Masculino Rolex Circones Blancos – Plata 925",
            categoria: "anillos",
            precio: 87000,
            imagen: "Anillos.png/Anillo_hombre_rolex_plata_piedras_blancas_oro.jpeg",
            disponible: true,
            descripcion: "Presencia imponente y acabado de lujo en cada detalle. Este anillo masculino estilo Rolex combina el brillo plateado de su estructura con el emblema central en tono dorado y un halo de circones blancos que aportan un destello limpio y elegante.",
            detalles_material: "Plata Ley 925 hipoalergénica, libre de níquel, con detalle central dorado y circones blancos.",
            garantia_producto: ""
        },
        {
            id: 3,
            nombre: "Aretes Topo Circón Blanco XL – Plata 925",
            categoria: "aretes",
            precio: 37000,
            imagen: "Aretes.png/Aretes_blancos_redondos_xl.jpeg",
            disponible: true,
            descripcion: "Máximo brillo y presencia en cada detalle. Estos aretes tipo topo en tamaño XL destacan por su circón blanco de corte redondo brillante, asegurado en una clásica montura de seis uñas en Plata Ley 925.",
            detalles_material: "Plata Ley 925 hipoalergénica, libre de níquel, con circón blanco AAA de corte redondo brillante.",
            garantia_producto: ""
        },
        {
            id: 4,
            nombre: "Cadena Tejido Cubano 50cm – Plata Italiana",
            categoria: "cadenas",
            precio: 110000,
            imagen: "Cadenas.png/cadena_tejidocubano_delgada_5mm.jpeg",
            disponible: true,
            descripcion: "Un clásico infaltable con un brillo superior. Cadena de tejido cubano delgado (5 mm de ancho y 50 cm de largo) en Plata Ley 925 con acabado pulido brillante.",
            detalles_material: "Plata Ley 925 sólida, acabado pulido brillante a mano.",
            garantia_producto: ""
        }
    ];

    let products = [];
    let cart = [];
    let currentCategory = 'todos';
    let currentSearch = '';

    const productGrid = document.getElementById('product-grid');
    const filterButtons = document.querySelectorAll('.filter-btn');
    const searchInput = document.getElementById('search-input');
    const clearSearchBtn = document.getElementById('clear-search-btn');

    const cartToggle = document.getElementById('cart-toggle');
    const cartClose = document.getElementById('cart-close');
    const cartModal = document.getElementById('cart-modal');
    const cartItemsContainer = document.getElementById('cart-items');
    const cartTotalPrice = document.getElementById('cart-total-price');
    const cartCount = document.getElementById('cart-count');
    const checkoutForm = document.getElementById('checkout-form');

    const detailModal = document.getElementById('product-detail-modal');
    const detailClose = document.getElementById('detail-close');
    const detailModalBody = document.getElementById('detail-modal-body');
    const toastContainer = document.getElementById('toast-container');


    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    observer.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );

    function observeElements() {
        document.querySelectorAll('.fade-in-element:not(.visible)').forEach((el) => {
            observer.observe(el);
        });
    }

    observeElements();

    async function loadProducts() {
        try {
            const response = await fetch('data.json');
            if (!response.ok) throw new Error('No se pudo cargar data.json');
            const data = await response.json();
            products = data.filter((item) => item.disponible !== false);
        } catch (error) {
            console.warn('Usando catálogo de respaldo local.', error);
            products = fallbackProducts;
        }
        applyFilters();
    }

    function applyFilters() {
        const term = currentSearch.trim().toLowerCase();

        const filtered = products.filter((p) => {
            const matchesCategory = currentCategory === 'todos' || p.categoria === currentCategory;
            const matchesSearch =
                !term ||
                p.nombre.toLowerCase().includes(term) ||
                (p.categoria && p.categoria.toLowerCase().includes(term)) ||
                (p.descripcion && p.descripcion.toLowerCase().includes(term)) ||
                (p.detalles_material && p.detalles_material.toLowerCase().includes(term));

            return matchesCategory && matchesSearch;
        });

        renderProducts(filtered);
    }

    function renderProducts(items) {
        if (!productGrid) return;
        productGrid.innerHTML = '';

        if (items.length === 0) {
            productGrid.innerHTML =
                '<p style="grid-column: 1 / -1; text-align: center; color: var(--text-muted); padding: 2.5rem 1rem;">No encontramos piezas que coincidan con tu búsqueda. Intenta con otra palabra o categoría.</p>';
            return;
        }

        items.forEach((product, index) => {
            const card = document.createElement('article');
            card.className = 'product-card fade-in-element';
            card.style.transitionDelay = `${Math.min(index * 45, 320)}ms`;

            card.innerHTML = `
                <div class="product-img-wrapper">
                    <img src="${product.imagen}" alt="${product.nombre}" class="product-img" loading="lazy">
                </div>
                <div class="product-info">
                    <span class="product-category-tag">${product.categoria || 'Plata 925'}</span>
                    <h3>${product.nombre}</h3>
                    <p class="product-price">$${product.precio.toLocaleString('es-CO')}</p>
                    <div class="product-actions">
                        <button type="button" class="btn btn-silver details-btn" data-id="${product.id}">Detalles</button>
                        <button type="button" class="btn btn-silver add-to-cart-btn" data-id="${product.id}">Agregar</button>
                    </div>
                </div>
            `;
            productGrid.appendChild(card);
        });

        observeElements();

        document.querySelectorAll('.details-btn').forEach((btn) => {
            btn.addEventListener('click', (e) => openProductDetail(parseInt(e.currentTarget.dataset.id, 10)));
        });

        document.querySelectorAll('.add-to-cart-btn').forEach((btn) => {
            btn.addEventListener('click', (e) => addToCart(parseInt(e.currentTarget.dataset.id, 10)));
        });
    }

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            currentSearch = e.target.value;
            if (clearSearchBtn) {
                clearSearchBtn.style.display = currentSearch.length > 0 ? 'inline-block' : 'none';
            }
            applyFilters();
        });
    }

    if (clearSearchBtn && searchInput) {
        clearSearchBtn.addEventListener('click', () => {
            searchInput.value = '';
            currentSearch = '';
            clearSearchBtn.style.display = 'none';
            applyFilters();
            searchInput.focus();
        });
    }

    function openProductDetail(id) {
        const product = products.find((p) => p.id === id);
        if (!product || !detailModalBody || !detailModal) return;

        const warrantyText =
            product.garantia_producto && product.garantia_producto.trim() !== ''
                ? product.garantia_producto
                : DEFAULT_WARRANTY;

        detailModalBody.innerHTML = `
            <div class="modal-product-info">
                <img src="${product.imagen}" alt="${product.nombre}" style="width:100%; max-height:290px; object-fit:cover; border-radius:10px; margin-bottom:1.1rem;">
                <span class="product-category-tag">${product.categoria || 'Plata 925'}</span>
                <h3 style="font-size:1.45rem;">${product.nombre}</h3>
                <p class="modal-product-price">$${product.precio.toLocaleString('es-CO')}</p>

                <div class="modal-section-title"><i class="fa-solid fa-sparkles"></i> Descripción</div>
                <p class="modal-desc">${product.descripcion || 'Pieza elaborada en Plata Ley 925.'}</p>

                <div class="modal-section-title"><i class="fa-solid fa-gem"></i> Materiales y Acabado</div>
                <p class="modal-desc">${product.detalles_material || 'Plata Ley 925 hipoalergénica.'}</p>

                <div class="modal-section-title"><i class="fa-solid fa-shield-halved"></i> Respaldo y Garantía</div>
                <p class="modal-warranty">${warrantyText}</p>

                <button type="button" class="btn btn-silver btn-block modal-add-btn" data-id="${product.id}" style="margin-top: 1.1rem;">
                    <i class="fa-solid fa-bag-shopping"></i> Añadir a mi Selección
                </button>
            </div>
        `;

        detailModal.classList.add('open');

        const modalAddBtn = detailModalBody.querySelector('.modal-add-btn');
        if (modalAddBtn) {
            modalAddBtn.addEventListener('click', (e) => {
                addToCart(parseInt(e.currentTarget.dataset.id, 10));
                detailModal.classList.remove('open');
            });
        }
    }

    if (detailClose && detailModal) {
        detailClose.addEventListener('click', () => detailModal.classList.remove('open'));
        detailModal.addEventListener('click', (e) => {
            if (e.target === detailModal) detailModal.classList.remove('open');
        });
    }

    filterButtons.forEach((button) => {
        button.addEventListener('click', () => {
            filterButtons.forEach((btn) => btn.classList.remove('active'));
            button.classList.add('active');
            currentCategory = button.dataset.category;
            applyFilters();
        });
    });

    window.addToCart = function (id) {
        const product = products.find((p) => p.id === id);
        if (!product) return;

        const existing = cart.find((item) => item.id === id);
        if (existing) {
            existing.cantidad += 1;
        } else {
            cart.push({ ...product, cantidad: 1 });
        }

        updateCartUI();
        if (cartCount) {
            cartCount.classList.add('bump');
            setTimeout(() => cartCount.classList.remove('bump'), 250);
        }
        showToast(`Añadido a tu selección: ${product.nombre}`);
    };

    window.changeQuantity = function (id, delta) {
        const item = cart.find((i) => i.id === id);
        if (!item) return;

        item.cantidad += delta;
        if (item.cantidad <= 0) {
            cart = cart.filter((i) => i.id !== id);
        }
        updateCartUI();
    };

    window.removeFromCart = function (id) {
        cart = cart.filter((item) => item.id !== id);
        updateCartUI();
    };

    function updateCartUI() {
        if (!cartItemsContainer) return;
        cartItemsContainer.innerHTML = '';
        let total = 0;
        let totalCount = 0;

        if (cart.length === 0) {
            cartItemsContainer.innerHTML =
                '<p style="text-align:center; color: var(--text-muted); margin-top: 2.5rem; font-size:0.92rem;">Aún no has agregado piezas a tu selección.</p>';
        }

        cart.forEach((item) => {
            total += item.precio * item.cantidad;
            totalCount += item.cantidad;

            const itemElement = document.createElement('div');
            itemElement.className = 'cart-item';
            itemElement.innerHTML = `
                <div style="flex-grow: 1;">
                    <h4 style="font-size: 0.92rem; margin-bottom: 2px;">${item.nombre}</h4>
                    <small style="color: var(--text-muted);">$${item.precio.toLocaleString('es-CO')} c/u</small>
                    <div class="cart-item-controls">
                        <button type="button" onclick="changeQuantity(${item.id}, -1)" aria-label="Disminuir cantidad">-</button>
                        <span style="font-size: 0.88rem; font-weight: 600; padding: 0 5px;">${item.cantidad}</span>
                        <button type="button" onclick="changeQuantity(${item.id}, 1)" aria-label="Aumentar cantidad">+</button>
                    </div>
                </div>
                <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 0.45rem;">
                    <span style="font-weight: 600; font-size: 0.9rem;">$${(item.precio * item.cantidad).toLocaleString('es-CO')}</span>
                    <button type="button" onclick="removeFromCart(${item.id})" style="background: none; border: none; color: #c93b3b; font-size: 1rem; cursor: pointer;" title="Eliminar" aria-label="Eliminar producto">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
            `;
            cartItemsContainer.appendChild(itemElement);
        });

        if (cartTotalPrice) cartTotalPrice.textContent = `$${total.toLocaleString('es-CO')}`;
        if (cartCount) cartCount.textContent = totalCount;
    }

    function showToast(message) {
        if (!toastContainer) return;
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.textContent = message;
        toastContainer.appendChild(toast);
        setTimeout(() => toast.remove(), 3000);
    }

    if (cartToggle && cartModal) {
        cartToggle.addEventListener('click', () => cartModal.classList.add('open'));
        cartModal.addEventListener('click', (e) => {
            if (e.target === cartModal) cartModal.classList.remove('open');
        });
    }

    if (cartClose && cartModal) {
        cartClose.addEventListener('click', () => cartModal.classList.remove('open'));
    }

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (cartModal) cartModal.classList.remove('open');
            if (detailModal) detailModal.classList.remove('open');
        }
    });

    if (checkoutForm) {
        checkoutForm.addEventListener('submit', (e) => {
            e.preventDefault();
            if (cart.length === 0) {
                showToast('Agrega al menos una pieza antes de enviar tu pedido.');
                return;
            }

            const name = document.getElementById('client-name').value.trim();
            const email = document.getElementById('client-email').value.trim();

            let message = `Hola *A.D Platería*, deseo realizar el siguiente pedido:\n\n`;
            message += `*Cliente:* ${name}\n`;
            message += `*Correo:* ${email}\n\n`;
            message += `*Piezas seleccionadas:*\n`;

            let total = 0;
            cart.forEach((item) => {
                const sub = item.precio * item.cantidad;
                total += sub;
                message += `• ${item.nombre} (x${item.cantidad}) — $${sub.toLocaleString('es-CO')}\n`;
            });

            message += `\n*Total estimado:* $${total.toLocaleString('es-CO')}`;

            window.open(`https://wa.me/${PHONE_NUMBER}?text=${encodeURIComponent(message)}`, '_blank');
        });
    }

    updateCartUI();
    loadProducts();
});
