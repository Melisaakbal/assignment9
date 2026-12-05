const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

// :id parametresi geçerli bir MongoDB ObjectId değilse 400
export function validateId(req, res, next) {
  if (!OBJECT_ID_PATTERN.test(req.params.id)) {
    return res.status(400).json({ error: "Invalid id" });
  }
  next();
}