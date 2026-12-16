import {
    findUserByEmail,
    findUserByDocument,
    createUser
} from "../api.js";
import { hashPassword } from "../lib/password-hash.js";
import Swal from "sweetalert2";

const UserName = document.getElementById("name");
const Userdocument = document.getElementById("document");
const birthDate = document.getElementById("birthDate");
const email = document.getElementById("email");
const phone = document.getElementById("phone");
const password = document.getElementById("password");
const registerForm = document.getElementById("register-form");

registerForm.addEventListener("submit", async (event) => {

    event.preventDefault();

 
    if (UserName.value.trim() === "" || Userdocument.value.trim() === "" || birthDate.value === "" || email.value.trim() === "" || phone.value.trim() === "" ||password.value === "") {
        Swal.fire({
            title: "Campos obligatorios",
            text: "Por favor, completa todos los campos del formulario.",
            icon: "warning",
            confirmButtonText: "Entendido"
        });

        return;
    }

    if (!email.checkValidity()) {
        Swal.fire({
            title: "Correo inválido",
            text: "Por favor, ingresa un correo electrónico válido.",
            icon: "warning",
            confirmButtonText: "Entendido"
        });

        return;
    }

    const fechaActual = new Date();
    fechaActual.setHours(0, 0, 0, 0);

    const fechaNacimiento = new Date(birthDate.value + "T00:00:00");

    if (fechaNacimiento > fechaActual) {
        Swal.fire({
            title: "Fecha inválida",
            text: "La fecha de nacimiento no puede ser futura.",
            icon: "error",
            confirmButtonText: "Entendido"
        });

        return;
    }

    const añoActual = fechaActual.getFullYear();
    const mesActual = fechaActual.getMonth();
    const diaActual = fechaActual.getDate();

    const añoNacimiento = fechaNacimiento.getFullYear();
    const mesNacimiento = fechaNacimiento.getMonth();
    const diaNacimiento = fechaNacimiento.getDate();

    let edad = añoActual - añoNacimiento;

    if (
        mesActual < mesNacimiento ||(mesActual === mesNacimiento && diaActual < diaNacimiento)
    ) {
        edad--;
    }

        if (edad < 18) {
        Swal.fire({
            title: "Edad no permitida",
            text: "Debes ser mayor de 18 años para registrarte. Acércate a la oficina más cercana para recibir asesoría.",
            icon: "error",
            confirmButtonText: "Entendido"
        });

        return;
    }

    const correoNormalizado = email.value.trim().toLowerCase();
    const documentoNormalizado = Userdocument.value.trim();

    try {

        const usuarioExistente = await findUserByEmail(correoNormalizado);

        if (usuarioExistente) {
            Swal.fire({
                title: "Correo registrado",
                text: "Este correo ya está asociado a una cuenta.",
                icon: "error",
                confirmButtonText: "Entendido"
            });

            return;
        }

        const documentoExistente = await findUserByDocument(documentoNormalizado);

        if (documentoExistente) {
            Swal.fire({
                title: "Documento existente",
                text: "Este documento ya está asociado a una cuenta.",
                icon: "error",
                confirmButtonText: "Entendido"
            });

            return;
        }

        const passwordHash = await hashPassword(password.value);

        const nuevoUsuario = {
            name: UserName.value.trim(),
            document: documentoNormalizado,
            birthDate: birthDate.value,
            email: correoNormalizado,
            phone: phone.value.trim(),
            passwordHash,
            role: "client",
            createdAt: new Date().toISOString()
        };

        await createUser(nuevoUsuario);

        const resultado = await Swal.fire({
            title: "Registro exitoso",
            text: "Tu cuenta ha sido creada correctamente.",
            icon: "success",
            confirmButtonText: "Continuar"
        });


        if (resultado.isConfirmed) {
            window.location.href = "../../index.html";
        }

    } catch (error) {

        console.error("Error al registrar:", error);

        Swal.fire({
            title: "Error de registro",
            text: "No fue posible crear tu cuenta. Inténtalo nuevamente.",
            icon: "error",
            confirmButtonText: "Entendido"
        });

    }

});




