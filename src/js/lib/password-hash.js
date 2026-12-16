const MOD = 4294967279;
const BLOQUES_INICIALES = [7919, 104729, 1299709, 15485863];
const PRIMOS = [53, 59, 61, 67];
const CLAVE = "bigbank-password-2026";
const HASH_LENGTH = 32;

function hashPassword(password) {
  const texto = String(password);
  const entrada = `${CLAVE}:${texto.length}:${texto}`;
  const bloques = BLOQUES_INICIALES.slice();

  for (let i = 0; i < entrada.length; i++) {
    const codigoCaracter = entrada.charCodeAt(i);
    const posicion = i + 1;

    for (let b = 0; b < bloques.length; b++) {
      const vecino = bloques[(b + 3) % bloques.length];
      bloques[b] =
        (bloques[b] * PRIMOS[b] + codigoCaracter * posicion + vecino) % MOD;
    }
  }

  for (let b = 0; b < bloques.length; b++) {
    const vecino = bloques[(b + 1) % bloques.length];
    bloques[b] = (bloques[b] ^ (vecino >>> 5)) >>> 0;
  }

  return bloques
    .map((numero) => numero.toString(16).padStart(8, "0"))
    .join("");
}

function safeCompare(left, right) {
  if (typeof left !== "string" || typeof right !== "string") return false;
  if (left.length !== right.length) return false;

  let difference = 0;

  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }

  return difference === 0;
}

function isPasswordHash(value) {
  return typeof value === "string" && /^[0-9a-f]{32}$/.test(value);
}

function verifyPassword(password, hash) {
  if (typeof password !== "string" || password.length === 0) return false;
  if (!isPasswordHash(hash)) return false;

  return safeCompare(hashPassword(password), hash);
}

function needsRehash(hash) {
  return !isPasswordHash(hash);
}

const PasswordLib = {
  hashPassword,
  verifyPassword,
  isPasswordHash,
  needsRehash,
};

const PASSWORD_HASH_CONFIG = Object.freeze({
  algorithm: "bigbank-password-lib",
  blocks: BLOQUES_INICIALES.length,
  hashLength: HASH_LENGTH,
  module: MOD,
});

export {
  PasswordLib,
  hashPassword,
  verifyPassword,
  isPasswordHash,
  needsRehash,
  PASSWORD_HASH_CONFIG,
};
