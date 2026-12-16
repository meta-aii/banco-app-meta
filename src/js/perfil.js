
import { getUsers, updateUser } from "../api.js";
import { getSession, setSession } from "./session.js";
import Swal from "sweetalert2";


async function loadProfile() {
  try {
    const user = getSession();

    if (!user) return;

    const users = await getUsers();

    const currentUser = users.find(
      (item) => String(item.id) === String(user.id)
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

    nameInput.value = currentUser.name ?? "";
    documentInput.value = currentUser.document ?? "";
    birthDateInput.value = currentUser.birthDate ?? "";
    emailInput.value = currentUser.email ?? "";
    phoneInput.value = currentUser.phone ?? "";

    profileForm.addEventListener("submit", async (event) => {
      event.preventDefault();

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


        const emailExists = users.find(
          (item) =>
            String(item.email ?? "").trim().toLowerCase() ===
              newEmail.toLowerCase() &&
            String(item.id) !== String(currentUser.id)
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

    
        const changes = {
          email: newEmail,
          phone: newPhone,
        };

        // Actualizar usuario mediante PATCH
        const updatedUser = await updateUser(
          currentUser.id,
          changes
        );

     
        Object.assign(currentUser, updatedUser);

        // Actualizar sesión
        setSession(updatedUser);

    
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
