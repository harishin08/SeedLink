/**
 * Reusable multi-image upload field with existing/new image previews and removal.
 */
function ProductImageUpload({
  existingImages = [],
  previewUrls = [],
  onFilesSelected,
  onRemoveExisting,
  error = '',
  maxImages = 5,
}) {
  return (
    <div>
      <label
        htmlFor="productImages"
        className="block text-sm font-semibold text-slate-700"
      >
        Product Images (up to {maxImages} images, max 3 MB each — JPG, PNG, WEBP)
      </label>
      <input
        id="productImages"
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,.webp"
        onChange={onFilesSelected}
        className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 file:mr-4 file:rounded-lg file:border-0 file:bg-green-50 file:px-3.5 file:py-1.5 file:text-xs file:font-semibold file:text-green-800 hover:file:bg-green-100"
      />
      {error && (
        <p className="mt-1 text-xs font-medium text-red-600">{error}</p>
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
              {onRemoveExisting && (
                <button
                  type="button"
                  onClick={() => onRemoveExisting(imgUrl)}
                  className="absolute right-1.5 top-1.5 rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white cursor-pointer"
                >
                  Remove
                </button>
              )}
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
  );
}

export default ProductImageUpload;
