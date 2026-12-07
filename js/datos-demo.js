const contrasenaDemo = "AtempoDemo2026";

const datosDemo = {
  cuentas: [
    {
      id: "CLI-001",
      nombre: "Juan Pérez",
      correo: "cliente@atempo.test",
      contrasena: contrasenaDemo,
      rol: "cliente",
      emprendimientoId: null
    },
    {
      id: "PRO-001",
      nombre: "Ana López",
      correo: "propietario@atempo.test",
      contrasena: contrasenaDemo,
      rol: "propietario",
      emprendimientoId: "EM-001"
    },
    {
      id: "EMP-001",
      nombre: "Carlos Ruiz",
      correo: "empleado@atempo.test",
      contrasena: "AtempoDemo2026",
      rol: "empleado",
      emprendimientoId: "EM-001"
    }
  ],

  emprendimientos: [
    {
      id: "EM-001",
      nombre: "Dulces ESPE",
      anticipoMinimoCentavos: 1500,
      datosBancarios: {
        banco: "Banco de demostración",
        titular: "Dulces ESPE",
        numeroCuenta: "0000000000"
      }
    }
  ],

  productos: [
    {
      id: "PRD-001",
      emprendimientoId: "EM-001",
      nombre: "Caja de brownies",
      precioCentavos: 1250,
      anticipoMinimoCentavos: 400,
      imagen: "img/brownies.jpg",
      textoAlternativo: "Caja de brownies de chocolate"
    },
    {
      id: "PRD-002",
      emprendimientoId: "EM-001",
      nombre: "Caja de galletas",
      precioCentavos: 1500,
      anticipoMinimoCentavos: 700,
      imagen: "img/galletas.jpg",
      textoAlternativo: "Caja de galletas"
    }
  ]
};