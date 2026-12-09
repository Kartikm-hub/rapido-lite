/** Admin socket joins the room used for live captain location updates. */
export function registerAdminHandlers(_io, socket) { socket.join('admin'); }
