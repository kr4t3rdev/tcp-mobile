import SwiftUI

/// Pestaña Acciones: operaciones del día a día (ventas, compras, empleados…).
struct AccionesView: View {
    private let items: [ModuleMenuItem] = [
        ModuleMenuItem(
            key: "ventas",
            title: "Ventas",
            description: "Listar, crear, editar y anular ventas",
            systemImage: "cart.fill"
        ),
        ModuleMenuItem(
            key: "clientes",
            title: "Clientes",
            description: "Crear, editar y eliminar clientes",
            systemImage: "person.2.fill"
        ),
        ModuleMenuItem(
            key: "facturacion",
            title: "Facturación",
            description: "Facturas: consultar y gestionar",
            systemImage: "doc.text.fill"
        ),
        ModuleMenuItem(
            key: "ofertas",
            title: "Ofertas",
            description: "Ofertas a clientes y su estado",
            systemImage: "tag.fill"
        ),
        ModuleMenuItem(
            key: "compras",
            title: "Compras de productos",
            description: "Órdenes de compra a proveedores",
            systemImage: "basket.fill"
        ),
        ModuleMenuItem(
            key: "transferencias",
            title: "Transferencias",
            description: "Movimientos entre ubicaciones",
            systemImage: "arrow.left.arrow.right"
        ),
        ModuleMenuItem(
            key: "mermas",
            title: "Mermas",
            description: "Registro de mermas de inventario",
            systemImage: "trash.fill"
        ),
        ModuleMenuItem(
            key: "servicios",
            title: "Servicios",
            description: "Catálogo de servicios",
            systemImage: "wrench.fill"
        ),
        ModuleMenuItem(
            key: "contratos",
            title: "Contratos",
            description: "Contratos con clientes y proveedores",
            systemImage: "doc.badge.gearshape.fill"
        ),
        ModuleMenuItem(
            key: "produccion",
            title: "Producción",
            description: "Órdenes de producción y su estado",
            systemImage: "gearshape.2.fill"
        ),
        ModuleMenuItem(
            key: "reparaciones",
            title: "Reparaciones",
            description: "Órdenes de reparación",
            systemImage: "hammer.fill"
        ),
        ModuleMenuItem(
            key: "empleados",
            title: "Empleados",
            description: "Asistencia, vacaciones y nómina",
            systemImage: "person.3.fill"
        ),
        ModuleMenuItem(
            key: "gastos",
            title: "Gastos",
            description: "Gastos y conceptos de gasto",
            systemImage: "creditcard.fill"
        ),
    ]

    var body: some View {
        NavigationStack {
            ModuleMenuView(title: "Acciones", items: items) { item in
                switch item.key {
                case "ventas":
                    AnyView(SalesView())
                case "clientes":
                    AnyView(ClientsView())
                case "facturacion":
                    AnyView(FacturasView())
                case "ofertas":
                    AnyView(OfertasView())
                case "compras":
                    AnyView(ComprasView())
                case "transferencias":
                    AnyView(TransferenciasView())
                case "mermas":
                    AnyView(MermasView())
                case "servicios":
                    AnyView(ServiciosView())
                case "contratos":
                    AnyView(ContratosView())
                case "produccion":
                    AnyView(ProduccionView())
                case "reparaciones":
                    AnyView(ReparacionesView())
                case "empleados":
                    AnyView(EmpleadosView())
                case "gastos":
                    AnyView(GastosView())
                default:
                    AnyView(ModulePlaceholderView(
                        title: item.title,
                        description: item.description,
                        systemImage: item.systemImage
                    ))
                }
            }
        }
    }
}
