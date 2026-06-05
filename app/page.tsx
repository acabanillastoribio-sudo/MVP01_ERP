'use client';

import { useState, useRef, useCallback } from 'react';

const CSV_TEMPLATE = `CAMPO,VALOR
# --- OPERADOR (quien exporta a la UE) ---
empresa_operadora,
ruc_nif_operador,
direccion_operador,
ciudad_operador,
pais_operador,Perú
email_operador,

# --- PRODUCTO ---
nombre_producto,
codigo_hs,
commodity,
descripcion_detallada,
cantidad,
unidad,kg
valor_fob_usd,

# --- PROVEEDOR / PRODUCTOR ---
nombre_proveedor,
ruc_proveedor,
tipo_proveedor,Cooperativa

# --- ORIGEN DE PRODUCCIÓN ---
pais_produccion,Perú
departamento,
provincia,
distrito,

# --- GEOLOCALIZACIÓN (si está disponible) ---
latitud_gps,
longitud_gps,
area_hectareas,
id_parcela,

# --- PERÍODO ---
mes_anio_cosecha,
mes_anio_exportacion,

# --- CERTIFICACIONES ---
certificacion_organica,No
certificacion_fairtrade,No
otras_certificaciones,
`;

interface OperatorInfo {
  company: string;
  taxId: string;
  address: string;
  city: string;
  country: string;
  email: string;
  contact: string;
}

const EMPTY_OPERATOR: OperatorInfo = {
  company: '',
  taxId: '',
  address: '',
  city: '',
  country: 'Perú',
  email: '',
  contact: '',
};

export default function Home() {
  const [csvText, setCsvText] = useState('');
  const [operatorInfo, setOperatorInfo] = useState<OperatorInfo>(EMPTY_OPERATOR);
  const [showOperator, setShowOperator] = useState(false);
  const [generatedDoc, setGeneratedDoc] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const outputRef = useRef<HTMLDivElement>(null);

  const handleFileRead = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => setCsvText(e.target?.result as string ?? '');
    reader.readAsText(file, 'UTF-8');
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileRead(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileRead(file);
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([CSV_TEMPLATE], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = window.document.createElement('a');
    a.href = url;
    a.download = 'plantilla_eudr_extech.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleGenerate = async () => {
    if (!csvText.trim()) {
      setError('Por favor ingresa los datos del proveedor (CSV o texto).');
      return;
    }
    setError('');
    setGeneratedDoc('');
    setIsGenerating(true);

    try {
      const payload: Record<string, unknown> = { csvData: csvText };
      const hasOperator = Object.values(operatorInfo).some((v) => v.trim() !== '' && v !== 'Perú');
      if (hasOperator) payload.operatorInfo = operatorInfo;

      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({ error: `HTTP ${response.status}` }));
        throw new Error(err.error ?? `Error ${response.status}`);
      }

      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      let text = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        text += decoder.decode(value, { stream: true });
        setGeneratedDoc(text);
        if (outputRef.current) {
          outputRef.current.scrollTop = outputRef.current.scrollHeight;
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al generar el documento');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(generatedDoc);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadDoc = () => {
    const timestamp = new Date().toISOString().slice(0, 10);
    const blob = new Blob([generatedDoc], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = window.document.createElement('a');
    a.href = url;
    a.download = `DDS_EUDR_${timestamp}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => window.print();

  const handleReset = () => {
    setCsvText('');
    setGeneratedDoc('');
    setError('');
    setOperatorInfo(EMPTY_OPERATOR);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const operatorHasData = Object.values(operatorInfo).some(
    (v) => v.trim() !== '' && v !== 'Perú'
  );

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-blue-700 text-white no-print">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-white rounded-md flex items-center justify-center">
              <span className="text-blue-700 font-bold text-sm">EX</span>
            </div>
            <div>
              <div className="font-semibold text-lg leading-none">Extech Solutions</div>
              <div className="text-blue-200 text-xs">Generador EUDR – v0 Validación en Papel</div>
            </div>
          </div>
          <div className="text-right hidden sm:block">
            <div className="text-xs text-blue-200">Reglamento (UE) 2023/1115</div>
            <div className="text-xs text-blue-300">Due Diligence Statement Generator</div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-6">
        {/* Intro strip */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-3 mb-6 no-print">
          <p className="text-sm text-blue-800">
            <strong>¿Cómo funciona?</strong> Sube o pega los datos del proveedor en CSV →
            completa (opcionalmente) tu info de operador → genera el documento EUDR con IA →
            valida y descarga.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* LEFT COLUMN – Controls */}
          <div className="lg:col-span-2 space-y-4 no-print">
            {/* Step 1: CSV data */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="bg-slate-50 border-b border-slate-200 px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
                    1
                  </span>
                  <span className="font-medium text-slate-700 text-sm">
                    Datos del proveedor (CSV)
                  </span>
                </div>
                <button
                  onClick={handleDownloadTemplate}
                  className="text-xs text-blue-600 hover:text-blue-800 hover:underline transition-colors"
                >
                  Descargar plantilla
                </button>
              </div>

              <div className="p-4 space-y-3">
                {/* Drag & drop zone */}
                <div
                  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-lg px-4 py-5 text-center cursor-pointer transition-colors ${
                    isDragging
                      ? 'border-blue-400 bg-blue-50'
                      : 'border-slate-300 hover:border-slate-400 hover:bg-slate-50'
                  }`}
                >
                  <svg
                    className="mx-auto mb-2 text-slate-400 w-7 h-7"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                  <p className="text-sm text-slate-500">
                    Arrastra tu .csv aquí o{' '}
                    <span className="text-blue-600 font-medium">haz clic para seleccionar</span>
                  </p>
                  <p className="text-xs text-slate-400 mt-1">CSV, TXT • UTF-8 recomendado</p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,.txt"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                </div>

                {/* Divider */}
                <div className="flex items-center gap-2 text-slate-400 text-xs">
                  <div className="flex-1 h-px bg-slate-200" />
                  o pega el texto
                  <div className="flex-1 h-px bg-slate-200" />
                </div>

                {/* Textarea */}
                <textarea
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  placeholder="CAMPO,VALOR&#10;empresa_operadora,ABC S.A.C.&#10;nombre_producto,Café Verde&#10;codigo_hs,0901.11&#10;..."
                  rows={8}
                  className="w-full text-xs font-mono border border-slate-300 rounded-lg p-3 resize-y focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent placeholder:text-slate-400"
                />
              </div>
            </div>

            {/* Step 2: Operator info */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <button
                onClick={() => setShowOperator((v) => !v)}
                className="w-full bg-slate-50 border-b border-slate-200 px-4 py-3 flex items-center justify-between hover:bg-slate-100 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-slate-400 text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
                    2
                  </span>
                  <span className="font-medium text-slate-700 text-sm">
                    Info del operador{' '}
                    <span className="text-slate-400 font-normal">(opcional)</span>
                  </span>
                  {operatorHasData && (
                    <span className="inline-block w-2 h-2 rounded-full bg-green-500" />
                  )}
                </div>
                <svg
                  className={`w-4 h-4 text-slate-500 transition-transform ${showOperator ? 'rotate-180' : ''}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {showOperator && (
                <div className="p-4 grid grid-cols-2 gap-3">
                  {(
                    [
                      ['company', 'Empresa / Razón social', 'ABC Exportaciones S.A.C.'],
                      ['taxId', 'RUC / NIF', '20123456789'],
                      ['address', 'Dirección', 'Av. Javier Prado 1234'],
                      ['city', 'Ciudad', 'Lima'],
                      ['country', 'País', 'Perú'],
                      ['email', 'Email', 'exports@empresa.com'],
                      ['contact', 'Nombre de contacto', 'Juan García'],
                    ] as const
                  ).map(([key, label, placeholder]) => (
                    <div key={key} className={key === 'company' || key === 'address' ? 'col-span-2' : ''}>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        {label}
                      </label>
                      <input
                        type="text"
                        value={operatorInfo[key as keyof typeof operatorInfo]}
                        onChange={(e) =>
                          setOperatorInfo((prev) => ({ ...prev, [key]: e.target.value }))
                        }
                        placeholder={placeholder}
                        className="w-full text-sm border border-slate-300 rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Step 3: Generate */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
              <div className="flex items-center gap-2 mb-3">
                <span className="w-6 h-6 rounded-full bg-green-600 text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
                  3
                </span>
                <span className="font-medium text-slate-700 text-sm">Generar documento</span>
              </div>

              {error && (
                <div className="mb-3 bg-red-50 border border-red-200 rounded-lg px-3 py-2 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div className="flex gap-2">
                <button
                  onClick={handleGenerate}
                  disabled={isGenerating || !csvText.trim()}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-medium text-sm py-2.5 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  {isGenerating ? (
                    <>
                      <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                        />
                      </svg>
                      Generando...
                    </>
                  ) : (
                    'Generar DDS EUDR'
                  )}
                </button>
                {(csvText || generatedDoc) && (
                  <button
                    onClick={handleReset}
                    className="px-3 py-2.5 text-slate-500 hover:text-slate-700 border border-slate-300 hover:border-slate-400 rounded-lg transition-colors text-sm"
                    title="Reiniciar"
                  >
                    &#8635;
                  </button>
                )}
              </div>

              {isGenerating && (
                <p className="text-xs text-slate-500 mt-2 text-center">
                  Claude está analizando los datos y redactando el documento...
                </p>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN – Document output */}
          <div className="lg:col-span-3">
            {generatedDoc ? (
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm h-full flex flex-col doc-card">
                {/* Toolbar */}
                <div className="no-print flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-slate-50 rounded-t-xl">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-green-500" />
                    <span className="text-sm font-medium text-slate-700">
                      Declaración EUDR generada
                    </span>
                    {isGenerating && (
                      <span className="text-xs text-blue-500 animate-pulse">transmitiendo...</span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={handleCopy}
                      className="text-xs px-3 py-1.5 rounded-md border border-slate-300 hover:bg-white transition-colors text-slate-600 flex items-center gap-1"
                    >
                      {copied ? 'Copiado!' : 'Copiar'}
                    </button>
                    <button
                      onClick={handleDownloadDoc}
                      className="text-xs px-3 py-1.5 rounded-md border border-slate-300 hover:bg-white transition-colors text-slate-600 flex items-center gap-1"
                    >
                      Descargar .txt
                    </button>
                    <button
                      onClick={handlePrint}
                      className="text-xs px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white transition-colors"
                    >
                      Imprimir / PDF
                    </button>
                  </div>
                </div>

                {/* Document text */}
                <div
                  ref={outputRef}
                  className="flex-1 overflow-auto p-5"
                  style={{ maxHeight: 'calc(100vh - 220px)' }}
                >
                  <div className="doc-output text-slate-800">{generatedDoc}</div>
                </div>

                {/* Validation footer */}
                {!isGenerating && (
                  <div className="no-print border-t border-slate-200 px-4 py-3 bg-amber-50">
                    <p className="text-xs text-amber-700">
                      <strong>Paso siguiente:</strong> Comparte este borrador con el cliente para
                      que valide los datos. Una vez confirmado, el documento puede enviarse a la
                      DDS-EU Information System.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-dashed border-slate-300 h-full min-h-64 flex flex-col items-center justify-center p-8 text-center">
                <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mb-4">
                  <svg
                    className="w-8 h-8 text-slate-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                </div>
                <h3 className="text-slate-600 font-medium mb-1">
                  El documento aparecerá aquí
                </h3>
                <p className="text-sm text-slate-400 max-w-xs">
                  Sube los datos del proveedor en CSV y haz clic en{' '}
                  <strong className="text-slate-500">Generar DDS EUDR</strong>
                </p>
                <div className="mt-6 grid grid-cols-3 gap-3 w-full max-w-sm text-xs text-slate-400">
                  {['Café', 'Cacao', 'Madera'].map((c) => (
                    <div key={c} className="border border-slate-200 rounded-lg p-2 text-center">
                      {c}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="no-print border-t border-slate-200 bg-white mt-4">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between text-xs text-slate-400">
          <span>Extech Solutions &copy; {new Date().getFullYear()} &middot; augusto.cabanillas@extech.pe</span>
          <span>EUDR MVP v0 &middot; Powered by Claude AI</span>
        </div>
      </footer>
    </div>
  );
}
