import { useMemo, useState } from "react";
import { products, categories } from "./assets/data";
import {
  Cable,
  Headphones,
  Laptop,
  Mouse,
  Settings,
  TabletSmartphone,
  ShoppingCart,
  Trash2,
} from "lucide-react";

function CategoryIcon(category) {
  switch (category.icon) {
    case "mouse":
      return <Mouse className="h-5 w-5 text-blue-600" />;
    case "laptop":
      return <Laptop className="h-5 w-5 text-blue-600" />;
    case "tablet-smartphone":
      return <TabletSmartphone className="h-5 w-5 text-blue-600" />;
    case "headphones":
      return <Headphones className="h-5 w-5 text-blue-600" />;
    case "cable":
      return <Cable className="h-5 w-5 text-blue-600" />;
    default:
      return <Settings className="h-5 w-5 text-blue-600" />;
  }
}

const ALL_CATEGORY = { id: "all", title: "All", icon: "settings" };

function getDiscountedPrice(product) {
  return product.sellPrice * (1 - product.discount / 100);
}

export default function Home() {
  // Local working copy of the product catalog so we can deduct inventory
  // as items get purchased, without mutating the imported data module.
  const [productList, setProductList] = useState(() =>
    products.map((p) => ({ ...p }))
  );

  const [selectedCategoryId, setSelectedCategoryId] = useState(ALL_CATEGORY.id);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [amount, setAmount] = useState("0");
  const [error, setError] = useState("");

  const [purchaseList, setPurchaseList] = useState([]);

  const categoryOptions = useMemo(() => [ALL_CATEGORY, ...categories], []);

  const categoryMap = useMemo(() => {
    const map = new Map();
    categories.forEach((c) => map.set(c.id, c));
    return map;
  }, []);

  const filteredProducts = useMemo(() => {
    if (selectedCategoryId === ALL_CATEGORY.id) return productList;
    return productList.filter((p) => p.category === selectedCategoryId);
  }, [productList, selectedCategoryId]);

  const selectedProduct = useMemo(
    () => productList.find((p) => p.id === selectedProductId) || null,
    [productList, selectedProductId]
  );

  const grandTotal = useMemo(
    () => purchaseList.reduce((sum, item) => sum + item.subtotal, 0),
    [purchaseList]
  );

  function handleCategoryChange(e) {
    const value = e.target.value;
    const categoryId = value === ALL_CATEGORY.id ? ALL_CATEGORY.id : Number(value);
    setSelectedCategoryId(categoryId);
    // Requirement 3: reset selected product and amount when category changes
    setSelectedProductId("");
    setAmount("0");
    setError("");
  }

  function handleProductChange(e) {
    const value = e.target.value;
    setSelectedProductId(value === "" ? "" : Number(value));
    setAmount("0");
    setError("");
  }

  function handleAmountChange(e) {
    setAmount(e.target.value);
    setError("");
  }

  function handleAddItem() {
    setError("");

    if (!selectedProduct) {
      setError("Please select a product first.");
      return;
    }

    const numericAmount = Number(amount);

    if (!amount || Number.isNaN(numericAmount) || numericAmount <= 0) {
      setError("Please enter a valid purchase amount.");
      return;
    }

    if (numericAmount > selectedProduct.inventory) {
      setError(`Not enough item, only ${selectedProduct.inventory} left`);
      return;
    }

    // Deduct inventory from the working product list
    setProductList((prev) =>
      prev.map((p) =>
        p.id === selectedProduct.id
          ? { ...p, inventory: p.inventory - numericAmount }
          : p
      )
    );

    // Add to purchase list, or merge with an existing row for the same product
    setPurchaseList((prev) => {
      const existingIndex = prev.findIndex((item) => item.id === selectedProduct.id);

      if (existingIndex !== -1) {
        const updated = [...prev];
        const existing = updated[existingIndex];
        const newAmount = existing.amount + numericAmount;
        updated[existingIndex] = {
          ...existing,
          amount: newAmount,
          subtotal: getDiscountedPrice(selectedProduct) * newAmount,
        };
        return updated;
      }

      return [
        ...prev,
        {
          id: selectedProduct.id,
          title: selectedProduct.title,
          category: selectedProduct.category,
          sellPrice: selectedProduct.sellPrice,
          discount: selectedProduct.discount,
          amount: numericAmount,
          subtotal: getDiscountedPrice(selectedProduct) * numericAmount,
        },
      ];
    });

    // Reset selection after a successful add
    setSelectedProductId("");
    setAmount("0");
  }

  function handleRemoveItem(productId) {
    const item = purchaseList.find((i) => i.id === productId);
    if (!item) return;

    // Return the purchased amount back to inventory
    setProductList((prev) =>
      prev.map((p) =>
        p.id === productId ? { ...p, inventory: p.inventory + item.amount } : p
      )
    );
    setPurchaseList((prev) => prev.filter((i) => i.id !== productId));
  }

  const amountDisabled = !selectedProduct;
  const addDisabled = !selectedProduct || !amount || Number(amount) <= 0;

  return (
    <div className="min-h-screen bg-slate-100 p-4 sm:p-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-blue-600 p-2.5 text-white">
            <ShoppingCart className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Point of Sale</h1>
            <p className="text-sm text-slate-500">
              Select products, set amounts, and build the purchase list.
            </p>
          </div>
        </header>

        <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          {/* Category row */}
          <div className="mb-4 flex items-center gap-3">
            <label className="w-32 shrink-0 text-sm font-medium text-slate-700">
              Select Category:
            </label>
            <select
              className="w-64 rounded border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              value={selectedCategoryId}
              onChange={handleCategoryChange}
            >
              {categoryOptions.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.title}
                </option>
              ))}
            </select>
          </div>

          {/* Product / Amount / Add row */}
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <label className="w-32 shrink-0 text-sm font-medium text-slate-700">
              Select Product:
            </label>
            <select
              className="w-64 rounded border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              value={selectedProductId}
              onChange={handleProductChange}
            >
              <option value="">Please Select An Item</option>
              {filteredProducts.map((p) => (
                <option key={p.id} value={p.id} disabled={p.inventory <= 0}>
                  {p.title}
                  {p.inventory <= 0 ? " (Out of stock)" : ""}
                </option>
              ))}
            </select>

            <label className="ml-2 shrink-0 text-sm font-medium text-slate-700">
              Amount:
            </label>
            <input
              type="number"
              min="0"
              className="w-20 rounded border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
              value={amount}
              onChange={handleAmountChange}
              disabled={amountDisabled}
            />

            <button
              type="button"
              onClick={handleAddItem}
              disabled={addDisabled}
              className="rounded bg-blue-600 px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
            >
              Add Item
            </button>

            {error && (
              <span className="text-sm font-medium text-red-600">{error}</span>
            )}
          </div>

          {/* Purchase list table */}
          <div className="overflow-x-auto border-t border-slate-200 pt-4">
            <table className="w-full min-w-[720px] border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 text-left text-slate-700">
                  <th className="border border-slate-300 px-3 py-2 font-semibold">#</th>
                  <th className="border border-slate-300 px-3 py-2 font-semibold">ID</th>
                  <th className="border border-slate-300 px-3 py-2 font-semibold">Item</th>
                  <th className="border border-slate-300 px-3 py-2 font-semibold">Category</th>
                  <th className="border border-slate-300 px-3 py-2 font-semibold">Price</th>
                  <th className="border border-slate-300 px-3 py-2 font-semibold">Discount</th>
                  <th className="border border-slate-300 px-3 py-2 font-semibold">Amount</th>
                  <th className="border border-slate-300 px-3 py-2 font-semibold">Total</th>
                  <th className="border border-slate-300 px-3 py-2 font-semibold"></th>
                </tr>
              </thead>
              <tbody>
                {purchaseList.length === 0 ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="border border-slate-300 px-3 py-6 text-center text-slate-400"
                    >
                      No items added yet.
                    </td>
                  </tr>
                ) : (
                  purchaseList.map((item, index) => (
                    <tr key={item.id} className="text-slate-700">
                      <td className="border border-slate-300 px-3 py-2">{index}</td>
                      <td className="border border-slate-300 px-3 py-2">{item.id}</td>
                      <td className="border border-slate-300 px-3 py-2 font-medium text-slate-800">
                        {item.title}
                      </td>
                      <td className="border border-slate-300 px-3 py-2">
                        {CategoryIcon(categoryMap.get(item.category) || {})}
                      </td>
                      <td className="border border-slate-300 px-3 py-2">
                        {item.sellPrice}
                      </td>
                      <td className="border border-slate-300 px-3 py-2">
                        {item.discount}%
                      </td>
                      <td className="border border-slate-300 px-3 py-2">{item.amount}</td>
                      <td className="border border-slate-300 px-3 py-2 font-semibold text-slate-800">
                        {item.subtotal}
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item.id)}
                          className="rounded p-1 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                          aria-label={`Remove ${item.title}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-4 text-sm font-medium text-slate-700">
            Total: {grandTotal}
          </div>
        </section>
      </div>
    </div>
  );
}
