import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { Heart } from 'lucide-react';
import { AccountView } from './components/AccountView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { BottomNav } from './components/BottomNav';
import { CartView } from './components/CartView';
import { EmailPreferencesView } from './components/EmailPreferencesView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { HomeStorefrontView } from './components/HomeStorefrontView';
import { MessagesView, type ActiveChatTarget } from './components/MessagesView';
import { MyOrdersView } from './components/MyOrdersView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PageGuideBanner } from './components/PageGuideBanner';
import { ProductCard } from './components/ProductCard';
import { ProductModal } from './components/ProductModal';
import { SellerHubView } from './components/SellerHubView';
import { SellerRegistrationView } from './components/SellerRegistrationView';
import { SellerStorefrontView } from './components/SellerStorefrontView';
import { WelcomeTourModal } from './components/WelcomeTourModal';
import {
  CATEGORIES,
  getDiscountPercent,
  INITIAL_CATALOG,
  isSellerSubscribed,
} from './data/catalog';
import {
  DEFAULT_DELIVERY_SETTINGS,
  DEFAULT_PLATFORM_CONFIG,
} from './data/deliveryZones';
import {
  ADMIN_EMAIL,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './lib/firebase';
import { sendAccountEmailEvent, sendWelcomeEmail } from './lib/emailClient';
import type {
  AppView,
  CartItem,
  CategorySlug,
  ChatMessage,
  DeliveryZonesSettings,
  Order,
  PlatformConfig,
  Product,
  ProductReview,
  ProductVariant,
  SellerProfile,
  SellerSubscription,
  SellerVerification,
  StoreAnnouncement,
} from './types/marketplace';

const WISHLIST_KEY = 'kisakye_wishlist_v1';
const CART_KEY = 'kisakye_cart_v1';
const WELCOME_TOUR_KEY = 'kisakye_welcome_tour_v1';

function MarketplaceApp() {
  const [view, setView] = useState<AppView>('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<CategorySlug | 'all'>('all');
  const [filterMode, setFilterMode] = useState<'all' | 'deals' | 'wholesale'>('all');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [tourOpen, setTourOpen] = useState(false);
  const [tourRole, setTourRole] = useState<'buyer' | 'seller'>('buyer');

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [sellerProfile, setSellerProfile] = useState<SellerProfile | null>(null);
  const [sellerVerification, setSellerVerification] = useState<SellerVerification | null>(null);
  const [editInitialStep, setEditInitialStep] = useState(1);

  const [liveProducts, setLiveProducts] = useState<Product[]>([]);
  const [approvedSellers, setApprovedSellers] = useState<SellerProfile[]>([]);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [myProducts, setMyProducts] = useState<Product[]>([]);
  const [mySubscriptions, setMySubscriptions] = useState<SellerSubscription[]>([]);
  const [sellerOrders, setSellerOrders] = useState<Order[]>([]);
  const [buyerOrders, setBuyerOrders] = useState<Order[]>([]);
  const [loadingBuyerOrders, setLoadingBuyerOrders] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatTarget, setChatTarget] = useState<ActiveChatTarget | null>(null);
  const [announcement, setAnnouncement] = useState<StoreAnnouncement | null>(null);
  const [deliverySettings, setDeliverySettings] =
    useState<DeliveryZonesSettings>(DEFAULT_DELIVERY_SETTINGS);
  const [platformConfig, setPlatformConfig] = useState<PlatformConfig>(DEFAULT_PLATFORM_CONFIG);
  const [activeShopKey, setActiveShopKey] = useState<string | null>(null);
  const prevSubscribedRef = useRef<boolean | null>(null);
  const deepLinkHandledRef = useRef<boolean>(false);

  const isAdmin = Boolean(user?.emailVerified && user.email === ADMIN_EMAIL);

  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(WISHLIST_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
    } catch {
      // Ignore storage error
    }
  }, [wishlist]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage error
    }
  }, [cart]);

  // Show welcoming tour automatically once for first-time visitors on Home
  useEffect(() => {
    try {
      if (localStorage.getItem(WELCOME_TOUR_KEY) === '1') return;
    } catch {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    if (
      params.get('pesapal_callback') === '1' ||
      params.get('verifyEmail') ||
      params.get('product') ||
      params.get('shop')
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      setTourRole('buyer');
      setTourOpen(true);
    }, 650);
    return () => window.clearTimeout(timer);
  }, []);

  const openGuide = useCallback((role: 'buyer' | 'seller' = 'buyer') => {
    setTourRole(role);
    setTourOpen(true);
  }, []);

  const closeTour = useCallback(() => {
    setTourOpen(false);
    try {
      localStorage.setItem(WELCOME_TOUR_KEY, '1');
    } catch {
      // Ignore storage error
    }
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2400);
  }, []);

  const loadLiveProducts = useCallback(async () => {
    try {
      const q = query(collection(db, 'products'), where('active', '==', true), limit(40));
      const snap = await getDocs(q);
      const items: Product[] = snap.docs.map((d) => {
        const data = d.data() as Omit<Product, 'id'>;
        return {
          ...data,
          id: d.id,
          isLiveListing: true,
        };
      });
      setLiveProducts(items);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'products');
    }
  }, []);

  const loadApprovedSellers = useCallback(async () => {
    try {
      const q = query(collection(db, 'sellers'), where('status', '==', 'approved'), limit(12));
      const snap = await getDocs(q);
      setApprovedSellers(snap.docs.map((d) => d.data() as SellerProfile));
    } catch {
      // Non-blocking: falls back to shops derived from catalog products
    }
  }, []);

  const loadReviews = useCallback(async () => {
    try {
      const q = query(collection(db, 'reviews'), limit(12));
      const snap = await getDocs(q);
      const items: ProductReview[] = snap.docs.map((d) => ({
        ...(d.data() as Omit<ProductReview, 'id'>),
        id: d.id,
      }));
      setReviews(items);
    } catch {
      // Non-blocking: shows honest empty state when unavailable
    }
  }, []);

  const loadAnnouncement = useCallback(async () => {
    try {
      const snap = await getDoc(doc(db, 'settings', 'announcement'));
      if (snap.exists()) {
        setAnnouncement(snap.data() as StoreAnnouncement);
      } else {
        setAnnouncement(null);
      }
    } catch {
      setAnnouncement(null);
    }
  }, []);

  const loadDeliverySettings = useCallback(async () => {
    try {
      const snap = await getDoc(doc(db, 'settings', 'deliveryZones'));
      if (snap.exists()) {
        const data = snap.data() as DeliveryZonesSettings;
        if (Array.isArray(data.zones) && data.zones.length > 0) {
          setDeliverySettings(data);
        }
      }
    } catch {
      // Keep default Uganda delivery zones
    }
  }, []);

  const loadPlatformConfig = useCallback(async () => {
    try {
      const snap = await getDoc(doc(db, 'settings', 'platform'));
      if (snap.exists()) {
        setPlatformConfig({
          ...DEFAULT_PLATFORM_CONFIG,
          ...(snap.data() as Partial<PlatformConfig>),
        });
      }
    } catch {
      // Keep default platform config
    }
  }, []);

  const loadSellerData = useCallback(async (uid: string) => {
    try {
      const sellerSnap = await getDoc(doc(db, 'sellers', uid));
      if (sellerSnap.exists()) {
        setSellerProfile(sellerSnap.data() as SellerProfile);
        const verifySnap = await getDoc(doc(db, 'sellers', uid, 'private', 'verification'));
        if (verifySnap.exists()) {
          setSellerVerification(verifySnap.data() as SellerVerification);
        }
        try {
          const myProdQ = query(
            collection(db, 'products'),
            where('ownerId', '==', uid),
            limit(50),
          );
          const myProdSnap = await getDocs(myProdQ);
          setMyProducts(
            myProdSnap.docs.map((d) => ({
              ...(d.data() as Omit<Product, 'id'>),
              id: d.id,
              isLiveListing: true,
            })),
          );
        } catch (error) {
          handleFirestoreError(error, OperationType.LIST, 'products');
        }
        try {
          const mySubQ = query(
            collection(db, 'subscriptions'),
            where('ownerId', '==', uid),
            limit(30),
          );
          const mySubSnap = await getDocs(mySubQ);
          const subs: SellerSubscription[] = mySubSnap.docs.map((d) => ({
            ...(d.data() as Omit<SellerSubscription, 'id'>),
            id: d.id,
          }));
          subs.sort((a, b) => {
            const ta = (a.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
            const tb = (b.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
            return tb - ta;
          });
          setMySubscriptions(subs);
        } catch (error) {
          handleFirestoreError(error, OperationType.LIST, 'subscriptions');
        }
        try {
          const orderQ = query(
            collection(db, 'orders'),
            where('sellerIds', 'array-contains', uid),
            limit(50),
          );
          const orderSnap = await getDocs(orderQ);
          const list: Order[] = orderSnap.docs.map((d) => ({
            ...(d.data() as Omit<Order, 'id'>),
            id: d.id,
          }));
          list.sort((a, b) => {
            const ta = (a.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
            const tb = (b.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
            return tb - ta;
          });
          setSellerOrders(list);
        } catch (error) {
          handleFirestoreError(error, OperationType.LIST, 'orders');
        }
      } else {
        setSellerProfile(null);
        setSellerVerification(null);
        setMyProducts([]);
        setMySubscriptions([]);
        setSellerOrders([]);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `sellers/${uid}`);
    }
  }, []);

  const loadBuyerOrders = useCallback(async (uid: string) => {
    setLoadingBuyerOrders(true);
    try {
      const q = query(collection(db, 'orders'), where('buyerId', '==', uid), limit(50));
      const snap = await getDocs(q);
      const list: Order[] = snap.docs.map((d) => ({
        ...(d.data() as Omit<Order, 'id'>),
        id: d.id,
      }));
      list.sort((a, b) => {
        const ta = (a.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
        const tb = (b.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
        return tb - ta;
      });
      setBuyerOrders(list);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'orders');
    } finally {
      setLoadingBuyerOrders(false);
    }
  }, []);

  const loadRemoteWishlist = useCallback(async (uid: string) => {
    try {
      const snap = await getDoc(doc(db, 'wishlists', uid));
      if (snap.exists()) {
        const remote = (snap.data() as { productIds?: string[] }).productIds || [];
        setWishlist((prev) => Array.from(new Set([...remote, ...prev])).slice(0, 100));
      }
    } catch {
      // Non-blocking fallback to localStorage
    }
  }, []);

  useEffect(() => {
    void loadLiveProducts();
    void loadApprovedSellers();
    void loadReviews();
    void loadAnnouncement();
    void loadDeliverySettings();
    void loadPlatformConfig();
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        void loadSellerData(nextUser.uid);
        void loadBuyerOrders(nextUser.uid);
        void loadRemoteWishlist(nextUser.uid);
      } else {
        setSellerProfile(null);
        setSellerVerification(null);
        setMyProducts([]);
        setMySubscriptions([]);
        setSellerOrders([]);
        setBuyerOrders([]);
        setMessages([]);
        prevSubscribedRef.current = null;
      }
    });
    return unsub;
  }, [
    loadLiveProducts,
    loadApprovedSellers,
    loadReviews,
    loadAnnouncement,
    loadDeliverySettings,
    loadPlatformConfig,
    loadSellerData,
    loadBuyerOrders,
    loadRemoteWishlist,
  ]);

  useEffect(() => {
    if (!sellerProfile) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('pesapal_callback') === '1') {
      setView('seller-hub');
    }
  }, [sellerProfile]);

  // Real-time listeners so subscription activation updates automatically without refresh
  const activeUid = user?.uid ?? null;
  useEffect(() => {
    if (!activeUid) return;
    prevSubscribedRef.current = null;
    const unsubSeller = onSnapshot(
      doc(db, 'sellers', activeUid),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as SellerProfile;
          const nowSub = isSellerSubscribed(data);
          if (prevSubscribedRef.current === false && nowSub) {
            showToast('Subscription active — you can now add products!');
          }
          prevSubscribedRef.current = nowSub;
          setSellerProfile(data);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `sellers/${activeUid}`);
      },
    );

    const subQ = query(
      collection(db, 'subscriptions'),
      where('ownerId', '==', activeUid),
      limit(30),
    );
    const unsubSubs = onSnapshot(
      subQ,
      (snap) => {
        const subs: SellerSubscription[] = snap.docs.map((d) => ({
          ...(d.data() as Omit<SellerSubscription, 'id'>),
          id: d.id,
        }));
        subs.sort((a, b) => {
          const ta = (a.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
          const tb = (b.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
          return tb - ta;
        });
        setMySubscriptions(subs);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'subscriptions');
      },
    );

    const msgQ = query(
      collection(db, 'messages'),
      where('participants', 'array-contains', activeUid),
      limit(100),
    );
    const unsubMsgs = onSnapshot(
      msgQ,
      (snap) => {
        const list: ChatMessage[] = snap.docs.map((d) => ({
          ...(d.data() as Omit<ChatMessage, 'id'>),
          id: d.id,
        }));
        setMessages(list);
      },
      () => {
        // Silently ignore transient listener errors
      },
    );

    return () => {
      unsubSeller();
      unsubSubs();
      unsubMsgs();
    };
  }, [activeUid, showToast]);

  const allProducts = useMemo(() => {
    return [...liveProducts, ...INITIAL_CATALOG];
  }, [liveProducts]);

  const updateUrlParam = useCallback((key: 'product' | 'shop', value: string | null) => {
    try {
      const url = new URL(window.location.href);
      if (value) {
        url.searchParams.set(key, value);
        if (key === 'product') url.searchParams.delete('shop');
        if (key === 'shop') url.searchParams.delete('product');
      } else {
        url.searchParams.delete(key);
      }
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    } catch {
      // Ignore history API errors inside restricted frames
    }
  }, []);

  const openProduct = useCallback(
    (product: Product) => {
      setSelectedProduct(product);
      updateUrlParam('product', product.id);
    },
    [updateUrlParam],
  );

  const closeProduct = useCallback(() => {
    setSelectedProduct(null);
    updateUrlParam('product', null);
  }, [updateUrlParam]);

  const openShop = useCallback(
    (shopKey: string) => {
      setSelectedProduct(null);
      setActiveShopKey(shopKey);
      setView('seller-storefront');
      updateUrlParam('shop', shopKey);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [updateUrlParam],
  );

  // Resolve initial ?product= or ?shop= deep links once catalog/live items arrive
  useEffect(() => {
    if (deepLinkHandledRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const productParam = params.get('product');
    const shopParam = params.get('shop');
    if (!productParam && !shopParam) {
      deepLinkHandledRef.current = true;
      return;
    }
    if (shopParam) {
      setActiveShopKey(shopParam);
      setView('seller-storefront');
      deepLinkHandledRef.current = true;
      return;
    }
    if (productParam) {
      const found = allProducts.find((p) => p.id === productParam);
      if (found) {
        setSelectedProduct(found);
        deepLinkHandledRef.current = true;
      }
    }
  }, [allProducts]);

  // Dynamic document title & Schema.org Product JSON-LD for shareable product/shop views
  useEffect(() => {
    const defaultTitle = 'Kisakye Market | Buy Smart. Sell More. — Uganda Online Marketplace';
    const scriptId = 'dynamic-product-ld';
    const existingScript = document.getElementById(scriptId);

    if (selectedProduct) {
      document.title = `${selectedProduct.title} — UGX ${selectedProduct.priceUgx.toLocaleString('en-UG')} | Kisakye Market`;
      const ld = {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: selectedProduct.title,
        description: selectedProduct.description || selectedProduct.title,
        image: selectedProduct.images?.length ? selectedProduct.images : undefined,
        brand: { '@type': 'Brand', name: selectedProduct.sellerShopName },
        offers: {
          '@type': 'Offer',
          url: `https://kisakyemarket.online/?product=${encodeURIComponent(selectedProduct.id)}`,
          priceCurrency: 'UGX',
          price: selectedProduct.priceUgx,
          availability:
            selectedProduct.stockQty > 0
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock',
        },
      };
      const el = existingScript || document.createElement('script');
      el.id = scriptId;
      el.setAttribute('type', 'application/ld+json');
      el.textContent = JSON.stringify(ld);
      if (!existingScript) document.head.appendChild(el);
      return;
    }

    if (existingScript) existingScript.remove();

    if (view === 'seller-storefront' && activeShopKey) {
      const norm = activeShopKey.trim().toLowerCase();
      const matched = approvedSellers.find(
        (s) =>
          s.ownerId.toLowerCase() === norm ||
          (s.shopSlug || '').toLowerCase() === norm ||
          s.shopName.toLowerCase() === norm,
      );
      document.title = `${matched?.shopName || activeShopKey} — Verified Shop | Kisakye Market`;
      return;
    }

    document.title = defaultTitle;
  }, [selectedProduct, view, activeShopKey, approvedSellers]);

  const activeShopMatch = useMemo(() => {
    if (!activeShopKey) return { profile: null as SellerProfile | null, products: [] as Product[] };
    const norm = activeShopKey.trim().toLowerCase();
    const slugify = (v: string) => v.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const profile =
      approvedSellers.find(
        (s) =>
          s.ownerId.toLowerCase() === norm ||
          (s.shopSlug || '').toLowerCase() === norm ||
          slugify(s.shopName) === norm ||
          s.shopName.toLowerCase() === norm,
      ) || null;
    const products = allProducts.filter((p) => {
      if (profile && p.ownerId === profile.ownerId) return true;
      if (profile && p.sellerShopName.toLowerCase() === profile.shopName.toLowerCase()) return true;
      return slugify(p.sellerShopName) === norm || p.sellerShopName.toLowerCase() === norm;
    });
    return { profile, products };
  }, [activeShopKey, approvedSellers, allProducts]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allProducts.filter((p) => {
      if (activeCategory !== 'all' && p.category !== activeCategory) return false;
      if (filterMode === 'deals' && getDiscountPercent(p.priceUgx, p.compareAtUgx) === 0) return false;
      if (filterMode === 'wholesale' && !p.wholesale) return false;
      if (q) {
        const hay = `${p.title} ${p.description} ${p.sellerShopName} ${p.district} ${p.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allProducts, activeCategory, filterMode, searchQuery]);

  const wishlistedProducts = useMemo(
    () => allProducts.filter((p) => wishlist.includes(p.id)),
    [allProducts, wishlist],
  );

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );

  const unreadMessages = useMemo(() => {
    if (!user) return 0;
    return messages.filter(
      (m) => m.recipientId === user.uid && !m.readBy?.includes(user.uid),
    ).length;
  }, [messages, user]);

  const toggleWishlist = (id: string) => {
    setWishlist((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((item) => item !== id) : [...prev, id];
      showToast(exists ? 'Removed from wishlist' : 'Saved to wishlist');
      if (user) {
        void setDoc(doc(db, 'wishlists', user.uid), {
          productIds: next.slice(0, 100),
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      return next;
    });
  };

  const addToCart = (product: Product, qty = 1, variant?: ProductVariant) => {
    const variantLabel = variant?.label || '';
    const priceDeltaUgx = variant?.priceDeltaUgx || 0;
    setCart((prev) => {
      const idx = prev.findIndex(
        (i) => i.productId === product.id && (i.variantLabel || '') === variantLabel,
      );
      if (idx >= 0) {
        return prev.map((i, j) => (j === idx ? { ...i, quantity: i.quantity + qty } : i));
      }
      return [
        ...prev,
        {
          productId: product.id,
          quantity: qty,
          ...(variantLabel ? { variantLabel, priceDeltaUgx } : {}),
        },
      ];
    });
    showToast(
      variantLabel
        ? `Added ${product.title} (${variantLabel}) to cart`
        : `Added ${product.title} to cart`,
    );
  };

  const updateCartQty = (productId: string, qty: number, variantLabel?: string) => {
    const targetVar = variantLabel || '';
    if (qty <= 0) {
      setCart((prev) =>
        prev.filter(
          (i) => !(i.productId === productId && (i.variantLabel || '') === targetVar),
        ),
      );
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.productId === productId && (i.variantLabel || '') === targetVar
          ? { ...i, quantity: qty }
          : i,
      ),
    );
  };

  const removeFromCart = (productId: string, variantLabel?: string) => {
    const targetVar = variantLabel || '';
    setCart((prev) =>
      prev.filter((i) => !(i.productId === productId && (i.variantLabel || '') === targetVar)),
    );
  };

  const navigate = (next: AppView) => {
    if (next !== 'seller-storefront') {
      updateUrlParam('shop', null);
    }
    setView(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSignIn = async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    const signedUser = cred.user;
    if (signedUser?.uid) {
      const welcomeKey = `kisakye_welcome_sent_${signedUser.uid}`;
      try {
        if (!localStorage.getItem(welcomeKey)) {
          localStorage.setItem(welcomeKey, '1');
          void sendWelcomeEmail({
            role: 'buyer',
            name: signedUser.displayName || undefined,
          }).catch(() => {});
        }
      } catch {
        // Ignore storage error
      }
      const loginDateTag = new Date().toISOString().slice(0, 10);
      void sendAccountEmailEvent({
        event: 'new_login',
        name: signedUser.displayName || undefined,
        detail: `Signed in via Google on ${new Date().toLocaleString('en-UG')}`,
        dedupeKey: loginDateTag,
      }).catch(() => {});
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    showToast('Signed out');
    if (view === 'seller-hub' || view === 'admin-dashboard') {
      navigate('home');
    }
  };

  const handleBuyNow = (prod: Product, q = 1, variant?: ProductVariant) => {
    addToCart(prod, q, variant);
    navigate('cart');
  };

  const handleContactSellerFromProduct = (prod: Product) => {
    if (prod.ownerId) {
      setChatTarget({
        recipientId: prod.ownerId,
        recipientName: prod.sellerShopName,
        productId: prod.id,
        productTitle: prod.title,
      });
      navigate('messages');
    } else {
      openProduct(prod);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f7fb] pb-[72px] md:pb-0">
      <Header
        view={view}
        onNavigate={navigate}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={() => {
          setFilterMode('all');
          navigate('categories');
        }}
        activeCategory={activeCategory}
        onCategorySelect={setActiveCategory}
        filterMode={filterMode}
        onFilterModeSelect={setFilterMode}
        onScrollToSellers={() => {
          const scroll = () =>
            document.getElementById('verified-sellers')?.scrollIntoView({ behavior: 'smooth' });
          if (view !== 'home') {
            setView('home');
            window.setTimeout(scroll, 80);
          } else {
            scroll();
          }
        }}
        announcement={announcement}
        products={allProducts}
        onSelectProduct={openProduct}
        cartCount={cartCount}
        wishlistCount={wishlist.length}
        unreadMessages={unreadMessages}
        sellerProfile={sellerProfile}
        isAdmin={isAdmin}
        onOpenGuide={openGuide}
      />

      <main>
        {view === 'home' && (
          <HomeStorefrontView
            allProducts={allProducts}
            liveProducts={liveProducts}
            approvedSellers={approvedSellers}
            reviews={reviews}
            wishlist={wishlist}
            sellerProfile={sellerProfile}
            platformConfig={platformConfig}
            isAdmin={isAdmin}
            onToggleWishlist={toggleWishlist}
            onAddToCart={addToCart}
            onBuyNow={handleBuyNow}
            onSelectProduct={openProduct}
            onContactSeller={handleContactSellerFromProduct}
            onOpenShop={openShop}
            onNavigate={navigate}
            onOpenCategory={(slug, mode = 'all') => {
              setActiveCategory(slug);
              setFilterMode(mode);
              navigate('categories');
            }}
            onOpenGuide={openGuide}
          />
        )}

        {view === 'seller-storefront' && activeShopKey && (
          <SellerStorefrontView
            shopKey={activeShopKey}
            sellerProfile={activeShopMatch.profile}
            products={activeShopMatch.products}
            wishlist={wishlist}
            onBack={() => navigate('home')}
            onToggleWishlist={toggleWishlist}
            onAddToCart={addToCart}
            onBuyNow={handleBuyNow}
            onSelectProduct={openProduct}
            onContactSeller={handleContactSellerFromProduct}
            onMessageShop={(sellerId, sellerName) => {
              setChatTarget({ recipientId: sellerId, recipientName: sellerName });
              navigate('messages');
            }}
          />
        )}

        {view === 'categories' && (
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="font-display text-2xl font-extrabold text-slate-900">
                  Browse marketplace
                </h1>
                <p className="mt-1 text-xs text-slate-500 tabular-nums">
                  {filteredProducts.length} item{filteredProducts.length === 1 ? '' : 's'} available in UGX
                </p>
              </div>

              <div className="flex items-center gap-1 rounded-xl bg-slate-200/70 p-1">
                {(['all', 'deals', 'wholesale'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setFilterMode(m)}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                      filterMode === m ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    {m === 'all' ? 'All' : m}
                  </button>
                ))}
              </div>
            </div>

            <PageGuideBanner
              id="categories"
              className="mt-4"
              tone="blue"
              title="How to find the best deals"
              description="Compare verified shops across Uganda in UGX before placing your order."
              steps={[
                'Switch between All, Deals & Wholesale tabs to compare single and bulk MOQ prices.',
                'Tap Ask Seller or WhatsApp on any product to confirm stock and delivery fees.',
                'Use Buy Now to go straight to checkout or the heart icon to save for later.',
              ]}
              onOpenFullGuide={() => openGuide('buyer')}
            />

            <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setActiveCategory('all')}
                className={`shrink-0 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  activeCategory === 'all'
                    ? 'border-brand-royal bg-brand-royal text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                All categories
              </button>
              {CATEGORIES.map((c) => (
                <button
                  key={c.slug}
                  type="button"
                  onClick={() => setActiveCategory(c.slug)}
                  className={`shrink-0 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                    activeCategory === c.slug
                      ? 'border-brand-royal bg-brand-royal text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  {c.emoji} {c.label}
                </button>
              ))}
            </div>

            {filteredProducts.length === 0 ? (
              <div className="mt-8 rounded-3xl bg-white p-10 text-center ring-1 ring-slate-200">
                <p className="font-display text-base font-bold text-slate-900">
                  No matching products
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Try clearing your search or picking another category.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveCategory('all');
                    setFilterMode('all');
                  }}
                  className="mt-4 h-10 rounded-xl bg-brand-royal px-4 text-xs font-bold text-white"
                >
                  Reset filters
                </button>
              </div>
            ) : (
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 sm:gap-4">
                {filteredProducts.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    wishlisted={wishlist.includes(p.id)}
                    onToggleWishlist={toggleWishlist}
                    onAddToCart={(prod) => addToCart(prod, 1)}
                    onBuyNow={handleBuyNow}
                    onContactSeller={handleContactSellerFromProduct}
                    onSelect={openProduct}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {view === 'wishlist' && (
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
            <h1 className="font-display text-2xl font-extrabold text-slate-900">
              Saved wishlist ({wishlistedProducts.length})
            </h1>
            <PageGuideBanner
              id="wishlist"
              className="mt-4"
              tone="blue"
              title="Save favorites while you compare"
              description="Your shortlist stays right here on this device and syncs across devices when you sign in."
              steps={[
                'Tap the heart icon on any item across the marketplace to save or remove it.',
                'Tap Add to Cart or Buy Now anytime you are ready to order.',
              ]}
              onOpenFullGuide={() => openGuide('buyer')}
            />
            {wishlistedProducts.length === 0 ? (
              <div className="mt-8 rounded-3xl bg-white p-12 text-center ring-1 ring-slate-200">
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-rose-50 text-rose-400">
                  <Heart className="size-6" />
                </div>
                <p className="mt-4 font-display text-base font-bold text-slate-900">
                  No saved items yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Tap the heart icon on any product to save it here for later.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('home')}
                  className="mt-5 h-10 rounded-xl bg-brand-orange px-5 text-xs font-bold text-white"
                >
                  Explore marketplace
                </button>
              </div>
            ) : (
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 sm:gap-4">
                {wishlistedProducts.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    wishlisted
                    onToggleWishlist={toggleWishlist}
                    onAddToCart={(prod) => addToCart(prod, 1)}
                    onBuyNow={handleBuyNow}
                    onContactSeller={handleContactSellerFromProduct}
                    onSelect={openProduct}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {view === 'cart' && (
          <CartView
            user={user}
            cart={cart}
            products={allProducts}
            deliverySettings={deliverySettings}
            platformConfig={platformConfig}
            isAdmin={isAdmin}
            onSignIn={handleSignIn}
            onUpdateQty={updateCartQty}
            onRemove={removeFromCart}
            onClearCart={() => {
              setCart([]);
              if (user) void loadBuyerOrders(user.uid);
            }}
            onBrowse={() => navigate('home')}
            onViewOrders={() => {
              if (user) void loadBuyerOrders(user.uid);
              navigate('orders');
            }}
          />
        )}

        {view === 'orders' && (
          <MyOrdersView
            user={user}
            orders={buyerOrders}
            loading={loadingBuyerOrders}
            onSignIn={handleSignIn}
            onOrdersChanged={() => {
              if (user) void loadBuyerOrders(user.uid);
              showToast('Order updated');
            }}
            onBrowse={() => navigate('home')}
            onContactSeller={(sellerId, sellerName, refTitle) => {
              setChatTarget({
                recipientId: sellerId,
                recipientName: sellerName,
                productTitle: refTitle,
              });
              navigate('messages');
            }}
          />
        )}

        {view === 'messages' && (
          <MessagesView
            user={user}
            messages={messages}
            initialTarget={chatTarget}
            onSignIn={handleSignIn}
            onBack={() => navigate('account')}
          />
        )}

        {view === 'account' && (
          <AccountView
            user={user}
            authReady={authReady}
            sellerProfile={sellerProfile}
            cartCount={cartCount}
            wishlistCount={wishlist.length}
            ordersCount={buyerOrders.length}
            unreadMessages={unreadMessages}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onNavigate={(next) => {
              setEditInitialStep(1);
              navigate(next);
            }}
            onOpenGuide={openGuide}
          />
        )}

        {view === 'seller-register' &&
          (!sellerProfile && !isAdmin && platformConfig.sellerRegistrationOpen === false ? (
            <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
              <div className="rounded-3xl bg-white p-8 text-center ring-1 ring-slate-200">
                <h1 className="font-display text-2xl font-extrabold text-slate-900">
                  Seller applications paused
                </h1>
                <p className="mt-2 text-sm text-slate-600">
                  New shop registrations are temporarily closed while we review existing applicants.
                  Please check back soon or contact support on 0755 576 121.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('home')}
                  className="mt-6 h-10 rounded-xl bg-brand-royal px-5 text-xs font-bold text-white"
                >
                  Back to marketplace
                </button>
              </div>
            </div>
          ) : (
            <SellerRegistrationView
              user={user}
              authReady={authReady}
              onSignIn={handleSignIn}
              existingProfile={sellerProfile}
              existingVerification={sellerVerification}
              initialStep={editInitialStep}
              onBack={() => navigate(sellerProfile ? 'seller-hub' : 'account')}
              onSubmitted={(nextProfile, nextVerification) => {
                setSellerProfile(nextProfile);
                setSellerVerification(nextVerification);
                showToast(
                  sellerProfile ? 'Seller profile updated' : 'Seller registration submitted',
                );
                navigate('seller-hub');
              }}
              onOpenGuide={openGuide}
            />
          ))}

        {view === 'email-preferences' && (
          <EmailPreferencesView
            user={user}
            onSignIn={handleSignIn}
            onBack={() => navigate('account')}
          />
        )}

        {view === 'seller-hub' && sellerProfile && (
          <SellerHubView
            profile={sellerProfile}
            verification={sellerVerification}
            myProducts={myProducts}
            mySubscriptions={mySubscriptions}
            sellerOrders={sellerOrders}
            isAdmin={isAdmin}
            unreadMessages={unreadMessages}
            onOpenMessages={() => {
              setChatTarget(null);
              navigate('messages');
            }}
            onOpenEmailPrefs={() => navigate('email-preferences')}
            onEditProfile={(step) => {
              setEditInitialStep(step);
              navigate('seller-register');
            }}
            onProductsChanged={() => {
              if (user) void loadSellerData(user.uid);
              void loadLiveProducts();
              showToast('Listings updated');
            }}
            onSubscriptionsChanged={() => {
              if (user) void loadSellerData(user.uid);
              showToast('Subscription request updated');
            }}
            onBackToMarket={() => navigate('home')}
            onOpenGuide={openGuide}
          />
        )}

        {view === 'admin-dashboard' && isAdmin && (
          <AdminDashboardView
            adminUid={user?.uid || ''}
            onBack={() => navigate('account')}
            onDataChanged={() => {
              void loadLiveProducts();
              void loadApprovedSellers();
              void loadReviews();
              void loadAnnouncement();
              void loadDeliverySettings();
              void loadPlatformConfig();
              if (user) void loadSellerData(user.uid);
            }}
          />
        )}
      </main>

      <BottomNav
        view={view}
        onNavigate={navigate}
        cartCount={cartCount}
        wishlistCount={wishlist.length}
        ordersCount={buyerOrders.filter((o) => o.status !== 'delivered' && o.status !== 'cancelled').length}
      />

      <OfflineIndicator />

      <WelcomeTourModal
        open={tourOpen}
        initialRole={tourRole}
        isSeller={Boolean(sellerProfile)}
        onClose={closeTour}
        onNavigate={navigate}
      />

      {selectedProduct && (
        <ProductModal
          product={selectedProduct}
          relatedProducts={allProducts.filter(
            (p) => p.category === selectedProduct.category && p.id !== selectedProduct.id,
          )}
          user={user}
          wishlisted={wishlist.includes(selectedProduct.id)}
          onToggleWishlist={toggleWishlist}
          onAddToCart={addToCart}
          onBuyNow={handleBuyNow}
          onContactSeller={(sellerId, sellerName, productId, productTitle) => {
            closeProduct();
            setChatTarget({
              recipientId: sellerId,
              recipientName: sellerName,
              productId,
              productTitle,
            });
            navigate('messages');
          }}
          onOpenShop={openShop}
          onSelectRelated={(rp) => openProduct(rp)}
          onSignIn={handleSignIn}
          onClose={closeProduct}
        />
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-lg md:bottom-6"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MarketplaceApp />
    </ErrorBoundary>
  );
}
