import Foundation

extension JSONDecoder {
    /// Decodificador del API: fechas ISO 8601 (con o sin fracciones de segundo).
    static var tcp: JSONDecoder {
        let decoder = JSONDecoder()
        decoder.dateDecodingStrategy = .custom { decoder in
            let container = try decoder.singleValueContainer()
            let string = try container.decode(String.self)
            if let date = TCPDateParser.date(from: string) {
                return date
            }
            throw DecodingError.dataCorruptedError(
                in: container,
                debugDescription: "Fecha inválida: \(string)"
            )
        }
        return decoder
    }
}

extension JSONEncoder {
    static var tcp: JSONEncoder {
        let encoder = JSONEncoder()
        encoder.dateEncodingStrategy = .custom { date, encoder in
            var container = encoder.singleValueContainer()
            try container.encode(ISO8601DateFormatter.tcp.string(from: date))
        }
        return encoder
    }
}

enum TCPDateParser {
    static func date(from string: String) -> Date? {
        if let date = ISO8601DateFormatter.tcp.date(from: string) {
            return date
        }
        return ISO8601DateFormatter.tcpNoFractional.date(from: string)
    }
}

extension ISO8601DateFormatter {
    static var tcp: ISO8601DateFormatter {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        return formatter
    }

    static var tcpNoFractional: ISO8601DateFormatter {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime]
        return formatter
    }
}
