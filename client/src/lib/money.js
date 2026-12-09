export const toRupees = (paise) => Math.round(Number(paise || 0)) / 100;
export const formatRupees = (paise) => `\u20b9${toRupees(paise).toFixed(0)}`;
export const formatRupees2 = (paise) => `\u20b9${toRupees(paise).toFixed(2)}`;
export const formatDate = (d) =>
  d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-';
