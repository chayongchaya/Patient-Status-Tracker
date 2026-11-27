import React, { useEffect, useRef, useState } from 'react';
import {
  Search,
  Activity,
  Printer,
  CheckCircle2,
  Scan,
  Volume2,
} from 'lucide-react';
import { Patient } from './patients';
import { getClinicLocationName } from './utils';

// ==========================================
// 📺 KIOSK WORKFLOW VIEW (TabletView.tsx)
// ==========================================
// หน้าจอนี้สำหรับตู้ให้บริการตนเองแบบตั้งโต๊ะหรือแท็บเล็ต (Kiosk/Tablet)
// - สำหรับเครื่องสลิปออฟไลน์และค้นหาคิวนัดหมายของผู้ป่วย
// - ตัวส่งต่อ: หน้าจอแยกนี้จะรับค่า Props และทำหน้าที่เรนเดอร์ UI ค้นหาด้วย HN 8 หลัก
// - และสั่งพิมพ์เมื่อกดปุ่ม Printer (Thermal css page-break-after สำหรับพิมพ์จริง)
// - อัปเดตใหม่: เพิ่มระบบบาร์โค้ดสแกนเนอร์อัจฉริยะ ดักจับคีย์บอร์ดระดับ Window (USB Barcode Reader) พร้อมจำลองเสียง "ปี๊บ" สัญญาณตรวจสำเร็จอัตโนมัติ!

export interface TabletViewProps {
  patients: Patient[];
  activePatientHN: string;
  setActivePatientHN: (hn: string) => void;
  activeClinicId: string;
  setActiveClinicId: (clinicId: string) => void;
  isTabletLocked: boolean;
  setIsTabletLocked: (locked: boolean) => void;
  tabletSearchValue: string;
  setTabletSearchValue: (val: string) => void;
  tabletSearchError: string;
  setTabletSearchError: (error: string) => void;
  tabletInactivitySeconds: number;
  kioskClicks: number;
  setKioskClicks: React.Dispatch<React.SetStateAction<number>>;
  setIsKioskMode: (kiosk: boolean) => void;
  setDeviceMode: (mode: 'responsive' | 'mobile-only' | 'desktop-patient' | 'mobile-patient') => void;
  setShowControlPanel: (show: boolean) => void;
  handlePrintTicket: () => void;
  handleTabletSearchSubmit: (e: React.FormEvent) => void;
}

export const TabletView: React.FC<TabletViewProps> = ({
  patients,
  activePatientHN,
  setActivePatientHN,
  activeClinicId,
  setActiveClinicId,
  isTabletLocked,
  setIsTabletLocked,
  tabletSearchValue,
  setTabletSearchValue,
  tabletSearchError,
  setTabletSearchError,
  tabletInactivitySeconds,
  kioskClicks,
  setKioskClicks,
  setIsKioskMode,
  setDeviceMode,
  setShowControlPanel,
  handlePrintTicket,
  handleTabletSearchSubmit,
}) => {
  const currentPatient = patients.find(p => p.hn === activePatientHN) || patients[0];

  // ตัวแปรสะสมตัวเลขจากเครื่องยิงบาร์โค้ดทางกายภาพ (Keyboard Wedge Scanner)
  const scannerBufferRef = useRef<string>('');
  const lastKeyTimeRef = useRef<number>(0);

  // ฟังก์ชันสากลในการจำลองเสียงสัญญาณปี๊บสั้น ๆ สไตล์เครื่องพยาบาล
  const playScannerBeep = (isSuccess: boolean) => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      if (isSuccess) {
        osc.frequency.setValueAtTime(1400, ctx.currentTime); // 1300Hz-1400Hz ปี๊บสั้นหวานเสียงสำเร็จ
        gain.gain.setValueAtTime(0.2, ctx.currentTime);
        osc.start();
        osc.stop(ctx.currentTime + 0.08); // ดับเสียงใน 80 มิลลิวินาที
      } else {
        osc.frequency.setValueAtTime(280, ctx.currentTime); // 280Hz ตี๊ดเตือนคลาดเคลื่อน
        gain.gain.setValueAtTime(0.35, ctx.currentTime);
        osc.start();
        osc.stop(ctx.currentTime + 0.28);
      }
    } catch (e) {
      console.warn('Audio Context is blocked or not supported on this client config: ', e);
    }
  };

  useEffect(() => {
    // ระบบดักสแกนคิวยิงบาร์โค้ดทางกายภาพ (Barcode Reader Event Keyboard Interface Listener)
    const handleGlobalBarcodeScan = (e: KeyboardEvent) => {
      // ดักรับสัญญาณสแกนคิ้วหรือบัตรประชาชนตลอดเวลาที่หน้าจอแท็บเล็ต Kiosk ทำงาน (ไม่ต้องคลิกโฟกัสช่องค้นหา)
      const now = Date.now();
      
      // เครื่องยิงสแกนจะมีความต่างเวลาการส่งคีย์สั้นมาก (< 50ms) 
      // หากห่างเกิน 180ms แปลว่าเป็นการป้อนปกติ คัดให้รีเซ็ต Buffer
      if (scannerBufferRef.current && now - lastKeyTimeRef.current > 180) {
        scannerBufferRef.current = '';
      }
      lastKeyTimeRef.current = now;

      // 2. สะสมเฉพาะตัวอักษรที่เป็นตัวเลข
      if (/^[0-9]$/.test(e.key)) {
        scannerBufferRef.current += e.key;
      }
      // 3. ยืนยันการรันเมื่อเครื่องส่งปุ่ม Enter ตบท้าย (มาตรฐาน Barcode Reader ส่วนใหญ่)
      else if (e.key === 'Enter') {
        const valueToSearch = scannerBufferRef.current.trim();
        // หลีกเลี่ยงกรณี Enter ทั่วไปที่ไม่มีตัวเลขสแกนสะสม
        if (valueToSearch && valueToSearch.length >= 3) {
          e.preventDefault();
          
          // ค้นหาประวัติผู้นัดตรวจวันนี้
          const matchee = patients.find(p => {
            const h = p.hn.trim();
            const cid = (p.citizenId || '').trim();
            const virtualCid = '11008' + h.padStart(8, '0');
            return h === valueToSearch || cid === valueToSearch || virtualCid === valueToSearch;
          });

          if (matchee) {
            playScannerBeep(true);
            setTabletSearchValue(valueToSearch);
            setTabletSearchError('');
            
            // เปลี่ยนคนไข้อัตโนมัติทันที
            setActivePatientHN(matchee.hn);
            setIsTabletLocked(false);
          } else {
            playScannerBeep(false);
            setTabletSearchValue(valueToSearch);
            setTabletSearchError(`สแกนไม่ผ่าน: ไม่พบข้อมูลหรือรหัสผู้ป่วย "${valueToSearch}" ในประวัตินัดวันนี้`);
            setIsTabletLocked(true); // เด้งสลับแสดงผลหน้าค้นหามีข้อผิดพลาดแสดงผลผู้รันใช้
          }
          scannerBufferRef.current = ''; // ล้างบัฟเฟอร์รอการยิงใบถัดไป
        }
      }
    };

    window.addEventListener('keydown', handleGlobalBarcodeScan);
    return () => {
      window.removeEventListener('keydown', handleGlobalBarcodeScan);
    };
  }, [patients, isTabletLocked, setActivePatientHN, setIsTabletLocked, setTabletSearchValue, setTabletSearchError]);

  if (!currentPatient) {
    return (
      <div className="p-8 text-center text-slate-500 font-bold">
        ไม่พบข้อมูลผู้ป่วย / No Patient Selected
      </div>
    );
  }

  const hasMultipleClinics = currentPatient.clinics.length > 1;
  const incompleteDoctorClinics = currentPatient.clinics.filter(
    c => currentPatient.statuses[c.id]?.meetDoctor !== 'completed'
  );

  const activeStatus = currentPatient.statuses[activeClinicId] || {
    clinicId: activeClinicId,
    navigatorNumber: '3032',
    registration: 'none',
    vitalSigns: 'pending',
    meetDoctor: 'pending',
    prescription: 'pending',
    finance: 'pending',
    receiveMedicine: 'pending'
  };

  const isPrescriptionBlocked = incompleteDoctorClinics.length > 0;
  const prescriptionStatus = isPrescriptionBlocked ? 'pending' : activeStatus.prescription;

  const isFinanceBlocked = isPrescriptionBlocked || (prescriptionStatus !== 'completed');
  const financeStatus = isFinanceBlocked ? 'pending' : activeStatus.finance;

  const isReceiveMedicineBlocked = isFinanceBlocked || (financeStatus !== 'completed');
  const receiveMedicineStatus = isReceiveMedicineBlocked ? 'pending' : activeStatus.receiveMedicine;

  // คำนวณรหัสสถานะที่มีความสำคัญสูงสุด เพื่อแสดงผลที่หน้าจอคุณคนไข้ทดแทนสปอนบาร์โค้ด
  let currentStepLabel = "วัดสัญญาณชีพ";
  let stepThemeCss = "bg-blue-50 border-blue-100/70 text-blue-700";

  if (receiveMedicineStatus === 'completed') {
    currentStepLabel = "เสร็จสิ้น • รับยาเรียบร้อยแล้ว ✓";
    stepThemeCss = "bg-emerald-50 border-emerald-100 text-emerald-700";
  } else if (receiveMedicineStatus === 'active') {
    currentStepLabel = "รับยา / ตรวจรับเวชภัณฑ์";
    stepThemeCss = "bg-teal-50 border-teal-100 text-teal-700 animate-pulse";
  } else if (financeStatus === 'active') {
    currentStepLabel = "ชำระเงิน / ยื่นการเงิน";
    stepThemeCss = "bg-amber-50 border-amber-100 text-amber-700 animate-pulse";
  } else if (prescriptionStatus === 'active') {
    currentStepLabel = "จัดบิลยา / เช็คคำสั่งแพทย์";
    stepThemeCss = "bg-indigo-50 border-indigo-100 text-indigo-700 animate-pulse";
  } else if (activeStatus.meetDoctor === 'active') {
    currentStepLabel = "เข้าพบแพทย์";
    stepThemeCss = "bg-sky-50 border-sky-100 text-sky-700 animate-pulse";
  } else if (activeStatus.vitalSigns === 'active') {
    currentStepLabel = "ชั่งน้ำหนัก / วัดสัญญาณชีพ";
    stepThemeCss = "bg-purple-50 border-purple-100 text-purple-700 animate-pulse";
  } else if (activeStatus.registration === 'none') {
    currentStepLabel = "ตรวจสอบสิทธิ์การรักษา";
    stepThemeCss = "bg-rose-50 border-rose-100 text-rose-700 animate-pulse";
  }

  const handleAdminEscape = () => {
    setKioskClicks(prev => {
      const next = prev + 1;
      if (next >= 5) {
        setIsKioskMode(false);
        setDeviceMode('responsive');
        setShowControlPanel(true);
        return 0;
      }
      return next;
    });
    setTimeout(() => {
      setKioskClicks(0);
    }, 4000);
  };

  if (isTabletLocked) {
    return (
      /* RENDER COHESIVE SELF-SERVICE KIOSK HEALTH CARD SEARCH VIEW */
      <div className="bg-slate-50/50 rounded-3xl p-6 lg:p-10 border border-slate-200 shadow-sm max-w-2xl mx-auto w-full space-y-7 animate-fade-in flex flex-col items-center">
        {/* Header escape to developer control */}
        <div 
          className="text-center space-y-2 mb-4 w-full cursor-pointer select-none"
          onClick={handleAdminEscape}
          title="คลิกที่นี่ 5 ครั้งเพื่อกลับสู่โหมดผู้ดูแลระบบ"
        >
          <div className="w-16 h-16 bg-blue-105 rounded-2xl flex items-center justify-center text-blue-600 mx-auto shadow-sm">
            <Search className="w-8 h-8" />
          </div>
          {kioskClicks > 0 && (
            <span className="text-[10px] text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100 font-extrabold tracking-wider uppercase inline-block animate-bounce mt-2 animate-duration-1000">
              แตะอีก {5 - kioskClicks} ครั้งเพื่อกลับ
            </span>
          )}
          <h2 className="text-2xl font-black text-slate-800 mt-3 tracking-tight">ตู้เช็คสถานะคิวนำทางอัตโนมัติ</h2>
        </div>

        {/* Search Card Container */}
        <div className="bg-white rounded-[2rem] p-6 lg:p-8 border border-slate-205 shadow-md w-full relative overflow-hidden flex flex-col gap-5">
          <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-blue-50/25 via-blue-50/5 to-transparent rounded-full -mr-10 -mt-10 pointer-events-none"></div>
          
          <form onSubmit={handleTabletSearchSubmit} className="space-y-4 relative z-10 w-full">
            <div className="flex flex-col gap-1.5 text-left">
              <label htmlFor="tablet-search-input" className="text-[10.5px] text-slate-400 font-black uppercase tracking-wider block">
                ระบุเลข HN (3-8 หลัก) หรือเลขบัตรประชาชน (13 หลัก)
              </label>
              <div className="relative">
                <input
                  id="tablet-search-input"
                  type="text"
                  pattern="[0-9]*"
                  inputMode="numeric"
                  placeholder="กรอกเฉพาะตัวเลขเท่านั้น เช่น 51019319 หรือ 1100851019319"
                  value={tabletSearchValue}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, ''); // Ensure only digits!
                    setTabletSearchValue(val);
                    setTabletSearchError('');
                  }}
                  className="w-full bg-slate-50 hover:bg-slate-100/50 focus:bg-white border-2 border-slate-200 focus:border-blue-500 rounded-2xl px-5 py-4 text-base font-extrabold font-mono tracking-widest text-slate-800 outline-none transition-all placeholder:text-slate-400 placeholder:font-sans placeholder:text-xs placeholder:tracking-normal"
                />
                <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-slate-400">
                  <Search className="w-5 h-5" />
                </div>
              </div>
              
              {/* Invalid length warning message */}
              {tabletSearchValue.length > 0 && !((tabletSearchValue.length >= 3 && tabletSearchValue.length <= 8) || tabletSearchValue.length === 13) && (
                <p className="text-rose-500 text-xs font-semibold mt-1 flex items-center gap-1 animate-pulse">
                  <span>⚠️ กรอกไม่ถูกต้อง (ต้องเป็นเลข 3-8 หลัก หรือ 13 หลัก)</span>
                </p>
              )}

              {/* Explicit "กรอกไม่ถูกต้อง" block as requested for listed error numbers */}
              {tabletSearchValue.length > 0 && [1, 2, 9, 10, 11, 12, 14].includes(tabletSearchValue.length) && (
                <p id="explicit-validation-error" className="text-rose-600 text-xs font-black mt-1 animate-pulse bg-rose-50 border border-rose-100 px-2.5 py-1 rounded-lg w-fit">
                  กรอกไม่ถูกต้อง
                </p>
              )}

              {/* Incorrect matching search results error */}
              {tabletSearchError && (
                <p className="text-rose-600 text-xs font-bold mt-1.5 flex items-center gap-1 bg-rose-50 border border-rose-100 px-2.5 py-1 rounded-lg">
                  <span>❌ {tabletSearchError}</span>
                </p>
              )}
              
              {/* Barcode scanner status banner removed from first screen under input box */}
            </div>

            <button
              type="submit"
              disabled={!((tabletSearchValue.length >= 3 && tabletSearchValue.length <= 8) || tabletSearchValue.length === 13)}
              className="w-full bg-slate-900 hover:bg-slate-850 disabled:bg-slate-100 disabled:text-slate-400 text-white font-extrabold text-xs py-4 rounded-2xl transition-all shadow-md enabled:hover:shadow-lg enabled:active:scale-[0.98] cursor-pointer disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>ค้นหาข้อมูลคิวของฉัน</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50/50 rounded-3xl p-6 lg:p-10 border border-slate-200 shadow-sm max-w-6xl mx-auto w-full space-y-7 animate-fade-in relative">
      {/* Visual indicator of auto checkout/lock */}
      <div id="tablet-countdown-indicator" className="absolute top-3 right-3 md:top-4 md:right-4 bg-slate-900/90 text-slate-100 backdrop-blur-sm text-[10px] sm:text-[10.5px] uppercase font-black tracking-wider px-3 py-1.5 rounded-full flex items-center gap-1.5 sm:gap-2 shadow-md border border-slate-800 z-[55] pointer-events-none">
        <span className="relative flex h-1.5 w-1.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-blue-500"></span>
        </span>
        <span className="font-sans">กลับหน้าแรกอัตโนมัติใน:</span>
        <span className="font-mono text-blue-400 font-extrabold text-xs">{tabletInactivitySeconds} วินาที</span>
      </div>

      {/* 25% Portion: Patient Info */}
      <div className="bg-white rounded-[2.5rem] p-8 md:p-10 border border-slate-200/80 shadow-sm relative overflow-hidden flex flex-col gap-8 min-h-[160px]">
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-blue-50/40 via-blue-50/10 to-transparent rounded-full -mr-10 -mt-10 pointer-events-none"></div>

        <div className="flex items-center select-none relative z-10 w-full animate-fade-in">
          <div className="flex flex-col md:flex-row md:items-center justify-between w-full gap-4">
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight leading-tight py-1 flex flex-col gap-1 md:gap-2">
              <span className="block">คุณ{currentPatient.firstName}</span>
              <span className="block">{currentPatient.lastName}</span>
            </h2>
            <span className="text-xl md:text-2xl lg:text-3xl font-bold text-slate-500 bg-slate-100 px-5 py-2.5 rounded-2xl border border-slate-200 tracking-normal inline-flex items-center leading-normal shrink-0">
              อายุ {currentPatient.age} ปี
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full relative z-10">
          <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-150 flex flex-col justify-center">
            <span className="text-[11px] md:text-xs text-slate-400 block font-bold uppercase tracking-wider">เลขประวัติ (HN)</span>
            <span className="font-mono text-sm md:text-base text-slate-900 font-black block mt-0.5 leading-normal">{currentPatient.hn}</span>
          </div>

          <div className="bg-emerald-50/40 rounded-2xl p-4 border border-emerald-150 flex flex-col justify-center">
            <span className="text-[11px] md:text-xs text-emerald-600 block font-bold font-sans uppercase tracking-wider">สิทธิ์การรักษา</span>
            <span className="text-sm md:text-base text-emerald-900 font-black truncate block mt-0.5 leading-normal pb-0.5">{currentPatient.coverage || "สิทธิการรักษาทั่วไป"}</span>
          </div>
        </div>
      </div>

      {/* 25% Portion: Huge Queue Number & Huge Print Button */}
      <div className="grid grid-cols-1 gap-8 items-stretch">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-[2.5rem] p-8 md:p-10 text-center text-white shadow-lg border border-blue-700 col-span-12 flex flex-col justify-center relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 rounded-full -mr-12 -mt-12 pointer-events-none"></div>
          <div className="absolute -left-12 -bottom-12 w-40 h-40 bg-white/5 rounded-full pointer-events-none"></div>

          <div className="relative z-10 space-y-3">
            <span className="text-white/85 text-sm md:text-base font-black tracking-widest uppercase block font-sans">เลขนำทางคิวเดี่ยว</span>
            <div className="text-6xl md:text-8xl lg:text-9xl font-black text-white font-mono tracking-tight select-all drop-shadow-md py-2">
              {currentPatient.navigatorNumber}
            </div>
          </div>
        </div>

        <button
          onClick={handlePrintTicket}
          className="bg-white hover:bg-slate-50 text-indigo-700 rounded-[2.5rem] p-8 md:p-10 border-3 border-dashed border-indigo-200 transition-all shadow-md col-span-12 flex flex-col sm:flex-row items-center justify-center gap-6 md:gap-8 cursor-pointer active:scale-[0.98] group/print text-center sm:text-left"
          title="พิมพ์ประวัติใบนำทางกระดาษออฟไลน์"
          type="button"
        >
          <div className="p-6 bg-indigo-50 border border-indigo-100 rounded-full group-hover/print:scale-110 transition-transform duration-300 shadow-sm shrink-0">
            <Printer className="w-12 h-12 md:w-16 md:h-16 text-indigo-600" />
          </div>
          <div>
            <h3 className="text-2xl md:text-3xl font-black text-slate-900 leading-normal py-2 group-hover/print:text-indigo-700">พิมพ์ใบตารางคิวนำทางกระดาษ</h3>
          </div>
        </button>
      </div>

      <hr className="border-slate-200/60 my-6" />

      {/* 50% Portion: Clinic Selector & Timeline Checkpoints */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Clinic Selector */}
        <div className="bg-white rounded-3xl p-6 md:p-7 border border-slate-200/80 shadow-xs flex flex-col justify-between h-full lg:col-span-12 w-full gap-5">
          <div className="space-y-4 flex-1 flex flex-col">
            <div className="w-full min-h-[56px] flex items-center justify-between border-b-2 border-slate-100 pb-3 gap-4">
              <h3 className="text-lg md:text-xl lg:text-2xl font-black text-black uppercase tracking-widest font-mono leading-relaxed py-1">
                แผนกตรวจวันนี้ ({currentPatient.clinics.length} คลินิก)
              </h3>
              <span className="text-[10px] md:text-xs font-black text-blue-600 bg-blue-50/80 border border-blue-100 px-3 py-1.5 rounded-full shadow-2xs leading-normal shrink-0">
                แตะสลับคิวด้านล่าง
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 w-full content-start mt-1">
              {currentPatient.clinics.map(clinic => {
                const isClinicSelected = activeClinicId === clinic.id;
                const clinicStatus = currentPatient.statuses[clinic.id];
                const isMetDoctor = clinicStatus?.meetDoctor === 'completed';
                const isFullyCompleted = clinicStatus?.receiveMedicine === 'completed';
                const isCompleted = isMetDoctor || isFullyCompleted;

                const statusText = clinicStatus
                  ? isCompleted ? 'เสร็จสิ้น ✓'
                    : clinicStatus.meetDoctor === 'active' ? 'พบแพทย์'
                      : clinicStatus.vitalSigns === 'active' ? 'วัดสัญญาณชีพ'
                        : clinicStatus.registration === 'none' ? 'รอลงทะเบียน' : 'รอรับบริการ'
                  : 'รอรับคิว';

                return (
                  <button
                    key={clinic.id}
                    onClick={() => setActiveClinicId(clinic.id)}
                    className={`flex items-center justify-between p-4 md:p-4.5 rounded-2xl text-left border transition-all cursor-pointer group w-full ${isClinicSelected
                      ? isCompleted 
                        ? 'bg-emerald-50/15 border-emerald-500 shadow-xs ring-2 ring-emerald-500/10' 
                        : 'bg-blue-50/15 border-blue-500 shadow-xs ring-2 ring-blue-500/10'
                      : 'bg-slate-50/50 hover:bg-slate-50 border-slate-100 font-medium'
                    }`}
                  >
                    <div className="flex flex-col">
                      <h4 className="text-sm md:text-base font-black text-slate-950 group-hover:text-blue-700 transition-colors leading-relaxed py-1">
                        {clinic.thaiName.split('(')[0].trim()}
                      </h4>
                    </div>
                    <span className={`text-[10px] md:text-xs px-2.5 py-1 rounded-full font-extrabold ${
                      isCompleted 
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                        : isClinicSelected 
                          ? 'bg-blue-50 text-blue-700 border border-blue-200' 
                          : 'bg-slate-100 text-slate-500 border border-slate-200'
                    }`}>
                      {statusText}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Location Detail Block */}
          <div className="bg-blue-50/45 border border-blue-100 rounded-3xl p-5 md:p-6 flex items-center gap-4 mt-auto shrink-0 w-full animate-fade-in">
            <div className="p-3.5 bg-blue-600 rounded-2xl text-white shrink-0 shadow-sm">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
            </div>
            <div className="min-w-0 pr-2 py-1.5 font-sans">
              <p className="text-xs text-blue-900 font-extrabold tracking-wider uppercase leading-relaxed py-0.5">สถานที่บริการปัจจุบันของคุณ</p>
              <h3 className="text-base md:text-lg lg:text-xl font-black text-blue-950 mt-1 pb-1 leading-relaxed break-words">
                {getClinicLocationName(activeClinicId)}
              </h3>
            </div>
          </div>
        </div>

        {/* Timeline Checkpoints */}
        <div className="lg:col-span-12 bg-white rounded-[2rem] p-6 lg:p-8 border border-slate-200/85 shadow-xs relative">
          <div className="relative space-y-6">
            <div className="absolute left-[19px] top-6 bottom-6 w-[2px] bg-slate-100 z-0"></div>

            {/* 1. งานลงทะเบียน */}
            <div className="flex gap-4 items-start relative z-10 transition-opacity duration-300">
              <div className="w-[40px] flex justify-center shrink-0">
                {activeStatus.registration === 'completed' ? (
                  <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center shadow-md">
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                  </div>
                ) : (
                  <div className="w-5 h-5 rounded-full bg-slate-300 flex items-center justify-center">
                    <div className="w-1.5 h-1.5 rounded-full bg-slate-400"></div>
                  </div>
                )}
              </div>

              <div className={`flex-1 p-6 md:p-7 rounded-3xl border transition-all ${activeStatus.registration === 'completed'
                ? 'bg-emerald-50/40 border-emerald-500/40 shadow-xs'
                : 'bg-slate-50/60 border-slate-200/80'
                }`}>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <h4 className={`text-lg md:text-xl font-black tracking-tight ${activeStatus.registration === 'completed' ? 'text-slate-900' : 'text-slate-800'}`}>1. งานลงทะเบียน</h4>
                  <span className={`text-xs md:text-sm px-4 py-1.5 rounded-full font-black uppercase tracking-wider shadow-2xs ${activeStatus.registration === 'completed' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-slate-100 text-slate-500 border border-slate-200'}`}>
                    {activeStatus.registration === 'completed' ? 'ลงทะเบียนแล้ว' : 'ยังไม่ได้ลงทะเบียน'}
                  </span>
                </div>
              </div>
            </div>

            {/* 2. v/s */}
            <div className="flex gap-4 items-start relative z-10 transition-opacity duration-350">
              <div className="w-[40px] flex justify-center shrink-0">
                {activeStatus.vitalSigns === 'completed' ? (
                  <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center shadow-md">
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                  </div>
                ) : activeStatus.vitalSigns === 'active' ? (
                  <div className="w-6 h-6 rounded-full bg-blue-500 ring-4 ring-blue-100 flex items-center justify-center shadow-md font-bold">
                    <div className="w-2 h-2 bg-white rounded-full"></div>
                  </div>
                ) : (
                  <div className="w-5 h-5 rounded-full bg-slate-300 flex items-center justify-center">
                    <div className="w-1.5 h-1.5 rounded-full bg-slate-400"></div>
                  </div>
                )}
              </div>

              <div className={`flex-1 p-6 md:p-7 rounded-3xl border transition-all ${activeStatus.vitalSigns === 'completed'
                ? 'bg-emerald-50/40 border-emerald-500/40 shadow-xs'
                : activeStatus.vitalSigns === 'active'
                  ? 'bg-blue-50/90 border-blue-300 shadow-md ring-2 ring-blue-500/5'
                  : 'bg-slate-50/60 border-slate-200/80'
                }`}>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <h4 className={`text-lg md:text-xl font-black tracking-tight ${activeStatus.vitalSigns === 'active' ? 'text-blue-800 font-extrabold' : 'text-slate-900'}`}>
                    2. v/s (วัดสัญญาณชีพ)
                  </h4>
                  <span className={`text-xs md:text-sm px-4 py-1.5 rounded-full font-black uppercase tracking-wider shadow-2xs ${activeStatus.vitalSigns === 'completed' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                    activeStatus.vitalSigns === 'active' ? 'bg-blue-100 text-blue-700 animate-pulse border border-blue-200 shadow-xs' : 'bg-slate-100 text-slate-500 border border-slate-200'
                    }`}>
                    {activeStatus.vitalSigns === 'completed' ? 'เสร็จสิ้น' : activeStatus.vitalSigns === 'active' ? 'กำลังดำเนินการ' : 'รอรับอุปกรณ์'}
                  </span>
                </div>
              </div>
            </div>

            {/* 3. พบแพทย์ */}
            <div className="flex gap-4 items-start relative z-10 transition-opacity duration-300">
              <div className="w-[40px] flex justify-center shrink-0">
                {activeStatus.meetDoctor === 'completed' ? (
                  <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center shadow-md">
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                  </div>
                ) : activeStatus.meetDoctor === 'active' ? (
                  <div className="w-6 h-6 rounded-full bg-blue-500 ring-4 ring-blue-100 flex items-center justify-center shadow-md font-bold">
                    <div className="w-2 h-2 bg-white rounded-full"></div>
                  </div>
                ) : (
                  <div className="w-5 h-5 rounded-full bg-slate-300 flex items-center justify-center">
                    <div className="w-1.5 h-1.5 rounded-full bg-slate-400"></div>
                  </div>
                )}
              </div>

              <div className={`flex-1 p-6 md:p-7 rounded-3xl border transition-all ${activeStatus.meetDoctor === 'completed'
                ? 'bg-emerald-50/40 border-emerald-500/40 shadow-xs'
                : activeStatus.meetDoctor === 'active'
                  ? 'bg-blue-50/90 border-blue-300 shadow-md ring-2 ring-blue-500/5'
                  : 'bg-slate-50/60 border-slate-200/80'
                }`}>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <h4 className={`text-lg md:text-xl font-black tracking-tight ${activeStatus.meetDoctor === 'active' ? 'text-blue-800' : 'text-slate-900'}`}>3. พบแพทย์</h4>
                  <span className={`text-xs md:text-sm px-4 py-1.5 rounded-full font-black uppercase tracking-wider shadow-2xs ${activeStatus.meetDoctor === 'completed' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                    activeStatus.meetDoctor === 'active' ? 'bg-blue-100 text-blue-750 border border-blue-200 shadow-xs' : 'bg-slate-100 text-slate-500 border border-slate-200'
                    }`}>
                    {activeStatus.meetDoctor === 'completed' ? 'ตรวจวินิจฉัยแล้ว' : activeStatus.meetDoctor === 'active' ? 'กำลังรับการวินิจฉัย' : 'รอแพทย์เรียก'}
                  </span>
                </div>
              </div>
            </div>

            {/* 4. ใบยา */}
            <div className="flex gap-4 items-start relative z-10 transition-opacity duration-300">
              <div className="w-[40px] flex justify-center shrink-0">
                {prescriptionStatus === 'completed' ? (
                  <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center shadow-md">
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                  </div>
                ) : !isPrescriptionBlocked && prescriptionStatus === 'active' ? (
                  <div className="w-6 h-6 rounded-full bg-blue-500 ring-4 ring-blue-100 flex items-center justify-center shadow-md font-bold">
                    <div className="w-2 h-2 bg-white rounded-full"></div>
                  </div>
                ) : isPrescriptionBlocked ? (
                  <div className="w-6 h-6 rounded-full bg-amber-400 flex items-center justify-center ring-4 ring-amber-100 shadow-md font-extrabold pb-0.5">
                    <span className="text-xs text-amber-955 font-black">!</span>
                  </div>
                ) : (
                  <div className="w-5 h-5 rounded-full bg-slate-300 flex items-center justify-center">
                    <div className="w-1.5 h-1.5 rounded-full bg-slate-400"></div>
                  </div>
                )}
              </div>

              <div className={`flex-1 p-6 md:p-7 rounded-3xl border transition-all ${prescriptionStatus === 'completed'
                ? 'bg-emerald-50/40 border-emerald-500/40 shadow-xs'
                : !isPrescriptionBlocked && prescriptionStatus === 'active'
                  ? 'bg-blue-50/90 border-blue-300 shadow-md ring-2 ring-blue-500/5'
                  : isPrescriptionBlocked
                    ? 'bg-amber-50/60 border-amber-350 shadow-xs'
                    : 'bg-slate-50/60 border-slate-200/80'
                }`}>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <h4 className={`text-lg md:text-xl font-black tracking-tight ${!isPrescriptionBlocked && prescriptionStatus === 'active' ? 'text-blue-800' : 'text-slate-900'}`}>4. ใบยา</h4>
                  <span className={`text-xs md:text-sm px-4 py-1.5 rounded-full font-black uppercase tracking-wider shadow-2xs ${prescriptionStatus === 'completed' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                    isPrescriptionBlocked ? 'bg-amber-100 text-amber-800 border border-amber-200 shadow-xs' :
                    prescriptionStatus === 'active' ? 'bg-blue-100 text-blue-750 animate-pulse border border-blue-200 shadow-xs' : 'bg-slate-100 text-slate-500 border border-slate-200'
                    }`}>
                    {prescriptionStatus === 'completed' ? 'รวมใบเสร็จใบยาแล้ว' :
                      isPrescriptionBlocked ? 'รอแพทย์ส่งคำสั่งส่งยา' :
                      prescriptionStatus === 'active' ? 'กำลังจัดการ' : 'รอการสรุปแผน'}
                  </span>
                </div>
              </div>
            </div>

            {/* 5. การเงิน */}
            <div className="flex gap-4 items-start relative z-10 transition-opacity duration-305">
              <div className="w-[40px] flex justify-center shrink-0">
                {financeStatus === 'completed' ? (
                  <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center shadow-md">
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                  </div>
                ) : financeStatus === 'active' ? (
                  <div className="w-6 h-6 rounded-full bg-blue-500 ring-4 ring-blue-100 flex items-center justify-center shadow-md font-bold">
                    <div className="w-2 h-2 bg-white rounded-full"></div>
                  </div>
                ) : (
                  <div className="w-5 h-5 rounded-full bg-slate-300 flex items-center justify-center">
                    <div className="w-1.5 h-1.5 rounded-full bg-slate-400"></div>
                  </div>
                )}
              </div>

              <div className={`flex-1 p-6 md:p-7 rounded-3xl border transition-all ${financeStatus === 'completed'
                ? 'bg-emerald-50/40 border-emerald-500/40 shadow-xs'
                : financeStatus === 'active'
                  ? 'bg-blue-50/90 border-blue-300 shadow-md ring-2 ring-blue-500/5'
                  : 'bg-slate-50/60 border-slate-200/80'
                }`}>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <h4 className={`text-lg md:text-xl font-black tracking-tight ${financeStatus === 'active' ? 'text-blue-800' : 'text-slate-900'}`}>5. การเงิน</h4>
                  <span className={`text-xs md:text-sm px-4 py-1.5 rounded-full font-black uppercase tracking-wider shadow-2xs ${financeStatus === 'completed' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                    financeStatus === 'active' ? 'bg-blue-100 text-blue-700 animate-pulse border border-blue-200 shadow-xs' : 'bg-slate-100 text-slate-500 border border-slate-200'
                    }`}>
                    {financeStatus === 'completed' ? 'ชำระค่ารักษาแล้ว' : financeStatus === 'active' ? 'รอเรียกชำระเงิน' : 'รอชำระเงิน'}
                  </span>
                </div>
              </div>
            </div>

            {/* 6. รับยา */}
            <div className="flex gap-4 items-start relative z-10 transition-opacity duration-300">
              <div className="w-[40px] flex justify-center shrink-0">
                {receiveMedicineStatus === 'completed' ? (
                  <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center shadow-md">
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                  </div>
                ) : !isReceiveMedicineBlocked && receiveMedicineStatus === 'active' ? (
                  <div className="w-6 h-6 rounded-full bg-blue-500 ring-4 ring-blue-100 flex items-center justify-center shadow-md font-bold">
                    <div className="w-2 h-2 bg-white rounded-full"></div>
                  </div>
                ) : (
                  <div className="w-5 h-5 rounded-full bg-slate-300 flex items-center justify-center">
                    <div className="w-1.5 h-1.5 rounded-full bg-slate-400"></div>
                  </div>
                )}
              </div>

              <div className={`flex-1 p-6 md:p-7 rounded-3xl border transition-all ${receiveMedicineStatus === 'completed'
                ? 'bg-emerald-50/40 border-emerald-500/40 shadow-xs'
                : !isReceiveMedicineBlocked && receiveMedicineStatus === 'active'
                  ? 'bg-blue-50/90 border-blue-300 shadow-md ring-2 ring-blue-500/5'
                  : 'bg-slate-50/60 border-slate-200/80'
                }`}>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <h4 className={`text-lg md:text-xl font-black tracking-tight ${receiveMedicineStatus === 'active' ? 'text-blue-800' : 'text-slate-900'}`}>
                    6. รับยา
                  </h4>
                  <span className={`text-xs md:text-sm px-4 py-1.5 rounded-full font-black uppercase tracking-wider shadow-2xs ${receiveMedicineStatus === 'completed' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                    isReceiveMedicineBlocked ? 'bg-slate-100 text-slate-500 border border-slate-200' :
                    receiveMedicineStatus === 'active' ? 'bg-blue-100 text-blue-700 animate-pulse border border-blue-200 shadow-xs' : 'bg-slate-100 text-slate-500 border border-slate-200'
                    }`}>
                    {receiveMedicineStatus === 'completed' ? 'จัดยาเสร็จสิ้น' :
                      isReceiveMedicineBlocked ? 'รอชำระเงิน' :
                      receiveMedicineStatus === 'active' ? 'รอเรียกคิวรับยา' : 'รอชำระเงิน'}
                  </span>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};
