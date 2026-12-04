const mongoose = require('mongoose');

/**
 * Validate that a route parameter is a valid MongoDB ObjectId.
 */
function validateObjectId(paramName = 'id') {
  return (req, res, next) => {
    if (!mongoose.isValidObjectId(req.params[paramName])) {
      return res.status(400).json({ message: `Invalid ${paramName}` });
    }
    next();
  };
}

module.exports = { validateObjectId };
