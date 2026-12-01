
const SUPABASE_URL = "https://jcoemrqwsytiackpmjyr.supabase.co";
const SUPABASE_KEY = "sb_publishable_BNQj4x3_s-76gIG80P2qTw_gvm307gi";
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

let misionesData = [];
let vistaActual = "disponibles"; // "disponibles" o "completadas"
let misionSeleccionada = null;

const listaPapeles = document.querySelector("#lista-papeles");
const tabDisponibles = document.querySelector("#tab-disponibles");
const tabCompletadas = document.querySelector("#tab-completadas");
const contadorCompletadas = document.querySelector("#contador-completadas");

const modal = document.querySelector("#mision-modal");
const modalPaper = document.querySelector(".mision-paper");
const selloCompletada = document.querySelector("#sello-completada");
const modalCodigo = document.querySelector("#modal-codigo");
const modalRango = document.querySelector("#modal-rango");
const modalTitle = document.querySelector("#modal-title");
const modalDesc = document.querySelector("#modal-description");
const modalCliente = document.querySelector("#modal-cliente");
const modalRecompensa = document.querySelector("#modal-recompensa");
const btnCompletar = document.querySelector("#btn-completar");

// 1. Cargar misiones desde Supabase
async function cargarMisiones() {
    const { data, error } = await supabaseClient
        .from("misiones")
        .select("*")
        .order("id", { ascending: true });

    if (error) {
        console.error("Error cargando misiones:", error);
        return;
    }

    misionesData = data;
    actualizarContador();
    renderizarTablero();
}

function actualizarContador() {
    const totalHechas = misionesData.filter(m => m.completada === true).length;
    contadorCompletadas.textContent = totalHechas;
}

// 2. Dibujar los pergaminos según la pestaña activa
function renderizarTablero() {
    listaPapeles.innerHTML = "";

    const filtradas = misionesData.filter(m => 
        vistaActual === "disponibles" ? !m.completada : m.completada === true
    );

    if (filtradas.length === 0) {
        listaPapeles.innerHTML = `<p class="mensaje-vacio">${
            vistaActual === "disponibles" 
                ? "No hay encargos pendientes en el tablero." 
                : "Aún no se ha completado ninguna misión."
        }</p>`;
        return;
    }

    filtradas.forEach((mision) => {
        const boton = document.createElement("button");
        boton.classList.add("Papeles-list-item");
        if (mision.completada) boton.classList.add("completada");

        const claseRango = mision.rango.toLowerCase().replace(/\s+/g, "-");

        boton.innerHTML = `
            <span class="rango ${claseRango}">${mision.rango}</span>
            <span class="mision-nombre">${mision.titulo}</span>
            <span class="mision-recompensa">${mision.recompensa}</span>
        `;

        boton.addEventListener("click", () => abrirMision(mision));
        listaPapeles.appendChild(boton);
    });
}

// 3. Abrir modal
function abrirMision(mision) {
    misionSeleccionada = mision;

    modalCodigo.textContent = `ENCARGO Nº 000${mision.codigo}`;
    modalRango.textContent = mision.rango;
    modalTitle.textContent = mision.titulo;
    modalDesc.textContent = mision.descripcion;
    modalCliente.textContent = `Cliente: ${mision.cliente}`;
    modalRecompensa.textContent = `Recompensa: ${mision.recompensa}`;

    // Resetear estados visuales del sello y botón
    modalPaper.classList.remove("vibrar");
    
    if (mision.completada) {
        selloCompletada.classList.add("estampado");
        btnCompletar.style.display = "none"; // Ocultar botón si ya está hecha
    } else {
        selloCompletada.classList.remove("estampado");
        btnCompletar.style.display = "inline-block";
        btnCompletar.disabled = false;
        btnCompletar.textContent = "Completar Misión";
    }

    modal.classList.add("active");
}

// 4. Completar misión con animación + Supabase
async function completarMisionActual() {
    if (!misionSeleccionada || misionSeleccionada.completada) return;

    btnCompletar.disabled = true;
    btnCompletar.textContent = "Sellando...";

    // Disparar animación del sello y vibración del papel
    selloCompletada.classList.add("estampado");
    modalPaper.classList.add("vibrar");

    // Actualizar en Supabase
    const { error } = await supabaseClient
        .from("misiones")
        .update({ completada: true })
        .eq("id", misionSeleccionada.id);

    if (error) {
        console.error("Error al completar la misión:", error);
        alert("Hubo un error al guardar en la base de datos.");
        selloCompletada.classList.remove("estampado");
        btnCompletar.disabled = false;
        btnCompletar.textContent = "Completar Misión";
        return;
    }

    // Actualizar datos locales
    misionSeleccionada.completada = true;
    actualizarContador();
    btnCompletar.style.display = "none";

    // Esperar 1.3 segundos para apreciar el sello, cerrar modal y refrescar tablero
    setTimeout(() => {
        cerrarMision();
        renderizarTablero();
    }, 1300);
}

function cerrarMision() {
    modal.classList.remove("active");
}

// Eventos de pestañas
tabDisponibles.addEventListener("click", () => {
    vistaActual = "disponibles";
    tabDisponibles.classList.add("active");
    tabCompletadas.classList.remove("active");
    renderizarTablero();
});

tabCompletadas.addEventListener("click", () => {
    vistaActual = "completadas";
    tabCompletadas.classList.add("active");
    tabDisponibles.classList.remove("active");
    renderizarTablero();
});

// Eventos del modal
btnCompletar.addEventListener("click", completarMisionActual);
document.querySelector("#btn-cerrar").addEventListener("click", cerrarMision);
modal.addEventListener("click", (e) => {
    if (e.target === modal) cerrarMision();
});

// Arrancar
cargarMisiones();
