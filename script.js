const SUPABASE_URL = "https://txubiqtqvjdpqcrpjlmb.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_VA0kOQe92oWMX6dKtyhh5A_eDrrKzLB";
let supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const formulario = document.querySelector("#formulario-libros");
const tituloFormulario = document.querySelector("#titulo-formulario");
const campoNombre_libro = document.querySelector("#nombre_libro");
const campoNombre_autor = document.querySelector("#nombre_autor");
const campoEditorial = document.querySelector("#editorial");
const cuerpoTabla = document.querySelector("#lista-libros");
const estadoVacio = document.querySelector("#estado-vacio");
const mensaje = document.querySelector("#mensaje");
const botonRecargar = document.querySelector("#boton-recargar");
const botonGuardar = document.querySelector("#boton-guardar");
const botonCancelar = document.querySelector("#boton-cancelar");
const totalPrestados = document.querySelector("#total-prestados");
const totalDevueltos = document.querySelector("#total-devueltos");
const totalLibros = document.querySelector("#total-libros");
const formAuth = document.getElementById("autenticacion");
const inputUsuario = document.getElementById("usuario");
const inputPassword = document.getElementById("contraseña");
const mensajeuno = document.getElementById("mensajeuno");
const btnSignIn = document.getElementById("btn-sign");
const btnLogout = document.getElementById("btn-logout");
const inputBuscar = document.querySelector("#buscar-libro");

formAuth.addEventListener("submit", async (e) => {
  e.preventDefault();

  const email = inputUsuario.value.trim();
  const contraseñausuario = (inputPassword.value ?? "").trim();
 
    if (btnSignIn) btnSignIn.disabled = true;

  const { data, error } = await supabaseClient.auth.signInWithPassword({
  email,
  password: contraseñausuario,
  });

  if (btnSignIn) btnSignIn.disabled = false;

  if (error) {
  mensajeuno.textContent = "Error al iniciar sesión: " + error.message;
  return;
  }

  mensajeuno.textContent = "Sesión iniciada como: " + data.user.email;
  formAuth.reset();
  actualizarEstadoFormulario(false);
  await obtenerLibros();
});

async function iniciarSesion() {
  const { data: { session }, error } = await supabaseClient.auth.getSession();
  const haySesion = session !== null && !error;

  actualizarEstadoFormulario(!haySesion);

  if (!haySesion) {
    return;
  }

  mensajeuno.textContent = "Sesión activa como: " + session.user.email;
  await obtenerLibros();
}

document.addEventListener("DOMContentLoaded", iniciarSesion);

supabaseClient.auth.onAuthStateChange((event) => {
  if (event === "SIGNED_OUT") {
    librosActuales = [];
    mostrarLibros([]);
    mensajeuno.textContent = "Sesión cerrada.";
  }
});


let librosActuales = [];
let librosEnEdicionId = null;

function mostrarMensaje(texto, tipo = "exito") {
  mensaje.textContent = texto;
  mensaje.className = "mensaje " + tipo;
}

async function cerrarSesion() {
  await supabaseClient.auth.signOut();
  librosActuales = [];
  mostrarLibros([]);
  actualizarEstadisticas([], []);
  actualizarEstadoFormulario(true);
  mostrarMensaje("Inicia sesión para ver tus libros.");
  mensajeuno.textContent = "Sesión cerrada.";
}
if (btnLogout) {
    btnLogout.addEventListener("click", cerrarSesion);
}

function actualizarEstadoFormulario(bloqueado) {
  campoNombre_libro.disabled = bloqueado;
  campoNombre_autor.disabled = bloqueado;
  campoEditorial.disabled = bloqueado;
  botonGuardar.disabled = bloqueado;
  if (botonCancelar) {
    botonCancelar.disabled = bloqueado;
  }
  if(inputBuscar)
    inputBuscar.disabled = bloqueado;
  }
}

async function cargarEstadisticas(existentes) {
  const { data: { session } } = await supabaseClient.auth.getSession();

  if (!session) {
    actualizarEstadisticas(existentes, []);
    return;
  }

  const { data, error } = await supabaseClient
    .from("libros_prestados")
    .select("*");

  if (!error && data) {
    prestamosActuales = data;
  }

  actualizarEstadisticas(existentes, prestamosActuales);
}

async function actualizarEstadisticas(existentes, prestados = []) {
  const { data: { session } } = await supabaseClient.auth.getSession();

  if (!session) {
    totalPrestados.textContent = "0";
    totalDevueltos.textContent = "0";
    totalLibros.textContent = "0";
    return;
  }

  const idsPrestados = new Set(prestados.map((p) => Number(p.id_libros)));

  const devueltos = existentes.filter(
    (libro) => !idsPrestados.has(Number(libro.id))
  );

  totalPrestados.textContent = prestados.length;
  totalDevueltos.textContent = devueltos.length;
  totalLibros.textContent = existentes.length;
}


function mostrarLibros(libros_existentes) {
  cuerpoTabla.replaceChildren();

  libros_existentes.forEach(function (libro) {
    const fila = document.createElement("tr");

    const valores = [
      libro.id || "Sin id",
      libro.created_at || "",
      libro.nombre_libro || "Sin título",
      libro.nombre_autor || "Sin autor",
      libro.editorial || "Sin editorial",
    ];

    valores.forEach(function (valor) {
      const celda = document.createElement("td");
      celda.textContent = valor;
      fila.appendChild(celda);
    });
    
    const celdaAcccion = document.createElement("td");

    const botonEliminar = document.createElement("button");
    botonEliminar.type = "button";
    botonEliminar.className = "eliminar";
    botonEliminar.dataset.id = libro.id;
    botonEliminar.dataset.accion = "eliminar";
    botonEliminar.dataset.nombre = libro.nombre_libro || "este libro";
    botonEliminar.textContent = "Eliminar";

    const botonEditar = document.createElement("button");
    botonEditar.type = "button";
    botonEditar.className = "editar";
    botonEditar.dataset.accion = "editar";
    botonEditar.dataset.id = libro.id;
    botonEditar.textContent = "Editar";

    const acciones = document.createElement("div");
    acciones.className = "acciones-tabla";

    acciones.append(botonEditar, botonEliminar);
    celdaAcccion.appendChild(acciones);
    fila.appendChild(celdaAcccion);

    cuerpoTabla.appendChild(fila);
  });
  estadoVacio.hidden = libros_existentes.length !== 0;
}

async function obtenerLibros() {
  mostrarMensaje("Cargando...");

  const { data, error } = await supabaseClient
    .from("libros_existentes")
    .select("*")
    .order("id", { ascending: true });

  if (error) {
    console.error("Error de Supabase:", error);
    mostrarMensaje("Error: " + error.message, "error");
    return false;
  }

  librosActuales = data || [];
  mostrarLibros(librosActuales);
  await cargarEstadisticas(librosActuales);

  if (librosActuales.length === 0) {
    mostrarMensaje("Debe iniciar sesión o revisar RLS.");
  } else {
    mostrarMensaje("Libros cargados correctamente.");
  }
  return true;
}

function buscarLibros() {
  const texto = (inputBuscar?.value || "").trim().toLowerCase();

  if (!texto) {
    mostrarLibros(librosActuales);
    return;
  }

  const resultados = librosActuales.filter((libro) =>
    String(libro.nombre_libro || "").toLowerCase().includes(texto) ||
    String(libro.nombre_autor || "").toLowerCase().includes(texto) ||
    String(libro.editorial || "").toLowerCase().includes(texto)
  );

  mostrarLibros(resultados);
}
function leerLibrosFormulario() {
  const nombre_libro =campoNombre_libro.value.trim();
  const editorial = campoEditorial.value.trim();
  const nombre_autor = campoNombre_autor.value.trim();

  

  if (!nombre_libro) {
    mostrarMensaje("Escribe el nombre del libro.", "error");
    campoNombre_libro.focus();
    return;
  }
  if (!nombre_autor) {
    mostrarMensaje("Escribe el nombre del autor.", "error");
    campoNombre_autor.focus();
    return;
  }

  return {
    nombre_libro,
    editorial,
    nombre_autor,
  };
}

async function insertarLibros(libro) {
  botonGuardar.disabled = true;
  mostrarMensaje("Guardando libro...");

  const { data: { user }, error: userError } = await supabaseClient.auth.getUser();

  if (userError || !user) {
    botonGuardar.disabled = false;
    mostrarMensaje("Debes iniciar sesión para guardar un libro.", "error");
    return;
  }

  const nuevoLibro = {
    ...libro,
    user_id: user.id
  };

  const { error } = await supabaseClient
    .from("libros_existentes")
    .insert(nuevoLibro);

  botonGuardar.disabled = false;

  if (error) {
    console.error("Error INSERT: ", error);
    mostrarMensaje("No se pudo guardar: " + error.message, "error");
    return;
  }

  restablecerFormulario();
  const recargado = await obtenerLibros();
  if (recargado) {
    mostrarMensaje("Libro agregado correctamente");
  }
  campoNombre_libro.focus();
}

function iniciarEdicion(libro) {
  librosEnEdicionId = Number(libro.id);
  campoNombre_libro.value = libro.nombre_libro || "";
  campoNombre_autor.value = libro.nombre_autor || 0;
  campoEditorial.value = libro.editorial || 0;

  tituloFormulario.textContent = "Editar Libro # " + libro.id;
  botonGuardar.textContent = "Guardar cambios";
  botonCancelar.hidden = false;
  mostrarMensaje("Editando " + (libro.nombre_libro || "libro"));
  campoNombre_libro.focus();
}

function restablecerFormulario() {
  librosEnEdicionId = null;
  formulario.reset();
  tituloFormulario.textContent = "Agregar libro";
  botonGuardar.textContent = "Guardar libro";
  botonGuardar.disabled = false;
  botonCancelar.hidden = true;
}

async function procesarFormulario(evento) {
  evento.preventDefault();

  const libro = leerLibrosFormulario();
  if (!libro) {
    return;
  }
  
  if (librosEnEdicionId === null) {
    await insertarLibros(libro);
  } else {
    await actualizarLibros(librosEnEdicionId, libro);
  }
}

async function actualizarLibros(id, libro) {
  const { data: { user }, error: userError } = await supabaseClient.auth.getUser();

  if (userError || !user) {
    mostrarMensaje("Debes iniciar sesión para editar un libro.", "error");
    return;
  }

  botonGuardar.disabled = true;
  mostrarMensaje("Actualizando libro...");

  const { error } = await supabaseClient
    .from("libros_existentes")
    .update(libro)
    .eq("id", id);

  botonGuardar.disabled = false;
  
  if (error) {
    console.error("error UPDATE:", error);
    mostrarMensaje("No se pudo actualizar: " + error.message, "error");
    return;
  }

  restablecerFormulario();
  const recargado = await obtenerLibros();
  if (recargado) {
    mostrarMensaje("Libro actualizado correctamente.");
  }
  campoNombre_libro.focus();
}

async function eliminarLibros(id, nombre, boton) {
  const { data: { user }, error: userError } = await supabaseClient.auth.getUser();

  if (userError || !user) {
    mostrarMensaje("Debes iniciar sesión para eliminar un libro.", "error");
    return;
  }

  const confirmar = window.confirm("¿Eliminar " + nombre + " ?");
  if (!confirmar) {
    return;
  }

  boton.disabled = true;
  mostrarMensaje("Eliminando..");

  const { error } = await supabaseClient
    .from("libros_existentes")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("Error DELETE: ", error);
    boton.disabled = false;
    mostrarMensaje(
      "No se pudo eliminar el libro: " + error.message,
      "error",
    );
    return;
  }

  await obtenerLibros();
  mostrarMensaje("Libro eliminado correctamente.");
}

formulario.addEventListener("submit", procesarFormulario);
botonRecargar.addEventListener("click", obtenerLibros);
inputBuscar?.addEventListener("input", buscarLibros);

botonCancelar.addEventListener("click", function () {
  restablecerFormulario();
  mostrarMensaje("Modo edicion cancelado.");
  campoNombre_libro.focus();
});

cuerpoTabla.addEventListener("click", function (e) {
  const boton = e.target.closest("button[data-accion]");

  if (!boton || !cuerpoTabla.contains(boton)) {
    return;
  }

  const id = Number(boton.dataset.id);
  const libro = librosActuales.find(function (element) {
    return Number(element.id) === id;
  });

  if (!Number.isInteger(id) || !libro) {
    mostrarMensaje("El producto no tiene un id valido.", "error");
    return;
  }

  if (boton.dataset.accion === "editar") {
    iniciarEdicion(libro);
    return;
  }

  if (boton.dataset.accion === "eliminar") {
    eliminarLibros(id, libro.nombre_libro || "ese producto", boton);
  }
});

