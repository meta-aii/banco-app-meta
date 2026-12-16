// api.js
import { API_URL } from "./config.js";

// Usuarios
export async function getUsers() {
  const res = await fetch(`${API_URL}/users`);
  if (!res.ok) throw new Error("No se pudieron cargar los usuarios");
  return res.json();
}

export async function findUserByEmail(email) {
  const res = await fetch(`${API_URL}/users?email:contains=${encodeURIComponent(email)}`);
  if (!res.ok) throw new Error("No se pudo buscar el usuario por correo");
  const users = await res.json();
  return users.find((user) => user.email === email) ?? null;
}

export async function findUserByDocument(document) {
  const res = await fetch(`${API_URL}/users?document:contains=${encodeURIComponent(document)}`);
  if (!res.ok) throw new Error("No se pudo buscar el usuario por documento");
  const users = await res.json();
  return users.find((user) => user.document === document) ?? null;
}

export async function createUser(user) {
  const res = await fetch(`${API_URL}/users`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(user),
  });
  if (!res.ok) throw new Error("No se pudo crear el usuario");
  return res.json();
}

export async function updateUser(userId, changes) {
  const res = await fetch(`${API_URL}/users/${userId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(changes),
  });
  if (!res.ok) throw new Error("No se pudo actualizar el usuario");
  return res.json();
}

// Cuentas
export async function getAccounts() {
  const res = await fetch(`${API_URL}/accounts`);
  if (!res.ok) throw new Error("No se pudieron cargar las cuentas");
  return res.json();
}

export async function getAccountsByUser(userId) {
  const res = await fetch(`${API_URL}/accounts?userId=${userId}`);
  if (!res.ok) throw new Error("No se pudieron cargar las cuentas");
  return res.json();
}

export async function getAccountByNumber(number) {
  const res = await fetch(`${API_URL}/accounts?number=${number}`);
  if (!res.ok) throw new Error("No se pudo buscar la cuenta");
  const accounts = await res.json();
  return accounts[0] ?? null;
}

export async function createAccount(account) {
  const accounts = await getAccounts();
  const nextId =
    accounts.reduce((highest, item) => {
      const id = Number(item.id);
      return Number.isSafeInteger(id) && id > highest ? id : highest;
    }, 0) + 1;

  const res = await fetch(`${API_URL}/accounts`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...account, id: nextId }),
  });
  if (!res.ok) throw new Error("No se pudo crear la cuenta");
  return res.json();
}

export async function updateAccount(accountId, changes) {
  const res = await fetch(`${API_URL}/accounts/${accountId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(changes),
  });
  if (!res.ok) throw new Error("No se pudo actualizar la cuenta");
  return res.json();
}

export async function deleteAccount(accountId) {
  const transactions = await getTransactionsByAccount(accountId);
  await Promise.all(
    transactions.map(async (transaction) => {
      const res = await fetch(`${API_URL}/transactions/${transaction.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("No se pudo eliminar un movimiento de la cuenta");
    }),
  );

  const res = await fetch(`${API_URL}/accounts/${accountId}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error("No se pudo eliminar la cuenta");
}

// Movimientos
export async function getTransactions() {
  const res = await fetch(`${API_URL}/transactions`);
  if (!res.ok) throw new Error("No se pudieron cargar los movimientos");
  return res.json();
}

export async function getTransactionsByAccount(accountId) {
  const normalizedId = Number(accountId);
  const queryId = Number.isFinite(normalizedId) ? normalizedId : accountId;
  const res = await fetch(`${API_URL}/transactions?accountId=${queryId}`);
  if (!res.ok) throw new Error("No se pudieron cargar los movimientos de la cuenta");
  return res.json();
}

export async function deleteTransaction(transactionId) {
  const res = await fetch(`${API_URL}/transactions/${transactionId}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error("No se pudo eliminar el movimiento");
}

export async function createTransaction(transaction) {
  const normalizedId = Number(transaction.accountId);
  const accountId = Number.isFinite(normalizedId)
    ? normalizedId
    : transaction.accountId;

  const res = await fetch(`${API_URL}/transactions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...transaction, accountId }),
  });
  if (!res.ok) throw new Error("No se pudo registrar el movimiento");
  return res.json();
}