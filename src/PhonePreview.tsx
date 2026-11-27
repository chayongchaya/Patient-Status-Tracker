import React from 'react';
import {
  QrCode,
  X,
} from 'lucide-react';
import { Patient } from './patients';
import { getClinicLocationName } from './utils';

// ==========================================
// 📱 PATIENT PHONE PREVIEW (PhonePreview.tsx)
// ==========================================
// ส่วนนี้จำลองหน้าต่างสมาร์ตโฟนโมบายนำทางของผู้ป่วย (Mobile Milestone Tracker)
// - รับค่าสเตตัสของผู้ป่วยรายวันและเรนเดอร์ในลักษณะกล่อง Tracker มิลสโตน
// - ปรับสีตามสถานะแอนาล็อกสะท้อนการคืบหน้า (Emerald Green = สำเร็จ, Ocean Blue = กำลังทำ, Slate Gray = ยังไม่เริ่ม)
// - นักพัฒนาสามารถนำโครงสร้าง DOM/Tailwind ชุดนี้ไปใช้เขียนร่วมกับ Mobile Web App หรือ Hybrid App ในระบบจริงได้ทันที

export interface PhonePreviewProps {
  patients: Patient[];
  activePatientHN: string;
  activeClinicId: string;
  setActiveClinicId: (clinicId: string) => void;
  showQRScanner: boolean;
  setShowQRScanner: (show: boolean) => void;
  scanStatus: string;
  setScanStatus: (status: string) => void;
  isNativeFullScreen?: boolean;
  handleScanSimulation: (hn: string) => void;
}

export const PhonePreview: React.FC<PhonePreviewProps> = ({
  patients,
  activePatientHN,
  activeClinicId,
  setActiveClinicId,
  showQRScanner,
  setShowQRScanner,
  scanStatus,
  setScanStatus,
  isNativeFullScreen = false,
  handleScanSimulation
}) => {
  const currentPatient = patients.find(p => p.hn === activePatientHN) || patients[0];

  if (!currentPatient) {
    return (
      <div className="p-8 text-center text-slate-500 font-bold">
        ไม่พบข้อมูลผู้ป่วย / No Patient Selected
      </div>
    );
  }

  const incompleteDoctorClinics = currentPatient.clinics.filter(
    c => currentPatient.statuses[c.id]?.meetDoctor !== 'completed'
  );
  const hasIncompleteDoctorClinics = incompleteDoctorClinics.length > 0;

  const allClinicsCompleted = currentPatient.clinics.every(c => {
    const cStatus = currentPatient.statuses[c.id];
    return cStatus?.meetDoctor === 'completed' || cStatus?.receiveMedicine === 'completed';
  });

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

  const isPrescriptionBlocked = hasIncompleteDoctorClinics;
  const prescriptionStatus = isPrescriptionBlocked ? 'pending' : activeStatus.prescription;

  const isFinanceBlocked = isPrescriptionBlocked || (prescriptionStatus !== 'completed');
  const financeStatus = isFinanceBlocked ? 'pending' : activeStatus.finance;

  const isReceiveMedicineBlocked = isFinanceBlocked || (financeStatus !== 'completed');
  const receiveMedicineStatus = isReceiveMedicineBlocked ? 'pending' : activeStatus.receiveMedicine;

  return (
    <div className={isNativeFullScreen
      ? "w-full max-w-md min-h-[100dvh] bg-slate-100 flex flex-col relative shadow-md border-x border-slate-200/80 mx-auto"
      : "w-[375px] h-[780px] bg-slate-100 rounded-[3rem] shadow-2xl border-[12px] border-slate-900 flex flex-col overflow-hidden relative"
    }>
      {/* Phone Notch/Header Spacer */}
      {!isNativeFullScreen && (
        <div className="bg-slate-900 text-white px-6 pt-3 pb-2 flex justify-between items-center text-[10px] select-none shrink-0 z-20 relative">
          <span className="font-semibold text-slate-200">09:41 น.</span>
          <div className="w-20 h-4 bg-black rounded-full absolute left-1/2 transform -translate-x-1/2 top-1.5"></div>
          <div className="flex items-center gap-1 text-slate-300">
            <span className="text-[8px] bg-emerald-500 text-white px-1 py-0.2 rounded font-black">5G</span>
            <span>🔋 100%</span>
          </div>
        </div>
      )}

      {/* Sleek App Header with patient info */}
      <div className="bg-white/75 backdrop-blur-sm pt-5 pb-5 px-5 text-slate-800 rounded-b-[2.5rem] border-b border-slate-250/20 shadow-xs relative shrink-0 z-10">
        <div className="flex flex-col">
          <div className="flex justify-between items-baseline min-w-0">
            <h1 className="text-base font-black tracking-tight truncate text-slate-900">{currentPatient.firstName} {currentPatient.lastName}</h1>
            <span className="bg-slate-100 text-slate-600 border border-slate-220 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold shrink-0">HN: {currentPatient.hn}</span>
          </div>
          <p className="text-[11px] text-slate-500 leading-tight mt-0.5 font-semibold">
            อายุ {currentPatient.age} ปี • เพศ {currentPatient.gender}
          </p>

          {currentPatient.coverage && (
            <p className="text-[10.5px] font-extrabold text-emerald-600 flex items-center gap-1 mt-1.5">
              <span>สิทธิการรักษา:</span>
              <span className="bg-emerald-50/70 border border-emerald-200 text-emerald-700 px-1.5 py-0.2 rounded">{currentPatient.coverage}</span>
            </p>
          )}
        </div>
      </div>

      {/* Patient Tracking Screen Body */}
      <div className="flex-1 overflow-y-auto bg-slate-100 pb-16 pt-3 px-4" style={{ WebkitOverflowScrolling: 'touch' }}>

        {/* EXTREMELY BIG NAVIGATOR CARD */}
        <div className="bg-white rounded-[2rem] p-5 text-center border border-slate-200/80 shadow-xs mb-4 relative overflow-hidden">
          <div className={`absolute top-0 left-0 right-0 h-1 ${receiveMedicineStatus === 'completed' || allClinicsCompleted ? 'bg-emerald-500' : 'bg-blue-500'}`}></div>
          <span className="text-slate-500 text-[10px] font-extrabold uppercase tracking-widest block font-sans">เลขนำทางของคุณ (คิวเดี่ยว)</span>
          <div className="text-6xl font-black text-slate-800 my-1 font-mono tracking-tight tabular-nums select-all">
            {currentPatient.navigatorNumber}
          </div>

          <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold mt-1 ${receiveMedicineStatus === 'completed' || allClinicsCompleted
            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            : 'bg-blue-50 text-blue-600'
            }`}>
            {!(receiveMedicineStatus === 'completed' || allClinicsCompleted) && (
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 bg-blue-400"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
              </span>
            )}
            <span>
              สถานะ: {
                receiveMedicineStatus === 'completed' || allClinicsCompleted ? 'เสร็จสิ้นการบริการ' :
                  receiveMedicineStatus === 'active' ? 'รับยา' :
                    financeStatus === 'active' ? 'การเงิน / จ่ายค่ารักษา' :
                      prescriptionStatus === 'active' ? 'ตรวจสอบใบยา' :
                        activeStatus.meetDoctor === 'active' ? 'เข้าพบแผนกแพทย์' :
                          activeStatus.vitalSigns === 'active' ? 'วัดสัญญาณชีพ (V/S)' :
                            activeStatus.registration === 'none' ? 'รอลงทะเบียนสิทธิ์' : 'ลงทะเบียนสำเร็จ'
              }
            </span>
          </div>
        </div>

        {/* MODERN BENTO GRID SWITCHER */}
        <div className="bg-white rounded-[2rem] p-5 border border-slate-200/80 shadow-xs mb-4">
          <div className="flex items-center justify-between mb-4 px-0.5">
            <div>
              <p className="text-[11px] text-slate-500 font-extrabold tracking-widest uppercase">
                นัดหมายรับการรักษาตรวจวันนี้
              </p>
              <p className="text-[12px] text-slate-800 font-extrabold mt-0.5">
                แตะเลือกแผนก เพื่อดูขั้นตอนนำทาง
              </p>
            </div>
            <span className="text-[10px] text-blue-600 bg-blue-50/80 px-2.5 py-1 rounded-full font-black border border-blue-100/70 shrink-0">
              รวม {currentPatient.clinics.length} แผนก
            </span>
          </div>

          <div className={`grid ${currentPatient.clinics.length > 1 ? 'grid-cols-2' : 'grid-cols-1'} gap-3 pt-0.5`}>
            {currentPatient.clinics.map(clinic => {
              const isClinicSelected = activeClinicId === clinic.id;
              const clinicStatus = currentPatient.statuses[clinic.id];
              const isMetDoctor = clinicStatus?.meetDoctor === 'completed';
              const isFullyCompleted = clinicStatus?.receiveMedicine === 'completed';
              const isCompleted = isMetDoctor || isFullyCompleted;

              const statusText = clinicStatus
                ? isCompleted ? 'ตรวจเสร็จแล้ว ✓'
                  : clinicStatus.meetDoctor === 'active' ? 'กำลังพบแพทย์'
                    : clinicStatus.vitalSigns === 'active' ? 'กำลังซักประวัติ'
                      : clinicStatus.registration === 'none' ? 'รอลงทะเบียนสิทธิ์' : 'มีนัดตรวจรักษา'
                : 'รอเรียกคิว';

              return (
                <button
                  key={clinic.id}
                  onClick={() => setActiveClinicId(clinic.id)}
                  className={`relative flex flex-col justify-between w-full h-[68px] px-3.5 py-2.5 rounded-2xl border transition-all duration-200 cursor-pointer text-left ${isClinicSelected
                    ? `${isCompleted ? 'bg-emerald-50/20 border-emerald-500 shadow-xs ring-2 ring-emerald-500/25' : 'bg-blue-50/60 border-blue-500 shadow-xs ring-2 ring-blue-500/25'}`
                    : isCompleted
                      ? 'bg-emerald-50/30 border-emerald-500/35 text-emerald-800 shadow-3xs hover:bg-emerald-50/40'
                      : 'bg-white text-slate-800 border-slate-200 shadow-3xs hover:bg-slate-50'
                    }`}
                >
                  <div className="min-w-0">
                    <p className={`text-[12px] tracking-wide truncate mt-0.5 ${isClinicSelected
                      ? isCompleted ? 'font-black text-emerald-950/90' : 'font-black text-blue-955 font-extrabold'
                      : isCompleted
                        ? 'font-black text-emerald-950/90'
                        : 'font-extrabold text-slate-900'
                      }`}>
                      {clinic.id === 'eye' ? 'คลินิกตา' : clinic.id === 'ortho' ? 'คลินิกกระดูก' : clinic.id === 'med' ? 'อายุรกรรม' : 'ทันตกรรม'}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-1 mt-1 font-sans">
                    <p className={`text-[10px] font-extrabold tracking-wide truncate ${isClinicSelected
                      ? isCompleted ? 'text-emerald-700 font-extrabold' : 'text-blue-700 font-extrabold'
                      : isCompleted
                        ? 'text-emerald-700 font-extrabold'
                        : 'text-slate-550'
                      }`}>
                      {statusText}
                    </p>
                    {isClinicSelected || isCompleted ? (
                      <span className={`w-2.5 h-2.5 ${isCompleted || (isClinicSelected && isCompleted) ? 'bg-emerald-500' : 'bg-blue-500'} rounded-full flex items-center justify-center shrink-0`}>
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-1.5 h-1.5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      </span>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* PROMINENT CLINIC LOCATION CARD */}
        <div className="bg-white rounded-[2rem] p-5 border border-slate-200/80 shadow-xs mb-4 relative overflow-hidden">
          <div className={`absolute top-0 bottom-0 left-0 w-1.5 ${allClinicsCompleted ? 'bg-emerald-500' : 'bg-blue-500'}`}></div>
          <div className="flex items-start gap-3 pl-1">
            <div className={`p-2.5 ${allClinicsCompleted ? 'bg-emerald-600' : 'bg-blue-600'} rounded-xl text-white shrink-0 mt-0.5 shadow-sm`}>
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
            </div>
            <div className="py-0.5">
              <p className={`text-[10px] ${allClinicsCompleted ? 'text-emerald-950' : 'text-blue-900'} font-extrabold tracking-wider uppercase leading-relaxed py-1.5`}>สถานที่เข้ารับบริการ</p>
              <h3 className={`text-[15px] font-black ${allClinicsCompleted ? 'text-emerald-955' : 'text-blue-955'} mt-1 leading-relaxed py-1`}>
                {getClinicLocationName(activeClinicId)}
              </h3>
            </div>
          </div>
        </div>

        {/* STEP-BY-STEP CHECKPOINTS */}
        <div className="bg-white rounded-[2rem] p-5 border border-slate-200/80 shadow-xs space-y-5 relative">
          <div className="absolute left-[29px] top-8 bottom-8 w-[2px] bg-slate-100 z-0"></div>

          {/* Checkpoint 1: งานลงทะเบียน */}
          <div className="flex gap-3 items-start relative z-10 transition-opacity duration-300" id="checkpoint-registration">
            <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5">
              {activeStatus.registration === 'completed' ? (
                <div className="w-4.5 h-4.5 rounded-full bg-emerald-500 flex items-center justify-center shadow-xs shadow-emerald-250 border border-white">
                  <svg xmlns="http://www.w3.org/2000/svg" width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                </div>
              ) : (
                <div className="w-4 h-4 rounded-full bg-slate-300 flex items-center justify-center border border-white">
                  <div className="w-1.5 h-1.5 rounded-full bg-slate-400"></div>
                </div>
              )}
            </div>

            <div className={`flex-1 p-2.5 rounded-xl border transition-all ${activeStatus.registration === 'completed'
              ? 'bg-emerald-50/30 border-emerald-500/30 shadow-3xs'
              : 'bg-slate-50/60 border-slate-100'
              }`}>
              <div className="flex justify-between items-start">
                <h4 className={`text-xs font-black ${activeStatus.registration === 'completed' ? 'text-slate-800' : 'text-slate-650'}`}>
                  1. งานลงทะเบียน
                </h4>
                <span className={`text-[8px] px-1.5 py-0.2 rounded font-extrabold uppercase ${activeStatus.registration === 'completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500 border border-slate-200'}`}>
                  {activeStatus.registration === 'completed' ? 'ลงทะเบียนแล้ว' : 'ยังไม่ได้ลงทะเบียน'}
                </span>
              </div>
              <p className="text-[10px] text-slate-505 mt-0.5 font-medium">จุดลงทะเบียนตู้ Kiosk หลักอาคารโรงพยาบาล</p>
              {activeStatus.registration === 'completed' ? (
                <span className="block text-[9px] text-emerald-600 mt-1.5 font-semibold bg-emerald-50/70 p-1 rounded">
                  ✓ ยืนยันสิทธิ์สำเร็จด้วยบัตรประชาชน
                </span>
              ) : (
                <span className="block text-[9px] text-slate-500 mt-1.5">
                  กรุณาเสียบบัตรประชาชนที่ตู้คีออสเพื่อเปิดการนำทาง
                </span>
              )}
            </div>
          </div>

          {/* Checkpoint 2: v/s */}
          <div className="flex gap-3 items-start relative z-10 transition-opacity duration-300" id="checkpoint-vitals">
            <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5">
              {activeStatus.vitalSigns === 'completed' ? (
                <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center shadow-xs shadow-emerald-200">
                  <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                </div>
              ) : activeStatus.vitalSigns === 'active' ? (
                <div className="w-5 h-5 rounded-full bg-blue-500 ring-4 ring-blue-100 flex items-center justify-center shadow-sm">
                  <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                </div>
              ) : (
                <div className="w-5 h-5 rounded-full bg-slate-300 flex items-center justify-center"></div>
              )}
            </div>

            <div className={`flex-1 p-2.5 rounded-xl border transition-all ${activeStatus.vitalSigns === 'completed'
              ? 'bg-emerald-50/30 border-emerald-500/30 shadow-3xs'
              : activeStatus.vitalSigns === 'active'
                ? 'bg-blue-50/85 border-blue-200 shadow-2xs'
                : 'bg-slate-50/45 border-slate-100'
              }`}>
              <div className="flex justify-between items-start">
                <h4 className={`text-xs font-black ${activeStatus.vitalSigns === 'active' ? 'text-blue-700' : 'text-slate-800'}`}>
                  2. v/s (วัดสัญญาณชีพ)
                </h4>
                <span className={`text-[8px] px-1.5 py-0.2 rounded font-extrabold uppercase ${activeStatus.vitalSigns === 'completed' ? 'bg-emerald-50 text-emerald-700' :
                  activeStatus.vitalSigns === 'active' ? 'bg-blue-105 text-blue-700 border border-blue-200' : 'bg-slate-100 text-slate-550 border border-slate-200'
                  }`}>
                  {activeStatus.vitalSigns === 'completed' ? 'เสร็จสิ้น' : activeStatus.vitalSigns === 'active' ? 'กำลังดำเนินการ' : 'รอรับอุปกรณ์'}
                </span>
              </div>
              <p className="text-[10px] text-slate-500 mt-0.5 font-medium">การคัดกรองสัญญาณชีพ & ประเมินอาการเบื้องต้น</p>
              {activeStatus.vitalSigns === 'active' && (
                <div className="mt-1.5 bg-blue-50/50 p-2 rounded text-[10px] border border-blue-100 text-blue-700 font-semibold leading-tight">
                  <p>🔔 กรุณารอเรียกชื่อเพื่อขึ้นชั่งน้ำหนัก-วัดความดันโลหิต</p>
                </div>
              )}
              {activeStatus.vitalSigns === 'completed' && (
                <div className="mt-1.5 bg-slate-100/75 p-1.5 rounded text-[9px] font-mono grid grid-cols-2 gap-1 text-slate-600 font-bold select-none">
                  <p>ความดัน: {activeStatus.details?.vitals?.bp || '120/80'}</p>
                  <p>ชีพจร: {activeStatus.details?.vitals?.pulse || '72 bpm'}</p>
                  <p>อุณหภูมิ: {activeStatus.details?.vitals?.temp || '36.5°C'}</p>
                  <p>น้ำหนัก: {activeStatus.details?.vitals?.weight || '68 kg'}</p>
                </div>
              )}
            </div>
          </div>

          {/* Checkpoint 3: พบแพทย์ */}
          <div className="flex gap-3 items-start relative z-10 transition-opacity duration-300" id="checkpoint-doctor">
            <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5">
              {activeStatus.meetDoctor === 'completed' ? (
                <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center shadow-xs shadow-emerald-200">
                  <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                </div>
              ) : activeStatus.meetDoctor === 'active' ? (
                <div className="w-5 h-5 rounded-full bg-blue-500 ring-4 ring-blue-100 flex items-center justify-center shadow-sm">
                  <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                </div>
              ) : (
                <div className="w-5 h-5 rounded-full bg-slate-300 flex items-center justify-center"></div>
              )}
            </div>

            <div className={`flex-1 p-2.5 rounded-xl border transition-all ${activeStatus.meetDoctor === 'completed'
              ? 'bg-emerald-50/30 border-emerald-500/30 shadow-3xs'
              : activeStatus.meetDoctor === 'active'
                ? 'bg-blue-50/85 border-blue-200'
                : 'bg-slate-50/45 border-slate-100'
              }`}>
              <div className="flex justify-between items-start">
                <h4 className={`text-xs font-black ${activeStatus.meetDoctor === 'active' ? 'text-blue-700' : 'text-slate-800'}`}>
                  3. พบแพทย์
                </h4>
                <span className={`text-[8px] px-1.5 py-0.2 rounded font-extrabold uppercase ${activeStatus.meetDoctor === 'completed' ? 'bg-emerald-50 text-emerald-700' :
                  activeStatus.meetDoctor === 'active' ? 'bg-blue-100 text-blue-700 border border-blue-200' : 'bg-slate-100 text-slate-550 border border-slate-200'
                  }`}>
                  {activeStatus.meetDoctor === 'completed' ? 'ตรวจแล้ว' : activeStatus.meetDoctor === 'active' ? 'ถึงคิวพบแพทย์แล้ว' : 'รอจัดห้องตรวจ'}
                </span>
              </div>
              <p className="text-[10px] text-slate-505 mt-0.5 font-medium">แพทย์แผนกกำลังตรวจวินิจฉัยและวางการรักษา</p>
              {activeStatus.meetDoctor === 'active' && (
                <div className="mt-1.5 bg-blue-50/50 p-2 rounded text-[10px] border border-blue-100 text-blue-700 font-bold leading-tight">
                  <p>ห้องตรวจ: {activeStatus.details?.roomNo || 'ห้องตรวจคัดกรอง 1'}</p>
                  <p className="font-normal mt-0.5 text-slate-600">แพทย์: {activeStatus.details?.doctorName || 'พญ. นวพร จักษุพิศาล'}</p>
                </div>
              )}
              {activeStatus.meetDoctor === 'completed' && (
                <p className="mt-1 text-[9px] text-emerald-600">
                  ตรวจสอบแผนวินิจฉัยและพิมพ์คำแนะนำเรียบร้อย
                </p>
              )}
            </div>
          </div>

          {/* Checkpoint 4: ใบยา */}
          <div className="flex gap-3 items-start relative z-10 transition-opacity duration-300" id="checkpoint-prescription">
            <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5">
              {prescriptionStatus === 'completed' ? (
                <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center shadow-xs shadow-emerald-200">
                  <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                </div>
              ) : !isPrescriptionBlocked && prescriptionStatus === 'active' ? (
                <div className="w-5 h-5 rounded-full bg-blue-500 ring-4 ring-blue-100 flex items-center justify-center shadow-sm">
                  <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                </div>
              ) : isPrescriptionBlocked ? (
                <div className="w-5 h-5 rounded-full bg-amber-400 flex items-center justify-center shadow-xs ring-2 ring-amber-100/60">
                  <span className="text-[9px] text-amber-955 font-black">!</span>
                </div>
              ) : (
                <div className="w-5 h-5 rounded-full bg-slate-300 flex items-center justify-center"></div>
              )}
            </div>

            <div className={`flex-1 p-2.5 rounded-xl border transition-all ${prescriptionStatus === 'completed'
              ? 'bg-emerald-50/30 border-emerald-500/30 shadow-3xs'
              : !isPrescriptionBlocked && prescriptionStatus === 'active'
                ? 'bg-blue-50/85 border-blue-200 shadow-2xs'
                : isPrescriptionBlocked
                  ? 'bg-amber-50/65 border-amber-200'
                  : 'bg-slate-50/45 border-slate-100'
              }`}>
              <div className="flex justify-between items-start">
                <h4 className={`text-xs font-black ${!isPrescriptionBlocked && prescriptionStatus === 'active' ? 'text-blue-700' : 'text-slate-800'}`}>
                  4. ใบยา
                </h4>
                <span className={`text-[8px] px-1.5 py-0.2 rounded font-extrabold uppercase ${prescriptionStatus === 'completed' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                  isPrescriptionBlocked ? 'bg-amber-100 text-amber-800 border border-amber-200/50' :
                    prescriptionStatus === 'active' ? 'bg-blue-105 text-blue-700 animate-pulse border border-blue-200' : 'bg-slate-100 text-slate-550 border border-slate-200'
                  }`}>
                  {prescriptionStatus === 'completed' ? 'รวมใบยาเสร็จ' :
                    isPrescriptionBlocked ? 'รอแพทย์สรุปยอด' :
                      prescriptionStatus === 'active' ? 'กำลังตรวจสอบใบสั่งยา' : 'โปรดพบแพทย์'}
                </span>
              </div>
              <p className="text-[10px] text-slate-505 mt-0.5 font-medium">รวมรหัสใบสั่งยาจากแพทย์เพื่อจัดเตรียมส่งเข้าห้องยา</p>
              {prescriptionStatus === 'completed' && activeStatus.details?.prescriptionBill && (
                <p className="mt-1.5 font-mono text-[9px] text-slate-500">
                  รหัสยืนยันใบรวมยา: {activeStatus.details.prescriptionBill}
                </p>
              )}
            </div>
          </div>

          {/* Checkpoint 5: การเงิน */}
          <div className="flex gap-3 items-start relative z-10 transition-opacity duration-300" id="checkpoint-finance">
            <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5">
              {financeStatus === 'completed' ? (
                <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center shadow-xs shadow-emerald-200">
                  <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                </div>
              ) : financeStatus === 'active' ? (
                <div className="w-5 h-5 rounded-full bg-blue-500 ring-4 ring-blue-100 flex items-center justify-center shadow-sm">
                  <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                </div>
              ) : (
                <div className="w-5 h-5 rounded-full bg-slate-300 flex items-center justify-center"></div>
              )}
            </div>

            <div className={`flex-1 p-2.5 rounded-xl border transition-all ${financeStatus === 'completed'
              ? 'bg-emerald-50/30 border-emerald-500/30 shadow-3xs'
              : financeStatus === 'active'
                ? 'bg-blue-50/85 border-blue-200 shadow-2xs'
                : 'bg-slate-50/45 border-slate-100'
              }`}>
              <div className="flex justify-between items-start">
                <h4 className={`text-xs font-black ${financeStatus === 'active' ? 'text-blue-700' : 'text-slate-800'}`}>
                  5. การเงิน
                </h4>
                <span className={`text-[8px] px-1.5 py-0.2 rounded font-extrabold uppercase ${financeStatus === 'completed' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                  financeStatus === 'active' ? 'bg-blue-105 text-blue-700 animate-pulse border border-blue-200' : 'bg-slate-100 text-slate-550 border border-slate-200'
                  }`}>
                  {financeStatus === 'completed' ? 'จ่ายเงินแล้ว' : financeStatus === 'active' ? 'รอเรียกชำระเงิน' : 'รอสรุปยอด'}
                </span>
              </div>
              <p className="text-[10px] text-slate-555 mt-0.5 font-medium">คำนวณสิทธิ์หักลดค่ารักษาและการออกใบเสร็จทางการเงิน</p>
              {financeStatus === 'active' && (
                <div className="mt-2 p-2.5 bg-blue-100/20 border border-blue-205 rounded-xl flex items-center gap-2 shadow-3xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-ping shrink-0"></span>
                  <p className="text-[10px] text-blue-950 font-extrabold leading-normal">
                    📢 กรุณารอเรียกคิวจากทางหน้าจอ ณ จุดชำระเงิน
                  </p>
                </div>
              )}
              {financeStatus === 'completed' && (
                <div className="mt-2 bg-emerald-50/80 border border-emerald-100/50 p-2.5 rounded-xl flex items-center gap-2">
                  <span className="text-emerald-600 text-[11px]">✓</span>
                  <p className="text-[9.5px] text-emerald-800 font-bold">
                    ชำระเงินและหักประเมินสิทธิ์สำเร็จเรียบร้อยแล้ว
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Checkpoint 6: รับยา */}
          <div className="flex gap-3 items-start relative z-10 transition-opacity duration-300" id="checkpoint-medication-receive">
            <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5">
              {receiveMedicineStatus === 'completed' ? (
                <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center shadow-xs shadow-emerald-200">
                  <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                </div>
              ) : !isReceiveMedicineBlocked && receiveMedicineStatus === 'active' ? (
                <div className="w-5 h-5 rounded-full bg-blue-500 ring-4 ring-blue-100 flex items-center justify-center shadow-sm">
                  <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                </div>
              ) : isReceiveMedicineBlocked ? (
                <div className="w-5 h-5 rounded-full bg-slate-200 flex items-center justify-center border border-slate-300/40">
                  <div className="w-1.5 h-1.5 bg-slate-400 rounded-full"></div>
                </div>
              ) : (
                <div className="w-5 h-5 rounded-full bg-slate-300 flex items-center justify-center"></div>
              )}
            </div>

            <div className={`flex-1 p-2.5 rounded-xl border transition-all ${receiveMedicineStatus === 'completed'
              ? 'bg-emerald-50/30 border-emerald-500/30 shadow-3xs'
              : !isReceiveMedicineBlocked && receiveMedicineStatus === 'active'
                ? 'bg-blue-50/85 border-blue-200 shadow-2xs'
                : 'bg-slate-50/45 border-slate-100'
              }`}>
              <div className="flex justify-between items-start">
                <h4 className={`text-xs font-black ${receiveMedicineStatus === 'active' ? 'text-blue-700' : 'text-slate-800'}`}>
                  6. รับยา
                </h4>
                <span className={`text-[8px] px-1.5 py-0.2 rounded font-extrabold uppercase ${receiveMedicineStatus === 'completed' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                  isReceiveMedicineBlocked ? 'bg-slate-100 text-slate-500 border border-slate-200' :
                    receiveMedicineStatus === 'active' ? 'bg-blue-100 text-blue-700 animate-pulse border border-blue-200' : 'bg-slate-100 text-slate-550 border border-slate-200'
                  }`}>
                  {receiveMedicineStatus === 'completed' ? 'รับยาแล้ว' :
                    isReceiveMedicineBlocked ? 'รอชำระเงินให้เรียบร้อยก่อน' :
                      receiveMedicineStatus === 'active' ? 'รอเรียกคิวรับยา' : 'รอชำระเงิน'}
                </span>
              </div>
              {receiveMedicineStatus === 'completed' && (
                <div className="mt-2 bg-emerald-50/80 border border-emerald-100/50 p-2.5 rounded-xl flex items-center gap-2">
                  <span className="text-emerald-600 text-[11px]">✓</span>
                  <p className="text-[9.5px] text-emerald-800 font-bold">
                    เสร็จสิ้นการรับยาและคำอธิบายเวชภัณฑ์เรียบร้อยแล้ว
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="p-4 flex justify-center bg-transparent mt-3 pb-8">
          <div className="w-28 h-1 bg-slate-300 rounded-full"></div>
        </div>
      </div>

      {/* Camera Scanner Simulation */}
      {showQRScanner && (
        <div className="absolute inset-0 bg-slate-900/95 z-50 flex flex-col justify-between p-6">
          <div className="flex justify-between items-center text-white">
            <h3 className="text-xs font-bold flex items-center gap-1.5">
              <QrCode className="w-4 h-4 text-blue-400" />
              จำลองตัวสแกนตู้ Kiosk นำทาง
            </h3>
            <button
              onClick={() => setShowQRScanner(false)}
              className="p-1 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="w-48 h-48 border-4 border-blue-500 rounded-[2rem] mx-auto my-auto relative overflow-hidden flex flex-col items-center justify-center">
            <div className="absolute left-0 right-0 h-[2px] bg-blue-500 shadow-[0_0_10px_#3b82f6] animate-bounce top-1/2 animate-duration-[1.5s]"></div>
            <p className="text-[10px] text-blue-300 font-semibold text-center z-10 bg-slate-950/80 px-2.5 py-1 rounded">
              {scanStatus || 'กรุณาแตะด้านล่าง'}
            </p>
          </div>

          <div className="text-slate-300 text-[10px] text-center pb-2">
            <p className="font-bold text-white mb-2 font-sans">แตะบัญชีพื่อสแกน QR บัตรนำทาง:</p>
            <div className="grid grid-cols-2 gap-1.5">
              {patients.map(p => {
                const nav = p.navigatorNumber;
                return (
                  <button
                    key={p.hn}
                    onClick={() => handleScanSimulation(p.hn)}
                    className="p-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-left text-[9px] transition-all cursor-pointer truncate"
                  >
                    <span className="text-blue-400 font-mono block text-[8px]">{nav}</span>
                    <span className="truncate block font-bold text-slate-100">{p.firstName}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
