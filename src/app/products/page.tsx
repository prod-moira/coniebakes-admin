'use client';

import { useEffect, useState } from 'react';
import {
  getAllProducts,
  saveProduct,
  deleteProduct,
  getAllAddons,
  saveAddon,
  deleteAddon,
  Product,
  ProductVariant,
  Addon,
} from '@/lib/db';
import { storage } from '@/lib/firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import styles from './products.module.css';

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [addons, setAddons] = useState<Addon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modals / Form states
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productForm, setProductForm] = useState<{
    name: string;
    category: string;
    description: string;
    storage: string;
    shelfLife: string;
    available: boolean;
    variants: ProductVariant[];
    images: string[];
  }>({
    name: '',
    category: 'cakes',
    description: '',
    storage: '',
    shelfLife: '',
    available: true,
    variants: [{ label: 'Regular', price: 0, unit: 'pcs' }],
    images: [],
  });

  const [selectedProductFiles, setSelectedProductFiles] = useState<File[]>([]);
  const [savingProduct, setSavingProduct] = useState(false);

  // Addon Form State
  const [addonName, setAddonName] = useState('');
  const [addonPrice, setAddonPrice] = useState(0);
  const [selectedAddonFile, setSelectedAddonFile] = useState<File | null>(null);
  const [savingAddon, setSavingAddon] = useState(false);

  async function loadData() {
    try {
      setLoading(true);
      const [allProducts, allAddons] = await Promise.all([
        getAllProducts(),
        getAllAddons(),
      ]);
      setProducts(allProducts);
      setAddons(allAddons);
    } catch (err: any) {
      setError(err.message || 'Failed to load catalog data.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  // optimistic availability toggle
  const handleToggleAvailable = async (product: Product) => {
    const previousState = [...products];
    const updated: Product = { ...product, available: !product.available };
    
    // optimistic update
    setProducts(prev => prev.map(p => p.id === product.id ? updated : p));
    
    try {
      const res = await saveProduct(updated);
      if (!res.success) {
        setProducts(previousState);
        alert(res.error || 'Failed to save availability change.');
      }
    } catch (err: any) {
      setProducts(previousState);
      alert(err.message || 'Failed to save availability change.');
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (confirm('Are you sure you want to delete this product?')) {
      try {
        const res = await deleteProduct(id);
        if (res.success) {
          setProducts(prev => prev.filter(p => p.id !== id));
        } else {
          alert(res.error || 'Failed to delete product.');
        }
      } catch (err: any) {
        alert(err.message || 'An error occurred.');
      }
    }
  };

  const openAddProductModal = () => {
    setEditingProduct(null);
    setProductForm({
      name: '',
      category: 'cakes',
      description: '',
      storage: '',
      shelfLife: '',
      available: true,
      variants: [{ label: 'Regular', price: 0, unit: 'pcs' }],
      images: [],
    });
    setSelectedProductFiles([]);
    setIsProductModalOpen(true);
  };

  const openEditProductModal = (product: Product) => {
    setEditingProduct(product);
    setProductForm({
      name: product.name || '',
      category: product.category || 'cakes',
      description: product.description || '',
      storage: product.storage || '',
      shelfLife: product.shelfLife || '',
      available: product.available !== undefined ? product.available : true,
      variants: product.variants?.length ? [...product.variants] : [{ label: 'Regular', price: 0, unit: 'pcs' }],
      images: product.images || [],
    });
    setSelectedProductFiles([]);
    setIsProductModalOpen(true);
  };

  const handleAddVariant = () => {
    setProductForm(prev => ({
      ...prev,
      variants: [...prev.variants, { label: '', price: 0, unit: 'pcs' }],
    }));
  };

  const handleRemoveVariant = (idx: number) => {
    if (productForm.variants.length === 1) return;
    setProductForm(prev => ({
      ...prev,
      variants: prev.variants.filter((_, i) => i !== idx),
    }));
  };

  const handleVariantChange = (idx: number, field: keyof ProductVariant, val: any) => {
    const updated = productForm.variants.map((v, i) => {
      if (i === idx) {
        return { ...v, [field]: field === 'price' ? Number(val) : val };
      }
      return v;
    });
    setProductForm(prev => ({ ...prev, variants: updated }));
  };

  const handleProductSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProduct(true);
    try {
      const productId = editingProduct
        ? editingProduct.id
        : productForm.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + Date.now();

      let imageUrls = [...productForm.images];

      // Upload files if storage exists and is not mock mode
      if (storage !== null && selectedProductFiles.length > 0) {
        for (const file of selectedProductFiles) {
          const fileRef = ref(storage, `products/${productId}/${file.name}`);
          const uploadRes = await uploadBytes(fileRef, file);
          const downloadUrl = await getDownloadURL(uploadRes.ref);
          imageUrls.push(downloadUrl);
        }
      }

      const finalProduct: Product = {
        id: productId,
        name: productForm.name,
        category: productForm.category,
        description: productForm.description,
        storage: productForm.storage,
        shelfLife: productForm.shelfLife,
        available: productForm.available,
        variants: productForm.variants,
        images: imageUrls,
      };

      const res = await saveProduct(finalProduct);
      if (res.success) {
        if (editingProduct) {
          setProducts(prev => prev.map(p => p.id === productId ? finalProduct : p));
        } else {
          setProducts(prev => [...prev, finalProduct]);
        }
        setIsProductModalOpen(false);
      } else {
        alert(res.error || 'Failed to save product.');
      }
    } catch (err: any) {
      alert(err.message || 'An error occurred during save.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleAddAddon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addonName || addonPrice <= 0) return;
    setSavingAddon(true);
    try {
      const addonId = addonName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + Date.now();
      let imageUrl = '';

      if (storage !== null && selectedAddonFile) {
        const fileRef = ref(storage, `addons/${addonId}/image`);
        const uploadRes = await uploadBytes(fileRef, selectedAddonFile);
        imageUrl = await getDownloadURL(uploadRes.ref);
      } else {
        imageUrl = '/assets/addon-placeholder.png'; // default placeholder
      }

      const newAddon: Addon = {
        id: addonId,
        name: addonName,
        price: addonPrice,
        image: imageUrl,
        isAddon: true,
      };

      const res = await saveAddon(newAddon);
      if (res.success) {
        setAddons(prev => [...prev, newAddon]);
        // Reset form
        setAddonName('');
        setAddonPrice(0);
        setSelectedAddonFile(null);
        // Clear input element
        const fileInput = document.getElementById('addon-file-input') as HTMLInputElement;
        if (fileInput) fileInput.value = '';
      } else {
        alert(res.error || 'Failed to save addon.');
      }
    } catch (err: any) {
      alert(err.message || 'An error occurred while adding addon.');
    } finally {
      setSavingAddon(false);
    }
  };

  const handleDeleteAddon = async (id: string) => {
    if (confirm('Are you sure you want to delete this addon?')) {
      try {
        const res = await deleteAddon(id);
        if (res.success) {
          setAddons(prev => prev.filter(a => a.id !== id));
        } else {
          alert(res.error || 'Failed to delete addon.');
        }
      } catch (err: any) {
        alert(err.message || 'An error occurred.');
      }
    }
  };

  return (
    <div className={styles.container}>
      {/* Header and Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-montserrat text-3xl font-bold text-[#8B1A1A] dark:text-[#C9A84C]">
            Product Catalog
          </h1>
          <p className="text-sm text-[#6E5F5A] dark:text-[#B0BEC5]">
            Manage bakery menu items, pricing, availability, and addons.
          </p>
        </div>
        <div>
          <button
            onClick={openAddProductModal}
            className="px-4 py-2.5 bg-[#8B1A1A] hover:bg-[#661010] text-white font-semibold rounded-lg text-sm transition-colors shadow-md"
          >
            Add Product
          </button>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="bg-[#FFEBEE] dark:bg-[#D32F2F]/20 border border-[#C62828] dark:border-[#D32F2F] text-[#C62828] dark:text-[#FFEBEE] px-4 py-3 rounded-lg text-sm font-medium">
          ⚠️ {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#C9A84C]"></div>
        </div>
      ) : (
        <>
          {/* Section 1: Products List */}
          <div className={styles.section}>
            <h2 className="font-montserrat text-xl font-bold text-[#8B1A1A] dark:text-[#C9A84C] mb-6">
              Menu Items
            </h2>
            <div className={styles.grid}>
              {products.map(product => (
                <div
                  key={product.id}
                  className="bg-[#FAF9F6] dark:bg-white/5 border border-[#E6DDD0] dark:border-[#C9A84C]/10 rounded-xl overflow-hidden shadow-sm flex flex-col justify-between"
                >
                  {/* Image wrapper */}
                  <div className="h-48 bg-[#E6DDD0]/25 dark:bg-black/20 flex items-center justify-center overflow-hidden relative">
                    {product.images && product.images.length > 0 ? (
                      <img
                        src={product.images[0]}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-[#6E5F5A] dark:text-[#B0BEC5] text-4xl">🍰</span>
                    )}
                    <span className="absolute top-3 right-3 text-[10px] font-bold uppercase tracking-wider bg-white/95 dark:bg-[#1A1514]/95 text-[#8B1A1A] dark:text-[#C9A84C] px-2 py-0.5 rounded border border-[#C9A84C]/20">
                      {product.category}
                    </span>
                  </div>

                  {/* Info */}
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <h3 className="font-montserrat font-bold text-lg text-[#2E2522] dark:text-[#ECEFF1] line-clamp-1">
                        {product.name}
                      </h3>
                      <p className="text-xs text-[#6E5F5A] dark:text-[#B0BEC5] line-clamp-2 mt-1">
                        {product.description || 'No description provided.'}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs text-[#6E5F5A] dark:text-[#B0BEC5]">
                      <div>
                        <span className="block font-bold text-[9px] uppercase tracking-wider text-[#6E5F5A] dark:text-[#90A4AE]">
                          Storage
                        </span>
                        <span>{product.storage || 'N/A'}</span>
                      </div>
                      <div>
                        <span className="block font-bold text-[9px] uppercase tracking-wider text-[#6E5F5A] dark:text-[#90A4AE]">
                          Shelf Life
                        </span>
                        <span>{product.shelfLife || 'N/A'}</span>
                      </div>
                    </div>

                    {/* Variant Pricing chips */}
                    <div>
                      <span className="block font-bold text-[9px] uppercase tracking-wider text-[#6E5F5A] dark:text-[#90A4AE] mb-2">
                        Variants & Pricing
                      </span>
                      <div className={styles.variantsGrid}>
                        {product.variants?.map((v, i) => (
                          <div key={i} className={styles.variantChip}>
                            {v.label}: ₱{v.price} / {v.unit}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Availability toggle and edit actions */}
                    <div className="flex items-center justify-between pt-4 border-t border-[#E6DDD0] dark:border-[#C9A84C]/10">
                      {/* Switch */}
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={product.available}
                          onChange={() => handleToggleAvailable(product)}
                          className="sr-only peer"
                        />
                        <div className="w-9 h-5 bg-gray-200 dark:bg-neutral-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-gray-600 peer-checked:bg-[#8B1A1A] dark:peer-checked:bg-[#C9A84C] relative"></div>
                        <span className="text-xs font-semibold text-[#6E5F5A] dark:text-[#ECEFF1]">
                          {product.available ? 'Available' : 'Unavailable'}
                        </span>
                      </label>

                      <div className="flex gap-2">
                        <button
                          onClick={() => openEditProductModal(product)}
                          className="px-2.5 py-1.5 border border-[#E6DDD0] dark:border-[#C9A84C]/20 text-xs font-semibold rounded-lg text-[#2E2522] dark:text-[#ECEFF1] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                        >
                          ✏️ Edit
                        </button>
                        <button
                          onClick={() => handleDeleteProduct(product.id)}
                          className="px-2.5 py-1.5 border border-red-200 dark:border-red-900/30 text-xs font-semibold rounded-lg text-[#D32F2F] hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors"
                        >
                          🗑️ Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 2: Addons Section */}
          <div className={styles.section}>
            <h2 className="font-montserrat text-xl font-bold text-[#8B1A1A] dark:text-[#C9A84C] mb-6">
              Menu Addons
            </h2>

            {/* List of Addons */}
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-6 mb-8">
              {addons.map(addon => (
                <div
                  key={addon.id}
                  className="bg-[#FAF9F6] dark:bg-white/5 border border-[#E6DDD0] dark:border-[#C9A84C]/10 rounded-xl overflow-hidden shadow-sm flex flex-col justify-between p-3 relative group"
                >
                  <button
                    onClick={() => handleDeleteAddon(addon.id)}
                    className="absolute top-2 right-2 bg-red-100 dark:bg-red-950/50 text-[#D32F2F] p-1.5 rounded-full text-xs opacity-0 group-hover:opacity-100 transition-opacity z-10"
                    title="Delete Addon"
                  >
                    🗑️
                  </button>

                  <div className="aspect-square bg-[#E6DDD0]/25 dark:bg-black/20 rounded-lg overflow-hidden flex items-center justify-center mb-3">
                    {addon.image ? (
                      <img
                        src={addon.image}
                        alt={addon.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-[#6E5F5A] dark:text-[#B0BEC5] text-2xl">➕</span>
                    )}
                  </div>

                  <div>
                    <h3 className="font-semibold text-xs text-[#2E2522] dark:text-[#ECEFF1] line-clamp-1">
                      {addon.name}
                    </h3>
                    <span className="text-sm font-bold text-[#8B1A1A] dark:text-[#C9A84C] mt-1 block">
                      ₱{addon.price}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Add Addon Form */}
            <form
              onSubmit={handleAddAddon}
              className="bg-[#FAF9F6] dark:bg-white/5 border border-[#E6DDD0] dark:border-[#C9A84C]/15 rounded-xl p-6 max-w-xl"
            >
              <h3 className="font-montserrat font-bold text-sm text-[#8B1A1A] dark:text-[#C9A84C] mb-4">
                Add New Addon
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold">Addon Name</label>
                  <input
                    type="text"
                    value={addonName}
                    onChange={(e) => setAddonName(e.target.value)}
                    required
                    placeholder="e.g. Birthday Candle"
                    className="px-3 py-2 border border-[#E6DDD0] dark:border-[#C9A84C]/20 bg-white dark:bg-[#1A1514] rounded-lg text-sm outline-none focus:border-[#C9A84C]"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold">Price (₱)</label>
                  <input
                    type="number"
                    value={addonPrice || ''}
                    onChange={(e) => setAddonPrice(Number(e.target.value))}
                    required
                    placeholder="25"
                    className="px-3 py-2 border border-[#E6DDD0] dark:border-[#C9A84C]/20 bg-white dark:bg-[#1A1514] rounded-lg text-sm outline-none focus:border-[#C9A84C]"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5 mb-6">
                <label className="text-xs font-semibold">Addon Image</label>
                <input
                  id="addon-file-input"
                  type="file"
                  accept="image/*"
                  onChange={(e) => setSelectedAddonFile(e.target.files?.[0] || null)}
                  className="text-xs file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-[#C9A84C]/20 file:text-[#A68635] dark:file:text-[#C9A84C] hover:file:bg-[#C9A84C]/30"
                />
              </div>

              <button
                type="submit"
                disabled={savingAddon}
                className="w-full py-2 bg-[#C9A84C] hover:bg-[#A68635] text-white font-semibold rounded-lg text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {savingAddon ? 'Adding...' : 'Add Addon'}
              </button>
            </form>
          </div>
        </>
      )}

      {/* Product Add / Edit Modal */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white dark:bg-[#1A1514] border border-[#C9A84C] rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E6DDD0] dark:border-[#C9A84C]/20">
              <h3 className="font-montserrat text-lg font-bold text-[#8B1A1A] dark:text-[#C9A84C]">
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h3>
              <button
                onClick={() => setIsProductModalOpen(false)}
                className="text-[#6E5F5A] dark:text-[#B0BEC5] hover:text-[#2E2522] dark:hover:text-white transition-colors text-2xl"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleProductSave} className="flex-1 flex flex-col min-h-0">
              <div className="p-6 overflow-y-auto space-y-5 text-sm text-[#2E2522] dark:text-[#ECEFF1]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold">Product Name</label>
                    <input
                      type="text"
                      value={productForm.name}
                      onChange={(e) => setProductForm(prev => ({ ...prev, name: e.target.value }))}
                      required
                      placeholder="e.g. Red Velvet Cake"
                      className="px-3 py-2 border border-[#E6DDD0] dark:border-[#C9A84C]/20 bg-white dark:bg-[#1A1514] rounded-lg text-sm outline-none focus:border-[#C9A84C]"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold">Category</label>
                    <select
                      value={productForm.category}
                      onChange={(e) => setProductForm(prev => ({ ...prev, category: e.target.value }))}
                      className="px-3 py-2 border border-[#E6DDD0] dark:border-[#C9A84C]/20 bg-white dark:bg-[#1A1514] rounded-lg text-sm outline-none focus:border-[#C9A84C]"
                    >
                      <option value="cakes">Cakes</option>
                      <option value="cookies">Cookies</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold">Description</label>
                  <textarea
                    value={productForm.description}
                    onChange={(e) => setProductForm(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Short product description..."
                    rows={3}
                    className="px-3 py-2 border border-[#E6DDD0] dark:border-[#C9A84C]/20 bg-white dark:bg-[#1A1514] rounded-lg text-sm outline-none focus:border-[#C9A84C] resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold">Storage Guidelines</label>
                    <input
                      type="text"
                      value={productForm.storage}
                      onChange={(e) => setProductForm(prev => ({ ...prev, storage: e.target.value }))}
                      placeholder="e.g. Refrigerated"
                      className="px-3 py-2 border border-[#E6DDD0] dark:border-[#C9A84C]/20 bg-white dark:bg-[#1A1514] rounded-lg text-sm outline-none focus:border-[#C9A84C]"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold">Shelf Life</label>
                    <input
                      type="text"
                      value={productForm.shelfLife}
                      onChange={(e) => setProductForm(prev => ({ ...prev, shelfLife: e.target.value }))}
                      placeholder="e.g. 3-4 days"
                      className="px-3 py-2 border border-[#E6DDD0] dark:border-[#C9A84C]/20 bg-white dark:bg-[#1A1514] rounded-lg text-sm outline-none focus:border-[#C9A84C]"
                    />
                  </div>
                </div>

                {/* Available Checkbox */}
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="modal-available"
                    checked={productForm.available}
                    onChange={(e) => setProductForm(prev => ({ ...prev, available: e.target.checked }))}
                    className="w-4 h-4 text-[#8B1A1A] accent-[#8B1A1A] dark:accent-[#C9A84C] border-gray-300 rounded focus:ring-[#C9A84C]"
                  />
                  <label htmlFor="modal-available" className="text-xs font-semibold cursor-pointer">
                    Available on customer-facing menu
                  </label>
                </div>

                {/* Dynamic Variants Rows */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#6E5F5A] dark:text-[#B0BEC5]">
                      Product Variants
                    </span>
                    <button
                      type="button"
                      onClick={handleAddVariant}
                      className="text-xs text-[#C9A84C] hover:text-[#A68635] font-semibold"
                    >
                      ➕ Add Variant
                    </button>
                  </div>

                  <div className="space-y-3">
                    {productForm.variants.map((variant, idx) => (
                      <div key={idx} className="flex flex-col sm:flex-row gap-3 items-end">
                        <div className="flex-1 flex flex-col gap-1">
                          <label className="text-[10px] font-bold text-[#6E5F5A]">Label</label>
                          <input
                            type="text"
                            value={variant.label}
                            onChange={(e) => handleVariantChange(idx, 'label', e.target.value)}
                            required
                            placeholder="Regular / 6in"
                            className="px-3 py-1.5 border border-[#E6DDD0] dark:border-[#C9A84C]/20 bg-white dark:bg-[#1A1514] rounded-lg text-xs outline-none focus:border-[#C9A84C]"
                          />
                        </div>
                        <div className="w-full sm:w-28 flex flex-col gap-1">
                          <label className="text-[10px] font-bold text-[#6E5F5A]">Price (₱)</label>
                          <input
                            type="number"
                            value={variant.price || ''}
                            onChange={(e) => handleVariantChange(idx, 'price', e.target.value)}
                            required
                            placeholder="650"
                            className="px-3 py-1.5 border border-[#E6DDD0] dark:border-[#C9A84C]/20 bg-white dark:bg-[#1A1514] rounded-lg text-xs outline-none focus:border-[#C9A84C]"
                          />
                        </div>
                        <div className="w-full sm:w-28 flex flex-col gap-1">
                          <label className="text-[10px] font-bold text-[#6E5F5A]">Unit</label>
                          <input
                            type="text"
                            value={variant.unit}
                            onChange={(e) => handleVariantChange(idx, 'unit', e.target.value)}
                            required
                            placeholder="cake / box"
                            className="px-3 py-1.5 border border-[#E6DDD0] dark:border-[#C9A84C]/20 bg-white dark:bg-[#1A1514] rounded-lg text-xs outline-none focus:border-[#C9A84C]"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveVariant(idx)}
                          disabled={productForm.variants.length === 1}
                          className="px-2 py-2 border border-red-200 text-red-500 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed text-xs"
                        >
                          ❌
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Multiple Image file input */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold">Upload Product Images</label>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={(e) => {
                      if (e.target.files) {
                        setSelectedProductFiles(Array.from(e.target.files));
                      }
                    }}
                    className="text-xs file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-[#8B1A1A]/20 file:text-[#8B1A1A] hover:file:bg-[#8B1A1A]/30"
                  />
                  {productForm.images.length > 0 && (
                    <div className="mt-2">
                      <span className="block text-[10px] text-[#6E5F5A] mb-1">Uploaded Images:</span>
                      <div className="flex gap-2 flex-wrap">
                        {productForm.images.map((img, i) => (
                          <div key={i} className="w-12 h-12 border rounded overflow-hidden relative group">
                            <img src={img} className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() => {
                                setProductForm(prev => ({
                                  ...prev,
                                  images: prev.images.filter((_, idx) => idx !== i)
                                }));
                              }}
                              className="absolute inset-0 bg-black/60 text-white flex items-center justify-center text-[10px] opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex justify-end gap-3 px-6 py-4 border-t border-[#E6DDD0] dark:border-[#C9A84C]/20 bg-[#FAF9F6]/30 dark:bg-white/[0.01]">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="px-4 py-2 border border-[#E6DDD0] dark:border-[#C9A84C]/20 text-[#6E5F5A] dark:text-[#B0BEC5] font-semibold text-sm rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="px-4 py-2 bg-[#8B1A1A] hover:bg-[#661010] text-white font-semibold text-sm rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow"
                >
                  {savingProduct ? 'Saving...' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
