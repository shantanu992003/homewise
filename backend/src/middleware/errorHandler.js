const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);

  let error = {
    message: err.message || 'Server Error',
    status: err.status || 500,
  };

  // Prisma duplicate key error
  if (err.code === 'P2002') {
    error.message = 'Duplicate field value entered';
    error.status = 400;
  }

  res.status(error.status).json({
    success: false,
    error: error.message,
  });
};

module.exports = errorHandler;
