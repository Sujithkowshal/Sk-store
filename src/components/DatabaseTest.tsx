import { useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';

type Product = {
    id: string;
    name: string;
    price: number;
    stock: number;
};

export default function DatabaseTest() {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [connectedUrl, setConnectedUrl] = useState<string>('');

    const fetchProducts = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const url = import.meta.env.VITE_SUPABASE_URL || '';
            setConnectedUrl(url);

            const { data, error: queryError } = await supabase
                .from('products')
                .select('id, name, price, stock');

            if (queryError) {
                setError(queryError.message);
            } else {
                setProducts(data ?? []);
            }
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : 'Unknown error connecting to Supabase';
            setError(message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchProducts();
    }, [fetchProducts]);

    return (
        <div className="font-sans text-neutral-900 space-y-6">
            {/* Header section with connection status */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-neutral-200">
                <div>
                    <h2 className="text-xl font-bold tracking-tight text-neutral-900">
                        Supabase Database Connection Test
                    </h2>
                    <p className="text-xs text-neutral-500 mt-0.5">
                        Querying table: <code className="bg-neutral-100 text-neutral-800 px-1.5 py-0.5 rounded font-mono text-[11px]">public.products</code>
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={fetchProducts}
                        disabled={loading}
                        className="text-xs font-mono bg-neutral-900 hover:bg-neutral-800 disabled:opacity-50 text-white px-3 py-1.5 rounded-md transition-colors cursor-pointer flex items-center gap-1.5"
                    >
                        {loading ? 'Fetching...' : '↻ Re-test Connection'}
                    </button>
                </div>
            </div>

            {/* Supabase URL Info */}
            <div className="text-xs font-mono bg-neutral-50 border border-neutral-200 rounded-md p-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-neutral-600">
                    Endpoint: <span className="text-neutral-900 font-semibold">{connectedUrl || 'Configured via .env.local'}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    Key: VITE_SUPABASE_PUBLISHABLE_KEY
                </span>
            </div>

            {/* Loading State */}
            {loading && (
                <div className="p-8 text-center bg-neutral-50 rounded-lg border border-neutral-200 flex flex-col items-center justify-center gap-3">
                    <div className="w-6 h-6 border-2 border-neutral-300 border-t-neutral-900 rounded-full animate-spin" />
                    <p className="text-sm text-neutral-600 font-medium">
                        Connecting to Supabase and fetching products...
                    </p>
                </div>
            )}

            {/* Error State */}
            {!loading && error && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-800 space-y-2">
                    <div className="flex items-center gap-2 font-semibold text-sm text-red-900">
                        <span>⚠️ Database Error</span>
                    </div>
                    <p className="text-xs font-mono bg-white p-2.5 rounded border border-red-100 text-red-700">
                        {error}
                    </p>
                    <p className="text-xs text-red-600">
                        Please check your network connection, .env.local credentials, or Supabase table permissions.
                    </p>
                </div>
            )}

            {/* Success State: Product List */}
            {!loading && !error && (
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-mono uppercase tracking-wider text-neutral-500 font-medium">
                            Products Found ({products.length})
                        </span>
                        <span className="text-xs text-emerald-600 font-medium flex items-center gap-1">
                            ✓ Connection Successful
                        </span>
                    </div>

                    {products.length === 0 ? (
                        <div className="p-6 text-center bg-neutral-50 rounded-lg border border-neutral-200 text-neutral-500 text-sm">
                            No products found in the <code className="font-mono text-xs">public.products</code> table.
                        </div>
                    ) : (
                        <div className="overflow-x-auto border border-neutral-200 rounded-lg">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-neutral-50 border-b border-neutral-200 text-xs uppercase font-mono text-neutral-600">
                                    <tr>
                                        <th className="py-2.5 px-4 font-semibold">Product Name</th>
                                        <th className="py-2.5 px-4 font-semibold">Price</th>
                                        <th className="py-2.5 px-4 font-semibold">Stock</th>
                                        <th className="py-2.5 px-4 font-semibold text-neutral-400">ID</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-neutral-100">
                                    {products.map((product) => (
                                        <tr key={product.id} className="hover:bg-neutral-50 transition-colors">
                                            <td className="py-3 px-4 font-medium text-neutral-900">
                                                {product.name}
                                            </td>
                                            <td className="py-3 px-4 font-mono font-semibold text-neutral-900">
                                                ₹{Number(product.price).toLocaleString('en-IN')}
                                            </td>
                                            <td className="py-3 px-4">
                                                <span
                                                    className={`inline-block text-xs font-mono px-2 py-0.5 rounded ${
                                                        product.stock > 10
                                                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                            : product.stock > 0
                                                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                                            : 'bg-red-50 text-red-700 border border-red-200'
                                                    }`}
                                                >
                                                    {product.stock} units
                                                </span>
                                            </td>
                                            <td className="py-3 px-4 font-mono text-[11px] text-neutral-400">
                                                {product.id}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}