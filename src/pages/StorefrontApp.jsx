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
  updateCartQty,
} from '../lib/store';

export default function StorefrontApp() {
  const [products, setProducts] = useState([]);
  const [posts, setPosts] = useState([]);
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  const pushToast = useCallback((message, isError = false) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, isError }]);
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
        pushToast('Menu sedang tidak tersedia.', true);
        return;
      }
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

  const handleClearCart = useCallback(() => {
    setCart(clearCart());
    pushToast('Keranjang dikosongkan.');
  }, [pushToast]);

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

  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);

  return (
    <div className="texture-contour min-h-screen bg-void text-ink-primary">
      <a
        href="#main-content"
        className="fixed -top-24 left-4 z-50 rounded-[6px] bg-pijar px-4 py-3 font-bold text-ink-dark transition-[top] duration-150 focus:top-4"
      >
        Langsung ke konten utama
      </a>

      <Header cartCount={cartCount} onOpenCart={() => setCartOpen(true)} />

      <main id="main-content">
        <Hero onQuickAddFeatured={handleQuickAddFeatured} />

        <MenuRail
          products={products}
          onSelectProduct={(product) => setModal({ type: 'product', item: product })}
        />

        <AboutStack />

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

      <DetailModal
        modal={modal}
        onClose={() => setModal(null)}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        open={cartOpen}
        cart={cart}
        products={products}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onClear={handleClearCart}
        onSubmitOrder={handleSubmitOrder}
      />

      <ToastRegion toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
