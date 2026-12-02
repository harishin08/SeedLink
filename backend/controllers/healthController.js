/**
 * @desc    Root API status message
 * @route   GET /
 * @access  Public
 */
export const getRootStatus = (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to the SeedLink API',
    phase: 'Phase 1 - Project Setup & Environment Configuration',
  });
};

/**
 * @desc    Health check endpoint for backend and frontend integration verification
 * @route   GET /api/health
 * @access  Public
 */
export const getHealthStatus = (req, res) => {
  res.status(200).json({
    success: true,
    message: 'SeedLink backend is running',
  });
};
