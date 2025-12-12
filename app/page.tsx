"use client";

import { useState } from "react";

interface FormData {
  domain: string;
  category: string;
  country: string;
}

interface SelectedFields {
  name: boolean;
  location: boolean;
  activityNumber: boolean;
  email: boolean;
  [key: string]: boolean;
}

interface DownloadFormat {
  id: string;
  label: string;
  selected: boolean;
}

export default function Home() {
  const [activeTab, setActiveTab] = useState<"search" | "data" | "downloads">(
    "search"
  );
  const [formData, setFormData] = useState<FormData>({
    domain: "",
    category: "",
    country: "ae",
  });
  const [selectedFields, setSelectedFields] = useState<SelectedFields>({
    name: true,
    location: true,
    activityNumber: true,
    email: true,
  });
  const [otherFieldsExpanded, setOtherFieldsExpanded] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [progressData, setProgressData] = useState({
    recordsPulled: 0,
    elapsedTime: "0s",
    speed: "0 records/min",
  });
  const [downloadFormats, setDownloadFormats] = useState<DownloadFormat[]>([
    { id: "csv", label: "CSV", selected: true },
    { id: "excel", label: "Excel", selected: false },
    { id: "json", label: "JSON", selected: false },
  ]);

  const handleFormChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleFieldToggle = (fieldName: string) => {
    setSelectedFields((prev) => ({
      ...prev,
      [fieldName]: !prev[fieldName],
    }));
  };

  const handleStartPull = () => {
    setIsRunning(true);
    setIsPaused(false);
  };

  const handlePause = () => {
    setIsPaused(!isPaused);
  };

  const handleStop = () => {
    setIsRunning(false);
    setIsPaused(false);
    setProgressData({
      recordsPulled: 0,
      elapsedTime: "0s",
      speed: "0 records/min",
    });
  };

  const handleFormatToggle = (formatId: string) => {
    setDownloadFormats((prev) =>
      prev.map((fmt) =>
        fmt.id === formatId ? { ...fmt, selected: !fmt.selected } : fmt
      )
    );
  };

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "100vh",
        padding: "20px",
        background: "var(--background)",
      }}
    >
      <div className="popup-container">
        {/* Header */}
        <div
          style={{
            padding: "20px",
            borderBottom: "1px solid var(--border-color)",
          }}
        >
          <h1 style={{ margin: 0, fontSize: "20px", fontWeight: 600 }}>
            أداة جمع البيانات
          </h1>
          <p
            style={{
              margin: "4px 0 0 0",
              fontSize: "12px",
              color: "var(--text-secondary)",
            }}
          >
            اختر نطاق البحث والبيانات المطلوبة
          </p>
        </div>

        {/* Tabs */}
        <div
          style={{
            display: "flex",
            borderBottom: "1px solid var(--border-color)",
          }}
        >
          <button
            className={`tab-button ${activeTab === "search" ? "active" : ""}`}
            onClick={() => setActiveTab("search")}
          >
            البحث الرئيسي
          </button>
          <button
            className={`tab-button ${activeTab === "data" ? "active" : ""}`}
            onClick={() => setActiveTab("data")}
          >
            تحديد البيانات
          </button>
          <button
            className={`tab-button ${activeTab === "downloads" ? "active" : ""}`}
            onClick={() => setActiveTab("downloads")}
          >
            التنزيلات
          </button>
        </div>

        {/* Tab Content */}
        <div style={{ padding: "20px" }}>
          {/* Tab 1: البحث الرئيسي */}
          {activeTab === "search" && (
            <div className="tab-content active">
              <div style={{ marginBottom: "20px" }}>
                <label
                  style={{
                    display: "block",
                    marginBottom: "8px",
                    fontSize: "14px",
                    fontWeight: 500,
                  }}
                >
                  النطاق أو الفئة
                </label>
                <input
                  type="text"
                  name="domain"
                  className="form-input"
                  placeholder="أدخل النطاق (مثال: السيارات)"
                  value={formData.domain}
                  onChange={handleFormChange}
                />
              </div>

              <div style={{ marginBottom: "20px" }}>
                <label
                  style={{
                    display: "block",
                    marginBottom: "8px",
                    fontSize: "14px",
                    fontWeight: 500,
                  }}
                >
                  الفئة المحددة
                </label>
                <input
                  type="text"
                  name="category"
                  className="form-input"
                  placeholder="أدخل الفئة (اختياري)"
                  value={formData.category}
                  onChange={handleFormChange}
                />
              </div>

              <div style={{ marginBottom: "20px" }}>
                <label
                  style={{
                    display: "block",
                    marginBottom: "8px",
                    fontSize: "14px",
                    fontWeight: 500,
                  }}
                >
                  اختر الدولة
                </label>
                <select
                  name="country"
                  className="form-select"
                  value={formData.country}
                  onChange={handleFormChange}
                >
                  <option value="ae">الإمارات العربية المتحدة</option>
                  <option value="sa">المملكة العربية السعودية</option>
                  <option value="eg">مصر</option>
                  <option value="kw">الكويت</option>
                  <option value="qa">قطر</option>
                  <option value="bh">البحرين</option>
                  <option value="om">عمان</option>
                  <option value="jo">الأردن</option>
                  <option value="lb">لبنان</option>
                  <option value="sy">سوريا</option>
                </select>
              </div>

              <button
                className="btn btn-primary"
                style={{ width: "100%", marginBottom: "20px" }}
                onClick={handleStartPull}
                disabled={isRunning}
              >
                {isRunning ? "جاري السحب..." : "سحب"}
              </button>

              {/* Progress Card */}
              {isRunning && (
                <div className="progress-card">
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "12px",
                    }}
                  >
                    <h3 style={{ margin: 0, fontSize: "14px", fontWeight: 500 }}>
                      حالة السحب
                    </h3>
                    <span
                      style={{
                        fontSize: "12px",
                        color: "var(--text-secondary)",
                      }}
                    >
                      {isPaused ? "موقوف" : "جاري"}
                    </span>
                  </div>

                  <div className="progress-stat">
                    <span className="progress-stat-label">السجلات المسحوبة</span>
                    <span className="progress-stat-value">
                      {progressData.recordsPulled}
                    </span>
                  </div>

                  <div className="progress-stat">
                    <span className="progress-stat-label">الوقت المنقضي</span>
                    <span className="progress-stat-value">
                      {progressData.elapsedTime}
                    </span>
                  </div>

                  <div className="progress-stat">
                    <span className="progress-stat-label">السرعة</span>
                    <span className="progress-stat-value">
                      {progressData.speed}
                    </span>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      gap: "8px",
                      marginTop: "16px",
                    }}
                  >
                    <button
                      className="btn btn-secondary"
                      style={{ flex: 1, fontSize: "13px" }}
                      onClick={handlePause}
                    >
                      {isPaused ? "استئناف" : "إيقاف مؤقت"}
                    </button>
                    <button
                      className="btn btn-secondary"
                      style={{ flex: 1, fontSize: "13px" }}
                      onClick={handleStop}
                    >
                      إيقاف
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tab 2: تحديد البيانات */}
          {activeTab === "data" && (
            <div className="tab-content active">
              <div>
                <h3
                  style={{
                    margin: "0 0 12px 0",
                    fontSize: "14px",
                    fontWeight: 500,
                  }}
                >
                  البيانات الأساسية
                </h3>

                {/* Default Fields */}
                <div style={{ marginBottom: "20px" }}>
                  {[
                    { key: "name", label: "الاسم" },
                    { key: "location", label: "الموقع" },
                    { key: "activityNumber", label: "رقم النشاط" },
                    { key: "email", label: "البريد الإلكتروني" },
                  ].map((field) => (
                    <label key={field.key} className="checkbox-container">
                      <input
                        type="checkbox"
                        className="checkbox-input"
                        checked={selectedFields[field.key]}
                        onChange={() => handleFieldToggle(field.key)}
                      />
                      <span className="checkbox-label">{field.label}</span>
                    </label>
                  ))}
                </div>

                {/* Collapsible Section for Other Fields */}
                <div>
                  <div
                    className="collapsible-header"
                    onClick={() => setOtherFieldsExpanded(!otherFieldsExpanded)}
                  >
                    <span>جميع البيانات الأخرى</span>
                    <span
                      className={`collapsible-icon ${otherFieldsExpanded ? "" : "collapsed"}`}
                    >
                      ▼
                    </span>
                  </div>

                  {otherFieldsExpanded && (
                    <div className="collapsible-content open">
                      {[
                        { key: "phone", label: "رقم الهاتف" },
                        { key: "industry", label: "الصناعة" },
                        { key: "employees", label: "عدد الموظفين" },
                        { key: "website", label: "الموقع الإلكتروني" },
                        { key: "established", label: "سنة التأسيس" },
                      ].map((field) => (
                        <label
                          key={field.key}
                          className="checkbox-container"
                          style={{ paddingRight: "20px" }}
                        >
                          <input
                            type="checkbox"
                            className="checkbox-input"
                            checked={selectedFields[field.key] || false}
                            onChange={() => handleFieldToggle(field.key)}
                          />
                          <span className="checkbox-label">{field.label}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Tab 3: التنزيلات */}
          {activeTab === "downloads" && (
            <div className="tab-content active">
              <div>
                <h3
                  style={{
                    margin: "0 0 16px 0",
                    fontSize: "14px",
                    fontWeight: 500,
                  }}
                >
                  اختر صيغ التنزيل
                </h3>

                <div style={{ marginBottom: "20px" }}>
                  {downloadFormats.map((format) => (
                    <label key={format.id} className="checkbox-container">
                      <input
                        type="checkbox"
                        className="checkbox-input"
                        checked={format.selected}
                        onChange={() => handleFormatToggle(format.id)}
                      />
                      <span className="checkbox-label">{format.label}</span>
                    </label>
                  ))}
                </div>

                <div
                  style={{
                    borderTop: "1px solid var(--border-color)",
                    paddingTop: "16px",
                  }}
                >
                  <h4
                    style={{
                      margin: "0 0 12px 0",
                      fontSize: "13px",
                      fontWeight: 500,
                      color: "var(--text-secondary)",
                    }}
                  >
                    الملفات المُنشأة
                  </h4>
                  <ul className="file-list">
                    <li className="file-item">
                      <span className="file-item-name">
                        export_2024_01_15.csv
                      </span>
                      <button
                        className="btn btn-secondary"
                        style={{
                          padding: "6px 12px",
                          fontSize: "12px",
                        }}
                      >
                        تحميل
                      </button>
                    </li>
                    <li className="file-item">
                      <span className="file-item-name">
                        export_2024_01_14.csv
                      </span>
                      <button
                        className="btn btn-secondary"
                        style={{
                          padding: "6px 12px",
                          fontSize: "12px",
                        }}
                      >
                        تحميل
                      </button>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
