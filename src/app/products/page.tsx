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
  Addon,
} from '@/lib/db';
import styles from './products.module.css';

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [addons, setAddons] = useState<Addon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  // optimistic availability toggle for products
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

  // optimistic availability toggle for addons
  const handleToggleAddonAvailable = async (addon: Addon) => {
    const previousState = [...addons];
    const updated: Addon = { ...addon, available: addon.available === false ? true : false };
    
    // optimistic update
    setAddons(prev => prev.map(a => a.id === addon.id ? updated : a));
    
    try {
      const res = await saveAddon(updated);
      if (!res.success) {
        setAddons(previousState);
        alert(res.error || 'Failed to save addon availability change.');
      }
    } catch (err: any) {
      setAddons(previousState);
      alert(err.message || 'Failed to save addon availability change.');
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
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-montserrat text-3xl font-bold text-[#8B1A1A] dark:text-[#C9A84C]">
            Product Catalog
          </h1>
          <p className="text-sm text-[#6E5F5A] dark:text-[#B0BEC5]">
            View bakery menu items, pricing, availability, and addons.
          </p>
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
                  {/* <div className="h-48 bg-[#E6DDD0]/25 dark:bg-black/20 flex items-center justify-center overflow-hidden relative">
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
                  </div> */}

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
                    {/* <div>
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
                    </div> */}

                    {/* Availability toggle and delete action */}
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
                          onClick={() => handleDeleteProduct(product.id)}
                          className="px-2.5 py-1.5 border border-red-200 dark:border-red-900/30 text-xs font-semibold rounded-lg text-[#D32F2F] bg-red-300 dark:bg-red-950/50 transition-colors"
                        >
                          Delete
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
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-6">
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
{/* 
                  <div className="aspect-square bg-[#E6DDD0]/25 dark:bg-black/20 rounded-lg overflow-hidden flex items-center justify-center mb-3">
                    {addon.image ? (
                      <img
                        src={addon.image}
                        alt={addon.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-[#6E5F5A] dark:text-[#B0BEC5] text-2xl">🍰</span>
                    )}
                  </div> */}

                  <div className="flex flex-col justify-between flex-1">
                    <div>
                      <h3 className="font-semibold text-xs text-[#2E2522] dark:text-[#ECEFF1] line-clamp-1">
                        {addon.name}
                      </h3>
                      <span className="text-sm font-bold text-[#8B1A1A] dark:text-[#C9A84C] mt-1 block">
                        ₱{addon.price}
                      </span>
                    </div>

                    {/* Addon availability toggle switch */}
                    <div className="mt-3 pt-2 border-t border-[#E6DDD0] dark:border-[#C9A84C]/10 flex items-center justify-between">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={addon.available !== false}
                          onChange={() => handleToggleAddonAvailable(addon)}
                          className="sr-only peer"
                        />
                        <div className="w-7 h-4 bg-gray-200 dark:bg-neutral-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all dark:border-gray-600 peer-checked:bg-[#8B1A1A] dark:peer-checked:bg-[#C9A84C] relative"></div>
                        <span className="text-[10px] font-semibold text-[#6E5F5A] dark:text-[#ECEFF1]">
                          {addon.available !== false ? 'Active' : 'Off'}
                        </span>
                      </label>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
