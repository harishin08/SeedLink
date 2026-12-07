import ProductForm from './ProductForm';

/**
 * Reusable form wrapper for editing an existing supplier product.
 */
function EditProductForm({
  product,
  onSubmit,
  submitting = false,
  serverError = '',
}) {
  return (
    <ProductForm
      initialProduct={product}
      onSubmit={onSubmit}
      submitting={submitting}
      submitLabel="Save Product Changes"
      serverError={serverError}
    />
  );
}

export default EditProductForm;
