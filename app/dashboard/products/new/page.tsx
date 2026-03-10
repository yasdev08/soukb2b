"use client";
// app/dashboard/products/new/page.tsx
// Also works as edit page when productId is passed as searchParam

import { useState, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase-client";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import type { Category } from "@/types";

const UNITS = ["pièce", "boîte", "carton", "kg", "litre", "lot", "mètre", "pack"];

export default function NewProductPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit"); // ?edit=<product_id> for edit mode

  const supabase = createClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [unitPriceDzd, setUnitPriceDzd] = useState("");
  const [moq, setMoq] = useState("1");
  const [moqUnit, setMoqUnit] = useState("pièce");
  const [stockStatus, setStockStatus] = useState("in_stock");
  const [images, setImages] = useState<string[]>([]); // existing image URLs
  const [newFiles, setNewFiles] = useState<File[]>([]); // newly selected files
  const [previews, setPreviews] = useState<string[]>([]); // local preview URLs

  // UI state
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [isEditMode, setIsEditMode] = useState(false);

  // Load categories + existing product if editing
  useEffect(() => {
    async function load() {
      const { data: cats } = await supabase
        .from("categories")
        .select("*")
        .is("parent_id", null)
        .order("sort_order");
      setCategories(cats || []);

      if (editId) {
        setIsEditMode(true);
        const { data: product } = await supabase
          .from("products")
          .select("*")
          .eq("id", editId)
          .single();

        if (product) {
          setName(product.name);
          setDescription(product.description || "");
          setCategoryId(product.category_id || "");
          setUnitPriceDzd(String(product.unit_price_dzd));
          setMoq(String(product.moq));
          setMoqUnit(product.moq_unit);
          setStockStatus(product.stock_status);
          setImages(product.images || []);
          setPreviews(product.images || []);
        }
      }
    }
    load();
  }, [editId]);

  // Handle file selection
  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (images.length + newFiles.length + files.length > 5) {
      setError("Maximum 5 photos par produit.");
      return;
    }
    setNewFiles((prev) => [...prev, ...files]);
    // Local previews
    files.forEach((file) => {
      const url = URL.createObjectURL(file);
      setPreviews((prev) => [...prev, url]);
    });
  }

  function removeImage(index: number) {
    const isExisting = index < images.length;
    if (isExisting) {
      setImages((prev) => prev.filter((_, i) => i !== index));
    } else {
      const newIndex = index - images.length;
      setNewFiles((prev) => prev.filter((_, i) => i !== newIndex));
    }
    setPreviews((prev) => prev.filter((_, i) => i !== index));
  }

  // Upload new files to Supabase Storage
  async function uploadImages(supplierId: string): Promise<string[]> {
    if (newFiles.length === 0) return images;

    setUploading(true);
    const uploaded: string[] = [...images];

    for (const file of newFiles) {
      const ext = file.name.split(".").pop();
      const path = `${supplierId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("supplier-assets")
        .upload(path, file, { contentType: file.type });

      if (uploadError) {
        setError("Erreur lors de l'upload d'une image.");
        setUploading(false);
        return uploaded;
      }

      const { data: urlData } = supabase.storage
        .from("supplier-assets")
        .getPublicUrl(path);

      uploaded.push(urlData.publicUrl);
    }

    setUploading(false);
    return uploaded;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.push("/auth/login"); return; }

    // Upload images
    const finalImages = await uploadImages(user.id);

    const productData = {
      supplier_id: user.id,
      name: name.trim(),
      description: description.trim() || null,
      category_id: categoryId || null,
      unit_price_dzd: parseInt(unitPriceDzd),
      moq: parseInt(moq),
      moq_unit: moqUnit,
      stock_status: stockStatus,
      images: finalImages,
    };

    let err;
    if (isEditMode && editId) {
      ({ error: err } = await supabase
        .from("products")
        .update(productData)
        .eq("id", editId));
    } else {
      ({ error: err } = await supabase
        .from("products")
        .insert(productData));
    }

    setLoading(false);

    if (err) {
      setError("Erreur lors de la sauvegarde. Réessayez.");
    } else {
      router.push("/dashboard/products");
      router.refresh();
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <Link
          href="/dashboard/products"
          className="text-gray-400 hover:text-gray-600 transition text-xl"
        >
          ←
        </Link>
        <div>
          <h1 className="text-xl font-bold text-gray-900">
            {isEditMode ? "Modifier le produit" : "Ajouter un produit"}
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Les informations seront visibles par les acheteurs
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">

        {/* Photos */}
        <div className="bg-white rounded-xl border p-5">
          <h2 className="font-semibold text-gray-900 mb-4">
            📸 Photos du produit
          </h2>

          <div className="flex flex-wrap gap-3">
            {/* Existing + new previews */}
            {previews.map((src, i) => (
              <div key={i} className="relative w-24 h-24 rounded-lg overflow-hidden border bg-gray-100">
                <img src={src} alt="" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => removeImage(i)}
                  className="absolute top-1 right-1 bg-black/60 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs hover:bg-black/80 transition"
                >
                  ×
                </button>
              </div>
            ))}

            {/* Add button */}
            {previews.length < 5 && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-24 h-24 rounded-lg border-2 border-dashed border-gray-300 flex flex-col items-center justify-center text-gray-400 hover:border-blue-400 hover:text-blue-500 transition"
              >
                <span className="text-2xl">+</span>
                <span className="text-xs mt-1">Ajouter</span>
              </button>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFileChange}
            className="hidden"
          />
          <p className="text-xs text-gray-400 mt-3">
            Max 5 photos · JPG, PNG · La première photo sera la photo principale
          </p>
        </div>

        {/* Basic info */}
        <div className="bg-white rounded-xl border p-5 space-y-4">
          <h2 className="font-semibold text-gray-900">📦 Informations produit</h2>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Nom du produit <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Robe d'été fleurie"
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Décrivez votre produit: matière, tailles disponibles, couleurs..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Catégorie
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="">Sans catégorie</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.icon} {cat.name_fr}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Pricing & MOQ */}
        <div className="bg-white rounded-xl border p-5 space-y-4">
          <h2 className="font-semibold text-gray-900">💰 Prix & Quantité minimum</h2>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Prix unitaire (DZD) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  required
                  min="1"
                  value={unitPriceDzd}
                  onChange={(e) => setUnitPriceDzd(e.target.value)}
                  placeholder="Ex: 1500"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 pr-14"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                  DA
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Commande minimum <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                required
                min="1"
                value={moq}
                onChange={(e) => setMoq(e.target.value)}
                placeholder="Ex: 12"
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Unité
            </label>
            <div className="flex flex-wrap gap-2">
              {UNITS.map((unit) => (
                <button
                  key={unit}
                  type="button"
                  onClick={() => setMoqUnit(unit)}
                  className={`px-3 py-1.5 rounded-lg text-sm border transition ${
                    moqUnit === unit
                      ? "bg-blue-600 text-white border-blue-600"
                      : "border-gray-300 text-gray-600 hover:border-blue-300"
                  }`}
                >
                  {unit}
                </button>
              ))}
            </div>
          </div>

          {/* Price preview */}
          {unitPriceDzd && moq && (
            <div className="bg-blue-50 rounded-lg p-3 text-sm text-blue-700">
              💡 Commande minimum:{" "}
              <strong>
                {parseInt(moq)} {moqUnit} ={" "}
                {(parseInt(unitPriceDzd) * parseInt(moq)).toLocaleString("fr-DZ")} DA
              </strong>
            </div>
          )}
        </div>

        {/* Stock status */}
        <div className="bg-white rounded-xl border p-5">
          <h2 className="font-semibold text-gray-900 mb-4">📊 Disponibilité</h2>
          <div className="flex gap-3">
            {[
              { value: "in_stock", label: "En stock", color: "green" },
              { value: "low_stock", label: "Stock limité", color: "yellow" },
              { value: "out_of_stock", label: "Rupture", color: "red" },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setStockStatus(option.value)}
                className={`flex-1 py-2.5 rounded-lg border-2 text-sm font-medium transition ${
                  stockStatus === option.value
                    ? option.color === "green"
                      ? "bg-green-50 border-green-500 text-green-700"
                      : option.color === "yellow"
                      ? "bg-yellow-50 border-yellow-500 text-yellow-700"
                      : "bg-red-50 border-red-500 text-red-700"
                    : "border-gray-200 text-gray-500 hover:border-gray-300"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <p className="text-sm text-red-600 bg-red-50 px-4 py-3 rounded-lg">{error}</p>
        )}

        {/* Submit */}
        <div className="flex gap-3">
          <Link
            href="/dashboard/products"
            className="flex-1 text-center border border-gray-300 text-gray-700 py-3 rounded-xl text-sm font-medium hover:bg-gray-50 transition"
          >
            Annuler
          </Link>
          <button
            type="submit"
            disabled={loading || uploading}
            className="flex-1 bg-blue-600 text-white py-3 rounded-xl text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition"
          >
            {uploading
              ? "Upload des photos..."
              : loading
              ? "Sauvegarde..."
              : isEditMode
              ? "Enregistrer les modifications"
              : "Publier le produit"}
          </button>
        </div>
      </form>
    </div>
  );
}