import { useState, useRef } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { PDFDownloadLink } from '@react-pdf/renderer';
import PaperWorkDocument from './components/PaperWorkDocument';
import SuggestiveInput from './components/SuggestiveInput';
import {
  USIM_VENUES,
  USIM_CLUBS,
  USIM_DEPARTMENTS,
  USIM_ROLES,
  USIM_PAX_SUGGESTIONS
} from './data/usimData';
import { USIM_PRESETS } from './data/usimPresets';
import { sanitizeName } from './utils/sanitize';
import {
  createDefaultPaperworkData,
  normalizePaperworkData,
  validatePaperworkData,
  buildExportPayload
} from './utils/paperworkSchema';
import {
  Plus,
  Trash2,
  FileDown,
  Sparkles,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Wand2,
  CalendarPlus,
  Download,
  Upload,
  FileJson,
  ClipboardPaste
} from 'lucide-react';

const defaultValues = createDefaultPaperworkData();

const OFFICIAL_ROLES = [
  { key: 'patron', label: 'Penaung', placeholder: 'cth: Naib Canselor' },
  { key: 'advisor', label: 'Penasihat', placeholder: 'cth: Dekan' },
  { key: 'coordinator', label: 'Penyelaras', placeholder: 'cth: Penasihat Kelab' }
];

const CORE_COMMITTEE_ROLES = [
  { key: 'director', label: '1. Pengarah' },
  { key: 'deputyDirector', label: '2. Timbalan Pengarah' },
  { key: 'secretary', label: '3. Setiausaha' },
  { key: 'treasurer', label: '4. Bendahari' }
];

function App() {
  const { register, control, handleSubmit, watch, getValues, setValue, reset, trigger, formState: { isValid } } = useForm({
    defaultValues,
    mode: 'onChange'
  });

  const [formData, setFormData] = useState(null);
  const [selectedPresetId, setSelectedPresetId] = useState(USIM_PRESETS[0].id);
  const [autoFillNotice, setAutoFillNotice] = useState(null);
  const [importError, setImportError] = useState(null);
  const [showPasteJson, setShowPasteJson] = useState(false);
  const [pastedJsonText, setPastedJsonText] = useState('');
  const fileInputRef = useRef(null);

  const showNotice = (message, duration = 5000) => {
    setImportError(null);
    setAutoFillNotice(message);
    setTimeout(() => setAutoFillNotice(null), duration);
  };

  const getSectionTitle = (key) => {
    const map = {
      eventMeta: '1. Maklumat Program',
      proposalDetails: '2. Butiran Cadangan',
      objectives: '3. Objektif',
      committee: '4. Jawatankuasa Pelaksana',
      itinerary: '5. Tentatif Program',
      financials: '6. Implikasi Kewangan',
      signatures: '7. Tandatangan'
    };
    return map[key] || key;
  };

  const handleApplyPreset = (presetId) => {
    const preset = USIM_PRESETS.find(p => p.id === presetId) || USIM_PRESETS[0];
    const clonedData = JSON.parse(JSON.stringify(preset.data));
    reset(clonedData);
    setFormData(clonedData);
    showNotice(`Semua bahagian borang berjaya diisi secara automatik dengan contoh: "${preset.title}"!`, 6000);
  };

  const handleSectionAutoFill = (sectionKey) => {
    const currentPreset = USIM_PRESETS.find(p => p.id === selectedPresetId) || USIM_PRESETS[0];
    const sectionData = JSON.parse(JSON.stringify(currentPreset.data[sectionKey]));
    setValue(sectionKey, sectionData, { shouldValidate: true, shouldDirty: true, shouldTouch: true });
    showNotice(`Bahagian "${getSectionTitle(sectionKey)}" berjaya diisi dengan contoh (${currentPreset.title}).`, 4000);
  };

  const handleClearForm = () => {
    if (window.confirm('Adakah anda pasti ingin mengosongkan semua ruangan borang?')) {
      const emptyValues = createDefaultPaperworkData();
      reset(emptyValues);
      setFormData(null);
      showNotice('Semua ruangan borang telah dikosongkan.', 3000);
    }
  };

  const handleExportJson = (sourceData = null) => {
    const rawValues = sourceData || getValues();
    const payload = buildExportPayload(rawValues);
    const programSlug = (payload.data.eventMeta.programName || 'Program')
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '_') || 'Program';
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Kertas_Kerja_${programSlug}_data.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showNotice(`Data mentah berjaya dieksport sebagai fail JSON (Kertas_Kerja_${programSlug}_data.json).`, 5000);
  };

  const applyImportedJson = async (jsonText, sourceLabel = 'JSON') => {
    try {
      const parsed = JSON.parse(jsonText);
      const normalized = normalizePaperworkData(parsed);
      const validation = validatePaperworkData(normalized);
      reset(normalized);
      await trigger();
      if (validation.valid) {
        setFormData(normalized);
        showNotice(`Data daripada ${sourceLabel} berjaya diimport dan sedia untuk dijana sebagai PDF!`, 6000);
      } else {
        setFormData(null);
        showNotice(
          `Data daripada ${sourceLabel} berjaya diimport. Sila lengkapkan ${validation.errors.length} ruangan wajib yang masih kosong sebelum menjana PDF.`,
          7000
        );
      }
      setShowPasteJson(false);
      setPastedJsonText('');
    } catch (err) {
      setAutoFillNotice(null);
      setImportError(`Gagal mengimport ${sourceLabel}: ${err.message}`);
    }
  };

  const handleFileImport = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      applyImportedJson(String(e.target?.result || ''), `fail "${file.name}"`);
    };
    reader.onerror = () => {
      setImportError(`Gagal membaca fail "${file.name}".`);
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const handlePasteImport = () => {
    if (!pastedJsonText.trim()) {
      setImportError('Sila tampal teks JSON terlebih dahulu.');
      return;
    }
    applyImportedJson(pastedJsonText, 'teks JSON');
  };

  const incomeList = watch("financials.income") || [];
  const incomeSources = incomeList.map(inc => inc.source).filter(Boolean);

  const { fields: bgFields, append: appendBg, remove: removeBg } = useFieldArray({ control, name: "proposalDetails.background" });
  const { fields: objFields, append: appendObj, remove: removeObj } = useFieldArray({ control, name: "objectives" });
  const { fields: subCommFields, append: appendSubComm, remove: removeSubComm } = useFieldArray({ control, name: "committee.subCommittees" });
  const { fields: itineraryFields, append: appendItineraryDay, remove: removeItineraryDay } = useFieldArray({ control, name: "itinerary" });
  const { fields: incFields, append: appendInc, remove: removeInc } = useFieldArray({ control, name: "financials.income" });
  const { fields: expFields, append: appendExp, remove: removeExp } = useFieldArray({ control, name: "financials.expenses" });

  const onSubmit = (data) => {
    setFormData(data);
  };

  const handleNameBlur = (path, value) => {
    setValue(path, sanitizeName(value), { shouldValidate: true });
  };

  // Field styles
  const inputClass = "mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-purple-500 focus:ring-purple-500 sm:text-sm p-2 border";
  const labelClass = "block text-sm font-medium text-gray-700";
  const cardClass = "bg-white shadow rounded-lg p-6 mb-6 border-t-4 border-purple-500";

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Kertas Kerja Generator</h1>
          <p className="mt-2 text-sm text-gray-600">Sistem Penjanaan Automatik Kertas Kerja Universiti</p>
        </div>

        {/* Auto Fill Control Banner */}
        <div className="bg-gradient-to-r from-purple-700 via-indigo-700 to-purple-800 rounded-xl shadow-lg p-5 mb-8 text-white">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="text-yellow-300 h-5 w-5 animate-pulse" />
                <h2 className="text-lg font-bold">Ciri Isi Automatik (Auto Fill)</h2>
                <span className="bg-yellow-400/20 text-yellow-200 text-xs px-2.5 py-0.5 rounded-full font-medium border border-yellow-300/30">
                  Templat Contoh USIM
                </span>
              </div>
              <p className="text-xs text-purple-100 mt-1">
                Isi keseluruhan borang dengan satu klik menggunakan templat lengkap, atau gunakan butang "Isi Contoh" pada mana-mana bahagian.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
              <div className="relative flex-1 sm:flex-initial min-w-[220px]">
                <select
                  value={selectedPresetId}
                  onChange={(e) => setSelectedPresetId(e.target.value)}
                  className="bg-white/10 hover:bg-white/20 text-white text-xs rounded-lg px-3 py-2 border border-white/25 focus:outline-none focus:ring-2 focus:ring-yellow-300 cursor-pointer w-full"
                >
                  {USIM_PRESETS.map((p) => (
                    <option key={p.id} value={p.id} className="text-gray-900 bg-white">
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => handleApplyPreset(selectedPresetId)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-yellow-400 hover:bg-yellow-300 text-purple-950 font-bold text-xs rounded-lg shadow transition transform active:scale-95"
              >
                <Wand2 size={14} /> Isi Penuh Borang
              </button>

              <button
                type="button"
                onClick={handleClearForm}
                title="Kosongkan semula semua ruangan borang"
                className="inline-flex items-center gap-1 px-3 py-2 bg-white/10 hover:bg-red-500/80 text-white text-xs font-medium rounded-lg border border-white/20 transition"
              >
                <RotateCcw size={13} /> Kosongkan
              </button>
            </div>
          </div>

          {/* Quick preset chips */}
          <div className="mt-3 pt-3 border-t border-white/10 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-purple-200 font-medium text-[11px]">Pilihan Pantas:</span>
            {USIM_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setSelectedPresetId(p.id);
                  handleApplyPreset(p.id);
                }}
                className={`px-2.5 py-1 rounded-md transition text-xs flex items-center gap-1 border ${
                  selectedPresetId === p.id
                    ? 'bg-white text-purple-900 font-semibold border-white shadow-sm'
                    : 'bg-white/10 hover:bg-white/20 text-purple-100 border-white/15'
                }`}
              >
                <span className="text-yellow-300">⚡</span>
                <span className="font-semibold">{p.category}:</span>
                <span className="truncate max-w-[170px]">{p.title}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Import / Export Raw JSON Data Bar */}
        <div className="bg-white rounded-xl shadow border border-gray-200 p-4 mb-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <FileJson className="text-indigo-600 h-5 w-5 mt-0.5 flex-shrink-0" />
              <div>
                <h2 className="text-sm font-bold text-gray-900">Import & Eksport Data Mentah (JSON)</h2>
                <p className="text-xs text-gray-500">
                  Muat turun data borang sebagai fail JSON untuk dikongsi atau diedit semula, atau import fail/teks JSON terus ke dalam borang tanpa salin tampal satu per satu.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileImport}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold rounded-lg border border-indigo-200 transition"
              >
                <Upload size={14} /> Import Fail (.json)
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowPasteJson(prev => !prev);
                  setImportError(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-semibold rounded-lg border border-purple-200 transition"
              >
                <ClipboardPaste size={14} /> Tampal JSON
              </button>
              <button
                type="button"
                onClick={() => handleExportJson()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold rounded-lg border border-emerald-200 transition"
              >
                <Download size={14} /> Eksport Data (.json)
              </button>
            </div>
          </div>

          {showPasteJson && (
            <div className="mt-4 pt-4 border-t border-gray-100 space-y-2">
              <label className="block text-xs font-medium text-gray-700">
                Tampal data mentah JSON (hasil daripada eksport borang atau ejen AI / MCP):
              </label>
              <textarea
                rows={6}
                value={pastedJsonText}
                onChange={(e) => setPastedJsonText(e.target.value)}
                placeholder='{"eventMeta": {"programName": "..."}, ...}'
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-xs font-mono p-2.5 border bg-gray-50"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowPasteJson(false);
                    setPastedJsonText('');
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-800 rounded-md"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handlePasteImport}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-md shadow-sm transition"
                >
                  <Upload size={13} /> Muat Masuk ke Borang
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Import Error Notice */}
        {importError && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center justify-between text-red-800 text-sm">
            <div className="flex items-center gap-2">
              <AlertCircle className="text-red-600 h-5 w-5 flex-shrink-0" />
              <span>{importError}</span>
            </div>
            <button
              type="button"
              onClick={() => setImportError(null)}
              className="text-red-600 hover:text-red-800 text-xs font-semibold ml-3"
            >
              Tutup
            </button>
          </div>
        )}

        {/* Auto Fill Toast/Alert Notice */}
        {autoFillNotice && (
          <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center justify-between text-emerald-800 text-sm animate-in fade-in slide-in-from-top-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="text-emerald-600 h-5 w-5 flex-shrink-0" />
              <span>{autoFillNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setAutoFillNotice(null)}
              className="text-emerald-600 hover:text-emerald-800 text-xs font-semibold ml-3"
            >
              Tutup
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
          
          {/* 1. Event Meta */}
          <div className={cardClass}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900">1. Maklumat Program</h2>
              <button
                type="button"
                onClick={() => handleSectionAutoFill('eventMeta')}
                className="inline-flex items-center gap-1 text-xs text-purple-700 hover:text-purple-900 bg-purple-50 hover:bg-purple-100 px-2.5 py-1 rounded-md border border-purple-200 transition font-medium"
                title="Isi contoh data untuk bahagian ini sahaja"
              >
                <Sparkles size={13} className="text-purple-600" /> Isi Contoh Bahagian
              </button>
            </div>
            <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className={labelClass}>Nama Program</label>
                <input type="text" {...register("eventMeta.programName", { required: true })} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Tarikh Mula</label>
                <input type="date" {...register("eventMeta.startDate", { required: true })} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Tarikh Tamat</label>
                <input type="date" {...register("eventMeta.endDate", { required: true })} className={inputClass} />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Tempat</label>
                <SuggestiveInput
                  name="eventMeta.venue"
                  control={control}
                  options={USIM_VENUES}
                  placeholder="cth: Dewan Tuanku Canselor (DTC)"
                  rules={{ required: true }}
                  className={inputClass}
                  categoryName="Tempat USIM"
                />
              </div>
              <div>
                <label className={labelClass}>Anjuran</label>
                <SuggestiveInput
                  name="eventMeta.organizer"
                  control={control}
                  options={USIM_CLUBS}
                  placeholder="cth: Majlis Perwakilan Pelajar (MPP USIM)"
                  rules={{ required: true }}
                  className={inputClass}
                  categoryName="Kelab / Persatuan USIM"
                />
              </div>
              <div>
                <label className={labelClass}>Kerjasama (Pilihan)</label>
                <SuggestiveInput
                  name="eventMeta.collaborator"
                  control={control}
                  options={USIM_CLUBS}
                  placeholder="cth: Kelab Debat USIM (Pilihan)"
                  rules={{ required: false }}
                  className={inputClass}
                  categoryName="Rakan Kerjasama USIM"
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Bilangan & Kumpulan Peserta (Contoh: 26 orang ahli Majlis Perwakilan Pelajar)</label>
                <SuggestiveInput
                  name="eventMeta.pax"
                  control={control}
                  options={USIM_PAX_SUGGESTIONS}
                  placeholder="Contoh: 26 orang ahli Majlis Perwakilan Pelajar"
                  rules={{ required: true }}
                  className={inputClass}
                  categoryName="Kumpulan & Bilangan Peserta"
                />
              </div>
            </div>
          </div>

          {/* 2. Proposal Details */}
          <div className={cardClass}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900">2. Butiran Cadangan</h2>
              <button
                type="button"
                onClick={() => handleSectionAutoFill('proposalDetails')}
                className="inline-flex items-center gap-1 text-xs text-purple-700 hover:text-purple-900 bg-purple-50 hover:bg-purple-100 px-2.5 py-1 rounded-md border border-purple-200 transition font-medium"
                title="Isi contoh data untuk bahagian ini sahaja"
              >
                <Sparkles size={13} className="text-purple-600" /> Isi Contoh Bahagian
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className={labelClass}>Tujuan</label>
                <textarea rows={3} {...register("proposalDetails.purpose", { required: true })} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Pengenalan / Sinopsis</label>
                <textarea rows={3} {...register("proposalDetails.synopsis", { required: true })} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Latar Belakang</label>
                {bgFields.map((field, index) => (
                  <div key={field.id} className="flex gap-2 mb-2 items-start">
                    <span className="mt-2 text-sm text-gray-500">{index + 1}.</span>
                    <textarea rows={2} {...register(`proposalDetails.background.${index}`)} className={inputClass} />
                    <button type="button" onClick={() => removeBg(index)} className="mt-2 p-2 text-red-600 hover:bg-red-50 rounded-md">
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))}
                <button type="button" onClick={() => appendBg('')} className="mt-2 inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-full shadow-sm text-white bg-purple-600 hover:bg-purple-700">
                  <Plus size={14} className="mr-1" /> Tambah Latar Belakang
                </button>
              </div>
            </div>
          </div>

          {/* 3. Objectives */}
          <div className={cardClass}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900">3. Objektif</h2>
              <button
                type="button"
                onClick={() => handleSectionAutoFill('objectives')}
                className="inline-flex items-center gap-1 text-xs text-purple-700 hover:text-purple-900 bg-purple-50 hover:bg-purple-100 px-2.5 py-1 rounded-md border border-purple-200 transition font-medium"
                title="Isi contoh data untuk bahagian ini sahaja"
              >
                <Sparkles size={13} className="text-purple-600" /> Isi Contoh Bahagian
              </button>
            </div>
            {objFields.map((field, index) => (
              <div key={field.id} className="flex gap-4 items-start mb-4 bg-gray-50 p-4 rounded-md border border-gray-100">
                <div className="flex-1">
                  <label className={labelClass}>Penerangan Objektif {index + 1}</label>
                  <textarea
                    rows={2}
                    {...register(`objectives.${index}.description`, { required: true })}
                    className={inputClass}
                    placeholder="Contoh: Memberi pendedahan kepimpinan dan kemahiran pengurusan organisasi kepada para peserta."
                  />
                </div>
                <button type="button" onClick={() => removeObj(index)} className="mt-6 p-2 text-red-600 hover:bg-red-100 rounded-md" title="Padam Objektif">
                  <Trash2 size={20} />
                </button>
              </div>
            ))}
            <button type="button" onClick={() => appendObj({ description: '' })} className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-full shadow-sm text-white bg-purple-600 hover:bg-purple-700">
              <Plus size={14} className="mr-1" /> Tambah Objektif
            </button>
          </div>

          {/* 4. Committee */}
          <div className={cardClass}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900">4. Jawatankuasa Pelaksana</h2>
              <button
                type="button"
                onClick={() => handleSectionAutoFill('committee')}
                className="inline-flex items-center gap-1 text-xs text-purple-700 hover:text-purple-900 bg-purple-50 hover:bg-purple-100 px-2.5 py-1 rounded-md border border-purple-200 transition font-medium"
                title="Isi contoh data untuk bahagian ini sahaja"
              >
                <Sparkles size={13} className="text-purple-600" /> Isi Contoh Bahagian
              </button>
            </div>
            <div className="mb-6">
              <h3 className="font-semibold text-gray-800 mb-3">Pegawai Universiti</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {OFFICIAL_ROLES.map(({ key: role, label, placeholder }) => (
                  <div key={role} className="bg-gray-50 p-4 rounded-md border border-gray-100 shadow-sm">
                    <h4 className="font-semibold text-gray-700 mb-2">{label}</h4>
                    <div className="space-y-2">
                      <div>
                        <label className="text-xs text-gray-500">Nama</label>
                        <input type="text" {...register(`committee.${role}.name`, { required: true })} 
                          onBlur={(e) => handleNameBlur(`committee.${role}.name`, e.target.value)}
                          className={inputClass} placeholder="Nama Penuh" />
                      </div>
                      <div>
                        <label className="text-xs text-gray-500">Jawatan/Peranan</label>
                        <SuggestiveInput
                          name={`committee.${role}.role`}
                          control={control}
                          options={USIM_ROLES[role] || []}
                          placeholder={placeholder}
                          rules={{ required: true }}
                          className={inputClass}
                          categoryName="Jawatan"
                        />
                      </div>
                      {(role === 'advisor' || role === 'coordinator') && (
                        <div>
                          <label className="text-xs text-gray-500">Pejabat/Jabatan</label>
                          <SuggestiveInput
                            name={`committee.${role}.pejabat`}
                            control={control}
                            options={USIM_DEPARTMENTS}
                            placeholder="cth: Pusat Pembangunan Hal Ehwal Pelajar (PHEP)"
                            rules={{ required: true }}
                            className={inputClass}
                            categoryName="Jabatan / Fakulti"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t pt-4 mb-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-gray-800">Jawatankuasa Induk Pelajar</h3>
                <span className="text-xs text-purple-700 bg-purple-50 border border-purple-200 px-2.5 py-0.5 rounded-full font-medium">
                  Wajib Diisi
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {CORE_COMMITTEE_ROLES.map(({ key: role, label }) => (
                  <div key={role} className="bg-gray-50 p-4 rounded-md border border-gray-100 shadow-sm">
                    <h4 className="font-semibold text-gray-700 mb-2">{label}</h4>
                    <div className="space-y-2">
                      <div>
                        <label className="text-xs text-gray-500">Nama</label>
                        <input type="text" {...register(`committee.${role}.name`, { required: true })} 
                          onBlur={(e) => handleNameBlur(`committee.${role}.name`, e.target.value)}
                          className={inputClass} placeholder="Nama Penuh" />
                      </div>
                      <div>
                        <label className="text-xs text-gray-500">No. Matrik</label>
                        <input type="text" {...register(`committee.${role}.matric`, { required: true })} className={inputClass} placeholder="cth: 1220456" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t pt-4">
              <h3 className="font-semibold text-gray-800 mb-3">Ahli Jawatankuasa (Sub-Committees)</h3>
              {subCommFields.map((subField, subIndex) => (
                <div key={subField.id} className="mb-4 bg-gray-50 p-4 rounded-md border border-gray-200">
                  <div className="flex gap-2 items-end mb-3">
                    <div className="flex-1">
                      <label className={labelClass}>Nama Portfolio (Contoh: AJK Publisiti)</label>
                      <SuggestiveInput
                        name={`committee.subCommittees.${subIndex}.roleName`}
                        control={control}
                        options={USIM_ROLES.subCommittees}
                        placeholder="cth: AJK Publisiti & Media"
                        rules={{ required: true }}
                        className={inputClass}
                        categoryName="Portfolio AJK"
                      />
                    </div>
                    <button type="button" onClick={() => removeSubComm(subIndex)} className="mb-1 p-2 text-red-600 hover:bg-red-100 rounded-md">
                      <Trash2 size={18} />
                    </button>
                  </div>
                  
                  {/* Custom Sub-Committee Members handling using watch and setValue to avoid nested useFieldArray complexity if possible, 
                      or just a simple map since it's limited */}
                  <SubCommitteeMembers 
                    subIndex={subIndex} 
                    control={control} 
                    register={register} 
                    inputClass={inputClass} 
                    handleNameBlur={handleNameBlur} 
                  />
                </div>
              ))}
              <button type="button" onClick={() => appendSubComm({ roleName: '', members: [{ name: '', matric: '' }] })} className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-full shadow-sm text-white bg-indigo-600 hover:bg-indigo-700">
                <Plus size={14} className="mr-1" /> Tambah Portfolio AJK
              </button>
            </div>
          </div>

          {/* 5. Itinerary */}
          <div className={cardClass}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900">5. Tentatif Program</h2>
              <button
                type="button"
                onClick={() => handleSectionAutoFill('itinerary')}
                className="inline-flex items-center gap-1 text-xs text-purple-700 hover:text-purple-900 bg-purple-50 hover:bg-purple-100 px-2.5 py-1 rounded-md border border-purple-200 transition font-medium"
                title="Isi contoh data untuk bahagian ini sahaja"
              >
                <Sparkles size={13} className="text-purple-600" /> Isi Contoh Bahagian
              </button>
            </div>

            <div className="space-y-6">
              {itineraryFields.map((dayField, dayIndex) => (
                <div key={dayField.id} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                  <div className="flex justify-between items-center mb-4 pb-2 border-b border-gray-200">
                    <h3 className="font-semibold text-gray-800">Hari {dayIndex + 1}</h3>
                    {itineraryFields.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeItineraryDay(dayIndex)}
                        className="inline-flex items-center gap-1 text-xs text-red-600 hover:text-red-800 hover:bg-red-50 px-2 py-1 rounded-md transition"
                        title="Padam Hari Ini"
                      >
                        <Trash2 size={15} /> Padam Hari
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-y-4 gap-x-4 sm:grid-cols-3 mb-5">
                    <div>
                      <label className={labelClass}>Tarikh</label>
                      <input
                        type="text"
                        {...register(`itinerary.${dayIndex}.date`, { required: true })}
                        className={inputClass}
                        placeholder="cth: 12 Mac 2026 (Sabtu)"
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Masa</label>
                      <input
                        type="text"
                        {...register(`itinerary.${dayIndex}.timeRange`, { required: true })}
                        className={inputClass}
                        placeholder="cth: 8:00 Pagi - 5:00 Petang"
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Tempat</label>
                      <SuggestiveInput
                        name={`itinerary.${dayIndex}.venue`}
                        control={control}
                        options={USIM_VENUES}
                        placeholder="cth: Dewan Tuanku Canselor (DTC)"
                        rules={{ required: true }}
                        className={inputClass}
                        categoryName="Tempat / Lokasi"
                      />
                    </div>
                  </div>

                  <ItineraryDayActivities
                    dayIndex={dayIndex}
                    control={control}
                    register={register}
                    inputClass={inputClass}
                  />
                </div>
              ))}

              <button
                type="button"
                onClick={() => {
                  const previousVenue = getValues(`itinerary.${itineraryFields.length - 1}.venue`) || getValues('eventMeta.venue') || '';
                  appendItineraryDay({
                    date: '',
                    timeRange: '',
                    venue: previousVenue,
                    activities: [{ time: '', activity: '' }]
                  });
                }}
                className="inline-flex items-center px-4 py-2 border border-transparent text-xs font-medium rounded-full shadow-sm text-white bg-indigo-600 hover:bg-indigo-700"
              >
                <CalendarPlus size={15} className="mr-1.5" /> Tambah Tarikh / Hari Baharu
              </button>
            </div>
          </div>

          {/* 6. Financials */}
          <div className={cardClass}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900">6. Implikasi Kewangan</h2>
              <button
                type="button"
                onClick={() => handleSectionAutoFill('financials')}
                className="inline-flex items-center gap-1 text-xs text-purple-700 hover:text-purple-900 bg-purple-50 hover:bg-purple-100 px-2.5 py-1 rounded-md border border-purple-200 transition font-medium"
                title="Isi contoh data untuk bahagian ini sahaja"
              >
                <Sparkles size={13} className="text-purple-600" /> Isi Contoh Bahagian
              </button>
            </div>
            
            <div className="mb-8">
              <h3 className="text-lg font-semibold text-gray-800 mb-3">Pendapatan</h3>
              <div className="space-y-3">
                {incFields.map((field, index) => (
                  <div key={field.id} className="flex gap-2 items-start">
                    <div className="w-2/3">
                      <input type="text" {...register(`financials.income.${index}.source`, { required: true })} className={inputClass} placeholder="Sumber Pendapatan" />
                    </div>
                    <div className="w-1/3">
                      <input type="number" step="0.01" {...register(`financials.income.${index}.amount`, { required: true })} className={inputClass} placeholder="RM" />
                    </div>
                    <button type="button" onClick={() => removeInc(index)} className="mt-1 p-2 text-red-600 hover:bg-red-50 rounded-md">
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))}
                <button type="button" onClick={() => appendInc({ source: '', amount: 0 })} className="mt-2 inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-full shadow-sm text-white bg-green-600 hover:bg-green-700">
                  <Plus size={14} className="mr-1" /> Tambah Pendapatan
                </button>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-3">Perbelanjaan</h3>
              <div className="space-y-4">
                {expFields.map((field, index) => (
                  <div key={field.id} className="bg-gray-50 p-4 rounded-md border border-gray-200">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-start">
                      <div>
                        <label className="text-xs text-gray-500">Kategori</label>
                        <select {...register(`financials.expenses.${index}.category`, { required: true })} className={inputClass}>
                          <option value="Breakfast">Sarapan</option>
                          <option value="Lunch">Makan Tengahari</option>
                          <option value="Dinner">Makan Malam</option>
                          <option value="Logistik">Logistik</option>
                          <option value="Cenderamata">Cenderamata</option>
                          <option value="Lain-lain">Lain-lain</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-xs text-gray-500">Perkara</label>
                        <input type="text" {...register(`financials.expenses.${index}.item`, { required: true })} className={inputClass} placeholder="cth: Makanan Peserta" />
                      </div>
                      <div>
                        <label className="text-xs text-gray-500">Pengiraan</label>
                        <input type="text" {...register(`financials.expenses.${index}.calculation`, { required: true })} className={inputClass} placeholder="cth: 100 pax x RM 10" />
                      </div>
                      <div>
                        <label className="text-xs text-gray-500">Sumber Peruntukan</label>
                        <select {...register(`financials.expenses.${index}.fundSource`, { required: true })} className={inputClass}>
                          <option value="">-- Pilih Sumber --</option>
                          {incomeSources.map((src, sIdx) => (
                            <option key={sIdx} value={src}>{src}</option>
                          ))}
                          {incomeSources.length === 0 && <option value="Peruntukan Mengurus">Peruntukan Mengurus</option>}
                        </select>
                      </div>
                      <div className="flex gap-2">
                        <div className="flex-1">
                          <label className="text-xs text-gray-500">Jumlah (RM)</label>
                          <input
                            type="number"
                            step="0.01"
                            {...register(`financials.expenses.${index}.amount`, { required: true })}
                            className={inputClass}
                          />
                        </div>
                        <button type="button" onClick={() => removeExp(index)} className="mt-6 p-2 text-red-600 hover:bg-red-100 rounded-md h-fit">
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                <button type="button" onClick={() => appendExp({ category: 'Breakfast', item: '', calculation: '', amount: 0, fundSource: '' })} className="mt-2 inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-full shadow-sm text-white bg-red-600 hover:bg-red-700">
                  <Plus size={14} className="mr-1" /> Tambah Perbelanjaan
                </button>
              </div>
            </div>
          </div>

          {/* 7. Signatures */}
          <div className={cardClass}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900">7. Tandatangan</h2>
              <button
                type="button"
                onClick={() => handleSectionAutoFill('signatures')}
                className="inline-flex items-center gap-1 text-xs text-purple-700 hover:text-purple-900 bg-purple-50 hover:bg-purple-100 px-2.5 py-1 rounded-md border border-purple-200 transition font-medium"
                title="Isi contoh data untuk bahagian ini sahaja"
              >
                <Sparkles size={13} className="text-purple-600" /> Isi Contoh Bahagian
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-gray-50 p-4 rounded-md">
                <h3 className="font-semibold text-gray-700 mb-2">Disediakan Oleh</h3>
                <div className="space-y-2">
                  <div>
                    <label className="text-xs text-gray-500">Nama</label>
                    <input type="text" {...register("signatures.preparedBy.name", { required: true })} 
                      onBlur={(e) => handleNameBlur("signatures.preparedBy.name", e.target.value)}
                      className={inputClass} />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500">Jawatan</label>
                    <SuggestiveInput
                      name="signatures.preparedBy.role"
                      control={control}
                      options={USIM_ROLES.preparedBy}
                      placeholder="cth: Pengarah Program"
                      rules={{ required: true }}
                      className={inputClass}
                      categoryName="Jawatan"
                    />
                  </div>
                </div>
              </div>
              <div className="bg-gray-50 p-4 rounded-md">
                <h3 className="font-semibold text-gray-700 mb-2">Disemak Oleh</h3>
                <div className="space-y-2">
                  <div>
                    <label className="text-xs text-gray-500">Nama</label>
                    <input type="text" {...register("signatures.reviewedBy.name", { required: true })} 
                      onBlur={(e) => handleNameBlur("signatures.reviewedBy.name", e.target.value)}
                      className={inputClass} />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500">Jawatan</label>
                    <SuggestiveInput
                      name="signatures.reviewedBy.role"
                      control={control}
                      options={USIM_ROLES.reviewedBy}
                      placeholder="cth: Penasihat Program"
                      rules={{ required: true }}
                      className={inputClass}
                      categoryName="Jawatan"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Submit Actions */}
          <div className="flex flex-col sm:flex-row flex-wrap gap-4 justify-center items-center py-6 border-t border-gray-200">
            <button type="submit" disabled={!isValid} className="w-full sm:w-auto inline-flex justify-center items-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 disabled:bg-gray-400 disabled:cursor-not-allowed">
              Jana Dokumen Preview
            </button>

            <button
              type="button"
              onClick={() => handleExportJson(formData || getValues())}
              className="w-full sm:w-auto inline-flex justify-center items-center px-5 py-3 border border-indigo-300 text-base font-medium rounded-md shadow-sm text-indigo-700 bg-white hover:bg-indigo-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              <Download className="mr-2" size={18} /> Muat Turun Data (.json)
            </button>
            
            {formData && (
              <PDFDownloadLink
                key={JSON.stringify(formData)}
                document={<PaperWorkDocument data={formData} />}
                fileName={`Kertas_Kerja_${formData.eventMeta.programName.replace(/\s+/g, '_') || 'Program'}.pdf`}
                className="w-full sm:w-auto inline-flex justify-center items-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
              >
                {({ loading }) =>
                  loading ? 'Menjana PDF...' : <><FileDown className="mr-2" /> Muat Turun PDF</>
                }
              </PDFDownloadLink>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

// Sub-component to handle nested field array for SubCommittee members
function SubCommitteeMembers({ subIndex, control, register, inputClass, handleNameBlur }) {
  const { fields, append, remove } = useFieldArray({
    control,
    name: `committee.subCommittees.${subIndex}.members`
  });

  return (
    <div className="ml-4 pl-4 border-l-2 border-indigo-200 space-y-2">
      {fields.map((field, index) => (
        <div key={field.id} className="flex gap-2 items-start">
          <div className="w-1/2">
            <input type="text" {...register(`committee.subCommittees.${subIndex}.members.${index}.name`, { required: true })} 
              onBlur={(e) => handleNameBlur(`committee.subCommittees.${subIndex}.members.${index}.name`, e.target.value)}
              className={inputClass} placeholder="Nama AJK" />
          </div>
          <div className="w-2/5">
            <input type="text" {...register(`committee.subCommittees.${subIndex}.members.${index}.matric`, { required: true })} className={inputClass} placeholder="No. Matrik" />
          </div>
          <button type="button" onClick={() => remove(index)} className="mt-1 p-2 text-red-600 hover:bg-red-50 rounded-md">
            <Trash2 size={18} />
          </button>
        </div>
      ))}
      <button type="button" onClick={() => append({ name: '', matric: '' })} className="text-xs text-indigo-600 hover:text-indigo-800 font-medium">
        + Tambah Ahli
      </button>
    </div>
  );
}

// Sub-component to handle nested field array for Itinerary day activities
function ItineraryDayActivities({ dayIndex, control, register, inputClass }) {
  const { fields, append, remove } = useFieldArray({
    control,
    name: `itinerary.${dayIndex}.activities`
  });

  return (
    <div className="space-y-3">
      {fields.map((field, index) => (
        <div key={field.id} className="flex gap-2 items-start">
          <div className="w-1/3">
            <input
              type="text"
              {...register(`itinerary.${dayIndex}.activities.${index}.time`, { required: true })}
              className={inputClass}
              placeholder="Masa (cth: 0800)"
            />
          </div>
          <div className="w-2/3">
            <input
              type="text"
              {...register(`itinerary.${dayIndex}.activities.${index}.activity`, { required: true })}
              className={inputClass}
              placeholder="Aktiviti"
            />
          </div>
          <button
            type="button"
            onClick={() => remove(index)}
            className="mt-1 p-2 text-red-600 hover:bg-red-50 rounded-md"
            title="Padam Aktiviti"
          >
            <Trash2 size={18} />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => append({ time: '', activity: '' })}
        className="mt-2 inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-full shadow-sm text-white bg-purple-600 hover:bg-purple-700"
      >
        <Plus size={14} className="mr-1" /> Tambah Aktiviti
      </button>
    </div>
  );
}

export default App;
