function pad(value, length = 2) {
  return String(value).padStart(length, "0");
}

export function createOperationReference(date = new Date()) {
  const operationDate = date instanceof Date ? date : new Date(date);
  const safeDate = Number.isNaN(operationDate.getTime())
    ? new Date()
    : operationDate;

  const timestamp = [
    safeDate.getFullYear(),
    pad(safeDate.getMonth() + 1),
    pad(safeDate.getDate()),
    "-",
    pad(safeDate.getHours()),
    pad(safeDate.getMinutes()),
    pad(safeDate.getSeconds()),
  ].join("");

  const randomValue = globalThis.crypto?.getRandomValues
    ? globalThis.crypto.getRandomValues(new Uint32Array(1))[0]
    : Math.floor(Math.random() * 36 ** 4);
  const randomPart = randomValue
    .toString(36)
    .toUpperCase()
    .padStart(4, "0")
    .slice(-4);

  return `BB-${timestamp}-${randomPart}`;
}

export function isNetworkError(error) {
  return error instanceof TypeError || error?.name === "TypeError";
}

export function parsePositiveIntegerAmount(value) {
  if (typeof value !== "number" && typeof value !== "string") return NaN;
  if (typeof value === "string" && value.trim() === "") return NaN;

  const amount = Number(value);
  return Number.isFinite(amount) && Number.isInteger(amount) && amount > 0
    ? amount
    : NaN;
}
