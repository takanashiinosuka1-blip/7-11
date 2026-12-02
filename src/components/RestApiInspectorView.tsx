import React, { useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Database,
  FileCode2,
  Layers,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  Server,
  ShieldCheck,
  Terminal,
  Trash2,
  AlertTriangle,
  X,
} from 'lucide-react';
import {
  AuthRole,
  HttpMethod,
  REST_API_FUNCTIONS,
  REST_API_QUICK_PRESETS,
  RestApiDbState,
  RestApiQuickPreset,
  RestApiTrafficLog,
} from '../utils/restApiEngine.ts';

interface RestApiInspectorViewProps {
  apiDb: RestApiDbState;
  trafficLogs: RestApiTrafficLog[];
  onExecuteApi: (req: {
    method: HttpMethod;
    url: string;
    authRole: AuthRole;
    body: Record<string, unknown> | null;
    sourceUi?: string;
  }) => RestApiTrafficLog;
  onResetApiDb: () => void;
  onClearLogs: () => void;
  onBackToStorefront: () => void;
}

const METHOD_BADGE_STYLES: Record<HttpMethod, string> = {
  GET: 'bg-sky-100 text-sky-900 border-sky-300',
  POST: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  PUT: 'bg-amber-100 text-amber-950 border-amber-300',
  PATCH: 'bg-orange-100 text-orange-900 border-orange-300',
  DELETE: 'bg-rose-100 text-rose-900 border-rose-300',
};

function getStatusBadgeStyle(status: number): string {
  if (status >= 200 && status < 300) {
    return 'bg-[#059669] text-white border-[#047857]';
  }
  if (status === 409 || status >= 500) {
    return 'bg-[#DC2626] text-white border-red-800';
  }
  return 'bg-[#EA580C] text-white border-orange-700';
}

export const RestApiInspectorView: React.FC<RestApiInspectorViewProps> = ({
  apiDb,
  trafficLogs,
  onExecuteApi,
  onResetApiDb,
  onClearLogs,
  onBackToStorefront,
}) => {
  const [subTab, setSubTab] = useState<'live' | 'catalog' | 'database'>('live');

  // Request Builder State
  const [method, setMethod] = useState<HttpMethod>('GET');
  const [url, setUrl] = useState<string>('/api/products');
  const [authRole, setAuthRole] = useState<AuthRole>('staff');
  const [bodyText, setBodyText] = useState<string>('');
  const [jsonError, setJsonError] = useState<string | null>(null);

  // Traffic Filters & Selection
  const [methodFilter, setMethodFilter] = useState<'ALL' | HttpMethod>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | '2xx' | '4xx'>('ALL');
  const [selectedLogId, setSelectedLogId] = useState<string | null>(
    trafficLogs[0]?.id ?? null
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Server DB Product CRUD State (Add / Edit / Delete directly in Tab 3)
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [newProdName, setNewProdName] = useState('');
  const [newProdCategory, setNewProdCategory] = useState('toasties');
  const [newProdPrice, setNewProdPrice] = useState('25');
  const [newProdStock, setNewProdStock] = useState('15');
  const [dbFormError, setDbFormError] = useState<string | null>(null);

  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [editProdName, setEditProdName] = useState('');
  const [editProdCategory, setEditProdCategory] = useState('toasties');
  const [editProdPrice, setEditProdPrice] = useState('0');
  const [editProdStock, setEditProdStock] = useState('0');

  const DB_CATEGORY_OPTIONS = [
    { value: 'toasties', label: 'แซนวิช & เบเกอรี่ (toasties)' },
    { value: 'ready_meals', label: 'ข้าวกล่องพร้อมทาน (ready_meals)' },
    { value: 'all_cafe', label: 'All Café เครื่องดื่มสด (all_cafe)' },
    { value: 'snacks', label: 'ขนม & ไอศกรีม (snacks)' },
    { value: 'beverages', label: 'น้ำดื่ม & เครื่องดื่ม (beverages)' },
    { value: 'daily_essentials', label: 'ของใช้ในบ้าน (daily_essentials)' },
  ];

  const handleDbAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    setDbFormError(null);
    const trimmedName = newProdName.trim();
    const priceNum = Number(newProdPrice);
    const stockNum = Number(newProdStock);
    if (!trimmedName) {
      setDbFormError('กรุณากรอกชื่อสินค้า');
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum < 0 || !Number.isFinite(stockNum) || stockNum < 0) {
      setDbFormError('ราคาและจำนวนสต็อกต้องเป็นตัวเลขตั้งแต่ 0 ขึ้นไป');
      return;
    }
    const log = onExecuteApi({
      method: 'POST',
      url: '/api/products',
      authRole: 'staff',
      body: {
        name: trimmedName,
        category: newProdCategory,
        price: priceNum,
        stock: Math.floor(stockNum),
      },
      sourceUi: 'Server DB Manager',
    });
    setSelectedLogId(log.id);
    if (log.statusCode === 201) {
      setNewProdName('');
      setNewProdPrice('25');
      setNewProdStock('15');
      setIsAddProductOpen(false);
    }
  };

  const handleStartEditDbProduct = (p: RestApiDbState['products'][number]) => {
    setDbFormError(null);
    setEditingProductId(p.id);
    setEditProdName(p.name);
    setEditProdCategory(p.category);
    setEditProdPrice(String(p.price));
    setEditProdStock(String(p.stock));
  };

  const handleSaveEditDbProduct = (productId: number) => {
    setDbFormError(null);
    const trimmedName = editProdName.trim();
    const priceNum = Number(editProdPrice);
    const stockNum = Number(editProdStock);
    if (!trimmedName || !Number.isFinite(priceNum) || priceNum < 0 || !Number.isFinite(stockNum) || stockNum < 0) {
      setDbFormError('ข้อมูลแก้ไขไม่ถูกต้อง: กรุณาตรวจสอบชื่อ ราคา และสต็อก');
      return;
    }
    const log = onExecuteApi({
      method: 'PUT',
      url: `/api/products/${productId}`,
      authRole: 'staff',
      body: {
        name: trimmedName,
        category: editProdCategory,
        price: priceNum,
        stock: Math.floor(stockNum),
      },
      sourceUi: 'Server DB Manager',
    });
    setSelectedLogId(log.id);
    if (log.statusCode === 200) {
      setEditingProductId(null);
    }
  };

  const handleDeleteDbProduct = (productId: number) => {
    const log = onExecuteApi({
      method: 'DELETE',
      url: `/api/products/${productId}`,
      authRole: 'staff',
      body: null,
      sourceUi: 'Server DB Manager',
    });
    setSelectedLogId(log.id);
    if (editingProductId === productId) {
      setEditingProductId(null);
    }
  };

  const selectedLog =
    trafficLogs.find((l) => l.id === selectedLogId) || trafficLogs[0] || null;

  const filteredLogs = trafficLogs.filter((log) => {
    if (methodFilter !== 'ALL' && log.method !== methodFilter) return false;
    if (statusFilter === '2xx' && (log.statusCode < 200 || log.statusCode >= 300)) {
      return false;
    }
    if (statusFilter === '4xx' && log.statusCode < 400) {
      return false;
    }
    return true;
  });

  const successCount = trafficLogs.filter(
    (l) => l.statusCode >= 200 && l.statusCode < 300
  ).length;
  const errorCount = trafficLogs.filter((l) => l.statusCode >= 400).length;
  const latestLog = trafficLogs[0];

  const handleSendCustomRequest = (e: React.FormEvent) => {
    e.preventDefault();
    setJsonError(null);

    let parsedBody: Record<string, unknown> | null = null;
    if (method !== 'GET' && method !== 'DELETE' && bodyText.trim()) {
      try {
        const parsed = JSON.parse(bodyText);
        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
          setJsonError('JSON Body ต้องเป็น Object { ... }');
          return;
        }
        parsedBody = parsed as Record<string, unknown>;
      } catch {
        setJsonError('รูปแบบ JSON ไม่ถูกต้อง กรุณาตรวจสอบเครื่องหมายปีกกาและคอมมา');
        return;
      }
    }

    const log = onExecuteApi({
      method,
      url: url.trim() || '/api/products',
      authRole,
      body: parsedBody,
      sourceUi: 'REST API Simulator (Custom)',
    });
    setSelectedLogId(log.id);
  };

  const handleRunPreset = (preset: RestApiQuickPreset) => {
    setJsonError(null);
    setMethod(preset.method);
    setUrl(preset.url);
    setAuthRole(preset.authRole);
    setBodyText(preset.body ? JSON.stringify(preset.body, null, 2) : '');
    const log = onExecuteApi({
      method: preset.method,
      url: preset.url,
      authRole: preset.authRole,
      body: preset.body,
      sourceUi: `Quick Preset #${preset.number}`,
    });
    setSelectedLogId(log.id);
    setSubTab('live');
  };

  const handleCopyJson = (text: string, id: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="space-y-5" data-enter>
      {/* Top Backend Architecture Header */}
      <section className="bg-slate-900 text-white rounded-2xl border border-slate-800 p-5 shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-1 rounded-md bg-[#059669] text-white text-xs font-extrabold tracking-wide flex items-center gap-1.5">
                <Server className="w-3.5 h-3.5" />
                <span>BACKEND REST API MODE</span>
              </span>
              <span className="text-xs font-semibold text-emerald-300">
                Client (React UI) ⇄ REST API (JSON) ⇄ Server & SQL DB
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
              ระบบติดตามการรับส่งข้อมูลหลังบ้าน REST API (HTTP & Status Code)
            </h1>
            <p className="text-xs sm:text-sm text-slate-300">
              แสดงผลรหัสสถานะจริง (เช่น <strong className="text-emerald-300">200</strong>,{' '}
              <strong className="text-emerald-300">201</strong>,{' '}
              <strong className="text-amber-300">400 / 401 / 403 / 404</strong>,{' '}
              <strong className="text-rose-300">409</strong>) พร้อมคำสั่ง{' '}
              <strong className="text-white">GET, POST, PUT, PATCH, DELETE</strong> จากทั้งหน้าเว็บและห้องจำลอง
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <button
              type="button"
              onClick={onResetApiDb}
              className="taste-btn px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-bold flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
              <span>รีเซ็ตฐานข้อมูลจำลอง</span>
            </button>
            <button
              type="button"
              onClick={onBackToStorefront}
              className="taste-btn px-3.5 py-2 rounded-lg bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-extrabold flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>กลับหน้าหน้าร้าน</span>
            </button>
          </div>
        </div>

        {/* Numeric KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-slate-800">
          <div className="bg-slate-800/80 rounded-xl p-3 border border-slate-700/80">
            <div className="text-[11px] font-semibold text-slate-400">
              คำสั่ง REST API ทั้งหมด
            </div>
            <div className="text-xl font-extrabold text-white mt-0.5 tabular-nums">
              {trafficLogs.length} <span className="text-xs font-medium text-slate-400">Requests</span>
            </div>
          </div>

          <div className="bg-emerald-950/60 rounded-xl p-3 border border-emerald-800/60">
            <div className="text-[11px] font-semibold text-emerald-300">
              สำเร็จ (200 / 201)
            </div>
            <div className="text-xl font-extrabold text-emerald-400 mt-0.5 tabular-nums">
              {successCount} <span className="text-xs font-medium text-emerald-300/80">2xx OK</span>
            </div>
          </div>

          <div className="bg-rose-950/50 rounded-xl p-3 border border-rose-800/60">
            <div className="text-[11px] font-semibold text-rose-300">
              แจ้งเตือน / ขัดแย้ง (4xx)
            </div>
            <div className="text-xl font-extrabold text-rose-400 mt-0.5 tabular-nums">
              {errorCount} <span className="text-xs font-medium text-rose-300/80">4xx Errors</span>
            </div>
          </div>

          <div className="bg-slate-800/80 rounded-xl p-3 border border-slate-700/80">
            <div className="text-[11px] font-semibold text-slate-400">
              สถานะล่าสุด (Latest Code)
            </div>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              {latestLog ? (
                <>
                  <span
                    className={`px-2 py-0.5 rounded font-extrabold text-sm tabular-nums ${getStatusBadgeStyle(
                      latestLog.statusCode
                    )}`}
                  >
                    {latestLog.statusCode}
                  </span>
                  <span className="text-[11px] sm:text-xs font-bold text-slate-200 leading-tight">
                    {latestLog.method} {latestLog.statusText}
                  </span>
                </>
              ) : (
                <span className="text-xs text-slate-400">ยังไม่มีรายการ</span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Sub-Navigation Tabs inside Backend Mode */}
      <div className="flex items-center justify-between gap-3 flex-wrap bg-white rounded-xl border border-slate-200 p-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setSubTab('live')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
              subTab === 'live'
                ? 'bg-[#059669] text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>หน้าจอรับส่ง REST API & ทดสอบยิง ({trafficLogs.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('catalog')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
              subTab === 'catalog'
                ? 'bg-[#059669] text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>ตาราง 13 ฟังก์ชัน (5 ระบบย่อย)</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('database')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
              subTab === 'database'
                ? 'bg-[#059669] text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Database className="w-4 h-4" />
            <span>ฐานข้อมูลจำลอง Server DB ({apiDb.products.length} สินค้า)</span>
          </button>
        </div>

        <div className="text-xs text-slate-500 px-2 flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-[#059669]" />
          <span>ทุกการกดหน้าร้านจะถูกบันทึก Log อัตโนมัติที่นี่</span>
        </div>
      </div>

      {/* TAB 1: COMPACT QUICK PRESETS STRIP + LIVE TRAFFIC + REQUEST BUILDER */}
      {subTab === 'live' && (
        <div className="space-y-4">
          {/* Compact Quick Presets Strip (keeps Live Traffic & Inspector above the fold) */}
          <section className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <h2 className="text-xs sm:text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Terminal className="w-4 h-4 text-[#EA580C]" />
                <span>ทดสอบยิง API ด่วน (12 Quick Presets · เลื่อนซ้าย-ขวาได้)</span>
              </h2>
              <span className="text-[11px] text-slate-500">
                คลิกเพื่อส่ง HTTP Request จริง (200 / 201 / 403 / 404 / 409)
              </span>
            </div>

            <div className="flex items-stretch gap-2.5 overflow-x-auto pb-1.5 snap-x">
              {REST_API_QUICK_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleRunPreset(preset)}
                  className="taste-card snap-start shrink-0 w-52 text-left p-2.5 rounded-xl bg-slate-50 hover:bg-white border border-slate-200 hover:border-[#059669] flex flex-col justify-between gap-1.5"
                >
                  <div className="flex items-center justify-between gap-1 w-full">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold border ${
                        METHOD_BADGE_STYLES[preset.method]
                      }`}
                    >
                      {preset.method}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold tabular-nums border ${getStatusBadgeStyle(
                        preset.expectedStatus
                      )}`}
                    >
                      {preset.expectedStatus}
                    </span>
                  </div>
                  <div>
                    <div className="text-xs font-extrabold text-slate-900 truncate">
                      #{preset.number} {preset.label}
                    </div>
                    <div className="text-[10px] font-mono text-slate-600 truncate">
                      {preset.url}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Main Split: Left (Request Builder + Selected Inspector) & Right (Live HTTP Traffic Stream) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left Column (5 cols): Custom Request Builder + Selected 3-Tier Trace */}
            <div className="lg:col-span-5 space-y-5">
              <form
                onSubmit={handleSendCustomRequest}
                className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                    <Send className="w-4 h-4 text-[#059669]" />
                    <span>ส่งคำขอ REST API ด้วยตัวเอง (Request Builder)</span>
                  </h2>
                </div>

                <div className="flex gap-2">
                  <label className="sr-only" htmlFor="api-method-select">
                    HTTP Method
                  </label>
                  <select
                    id="api-method-select"
                    value={method}
                    onChange={(e) => setMethod(e.target.value as HttpMethod)}
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-slate-50 text-xs font-extrabold text-slate-900"
                  >
                    <option value="GET">GET</option>
                    <option value="POST">POST</option>
                    <option value="PUT">PUT</option>
                    <option value="PATCH">PATCH</option>
                    <option value="DELETE">DELETE</option>
                  </select>

                  <label className="sr-only" htmlFor="api-url-input">
                    API Endpoint URL
                  </label>
                  <input
                    id="api-url-input"
                    type="text"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="/api/products"
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono text-slate-900 bg-white focus:border-[#059669] focus:outline-hidden"
                  />
                </div>

                <div>
                  <label
                    htmlFor="api-auth-select"
                    className="block text-[11px] font-bold text-slate-700 mb-1"
                  >
                    สิทธิ์ผู้ส่งคำขอ (Authorization Header)
                  </label>
                  <select
                    id="api-auth-select"
                    value={authRole}
                    onChange={(e) => setAuthRole(e.target.value as AuthRole)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 bg-white"
                  >
                    <option value="none">ไม่มี Token (Public / ทดสอบ 401)</option>
                    <option value="user">Bearer &lt;user_token&gt; (ลูกค้าทั่วไป)</option>
                    <option value="staff">Bearer &lt;staff_token&gt; (พนักงานร้าน 7-11)</option>
                  </select>
                </div>

                {method !== 'GET' && method !== 'DELETE' && (
                  <div>
                    <label
                      htmlFor="api-body-textarea"
                      className="block text-[11px] font-bold text-slate-700 mb-1"
                    >
                      JSON Request Body
                    </label>
                    <textarea
                      id="api-body-textarea"
                      rows={5}
                      value={bodyText}
                      onChange={(e) => setBodyText(e.target.value)}
                      placeholder='{ "stock": 10 }'
                      className="w-full p-2.5 rounded-lg border border-slate-300 font-mono text-xs text-slate-900 bg-slate-50 focus:border-[#059669] focus:outline-hidden"
                    />
                  </div>
                )}

                {jsonError && (
                  <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{jsonError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="taste-btn w-full py-2.5 px-4 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-extrabold flex items-center justify-center gap-2"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>ยิงคำสั่ง {method} ทันที</span>
                </button>
              </form>

              {/* Selected Request/Response Inspector */}
              {selectedLog && (
                <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-extrabold border ${
                          METHOD_BADGE_STYLES[selectedLog.method]
                        }`}
                      >
                        {selectedLog.method}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded text-xs font-extrabold tabular-nums border ${getStatusBadgeStyle(
                          selectedLog.statusCode
                        )}`}
                      >
                        {selectedLog.statusCode} {selectedLog.statusText}
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                      {selectedLog.fnCode} · {selectedLog.latencyMs} ms
                    </span>
                  </div>

                  <div className="font-mono text-xs font-bold text-slate-900 bg-slate-100 px-3 py-2 rounded-lg break-all">
                    {selectedLog.url}
                  </div>

                  {/* 3-Tier Trace Breakdown */}
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 space-y-2 text-xs">
                    <div className="font-extrabold text-emerald-950 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-[#059669]" />
                      <span>เส้นทาง 3 ชั้น (Client → REST API → Server & SQL)</span>
                    </div>

                    <div className="space-y-1.5 text-[11px]">
                      <div className="bg-white rounded-lg p-2 border border-slate-200">
                        <span className="font-extrabold text-slate-900">1. Client UI: </span>
                        <span className="text-slate-700">{selectedLog.tierTrace.clientAction}</span>
                      </div>
                      <div className="bg-white rounded-lg p-2 border border-slate-200">
                        <span className="font-extrabold text-slate-900">2. REST API Middleware: </span>
                        <span className="font-mono text-slate-700">
                          {selectedLog.tierTrace.middlewares.join(' → ')}
                        </span>
                      </div>
                      <div className="bg-white rounded-lg p-2 border border-slate-200">
                        <span className="font-extrabold text-slate-900">3. Server & SQL: </span>
                        <span className="text-slate-700">{selectedLog.tierTrace.serverController}</span>
                        <div className="mt-1 font-mono text-[10px] text-emerald-900 bg-emerald-50 px-2 py-1 rounded break-all">
                          {selectedLog.tierTrace.sqlPreview}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Request Payload JSON */}
                  {selectedLog.requestBody && (
                    <div className="space-y-1">
                      <div className="text-[11px] font-extrabold text-slate-700">
                        HTTP Request Body (Client → REST API)
                      </div>
                      <pre className="p-2.5 rounded-lg bg-slate-900 text-sky-200 font-mono text-[11px] overflow-x-auto max-h-36">
                        {JSON.stringify(selectedLog.requestBody, null, 2)}
                      </pre>
                    </div>
                  )}

                  {/* Response Payload JSON */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold text-slate-700">
                        HTTP Response JSON (Server → Client : {selectedLog.statusCode})
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyJson(
                            JSON.stringify(selectedLog.responseBody, null, 2),
                            selectedLog.id
                          )
                        }
                        className="text-[11px] font-bold text-[#059669] hover:text-[#047857] flex items-center gap-1"
                      >
                        {copiedId === selectedLog.id ? (
                          <>
                            <CheckCircle2 className="w-3 h-3" />
                            <span>คัดลอกแล้ว</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>คัดลอก JSON</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="p-3 rounded-lg bg-slate-950 text-emerald-300 font-mono text-[11px] overflow-x-auto max-h-64">
                      {JSON.stringify(selectedLog.responseBody, null, 2)}
                    </pre>
                  </div>
                </div>
              )}
            </div>

            {/* Right Column (7 cols): Live HTTP Traffic Monitor */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <Activity className="w-4 h-4 text-[#059669]" />
                    <span>บันทึกการรับส่ง HTTP Traffic สด</span>
                  </h2>
                  <p className="text-xs text-slate-500">
                    คลิกที่แถวใดก็ได้เพื่อดูโครงสร้าง JSON Request / Response และคำสั่ง SQL หลังบ้าน
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onClearLogs}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 self-start sm:self-auto"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>ล้าง Log</span>
                </button>
              </div>

              {/* Filter Bar: Method & Status Code */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <div className="flex items-center gap-1 flex-wrap">
                  {(['ALL', 'GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMethodFilter(m)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition-colors ${
                        methodFilter === m
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {m === 'ALL' ? 'ทุกคำสั่ง' : m}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1">
                  {(['ALL', '2xx', '4xx'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition-colors ${
                        statusFilter === st
                          ? 'bg-[#059669] text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {st === 'ALL' ? 'ทุกสถานะ' : st === '2xx' ? '2xx (200/201)' : '4xx Error'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Traffic Stream List */}
              {filteredLogs.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500">
                  ไม่พบรายการรับส่งข้อมูลที่ตรงกับตัวกรอง ลองกด Quick Preset ด้านบนเพื่อทดสอบยิง API
                </div>
              ) : (
                <div className="space-y-2 max-h-[680px] overflow-y-auto pr-1">
                  {filteredLogs.map((log) => {
                    const isSelected = selectedLog?.id === log.id;
                    return (
                      <button
                        key={log.id}
                        type="button"
                        onClick={() => setSelectedLogId(log.id)}
                        className={`w-full text-left p-3 rounded-xl border transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                          isSelected
                            ? 'bg-emerald-50/70 border-[#059669]'
                            : 'bg-slate-50/70 hover:bg-white border-slate-200'
                        }`}
                      >
                        <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                          {/* Big Numeric HTTP Status Code */}
                          <div
                            className={`px-2.5 py-1 rounded-lg font-extrabold text-sm tabular-nums shrink-0 border ${getStatusBadgeStyle(
                              log.statusCode
                            )}`}
                          >
                            {log.statusCode}
                          </div>

                          {/* HTTP Method Pill */}
                          <span
                            className={`px-2 py-1 rounded-lg text-xs font-extrabold border shrink-0 ${
                              METHOD_BADGE_STYLES[log.method]
                            }`}
                          >
                            {log.method}
                          </span>

                          <div className="min-w-0">
                            <div className="font-mono text-xs font-bold text-slate-900 truncate">
                              {log.url}
                            </div>
                            <div className="text-[11px] text-slate-600 flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-[#059669]">{log.fnCode}</span>
                              <span>·</span>
                              <span className="truncate">{log.fnTitle}</span>
                              <span>·</span>
                              <span className="text-slate-500">{log.sourceUi}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 text-[11px] text-slate-500 shrink-0 tabular-nums self-end sm:self-center">
                          <span className="font-semibold">{log.statusText}</span>
                          <span>·</span>
                          <span>{log.latencyMs}ms</span>
                          <span>·</span>
                          <span>{log.timestamp}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ALL 13 FUNCTIONS ARCHITECTURE MATRIX (5 SUBSYSTEMS) */}
      {subTab === 'catalog' && (
        <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <FileCode2 className="w-4 h-4 text-[#059669]" />
              <span>ตารางเชื่อมโยงครบทั้ง 13 ฟังก์ชัน (Client ⇄ REST API ⇄ Server DB)</span>
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              ครอบคลุมทั้ง 5 ระบบย่อยของเว็บ 7-Delivery พร้อมปุ่มทดสอบยิง API ตามเอกสารทันที
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                  <th className="py-2.5 px-3 font-extrabold">รหัส</th>
                  <th className="py-2.5 px-3 font-extrabold">Method</th>
                  <th className="py-2.5 px-3 font-extrabold">Endpoint</th>
                  <th className="py-2.5 px-3 font-extrabold">ชื่อฟังก์ชัน</th>
                  <th className="py-2.5 px-3 font-extrabold">ไฟล์ UI (Client)</th>
                  <th className="py-2.5 px-3 font-extrabold">ตาราง DB</th>
                  <th className="py-2.5 px-3 font-extrabold">สิทธิ์</th>
                  <th className="py-2.5 px-3 font-extrabold text-right">ทดลองยิง</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {REST_API_FUNCTIONS.map((fn) => (
                  <tr key={fn.fnCode} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-extrabold text-[#059669] whitespace-nowrap">
                      {fn.fnCode}
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-extrabold border ${
                          METHOD_BADGE_STYLES[fn.method]
                        }`}
                      >
                        {fn.method}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                      {fn.endpoint}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-slate-900">{fn.title}</div>
                      <div className="text-[11px] text-slate-500">{fn.subsystem}</div>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-slate-700">
                      {fn.uiFile}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600">
                      {fn.dbTables.join(', ')}
                    </td>
                    <td className="py-2.5 px-3 text-[11px] font-semibold text-slate-700 whitespace-nowrap">
                      {fn.authRequired}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          const preset = fn.samplePresetId
                            ? REST_API_QUICK_PRESETS.find((p) => p.id === fn.samplePresetId)
                            : undefined;
                          if (preset) {
                            handleRunPreset(preset);
                            return;
                          }
                          const cleanUrl = fn.endpoint
                            .replace(':id', '1')
                            .replace(':orderId', apiDb.orders[apiDb.orders.length - 1]?.orderId || 'ORD-001');
                          const defaultBody =
                            fn.fnCode === 'FN #05'
                              ? { promoCode: 'FRESH30', subtotal: 100 }
                              : fn.fnCode === 'FN #06'
                              ? {
                                  label: 'ออฟฟิศอโศก',
                                  detail: 'อาคารอโศกทาวเวอร์ ชั้น 12',
                                  lat: 13.7468,
                                  lng: 100.5625,
                                  phone: '089-711-2424',
                                  isDefault: false,
                                }
                              : fn.fnCode === 'FN #10'
                              ? { reason: 'เปลี่ยนใจ' }
                              : null;

                          const role: AuthRole =
                            fn.authRequired === 'Bearer Staff Only'
                              ? 'staff'
                              : fn.authRequired === 'Bearer User/Staff'
                              ? 'user'
                              : 'none';

                          setMethod(fn.method);
                          setUrl(cleanUrl);
                          setAuthRole(role);
                          setBodyText(
                            defaultBody ? JSON.stringify(defaultBody, null, 2) : ''
                          );
                          const log = onExecuteApi({
                            method: fn.method,
                            url: cleanUrl,
                            authRole: role,
                            body: defaultBody,
                            sourceUi: `Function Matrix (${fn.fnCode})`,
                          });
                          setSelectedLogId(log.id);
                          setSubTab('live');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 font-bold inline-flex items-center gap-1"
                      >
                        <span>ยิง API</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: LIVE SERVER DATABASE TABLES */}
      {subTab === 'database' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Table: products (Full-width Interactive CRUD linked live to Storefront) */}
          <section className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-extrabold text-slate-900">
                    ตาราง products ({apiDb.products.length} รายการ)
                  </h3>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-800 inline-flex items-center gap-1">
                    <RefreshCw className="w-3 h-3" />
                    <span>ซิงค์กับหน้าเว็บอัตโนมัติ (เพิ่ม/แก้ไข/ลบที่นี่ หน้าบ้านเปลี่ยนทันที)</span>
                  </span>
                </div>
                <p className="text-[11px] font-mono text-slate-500">
                  SQL Table: products · REST API: POST /api/products, PUT /api/products/:id, DELETE /api/products/:id
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setDbFormError(null);
                  setIsAddProductOpen((prev) => !prev);
                }}
                className="taste-btn px-3 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-extrabold inline-flex items-center gap-1.5 self-start sm:self-auto"
              >
                {isAddProductOpen ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                <span>{isAddProductOpen ? 'ปิดฟอร์มเพิ่มสินค้า' : 'เพิ่มสินค้าใหม่'}</span>
              </button>
            </div>

            {dbFormError && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{dbFormError}</span>
              </div>
            )}

            {isAddProductOpen && (
              <form
                onSubmit={handleDbAddProduct}
                className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
              >
                <div className="sm:col-span-4">
                  <label htmlFor="db-new-name" className="block text-[11px] font-bold text-slate-700 mb-1">
                    ชื่อสินค้าใหม่
                  </label>
                  <input
                    id="db-new-name"
                    type="text"
                    value={newProdName}
                    onChange={(e) => setNewProdName(e.target.value)}
                    placeholder="เช่น ซาลาเปาหมูสับไข่เค็ม"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:border-[#059669] focus:outline-hidden"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label htmlFor="db-new-category" className="block text-[11px] font-bold text-slate-700 mb-1">
                    หมวดหมู่หน้าเว็บ
                  </label>
                  <select
                    id="db-new-category"
                    value={newProdCategory}
                    onChange={(e) => setNewProdCategory(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900"
                  >
                    {DB_CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="db-new-price" className="block text-[11px] font-bold text-slate-700 mb-1">
                    ราคา (฿)
                  </label>
                  <input
                    id="db-new-price"
                    type="number"
                    min={0}
                    value={newProdPrice}
                    onChange={(e) => setNewProdPrice(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-900 tabular-nums"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label htmlFor="db-new-stock" className="block text-[11px] font-bold text-slate-700 mb-1">
                    สต็อก
                  </label>
                  <input
                    id="db-new-stock"
                    type="number"
                    min={0}
                    value={newProdStock}
                    onChange={(e) => setNewProdStock(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-900 tabular-nums"
                  />
                </div>
                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    className="taste-btn w-full py-2 px-3 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-extrabold flex items-center justify-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>บันทึกลง DB</span>
                  </button>
                </div>
              </form>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                    <th className="py-2 px-2">ID</th>
                    <th className="py-2 px-2">ชื่อสินค้า</th>
                    <th className="py-2 px-2">หมวดหมู่</th>
                    <th className="py-2 px-2 text-right">ราคา</th>
                    <th className="py-2 px-2 text-right">สต็อก</th>
                    <th className="py-2 px-2 text-center">inStock</th>
                    <th className="py-2 px-2 text-right">จัดการ (DB ⇄ หน้าเว็บ)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {apiDb.products.map((p) => {
                    const isEditing = editingProductId === p.id;
                    return (
                      <tr key={p.id} className={isEditing ? 'bg-amber-50/50' : 'hover:bg-slate-50/70'}>
                        <td className="py-2 px-2 font-mono font-bold text-slate-700">{p.id}</td>
                        <td className="py-2 px-2 font-semibold text-slate-900">
                          {isEditing ? (
                            <input
                              type="text"
                              aria-label={`แก้ไขชื่อสินค้า ID ${p.id}`}
                              value={editProdName}
                              onChange={(e) => setEditProdName(e.target.value)}
                              className="w-full min-w-[180px] px-2 py-1 rounded border border-amber-400 bg-white text-xs font-semibold text-slate-900"
                            />
                          ) : (
                            <span>{p.name}</span>
                          )}
                        </td>
                        <td className="py-2 px-2 font-mono text-slate-600">
                          {isEditing ? (
                            <select
                              aria-label={`แก้ไขหมวดหมู่สินค้า ID ${p.id}`}
                              value={editProdCategory}
                              onChange={(e) => setEditProdCategory(e.target.value)}
                              className="px-2 py-1 rounded border border-amber-400 bg-white text-xs font-semibold text-slate-800"
                            >
                              {!DB_CATEGORY_OPTIONS.some((o) => o.value === editProdCategory) && (
                                <option value={editProdCategory}>{editProdCategory}</option>
                              )}
                              {DB_CATEGORY_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.value}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span>{p.category}</span>
                          )}
                        </td>
                        <td className="py-2 px-2 text-right font-bold">
                          {isEditing ? (
                            <input
                              type="number"
                              min={0}
                              aria-label={`แก้ไขราคาสินค้า ID ${p.id}`}
                              value={editProdPrice}
                              onChange={(e) => setEditProdPrice(e.target.value)}
                              className="w-20 px-2 py-1 rounded border border-amber-400 bg-white text-xs font-bold text-right text-slate-900"
                            />
                          ) : (
                            <span>฿{p.price}</span>
                          )}
                        </td>
                        <td className="py-2 px-2 text-right font-extrabold">
                          {isEditing ? (
                            <input
                              type="number"
                              min={0}
                              aria-label={`แก้ไขสต็อกสินค้า ID ${p.id}`}
                              value={editProdStock}
                              onChange={(e) => setEditProdStock(e.target.value)}
                              className="w-20 px-2 py-1 rounded border border-amber-400 bg-white text-xs font-extrabold text-right text-slate-900"
                            />
                          ) : (
                            <span>{p.stock}</span>
                          )}
                        </td>
                        <td className="py-2 px-2 text-center">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                              p.inStock
                                ? 'bg-emerald-100 text-emerald-900'
                                : 'bg-rose-100 text-rose-900'
                            }`}
                          >
                            {String(p.inStock)}
                          </span>
                        </td>
                        <td className="py-2 px-2 text-right whitespace-nowrap">
                          {isEditing ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleSaveEditDbProduct(p.id)}
                                className="px-2 py-1 rounded-md bg-[#059669] hover:bg-[#047857] text-white text-[11px] font-bold inline-flex items-center gap-1"
                              >
                                <Check className="w-3 h-3" />
                                <span>บันทึก</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingProductId(null);
                                  setDbFormError(null);
                                }}
                                className="px-2 py-1 rounded-md bg-slate-200 hover:bg-slate-300 text-slate-800 text-[11px] font-bold inline-flex items-center gap-1"
                              >
                                <X className="w-3 h-3" />
                                <span>ยกเลิก</span>
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleStartEditDbProduct(p)}
                                aria-label={`แก้ไข ${p.name}`}
                                className="px-2 py-1 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-[11px] font-bold inline-flex items-center gap-1"
                              >
                                <Pencil className="w-3 h-3" />
                                <span>แก้ไข</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteDbProduct(p.id)}
                                aria-label={`ลบ ${p.name}`}
                                className="px-2 py-1 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-[11px] font-bold inline-flex items-center gap-1"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>ลบ</span>
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Table: orders */}
          <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900">
                ตาราง orders ({apiDb.orders.length} รายการ)
              </h3>
              <span className="text-[11px] font-mono text-slate-500">SQL Table: orders</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                    <th className="py-2 px-2">Order ID</th>
                    <th className="py-2 px-2">สินค้า</th>
                    <th className="py-2 px-2 text-right">จำนวน</th>
                    <th className="py-2 px-2 text-right">สุทธิ</th>
                    <th className="py-2 px-2">สถานะ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {apiDb.orders.map((o) => (
                    <tr key={o.orderId}>
                      <td className="py-2 px-2 font-mono font-bold text-slate-900">{o.orderId}</td>
                      <td className="py-2 px-2 font-semibold">{o.item}</td>
                      <td className="py-2 px-2 text-right">x{o.quantity}</td>
                      <td className="py-2 px-2 text-right font-bold text-[#059669]">
                        ฿{o.totalAmount}
                      </td>
                      <td className="py-2 px-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                            o.status === 'DELIVERED'
                              ? 'bg-emerald-100 text-emerald-900'
                              : o.status === 'PREPARING'
                              ? 'bg-amber-100 text-amber-950'
                              : 'bg-rose-100 text-rose-900'
                          }`}
                        >
                          {o.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Table: inventory_logs & audit_logs */}
          <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900">
                ตาราง inventory_logs ({apiDb.inventoryLogs.length})
              </h3>
              <span className="text-[11px] font-mono text-slate-500">SQL Table: inventory_logs</span>
            </div>
            <div className="space-y-1.5 max-h-60 overflow-y-auto text-xs">
              {apiDb.inventoryLogs.map((l) => (
                <div
                  key={l.id}
                  className="p-2 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                >
                  <div>
                    <span className="font-bold text-slate-900">{l.productName}</span>{' '}
                    <span className="font-mono text-[11px] text-slate-500">({l.action})</span>
                  </div>
                  <div className="font-bold tabular-nums text-slate-800 shrink-0">
                    คงเหลือ {l.newStock} · {l.timestamp}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Table: promotions, branches, addresses, audit_logs */}
          <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900">
                ตาราง promotions, branches & audit_logs
              </h3>
              <span className="text-[11px] font-mono text-slate-500">Seed + Audit History</span>
            </div>
            <div className="space-y-2 text-xs">
              <div className="p-2.5 rounded-lg bg-orange-50/70 border border-orange-200">
                <div className="font-extrabold text-orange-950 mb-1">Promotions (โค้ดส่วนลด)</div>
                {apiDb.promotions.map((pm) => (
                  <div key={pm.id} className="text-[11px] text-orange-900">
                    <span className="font-mono font-bold">{pm.code}</span> — ลด ฿{pm.discountAmount}{' '}
                    (ขั้นต่ำ ฿{pm.minSpend})
                  </div>
                ))}
              </div>
              <div className="p-2.5 rounded-lg bg-emerald-50/70 border border-emerald-200">
                <div className="font-extrabold text-emerald-950 mb-1">
                  Branches ({apiDb.branches.length} สาขา) & Addresses ({apiDb.addresses.length})
                </div>
                {apiDb.branches.map((b) => (
                  <div key={b.branchId} className="text-[11px] text-emerald-900">
                    {b.branchId}: {b.branchName} (ค่าส่ง ฿{b.baseDeliveryFee})
                  </div>
                ))}
              </div>
              {apiDb.auditLogs.length > 0 && (
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="font-extrabold text-slate-900 mb-1">
                    Audit Logs ล่าสุด ({apiDb.auditLogs[0].auditId})
                  </div>
                  {apiDb.auditLogs[0].comparisons.map((c) => (
                    <div key={c.productId} className="text-[11px] text-slate-700 flex justify-between">
                      <span>{c.productName}</span>
                      <span className="font-bold">
                        ระบบ {c.systemQty} vs นับจริง {c.physicalQty} → {c.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Table: cart_items */}
          <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900">
                ตาราง cart_items ({(apiDb.cart || []).length} รายการ)
              </h3>
              <span className="text-[11px] font-mono text-slate-500">SQL Table: cart_items</span>
            </div>
            {(apiDb.cart || []).length === 0 ? (
              <div className="text-xs text-slate-500 py-4 text-center">
                ตะกร้าสินค้าบน Server DB ว่างอยู่
              </div>
            ) : (
              <div className="space-y-1.5 max-h-56 overflow-y-auto text-xs">
                {(apiDb.cart || []).map((item) => (
                  <div
                    key={item.productId}
                    className="p-2 rounded-lg bg-emerald-50/60 border border-emerald-200 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">{item.productName}</div>
                      <div className="font-mono text-[10px] text-slate-500">{item.productId}</div>
                    </div>
                    <div className="font-extrabold text-emerald-900 shrink-0 tabular-nums">
                      x{item.quantity} · ฿{item.unitPrice}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Table: ui_interaction_logs */}
          <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900">
                ตาราง ui_interaction_logs ({(apiDb.uiEvents || []).length})
              </h3>
              <span className="text-[11px] font-mono text-slate-500">SQL Table: ui_interaction_logs</span>
            </div>
            {(apiDb.uiEvents || []).length === 0 ? (
              <div className="text-xs text-slate-500 py-4 text-center">
                ยังไม่มีบันทึกการกดเมนูหรือปุ่ม UI (ลองกดเมนูหรือปุ่มหน้าร้าน)
              </div>
            ) : (
              <div className="space-y-1.5 max-h-56 overflow-y-auto text-xs">
                {(apiDb.uiEvents || []).slice(0, 20).map((ev) => (
                  <div
                    key={ev.id}
                    className="p-2 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-[10px] font-extrabold text-[#059669] mr-1.5">
                        {ev.action}
                      </span>
                      <span className="font-semibold text-slate-900 truncate">{ev.menuOrTarget}</span>
                    </div>
                    <span className="text-[10px] text-slate-500 shrink-0 tabular-nums">
                      {ev.component} · {ev.timestamp}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
