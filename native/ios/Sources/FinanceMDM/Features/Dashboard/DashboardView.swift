import Charts
import SwiftUI

@MainActor
final class DashboardViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case loading
        case loaded(DashboardData)
        case failed(String)

        static func == (lhs: State, rhs: State) -> Bool {
            switch (lhs, rhs) {
            case (.idle, .idle), (.loading, .loading):
                return true
            case (.loaded(let left), .loaded(let right)):
                return left == right
            case (.failed(let left), .failed(let right)):
                return left == right
            default:
                return false
            }
        }
    }

    @Published private(set) var state: State = .idle

    var isLoading: Bool {
        if case .loading = state {
            return true
        }
        return false
    }

    func load(using client: APIClient) async {
        state = .loading

        do {
            state = .loaded(try await DashboardService(client: client).load())
        } catch {
            state = .failed(
                (error as? LocalizedError)?.errorDescription
                    ?? "No se pudo cargar el dashboard."
            )
        }
    }
}

struct DashboardView: View {
    @EnvironmentObject private var session: SessionManager
    @StateObject private var viewModel = DashboardViewModel()

    var body: some View {
        NavigationStack {
            content
                .navigationTitle("Panel")
                .toolbar {
                    ToolbarItem(placement: .primaryAction) {
                        ThemeToggleButton()
                    }

                    ToolbarItem(placement: .primaryAction) {
                        Button {
                            Task { await viewModel.load(using: session.client) }
                        } label: {
                            Label("Actualizar", systemImage: "arrow.clockwise")
                        }
                        .disabled(viewModel.isLoading)
                    }
                }
                .task {
                    await viewModel.load(using: session.client)
                }
        }
    }

    @ViewBuilder
    private var content: some View {
        switch viewModel.state {
        case .idle, .loading:
            LoadingView(message: "Cargando dashboard…")
        case .failed(let message):
            ErrorStateView(message: message) {
                Task { await viewModel.load(using: session.client) }
            }
        case .loaded(let dashboard):
            ScrollView {
                LazyVStack(alignment: .leading, spacing: 16) {
                    incomeExpenseSection(dashboard.incomeExpense)
                    valueCardsSection(dashboard)
                    topProductsSection(dashboard.topProducts)
                    stockDistributionSection(dashboard.stockDistribution)
                    transfersSection(dashboard.transfers)
                    lowStockSection(dashboard.lowStock)
                }
                .padding(.horizontal, 16)
                .padding(.vertical, 12)
            }
            .scrollIndicators(.hidden)
            .refreshable {
                await viewModel.load(using: session.client)
            }
        }
    }

    private func incomeExpenseSection(
        _ data: DashboardIncomeExpenseResponse
    ) -> some View {
        DashboardChartCard(
            title: "Ingresos vs Gastos",
            subtitle: "Total de ingresos: (currency(data.ingresos))",
            systemImage: "chart.bar.xaxis",
            tint: .blue
        ) {
            Chart {
                BarMark(
                    x: .value("Tipo", "Ingresos"),
                    y: .value("Monto", data.ingresos)
                )
                .foregroundStyle(Color.green.gradient)

                BarMark(
                    x: .value("Tipo", "Gastos"),
                    y: .value("Monto", data.gastos)
                )
                .foregroundStyle(Color.red.gradient)
            }
            .chartYAxis {
                AxisMarks { _ in
                    AxisGridLine(stroke: StrokeStyle(lineWidth: 0.5))
                        .foregroundStyle(.secondary.opacity(0.2))
                    AxisValueLabel()
                }
            }
            .chartLegend(.hidden)
            .frame(height: 180)
        }
    }

    private func valueCardsSection(_ dashboard: DashboardData) -> some View {
        LazyVGrid(
            columns: [
                GridItem(.flexible(), spacing: 12),
                GridItem(.flexible(), spacing: 12)
            ],
            spacing: 12
        ) {
            DashboardValueCard(
                title: "Ventas Hoy",
                value: currency(dashboard.todaySales),
                systemImage: "cart.fill",
                tint: .green
            )
            DashboardValueCard(
                title: "Promedio Diario",
                value: currency(dashboard.dailyAverage),
                systemImage: "chart.line.uptrend.xyaxis",
                tint: .indigo
            )
            DashboardValueCard(
                title: "Valor de Inventario",
                value: currency(dashboard.inventoryValue),
                systemImage: "shippingbox.fill",
                tint: .purple
            )
        }
    }

    @ViewBuilder
    private func topProductsSection(
        _ products: [DashboardProductMetric]
    ) -> some View {
        DashboardChartCard(
            title: "Productos más vendidos",
            subtitle: "Unidades vendidas por producto",
            systemImage: "chart.bar.fill",
            tint: .orange
        ) {
            if products.isEmpty {
                DashboardEmptyChart(message: "Sin productos vendidos en el período.")
            } else {
                Chart(products.prefix(6)) { product in
                    BarMark(
                        x: .value("Unidades", product.cantidad),
                        y: .value("Producto", product.nombre)
                    )
                    .foregroundStyle(Color.orange.gradient)
                    .clipShape(RoundedRectangle(cornerRadius: 5))
                }
                .chartXAxis(.hidden)
                .chartLegend(.hidden)
                .frame(height: 190)
            }
        }
    }

    @ViewBuilder
    private func stockDistributionSection(
        _ distribution: [DashboardStockSlice]
    ) -> some View {
        DashboardChartCard(
            title: "Distribución por Stock",
            subtitle: "Existencias agrupadas por estado",
            systemImage: "chart.pie.fill",
            tint: .teal
        ) {
            if distribution.isEmpty {
                DashboardEmptyChart(message: "Sin distribución de stock disponible.")
            } else {
                Chart(distribution) { item in
                    SectorMark(
                        angle: .value("Cantidad", item.cantidad),
                        innerRadius: .ratio(0.58),
                        angularInset: 2
                    )
                    .foregroundStyle(by: .value("Estado", item.categoria))
                    .cornerRadius(5)
                }
                .chartLegend(position: .bottom, spacing: 12)
                .frame(height: 210)
            }
        }
    }

    @ViewBuilder
    private func transfersSection(
        _ transfers: [DashboardTransfer]
    ) -> some View {
        DashboardListCard(
            title: "Transferencias",
            subtitle: "Movimientos de inventario entre ubicaciones",
            systemImage: "arrow.left.arrow.right",
            tint: .cyan
        ) {
            if transfers.isEmpty {
                DashboardEmptyChart(message: "Sin transferencias registradas.")
            } else {
                ForEach(transfers.prefix(5)) { transfer in
                    HStack(spacing: 10) {
                        Image(systemName: "arrow.up.right.circle.fill")
                            .foregroundStyle(.cyan)

                        VStack(alignment: .leading, spacing: 2) {
                            Text(transfer.descripcion)
                                .font(.subheadline.weight(.semibold))
                                .lineLimit(1)
                            Text(transfer.estado)
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }

                        Spacer()

                        Text(decimal(transfer.monto))
                            .font(.subheadline.weight(.semibold))
                    }
                }
            }
        }
    }

    @ViewBuilder
    private func lowStockSection(
        _ products: [DashboardLowStockItem]
    ) -> some View {
        DashboardListCard(
            title: "Productos con stock bajo",
            subtitle: "Requieren reposición",
            systemImage: "exclamationmark.triangle.fill",
            tint: .red
        ) {
            if products.isEmpty {
                DashboardEmptyChart(message: "No hay productos con stock bajo.")
            } else {
                ForEach(products.prefix(6)) { product in
                    HStack(spacing: 10) {
                        Image(systemName: "shippingbox")
                            .foregroundStyle(.red)

                        Text(product.nombre)
                            .font(.subheadline.weight(.semibold))
                            .lineLimit(1)

                        Spacer()

                        Text("(decimal(product.stock)) / (decimal(product.minimo))")
                            .font(.subheadline.weight(.semibold))
                            .foregroundStyle(.red)
                    }
                }
            }
        }
    }

    private func currency(_ value: Double) -> String {
        Formatters.currency.string(from: NSNumber(value: value)) ?? "—"
    }

    private func decimal(_ value: Double) -> String {
        Formatters.decimal.string(from: NSNumber(value: value)) ?? "—"
    }
}

struct DashboardChartCard<Content: View>: View {
    let title: String
    let subtitle: String
    let systemImage: String
    let tint: Color
    @ViewBuilder let content: () -> Content

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            Label {
                VStack(alignment: .leading, spacing: 2) {
                    Text(title)
                        .font(.headline)
                    Text(subtitle)
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
            } icon: {
                Image(systemName: systemImage)
                    .foregroundStyle(tint)
            }

            content()
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(18)
        .background(.thinMaterial, in: RoundedRectangle(cornerRadius: 20, style: .continuous))
    }
}

struct DashboardListCard<Content: View>: View {
    let title: String
    let subtitle: String
    let systemImage: String
    let tint: Color
    @ViewBuilder let content: () -> Content

    var body: some View {
        DashboardChartCard(
            title: title,
            subtitle: subtitle,
            systemImage: systemImage,
            tint: tint,
            content: content
        )
    }
}

struct DashboardValueCard: View {
    let title: String
    let value: String
    let systemImage: String
    let tint: Color

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Image(systemName: systemImage)
                .font(.headline)
                .foregroundStyle(tint)
                .frame(width: 36, height: 36)
                .background(tint.opacity(0.12), in: Circle())

            Text(title)
                .font(.subheadline.weight(.semibold))
                .foregroundStyle(.secondary)

            Text(value)
                .font(.title3.weight(.bold))
                .minimumScaleFactor(0.7)
                .lineLimit(1)
        }
        .frame(maxWidth: .infinity, minHeight: 122, alignment: .leading)
        .padding(16)
        .background(.thinMaterial, in: RoundedRectangle(cornerRadius: 20, style: .continuous))
        .overlay {
            RoundedRectangle(cornerRadius: 20, style: .continuous)
                .strokeBorder(tint.opacity(0.16), lineWidth: 1)
        }
        .accessibilityElement(children: .combine)
        .accessibilityLabel("(title): (value)")
    }
}

struct DashboardEmptyChart: View {
    let message: String

    var body: some View {
        ContentUnavailableView(
            "Sin datos",
            systemImage: "chart.bar.xaxis",
            description: Text(message)
        )
        .frame(maxWidth: .infinity)
        .frame(height: 150)
    }
}

struct ThemeToggleButton: View {
    @AppStorage(AppTheme.storageKey) private var themeRawValue = AppTheme.sistema.rawValue
    @Environment(\.colorScheme) private var systemScheme

    private var isDark: Bool {
        let theme = AppTheme(rawValue: themeRawValue) ?? .sistema
        switch theme {
        case .claro: return false
        case .oscuro: return true
        case .sistema: return systemScheme == .dark
        }
    }

    var body: some View {
        Button {
            themeRawValue = isDark ? AppTheme.claro.rawValue : AppTheme.oscuro.rawValue
        } label: {
            Label(
                isDark ? "Modo claro" : "Modo oscuro",
                systemImage: isDark ? "sun.max.fill" : "moon.fill"
            )
        }
        .accessibilityLabel(isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro")
    }
}
