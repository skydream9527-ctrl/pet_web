class PetShop {
  constructor() {
    this.products = [];
    this.filteredProducts = [];
    this.currentCategory = 'all';
    this.currentSubcategory = 'all';
    this.currentSearch = '';
    this.priceMin = null;
    this.priceMax = null;
    this.sortBy = 'default';
    this.cart = [];
    this.favorites = [];
    this.currentModalProductId = null;
    this.currentSlide = 0;
    this.carouselInterval = null;
    
    this.init();
  }

  async init() {
    await this.loadProducts();
    this.bindEvents();
    this.initCarousel();
    this.initDealTimer();
    this.renderProducts();
    this.updateStats();
  }

  async loadProducts() {
    const loadingEl = document.getElementById('loadingIndicator');
    loadingEl.style.display = 'block';
    
    try {
      const response = await fetch('/api/products');
      const data = await response.json();
      this.products = data.products || [];
      this.filteredProducts = [...this.products];
    } catch (error) {
      console.error('加载商品数据失败:', error);
      this.products = [];
      this.filteredProducts = [];
    } finally {
      loadingEl.style.display = 'none';
    }
  }

  bindEvents() {
    // Category filters - sub nav
    document.querySelectorAll('.sub-link[data-category]').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        document.querySelectorAll('.sub-link').forEach(l => l.classList.remove('active'));
        e.target.classList.add('active');
        this.currentCategory = e.target.dataset.category;
        this.applyFilters();
        this.updateCategoryTitle();
      });
    });

    // Category filters - sidebar
    document.querySelectorAll('.filter-link[data-category]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        document.querySelectorAll('.filter-link[data-category]').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        this.currentCategory = e.target.dataset.category;
        this.applyFilters();
        this.updateCategoryTitle();
      });
    });

    // Subcategory filters
    document.querySelectorAll('.filter-link[data-subcategory]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        document.querySelectorAll('.filter-link[data-subcategory]').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        this.currentSubcategory = e.target.dataset.subcategory;
        this.applyFilters();
      });
    });

    // Search
    const searchInput = document.getElementById('searchInput');
    const searchBtn = document.getElementById('searchBtn');
    
    searchInput.addEventListener('input', (e) => {
      this.currentSearch = e.target.value.toLowerCase();
      this.applyFilters();
    });
    
    searchBtn.addEventListener('click', () => {
      this.currentSearch = searchInput.value.toLowerCase();
      this.applyFilters();
    });

    // Price range
    document.getElementById('priceMin').addEventListener('input', (e) => {
      this.priceMin = e.target.value ? parseFloat(e.target.value) : null;
    });

    document.getElementById('priceMax').addEventListener('input', (e) => {
      this.priceMax = e.target.value ? parseFloat(e.target.value) : null;
    });

    document.getElementById('priceApply').addEventListener('click', () => {
      this.applyFilters();
    });

    // Sort
    document.getElementById('sortSelect').addEventListener('change', (e) => {
      this.sortBy = e.target.value;
      this.applyFilters();
    });

    // Reset filters
    document.getElementById('resetFilters').addEventListener('click', () => {
      this.resetFilters();
    });

    // Modal
    document.querySelector('.modal-close').addEventListener('click', () => {
      this.closeModal();
    });

    document.getElementById('productModal').addEventListener('click', (e) => {
      if (e.target === document.getElementById('productModal')) {
        this.closeModal();
      }
    });

    // Add to cart
    document.getElementById('addToCartBtn').addEventListener('click', (e) => {
      if (this.currentModalProductId !== null) {
        this.addToCart(this.currentModalProductId, e);
      }
    });

    // Wishlist
    document.querySelector('.btn-wishlist').addEventListener('click', (e) => {
      if (this.currentModalProductId !== null) {
        this.toggleFavorite(this.currentModalProductId, e);
      }
    });

    // Cart icon toggle
    document.getElementById('cartIcon').addEventListener('click', () => {
      this.toggleCart();
    });

    // Cart close
    document.getElementById('cartClose').addEventListener('click', () => {
      this.toggleCart();
    });

    // Cart overlay click
    document.getElementById('cartOverlay').addEventListener('click', () => {
      this.toggleCart();
    });

    // Continue shopping (cart)
    document.getElementById('continueShopping').addEventListener('click', () => {
      this.toggleCart();
    });

    // Checkout
    document.getElementById('checkoutBtn').addEventListener('click', () => {
      this.openCheckout();
    });

    // Checkout close
    document.getElementById('checkoutClose').addEventListener('click', () => {
      this.closeCheckout();
    });

    document.getElementById('checkoutModal').addEventListener('click', (e) => {
      if (e.target === document.getElementById('checkoutModal')) {
        this.closeCheckout();
      }
    });

    // Back to cart
    document.getElementById('backToCart').addEventListener('click', () => {
      this.closeCheckout();
      this.toggleCart(true);
    });

    // Submit order
    document.getElementById('submitOrder').addEventListener('click', () => {
      this.submitOrder();
    });

    // Continue shopping (success)
    document.getElementById('continueShoppingSuccess').addEventListener('click', () => {
      this.closeOrderSuccess();
    });

    document.getElementById('orderSuccessModal').addEventListener('click', (e) => {
      if (e.target === document.getElementById('orderSuccessModal')) {
        this.closeOrderSuccess();
      }
    });

    // Back to top
    document.getElementById('backToTop').addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // Category cards click
    document.querySelectorAll('.category-card[data-category]').forEach(card => {
      card.addEventListener('click', () => {
        this.currentCategory = card.dataset.category;
        document.querySelectorAll('.sub-link[data-category]').forEach(l => {
          l.classList.toggle('active', l.dataset.category === this.currentCategory);
        });
        document.querySelectorAll('.filter-link[data-category]').forEach(b => {
          b.classList.toggle('active', b.dataset.category === this.currentCategory);
        });
        this.applyFilters();
        this.updateCategoryTitle();
        document.querySelector('.products-area').scrollIntoView({ behavior: 'smooth' });
      });
    });

    // Carousel buttons
    document.getElementById('carouselPrev').addEventListener('click', () => this.prevSlide());
    document.getElementById('carouselNext').addEventListener('click', () => this.nextSlide());
    document.querySelectorAll('.dot').forEach((dot, index) => {
      dot.addEventListener('click', () => this.goToSlide(index));
    });

    // Update time
    this.updateTime();
  }

  // Carousel
  initCarousel() {
    this.startCarousel();
  }

  startCarousel() {
    this.carouselInterval = setInterval(() => this.nextSlide(), 5000);
  }

  stopCarousel() {
    clearInterval(this.carouselInterval);
  }

  nextSlide() {
    const slides = document.querySelectorAll('.carousel-slide');
    const dots = document.querySelectorAll('.dot');
    slides[this.currentSlide].classList.remove('active');
    dots[this.currentSlide].classList.remove('active');
    this.currentSlide = (this.currentSlide + 1) % slides.length;
    slides[this.currentSlide].classList.add('active');
    dots[this.currentSlide].classList.add('active');
  }

  prevSlide() {
    const slides = document.querySelectorAll('.carousel-slide');
    const dots = document.querySelectorAll('.dot');
    slides[this.currentSlide].classList.remove('active');
    dots[this.currentSlide].classList.remove('active');
    this.currentSlide = (this.currentSlide - 1 + slides.length) % slides.length;
    slides[this.currentSlide].classList.add('active');
    dots[this.currentSlide].classList.add('active');
  }

  goToSlide(index) {
    const slides = document.querySelectorAll('.carousel-slide');
    const dots = document.querySelectorAll('.dot');
    slides[this.currentSlide].classList.remove('active');
    dots[this.currentSlide].classList.remove('active');
    this.currentSlide = index;
    slides[this.currentSlide].classList.add('active');
    dots[this.currentSlide].classList.add('active');
    this.stopCarousel();
    this.startCarousel();
  }

  // Deal Timer
  initDealTimer() {
    let hours = 8, minutes = 45, seconds = 32;
    
    setInterval(() => {
      seconds--;
      if (seconds < 0) {
        seconds = 59;
        minutes--;
      }
      if (minutes < 0) {
        minutes = 59;
        hours--;
      }
      if (hours < 0) {
        hours = 23;
        minutes = 59;
        seconds = 59;
      }
      
      const timerEl = document.getElementById('dealTimer');
      if (timerEl) {
        timerEl.textContent = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
      }
    }, 1000);
  }

  applyFilters() {
    this.filteredProducts = this.products.filter(product => {
      if (this.currentCategory !== 'all' && product.category !== this.currentCategory) {
        return false;
      }

      if (this.currentSubcategory !== 'all' && this.currentSubcategory !== 'all-pets') {
        if (product.subcategory !== this.currentSubcategory && product.subcategory !== 'all') {
          return false;
        }
      }

      if (this.currentSearch) {
        const searchIn = `${product.name} ${product.description} ${product.tags.join(' ')}`.toLowerCase();
        if (!searchIn.includes(this.currentSearch)) {
          return false;
        }
      }

      if (this.priceMin !== null && product.price < this.priceMin) {
        return false;
      }
      if (this.priceMax !== null && product.price > this.priceMax) {
        return false;
      }

      return true;
    });

    this.sortProducts();
    this.renderProducts();
    this.updateStats();
  }

  sortProducts() {
    switch (this.sortBy) {
      case 'price-asc':
        this.filteredProducts.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        this.filteredProducts.sort((a, b) => b.price - a.price);
        break;
      case 'sales':
        this.filteredProducts.sort((a, b) => b.sales - a.sales);
        break;
      case 'rating':
        this.filteredProducts.sort((a, b) => b.rating - a.rating);
        break;
      default:
        this.filteredProducts.sort((a, b) => a.id - b.id);
    }
  }

  renderProducts() {
    const container = document.getElementById('productsContainer');
    const noResults = document.getElementById('noResults');

    if (this.filteredProducts.length === 0) {
      container.innerHTML = '';
      noResults.style.display = 'block';
      return;
    }

    noResults.style.display = 'none';

    container.innerHTML = this.filteredProducts.map(product => this.createProductCard(product)).join('');

    // Bind click events
    container.querySelectorAll('.product-card').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('.quick-add-btn') || e.target.closest('.quick-wishlist-btn')) return;
        const productId = parseInt(card.dataset.id);
        this.openModal(productId);
      });
    });

    // Bind quick add buttons
    container.querySelectorAll('.quick-add-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const productId = parseInt(btn.dataset.id);
        this.addToCart(productId, e);
      });
    });

    // Bind wishlist buttons
    container.querySelectorAll('.quick-wishlist-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const productId = parseInt(btn.dataset.id);
        this.toggleFavorite(productId, e);
      });
    });
  }

  createProductCard(product) {
    const discount = Math.round((1 - product.price / product.originalPrice) * 100);
    const stars = '⭐'.repeat(Math.floor(product.rating));

    return `
      <div class="product-card" data-id="${product.id}">
        <div class="product-image">
          <img src="${product.image}" alt="${product.name}" onerror="this.style.display='none';this.parentElement.innerHTML='<span class=product-emoji>${product.emoji}</span>';">
          <div class="product-badges">
            ${discount > 0 ? `<span class="badge badge-deal">-${discount}%</span>` : ''}
            ${product.inStock ? '<span class="badge badge-prime">会员</span>' : ''}
          </div>
        </div>
        <div class="product-info">
          <h3 class="product-name">${product.name}</h3>
          <div class="product-rating">
            <span class="stars">${stars}</span>
            <span class="rating-count">${product.rating}</span>
          </div>
          <div class="product-price">
            <span class="price-current">¥${product.price.toFixed(2)}</span>
            ${discount > 0 ? `<span class="price-original">¥${product.originalPrice.toFixed(2)}</span>` : ''}
            ${discount > 0 ? `<span class="price-discount">-${discount}%</span>` : ''}
          </div>
          <div class="product-delivery">
            <strong>免费配送</strong> 预计明天送达
          </div>
          <div class="product-tags">
            ${product.tags.map(tag => `<span>${tag}</span>`).join('')}
          </div>
          <div class="product-actions">
            <button class="quick-add-btn" data-id="${product.id}">🛒 加入购物车</button>
            <button class="quick-wishlist-btn" data-id="${product.id}">❤️</button>
          </div>
        </div>
      </div>
    `;
  }

  openModal(productId) {
    const product = this.products.find(p => p.id === productId);
    if (!product) return;

    this.currentModalProductId = productId;
    const discount = Math.round((1 - product.price / product.originalPrice) * 100);
    const stars = '⭐'.repeat(Math.floor(product.rating));

    document.getElementById('modalEmoji').src = product.image;
    document.getElementById('modalEmoji').alt = product.name;
    document.getElementById('modalEmoji').onerror = function() {
      this.style.display = 'none';
      this.parentElement.innerHTML = '<span class="product-emoji">' + product.emoji + '</span>';
    };
    document.getElementById('modalName').textContent = product.name;
    document.getElementById('modalStars').textContent = stars;
    document.getElementById('modalRatingCount').textContent = `${product.rating} (${product.sales} 条评价)`;
    
    const priceStr = product.price.toFixed(2);
    const [main, cents] = priceStr.split('.');
    document.querySelector('#modalPrice').textContent = main;
    document.querySelector('#modalPriceCents').textContent = '.' + cents;
    
    document.getElementById('modalOriginalPrice').textContent = `原价: ¥${product.originalPrice.toFixed(2)}`;
    document.getElementById('modalDiscount').textContent = discount > 0 ? `-${discount}%` : '';
    document.getElementById('modalSales').textContent = product.sales;
    document.getElementById('modalStock').innerHTML = product.inStock 
      ? '<span class="stock-status stock-in">✅ 有货</span>' 
      : '<span class="stock-status stock-out">❌ 暂时缺货</span>';

    const tagsContainer = document.getElementById('modalTags');
    tagsContainer.innerHTML = product.tags.map(tag => `<span>${tag}</span>`).join('');
    document.getElementById('modalDesc').textContent = product.description;

    const addToCartBtn = document.getElementById('addToCartBtn');
    if (!product.inStock) {
      addToCartBtn.disabled = true;
      addToCartBtn.textContent = '❌ 暂时缺货';
    } else {
      addToCartBtn.disabled = false;
      addToCartBtn.textContent = '🛒 加入购物车';
    }

    document.getElementById('productModal').classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  closeModal() {
    document.getElementById('productModal').classList.remove('active');
    document.body.style.overflow = '';
    this.currentModalProductId = null;
  }

  addToCart(productId, event) {
    const product = this.products.find(p => p.id === productId);
    if (!product || !product.inStock) return;

    const existingItem = this.cart.find(item => item.id === productId);
    if (existingItem) {
      existingItem.quantity += 1;
    } else {
      this.cart.push({
        id: product.id,
        name: product.name,
        price: product.price,
        originalPrice: product.originalPrice,
        image: product.image,
        emoji: product.emoji,
        quantity: 1
      });
    }

    if (event) {
      this.createFlyingProduct(product.image, event);
    }

    const cartIcon = document.getElementById('cartBadge');
    cartIcon.classList.remove('update');
    void cartIcon.offsetWidth;
    cartIcon.classList.add('update');

    this.updateCartBadge();
    this.renderCart();
    this.showToast(`已将 "${product.name}" 加入购物车`);
  }

  createFlyingEmoji(event) {
    const flyEl = document.createElement('span');
    flyEl.className = 'fly-to-cart';
    flyEl.textContent = '🛒';
    flyEl.style.left = event.clientX + 'px';
    flyEl.style.top = event.clientY + 'px';
    document.body.appendChild(flyEl);
    
    const cartIcon = document.getElementById('cartIcon');
    const cartRect = cartIcon.getBoundingClientRect();
    
    requestAnimationFrame(() => {
      flyEl.style.left = (cartRect.left + cartRect.width / 2) + 'px';
      flyEl.style.top = (cartRect.top + cartRect.height / 2) + 'px';
      flyEl.style.transform = 'scale(0.3)';
      flyEl.style.opacity = '0.5';
    });
    
    setTimeout(() => flyEl.remove(), 700);
  }

  createFlyingProduct(image, event) {
    const flyEl = document.createElement('img');
    flyEl.src = image;
    flyEl.className = 'fly-to-cart';
    flyEl.style.width = '50px';
    flyEl.style.height = '50px';
    flyEl.style.objectFit = 'contain';
    flyEl.style.left = (event.clientX - 25) + 'px';
    flyEl.style.top = (event.clientY - 25) + 'px';
    flyEl.style.borderRadius = '8px';
    flyEl.style.boxShadow = '0 4px 12px rgba(0,0,0,0.2)';
    document.body.appendChild(flyEl);
    
    const cartIcon = document.getElementById('cartIcon');
    const cartRect = cartIcon.getBoundingClientRect();
    
    requestAnimationFrame(() => {
      flyEl.style.left = (cartRect.left + cartRect.width / 2 - 25) + 'px';
      flyEl.style.top = (cartRect.top + cartRect.height / 2 - 25) + 'px';
      flyEl.style.transform = 'scale(0.3)';
      flyEl.style.opacity = '0.5';
    });
    
    setTimeout(() => flyEl.remove(), 700);
  }

  removeFromCart(productId) {
    const cartItemEl = document.querySelector(`.cart-item[data-id="${productId}"]`);
    if (cartItemEl) {
      cartItemEl.classList.add('removing');
      setTimeout(() => {
        this.cart = this.cart.filter(item => item.id !== productId);
        this.updateCartBadge();
        this.renderCart();
      }, 300);
    } else {
      this.cart = this.cart.filter(item => item.id !== productId);
      this.updateCartBadge();
      this.renderCart();
    }
  }

  updateCartQuantity(productId, delta) {
    const item = this.cart.find(item => item.id === productId);
    if (!item) return;

    item.quantity += delta;
    if (item.quantity <= 0) {
      this.removeFromCart(productId);
      return;
    }

    this.updateCartBadge();
    this.renderCart();
  }

  updateCartBadge() {
    const totalItems = this.cart.reduce((sum, item) => sum + item.quantity, 0);
    document.getElementById('cartBadge').textContent = totalItems;
    document.getElementById('cartCount').textContent = totalItems;
  }

  toggleCart(forceOpen = false) {
    const cartSidebar = document.getElementById('cartSidebar');
    const cartOverlay = document.getElementById('cartOverlay');
    const isOpen = cartSidebar.classList.contains('open');
    
    if (forceOpen || !isOpen) {
      cartSidebar.classList.add('open');
      cartOverlay.classList.add('active');
      this.renderCart();
    } else {
      cartSidebar.classList.remove('open');
      cartOverlay.classList.remove('active');
    }
  }

  renderCart() {
    const cartItemsEl = document.getElementById('cartItems');
    const emptyCartEl = document.getElementById('emptyCart');
    const cartFooterEl = document.getElementById('cartFooter');

    if (this.cart.length === 0) {
      cartItemsEl.innerHTML = `
        <div class="empty-cart" id="emptyCart">
          <div class="empty-cart-pets">
            <span>🐾</span>
            <span>🐕</span>
            <span>🐱</span>
          </div>
          <span class="empty-cart-icon">🛒</span>
          <h3>购物车是空的</h3>
          <p>快去挑选心仪的宠物用品吧~</p>
          <button class="btn-primary" id="continueShopping">🐾 去逛逛</button>
        </div>
      `;
      cartFooterEl.style.display = 'none';
      document.getElementById('continueShopping').addEventListener('click', () => {
        this.toggleCart();
      });
      return;
    }

    cartFooterEl.style.display = 'block';

    let html = '';
    this.cart.forEach(item => {
      const subtotal = (item.price * item.quantity).toFixed(2);
      html += `
        <div class="cart-item" data-id="${item.id}">
          <div class="cart-item-image">
            <img src="${item.image}" alt="${item.name}" style="max-width:100%;max-height:100%;object-fit:contain;" onerror="this.style.display='none';this.parentElement.innerHTML='<span class=cart-item-emoji>${item.emoji || '📦'}</span>';">
          </div>
          <div class="cart-item-info">
            <h4 class="cart-item-name">${item.name}</h4>
            <div class="cart-item-price">¥${item.price.toFixed(2)}</div>
          </div>
          <div class="cart-item-quantity">
            <button class="qty-btn qty-minus" data-id="${item.id}">-</button>
            <span class="qty-value">${item.quantity}</span>
            <button class="qty-btn qty-plus" data-id="${item.id}">+</button>
          </div>
          <div class="cart-item-subtotal">¥${subtotal}</div>
        </div>
      `;
    });

    cartItemsEl.innerHTML = html;

    cartItemsEl.querySelectorAll('.qty-minus').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.updateCartQuantity(parseInt(e.target.dataset.id), -1);
      });
    });

    cartItemsEl.querySelectorAll('.qty-plus').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.updateCartQuantity(parseInt(e.target.dataset.id), 1);
      });
    });

    this.updateCartSummary();
  }

  updateCartSummary() {
    const totalItems = this.cart.reduce((sum, item) => sum + item.quantity, 0);
    const totalPrice = this.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const totalOriginalPrice = this.cart.reduce((sum, item) => sum + item.originalPrice * item.quantity, 0);
    const discountAmount = totalOriginalPrice - totalPrice;

    document.getElementById('cartTotalItems').textContent = `${totalItems} 件`;
    document.getElementById('cartTotalPrice').textContent = `¥${totalOriginalPrice.toFixed(2)}`;
    document.getElementById('cartDiscount').textContent = `-¥${discountAmount.toFixed(2)}`;
    document.getElementById('cartFinalPrice').textContent = `¥${totalPrice.toFixed(2)}`;
  }

  toggleFavorite(productId, event) {
    const product = this.products.find(p => p.id === productId);
    if (!product) return;

    const index = this.favorites.indexOf(productId);
    if (index === -1) {
      this.favorites.push(productId);
      this.showToast(`已收藏 "${product.name}"`);
    } else {
      this.favorites.splice(index, 1);
      this.showToast(`已取消收藏 "${product.name}"`);
    }
  }

  openCheckout() {
    if (this.cart.length === 0) {
      this.showToast('购物车是空的');
      return;
    }

    document.getElementById('cartSidebar').classList.remove('open');
    document.getElementById('cartOverlay').classList.remove('active');

    const checkoutItemsEl = document.getElementById('checkoutItems');
    let html = '';
    this.cart.forEach(item => {
      html += `
        <div class="checkout-item">
          <div class="checkout-item-image">
            <img src="${item.image}" alt="${item.name}" style="width:50px;height:50px;object-fit:contain;" onerror="this.style.display='none';this.parentElement.innerHTML='<span class=checkout-item-emoji>${item.emoji || '📦'}</span>';">
          </div>
          <div class="checkout-item-details">
            <span class="checkout-item-name">${item.name}</span>
            <span class="checkout-item-qty">x${item.quantity}</span>
          </div>
          <span class="checkout-item-price">¥${(item.price * item.quantity).toFixed(2)}</span>
        </div>
      `;
    });
    checkoutItemsEl.innerHTML = html;

    const totalPrice = this.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const totalOriginalPrice = this.cart.reduce((sum, item) => sum + item.originalPrice * item.quantity, 0);
    const discountAmount = totalOriginalPrice - totalPrice;
    const shipping = totalPrice >= 99 ? 0 : 10;
    const orderTotal = totalPrice + shipping;

    document.getElementById('orderSubtotal').textContent = `¥${totalOriginalPrice.toFixed(2)}`;
    document.getElementById('orderShipping').textContent = shipping === 0 ? '免运费' : `¥${shipping.toFixed(2)}`;
    document.getElementById('orderDiscount').textContent = `-¥${discountAmount.toFixed(2)}`;
    document.getElementById('orderTotal').textContent = `¥${orderTotal.toFixed(2)}`;

    document.getElementById('checkoutModal').classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  closeCheckout() {
    document.getElementById('checkoutModal').classList.remove('active');
    document.body.style.overflow = '';
  }

  submitOrder() {
    const name = document.getElementById('customerName').value.trim();
    const phone = document.getElementById('customerPhone').value.trim();
    const address = document.getElementById('customerAddress').value.trim();

    if (!name) {
      this.showToast('请输入收货人姓名');
      return;
    }
    if (!phone || !/^1[3-9]\d{9}$/.test(phone)) {
      this.showToast('请输入有效的手机号');
      return;
    }
    if (!address || address.length < 5) {
      this.showToast('请输入详细的收货地址');
      return;
    }

    const orderId = 'PS' + Date.now() + Math.random().toString(36).substr(2, 6).toUpperCase();

    this.closeCheckout();

    this.cart = [];
    this.updateCartBadge();

    document.getElementById('customerName').value = '';
    document.getElementById('customerPhone').value = '';
    document.getElementById('customerAddress').value = '';

    document.getElementById('orderId').textContent = orderId;
    document.getElementById('orderSuccessModal').classList.add('active');
  }

  closeOrderSuccess() {
    document.getElementById('orderSuccessModal').classList.remove('active');
    document.body.style.overflow = '';
  }

  showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    
    setTimeout(() => {
      toast.classList.remove('show');
    }, 2500);
  }

  updateStats() {
    document.getElementById('resultsCount').textContent = `共 ${this.filteredProducts.length} 件商品`;
  }

  updateCategoryTitle() {
    const titles = {
      all: '全部商品',
      food: '🍖 宠物食品',
      medicine: '💊 健康护理',
      toy: '🧸 宠物玩具'
    };
    document.getElementById('categoryTitle').textContent = titles[this.currentCategory] || '全部商品';
  }

  resetFilters() {
    this.currentCategory = 'all';
    this.currentSubcategory = 'all';
    this.currentSearch = '';
    this.priceMin = null;
    this.priceMax = null;
    this.sortBy = 'default';

    document.querySelectorAll('.sub-link[data-category]').forEach(b => b.classList.remove('active'));
    document.querySelector('.sub-link[data-category="all"]').classList.add('active');
    
    document.querySelectorAll('.filter-link[data-category]').forEach(b => b.classList.remove('active'));
    document.querySelector('.filter-link[data-category="all"]').classList.add('active');
    
    document.querySelectorAll('.filter-link[data-subcategory]').forEach(b => b.classList.remove('active'));
    document.querySelector('.filter-link[data-subcategory="all"]').classList.add('active');

    document.getElementById('searchInput').value = '';
    document.getElementById('priceMin').value = '';
    document.getElementById('priceMax').value = '';
    document.getElementById('sortSelect').value = 'default';

    this.filteredProducts = [...this.products];
    this.renderProducts();
    this.updateStats();
    this.updateCategoryTitle();
  }

  updateTime() {
    const now = new Date();
    const timeStr = now.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
    document.getElementById('updateTime').textContent = timeStr;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new PetShop();
});
