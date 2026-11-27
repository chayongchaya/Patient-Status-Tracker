import React from 'react';
import {
  Sliders,
  Printer,
  Info,
  Smartphone,
} from 'lucide-react';
import { Patient, ClinicStatus, StepStatus } from './patients';
import { PhonePreview } from './PhonePreview';

// ==========================================
// ⚕️ CLINICAL STAFF & NURSE VIEW (AdminView.tsx)
// ==========================================
// หน้าจอนี้สำหรับแอดมิน แพทย์ พยาบาล หรือเจ้าหน้าที่เวชระเบียน (Clinic Control Center)
// - ทำหน้าที่ส่งค่าอัปเดตสเตตัสความคืบหน้าของคนไข้และสัญญาณชีพ (Vitals) ไปยังฐานข้อมูลเรียลไทม์
// - ฟังก์ชันสำคัญคือการคีย์และคลิกบันทึกขั้นตอนตรวจสเต็ปต่าง ๆ บันทึกผลแลป/ความดัน เพื่อสะท้อนค่าไปหอคนไข้และมือถือผู้ป่วยโดยตรง

export interface AdminViewProps {
  patients: Patient[];
  activePatientHN: string;
  setActivePatientHN: (hn: string) => void;
  activeClinicId: string;
  setActiveClinicId: (clinicId: string) => void;
  showControlPanel: boolean;
  setShowControlPanel: (show: boolean) => void;
  showQRScanner: boolean;
  setShowQRScanner: (show: boolean) => void;
  scanStatus: string;
  setScanStatus: (status: string) => void;
  handleResetData: () => void;
  handlePrintTicket: () => void;
  updateStepStatus: (clinicId: string, stepName: string, status: string) => void;
  updateDetailField: (field: string, value: string) => void;
  updateVitalField: (field: string, value: string) => void;
  updatePatientNavigatorNumber: (value: string) => void;
  handleScanSimulation: (hn: string) => void;
}

export const AdminView: React.FC<AdminViewProps> = ({
  patients,
  activePatientHN,
  setActivePatientHN,
  activeClinicId,
  setActiveClinicId,
  showControlPanel,
  setShowControlPanel,
  showQRScanner,
  setShowQRScanner,
  scanStatus,
  setScanStatus,
  handleResetData,
  handlePrintTicket,
  updateStepStatus,
  updateDetailField,
  updateVitalField,
  updatePatientNavigatorNumber,
  handleScanSimulation,
}) => {
  const currentPatient = patients.find(p => p.hn === activePatientHN) || patients[0];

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
  const hasIncompleteDoctorClinics = incompleteDoctorClinics.length > 0;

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

  return (
    <div className={showControlPanel ? 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start' : 'max-w-md mx-auto py-2 flex flex-col items-center'}>
      {/* LEFT COLUMN: Interactive Management & Developer Status Control (7/12 width) */}
      {showControlPanel && (
        <div className="lg:col-span-7 space-y-5">

          {/* Preset quick simulation trigger */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-205 shadow-3xs text-left">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-3 pb-3 border-b border-slate-200/65">
              <div>
                <h2 className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Sliders className="w-4 h-4 text-slate-600" />
                  <span>ตัวจำลองควบคุมคิวเดี่ยว (Quick Control)</span>
                </h2>
                <p className="text-[10px] text-slate-500 mt-0.5">เปลี่ยนสถานะคนไข้เสมือนจริงเพื่อเทสรูปแบบสเตจหน้าจอ</p>
              </div>

              <button
                onClick={handleResetData}
                className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-650 rounded-lg text-[10.5px] font-bold transition-all shadow-3xs flex items-center gap-1 border border-slate-200 cursor-pointer"
                type="button"
              >
                <span>🔄 รีเซ็ตคิว</span>
              </button>
            </div>

            {/* Single Selected Patient Summary */}
            <div className="bg-white p-3 rounded-xl border border-slate-150 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div>
                <span className="text-[8px] bg-slate-100 text-slate-600 border border-slate-200 px-1.5 p-0.5 rounded font-bold uppercase tracking-wider">
                  คนไข้ปัจจุบัน
                </span>
                <h3 className="text-sm font-black text-slate-900 mt-1">
                  คุณ{currentPatient.firstName} {currentPatient.lastName}
                </h3>
                <p className="text-[10.5px] text-slate-450 font-medium">HN: {currentPatient.hn} • อายุ {currentPatient.age} ปี • สิทธิ์: {currentPatient.coverage}</p>
              </div>

              <div className="flex flex-row items-center gap-2 self-stretch sm:self-auto justify-end">
                <button
                  onClick={handlePrintTicket}
                  className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer shadow-3xs"
                  title="พิมพ์ใบนำทางกระดาษ (สำหรับคนไม่มีมือถือ)"
                  type="button"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>พิมพ์ใบตารางคิว</span>
                </button>

                <div className="bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-150 text-right min-w-24">
                  <span className="text-[8px] text-slate-400 font-extrabold uppercase block font-mono">เลขนำทางเดี่ยว</span>
                  <span className="text-sm font-black text-indigo-705 font-mono tracking-tight">{currentPatient.navigatorNumber}</span>
                </div>
              </div>
            </div>

            {/* Clinic Horizontal Pill Switcher */}
            <div className="mt-3 pt-3 border-t border-slate-200/60">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-2 font-mono">
                คลิกเลือกสลับ "แผนกตรวจ" เพื่อตั้งค่าสเตปคิวแผนกนั้นๆ:
              </p>

              <div className="flex flex-wrap gap-1.5">
                {currentPatient.clinics.map(clinic => {
                  const isClinicSelected = activeClinicId === clinic.id;
                  const clinicStatus = currentPatient.statuses[clinic.id];
                  const statusText = clinicStatus
                    ? clinicStatus.receiveMedicine === 'completed' ? 'เสร็จสิ้นบริการ'
                      : clinicStatus.receiveMedicine === 'active' ? 'รับยาหลัก'
                        : clinicStatus.finance === 'active' ? 'รอชำระเงิน'
                          : clinicStatus.prescription === 'active' ? 'จัดเตรียมใบยา'
                            : clinicStatus.meetDoctor === 'active' ? 'กำลังพบแพทย์'
                              : clinicStatus.vitalSigns === 'active' ? 'คัดกรองพยาบาล'
                                : clinicStatus.registration === 'none' ? 'รอสแกนคิว' : 'คิวนัดตรวจ'
                    : 'รอคิว';

                  return (
                    <button
                      key={clinic.id}
                      onClick={() => setActiveClinicId(clinic.id)}
                      className={`px-3 py-1.5 rounded-lg border text-[11px] font-bold transition-all text-left flex flex-col justify-center cursor-pointer ${isClinicSelected
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-3xs ring-2 ring-indigo-100'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      type="button"
                    >
                      <span className="leading-none text-left">
                        {clinic.id === 'eye' ? '👁️ คลินิกจักษุ' : clinic.id === 'ortho' ? '🦴 คลินิกกระดูก' : clinic.id === 'med' ? '🩺 อายุรกรรม' : '🦷 คลินิกฟัน'}
                      </span>
                      <span className={`text-[8.5px] font-medium mt-0.5 ${isClinicSelected ? 'text-indigo-100' : 'text-slate-400'}`}>
                        {statusText}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* LIVE STEPPER STATUS CUSTOMIZER PANEL */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-205 shadow-3xs text-left">
            <div className="flex justify-between items-center mb-2.5">
              <h2 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full inline-block bg-indigo-505 bg-indigo-500"></span>
                <span>เลือกปรับสถานะ (Checkpoints Customizer)</span>
              </h2>
              <span className="text-[10px] text-indigo-700 font-extrabold bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-100">
                แผนกเลือก: {activeClinicId === 'eye' ? 'จักษุ' : activeClinicId === 'med' ? 'อายุรกรรม' : activeClinicId === 'ortho' ? 'กระดูก' : 'ทันตกรรม'}
              </span>
            </div>

            {/* Compact Checkpoint list with Segments */}
            <div className="divide-y divide-slate-205 bg-white rounded-xl border border-slate-150 overflow-hidden text-xs">
              {[
                { key: 'registration', label: '1. สแกนตรวจสอบคิวนำทาง', isReg: true, num: 1 },
                { key: 'vitalSigns', label: '2. จุดวัดสัญญาณชีพ (V/S)', num: 2 },
                { key: 'meetDoctor', label: '3. ห้องตรวจพบแพทย์', num: 3 },
                { key: 'prescription', label: '4. บันทึกคำสั่งยา / เภสัช', num: 4 },
                { key: 'finance', label: '5. คิวการชำระเงิน (Finance)', num: 5 },
                { key: 'receiveMedicine', label: '6. ตรวจรับมอบยา (Dispense)', num: 6 },
              ].map(step => {
                const currentStepVal = activeStatus[step.key as keyof ClinicStatus] as StepStatus || 'pending';

                return (
                  <div key={step.key} className="flex flex-col sm:flex-row sm:items-center justify-between p-2 px-3 gap-1.5 hover:bg-slate-50/50 transition-all">
                    <div className="min-w-0">
                      <span className="text-[8.5px] bg-slate-100 text-slate-500 border border-slate-200 px-1 py-0.2 rounded font-mono font-bold mr-1.5">
                        CP-0{step.num}
                      </span>
                      <span className="font-bold text-slate-800 text-[11px]">
                        {step.label}
                      </span>
                      {step.key === 'receiveMedicine' && hasMultipleClinics && hasIncompleteDoctorClinics && (
                        <span className="ml-1 inline-block text-[8px] bg-amber-50 text-amber-700 px-1 py-0.2 rounded font-medium border border-amber-200">
                          แผนกอื่นยังไม่เสร็จ
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {step.isReg ? (
                        <div className="inline-flex bg-slate-100 p-0.5 rounded-md border border-slate-200">
                          <button
                            onClick={() => updateStepStatus(activeClinicId, 'registration', 'none')}
                            className={`px-2 py-0.5 text-[9.5px] font-bold rounded-md transition-all ${activeStatus.registration === 'none'
                              ? 'bg-slate-450 text-white shadow-3xs font-black'
                              : 'text-slate-450 hover:text-slate-705'
                              }`}
                            type="button"
                          >
                            ยังไม่ได้สแกน
                          </button>
                          <button
                            onClick={() => updateStepStatus(activeClinicId, 'registration', 'completed')}
                            className={`px-2 py-0.5 text-[9.5px] font-bold rounded-md transition-all ${activeStatus.registration === 'completed'
                              ? 'bg-emerald-500 text-white shadow-3xs font-black'
                              : 'text-slate-450 hover:text-slate-705'
                              }`}
                            type="button"
                          >
                            สแกนแล้ว (เขียว)
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex bg-slate-100 p-0.5 rounded-md border border-slate-200">
                          {[
                            { status: 'pending', label: 'ยังไม่ถึง', color: 'bg-slate-400 text-white font-black shadow-3xs' },
                            { status: 'active', label: 'ดำเนินการ', color: 'bg-blue-600 text-white font-black shadow-3xs ring-1 ring-blue-150' },
                            { status: 'completed', label: 'เสร็จสิ้น', color: 'bg-emerald-500 text-white font-black shadow-3xs' }
                          ].map(opt => (
                            <button
                              key={opt.status}
                              onClick={() => updateStepStatus(activeClinicId, step.key as keyof ClinicStatus, opt.status as StepStatus)}
                              className={`px-2 py-0.5 text-[9.5px] font-bold rounded-md transition-all ${currentStepVal === opt.status ? opt.color : 'text-slate-455 hover:text-slate-705'
                                }`}
                              type="button"
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* DETAIL SIMULATOR BOX */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-205 shadow-3xs text-left">
            <h2 className="text-xs font-bold text-slate-900 flex items-center gap-1.5 mb-2.5">
              <Info className="w-4 h-4 text-slate-600" />
              <span>ระบุข้อมูลประกอบอื่นๆ (Context Data Editor)</span>
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[9.5px] font-extrabold text-slate-500 uppercase mb-0.5 font-mono">แพทย์ประจำหน้างาน</label>
                <input
                  type="text"
                  value={activeStatus.details?.doctorName || ''}
                  onChange={(e) => updateDetailField('doctorName', e.target.value)}
                  placeholder="พญ. นวพร จักษุพิศาล"
                  className="w-full bg-white text-slate-800 border border-slate-200 text-xs rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[9.5px] font-extrabold text-slate-500 uppercase mb-0.5 font-mono">สถานที่ / ห้องให้บริการ</label>
                <input
                  type="text"
                  value={activeStatus.details?.roomNo || ''}
                  onChange={(e) => updateDetailField('roomNo', e.target.value)}
                  placeholder="ห้องตรวจตา 4"
                  className="w-full bg-white text-slate-800 border border-slate-200 text-xs rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[9.5px] font-extrabold text-slate-500 uppercase mb-0.5 font-mono">ยอดชำระเงินค่ารักษา</label>
                <input
                  type="text"
                  value={activeStatus.details?.financeAmount || ''}
                  onChange={(e) => updateDetailField('financeAmount', e.target.value)}
                  placeholder="350.00 บาท"
                  className="w-full bg-white text-slate-800 border border-slate-200 text-xs rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[9.5px] font-extrabold text-slate-550 uppercase mb-0.5 font-mono">แก้ไขเลขนำทางคิว</label>
                <input
                  type="text"
                  value={currentPatient.navigatorNumber}
                  onChange={(e) => updatePatientNavigatorNumber(e.target.value)}
                  className="w-full bg-white text-slate-800 border border-slate-200 text-xs rounded-lg px-2.5 py-1.5 font-mono font-bold focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="bg-white p-2.5 rounded-lg border border-slate-200 mt-2.5">
              <p className="text-[10px] font-extrabold text-slate-600 mb-1.5 font-mono uppercase tracking-wide">สัญญาณชีพจำลองคัดกรอง (Vital Signs):</p>
              <div className="grid grid-cols-4 gap-2">
                <div>
                  <span className="text-[8px] text-slate-400 font-mono block">BP (ความดัน)</span>
                  <input
                    type="text"
                    value={activeStatus.details?.vitals?.bp || ''}
                    onChange={(e) => updateVitalField('bp', e.target.value)}
                    placeholder="120/80"
                    className="w-full bg-slate-50 text-slate-700 border border-slate-200 text-[10.5px] rounded px-1.5 py-0.5"
                  />
                </div>
                <div>
                  <span className="text-[8px] text-slate-400 font-mono block">Pulse (ชีพจร)</span>
                  <input
                    type="text"
                    value={activeStatus.details?.vitals?.pulse || ''}
                    onChange={(e) => updateVitalField('pulse', e.target.value)}
                    placeholder="72 bpm"
                    className="w-full bg-slate-50 text-slate-700 border border-slate-200 text-[10.5px] rounded px-1.5 py-0.5"
                  />
                </div>
                <div>
                  <span className="text-[8px] text-slate-400 font-mono block">Temp (อุณหภูมิ)</span>
                  <input
                    type="text"
                    value={activeStatus.details?.vitals?.temp || ''}
                    onChange={(e) => updateVitalField('temp', e.target.value)}
                    placeholder="36.5 °C"
                    className="w-full bg-slate-50 text-slate-700 border border-slate-200 text-[10.5px] rounded px-1.5 py-0.5"
                  />
                </div>
                <div>
                  <span className="text-[8px] text-slate-400 font-mono block">Weight (น้ำหนัก)</span>
                  <input
                    type="text"
                    value={activeStatus.details?.vitals?.weight || ''}
                    onChange={(e) => updateVitalField('weight', e.target.value)}
                    placeholder="68 kg"
                    className="w-full bg-slate-50 text-slate-700 border border-slate-200 text-[10.5px] rounded px-1.5 py-0.5"
                  />
                </div>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* RIGHT COLUMN: Mobile View Simulator Preview (5/12 width) */}
      <div className={`${showControlPanel ? 'lg:col-span-5' : 'w-full'} flex flex-col items-center`}>

        <div className="mb-3.5 text-center">
          <p className="text-xs text-slate-550 bg-slate-200 px-3 py-1 rounded-full uppercase tracking-wider inline-flex items-center gap-1 shadow-xs border border-slate-350">
            <Smartphone className="w-3.5 h-3.5 inline text-slate-650" />
            Live Previewer
          </p>
          <p className="text-xs text-slate-400 mt-1 font-bold">
            ปรับเลย์เอาต์ตามขนาดสเกลมือถือ สังเกตตัวเลขนำทางขนาดใหญ่
          </p>
        </div>

        {/* Phone Previewer wrapper */}
        <div className="sticky top-6">
          <PhonePreview
            patients={patients}
            activePatientHN={activePatientHN}
            activeClinicId={activeClinicId}
            setActiveClinicId={setActiveClinicId}
            showQRScanner={showQRScanner}
            setShowQRScanner={setShowQRScanner}
            scanStatus={scanStatus}
            setScanStatus={setScanStatus}
            handleScanSimulation={handleScanSimulation}
          />
        </div>

      </div>
    </div>
  );
};
