export const ok = (res, data, message, status = 200) =>
  res.status(status).json({ success: true, data, ...(message ? { message } : {}) });

export const created = (res, data, message) => ok(res, data, message, 201);

export const paginated = (res, { items, page, limit, total }) =>
  ok(res, { items, page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) });
