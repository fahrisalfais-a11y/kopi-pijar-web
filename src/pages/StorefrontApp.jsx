import { useCallback, useEffect, useState } from 'react';
import Header from '../components/Header';
import Hero from '../components/Hero';
import MenuRail from '../components/MenuRail';
import AboutStack from '../components/AboutStack';
import Features from '../components/Features';
import ProductShowcase from '../components/ProductShowcase';
import SocialProof from '../components/SocialProof';
import MicroblogSection from '../components/MicroblogSection';
import Footer from '../components/Footer';
import DetailModal from '../components/DetailModal';
import CartDrawer from '../components/CartDrawer';
import ToastRegion from '../components/ToastRegion';
import {
  FEATURED_PRODUCT_ID,
  addToCart,
  clearCart,
  getCart,
  getPosts,
  getProducts,
  resetDemoData,
  restoreCart,
  updateCartQty,
} from '../lib/store';
import { haptic } from '../lib/physics';
import { formatTableDestination } from '../lib/tables';

export default function StorefrontApp() {
  const [products, setProducts] = useState([]);
  const [posts, setPosts] = useState([]);
  const [cart, setCart] = useState([]);
  const [selectedTable, setSelectedTable] = useState(9);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  const pushToast = useCallback((message, options = {}) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const normalized =
      typeof options === 'boolean' ? { isError: options } : options;
    setToasts((prev) => [
      ...prev,
      { id, message, isError: Boolean(normalized.isError), action: normalized.action || null },
    ]);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadData = useCallback(() => {
    try {
      setError('');
      setProducts(getProducts());
      setPosts(getPosts({ onlyPublished: true }));
      setCart(getCart());
    } catch (err) {
      setError(err?.message || 'Penyimpanan browser tidak tersedia');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(loadData, 140);
    window.addEventListener('storage', loadData);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('storage', loadData);
    };
  }, [loadData]);

  const handleAddToCart = useCallback(
    (product) => {
      if (!product || !product.available) {
        haptic([12, 24, 12]);
        pushToast('Menu sedang tidak tersedia.', { isError: true });
        return;
      }
      haptic(8);
      setCart(addToCart(product.id));
      pushToast(`${product.name} ditambahkan ke keranjang.`);
    },
    [pushToast]
  );

  const handleQuickAddFeatured = useCallback(() => {
    const featured =
      products.find((p) => p.id === FEATURED_PRODUCT_ID) ||
      products.find((p) => p.category === 'Kopi') ||
      products[0];
    if (featured) handleAddToCart(featured);
  }, [products, handleAddToCart]);

  const handleUpdateQty = useCallback((productId, delta) => {
    setCart(updateCartQty(productId, delta));
  }, []);

  // Apple Agency: instant clear with 5s Undo button (no blocking confirm)
  const handleClearCart = useCallback(() => {
    const snapshot = [...cart];
    if (snapshot.length === 0) return;
    setCart(clearCart());
    pushToast('Keranjang dikosongkan.', {
      action: {
        label: 'Urungkan',
        onClick: () => {
          setCart(restoreCart(snapshot));
          pushToast('Isi keranjang dipulihkan.');
        },
      },
    });
  }, [cart, pushToast]);

  const handleSubmitOrder = useCallback(
    (destination, totalLabel) => {
      setCart(clearCart());
      setCartOpen(false);
      pushToast(`Pesanan demo tercatat untuk ${destination} (${totalLabel}).`);
    },
    [pushToast]
  );

  const handleRecoverDemo = useCallback(() => {
    resetDemoData();
    loadData();
    pushToast('Data katalog demo dipulihkan.');
  }, [loadData, pushToast]);

  const handleSelectTableFromMap = useCallback(
    (tableNum) => {
      setSelectedTable(tableNum);
      haptic(6);
      pushToast(`${formatTableDestination(tableNum)} dipilih untuk pesanan.`);
    },
    [pushToast]
  );

  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const anyOverlayOpen = Boolean(modal) || cartOpen || mobileSheetOpen;

  return (
    <div className="texture-contour min-h-screen bg-void bg-speckled-graphite text-ink-primary">
      <a
        href="#main-content"
        className="fixed -top-24 left-4 z-50 rounded-[6px] bg-pijar px-4 py-3 font-bold text-ink-dark transition-[top] duration-150 focus:top-4"
      >
        Langsung ke konten utama
      </a>

      <Header
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        onSheetChange={setMobileSheetOpen}
      />

      {/* Dim-to-focus background recession when a modal or sheet is active */}
      <div className={['page-recede', anyOverlayOpen ? 'page-recede--active' : ''].join(' ')}>
        <main id="main-content">
          <Hero selectedTable={selectedTable} onQuickAddFeatured={handleQuickAddFeatured} />

          <MenuRail
            products={products}
            onSelectProduct={(product) => setModal({ type: 'product', item: product })}
          />

          <AboutStack
            selectedTable={selectedTable}
            onSelectTable={handleSelectTableFromMap}
            onOpenCart={() => setCartOpen(true)}
          />

          <Features />

          <ProductShowcase
            products={products}
            loading={loading}
            error={error}
            cartCount={cartCount}
            onOpenCart={() => setCartOpen(true)}
            onSelectProduct={(product) => setModal({ type: 'product', item: product })}
            onAddToCart={handleAddToCart}
            onRecoverDemo={handleRecoverDemo}
          />

          <SocialProof />

          <MicroblogSection
            posts={posts}
            loading={loading}
            error={error}
            onReadPost={(post) => setModal({ type: 'post', item: post })}
            onRecoverDemo={handleRecoverDemo}
          />
        </main>

        <Footer />
      </div>

      <DetailModal
        modal={modal}
        onClose={() => setModal(null)}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        open={cartOpen}
        cart={cart}
        products={products}
        selectedTable={selectedTable}
        onSelectTable={setSelectedTable}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onClear={handleClearCart}
        onSubmitOrder={handleSubmitOrder}
      />

      <ToastRegion toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
