import { describe, expect, it } from "vitest";
import { formatChatDayLabel, formatChatTime } from "@/lib/date-utils";

const agora = new Date(2026, 11, 15, 12, 0, 0);

describe("apresentação da conversa de atendimento", () => {
  it("identifica as mensagens de hoje sem usar o dia em UTC", () => {
    expect(formatChatDayLabel(new Date(2026, 11, 15, 8, 30), agora)).toBe("Hoje");
  });

  it("identifica as mensagens de ontem", () => {
    expect(formatChatDayLabel(new Date(2026, 11, 14, 23, 50), agora)).toBe("Ontem");
  });

  it("mostra a data completa para dias anteriores", () => {
    expect(formatChatDayLabel(new Date(2026, 11, 10, 9, 0), agora)).toBe("10/12/2026");
  });

  it("mostra somente a hora dentro de cada mensagem", () => {
    expect(formatChatTime(new Date(2026, 11, 15, 8, 5))).toBe("08:05");
  });
});
