/** All money in this project is integer paise. Rupees are display-only. */
export const toPaise = (rupees) => Math.round(Number(rupees) * 100);

/** Round to the nearest whole rupee (100 paise) - matches the FARE-1 acceptance number. */
export const roundToRupee = (paise) => Math.round(Number(paise) / 100) * 100;

export const toRupees = (paise) => Math.round(Number(paise)) / 100;

export const formatRupees = (paise) => `\u20b9${toRupees(paise).toFixed(2)}`;

export const splitFare = (totalPaise, captainSharePct = 80) => {
  const captain = Math.round((Number(totalPaise) * Number(captainSharePct)) / 100);
  return { captainPaise: captain, platformPaise: Number(totalPaise) - captain };
};
