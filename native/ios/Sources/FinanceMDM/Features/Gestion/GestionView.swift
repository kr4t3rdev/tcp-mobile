import SwiftUI

/// Pestaña Gestión: catálogo, stock y maestros del negocio.
struct GestionView: View {
    private let items: [ModuleMenuItem] = [
        ModuleMenuItem(
            key: "productos",
            title: "Productos",
            description: "Catálogo, búsqueda y existencias por ubicación",
            systemImage: "shippingbox.fill"
        ),
        ModuleMenuItem(
            key: "stock-masivo",
            title: "Stock masivo",
            description: "Consulta masiva de existencias",
            systemImage: "tray.full.fill"
        ),
        ModuleMenuItem(
            key: "categorias",
            title: "Categorías",
            description: "Categorías de productos",
            systemImage: "tag.fill"
        ),
        ModuleMenuItem(
            key: "unidades",
            title: "Unidades",
            description: "Unidades de medida",
            systemImage: "ruler.fill"
        ),
        ModuleMenuItem(
            key: "almacenes",
            title: "Almacenes",
            description: "Crear, editar y eliminar almacenes",
            systemImage: "building.2.fill"
        ),
        ModuleMenuItem(
            key: "proveedores",
            title: "Proveedores",
            description: "Crear, editar y eliminar proveedores",
            systemImage: "truck.box.fill"
        ),
        ModuleMenuItem(
            key: "puntos-venta",
            title: "Puntos de venta",
            description: "Puntos de venta del negocio",
            systemImage: "storefront.fill"
        ),
        ModuleMenuItem(
            key: "listas-precios",
            title: "Listas de precio",
            description: "Listados de precios por producto",
            systemImage: "list.bullet.rectangle.fill"
        ),
    ]

    var body: some View {
        NavigationStack {
            ModuleMenuView(title: "Gestión", items: items) { item in
                switch item.key {
                case "productos":
                    AnyView(ProductsView())
                case "proveedores":
                    AnyView(ProvidersView())
                case "almacenes":
                    AnyView(WarehousesView())
                case "unidades":
                    AnyView(UnitsView())
                case "stock-masivo":
                    AnyView(StockMasivoView())
                case "categorias":
                    AnyView(CategoriasView())
                case "puntos-venta":
                    AnyView(PuntosVentaView())
                case "listas-precios":
                    AnyView(ListasPreciosView())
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
