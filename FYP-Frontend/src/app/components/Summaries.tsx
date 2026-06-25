// src/pages/student/AISummaryPage.tsx
import React, { useEffect, useState } from "react";
import { useSummaryStore } from "../../store/summaryStore";
import type { MaterialFile, SummaryDetail, SummaryListItem } from "../../types/summary";

// ── Status badge ──────────────────────────────────────────────────────────────
const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const config = {
    done:    { color: "#22c55e", bg: "rgba(34,197,94,0.12)",  label: "✓ Done"      },
    pending: { color: "#f59e0b", bg: "rgba(245,158,11,0.12)", label: "⏳ Pending"   },
    failed:  { color: "#ef4444", bg: "rgba(239,68,68,0.12)",  label: "✕ Failed"    },
  }[status] ?? { color: "#8892b0", bg: "rgba(255,255,255,0.06)", label: status };

  return (
    <span style={{
      fontSize: "11px", fontWeight: 600, padding: "2px 8px",
      borderRadius: "20px", color: config.color, background: config.bg,
    }}>
      {config.label}
    </span>
  );
};

// ── PDF Picker Modal ──────────────────────────────────────────────────────────
const PDFPickerModal: React.FC<{
  materials:    MaterialFile[];
  isLoading:    boolean;
  selectedId:   number | null;
  onSelect:     (m: MaterialFile) => void;
  onConfirm:    () => void;
  onClose:      () => void;
}> = ({ materials, isLoading, selectedId, onSelect, onConfirm, onClose }) => {
  const [search, setSearch] = useState("");

  const filtered = materials.filter((m) =>
    m.title.toLowerCase().includes(search.toLowerCase()) ||
    m.subject.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0,
        background: "rgba(0,0,0,0.75)",
        backdropFilter: "blur(6px)",
        zIndex: 1000,
        display: "flex", alignItems: "center", justifyContent: "center",
        padding: "20px",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "linear-gradient(160deg, #0f1628 0%, #0a0f22 100%)",
          border: "1px solid rgba(79,110,247,0.3)",
          borderRadius: "20px",
          width: "100%", maxWidth: "580px", maxHeight: "82vh",
          display: "flex", flexDirection: "column", overflow: "hidden",
          boxShadow: "0 25px 60px rgba(0,0,0,0.6), 0 0 0 1px rgba(79,110,247,0.1)",
        }}
      >
        {/* Header */}
        <div style={{ padding: "24px 24px 0", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 700, color: "#e8eaf6" }}>
              📂 Select a PDF
            </h2>
            <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#5a6585" }}>
              Choose a study material to generate an AI summary from
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)",
              color: "#8892b0", width: "32px", height: "32px", borderRadius: "8px",
              cursor: "pointer", fontSize: "16px",
              display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
            }}
          >✕</button>
        </div>

        {/* Search */}
        <div style={{ padding: "16px 24px" }}>
          <input
            autoFocus
            type="text"
            placeholder="Search by title or subject..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: "100%", background: "rgba(255,255,255,0.05)",
              border: "1px solid rgba(255,255,255,0.12)", borderRadius: "10px",
              padding: "10px 14px", color: "#e8eaf6", fontSize: "14px",
              outline: "none", boxSizing: "border-box",
            }}
          />
        </div>

        {/* List */}
        <div style={{ flex: 1, overflowY: "auto", padding: "0 24px" }}>
          {isLoading ? (
            <div style={{ textAlign: "center", padding: "48px 0", color: "#5a6585" }}>
              Loading your PDFs...
            </div>
          ) : filtered.length === 0 ? (
            <div style={{ textAlign: "center", padding: "48px 0", color: "#5a6585" }}>
              {search ? "No PDFs match your search" : "No study materials found"}
            </div>
          ) : (
            filtered.map((m) => {
              const isSelected = selectedId === m.id;
              return (
                <div
                  key={m.id}
                  onClick={() => onSelect(m)}
                  style={{
                    display: "flex", alignItems: "center", gap: "14px",
                    padding: "14px", borderRadius: "12px", marginBottom: "8px",
                    border: isSelected ? "1px solid #4f6ef7" : "1px solid rgba(255,255,255,0.06)",
                    background: isSelected ? "rgba(79,110,247,0.12)" : "rgba(255,255,255,0.02)",
                    cursor: "pointer", transition: "all 0.15s ease",
                  }}
                >
                  {/* Icon */}
                  <div style={{
                    width: "44px", height: "44px", flexShrink: 0,
                    background: isSelected ? "rgba(79,110,247,0.2)" : "rgba(255,255,255,0.05)",
                    borderRadius: "10px",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: "22px",
                  }}>
                    📄
                  </div>

                  {/* Info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{
                      margin: 0, fontSize: "14px", fontWeight: 600,
                      color: isSelected ? "#a5b4fc" : "#c8d0e8",
                      whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                    }}>
                      {m.title}
                    </p>
                    <p style={{ margin: "3px 0 0", fontSize: "12px", color: "#5a6585" }}>
                      {m.subject}
                      {m.semester ? ` · Semester ${m.semester}` : ""}
                      {" · "}
                      {new Date(m.created_at).toLocaleDateString()}
                    </p>
                  </div>

                  {/* Checkmark */}
                  {isSelected && (
                    <div style={{
                      width: "22px", height: "22px", flexShrink: 0,
                      background: "#4f6ef7", borderRadius: "50%",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: "12px", color: "#fff",
                    }}>✓</div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div style={{
          padding: "16px 24px",
          borderTop: "1px solid rgba(255,255,255,0.07)",
          display: "flex", gap: "10px", justifyContent: "space-between",
          alignItems: "center",
        }}>
          <span style={{ fontSize: "12px", color: "#3a4265" }}>
            {filtered.length} PDF{filtered.length !== 1 ? "s" : ""} available
          </span>
          <div style={{ display: "flex", gap: "10px" }}>
            <button
              onClick={onClose}
              style={{
                padding: "10px 20px", borderRadius: "10px",
                border: "1px solid rgba(255,255,255,0.12)",
                background: "transparent", color: "#8892b0",
                fontSize: "14px", cursor: "pointer", fontWeight: 500,
              }}
            >Cancel</button>
            <button
              onClick={onConfirm}
              disabled={!selectedId}
              style={{
                padding: "10px 24px", borderRadius: "10px", border: "none",
                background: selectedId
                  ? "linear-gradient(135deg, #4f6ef7 0%, #7c3aed 100%)"
                  : "rgba(255,255,255,0.06)",
                color: selectedId ? "#fff" : "#4a5275",
                fontSize: "14px", fontWeight: 700,
                cursor: selectedId ? "pointer" : "not-allowed",
                transition: "all 0.2s",
              }}
            >Confirm Selection</button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ── History Card ──────────────────────────────────────────────────────────────
const HistoryCard: React.FC<{
  summary:  SummaryListItem;
  isActive: boolean;
  onClick:  () => void;
  onDelete: () => void;
}> = ({ summary, isActive, onClick, onDelete }) => (
  <div
    onClick={onClick}
    style={{
      background: isActive
        ? "linear-gradient(135deg, #1a1f3a 0%, #0f1628 100%)"
        : "rgba(255,255,255,0.03)",
      border: isActive ? "1px solid #4f6ef7" : "1px solid rgba(255,255,255,0.08)",
      borderRadius: "12px", padding: "14px 16px",
      cursor: "pointer", transition: "all 0.2s ease", marginBottom: "8px",
    }}
  >
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{
          margin: "0 0 4px", fontSize: "13px", color: isActive ? "#a5b4fc" : "#c8d0e8",
          fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
        }}>
          {summary.title || summary.topic || "Untitled"}
        </p>
        <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
          <StatusBadge status={summary.generation_status} />
          <span style={{ fontSize: "11px", color: "#3a4265" }}>
            {new Date(summary.created_at).toLocaleDateString()}
          </span>
        </div>
      </div>
      <button
        onClick={(e) => { e.stopPropagation(); onDelete(); }}
        style={{
          background: "none", border: "none", color: "#5a6585",
          cursor: "pointer", fontSize: "14px", padding: "2px 4px",
          borderRadius: "4px", transition: "color 0.2s", flexShrink: 0,
        }}
        onMouseEnter={(e) => (e.currentTarget.style.color = "#ef4444")}
        onMouseLeave={(e) => (e.currentTarget.style.color = "#5a6585")}
      >✕</button>
    </div>
  </div>
);

// ── Summary Content Viewer ────────────────────────────────────────────────────
const SummaryContent: React.FC<{ summary: SummaryDetail }> = ({ summary }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(summary.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const parseBold = (str: string): React.ReactNode[] => {
    const parts = str.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, j) =>
      part.startsWith("**") && part.endsWith("**")
        ? <strong key={j} style={{ color: "#e2e8f0", fontWeight: 700 }}>{part.slice(2, -2)}</strong>
        : <span key={j}>{part}</span>
    );
  };

  const renderContent = (text: string) => {
    const lines = text.split("\n");
    const elements: React.ReactNode[] = [];
    let numberedItems: { num: string; content: string }[] = [];
    let bulletItems: string[] = [];

    const flushNumbered = (key: string) => {
      if (numberedItems.length === 0) return;
      elements.push(
        <div key={key} style={{ margin: "16px 0", display: "flex", flexDirection: "column", gap: "10px" }}>
          {numberedItems.map((item, idx) => (
            <div key={idx} style={{ display: "flex", gap: "14px", alignItems: "flex-start" }}>
              <div style={{
                minWidth: "28px", height: "28px", borderRadius: "8px",
                background: "linear-gradient(135deg, rgba(79,110,247,0.3), rgba(124,58,237,0.3))",
                border: "1px solid rgba(79,110,247,0.4)",
                color: "#a5b4fc", fontSize: "12px", fontWeight: 800,
                display: "flex", alignItems: "center", justifyContent: "center",
                flexShrink: 0, fontFamily: "'Georgia', serif",
              }}>
                {item.num}
              </div>
              <p style={{
                margin: 0, color: "#cbd5e1", lineHeight: "1.75",
                fontSize: "14.5px", fontFamily: "'Georgia', 'Times New Roman', serif",
                flex: 1, paddingTop: "3px",
              }}>
                {parseBold(item.content)}
              </p>
            </div>
          ))}
        </div>
      );
      numberedItems = [];
    };

    const flushBullets = (key: string) => {
      if (bulletItems.length === 0) return;
      elements.push(
        <div key={key} style={{ margin: "12px 0", display: "flex", flexDirection: "column", gap: "8px" }}>
          {bulletItems.map((item, idx) => (
            <div key={idx} style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
              <div style={{
                width: "6px", height: "6px", borderRadius: "50%",
                background: "#6366f1", flexShrink: 0, marginTop: "9px",
              }} />
              <p style={{
                margin: 0, color: "#cbd5e1", lineHeight: "1.75",
                fontSize: "14.5px", fontFamily: "'Georgia', 'Times New Roman', serif",
                flex: 1,
              }}>
                {parseBold(item)}
              </p>
            </div>
          ))}
        </div>
      );
      bulletItems = [];
    };

    lines.forEach((line, i) => {
      const trimmed = line.trim();
      const key = `line-${i}`;

      if (!trimmed) {
        flushNumbered(`fn-${i}`);
        flushBullets(`fb-${i}`);
        elements.push(<div key={key} style={{ height: "6px" }} />);
        return;
      }

      // Headings
      if (trimmed.startsWith("### ")) {
        flushNumbered(`fn-${i}`); flushBullets(`fb-${i}`);
        elements.push(
          <h3 key={key} style={{
            fontFamily: "'Georgia', serif", fontSize: "16px", fontWeight: 700,
            color: "#e2e8f0", margin: "28px 0 10px", letterSpacing: "-0.2px",
            borderLeft: "3px solid #6366f1", paddingLeft: "12px",
          }}>{trimmed.slice(4)}</h3>
        );
        return;
      }
      if (trimmed.startsWith("## ")) {
        flushNumbered(`fn-${i}`); flushBullets(`fb-${i}`);
        elements.push(
          <h2 key={key} style={{
            fontFamily: "'Georgia', serif", fontSize: "19px", fontWeight: 700,
            color: "#f1f5f9", margin: "32px 0 12px", letterSpacing: "-0.3px",
          }}>{trimmed.slice(3)}</h2>
        );
        return;
      }
      if (trimmed.startsWith("# ")) {
        flushNumbered(`fn-${i}`); flushBullets(`fb-${i}`);
        elements.push(
          <h1 key={key} style={{
            fontFamily: "'Georgia', serif", fontSize: "22px", fontWeight: 700,
            color: "#f8fafc", margin: "0 0 20px", letterSpacing: "-0.5px",
          }}>{trimmed.slice(2)}</h1>
        );
        return;
      }

      // Numbered list
      const numMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
      if (numMatch) {
        flushBullets(`fb-${i}`);
        numberedItems.push({ num: numMatch[1], content: numMatch[2] });
        return;
      }

      // Bullet
      if (trimmed.startsWith("- ") || trimmed.startsWith("• ") || trimmed.startsWith("* ")) {
        flushNumbered(`fn-${i}`);
        bulletItems.push(trimmed.slice(2));
        return;
      }

      // Bold-only line → section label
      if (trimmed.startsWith("**") && trimmed.endsWith("**") && !trimmed.slice(2, -2).includes("**")) {
        flushNumbered(`fn-${i}`); flushBullets(`fb-${i}`);
        elements.push(
          <p key={key} style={{
            fontFamily: "'Georgia', serif", fontSize: "15px", fontWeight: 700,
            color: "#a5b4fc", margin: "20px 0 8px", letterSpacing: "0.2px",
          }}>{trimmed.slice(2, -2)}</p>
        );
        return;
      }

      // Regular paragraph
      flushNumbered(`fn-${i}`); flushBullets(`fb-${i}`);
      elements.push(
        <p key={key} style={{
          fontFamily: "'Georgia', 'Times New Roman', serif",
          fontSize: "15px", color: "#cbd5e1", lineHeight: "1.85",
          margin: "0 0 14px", letterSpacing: "0.1px",
        }}>
          {parseBold(trimmed)}
        </p>
      );
    });

    // Flush any remaining
    flushNumbered("fn-end");
    flushBullets("fb-end");

    return elements;
  };

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      {/* Header */}
      <div style={{
        display: "flex", justifyContent: "space-between", alignItems: "flex-start",
        marginBottom: "24px", paddingBottom: "20px",
        borderBottom: "1px solid rgba(255,255,255,0.08)",
      }}>
        <div style={{ flex: 1, minWidth: 0, paddingRight: "16px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
            <StatusBadge status={summary.generation_status} />
            <span style={{ fontSize: "11px", color: "#5a6585" }}>
              {summary.source_type === "pdf" ? "📄 PDF" : summary.source_type === "topic" ? "✏️ Topic" : "📁 File"}
            </span>
            {summary.vector_chunk_count > 0 && (
              <span style={{ fontSize: "11px", color: "#5a6585" }}>
                · {summary.vector_chunk_count} chunks
              </span>
            )}
          </div>
          <h2 style={{
            margin: 0, fontSize: "22px", color: "#f1f5f9", fontWeight: 700,
            fontFamily: "'Georgia', serif", letterSpacing: "-0.4px", lineHeight: "1.3",
          }}>
            {summary.title || summary.topic}
          </h2>
          <p style={{ margin: "6px 0 0", fontSize: "12px", color: "#4a5275", fontFamily: "sans-serif" }}>
            {new Date(summary.created_at).toLocaleString()}
          </p>
        </div>
        <button
          onClick={handleCopy}
          style={{
            background: copied ? "rgba(34,197,94,0.15)" : "rgba(255,255,255,0.05)",
            border: `1px solid ${copied ? "#22c55e" : "rgba(255,255,255,0.1)"}`,
            color: copied ? "#22c55e" : "#64748b",
            padding: "8px 16px", borderRadius: "8px", cursor: "pointer",
            fontSize: "12px", fontWeight: 600, transition: "all 0.2s",
            whiteSpace: "nowrap", flexShrink: 0, fontFamily: "sans-serif",
          }}
        >
          {copied ? "✓ Copied!" : "Copy"}
        </button>
      </div>

      {/* Key points strip */}
      {summary.key_points?.length > 0 && (
        <div style={{
          background: "rgba(99,102,241,0.06)",
          border: "1px solid rgba(99,102,241,0.18)",
          borderRadius: "14px", padding: "16px 20px", marginBottom: "28px",
        }}>
          <p style={{
            margin: "0 0 12px", fontSize: "10px", color: "#6366f1",
            fontWeight: 800, letterSpacing: "1.5px", fontFamily: "sans-serif",
          }}>
            KEY POINTS
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {summary.key_points.map((pt, i) => (
              <div key={i} style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
                <span style={{
                  color: "#6366f1", fontWeight: 800, fontSize: "13px",
                  flexShrink: 0, fontFamily: "sans-serif", marginTop: "1px",
                }}>{i + 1}.</span>
                <p style={{
                  margin: 0, color: "#94a3b8", fontSize: "13.5px",
                  lineHeight: "1.6", fontFamily: "'Georgia', serif",
                }}>{pt}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Content */}
      <div style={{ flex: 1, overflow: "auto", paddingRight: "8px" }}>
        {summary.content
          ? renderContent(summary.content)
          : (
            <p style={{ color: "#5a6585", fontStyle: "italic", textAlign: "center", paddingTop: "40px" }}>
              {summary.generation_status === "pending" ? "⏳ Generating…" : "No content."}
            </p>
          )}
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400;0,600;0,700;1,400&display=swap');
      `}</style>
    </div>
  );
};

// ── Main Page ─────────────────────────────────────────────────────────────────
const AISummaryPage: React.FC = () => {
  const {
    summaries, currentSummary, materials,
    isGenerating, isLoading, isLoadingMaterials, error,
    selectedMaterialId, extraInstructions,
    fetchSummaries, fetchMaterials, loadSummary,
    setSelectedMaterial, setExtraInstructions,
    generateFromMaterial, deleteSummary,
    setCurrentSummary, clearError,
  } = useSummaryStore();

  const [modalOpen,    setModalOpen]    = useState(false);
  const [tempSelected, setTempSelected] = useState<number | null>(null);

  useEffect(() => {
    fetchSummaries();
  }, []);

  const selectedMaterial = materials.find((m) => m.id === selectedMaterialId);

  const handleOpenModal = () => {
    fetchMaterials();               // always refresh list
    setTempSelected(selectedMaterialId);
    setModalOpen(true);
  };

  const handleConfirm = () => {
    setSelectedMaterial(tempSelected);
    setModalOpen(false);
  };

  const handleClickHistory = (s: SummaryListItem) => {
    loadSummary(s.id);
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(135deg, #060b1a 0%, #0a0f22 50%, #06101f 100%)",
      color: "#e8eaf6",
      fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
      display: "flex", flexDirection: "column",
    }}>
      {/* Modal */}
      {modalOpen && (
        <PDFPickerModal
          materials={materials}
          isLoading={isLoadingMaterials}
          selectedId={tempSelected}
          onSelect={(m) => setTempSelected(m.id)}
          onConfirm={handleConfirm}
          onClose={() => setModalOpen(false)}
        />
      )}

      {/* Top bar */}
      <div style={{
        padding: "20px 32px", borderBottom: "1px solid rgba(255,255,255,0.07)",
        display: "flex", alignItems: "center", gap: "12px",
        background: "rgba(255,255,255,0.02)", backdropFilter: "blur(12px)",
      }}>
        <div style={{
          width: "36px", height: "36px",
          background: "linear-gradient(135deg, #4f6ef7, #7c3aed)",
          borderRadius: "10px", fontSize: "18px",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>✨</div>
        <div>
          <h1 style={{ margin: 0, fontSize: "18px", fontWeight: 700, color: "#e8eaf6" }}>
            AI Summary Generator
          </h1>
          <p style={{ margin: 0, fontSize: "12px", color: "#5a6585" }}>
            Select a PDF from your materials and generate an AI-powered summary
          </p>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div style={{
          margin: "16px 32px 0", padding: "12px 16px",
          background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.3)",
          borderRadius: "10px", display: "flex", justifyContent: "space-between",
          alignItems: "center", fontSize: "14px", color: "#fca5a5",
        }}>
          <span>⚠ {error}</span>
          <button onClick={clearError} style={{ background: "none", border: "none", color: "#fca5a5", cursor: "pointer", fontSize: "18px" }}>×</button>
        </div>
      )}

      {/* Layout */}
      <div style={{
        flex: 1, display: "grid",
        gridTemplateColumns: "300px 1fr 280px",
        overflow: "hidden", minHeight: 0,
      }}>

        {/* LEFT: Controls */}
        <div style={{
          borderRight: "1px solid rgba(255,255,255,0.07)",
          padding: "24px 20px", overflowY: "auto",
          display: "flex", flexDirection: "column", gap: "20px",
        }}>

          {/* PDF selector */}
          <section>
            <label style={{ fontSize: "11px", color: "#5a6585", fontWeight: 700, letterSpacing: "0.8px", display: "block", marginBottom: "10px" }}>
              STUDY MATERIAL
            </label>

            {selectedMaterial ? (
              <div style={{
                padding: "12px 14px", marginBottom: "10px",
                background: "rgba(79,110,247,0.08)",
                border: "1px solid rgba(79,110,247,0.25)", borderRadius: "12px",
                display: "flex", alignItems: "center", gap: "10px",
              }}>
                <span style={{ fontSize: "22px" }}>📄</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{
                    margin: 0, fontSize: "13px", fontWeight: 600, color: "#a5b4fc",
                    whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                  }}>{selectedMaterial.title}</p>
                  <p style={{ margin: "2px 0 0", fontSize: "11px", color: "#5a6585" }}>
                    {selectedMaterial.subject}
                    {selectedMaterial.semester ? ` · Sem ${selectedMaterial.semester}` : ""}
                  </p>
                </div>
              </div>
            ) : (
              <div style={{
                padding: "14px", marginBottom: "10px",
                background: "rgba(255,255,255,0.02)",
                border: "1px dashed rgba(255,255,255,0.12)", borderRadius: "12px",
                textAlign: "center", color: "#3a4265", fontSize: "13px",
              }}>
                No PDF selected yet
              </div>
            )}

            {/* Browse button */}
            <button
              onClick={handleOpenModal}
              style={{
                width: "100%", padding: "11px", borderRadius: "10px",
                border: "1px solid rgba(79,110,247,0.4)",
                background: "rgba(79,110,247,0.1)", color: "#a5b4fc",
                fontSize: "13px", fontWeight: 600, cursor: "pointer",
                transition: "all 0.2s",
                display: "flex", alignItems: "center", justifyContent: "center", gap: "6px",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(79,110,247,0.2)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(79,110,247,0.1)"; }}
            >
              📂 {selectedMaterial ? "Change PDF" : "Browse My PDFs"}
            </button>
          </section>

          {/* Extra instructions */}
          <section>
            <label style={{ fontSize: "11px", color: "#5a6585", fontWeight: 700, letterSpacing: "0.8px", display: "block", marginBottom: "8px" }}>
              EXTRA INSTRUCTIONS <span style={{ color: "#3a4265", fontWeight: 400 }}>(optional)</span>
            </label>
            <textarea
              value={extraInstructions}
              onChange={(e) => setExtraInstructions(e.target.value)}
              placeholder="e.g. Focus on chapter 3, simplify for beginners, use bullet points..."
              rows={4}
              style={{
                width: "100%", background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(255,255,255,0.12)", color: "#e8eaf6",
                borderRadius: "10px", padding: "10px 12px", fontSize: "13px",
                outline: "none", resize: "vertical", boxSizing: "border-box",
                fontFamily: "inherit", lineHeight: "1.5",
              }}
            />
          </section>

          {/* Generate button */}
          <button
            onClick={generateFromMaterial}
            disabled={!selectedMaterialId || isGenerating}
            style={{
              width: "100%", padding: "14px", borderRadius: "12px", border: "none",
              background: selectedMaterialId && !isGenerating
                ? "linear-gradient(135deg, #4f6ef7 0%, #7c3aed 100%)"
                : "rgba(255,255,255,0.06)",
              color: selectedMaterialId && !isGenerating ? "#fff" : "#4a5275",
              fontSize: "14px", fontWeight: 700, letterSpacing: "0.5px",
              cursor: selectedMaterialId && !isGenerating ? "pointer" : "not-allowed",
              transition: "all 0.2s",
            }}
          >
            {isGenerating ? (
              <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
                <span style={{ animation: "spin 1s linear infinite", display: "inline-block" }}>⟳</span>
                Generating…
              </span>
            ) : "✨ Generate Summary"}
          </button>

          {!selectedMaterialId && (
            <p style={{ textAlign: "center", fontSize: "12px", color: "#3a4265", margin: "-10px 0 0" }}>
              Click "Browse My PDFs" to get started
            </p>
          )}
        </div>

        {/* CENTRE: Output */}
        <div style={{ padding: "24px 28px", overflowY: "auto" }}>
          {isGenerating ? (
            <div style={{
              height: "100%", display: "flex", flexDirection: "column",
              alignItems: "center", justifyContent: "center", gap: "16px",
            }}>
              <div style={{
                width: "56px", height: "56px",
                border: "3px solid rgba(79,110,247,0.2)",
                borderTopColor: "#4f6ef7", borderRadius: "50%",
                animation: "spin 0.8s linear infinite",
              }} />
              <div style={{ textAlign: "center" }}>
                <p style={{ margin: 0, fontSize: "16px", color: "#8892b0", fontWeight: 600 }}>
                  Generating summary…
                </p>
                <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#5a6585" }}>
                  Pulling content from vector database
                </p>
              </div>
            </div>
          ) : isLoading ? (
            <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#5a6585" }}>
              Loading…
            </div>
          ) : currentSummary ? (
            <SummaryContent summary={currentSummary} />
          ) : (
            <div style={{
              height: "100%", display: "flex", flexDirection: "column",
              alignItems: "center", justifyContent: "center", gap: "12px", color: "#3a4265",
            }}>
              <div style={{ fontSize: "52px", opacity: 0.25 }}>✨</div>
              <p style={{ margin: 0, fontSize: "15px", color: "#5a6585" }}>
                Your summary will appear here
              </p>
              <p style={{ margin: 0, fontSize: "13px" }}>
                Browse PDFs → Select → Generate
              </p>
            </div>
          )}
        </div>

        {/* RIGHT: History */}
        <div style={{
          borderLeft: "1px solid rgba(255,255,255,0.07)",
          padding: "24px 16px", overflowY: "auto",
          background: "rgba(0,0,0,0.2)",
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
            <h3 style={{ margin: 0, fontSize: "11px", color: "#5a6585", fontWeight: 700, letterSpacing: "0.8px" }}>
              HISTORY ({summaries.length})
            </h3>
            {isLoading && <span style={{ fontSize: "11px", color: "#5a6585" }}>Loading…</span>}
          </div>

          {summaries.length === 0 && !isLoading ? (
            <p style={{ textAlign: "center", color: "#3a4265", fontSize: "13px", marginTop: "40px" }}>
              No summaries yet
            </p>
          ) : (
            summaries.map((s) => (
              <HistoryCard
                key={s.id}
                summary={s}
                isActive={currentSummary?.id === s.id}
                onClick={() => handleClickHistory(s)}
                onDelete={() => deleteSummary(s.id)}
              />
            ))
          )}
        </div>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        select option, textarea { background: #0f1628; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 4px; }
        textarea::placeholder { color: #3a4265; }
        input::placeholder { color: #3a4265; }
      `}</style>
    </div>
  );
};

export default AISummaryPage;