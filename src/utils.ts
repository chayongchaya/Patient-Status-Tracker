import { StepStatus, RegistrationStatus } from './patients';

// ==========================================
// 🎨 UTILITY HELPERS (utils.ts)
// ==========================================
// ฟังก์ชันสำหรับกำหนดสี ขอบ วงกลมขั้นระบุคิว และแผนที่ชื่อห้องตรวจ
// ช่วยให้นักพัฒนาปรับเปลี่ยนการจัดวาง CSS/Tailwind ได้ง่ายขึ้น

// 1. ฟังก์ชันรับสถานะเพื่อคืนสีขอบและพื้นหลังของกล่องสถานะ (Step Card Box border)
export const getStepBorderColor = (status: StepStatus | RegistrationStatus) => {
  if (status === 'completed') return 'border-emerald-500 bg-emerald-50 text-emerald-600'; // เสร็จสิ้น (สีเขียว)
  if (status === 'active') return 'border-blue-600 bg-blue-50 text-blue-600 pulse-active'; // กำลังทำอยู่ปัจจุบัน (สีน้ำเงินแอนิเมชันกะพริบ)
  return 'border-slate-300 bg-slate-50 text-slate-400';                                  // ยังไม่เริ่มต้น (สีเทา)
};

// 2. ฟังก์ชันรับสถานะเพื่อคืนสีวงกลมตัวเลขบอกลำดับหลัก (Step Badge number circle)
export const getStepCircleColor = (status: StepStatus | RegistrationStatus) => {
  if (status === 'completed') return 'bg-emerald-500 text-white ring-2 ring-emerald-100'; // เสร็จสิ้น (สีเขียวเข้ม)
  if (status === 'active') return 'bg-blue-600 text-white ring-4 ring-blue-100';          // กำลังทำอยู่ปัจจุบัน (น้ำเงินเด่น)
  return 'bg-slate-200 text-slate-500';                                                   // ยังไม่เริ่มต้น (สีเทาอ่อน)
};

// 3. ฟังก์ชันรับสถานะเพื่อคืนสไตล์ตัวอักษรของชื่อขั้นตอนหลัก (Step Type Title)
export const getStepTextColor = (status: StepStatus | RegistrationStatus) => {
  if (status === 'completed') return 'text-emerald-700 font-semibold';
  if (status === 'active') return 'text-blue-700 font-bold';
  return 'text-slate-500';
};

// 4. ฟังก์ชันดึงพิกัดสถานที่ภาษาไทยเพื่อนำไปใช้แสดงชื่อที่อยู่บนหน้าตั๋วคิว/มือถือ
export const getClinicLocationName = (clinicId: string) => {
  switch (clinicId) {
    case 'eye':
      return 'คลินิกตา อาคาร 150 ปี ชั้น 2';
    case 'ortho':
      return 'คลินิกกระดูกและข้อ อาคาร 150 ปี ชั้น 1';
    case 'med':
      return 'คลินิกอายุรกรรม อาคาร 150 ปี ชั้น 3';
    case 'dental':
      return 'คลินิกทันตกรรม อาคาร 150 ปี ชั้น 4';
    default:
      return 'ตึกคลินิก อาคาร 150 ปี';
  }
};

