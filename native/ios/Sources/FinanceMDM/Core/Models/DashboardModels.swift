import Foundation

struct DashboardIncomeExpensePoint: Decodable, Equatable, Identifiable {
    let label: String
    let ingresos: Double
    let gastos: Double

    var id: String { label }

    private enum CodingKeys: String, CodingKey {
        case label, fecha, ingresos, gastos
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        label = try container.decodeIfPresent(String.self, forKey: .label)
            ?? container.decodeIfPresent(String.self, forKey: .fecha)
            ?? "—"
        ingresos = container.decodeLenientDouble(forKey: .ingresos) ?? 0
        gastos = container.decodeLenientDouble(forKey: .gastos) ?? 0
    }
}

struct DashboardIncomeExpenseResponse: Decodable, Equatable {
    let ingresos: Double
    let gastos: Double
    let serie: [DashboardIncomeExpensePoint]

    private enum CodingKeys: String, CodingKey {
        case ingresos, gastos, serie, items
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        ingresos = container.decodeLenientDouble(forKey: .ingresos) ?? 0
        gastos = container.decodeLenientDouble(forKey: .gastos) ?? 0
        serie = try container.decodeIfPresent([DashboardIncomeExpensePoint].self, forKey: .serie)
            ?? container.decodeIfPresent([DashboardIncomeExpensePoint].self, forKey: .items)
            ?? []
    }
}

struct DashboardProductMetric: Decodable, Equatable, Identifiable {
    let id: String
    let nombre: String
    let cantidad: Double
    let total: Double

    private enum CodingKeys: String, CodingKey {
        case id, productoId, nombre, producto, cantidad, total
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        id = try container.decodeIfPresent(String.self, forKey: .id)
            ?? container.decodeIfPresent(String.self, forKey: .productoId)
            ?? UUID().uuidString
        nombre = try container.decodeIfPresent(String.self, forKey: .nombre)
            ?? container.decodeIfPresent(String.self, forKey: .producto)
            ?? "Producto"
        cantidad = container.decodeLenientDouble(forKey: .cantidad) ?? 0
        total = container.decodeLenientDouble(forKey: .total) ?? 0
    }
}

struct DashboardStockSlice: Decodable, Equatable, Identifiable {
    let categoria: String
    let cantidad: Double

    var id: String { categoria }

    private enum CodingKeys: String, CodingKey {
        case categoria, estado, cantidad, total
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        categoria = try container.decodeIfPresent(String.self, forKey: .categoria)
            ?? container.decodeIfPresent(String.self, forKey: .estado)
            ?? "Sin clasificar"
        cantidad = container.decodeLenientDouble(forKey: .cantidad)
            ?? container.decodeLenientDouble(forKey: .total)
            ?? 0
    }
}

struct DashboardTransfer: Decodable, Equatable, Identifiable {
    let id: String
    let descripcion: String
    let monto: Double
    let estado: String

    private enum CodingKeys: String, CodingKey {
        case id, transferenciaId, descripcion, motivo, monto, montoOrigen, estado
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        id = try container.decodeIfPresent(String.self, forKey: .id)
            ?? container.decodeIfPresent(String.self, forKey: .transferenciaId)
            ?? UUID().uuidString
        descripcion = try container.decodeIfPresent(String.self, forKey: .descripcion)
            ?? container.decodeIfPresent(String.self, forKey: .motivo)
            ?? "Transferencia"
        monto = container.decodeLenientDouble(forKey: .monto)
            ?? container.decodeLenientDouble(forKey: .montoOrigen)
            ?? 0
        estado = try container.decodeIfPresent(String.self, forKey: .estado) ?? "Completada"
    }
}

struct DashboardLowStockItem: Decodable, Equatable, Identifiable {
    let id: String
    let nombre: String
    let stock: Double
    let minimo: Double

    private enum CodingKeys: String, CodingKey {
        case id, productoId, nombre, producto, stock, minimo, stockMinimo
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        id = try container.decodeIfPresent(String.self, forKey: .id)
            ?? container.decodeIfPresent(String.self, forKey: .productoId)
            ?? UUID().uuidString
        nombre = try container.decodeIfPresent(String.self, forKey: .nombre)
            ?? container.decodeIfPresent(String.self, forKey: .producto)
            ?? "Producto"
        stock = container.decodeLenientDouble(forKey: .stock) ?? 0
        minimo = container.decodeLenientDouble(forKey: .minimo)
            ?? container.decodeLenientDouble(forKey: .stockMinimo)
            ?? 0
    }
}

struct DashboardValueResponse: Decodable, Equatable {
    let value: Double

    private enum CodingKeys: String, CodingKey {
        case value, total, promedio, ventas
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        value = container.decodeLenientDouble(forKey: .value)
            ?? container.decodeLenientDouble(forKey: .total)
            ?? container.decodeLenientDouble(forKey: .promedio)
            ?? container.decodeLenientDouble(forKey: .ventas)
            ?? 0
    }
}

struct DashboardListResponse<Item: Decodable & Equatable>: Decodable, Equatable {
    let items: [Item]
}

struct DashboardData: Equatable {
    let incomeExpense: DashboardIncomeExpenseResponse
    let topProducts: [DashboardProductMetric]
    let stockDistribution: [DashboardStockSlice]
    let transfers: [DashboardTransfer]
    let lowStock: [DashboardLowStockItem]
    let todaySales: Double
    let dailyAverage: Double
    let inventoryValue: Double
}
