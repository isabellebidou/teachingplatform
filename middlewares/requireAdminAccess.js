// middlewares/requireAdmin.js
export default (req, res, next) => {
  if (req.user?.type !== "admin") {
    return res.status(403).send({ error: "restricted access" });
  }
  next();
};
