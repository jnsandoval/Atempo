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
      imagen: "img/imagen4.png",
      textoAlternativo: "Caja con 6 brownies artesanales de chocolate"
    },
    {
      id: "PRD-002",
      emprendimientoId: "EM-001",
      nombre: "Caja de galletas",
      precioCentavos: 1500,
      anticipoMinimoCentavos: 700,
      imagen: "img/imagen5.png",
      textoAlternativo: "Caja surtida de galletas horneadas con chispas de chocolate"
    },
    {
      id: "PRD-003",
      emprendimientoId: "EM-001",
      nombre: "Torta de zanahoria",
      precioCentavos: 1800,
      imagen: "img/imagen6.png",
      textoAlternativo: "Torta artesanal de zanahoria con cobertura de queso crema"
    },
    {
      id: "PRD-004",
      emprendimientoId: "EM-001",
      nombre: "Caja de alfajores",
      precioCentavos: 1100,
      imagen: "img/imagen7.png",
      textoAlternativo: "Caja de alfajores rellenos de manjar con azúcar impalpable"
    }
  ]
};
