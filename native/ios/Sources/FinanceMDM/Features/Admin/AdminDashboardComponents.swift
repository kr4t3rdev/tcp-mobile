import Charts
import SwiftUI

struct AdminDashboardMetric: Identifiable {
    let id = UUID()
    let title: String
    let value: String
    let caption: String
    let systemImage: String
    let tint: Color
}

struct AdminDashboardRoleData: Identifiable {
    let id: String
    let title: String
    let value: Double
}

struct AdminDashboardLicenseData: Identifiable {
    let id: String
    let title: String
    let value: Double
    let tint: Color
}

/// Entrada sutil y reutilizable para tarjetas y gráficos del dashboard.
struct AdminDashboardReveal: ViewModifier {
    let delay: Double

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var isVisible = false

    func body(content: Content) -> some View {
        content
            .opacity(isVisible ? 1 : 0)
            .offset(y: isVisible || reduceMotion ? 0 : 12)
            .scaleEffect(isVisible || reduceMotion ? 1 : 0.98)
            .onAppear {
                withAnimation(
                    reduceMotion
                        ? nil
                        : .easeOut(duration: 0.42).delay(delay)
                ) {
                    isVisible = true
                }
            }
    }
}

extension View {
    func adminDashboardReveal(delay: Double = 0) -> some View {
        modifier(AdminDashboardReveal(delay: delay))
    }
}

struct AdminMetricCard: View {
    let metric: AdminDashboardMetric

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Image(systemName: metric.systemImage)
                    .font(.headline)
                    .foregroundStyle(metric.tint)
                    .frame(width: 34, height: 34)
                    .background(metric.tint.opacity(0.12), in: Circle())

                Spacer()

                Image(systemName: "chevron.right")
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(.tertiary)
            }

            Text(metric.value)
                .font(.title2.weight(.bold))
                .contentTransition(.numericText())

            VStack(alignment: .leading, spacing: 2) {
                Text(metric.title)
                    .font(.subheadline.weight(.semibold))
                Text(metric.caption)
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .lineLimit(1)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(16)
        .background(.thinMaterial, in: RoundedRectangle(cornerRadius: 20, style: .continuous))
        .overlay {
            RoundedRectangle(cornerRadius: 20, style: .continuous)
                .strokeBorder(metric.tint.opacity(0.12), lineWidth: 1)
        }
    }
}

struct AdminChartCard<ChartContent: View>: View {
    let title: String
    let subtitle: String
    let systemImage: String
    let tint: Color
    @ViewBuilder let chartContent: () -> ChartContent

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

            chartContent()
                .frame(height: 190)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(18)
        .background(.thinMaterial, in: RoundedRectangle(cornerRadius: 20, style: .continuous))
    }
}

struct AdminLicenseGaugeCard: View {
    let active: Double
    let total: Double
    let expiringSoon: Double

    private var progress: Double {
        guard total > 0 else { return 0 }
        return min(max(active / total, 0), 1)
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            Label {
                VStack(alignment: .leading, spacing: 2) {
                    Text("Uso de licencias")
                        .font(.headline)
                    Text("Capacidad contratada frente a licencias activas")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
            } icon: {
                Image(systemName: "gauge.with.dots.needle.67percent")
                    .foregroundStyle(.green)
            }

            HStack(spacing: 20) {
                Gauge(value: progress, in: 0...1) {
                    EmptyView()
                } currentValueLabel: {
                    Text("\(Int(active))")
                        .font(.title3.weight(.bold))
                } minimumValueLabel: {
                    Text("0")
                } maximumValueLabel: {
                    Text("\(Int(total))")
                }
                .gaugeStyle(.accessoryCircular)
                .tint(.green)
                .frame(width: 100, height: 100)

                VStack(alignment: .leading, spacing: 8) {
                    AdminStatusLine(
                        title: "Activas",
                        value: "\(Int(active))",
                        tint: .green
                    )
                    AdminStatusLine(
                        title: "Por vencer",
                        value: "\(Int(expiringSoon))",
                        tint: expiringSoon > 0 ? .orange : .secondary
                    )
                    AdminStatusLine(
                        title: "Disponibles",
                        value: "\(max(Int(total - active), 0))",
                        tint: .blue
                    )
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(18)
        .background(.thinMaterial, in: RoundedRectangle(cornerRadius: 20, style: .continuous))
    }
}

struct AdminStatusLine: View {
    let title: String
    let value: String
    let tint: Color

    var body: some View {
        HStack(spacing: 8) {
            Circle()
                .fill(tint)
                .frame(width: 7, height: 7)
            Text(title)
                .font(.subheadline)
                .foregroundStyle(.secondary)
            Spacer()
            Text(value)
                .font(.subheadline.weight(.semibold))
        }
    }
}

struct AdminLicenseStatsBarChart: View {
    let data: [AdminDashboardLicenseData]

    var body: some View {
        Chart(data) { item in
            BarMark(
                x: .value("Estado", item.title),
                y: .value("Licencias", item.value)
            )
            .foregroundStyle(item.tint.gradient)
            .clipShape(RoundedRectangle(cornerRadius: 6))
            .annotation(position: .top) {
                Text("\(Int(item.value))")
                    .font(.caption2.weight(.semibold))
                    .foregroundStyle(.secondary)
            }
        }
        .chartYAxis {
            AxisMarks { _ in
                AxisGridLine(stroke: StrokeStyle(lineWidth: 0.5))
                    .foregroundStyle(.secondary.opacity(0.2))
                AxisValueLabel()
            }
        }
        .chartXAxis {
            AxisMarks { _ in
                AxisValueLabel()
            }
        }
        .chartLegend(.hidden)
        .accessibilityLabel("Licencias por estado")
    }
}

struct AdminRoleBarChart: View {
    let data: [AdminDashboardRoleData]

    var body: some View {
        Chart(data) { item in
            BarMark(
                x: .value("Usuarios", item.value),
                y: .value("Rol", item.title)
            )
            .foregroundStyle(Color.accentColor.gradient)
            .clipShape(RoundedRectangle(cornerRadius: 5))
        }
        .chartXAxis(.hidden)
        .chartYAxis {
            AxisMarks { value in
                AxisValueLabel()
                AxisGridLine(stroke: StrokeStyle(lineWidth: 0.5))
                    .foregroundStyle(.secondary.opacity(0.2))
            }
        }
        .chartLegend(.hidden)
        .accessibilityLabel("Usuarios por rol")
    }
}

struct AdminLicenseDonutChart: View {
    let data: [AdminDashboardLicenseData]

    var body: some View {
        Chart(data) { item in
            SectorMark(
                angle: .value("Licencias", item.value),
                innerRadius: .ratio(0.62),
                angularInset: 2
            )
            .foregroundStyle(item.tint)
            .cornerRadius(5)
        }
        .chartLegend(position: .bottom, spacing: 14)
        .frame(maxWidth: .infinity)
        .accessibilityLabel("Distribución de licencias")
    }
}
