import ProductForm from './ProductForm';

/**
 * Reusable form wrapper for adding a new supplier product.
 */
function AddProductForm({ onSubmit, submitting = false, serverError = '' }) {
  return (
    <ProductForm
      onSubmit={onSubmit}
      submitting={submitting}
      submitLabel="Submit Product for Approval"
      serverError={serverError}
    />
  );
}

export default AddProductForm;
