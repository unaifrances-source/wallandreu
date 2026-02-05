document.addEventListener('DOMContentLoaded', () => {
    // Register Service Worker
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/static/sw.js');
    }

    const productsFeed = document.getElementById('products-feed');
    const addBtn = document.getElementById('add-btn');
    const addModal = document.getElementById('add-modal');
    const closeModal = document.getElementById('close-modal');
    const productForm = document.getElementById('product-form');
    const transactionType = document.getElementById('transaction_type');
    const priceGroup = document.getElementById('price-group');
    const adminLink = document.getElementById('admin-link');
    const feedLink = document.getElementById('feed-link');
    const servicesLink = document.getElementById('services-link');
    const zonesLink = document.getElementById('zones-link');
    const feedContainer = document.getElementById('products-feed-container');
    const zonesView = document.getElementById('zones-view');
    const itemTypeSelect = document.getElementById('item_type');
    const serviceOptgroup = document.getElementById('service-optgroup');
    const categorySelect = document.getElementById('category');

    let isAdminMode = false;
    let currentView = 'product'; // product, service, zones, admin
    let isLocationVerified = false;

    // Sant Andreu Center (Plaza Orfila)
    const SA_LAT = 41.435;
    const SA_LNG = 2.190;
    const MAX_DISTANCE_KM = 3;

    // Geolocation verification
    const verifyLocationBtn = document.getElementById('verify-location-btn');
    const verificationStatus = document.getElementById('verification-status');
    const submitAdBtn = document.getElementById('submit-ad-btn');

    verifyLocationBtn.addEventListener('click', () => {
        if (!navigator.geolocation) {
            alert("Tu navegador no soporta geolocalización.");
            return;
        }

        verifyLocationBtn.disabled = true;
        verifyLocationBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Verificando...';

        navigator.geolocation.getCurrentPosition(
            (position) => {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;
                const distance = getDistance(lat, lng, SA_LAT, SA_LNG);

                if (distance <= MAX_DISTANCE_KM) {
                    isLocationVerified = true;
                    verifyLocationBtn.innerHTML = '<i class="fas fa-check-circle"></i> Ubicación Verificada';
                    verifyLocationBtn.classList.add('verified');
                    verificationStatus.innerText = "¡Verificado! Estás en Sant Andreu.";
                    verificationStatus.className = "verification-status success";
                    submitAdBtn.disabled = false;
                } else {
                    alert("No pareces estar en Sant Andreu.");
                    verifyLocationBtn.disabled = false;
                    verifyLocationBtn.innerHTML = '<i class="fas fa-location-crosshairs"></i> Reintentar';
                }
            },
            () => {
                alert("Error al obtener ubicación. Activa el GPS.");
                verifyLocationBtn.disabled = false;
            }
        );
    });

    function getDistance(lat1, lon1, lat2, lon2) {
        const R = 6371;
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    // Toggle categories based on item type
    itemTypeSelect.addEventListener('change', () => {
        if (itemTypeSelect.value === 'service') {
            serviceOptgroup.style.display = 'block';
            categorySelect.value = "Canguro";
        } else {
            serviceOptgroup.style.display = 'none';
            categorySelect.value = "Ropa";
        }
    });

    transactionType.addEventListener('change', () => {
        priceGroup.style.display = (transactionType.value === 'Venta') ? 'block' : 'none';
    });

    addBtn.addEventListener('click', () => {
        addModal.style.display = 'flex';
        isLocationVerified = false;
        verifyLocationBtn.disabled = false;
        verifyLocationBtn.classList.remove('verified');
        verifyLocationBtn.innerHTML = '<i class="fas fa-location-crosshairs"></i> Verificar Ubicación';
        submitAdBtn.disabled = true;
    });
    closeModal.addEventListener('click', () => addModal.style.display = 'none');

    const loadProducts = async () => {
        try {
            let url = isAdminMode ? '/api/admin/pending' : `/api/products?item_type=${currentView}`;
            const response = await fetch(url);
            const products = await response.json();
            renderProducts(products);
        } catch (error) {
            productsFeed.innerHTML = '<p class="loader">Error cargando anuncios.</p>';
        }
    };

    const renderProducts = (products) => {
        if (products.length === 0) {
            productsFeed.innerHTML = `<p style="grid-column: span 2; text-align:center; padding: 2rem; color: #666;">No hay ${currentView === 'service' ? 'servicios' : 'anuncios'} aquí.</p>`;
            return;
        }

        productsFeed.innerHTML = products.map(product => `
            <div class="product-card">
                ${isAdminMode ? `<div class="admin-badge">PENDIENTE</div>` : ''}
                <span class="badge badge-${product.transaction_type.toLowerCase()}">${product.transaction_type}</span>
                <img src="${product.image_url || 'https://via.placeholder.com/250x250?text=AndreuPop'}" class="product-image">
                <div class="product-info">
                    <span class="product-price">${product.transaction_type === 'Venta' ? product.price + '€' : product.transaction_type}</span>
                    <h3 class="product-title">${product.title}</h3>
                    <p class="product-zone">${product.is_location_verified ? '<i class="fas fa-check-circle" style="color:var(--primary)"></i> ' : ''}${product.zone}</p>
                    ${isAdminMode ? `
                        <div class="admin-controls">
                            <button class="btn-submit" onclick="moderateProduct(${product.id}, 'approve')">Aprobar</button>
                            <button class="btn-submit btn-reject" onclick="moderateProduct(${product.id}, 'reject')">Rechazar</button>
                        </div>
                    ` : ''}
                </div>
                ${!isAdminMode ? `<a href="https://wa.me/${product.contact_phone.replace(/\D/g, '')}" target="_blank" style="position:absolute; inset:0; z-index:1;"></a>` : ''}
            </div>
        `).join('');
    };

    window.moderateProduct = async (id, action) => {
        await fetch(`/api/admin/${action}/${id}`, { method: 'POST' });
        loadProducts();
    };

    const showView = (view) => {
        currentView = view;
        feedLink.classList.remove('active');
        servicesLink.classList.remove('active');
        zonesLink.classList.remove('active');
        adminLink.classList.remove('active');

        feedContainer.style.display = (view === 'zones') ? 'none' : 'block';
        zonesView.style.display = (view === 'zones') ? 'block' : 'none';
        addBtn.style.display = (view === 'zones' || isAdminMode) ? 'none' : 'flex';

        if (view === 'product') feedLink.classList.add('active');
        if (view === 'service') servicesLink.classList.add('active');
        if (view === 'zones') { zonesLink.classList.add('active'); renderZones(); }
        if (view === 'admin') adminLink.classList.add('active');

        if (view !== 'zones') loadProducts();
    };

    feedLink.addEventListener('click', (e) => { e.preventDefault(); isAdminMode = false; showView('product'); });
    servicesLink.addEventListener('click', (e) => { e.preventDefault(); isAdminMode = false; showView('service'); });
    zonesLink.addEventListener('click', (e) => { e.preventDefault(); isAdminMode = false; showView('zones'); });
    adminLink.addEventListener('click', (e) => { e.preventDefault(); isAdminMode = true; showView('admin'); });

    const renderZones = () => {
        const zones = ['Plaza Orfila, Barcelona', 'Carrer Gran de Sant Andreu, Barcelona', 'La Sagrera, Barcelona', 'Fabra i Puig, Barcelona', 'Trinitat Vella, Barcelona', 'Bon Pastor, Barcelona', 'Baró de Viver, Barcelona'];
        zonesView.innerHTML = `<h2>Barrios de Sant Andreu</h2>` + zones.map(zone => `
            <div class="zone-card">
                <h3 class="zone-name"><i class="fas fa-map-marker-alt"></i> ${zone.split(',')[0]}</h3>
                <div class="map-container">
                    <iframe width="100%" height="200" style="border:0;" loading="lazy" src="https://maps.google.com/maps?q=${encodeURIComponent(zone)}&t=&z=15&ie=UTF8&iwloc=&output=embed"></iframe>
                </div>
            </div>
        `).join('');
    };

    productForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fileInput = document.getElementById('image-file');
        let imageUrl = null;
        if (fileInput.files.length > 0) {
            const formData = new FormData();
            formData.append('file', fileInput.files[0]);
            const uploadRes = await fetch('/api/upload', { method: 'POST', body: formData });
            const uploadData = await uploadRes.json();
            imageUrl = uploadData.url;
        }

        const productData = {
            title: document.getElementById('title').value,
            description: document.getElementById('description').value,
            category: document.getElementById('category').value,
            price: parseFloat(document.getElementById('price').value) || 0,
            transaction_type: document.getElementById('transaction_type').value,
            zone: document.getElementById('zone').value,
            contact_phone: document.getElementById('contact_phone').value,
            image_url: imageUrl,
            is_location_verified: isLocationVerified ? 1 : 0,
            item_type: itemTypeSelect.value
        };

        const response = await fetch('/api/products', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(productData)
        });

        if (response.ok) {
            alert('¡Enviado para revisión!');
            addModal.style.display = 'none';
            productForm.reset();
            loadProducts();
        }
    });

    loadProducts();
});
