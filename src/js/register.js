const UserName = document.getElementById("nombre");
const document = document.getElementById("documento");
const date = document.getElementById("naciemiento");
const email = document.getElementById("correo");
const phone = document.getElementById("telefono");
const password = document.getElementById("contrasena");

if (UserName.value === "" || id.value === "" || date.value === "" || email.value === "" || phone.value === "" || password.value === "") {
    Swal.fire({
    title: "Campos obligatorios",
    text: "Por favor, completa todos los campos del formulario.",
    icon: "warning",
    confirmButtonText: "Entendido"
});
};

