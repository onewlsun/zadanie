import crypto from "node:crypto";

export function renderBilingualContract(data) {
  const contractNumber = data.contractNumber?.trim() || "________________";
  const customerName = data.customerName?.trim() || "________________";
  const executorName = data.executorName?.trim() || "________________";
  const subject = data.subject?.trim() || "________________";
  const price = data.price?.trim() || "________________";
  const startDate = data.startDate?.trim() || "________________";
  const endDate = data.endDate?.trim() || "________________";
  const contractDate = data.contractDate?.trim() || new Date().toISOString().slice(0, 10);

  return {
    languageOrder: ["KK", "RU"],
    kk: [
      "ҚАЗАҚША НҰСҚА",
      `КЕЛІСІМ-ШАРТ № ${contractNumber}`,
      `Дата / Күні: ${contractDate}`,
      `1. Тараптар`,
      `Тапсырыс беруші: ${customerName}`,
      `Орындаушы: ${executorName}`,
      "",
      "2. Келісім-шарттың пәні",
      subject,
      "",
      "3. Көлемі және ақы",
      `Келісім-шарт құны: ${price}`,
      `Басталу күні: ${startDate}`,
      `Аяқтау күні: ${endDate}`,
      "",
      "4. Тараптардың қолдары",
      `Тапсырыс беруші: ____________________ / ${customerName}`,
      `Орындаушы: ____________________ / ${executorName}`,
    ].join("\n"),
    ru: [
      "РУССКАЯ ВЕРСИЯ",
      `ДОГОВОР № ${contractNumber}`,
      `Дата: ${contractDate}`,
      `1. Стороны`,
      `Заказчик: ${customerName}`,
      `Исполнитель: ${executorName}`,
      "",
      "2. Предмет договора",
      subject,
      "",
      "3. Объем и стоимость",
      `Стоимость договора: ${price}`,
      `Дата начала: ${startDate}`,
      `Дата окончания: ${endDate}`,
      "",
      "4. Подписи сторон",
      `Заказчик: ____________________ / ${customerName}`,
      `Исполнитель: ____________________ / ${executorName}`,
    ].join("\n"),
  };
}

export class DocumentAutomationService {
  constructor(store, auditService = null) {
    this.store = store;
    this.auditService = auditService;
  }

  async generate(input) {
    if (!input.organizationId) throw Object.assign(new Error("organization_id is required"), { statusCode: 400 });
    if (!input.templateId || !input.data) {
      throw Object.assign(new Error("Template and data are required"), { statusCode: 400 });
    }
    const template = await this.store.findTemplate(input.templateId);
    if (!template) throw Object.assign(new Error("Document template not found"), { statusCode: 404 });
    const missing = template.requiredFields.filter((field) =>
      input.data[field] == null || String(input.data[field]).trim() === "");
    if (missing.length) {
      throw Object.assign(new Error("Required document fields are missing"), {
        statusCode: 400,
        missing,
      });
    }
    const bilingualContent = template.kind === "CONTRACT"
      ? renderBilingualContract(input.data)
      : null;
    const document = {
      id: crypto.randomUUID(),
      organizationId: input.organizationId,
      templateId: input.templateId,
      kind: template.kind,
      contentRef: input.contentRef ?? `generated://document/${crypto.randomUUID()}`,
      status: "DRAFT",
      dataHash: crypto.createHash("sha256").update(JSON.stringify(input.data)).digest("hex"),
      languageOrder: bilingualContent?.languageOrder ?? null,
      bilingualContent,
    };
    await this.store.createDocument(document);
    if (this.auditService) {
      await this.auditService.append({
        organizationId: document.organizationId,
        actorId: input.actorId,
        action: "DOCUMENT_GENERATED",
        entityType: "DOCUMENT",
        entityId: document.id,
        ip: input.ip,
        userAgent: input.userAgent,
      });
    }
    return document;
  }
}
