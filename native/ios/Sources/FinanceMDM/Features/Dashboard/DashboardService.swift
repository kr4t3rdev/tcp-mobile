import Foundation

@MainActor
final class DashboardService {
    private let client: APIClient

    init(client: APIClient) {
        self.client = client
    }

    func load() async throws -> DashboardData {
        async let incomeExpense: DashboardIncomeExpenseResponse = client.request(
            Endpoint(path: "/dashboard/income-expenses")
        )
        async let topProducts: DashboardListResponse<DashboardProductMetric> = client.request(
            Endpoint(path: "/dashboard/top-products")
        )
        async let stockDistribution: DashboardListResponse<DashboardStockSlice> = client.request(
            Endpoint(path: "/dashboard/stock-distribution")
        )
        async let transfers: DashboardListResponse<DashboardTransfer> = client.request(
            Endpoint(path: "/dashboard/transfers")
        )
        async let lowStock: DashboardListResponse<DashboardLowStockItem> = client.request(
            Endpoint(path: "/dashboard/low-stock")
        )
        async let todaySales: DashboardValueResponse = client.request(
            Endpoint(path: "/dashboard/today-sales")
        )
        async let dailyAverage: DashboardValueResponse = client.request(
            Endpoint(path: "/dashboard/daily-average")
        )
        async let inventoryValue: DashboardValueResponse = client.request(
            Endpoint(path: "/dashboard/inventory-value")
        )

        let values = try await (
            incomeExpense,
            topProducts,
            stockDistribution,
            transfers,
            lowStock,
            todaySales,
            dailyAverage,
            inventoryValue
        )

        return DashboardData(
            incomeExpense: values.0,
            topProducts: values.1.items,
            stockDistribution: values.2.items,
            transfers: values.3.items,
            lowStock: values.4.items,
            todaySales: values.5.value,
            dailyAverage: values.6.value,
            inventoryValue: values.7.value
        )
    }
}
