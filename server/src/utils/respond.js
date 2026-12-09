export const ok = (res, data = null, status = 200) => res.status(status).json({ success: true, data });
export const created = (res, data) => ok(res, data, 201);
export default { ok, created };
