import SwiftUI

/// Pestaña Contabilidad: las 7 secciones del módulo contable.
struct ContabilidadView: View {
    private let items: [ModuleMenuItem] = [
        ModuleMenuItem(
            key: "bancos",
            title: "Bancos",
            description: "Cuentas, transferencias, ajustes y comprobantes",
            systemImage: "building.columns.fill"
        ),
        ModuleMenuItem(
            key: "conciliaciones",
            title: "Conciliaciones",
            description: "Ventas, servicios y gastos conciliados",
            systemImage: "checkmark.seal.fill"
        ),
        ModuleMenuItem(
            key: "cxc-cxp",
            title: "Cuentas por cobrar y pagar",
            description: "CxC y CxP con métricas",
            systemImage: "arrow.left.arrow.right.circle.fill"
        ),
        ModuleMenuItem(
            key: "prestamos",
            title: "Préstamos y deudas",
            description: "Préstamos y deudas cash, pagos y comprobantes",
            systemImage: "banknote.fill"
        ),
        ModuleMenuItem(
            key: "anticipos",
            title: "Anticipos",
            description: "Anticipos: crear, ejecutar y revertir",
            systemImage: "calendar.badge.clock"
        ),
        ModuleMenuItem(
            key: "configuracion",
            title: "Configuración",
            description: "Tipos de pago, monedas, tasas FX y auditoría",
            systemImage: "gearshape.fill"
        ),
        ModuleMenuItem(
            key: "reportes",
            title: "Reportes",
            description: "Resumen, movimientos, vencidas, FX e impacto cambiario",
            systemImage: "chart.xyaxis.line"
        ),
    ]

    var body: some View {
        NavigationStack {
            ModuleMenuView(title: "Contabilidad", items: items) { item in
                switch item.key {
                case "bancos":
                    AnyView(BankingView())
                case "conciliaciones":
                    AnyView(ReconciliationView())
                case "cxc-cxp":
                    AnyView(ReceivablesPayablesView())
                case "prestamos":
                    AnyView(LoansDebtsView())
                case "anticipos":
                    AnyView(AdvancesView())
                case "configuracion":
                    AnyView(AccountingConfigurationView())
                case "reportes":
                    AnyView(AccountingReportsView())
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
