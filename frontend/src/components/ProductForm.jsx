import { useEffect, useState } from 'react';
import InputField from './InputField';
import Notification from './Notification';
import LoadingSpinner from './LoadingSpinner';
import { CATEGORY_TAXONOMY } from '../utils/productHelpers';

const UNIT_OPTIONS = [
  { value: 'kg', label: 'Kilogram (kg)' },
  { value: 'g', label: 'Gram (g)' },
  { value: 'L', label: 'Litre (L)' },
  { value: 'mL', label: 'Millilitre (mL)' },
  { value: 'packet', label: 'Packet' },
  { value: 'bag', label: 'Bag' },
];

const formatDateInput = (val) => {
  if (!val) return '';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().split('T')[0];
};

/**
 * Reusable product submission and editing form with client validation,
 * dynamic specifications, and multi-image preview/removal.
 */
function ProductForm({
  initialProduct = null,
  onSubmit,
  submitting = false,
  submitLabel = 'Submit Product',
  serverError = '',
}) {
  const [form, setForm] = useState({
    name: initialProduct?.name || '',
    category: initialProduct?.category || 'Seeds',
    subCategory: initialProduct?.subCategory || CATEGORY_TAXONOMY.Seeds[0],
    brand: initialProduct?.brand || '',
    manufacturer: initialProduct?.manufacturer || '',
    price: initialProduct?.price ?? '',
    discountPrice: initialProduct?.discountPrice ?? '',
    packageSize: initialProduct?.packageSize ?? '',
    unit: initialProduct?.unit || 'kg',
    stockQuantity: initialProduct?.stockQuantity ?? '',
    manufacturingDate: formatDateInput(initialProduct?.manufacturingDate),
    expiryDate: formatDateInput(initialProduct?.expiryDate),
    availableLocation: initialProduct?.availableLocation || '',
    suitableCrops: Array.isArray(initialProduct?.suitableCrops)
      ? initialProduct.suitableCrops.join(', ')
      : '',
    usageInstructions: initialProduct?.usageInstructions || '',
    description: initialProduct?.description || '',
    comparableGroup: initialProduct?.comparableGroup || '',
  });

  const [specifications, setSpecifications] = useState(
    initialProduct?.specifications?.length
      ? initialProduct.specifications
      : [{ label: '', value: '' }]
  );
  const [existingImages, setExistingImages] = useState(
    initialProduct?.images || []
  );
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [previewUrls, setPreviewUrls] = useState([]);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    const urls = selectedFiles.map((file) => URL.createObjectURL(file));
    setPreviewUrls(urls);
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [selectedFiles]);

  const subCategories = CATEGORY_TAXONOMY[form.category] || [];

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    if (name === 'category') {
      const nextSubList = CATEGORY_TAXONOMY[value] || [];
      setForm((prev) => ({
        ...prev,
        category: value,
        subCategory: nextSubList[0] || '',
      }));
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleSpecChange = (idx, key, val) => {
    setSpecifications((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [key]: val } : item))
    );
  };

  const addSpecRow = () => {
    setSpecifications((prev) => [...prev, { label: '', value: '' }]);
  };

  const removeSpecRow = (idx) => {
    setSpecifications((prev) =>
      prev.length > 1 ? prev.filter((_, i) => i !== idx) : [{ label: '', value: '' }]
    );
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    const totalCount = existingImages.length + files.length;
    if (totalCount > 5) {
      setErrors((prev) => ({
        ...prev,
        images: 'You can attach up to 5 images per product.',
      }));
      return;
    }
    for (const f of files) {
      if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(f.type)) {
        setErrors((prev) => ({
          ...prev,
          images: 'Only JPG, PNG, and WEBP image files are allowed.',
        }));
        return;
      }
      if (f.size > 3 * 1024 * 1024) {
        setErrors((prev) => ({
          ...prev,
          images: `File "${f.name}" exceeds the 3 MB size limit.`,
        }));
        return;
      }
    }
    setErrors((prev) => ({ ...prev, images: '' }));
    setSelectedFiles(files);
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = 'Product name is required.';
    if (!form.brand.trim()) nextErrors.brand = 'Brand name is required.';
    if (!form.manufacturer.trim()) {
      nextErrors.manufacturer = 'Manufacturer name is required.';
    }
    if (!form.description.trim()) {
      nextErrors.description = 'Product description is required.';
    }
    const price = Number(form.price);
    if (Number.isNaN(price) || price <= 0) {
      nextErrors.price = 'Price must be greater than zero.';
    }
    if (form.discountPrice !== '' && form.discountPrice !== null) {
      const disc = Number(form.discountPrice);
      if (Number.isNaN(disc) || disc < 0) {
        nextErrors.discountPrice = 'Discount price must be non-negative.';
      } else if (disc >= price) {
        nextErrors.discountPrice =
          'Discount price must be lower than the regular price.';
      }
    }
    const size = Number(form.packageSize);
    if (Number.isNaN(size) || size <= 0) {
      nextErrors.packageSize = 'Package size must be greater than zero.';
    }
    const qty = Number(form.stockQuantity);
    if (
      form.stockQuantity === '' ||
      Number.isNaN(qty) ||
      !Number.isInteger(qty) ||
      qty < 0
    ) {
      nextErrors.stockQuantity = 'Quantity must be a whole number (0 or more).';
    }
    if (
      form.manufacturingDate &&
      form.expiryDate &&
      new Date(form.expiryDate) <= new Date(form.manufacturingDate)
    ) {
      nextErrors.expiryDate = 'Expiry date must be after manufacturing date.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = new FormData();
    Object.entries(form).forEach(([key, val]) => {
      if (val !== undefined && val !== null) {
        payload.append(key, String(val));
      }
    });

    const cleanedSpecs = specifications
      .map((s) => ({ label: s.label.trim(), value: s.value.trim() }))
      .filter((s) => s.label && s.value);
    payload.append('specifications', JSON.stringify(cleanedSpecs));

    if (initialProduct) {
      payload.append('existingImages', JSON.stringify(existingImages));
    }

    selectedFiles.forEach((file) => {
      payload.append('images', file);
    });

    onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {serverError && <Notification type="error" message={serverError} />}

      {/* Basic Info */}
      <div className="grid gap-4 sm:grid-cols-2">
        <InputField
          label="Product Name"
          name="name"
          value={form.name}
          onChange={handleFieldChange}
          placeholder="e.g., Sona Masoori Certified Rice Seeds"
          error={errors.name}
          required
        />

        <InputField
          label="Brand Name"
          name="brand"
          value={form.brand}
          onChange={handleFieldChange}
          placeholder="e.g., AgriGold"
          error={errors.brand}
          required
        />

        <div>
          <label
            htmlFor="category"
            className="block text-sm font-semibold text-slate-700"
          >
            Product Type <span className="text-red-600">*</span>
          </label>
          <select
            id="category"
            name="category"
            value={form.category}
            onChange={handleFieldChange}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-green-600 focus:outline-none"
          >
            {Object.keys(CATEGORY_TAXONOMY).map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="subCategory"
            className="block text-sm font-semibold text-slate-700"
          >
            Product Category <span className="text-red-600">*</span>
          </label>
          <select
            id="subCategory"
            name="subCategory"
            value={form.subCategory}
            onChange={handleFieldChange}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-green-600 focus:outline-none"
          >
            {subCategories.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>
        </div>

        <InputField
          label="Manufacturer Name"
          name="manufacturer"
          value={form.manufacturer}
          onChange={handleFieldChange}
          placeholder="e.g., AgriGold Seeds Pvt Ltd"
          error={errors.manufacturer}
          required
        />

        <InputField
          label="Available Location"
          name="availableLocation"
          value={form.availableLocation}
          onChange={handleFieldChange}
          placeholder="e.g., Warangal, Hyderabad & Telangana"
        />
      </div>

      {/* Pricing & Inventory */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <InputField
          label="Price (₹)"
          name="price"
          type="number"
          value={form.price}
          onChange={handleFieldChange}
          placeholder="1200"
          error={errors.price}
          required
        />

        <InputField
          label="Discount Price (Optional)"
          name="discountPrice"
          type="number"
          value={form.discountPrice}
          onChange={handleFieldChange}
          placeholder="1099"
          error={errors.discountPrice}
        />

        <InputField
          label="Package Size"
          name="packageSize"
          type="number"
          value={form.packageSize}
          onChange={handleFieldChange}
          placeholder="25"
          error={errors.packageSize}
          required
        />

        <div>
          <label
            htmlFor="unit"
            className="block text-sm font-semibold text-slate-700"
          >
            Unit <span className="text-red-600">*</span>
          </label>
          <select
            id="unit"
            name="unit"
            value={form.unit}
            onChange={handleFieldChange}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-green-600 focus:outline-none"
          >
            {UNIT_OPTIONS.map((u) => (
              <option key={u.value} value={u.value}>
                {u.label}
              </option>
            ))}
          </select>
        </div>

        <InputField
          label="Quantity Available"
          name="stockQuantity"
          type="number"
          value={form.stockQuantity}
          onChange={handleFieldChange}
          placeholder="50"
          error={errors.stockQuantity}
          required
        />
      </div>

      {/* Dates & Crops */}
      <div className="grid gap-4 sm:grid-cols-3">
        <InputField
          label="Manufacturing Date"
          name="manufacturingDate"
          type="date"
          value={form.manufacturingDate}
          onChange={handleFieldChange}
        />

        <InputField
          label="Expiry Date (if applicable)"
          name="expiryDate"
          type="date"
          value={form.expiryDate}
          onChange={handleFieldChange}
          error={errors.expiryDate}
        />

        <InputField
          label="Suitable Crops"
          name="suitableCrops"
          value={form.suitableCrops}
          onChange={handleFieldChange}
          placeholder="e.g., Paddy, Wheat, Maize"
          helperText="Separate multiple crops with commas."
        />
      </div>

      {/* Description & Usage */}
      <div className="grid gap-4 sm:grid-cols-2">
        <InputField
          label="Product Description"
          name="description"
          value={form.description}
          onChange={handleFieldChange}
          placeholder="Describe variety, purity, nutrient composition, and benefits..."
          error={errors.description}
          required
          multiline
          rows={4}
        />

        <InputField
          label="Usage Instructions"
          name="usageInstructions"
          value={form.usageInstructions}
          onChange={handleFieldChange}
          placeholder="Recommended dosage, sowing depth, or application schedule..."
          multiline
          rows={4}
        />
      </div>

      {/* Specifications */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-800">
              Product Specifications
            </h3>
            <p className="text-xs text-slate-500">
              Add key attributes like Germination Rate, Purity, or NPK Ratio.
            </p>
          </div>
          <button
            type="button"
            onClick={addSpecRow}
            className="rounded-lg border border-green-700 bg-white px-3 py-1.5 text-xs font-semibold text-green-700 hover:bg-green-50 cursor-pointer"
          >
            + Add Spec
          </button>
        </div>

        <div className="mt-3 space-y-2.5">
          {specifications.map((spec, idx) => (
            <div key={idx} className="grid gap-2 sm:grid-cols-12">
              <input
                type="text"
                placeholder="Label (e.g., Germination)"
                value={spec.label}
                onChange={(e) => handleSpecChange(idx, 'label', e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm sm:col-span-5"
              />
              <input
                type="text"
                placeholder="Value (e.g., 92%)"
                value={spec.value}
                onChange={(e) => handleSpecChange(idx, 'value', e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm sm:col-span-5"
              />
              <button
                type="button"
                onClick={() => removeSpecRow(idx)}
                className="rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 sm:col-span-2 cursor-pointer"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Image Upload */}
      <div>
        <label
          htmlFor="productImages"
          className="block text-sm font-semibold text-slate-700"
        >
          Product Images (up to 5 images, max 3 MB each)
        </label>
        <input
          id="productImages"
          type="file"
          multiple
          accept=".jpg,.jpeg,.png,.webp"
          onChange={handleFileChange}
          className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 file:mr-4 file:rounded-lg file:border-0 file:bg-green-50 file:px-3.5 file:py-1.5 file:text-xs file:font-semibold file:text-green-800 hover:file:bg-green-100"
        />
        {errors.images && (
          <p className="mt-1 text-xs font-medium text-red-600">
            {errors.images}
          </p>
        )}

        {(existingImages.length > 0 || previewUrls.length > 0) && (
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {existingImages.map((imgUrl) => (
              <div
                key={imgUrl}
                className="relative overflow-hidden rounded-xl border border-slate-200 bg-white"
              >
                <img
                  src={imgUrl}
                  alt="Existing product"
                  className="h-24 w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() =>
                    setExistingImages((prev) =>
                      prev.filter((item) => item !== imgUrl)
                    )
                  }
                  className="absolute right-1.5 top-1.5 rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white cursor-pointer"
                >
                  Remove
                </button>
              </div>
            ))}

            {previewUrls.map((url, idx) => (
              <div
                key={url}
                className="relative overflow-hidden rounded-xl border border-green-200 bg-white"
              >
                <img
                  src={url}
                  alt={`Selected preview ${idx + 1}`}
                  className="h-24 w-full object-cover"
                />
                <span className="absolute bottom-1 left-1 rounded bg-green-700/90 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  New
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-green-700 px-6 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-green-800 disabled:opacity-60 cursor-pointer"
        >
          {submitting ? <LoadingSpinner size="sm" label="Saving..." /> : submitLabel}
        </button>
      </div>
    </form>
  );
}

export default ProductForm;
