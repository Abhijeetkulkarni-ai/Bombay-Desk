
"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent, ChangeEvent } from "react";
import { ImagePlus, X } from "lucide-react";
import type {
  FoodType,
  MenuCategory,
  MenuItem,
  MenuItemForm,
} from "@/lib/menu/types";
import Field from "./Field";
import ModalShell from "./ModalShell";
import ToggleRow from "./ToggleRow";

const inputClass =
  "app-control h-11 w-full rounded-lg px-3 text-[13px] disabled:cursor-not-allowed disabled:opacity-70";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

type Props = {
  item: MenuItem | null;
  categories: MenuCategory[];
  saving: boolean;
  onClose: () => void;
  onSave: (form: MenuItemForm) => void;
};

export default function MenuItemModal({
  item,
  categories,
  saving,
  onClose,
  onSave,
}: Props) {
  const [name, setName] = useState(item?.name ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [categoryId, setCategoryId] = useState(
    item?.category_id ?? categories[0]?.id ?? ""
  );
  const [price, setPrice] = useState(item ? String(item.price) : "");
  const [taxRate, setTaxRate] = useState(
    item ? String(item.tax_rate) : "5"
  );
  const [type, setType] = useState<FoodType>(
    item?.item_type === "non_veg" ? "Non-Veg" : "Veg"
  );
  const [available, setAvailable] = useState(
    item?.is_available ?? true
  );
  const [popular, setPopular] = useState(item?.is_popular ?? false);

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(
    item?.image_url ?? null
  );
  const [imageError, setImageError] = useState("");
  const imageInputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setImageError("Choose a JPG, PNG, or WebP image.");
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setImageError("Image must be 5 MB or smaller.");
      return;
    }

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }

    const previewUrl = URL.createObjectURL(file);
    previewUrlRef.current = previewUrl;

    setImageFile(file);
    setImagePreview(previewUrl);
    setImageError("");
  };

  const removeImage = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }

    setImageFile(null);
    setImagePreview(null);
    setImageError("");
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (saving || !name.trim() || !categoryId) return;

    const parsedPrice = Number(price);
    const parsedTaxRate = Number(taxRate);

    if (
      !Number.isFinite(parsedPrice) ||
      parsedPrice < 0 ||
      !Number.isFinite(parsedTaxRate) ||
      parsedTaxRate < 0
    ) {
      return;
    }

    onSave({
      name: name.trim(),
      description: description.trim(),
      category_id: categoryId,
      price,
      tax_rate: taxRate,
      item_type: type,
      is_available: available,
      is_popular: popular,
      image_file: imageFile,
    });
  };

  return (
    <ModalShell
      title={item ? "Edit Menu Item" : "Add Menu Item"}
      onClose={onClose}
      closeDisabled={saving}
    >
      <form onSubmit={submit} className="space-y-4">
        <div>
          <input
            ref={imageInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleImageChange}
            disabled={saving}
            className="hidden"
          />

          {imagePreview ? (
            <div className="relative h-36 overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface-hover)]">
              <img
                src={imagePreview}
                alt="Menu item preview"
                className="h-full w-full object-cover"
              />

              <div className="absolute bottom-2 left-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  disabled={saving}
                  className="app-button app-button-secondary rounded-lg bg-[var(--surface)] px-3 py-2 text-xs shadow-sm disabled:opacity-50"
                >
                  Change image
                </button>
              </div>

              <button
                type="button"
                onClick={removeImage}
                disabled={saving}
                aria-label="Remove image"
                className="app-icon-button absolute right-2 top-2 rounded-full bg-[var(--surface)] p-2 shadow-sm disabled:opacity-50"
              >
                <X size={15} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              disabled={saving}
              className="flex h-28 w-full items-center justify-center rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--surface-hover)] text-center transition-colors hover:border-[var(--accent)] disabled:opacity-50"
            >
              <div>
                <ImagePlus
                  className="mx-auto mb-1.5 text-[var(--muted)]"
                  size={24}
                  aria-hidden="true"
                />
                <p className="text-xs font-semibold text-[var(--ink-secondary)]">
                  Add item image
                </p>
                <p className="mt-0.5 text-[10px] text-[var(--subtle)]">
                  JPG, PNG or WebP · Max 5 MB
                </p>
              </div>
            </button>
          )}

          {imageError && (
            <p className="mt-1.5 text-xs text-[var(--err)]">
              {imageError}
            </p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Item name">
            <input
              required
              maxLength={150}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Paneer Tikka"
              disabled={saving}
              className={inputClass}
            />
          </Field>

          <Field label="Category">
            <select
              required
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
              disabled={saving || categories.length === 0}
              className={inputClass}
            >
              <option value="">Select category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="Description">
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={3}
            maxLength={1000}
            placeholder="Describe the item..."
            disabled={saving}
            className="app-textarea w-full resize-none rounded-lg px-3 py-2.5 text-[13px] disabled:cursor-not-allowed disabled:opacity-70"
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Price">
            <input
              required
              type="number"
              min="0"
              step="0.01"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              placeholder="0.00"
              disabled={saving}
              className={inputClass}
            />
          </Field>

          <Field label="Tax Rate">
            <input
              required
              type="number"
              min="0"
              step="0.01"
              value={taxRate}
              onChange={(event) => setTaxRate(event.target.value)}
              placeholder="5"
              disabled={saving}
              className={inputClass}
            />
          </Field>
        </div>

        <Field label="Food type">
          <select
            value={type}
            onChange={(event) => setType(event.target.value as FoodType)}
            disabled={saving}
            className={inputClass}
          >
            <option value="Veg">Veg</option>
            <option value="Non-Veg">Non-Veg</option>
          </select>
        </Field>

        <ToggleRow
          title="Available on POS"
          description="Customers can order this item when enabled."
          enabled={available}
          onClick={() => setAvailable((value) => !value)}
          disabled={saving}
        />

        <ToggleRow
          title="Mark as popular"
          description="Highlight this item as a popular choice."
          enabled={popular}
          onClick={() => setPopular((value) => !value)}
          disabled={saving}
        />

        <div className="flex justify-end gap-2 border-t border-[var(--border)] pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="app-button app-button-secondary h-10 rounded-lg px-4 text-[13px] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={
              saving ||
              !name.trim() ||
              !categoryId ||
              !price.trim() ||
              !taxRate.trim()
            }
            className="app-button app-button-primary h-10 rounded-lg px-5 text-[13px] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving
              ? "Saving..."
              : item
                ? "Save Changes"
                : "Create Item"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
