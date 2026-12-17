import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { jsPDF } from "jspdf";
import { NCALayerClient } from "ncalayer-js-client";
import "./i18n";
import "./styles.css";

const CHAT_ATTACHMENT_MAX_BYTES = 2 * 1024 * 1024;

function getChatAttachmentKind(file) {
  if (file.type.startsWith("image/")) return "IMAGE";
  if (file.type.startsWith("video/")) return "VIDEO";
  return "FILE";
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Не удалось прочитать выбранный файл."));
    reader.readAsDataURL(file);
  });
}

function utf8ToBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return btoa(binary);
}

async function signContractWithEds(record) {
  const client = new NCALayerClient();
  await client.connect(true);
  const payload = [
    record.name,
    record.contractNumber,
    record.bilingualContent.kk,
    record.bilingualContent.ru,
  ].join("\n");
  const signature = await client.basicsSignCMS(
    NCALayerClient.basicsStorageAll,
    utf8ToBase64(payload),
    NCALayerClient.basicsCMSParamsDetached,
    NCALayerClient.basicsSignerSignAny,
    "ru",
  );
  if (!signature) throw new Error("NCALayer не вернул CMS-подпись.");
  return typeof signature === "string" ? signature : signature[0];
}

async function downloadContractPdf(record) {
  if (record.status !== "SIGNED") {
    throw new Error("Сначала подпишите договор демо-подписью.");
  }
  const fontResponse = await fetch("/arial.ttf");
  if (!fontResponse.ok) throw new Error("Не удалось загрузить шрифт PDF.");
  const fontBytes = new Uint8Array(await fontResponse.arrayBuffer());
  let fontBinary = "";
  for (let offset = 0; offset < fontBytes.length; offset += 0x8000) {
    fontBinary += String.fromCharCode(...fontBytes.subarray(offset, offset + 0x8000));
  }

  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  pdf.addFileToVFS("arial.ttf", btoa(fontBinary));
  pdf.addFont("arial.ttf", "Arial", "normal");
  pdf.setFont("Arial", "normal");
  pdf.setFontSize(11);

  const left = 18;
  const maxWidth = 174;
  let y = 18;
  const writeLines = (text) => {
    for (const line of pdf.splitTextToSize(text, maxWidth)) {
      if (y > 278) {
        pdf.addPage();
        y = 18;
      }
      pdf.text(line, left, y);
      y += 6;
    }
  };

  writeLines([
    record.bilingualContent.kk,
    "",
    "ҚОЛ ҚОЮ:",
    `Қол қою түрі: ${record.signatureType === "EDS" ? "ЭЦП / NCALayer" : "Демо-подпись"}`,
    `Қол қойған адам: ${record.signerName}`,
    `Қол қою күні: ${record.signedAt}`,
    `Қол қою хеші: ${record.signatureHash}`,
  ].join("\n"));

  pdf.addPage();
  y = 18;
  writeLines([
    record.bilingualContent.ru,
    "",
    "ПОДПИСЬ:",
    `Тип подписи: ${record.signatureType === "EDS" ? "ЭЦП / NCALayer" : "Демо-подпись"}`,
    `Подписант: ${record.signerName}`,
    `Дата подписи: ${record.signedAt}`,
    `Хэш подписи: ${record.signatureHash}`,
  ].join("\n"));

  const baseName = `dogovor-${record.contractNumber || record.id}`;
  pdf.save(`${baseName}.pdf`);

  if (record.signatureType === "EDS" && record.signatureBlob) {
    const cmsBlob = new Blob([record.signatureBlob], { type: "application/pkcs7-signature" });
    const cmsUrl = URL.createObjectURL(cmsBlob);
    const cmsLink = document.createElement("a");
    cmsLink.href = cmsUrl;
    cmsLink.download = `${baseName}.p7s`;
    document.body.appendChild(cmsLink);
    cmsLink.click();
    cmsLink.remove();
    setTimeout(() => URL.revokeObjectURL(cmsUrl), 1000);
  }
}

function renderContractBilingual(data) {
  const contractNumber = data.contractNumber || "________________";
  const customerName = data.customerName || "________________";
  const executorName = data.executorName || "________________";
  const subject = data.subject || "________________";
  const price = data.price || "________________";
  const startDate = data.startDate || "________________";
  const endDate = data.endDate || "________________";
  const contractDate = data.contractDate || new Date().toISOString().slice(0, 10);

  return {
    kk: [
      "ҚАЗАҚША НҰСҚА",
      `КЕЛІСІМ-ШАРТ № ${contractNumber}`,
      `Дата / Күні: ${contractDate}`,
      "1. Тараптар",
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
      "1. Стороны",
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

function ChatAttachmentPreview({ attachment }) {
  if (attachment.kind === "IMAGE") {
    return <img className="chat-attachment-image" src={attachment.dataUrl} alt={attachment.name} />;
  }
  if (attachment.kind === "VIDEO") {
    return (
      <video className="chat-attachment-video" src={attachment.dataUrl} controls preload="metadata">
        <track kind="captions" />
      </video>
    );
  }
  return (
    <a className="chat-attachment-file" href={attachment.dataUrl} download={attachment.name}>
      <span aria-hidden="true">📎</span>
      <span>{attachment.name}</span>
    </a>
  );
}

const roleSections = {
  SYSTEM_ADMIN: ["organization.settings", "organization.accounts"],
  ORG_ADMIN: ["organization.requisites", "users"],
  GROUP_LEAD: ["assigned.cases", "expert.assignments"],
  EXPERT: ["assigned.sections", "remarks", "chat.project", "chat.support"],
  SIGNER: ["conclusion.verify", "conclusion.sign"],
  APPLICANT: ["own.projects", "remark.answers", "chat.project", "chat.support"],
  AUDITOR: ["allowed.audit.logs"],
  SUPPORT: ["support.inbox", "support.technical"],
};

const roleNames = {
  SYSTEM_ADMIN: "Системный администратор",
  ORG_ADMIN: "Администратор организации",
  GROUP_LEAD: "Руководитель группы",
  EXPERT: "Эксперт",
  SIGNER: "Подписант",
  APPLICANT: "Заказчик",
  AUDITOR: "Аудитор",
  SUPPORT: "Техподдержка",
};

const sectionNames = {
  "organization.settings": "Настройки организации",
  "organization.accounts": "Учётные записи",
  "organization.requisites": "Реквизиты организации",
  users: "Сотрудники",
  "assigned.cases": "Назначенные дела",
  "expert.assignments": "Назначение экспертов",
  "assigned.sections": "Мои разделы",
  remarks: "Замечания",
  "conclusion.verify": "Проверка заключений",
  "conclusion.sign": "Подписание",
  "own.projects": "Мои проекты",
  "remark.answers": "Ответы на замечания",
  "allowed.audit.logs": "Журналы аудита",
  "chat.project": "Чат заказчика и исполнителя",
  "chat.support": "Чат с техподдержкой",
  "support.inbox": "Входящие техподдержки",
  "support.technical": "Технические проблемы",
};

const sectionDescriptions = {
  "organization.settings": "Параметры системы и доступности",
  "organization.accounts": "Управление личными учётными записями",
  "organization.requisites": "Изменение организационных данных",
  users: "Роли и права сотрудников",
  "assigned.cases": "Экспертные дела вашей группы",
  "expert.assignments": "Распределение экспертов по разделам",
  "assigned.sections": "Материалы назначенных разделов",
  remarks: "Просмотр и проверка замечаний",
  "conclusion.verify": "Состав и реквизиты итогового пакета",
  "conclusion.sign": "Подписание документа ЭЦП",
  "own.projects": "Заявки и загруженные документы",
  "remark.answers": "Ответы заказчика на замечания",
  "allowed.audit.logs": "Разрешённый журнал действий",
  "chat.project": "Обсуждение проекта между заказчиком и исполнителем",
  "chat.support": "Обращение в отдельный аккаунт техподдержки",
  "support.inbox": "Запросы пользователей для решения технических проблем",
  "support.technical": "Ответы аккаунта техподдержки",
};

const viewNames = {
  dashboard: "Рабочая область",
  projects: "Проекты",
  remarks: "Замечания",
  signing: "Подписание",
  chat: "Чаты",
};

const sectionViews = {
  "own.projects": "projects",
  "assigned.cases": "projects",
  "organization.settings": "projects",
  "assigned.sections": "remarks",
  remarks: "remarks",
  "remark.answers": "remarks",
  "conclusion.verify": "signing",
  "conclusion.sign": "signing",
  "chat.project": "chat",
  "chat.support": "chat",
  "support.inbox": "chat",
  "support.technical": "chat",
};

function useBrowserRecords(storageKey) {
  const [records, setRecords] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      console.warn(`Ignoring invalid local demo data for ${storageKey}.`);
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(records));
  }, [records, storageKey]);

  return [records, setRecords];
}

export default function App() {
  const { t, i18n } = useTranslation();
  const [role, setRole] = useState("APPLICANT");
  const [activeView, setActiveView] = useState("dashboard");
  const [projects, setProjects] = useBrowserRecords("ncis-demo-projects");
  const [remarks, setRemarks] = useBrowserRecords("ncis-demo-remarks");
  const [chatMessages, setChatMessages] = useBrowserRecords("ncis-demo-chat");
  const [signingRecords, setSigningRecords] = useBrowserRecords("ncis-demo-signing");
  const [showProjectForm, setShowProjectForm] = useState(false);
  const [showRemarkForm, setShowRemarkForm] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [notice, setNotice] = useState("");
  const [selectedSection, setSelectedSection] = useState("");
  const [projectTitle, setProjectTitle] = useState("");
  const [projectLocation, setProjectLocation] = useState("");
  const [remarkTitle, setRemarkTitle] = useState("");
  const [remarkSection, setRemarkSection] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchPerformed, setSearchPerformed] = useState(false);
  const [chatMode, setChatMode] = useState("project");
  const [chatDraft, setChatDraft] = useState("");
  const [chatAttachments, setChatAttachments] = useState([]);
  const [documentName, setDocumentName] = useState("");
  const [signerName, setSignerName] = useState("");
  const [contractNumber, setContractNumber] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [executorName, setExecutorName] = useState("");
  const [contractSubject, setContractSubject] = useState("");
  const [contractPrice, setContractPrice] = useState("");
  const [contractStartDate, setContractStartDate] = useState("");
  const [contractEndDate, setContractEndDate] = useState("");
  const [signatureMode, setSignatureMode] = useState("EDS");
  const sections = roleSections[role] ?? [];
  const searchResults = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase();
    if (query.length < 2) return [];
    return [
      ...projects.map((record) => ({ ...record, type: "project" })),
      ...remarks.map((record) => ({ ...record, type: "remark" })),
    ].filter((record) => `${record.title} ${record.location ?? ""} ${record.section ?? ""}`
      .toLocaleLowerCase()
      .includes(query));
  }, [projects, remarks, searchQuery]);
  const canOpenProjects = sections.some((section) => ["own.projects", "assigned.cases", "organization.settings"].includes(section));
  const canOpenRemarks = sections.some((section) => ["remarks", "remark.answers", "assigned.sections"].includes(section));
  const canOpenSigning = sections.some((section) => ["conclusion.verify", "conclusion.sign"].includes(section));
  const canOpenChat = sections.some((section) => [
    "chat.project", "chat.support", "support.inbox", "support.technical",
  ].includes(section));
  const visibleChatMessages = chatMessages.filter((message) => message.thread === chatMode);
  const activeViewTitle =
    activeView === "dashboard"
      ? t("roleDashboard")
      : activeView === "projects"
        ? t("projects")
        : activeView === "remarks"
          ? t("remarks")
          : activeView === "signing"
            ? t("signing")
            : t("chat");

  async function handleChatAttachmentChange(event) {
    const files = Array.from(event.target.files ?? []);
    const loadedAttachments = [];

    for (const file of files) {
      if (file.size > CHAT_ATTACHMENT_MAX_BYTES) {
        setNotice(`Файл «${file.name}» больше 2 МБ.`);
        continue;
      }
      try {
        loadedAttachments.push({
          id: crypto.randomUUID(),
          kind: getChatAttachmentKind(file),
          name: file.name,
          mimeType: file.type || "application/octet-stream",
          size: file.size,
          dataUrl: await readFileAsDataUrl(file),
        });
      } catch (error) {
        setNotice(error.message);
      }
    }

    if (loadedAttachments.length > 0) {
      setChatAttachments((current) => [...current, ...loadedAttachments]);
      setNotice("");
    }
    event.target.value = "";
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">КВ</div>
          <div>
            <strong>{t("title")}</strong>
            <span>Экспертная система</span>
          </div>
        </div>
        <nav className="main-nav" aria-label="Основная навигация">
          <button
            className={`nav-item ${activeView === "dashboard" ? "active" : ""}`}
            type="button"
            onClick={() => setActiveView("dashboard")}
          >
            <span className="nav-icon">⌂</span>
            <span>{t("roleDashboard")}</span>
          </button>
          <button
            className={`nav-item ${activeView === "projects" ? "active" : ""}`}
            type="button"
            onClick={() => {
              setActiveView("projects");
              setNotice("");
            }}
            disabled={!canOpenProjects}
          >
            <span className="nav-icon">▦</span>
            <span>{t("projects")}</span>
          </button>
          <button
            className={`nav-item ${activeView === "remarks" ? "active" : ""}`}
            type="button"
            onClick={() => {
              setActiveView("remarks");
              setNotice("");
            }}
            disabled={!canOpenRemarks}
          >
            <span className="nav-icon">◇</span>
            <span>{t("remarks")}</span>
          </button>
          <button
            className={`nav-item ${activeView === "signing" ? "active" : ""}`}
            type="button"
            onClick={() => {
              setActiveView("signing");
              setNotice("");
            }}
            disabled={!canOpenSigning}
          >
            <span className="nav-icon">✎</span>
            <span>{t("signing")}</span>
          </button>
          <button
            className={`nav-item ${activeView === "chat" ? "active" : ""}`}
            type="button"
            onClick={() => {
              setActiveView("chat");
              setNotice("");
            }}
            disabled={!canOpenChat}
          >
            <span className="nav-icon">◌</span>
            <span>{t("chat")}</span>
          </button>
        </nav>
        <div className="sidebar-footer"><span className="status-dot" />Система доступна</div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="eyebrow">Рабочая область</p>
            <h1>{activeViewTitle}</h1>
          </div>
          <div className="topbar-actions">
            <label className="role-select">
              <span>Роль</span>
              <select
                value={role}
                onChange={(event) => {
                  setRole(event.target.value);
                  setActiveView("dashboard");
                  setSelectedSection("");
                  setChatMode(event.target.value === "SUPPORT" ? "support" : "project");
                  setChatAttachments([]);
                }}
              >
                {Object.keys(roleSections).map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </label>
            <button
              className="language-button"
              type="button"
              onClick={() => i18n.changeLanguage(i18n.language === "ru" ? "kk" : "ru")}
            >
              {i18n.language === "ru" ? "ҚАЗ" : "РУС"}
            </button>
            <button
              className="avatar"
              type="button"
              aria-label="Профиль"
              aria-expanded={showProfile}
              onClick={() => setShowProfile((open) => !open)}
            >
              АК
            </button>
            {showProfile && (
              <div className="profile-popover">
                <strong>{roleNames[role]}</strong>
                <span>Демо-профиль</span>
                <button type="button" onClick={() => setShowProfile(false)}>Закрыть</button>
              </div>
            )}
          </div>
        </header>

        <section className="search-panel" aria-label={t("search")}>
          <form
            className="search-form"
            onSubmit={(event) => {
              event.preventDefault();
              setSearchPerformed(true);
            }}
          >
            <span className="search-icon" aria-hidden="true">⌕</span>
            <input
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={t("searchPlaceholder")}
              minLength={2}
              aria-label={t("search")}
            />
            <button type="submit">{t("search")}</button>
          </form>
          {searchPerformed && searchQuery.trim().length < 2 && (
            <div className="search-empty">
              <span className="empty-icon">⌕</span>
              <div>
                <strong>{t("searchMinLength")}</strong>
              </div>
            </div>
          )}
          {searchPerformed && searchQuery.trim().length >= 2 && (
            <div className="search-results">
              {searchResults.length === 0
                ? <p>{t("noResults")}</p>
                : searchResults.map((result) => (
                  <button
                    className="search-result"
                    key={`${result.type}-${result.id}`}
                    type="button"
                    onClick={() => {
                      setActiveView(result.type === "project" ? "projects" : "remarks");
                      setSearchPerformed(false);
                    }}
                  >
                    <span>{result.type === "project" ? t("projects") : t("remarks")}</span>
                    <strong>{result.title}</strong>
                    <small>{result.status}</small>
                  </button>
                ))}
            </div>
          )}
        </section>

        <section className="dashboard-grid">
          {activeView === "dashboard" && (
            <>
              <article className="panel role-panel">
                <div className="panel-heading">
                  <div><p className="eyebrow">Доступные разделы</p><h2>{roleNames[role]}</h2></div>
                  <span className="role-badge">Активна</span>
                </div>
                <div className="section-list">
                  {sections.map((section, index) => (
                    <button
                      type="button"
                      className="section-card"
                      key={section}
                      onClick={() => {
                        const destination = sectionViews[section];
                        if (destination) {
                          setActiveView(destination);
                          setNotice("");
                        } else {
                          setSelectedSection(section);
                        }
                      }}
                    >
                      <span className="section-number">{String(index + 1).padStart(2, "0")}</span>
                      <span>
                        <strong>{sectionNames[section]}</strong>
                        <small>{sectionDescriptions[section]}</small>
                      </span>
                      <span className="section-arrow">→</span>
                    </button>
                  ))}
                </div>
                {selectedSection && (
                  <div className="notice notice-info section-detail" role="status">
                    <strong>{sectionNames[selectedSection]}</strong>
                    <span>{sectionDescriptions[selectedSection]}</span>
                    <button type="button" onClick={() => setSelectedSection("")}>{t("close")}</button>
                  </div>
                )}
              </article>

              <article className="panel activity-panel">
                <div className="panel-heading">
                  <div><p className="eyebrow">Сводка</p><h2>Текущие задачи</h2></div>
                </div>
                <div className="metric-grid">
                  <button className="metric" type="button" onClick={() => setActiveView("projects")}>
                    <strong>{projects.length}</strong><span>Мои заявки</span>
                  </button>
                  <button className="metric" type="button" onClick={() => setActiveView("remarks")}>
                    <strong>{remarks.length}</strong><span>Замечания</span>
                  </button>
                  <button className="metric" type="button" onClick={() => setActiveView("signing")}>
                    <strong>0</strong><span>На подписи</span>
                  </button>
                </div>
              </article>
            </>
          )}

          {activeView !== "dashboard" && (
            <article className="panel workspace-panel">
              <div className="workspace-heading">
                <div>
                  <p className="eyebrow">Раздел системы</p>
                  <h2>{activeViewTitle}</h2>
                </div>
                {activeView !== "signing" && activeView !== "chat" && (
                  <button
                    type="button"
                    className="primary-action"
                    onClick={() => activeView === "projects"
                      ? setShowProjectForm(true)
                      : setShowRemarkForm(true)}
                  >
                    {activeView === "projects" ? t("newProject") : t("newRemark")}
                  </button>
                )}
              </div>
              {notice && <div className="notice" role="status">{notice}</div>}
              {activeView === "projects" && showProjectForm && (
                <form
                  className="record-form"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const record = {
                      id: crypto.randomUUID(),
                      title: projectTitle.trim(),
                      location: projectLocation.trim(),
                      status: t("draftStatus"),
                    };
                    setProjects((current) => [record, ...current]);
                    setProjectTitle("");
                    setProjectLocation("");
                    setShowProjectForm(false);
                    setNotice(t("projectCreated"));
                  }}
                >
                  <h3>{t("projectFormTitle")}</h3>
                  <label>{t("projectName")}
                    <input required value={projectTitle} onChange={(event) => setProjectTitle(event.target.value)} />
                  </label>
                  <label>{t("projectLocation")}
                    <input required value={projectLocation} onChange={(event) => setProjectLocation(event.target.value)} />
                  </label>
                  <div className="form-actions">
                    <button className="primary-action" type="submit">{t("create")}</button>
                    <button className="secondary-action" type="button" onClick={() => setShowProjectForm(false)}>{t("cancel")}</button>
                  </div>
                </form>
              )}
              {activeView === "remarks" && showRemarkForm && (
                <form
                  className="record-form"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const record = {
                      id: crypto.randomUUID(),
                      title: remarkTitle.trim(),
                      section: remarkSection.trim(),
                      status: t("draftStatus"),
                    };
                    setRemarks((current) => [record, ...current]);
                    setRemarkTitle("");
                    setRemarkSection("");
                    setShowRemarkForm(false);
                    setNotice(t("remarkCreated"));
                  }}
                >
                  <h3>{t("remarkFormTitle")}</h3>
                  <label>{t("remarkText")}
                    <textarea required value={remarkTitle} onChange={(event) => setRemarkTitle(event.target.value)} rows={3} />
                  </label>
                  <label>{t("sectionName")}
                    <input required value={remarkSection} onChange={(event) => setRemarkSection(event.target.value)} />
                  </label>
                  <div className="form-actions">
                    <button className="primary-action" type="submit">{t("create")}</button>
                    <button className="secondary-action" type="button" onClick={() => setShowRemarkForm(false)}>{t("cancel")}</button>
                  </div>
                </form>
              )}
              {activeView === "signing" && (
                <div className="signing-workspace">
                  <div className="notice notice-info" role="status">
                    Подписание документов через NCALayer (ЭЦП НУЦ РК). Демо-режим доступен только для интерфейсной проверки.
                  </div>
                  <label className="signature-mode">
                    Режим подписи
                    <select value={signatureMode} onChange={(event) => setSignatureMode(event.target.value)}>
                      <option value="EDS">ЭЦП / NCALayer</option>
                      <option value="DEMO">Демо-подпись</option>
                    </select>
                  </label>
                  <form
                    className="record-form"
                    onSubmit={(event) => {
                      event.preventDefault();
                      const name = documentName.trim();
                      if (!name || !contractNumber.trim() || !customerName.trim()
                        || !executorName.trim() || !contractSubject.trim()
                        || !contractPrice.trim() || !contractStartDate
                        || !contractEndDate) return;
                      const contractData = {
                        contractNumber: contractNumber.trim(),
                        customerName: customerName.trim(),
                        executorName: executorName.trim(),
                        subject: contractSubject.trim(),
                        price: contractPrice.trim(),
                        startDate: contractStartDate,
                        endDate: contractEndDate,
                      };
                      setSigningRecords((current) => [
                        {
                          id: crypto.randomUUID(),
                          name,
                          status: "READY",
                          createdAt: new Date().toISOString(),
                          contractNumber: contractData.contractNumber,
                          bilingualContent: renderContractBilingual(contractData),
                        },
                        ...current,
                      ]);
                      setDocumentName("");
                      setContractNumber("");
                      setCustomerName("");
                      setExecutorName("");
                      setContractSubject("");
                      setContractPrice("");
                      setContractStartDate("");
                      setContractEndDate("");
                      setNotice("Двуязычный договор создан: қазақша — сначала, русский — затем.");
                    }}
                  >
                    <h3>Автоматизация договора</h3>
                    <label>
                      Название документа
                      <input
                        required
                        value={documentName}
                        onChange={(event) => setDocumentName(event.target.value)}
                      />
                    </label>
                    <label>
                      Номер договора
                      <input
                        required
                        value={contractNumber}
                        onChange={(event) => setContractNumber(event.target.value)}
                      />
                    </label>
                    <label>
                      Заказчик
                      <input required value={customerName} onChange={(event) => setCustomerName(event.target.value)} />
                    </label>
                    <label>
                      Исполнитель
                      <input required value={executorName} onChange={(event) => setExecutorName(event.target.value)} />
                    </label>
                    <label>
                      Предмет договора / Келісім-шарттың пәні
                      <textarea required rows={3} value={contractSubject} onChange={(event) => setContractSubject(event.target.value)} />
                    </label>
                    <label>
                      Стоимость / Құны
                      <input required value={contractPrice} onChange={(event) => setContractPrice(event.target.value)} />
                    </label>
                    <label>
                      Дата начала / Басталу күні
                      <input required type="date" value={contractStartDate} onChange={(event) => setContractStartDate(event.target.value)} />
                    </label>
                    <label>
                      Дата окончания / Аяқтау күні
                      <input required type="date" value={contractEndDate} onChange={(event) => setContractEndDate(event.target.value)} />
                    </label>
                    <label>
                      Подписант
                      <input required value={signerName} onChange={(event) => setSignerName(event.target.value)} />
                    </label>
                    <button className="primary-action" type="submit">Создать двуязычный договор</button>
                  </form>
                  {signingRecords.length > 0 && (
                    <div className="record-list">
                      {signingRecords.map((record) => (
                        <article className="record-row" key={record.id}>
                          <div>
                            <strong>{record.name}</strong>
                            <span>
                              {record.status === "SIGNED"
                                ? `Подписано: ${record.signerName}`
                                : "Ожидает подписи"}
                            </span>
                          </div>
                          <div className="record-actions">
                            <button
                              className="secondary-action"
                              type="button"
                              disabled={record.status !== "SIGNED"}
                              onClick={() => downloadContractPdf(record).catch((error) => setNotice(error.message))}
                            >
                              Скачать подписанный договор
                            </button>
                            {record.status === "SIGNED" ? (
                              <span className="record-status">Подписано</span>
                            ) : (
                              <button
                                className="secondary-action"
                                type="button"
                                disabled={signatureMode === "DEMO" && !signerName.trim()}
                                onClick={async () => {
                                  try {
                                    if (signatureMode === "EDS") {
                                      const cmsSignature = await signContractWithEds(record);
                                      const signer = signerName.trim() || "ЭЦП-сертификат НУЦ РК";
                                      const payload = `${record.id}:${record.name}:${cmsSignature}`;
                                      const digest = await crypto.subtle.digest(
                                        "SHA-256",
                                        new TextEncoder().encode(payload),
                                      );
                                      const hash = Array.from(new Uint8Array(digest))
                                        .map((byte) => byte.toString(16).padStart(2, "0"))
                                        .join("");
                                      setSigningRecords((current) => current.map((item) =>
                                        item.id === record.id
                                          ? {
                                            ...item,
                                            status: "SIGNED",
                                            signatureType: "EDS",
                                            signerName: signer,
                                            signatureBlob: cmsSignature,
                                            signatureHash: hash,
                                            signedAt: new Date().toISOString(),
                                          }
                                          : item));
                                      setNotice("Договор подписан ЭЦП через NCALayer.");
                                      return;
                                    }

                                    const signer = signerName.trim();
                                    if (!signer) return;
                                    const payload = `${record.id}:${record.name}:${signer}`;
                                    const digest = await crypto.subtle.digest(
                                      "SHA-256",
                                      new TextEncoder().encode(payload),
                                    );
                                    const hash = Array.from(new Uint8Array(digest))
                                      .map((byte) => byte.toString(16).padStart(2, "0"))
                                      .join("");
                                    setSigningRecords((current) => current.map((item) =>
                                      item.id === record.id
                                        ? {
                                          ...item,
                                          status: "SIGNED",
                                          signatureType: "DEMO",
                                          signerName: signer,
                                          signatureHash: hash,
                                          signedAt: new Date().toISOString(),
                                        }
                                        : item));
                                    setNotice("Документ подписан демо-подписью.");
                                  } catch (error) {
                                    setNotice(error.canceledByUser
                                      ? "Подписание отменено пользователем."
                                      : `Ошибка ЭЦП: ${error.message}`);
                                  }
                                }}
                              >
                                Подписать
                              </button>
                            )}
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {activeView === "chat" && (
                <div className="chat-workspace">
                  {role !== "SUPPORT" && (
                    <div className="chat-tabs" aria-label="Тип чата">
                      <button
                        type="button"
                        className={chatMode === "project" ? "active" : ""}
                        onClick={() => {
                          setChatMode("project");
                          setChatAttachments([]);
                        }}
                      >
                        Заказчик и исполнитель
                      </button>
                      <button
                        type="button"
                        className={chatMode === "support" ? "active" : ""}
                        onClick={() => setChatMode("support")}
                      >
                        Техподдержка
                      </button>
                    </div>
                  )}
                  <div className="chat-heading">
                    <div>
                      <strong>{chatMode === "support" ? "Аккаунт техподдержки" : "Проектный чат"}</strong>
                      <span>
                        {chatMode === "support"
                          ? "Отдельный аккаунт для решения технических проблем"
                          : "Переписка заказчика и исполнителя"}
                      </span>
                    </div>
                    <span className="role-badge">{roleNames[role]}</span>
                  </div>
                  <div className="chat-messages" aria-live="polite">
                    {visibleChatMessages.length === 0 && (
                      <p className="chat-empty">Сообщений пока нет. Начните разговор.</p>
                    )}
                    {visibleChatMessages.map((message) => (
                      <article
                        className={`chat-message ${message.senderRole === role ? "own" : ""}`}
                        key={message.id}
                      >
                        <strong>{roleNames[message.senderRole]}</strong>
                        {message.body && <p>{message.body}</p>}
                        {message.attachments?.map((attachment) => (
                          <ChatAttachmentPreview key={attachment.id} attachment={attachment} />
                        ))}
                        <time>{new Date(message.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}</time>
                      </article>
                    ))}
                  </div>
                  <form
                    className="chat-form"
                    onSubmit={(event) => {
                      event.preventDefault();
                      const body = chatDraft.trim();
                      if (!body && chatAttachments.length === 0) return;
                      setChatMessages((current) => [
                        ...current,
                        {
                          id: crypto.randomUUID(),
                          thread: chatMode,
                          senderRole: role,
                          body,
                          attachments: chatAttachments,
                          createdAt: new Date().toISOString(),
                        },
                      ]);
                      setChatDraft("");
                      setChatAttachments([]);
                    }}
                  >
                    {chatMode === "support" && (
                      <div className="chat-attachment-actions">
                        <label>
                          Фото
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={handleChatAttachmentChange}
                          />
                        </label>
                        <label>
                          Видео
                          <input
                            type="file"
                            accept="video/*"
                            multiple
                            onChange={handleChatAttachmentChange}
                          />
                        </label>
                        <label>
                          Файл
                          <input
                            type="file"
                            accept="*/*"
                            multiple
                            onChange={handleChatAttachmentChange}
                          />
                        </label>
                      </div>
                    )}
                    {chatAttachments.length > 0 && (
                      <div className="chat-selected-attachments">
                        {chatAttachments.map((attachment) => (
                          <span key={attachment.id}>
                            {attachment.name}
                            <button
                              type="button"
                              aria-label={`Удалить ${attachment.name}`}
                              onClick={() => setChatAttachments((current) =>
                                current.filter((item) => item.id !== attachment.id))}
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                    <input
                      value={chatDraft}
                      onChange={(event) => setChatDraft(event.target.value)}
                      placeholder="Введите сообщение"
                      aria-label="Сообщение"
                    />
                    <button className="primary-action" type="submit">Отправить</button>
                  </form>
                </div>
              )}
              {activeView === "projects" && projects.length > 0 && (
                <div className="record-list">
                  {projects.map((project) => (
                    <article className="record-row" key={project.id}>
                      <div><strong>{project.title}</strong><span>{project.location}</span></div>
                      <span className="record-status">{project.status}</span>
                    </article>
                  ))}
                </div>
              )}
              {activeView === "remarks" && remarks.length > 0 && (
                <div className="record-list">
                  {remarks.map((remark) => (
                    <article className="record-row" key={remark.id}>
                      <div><strong>{remark.title}</strong><span>{remark.section}</span></div>
                      <span className="record-status">{remark.status}</span>
                    </article>
                  ))}
                </div>
              )}
              {((activeView === "projects" && projects.length === 0 && !showProjectForm)
                || (activeView === "remarks" && remarks.length === 0 && !showRemarkForm)
                || (activeView === "signing" && signingRecords.length === 0)) && (
              <div className="empty-workspace">
                <span className="empty-workspace-icon">○</span>
                <h3>
                  {activeView === "projects" && t("noProjects")}
                  {activeView === "remarks" && t("noRemarks")}
                  {activeView === "signing" && "Нет документов для подписи"}
                </h3>
                <p>
                  {activeView === "projects" && t("projectsHelp")}
                  {activeView === "remarks" && t("remarksHelp")}
                  {activeView === "signing" && "Добавьте документ и укажите подписанта."}
                </p>
              </div>
              )}
            </article>
          )}
        </section>
      </main>
    </div>
  );
}
