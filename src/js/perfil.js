import { getUsers, updateUser } from "./api.js";
import { user } from "./layout.js";
import { setSession } from "./session.js";
import { hashPassword, verifyPassword } from "./lib/password-hash.js";
import Swal from "sweetalert2";

function normalizeEmail(email) {
  return String(email ?? "").trim().toLowerCase();
}

function passwordMatches(account, password) {
  if (typeof account?.passwordHash === "string" && account.passwordHash) {
    return verifyPassword(password, account.passwordHash);
  }

  if (typeof account?.password === "string") {
    return account.password === password;
  }

  return false;
}

async function loadProfile() {
  try {
    if (!user) return;

    const users = await getUsers();

    const currentUser = users.find(
      (item) => String(item.id) === String(user.id),
    );

    if (!currentUser) {
      throw new Error("No se encontró el usuario autenticado");
    }

    const nameInput = document.getElementById("name");
    const documentInput = document.getElementById("document");
    const birthDateInput = document.getElementById("birthDate");
    const emailInput = document.getElementById("email");
    const phoneInput = document.getElementById("phone");
    const profileForm = document.getElementById("profile-form");
    const submitButton = profileForm.querySelector('button[type="submit"]');

    // Se muestran únicamente los datos personales y de contacto permitidos,
    // usando el registro de db.json y la sesión como respaldo de nombre/correo.
    const displayUser = { ...user, ...currentUser };

    nameInput.value = displayUser.name ?? "";
    documentInput.value = displayUser.document ?? "";
    birthDateInput.value = displayUser.birthDate ?? "";
    emailInput.value = displayUser.email ?? "";
    phoneInput.value = displayUser.phone ?? "";

    documentInput.disabled = true;

    profileForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      if (submitButton?.disabled) return;

      try {
        const newEmail = emailInput.value.trim();
        const newPhone = phoneInput.value.trim();

        if (!newEmail || !newPhone) {
          await Swal.fire({
            title: "Campos obligatorios",
            text: "Debes completar el correo y el teléfono.",
            icon: "warning",
            confirmButtonText: "Entendido",
          });

          return;
        }

        if (submitButton) submitButton.disabled = true;

        const latestUsers = await getUsers();
        const freshUser = latestUsers.find(
          (item) => String(item.id) === String(currentUser.id),
        );

        if (!freshUser) {
          throw new Error("No se encontró el usuario autenticado");
        }

        const emailExists = latestUsers.some(
          (item) =>
            String(item.id) !== String(currentUser.id) &&
            normalizeEmail(item.email) === normalizeEmail(newEmail),
        );

        if (emailExists) {
          await Swal.fire({
            title: "Correo no disponible",
            text: "Este correo ya está registrado por otro usuario.",
            icon: "warning",
            confirmButtonText: "Entendido",
          });

          return;
        }

        const updatedUser = await updateUser(currentUser.id, {
          email: newEmail,
          phone: newPhone,
        });

        const mergedUser = {
          ...freshUser,
          ...updatedUser,
          email: newEmail,
          phone: newPhone,
        };

        Object.assign(currentUser, mergedUser);
        Object.assign(user, {
          ...user,
          name: mergedUser.name,
          email: mergedUser.email,
          role: mergedUser.role,
        });

        emailInput.value = mergedUser.email;
        phoneInput.value = mergedUser.phone;

        setSession(mergedUser);

        await Swal.fire({
          title: "¡Perfil actualizado!",
          text: "Tus datos de contacto se actualizaron correctamente.",
          icon: "success",
          confirmButtonText: "Continuar",
        });
      } catch (error) {
        console.error("Error al actualizar el perfil:", error);

        await Swal.fire({
          title: "Error al actualizar",
          text: "No fue posible guardar tus cambios. Inténtalo nuevamente.",
          icon: "error",
          confirmButtonText: "Entendido",
        });
      } finally {
        if (submitButton) submitButton.disabled = false;
      }
    });

    const passwordForm = document.getElementById("password-form");
    const currentPasswordInput = document.getElementById("currentPassword");
    const newPasswordInput = document.getElementById("newPassword");
    const confirmPasswordInput = document.getElementById("confirmPassword");
    const passwordSubmitButton = passwordForm?.querySelector(
      'button[type="submit"]',
    );

    passwordForm?.addEventListener("submit", async (event) => {
      event.preventDefault();

      if (passwordSubmitButton?.disabled) return;

      try {
        const currentPassword = currentPasswordInput.value;
        const newPassword = newPasswordInput.value;
        const confirmPassword = confirmPasswordInput.value;

        if (!currentPassword || !newPassword || !confirmPassword) {
          await Swal.fire({
            title: "Campos obligatorios",
            text: "Debes completar la contraseña actual, la nueva y su confirmación.",
            icon: "warning",
            confirmButtonText: "Entendido",
          });

          return;
        }

        if (newPassword.length < 8) {
          await Swal.fire({
            title: "Contraseña demasiado corta",
            text: "La nueva contraseña debe tener al menos 8 caracteres.",
            icon: "warning",
            confirmButtonText: "Entendido",
          });

          return;
        }

        if (newPassword !== confirmPassword) {
          await Swal.fire({
            title: "Las contraseñas no coinciden",
            text: "La nueva contraseña y su confirmación deben ser iguales.",
            icon: "warning",
            confirmButtonText: "Entendido",
          });

          return;
        }

        if (passwordSubmitButton) passwordSubmitButton.disabled = true;

        // Se valida la contraseña actual contra el registro más reciente.
        const latestUsers = await getUsers();
        const freshUser = latestUsers.find(
          (item) => String(item.id) === String(currentUser.id),
        );

        if (!freshUser) {
          throw new Error("No se encontró el usuario autenticado");
        }

        if (!passwordMatches(freshUser, currentPassword)) {
          await Swal.fire({
            title: "Contraseña actual incorrecta",
            text: "La contraseña ingresada no coincide con la registrada.",
            icon: "error",
            confirmButtonText: "Entendido",
          });

          currentPasswordInput.value = "";
          currentPasswordInput.focus();
          return;
        }

        const passwordHash = hashPassword(newPassword);
        const updatedUser = await updateUser(currentUser.id, {
          passwordHash,
          password: null,
        });

        const mergedUser = {
          ...freshUser,
          ...updatedUser,
          password: null,
          passwordHash,
        };

        Object.assign(currentUser, mergedUser);

        currentPasswordInput.value = "";
        newPasswordInput.value = "";
        confirmPasswordInput.value = "";

        await Swal.fire({
          title: "¡Contraseña actualizada!",
          text: "Tu nueva contraseña de acceso se guardó correctamente.",
          icon: "success",
          confirmButtonText: "Continuar",
        });
      } catch (error) {
        console.error("Error al actualizar la contraseña:", error);

        await Swal.fire({
          title: "Error al actualizar",
          text: "No fue posible cambiar tu contraseña. Inténtalo nuevamente.",
          icon: "error",
          confirmButtonText: "Entendido",
        });
      } finally {
        if (passwordSubmitButton) passwordSubmitButton.disabled = false;
      }
    });
  } catch (error) {
    console.error("Error al cargar el perfil:", error);

    await Swal.fire({
      title: "Error al cargar el perfil",
      text: "No fue posible recuperar tu información.",
      icon: "error",
      confirmButtonText: "Entendido",
    });
  }
}

loadProfile();
