document.addEventListener('DOMContentLoaded', () => {
    const PHONE_NUMBER = "573052116530";
    const DEFAULT_WARRANTY = "Garantía de por vida sobre la autenticidad de la plata ley y 30 días por defectos de fabricación, ensamble o cambio de tono natural (no cubre roturas por jalones o mal cuidado).";
    const ITEMS_PER_PAGE = 8;
    const CART_STORAGE_KEY = "mooncruz_cart_v1";

 
    function isEditableTarget(target) {
        if (!target || !(target instanceof Element)) return false;
        return Boolean(target.closest('input, textarea, select, [contenteditable="true"]'));
    }

    document.addEventListener('contextmenu', (e) => {
        if (isEditableTarget(e.target)) return;
        e.preventDefault();
    });

    document.addEventListener('copy', (e) => {
        if (isEditableTarget(e.target)) return;
        e.preventDefault();
    });

    document.addEventListener('cut', (e) => {
        if (isEditableTarget(e.target)) return;
        e.preventDefault();
    });

    document.addEventListener('dragstart', (e) => {
        if (e.target instanceof Element && e.target.matches('img, a, .product-card')) {
            e.preventDefault();
        }
    });

    document.addEventListener('keydown', (e) => {
        if (isEditableTarget(e.target)) return;
        const key = (e.key || '').toLowerCase();
        const ctrlOrMeta = e.ctrlKey || e.metaKey;

        if (
            key === 'f12' ||
            key === 'printscreen' ||
            (ctrlOrMeta && e.shiftKey && ['i', 'j', 'c', 'k', 's'].includes(key)) ||
            (ctrlOrMeta && ['u', 's', 'a', 'c', 'x', 'p'].includes(key))
        ) {
            e.preventDefault();
        }
    });

  
    const CATEGORY_SUBFILTERS = {
        anillos: [
            { id: 'todos', label: 'Todos' },
            { id: 'hombres', label: 'Para hombres' },
            { id: 'mujeres', label: 'Para mujeres' },
            { id: 'tejidos', label: 'Tejidos' },
            { id: 'argollas', label: 'Argollas' }
        ],
        pulseras: [
            { id: 'todos', label: 'Todas' },
            { id: 'tejidas', label: 'Tejidas' },
            { id: 'hombre', label: 'Para hombre' },
            { id: 'mujer', label: 'Para mujer' }
        ],
        cadenas: [
            { id: 'todos', label: 'Todas' },
            { id: 'masculina', label: 'Masculinas' },
            { id: 'femenina', label: 'Femeninas' },
            { id: 'unisex', label: 'Unisex' },
            { id: 'bebe_grandes', label: 'Bebé' }
        ],
        dijes: [
            { id: 'todos', label: 'Todos' },
            { id: 'iniciales', label: 'Con iniciales' },
            { id: 'crucifijo', label: 'Crucifijo' },
            { id: 'placa', label: 'Placa' }
        ],
        aretes: [
            { id: 'todos', label: 'Todos' },
            { id: 'candongas', label: 'Candongas' },
            { id: 'halo', label: 'Tipo halo' },
            { id: 'broche_mariposa', label: 'Broche mariposa' },
            { id: 'broche_rosca', label: 'Broche rosca' },
            { id: 'topos', label: 'Topos' }
        ],
        tobilleras: [
            { id: 'todos', label: 'Todas' },
            { id: 'tejidas', label: 'Tejidas' },
            { id: 'masculinas', label: 'Masculinas' },
            { id: 'femeninas', label: 'Femeninas' }
        ]
    };

    function getProductRef(product) {
        const customRef = product.referencia ?? product.ref ?? product.codigo;
        if (customRef !== undefined && customRef !== null && String(customRef).trim() !== '') {
            return String(customRef).trim();
        }
        const paddedId = String(product.id ?? '').padStart(3, '0');
        return `MC-${paddedId}`;
    }

    function normalizeCategory(cat) {
        if (!cat) return '';
        const c = String(cat).toLowerCase().trim();
        return (c === 'manilla' || c === 'manillas') ? 'pulseras' : c;
    }

    function getProductSizes(product) {
        if (Array.isArray(product.tallas) && product.tallas.length > 0) {
            return product.tallas;
        }
        const cat = normalizeCategory(product.categoria);
        if (cat === 'cadenas') return ['50 cm', '60 cm', '70 cm'];
        if (cat === 'anillos') {
            const subs = Array.isArray(product.subcategoria) ? product.subcategoria : [];
            const isMujer = subs.includes('mujeres') || subs.includes('mujer') || product.tipo_talla === 'anillo_mujer';
            return isMujer
                ? ['6', '6.5', '7', '7.5', '8', '8.5', '9']
                : ['6', '6.5', '7', '7.5', '8', '8.5', '9', '9.5', '10', '10.5', '11'];
        }
        return [];
    }

    function getProductVariants(product) {
        if (Array.isArray(product.variantes) && product.variantes.length > 0) {
            return product.variantes;
        }
        return [];
    }

    const selectedOptions = {};

    function ensureSelectedOption(product) {
        if (selectedOptions[product.id]) return selectedOptions[product.id];
        const variants = getProductVariants(product);
        const sizes = getProductSizes(product);
        const firstVariant = variants[0];
        selectedOptions[product.id] = {
            color: firstVariant?.nombre || '',
            imagen: firstVariant?.imagen || product.imagen,
            precio: firstVariant?.precio ?? null,
            referencia: firstVariant?.referencia || getProductRef(product),
            talla: sizes[0] || ''
        };
        return selectedOptions[product.id];
    }

    function buildVariantKey(id, color, talla) {
        const c = (color || 'base').toString().trim().toLowerCase().replace(/\s+/g, '-');
        const t = (talla || 'unica').toString().trim().toLowerCase().replace(/\s+/g, '-');
        return `${id}__${c}__${t}`;
    }

    function getPromoData(product, overridePrice = null) {
        const basePrice = overridePrice !== null && overridePrice !== undefined
            ? Number(overridePrice) || 0
            : Number(product.precio) || 0;
        const discountPct = Number(product.descuento_porcentaje) || 0;
        const rawOldPrice = Number(product.precio_antes) || 0;
        const hasFlag = Boolean(product.en_promocion || product.promocion || product.oferta);

        if (discountPct > 0 && discountPct < 100) {
            const finalPrice = rawOldPrice > 0 && overridePrice === null
                ? basePrice
                : Math.round(basePrice * (1 - discountPct / 100));
            const oldPrice = rawOldPrice > finalPrice ? rawOldPrice : basePrice;
            const badge = product.etiqueta_promo || `-${discountPct}%`;
            return { isPromo: true, finalPrice, oldPrice, badge };
        }

        if (rawOldPrice > basePrice) {
            const pct = Math.round(((rawOldPrice - basePrice) / rawOldPrice) * 100);
            const badge = product.etiqueta_promo || (pct > 0 ? `-${pct}%` : 'Promoción');
            return { isPromo: true, finalPrice: basePrice, oldPrice: rawOldPrice, badge };
        }

        if (hasFlag) {
            const badge = product.etiqueta_promo || 'Promoción';
            return { isPromo: true, finalPrice: basePrice, oldPrice: rawOldPrice > 0 ? rawOldPrice : 0, badge };
        }

        return { isPromo: false, finalPrice: basePrice, oldPrice: 0, badge: '' };
    }

    function matchesSubfilter(product, category, subfilter) {
        if (!subfilter || subfilter === 'todos') return true;

        const text = `${product.nombre || ''} ${product.descripcion || ''} ${product.detalles_material || ''}`.toLowerCase();

        if (category === 'anillos' && subfilter === 'argollas') {
            const esDeMujer = /\b(mujer|mujeres|femenino|femenina|coraz[oó]n|rosado|tornasol|esmeralda|halo)\b/.test(text);
            if (esDeMujer) return false;
            if (Array.isArray(product.subcategoria)) {
                return product.subcategoria.includes('argollas');
            }
            return /\b(argolla|argollas|liso|sin dise[ñn]o)\b/.test(text);
        }

        if (Array.isArray(product.subcategoria) && product.subcategoria.length > 0) {
            return product.subcategoria.includes(subfilter);
        }
        if (typeof product.subcategoria === 'string' && product.subcategoria.trim() !== '') {
            return product.subcategoria.split(',').map((s) => s.trim()).includes(subfilter);
        }

        if (category === 'anillos') {
            if (subfilter === 'hombres') return /\b(hombre|hombres|masculino|caballero|rolex)\b/.test(text);
            if (subfilter === 'mujeres') return /\b(mujer|mujeres|femenino|femenina|coraz[oó]n|promesa|aurora|rosado|esmeralda)\b/.test(text);
            if (subfilter === 'tejidos') return /\b(tejido|tejidos|trenzado|eslab[oó]n|cubano)\b/.test(text);
        }

        if (category === 'pulseras') {
            if (subfilter === 'tejidas') return /\b(tejida|tejidas|tejido|pulsera|pulseras|manilla|manillas|escalera|cubano|veneciano|3x1)\b/.test(text);
            if (subfilter === 'hombre') return /\b(hombre|hombres|masculino|caballero)\b/.test(text);
            if (subfilter === 'mujer') return /\b(mujer|mujeres|femenino|femenina|delicada|balines)\b/.test(text);
        }

        if (category === 'cadenas') {
            if (subfilter === 'masculina') return /\b(masculina|masculino|hombre|hombres|cubano|gruesa|5\s*mm|60\s*cm)\b/.test(text);
            if (subfilter === 'femenina') return /\b(femenina|femenino|mujer|mujeres|cam[aá]ndula|rosario|coraz[oó]n|45\s*cm)\b/.test(text);
            if (subfilter === 'unisex') return /\b(unisex|vers[aá]til|cl[aá]sico|veneciano|3x1|cubano)\b/.test(text);
            if (subfilter === 'bebe_grandes') return /\b(beb[eé]|bb|niño|niña|pequeña|grande|grandes|larga|65\s*cm|70\s*cm)\b/.test(text);
        }

        if (category === 'dijes') {
            if (subfilter === 'iniciales') return /\b(inicial|iniciales|letra|letras|nombre|personalizada|personalizado)\b/.test(text);
            if (subfilter === 'crucifijo') return /\b(crucifijo|cruz|cristo|fe|religioso)\b/.test(text);
            if (subfilter === 'placa') return /\b(placa|placas|medalla|identificaci[oó]n)\b/.test(text);
        }

        if (category === 'aretes') {
            if (subfilter === 'candongas') return /\b(candonga|candongas|argolla|argollas)\b/.test(text);
            if (subfilter === 'halo') return /\b(halo|microcircones|alrededor)\b/.test(text);
            if (subfilter === 'broche_mariposa') return /\b(mariposa|seguro de mariposa|broche mariposa)\b/.test(text);
            if (subfilter === 'broche_rosca') return /\b(rosca|seguro de rosca|broche rosca|broche de rosca)\b/.test(text);
            if (subfilter === 'topos') return /\b(topo|topos|minimalista|xl|pequeños|medianos)\b/.test(text);
        }

        if (category === 'tobilleras') {
            if (subfilter === 'tejidas') return /\b(tejida|tejidas|tejido|escalera|cubano|veneciano|3x1)\b/.test(text);
            if (subfilter === 'masculinas') return /\b(masculina|masculinas|masculino|hombre|hombres|caballero)\b/.test(text);
            if (subfilter === 'femeninas') return /\b(femenina|femeninas|femenino|mujer|mujeres|cascabeles|dije|dijes|delicada)\b/.test(text);
        }

        return false;
    }

    function buildReserveUrl(product, finalPrice, opt = {}) {
        const ref = opt.referencia || getProductRef(product);
        const extra = [];
        if (opt.color) extra.push(`Color: *${opt.color}*`);
        if (opt.talla) extra.push(`Talla: *${opt.talla}*`);
        const extraText = extra.length ? ` (${extra.join(', ')})` : '';
        const msg = `Hola *Mooncruz*, vi que la pieza *${product.nombre}* [Ref: *${ref}*]${extraText} ($${finalPrice.toLocaleString('es-CO')}) aparece agotada en el catálogo y me gustaría *apartarla* cuando vuelva a estar disponible.`;
        return `https://wa.me/${PHONE_NUMBER}?text=${encodeURIComponent(msg)}`;
    }

    function renderVariantSelectorsHTML(product, isModal = false) {
        const variants = getProductVariants(product);
        const sizes = getProductSizes(product);
        const opt = ensureSelectedOption(product);

        const showColors = variants.length > 1;
        const showSizes = sizes.length > 0 && !(sizes.length === 1 && sizes[0] === 'Ajustable' && !isModal);

        if (!showColors && !showSizes) return '';

        const colorsHtml = showColors
            ? `
                <div class="variant-block">
                    <div class="variant-label">
                        <span>Color</span>
                        <strong class="js-color-label">${opt.color}</strong>
                    </div>
                    <div class="color-swatches">
                        ${variants.map((v) => `
                            <button
                                type="button"
                                class="color-chip ${v.nombre === opt.color ? 'active' : ''}"
                                data-product-id="${product.id}"
                                data-color="${v.nombre}"
                                data-image="${v.imagen || product.imagen}"
                            >
                                <span class="swatch-dot" style="background:${v.color_hex || '#cbd5e1'};"></span>
                                <span>${v.nombre}</span>
                            </button>
                        `).join('')}
                    </div>
                </div>
            `
            : '';

        const sizesHtml = showSizes
            ? `
                <div class="variant-block">
                    <div class="variant-label">
                        <span>${normalizeCategory(product.categoria) === 'cadenas' ? 'Largo' : 'Talla'}</span>
                        <strong class="js-size-label">${opt.talla}</strong>
                    </div>
                    <div class="size-pills">
                        ${sizes.map((size) => `
                            <button
                                type="button"
                                class="size-pill ${size === opt.talla ? 'active' : ''}"
                                data-product-id="${product.id}"
                                data-size="${size}"
                            >${size}</button>
                        `).join('')}
                    </div>
                </div>
            `
            : '';

        return isModal
            ? `<div class="modal-variant-section">${colorsHtml}${sizesHtml}</div>`
            : `${colorsHtml}${sizesHtml}`;
    }

    function bindVariantListeners(rootEl) {
        if (!rootEl) return;

        rootEl.querySelectorAll('.color-chip').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                const target = e.currentTarget;
                const productId = parseInt(target.dataset.productId, 10);
                const color = target.dataset.color;
                const image = target.dataset.image;

                const product = products.find((p) => p.id === productId);
                if (!product) return;

                const variant = getProductVariants(product).find((v) => v.nombre === color) || {};
                const current = ensureSelectedOption(product);
                const nextPrice = variant.precio ?? null;
                const nextRef = variant.referencia || getProductRef(product);

                selectedOptions[productId] = {
                    ...current,
                    color,
                    imagen: image,
                    precio: nextPrice,
                    referencia: nextRef
                };

                const container = target.closest('.product-card, .modal-product-info');
                if (!container) return;

                const img = container.querySelector('.js-variant-img');
                if (img && image) img.src = image;

                const label = container.querySelector('.js-color-label');
                if (label) label.textContent = color;

                const refSpan = container.querySelector('.product-ref span');
                if (refSpan) refSpan.textContent = nextRef;

                const promo = getPromoData(product, nextPrice);
                const priceEl = container.querySelector('.product-price, .modal-product-price');
                if (priceEl) {
                    priceEl.textContent = `$${promo.finalPrice.toLocaleString('es-CO')}`;
                }

                container.querySelectorAll('.color-chip').forEach((chip) => {
                    chip.classList.toggle('active', chip.dataset.color === color);
                });
            });
        });

        rootEl.querySelectorAll('.size-pill').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                const target = e.currentTarget;
                const productId = parseInt(target.dataset.productId, 10);
                const size = target.dataset.size;

                const product = products.find((p) => p.id === productId);
                if (!product) return;

                const current = ensureSelectedOption(product);
                selectedOptions[productId] = { ...current, talla: size };

                const container = target.closest('.product-card, .modal-product-info');
                if (!container) return;

                const label = container.querySelector('.js-size-label');
                if (label) label.textContent = size;

                container.querySelectorAll('.size-pill').forEach((pill) => {
                    pill.classList.toggle('active', pill.dataset.size === size);
                });
            });
        });
    }

   
    const fallbackProducts = [
        {
            id: 1,
            referencia: "AR-001",
            nombre: "Arete con circón rosado",
            categoria: "aretes",
            subcategoria: ["broche_rosca", "topos"],
            precio: 23000,
            precio_antes: 0,
            descuento_porcentaje: 0,
            en_promocion: false,
            etiqueta_promo: "",
            imagen: "Aretes.png/Aretes_rosa_broche_rosca.jpeg",
            disponible: true,
            descripcion: "Arete topo minimalista con circón rosado y seguro de rosca.",
            detalles_material: "Plata Ley 925 hipoalergénica, libre de níquel y circón rosado.",
            garantia_producto: ""
        }
    ];

    let products = [];
    let cart = [];
    let currentCategory = 'todos';
    let currentSubfilter = 'todos';
    let currentSearch = '';
    let currentSort = 'default';
    let visibleLimit = ITEMS_PER_PAGE;

    const productGrid = document.getElementById('product-grid');
    const paginationControls = document.getElementById('pagination-controls');
    const resultsCounter = document.getElementById('results-counter');
    const sortSelect = document.getElementById('sort-select');
    const filterButtons = document.querySelectorAll('.filter-btn');
    const subfiltersBar = document.getElementById('subfilters-bar');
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

    function loadCartFromStorage() {
        try {
            const raw = localStorage.getItem(CART_STORAGE_KEY);
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        } catch (err) {
            return [];
        }
    }

    function saveCartToStorage() {
        try {
            localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
        } catch (err) {}
    }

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

    function renderSubfilters() {
        if (!subfiltersBar) return;
        const options = CATEGORY_SUBFILTERS[currentCategory];

        if (!options) {
            subfiltersBar.style.display = 'none';
            subfiltersBar.innerHTML = '';
            return;
        }

        subfiltersBar.style.display = 'flex';
        subfiltersBar.innerHTML =
            `<span class="subfilters-label">Estilo:</span>` +
            options
                .map(
                    (opt) =>
                        `<button type="button" class="subfilter-btn ${currentSubfilter === opt.id ? 'active' : ''}" data-subfilter="${opt.id}">${opt.label}</button>`
                )
                .join('');

        subfiltersBar.querySelectorAll('.subfilter-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                currentSubfilter = btn.dataset.subfilter;
                visibleLimit = ITEMS_PER_PAGE;
                renderSubfilters();
                applyFilters();
            });
        });
    }

    async function loadProducts() {
        try {
            const response = await fetch('data.json');
            if (!response.ok) throw new Error('No se pudo cargar data.json');
            products = await response.json();
        } catch (error) {
            console.warn('Usando catálogo de respaldo local.', error);
            products = fallbackProducts;
        }
        cart = loadCartFromStorage();
        updateCartUI();
        renderSubfilters();
        applyFilters();
    }

    function sortProducts(list) {
        const copy = [...list];
        if (currentSort === 'price-asc') {
            return copy.sort((a, b) => getPromoData(a).finalPrice - getPromoData(b).finalPrice);
        }
        if (currentSort === 'price-desc') {
            return copy.sort((a, b) => getPromoData(b).finalPrice - getPromoData(a).finalPrice);
        }
        if (currentSort === 'promo') {
            return copy.sort((a, b) => Number(getPromoData(b).isPromo) - Number(getPromoData(a).isPromo));
        }
        return copy;
    }

    function applyFilters() {
        const term = currentSearch.trim().toLowerCase();

        const filtered = products.filter((p) => {
            const promo = getPromoData(p);
            const ref = getProductRef(p).toLowerCase();
            const normCat = normalizeCategory(p.categoria);
            const matchesCategory =
                currentCategory === 'todos' ||
                (currentCategory === 'promociones' && promo.isPromo) ||
                normCat === currentCategory;

            const matchesSub =
                currentCategory === 'todos' ||
                currentCategory === 'promociones' ||
                matchesSubfilter(p, currentCategory, currentSubfilter);

            const matchesSearch =
                !term ||
                p.nombre.toLowerCase().includes(term) ||
                ref.includes(term) ||
                (p.categoria && p.categoria.toLowerCase().includes(term)) ||
                (normCat === 'pulseras' && ('pulsera pulseras manilla manillas'.includes(term))) ||
                (p.descripcion && p.descripcion.toLowerCase().includes(term)) ||
                (p.detalles_material && p.detalles_material.toLowerCase().includes(term)) ||
                (promo.isPromo && ('promocion oferta descuento promo'.includes(term) || promo.badge.toLowerCase().includes(term)));

            return matchesCategory && matchesSub && matchesSearch;
        });

        const ordered = sortProducts(filtered);
        const visibleItems = ordered.slice(0, visibleLimit);

        if (resultsCounter) {
            resultsCounter.textContent = ordered.length === 0
                ? '0 piezas encontradas'
                : `Mostrando ${visibleItems.length} de ${ordered.length} ${ordered.length === 1 ? 'pieza' : 'piezas'}`;
        }

        renderProducts(visibleItems);
        renderPaginationControls(visibleItems.length, ordered.length);
    }

    function renderPaginationControls(shownCount, totalCount) {
        if (!paginationControls) return;

        if (totalCount <= ITEMS_PER_PAGE) {
            paginationControls.style.display = 'none';
            paginationControls.innerHTML = '';
            return;
        }

        paginationControls.style.display = 'flex';
        const remaining = totalCount - shownCount;

        if (remaining > 0) {
            const nextStep = Math.min(ITEMS_PER_PAGE, remaining);
            paginationControls.innerHTML = `
                <div class="pagination-buttons">
                    <button type="button" class="btn btn-silver" id="show-more-btn">
                        Ver ${nextStep} ${nextStep === 1 ? 'pieza más' : 'piezas más'}
                    </button>
                    <button type="button" class="btn btn-outline-silver" id="show-all-btn">
                        Ver todas (${totalCount})
                    </button>
                </div>
            `;

            const showMoreBtn = document.getElementById('show-more-btn');
            const showAllBtn = document.getElementById('show-all-btn');

            if (showMoreBtn) {
                showMoreBtn.addEventListener('click', () => {
                    const firstNewIndex = visibleLimit;
                    visibleLimit += ITEMS_PER_PAGE;
                    applyFilters();
                    const cards = productGrid ? productGrid.querySelectorAll('.product-card') : [];
                    if (cards[firstNewIndex]) {
                        cards[firstNewIndex].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    }
                });
            }

            if (showAllBtn) {
                showAllBtn.addEventListener('click', () => {
                    visibleLimit = totalCount;
                    applyFilters();
                });
            }
        } else {
            paginationControls.innerHTML = `
                <button type="button" class="btn btn-outline-silver" id="show-less-btn">
                    Mostrar menos (${ITEMS_PER_PAGE})
                </button>
            `;
            const showLessBtn = document.getElementById('show-less-btn');
            if (showLessBtn) {
                showLessBtn.addEventListener('click', () => {
                    visibleLimit = ITEMS_PER_PAGE;
                    applyFilters();
                    const catalogEl = document.getElementById('catalogo');
                    if (catalogEl) catalogEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                });
            }
        }
    }

    function renderProducts(items) {
        if (!productGrid) return;
        productGrid.innerHTML = '';

        if (items.length === 0) {
            productGrid.innerHTML = `
                <div style="grid-column: 1 / -1; text-align: center; padding: 3rem 1.5rem; background: var(--bg-surface); border: 1px solid var(--silver-light); border-radius: var(--radius-md); max-width: 540px; margin: 0 auto;">
                    <i class="fa-solid fa-moon" style="font-size: 1.5rem; color: var(--silver-base); margin-bottom: 0.75rem; display: block;"></i>
                    <h3 style="font-size: 1.2rem; margin-bottom: 0.4rem;">Próximamente más piezas</h3>
                    <p style="color: var(--text-muted); font-size: 0.9rem; margin-bottom: 1.2rem;">Aún no hay referencias publicadas en este filtro o búsqueda. Escríbenos por WhatsApp si buscas un diseño en especial.</p>
                    <a href="https://wa.me/${PHONE_NUMBER}" target="_blank" rel="noopener noreferrer" class="btn btn-silver" style="padding: 0.65rem 1.4rem; font-size: 0.72rem;">
                        <i class="fa-brands fa-whatsapp"></i> Consultar Disponibilidad
                    </a>
                </div>
            `;
            return;
        }

        items.forEach((product, index) => {
            const opt = ensureSelectedOption(product);
            const promo = getPromoData(product, opt.precio);
            const ref = opt.referencia || getProductRef(product);
            const isSoldOut = product.disponible === false;
            const card = document.createElement('article');
            card.className = `product-card fade-in-element${isSoldOut ? ' is-sold-out' : ''}`;
            card.style.transitionDelay = `${Math.min(index * 45, 320)}ms`;

            const actionBtn = isSoldOut
                ? `<a href="${buildReserveUrl(product, promo.finalPrice, opt)}" target="_blank" rel="noopener noreferrer" class="btn btn-reserve">Apartar</a>`
                : `<button type="button" class="btn btn-silver add-to-cart-btn" data-id="${product.id}">Agregar</button>`;

            card.innerHTML = `
                <div class="product-img-wrapper">
                    ${promo.isPromo && !isSoldOut ? `<span class="promo-badge">${promo.badge}</span>` : ''}
                    ${isSoldOut ? `<span class="sold-out-badge">Agotado</span>` : ''}
                    <img src="${opt.imagen || product.imagen}" alt="${product.nombre}" class="product-img js-variant-img" loading="lazy">
                </div>
                <div class="product-info">
                    <span class="product-category-tag">${product.categoria || 'Plata 925'}</span>
                    <h3>${product.nombre}</h3>
                    <div class="product-ref">Ref: <span>${ref}</span></div>
                    <div class="product-price-row">
                        <span class="product-price ${promo.isPromo && !isSoldOut ? 'is-promo' : ''}">$${promo.finalPrice.toLocaleString('es-CO')}</span>
                        ${promo.oldPrice > promo.finalPrice ? `<span class="product-old-price">$${promo.oldPrice.toLocaleString('es-CO')}</span>` : ''}
                    </div>
                    ${renderVariantSelectorsHTML(product, false)}
                    <div class="product-actions">
                        <button type="button" class="btn btn-silver details-btn" data-id="${product.id}">Detalles</button>
                        ${actionBtn}
                    </div>
                </div>
            `;
            productGrid.appendChild(card);
        });

        observeElements();
        bindVariantListeners(productGrid);

        document.querySelectorAll('.details-btn').forEach((btn) => {
            btn.addEventListener('click', (e) => openProductDetail(parseInt(e.currentTarget.dataset.id, 10)));
        });

        document.querySelectorAll('.add-to-cart-btn').forEach((btn) => {
            btn.addEventListener('click', (e) => addToCart(parseInt(e.currentTarget.dataset.id, 10)));
        });
    }

    if (sortSelect) {
        sortSelect.addEventListener('change', (e) => {
            currentSort = e.target.value;
            visibleLimit = ITEMS_PER_PAGE;
            applyFilters();
        });
    }

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            currentSearch = e.target.value;
            visibleLimit = ITEMS_PER_PAGE;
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
            visibleLimit = ITEMS_PER_PAGE;
            clearSearchBtn.style.display = 'none';
            applyFilters();
            searchInput.focus();
        });
    }

    function openProductDetail(id) {
        const product = products.find((p) => p.id === id);
        if (!product || !detailModalBody || !detailModal) return;

        const opt = ensureSelectedOption(product);
        const promo = getPromoData(product, opt.precio);
        const ref = opt.referencia || getProductRef(product);
        const isSoldOut = product.disponible === false;
        const warrantyText =
            product.garantia_producto && product.garantia_producto.trim() !== ''
                ? product.garantia_producto
                : DEFAULT_WARRANTY;

        const modalCta = isSoldOut
            ? `<a href="${buildReserveUrl(product, promo.finalPrice, opt)}" target="_blank" rel="noopener noreferrer" class="btn btn-reserve btn-block" style="margin-top: 1.1rem;">
                    <i class="fa-brands fa-whatsapp"></i> Apartar esta Pieza
               </a>`
            : `<button type="button" class="btn btn-silver btn-block modal-add-btn" data-id="${product.id}" style="margin-top: 1.1rem;">
                    <i class="fa-solid fa-bag-shopping"></i> Añadir a mi Selección
               </button>`;

        detailModalBody.innerHTML = `
            <div class="modal-product-info">
                <div style="position: relative; margin-bottom: 1.1rem;">
                    ${promo.isPromo && !isSoldOut ? `<span class="promo-badge">${promo.badge}</span>` : ''}
                    ${isSoldOut ? `<span class="sold-out-badge">Agotado</span>` : ''}
                    <img src="${opt.imagen || product.imagen}" alt="${product.nombre}" class="modal-product-img js-variant-img" style="${isSoldOut ? 'filter: grayscale(40%) brightness(0.75);' : ''}">
                </div>
                <span class="product-category-tag">${product.categoria || 'Plata 925'}</span>
                <h3 id="detail-modal-title" style="font-size:1.45rem;">${product.nombre}</h3>
                <div class="product-ref" style="margin-top: 0.25rem; margin-bottom: 0.4rem;">Referencia: <span>${ref}</span></div>
                <div class="product-price-row" style="margin: 0.35rem 0 1rem;">
                    <span class="modal-product-price ${promo.isPromo && !isSoldOut ? 'is-promo' : ''}" style="margin: 0;">$${promo.finalPrice.toLocaleString('es-CO')}</span>
                    ${promo.oldPrice > promo.finalPrice ? `<span class="product-old-price" style="font-size: 0.98rem;">$${promo.oldPrice.toLocaleString('es-CO')}</span>` : ''}
                </div>

                ${renderVariantSelectorsHTML(product, true)}

                <div class="modal-section-title"><i class="fa-solid fa-sparkles"></i> Descripción</div>
                <p class="modal-desc">${product.descripcion || 'Pieza elaborada en Plata Ley 925.'}</p>

                <div class="modal-section-title"><i class="fa-solid fa-gem"></i> Materiales y Acabado</div>
                <p class="modal-desc">${product.detalles_material || 'Plata Ley 925 hipoalergénica.'}</p>

                <div class="modal-section-title"><i class="fa-solid fa-shield-halved"></i> Respaldo y Garantía</div>
                <p class="modal-warranty">${warrantyText}</p>

                ${modalCta}
            </div>
        `;

        detailModal.classList.add('open');
        bindVariantListeners(detailModalBody);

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
            currentSubfilter = 'todos';
            visibleLimit = ITEMS_PER_PAGE;
            renderSubfilters();
            applyFilters();
        });
    });

 
    window.addToCart = function (id) {
        const product = products.find((p) => p.id === id);
        if (!product || product.disponible === false) return;

        const opt = ensureSelectedOption(product);
        const promo = getPromoData(product, opt.precio);
        const unitPrice = promo.finalPrice;
        const ref = opt.referencia || getProductRef(product);
        const cartKey = buildVariantKey(id, opt.color, opt.talla);

        const existing = cart.find((item) => (item.cartKey || buildVariantKey(item.id, item.color, item.talla)) === cartKey);
        if (existing) {
            existing.cantidad += 1;
            existing.precio = unitPrice;
            existing.referencia = ref;
        } else {
            cart.push({
                ...product,
                cartKey,
                referencia: ref,
                precio: unitPrice,
                color: opt.color || '',
                talla: opt.talla || '',
                imagen: opt.imagen || product.imagen,
                cantidad: 1
            });
        }

        saveCartToStorage();
        updateCartUI();
        if (cartCount) {
            cartCount.classList.add('bump');
            setTimeout(() => cartCount.classList.remove('bump'), 250);
        }
        const extra = [opt.color, opt.talla].filter(Boolean).join(' • ');
        showToast(`Añadido [${ref}]${extra ? ` (${extra})` : ''}: ${product.nombre}`);
    };

    window.changeQuantity = function (cartKey, delta) {
        const item = cart.find((i) => (i.cartKey || buildVariantKey(i.id, i.color, i.talla)) === cartKey);
        if (!item) return;

        item.cantidad += delta;
        if (item.cantidad <= 0) {
            cart = cart.filter((i) => (i.cartKey || buildVariantKey(i.id, i.color, i.talla)) !== cartKey);
        }
        saveCartToStorage();
        updateCartUI();
    };

    window.removeFromCart = function (cartKey) {
        cart = cart.filter((item) => (item.cartKey || buildVariantKey(item.id, item.color, item.talla)) !== cartKey);
        saveCartToStorage();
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
            const ref = getProductRef(item);
            const key = item.cartKey || buildVariantKey(item.id, item.color, item.talla);
            const variantMeta = [];
            if (item.color) variantMeta.push(`Color: ${item.color}`);
            if (item.talla) variantMeta.push(`Talla: ${item.talla}`);

            const itemElement = document.createElement('div');
            itemElement.className = 'cart-item';
            itemElement.innerHTML = `
                <div style="flex-grow: 1;">
                    <h4 style="font-size: 0.92rem; margin-bottom: 2px;">${item.nombre}</h4>
                    <div style="font-size: 0.72rem; color: var(--silver-base); margin-bottom: 2px;">Ref: ${ref}</div>
                    ${variantMeta.length ? `<div style="font-size: 0.72rem; color: var(--silver-bright); margin-bottom: 2px;">${variantMeta.join(' | ')}</div>` : ''}
                    <small style="color: var(--text-muted);">$${item.precio.toLocaleString('es-CO')} c/u</small>
                    <div class="cart-item-controls">
                        <button type="button" onclick="changeQuantity('${key}', -1)" aria-label="Disminuir cantidad">-</button>
                        <span style="font-size: 0.88rem; font-weight: 600; padding: 0 5px;">${item.cantidad}</span>
                        <button type="button" onclick="changeQuantity('${key}', 1)" aria-label="Aumentar cantidad">+</button>
                    </div>
                </div>
                <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 0.45rem;">
                    <span style="font-weight: 600; font-size: 0.9rem;">$${(item.precio * item.cantidad).toLocaleString('es-CO')}</span>
                    <button type="button" onclick="removeFromCart('${key}')" style="background: none; border: none; color: #e05a5a; font-size: 1rem; cursor: pointer;" title="Eliminar" aria-label="Eliminar producto">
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
    }

    if (cartClose && cartModal) {
        cartClose.addEventListener('click', () => cartModal.classList.remove('open'));
        cartModal.addEventListener('click', (e) => {
            if (e.target === cartModal) cartModal.classList.remove('open');
        });
    }

    if (checkoutForm) {
        checkoutForm.addEventListener('submit', (e) => {
            e.preventDefault();
            if (cart.length === 0) {
                showToast('Tu selección está vacía.');
                return;
            }

            const name = (document.getElementById('client-name')?.value || '').trim();
            const email = (document.getElementById('client-email')?.value || '').trim();

            let total = 0;
            const lines = cart.map((item) => {
                const sub = item.precio * item.cantidad;
                total += sub;
                const ref = getProductRef(item);
                const opts = [];
                if (item.color) opts.push(`Color: ${item.color}`);
                if (item.talla) opts.push(`Talla: ${item.talla}`);
                const optsText = opts.length ? ` | ${opts.join(' | ')}` : '';
                return `• ${item.nombre} [Ref: ${ref}]${optsText} x${item.cantidad} = $${sub.toLocaleString('es-CO')}`;
            });

            const message =
                `Hola *Mooncruz*, quiero solicitar el siguiente pedido (contra entrega en Cali):\n\n` +
                `*Cliente:* ${name}\n` +
                `*Correo:* ${email}\n\n` +
                `*Piezas:*\n${lines.join('\n')}\n\n` +
                `*Total estimado:* $${total.toLocaleString('es-CO')}`;

            window.open(`https://wa.me/${PHONE_NUMBER}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
        });
    }

    loadProducts();
});
