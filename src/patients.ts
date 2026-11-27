// ==========================================
// 🏥 STRUCTURE & DATA CONTROLLER (patients.ts)
// ==========================================
// ไฟล์นี้เป็นตัวกำหนด Type, Interface และ โครงสร้างข้อมูลจำลอง (Mock Data) ของคนไข้
// สำหรับใช้ในหน้าจอ Kiosk, Phone Companion และ Admin View
// หากเชื่อมต่อกับหลังบ้าน C# .NET สามารถเอา Interfaces เหล่านี้ไปแปลงเป็น C# Classes หรือ Models ได้เลย

export interface Clinic {
  id: string;        // ไอดีแผนก เช่น 'eye' (ตา), 'ortho' (กระดูก), 'med' (อายุรกรรม), 'dental' (ทันตกรรม)
  name: string;      // ชื่อภาษาอังกฤษ
  thaiName: string;  // ชื่อภาษาไทย สำหรับแสดงผลที่หน้าตู้และมือถือ
}

// สถานะการลงทะเบียนสิทธิ์: 'none' (ยังไม่ได้ระบุสิทธิ์/กดยืนยันสิทธิ์) หรือ 'completed' (ยื่นสิทธิ์เสร็จแล้ว)
export type RegistrationStatus = 'none' | 'completed';

// สถานะคิวและกิจกรรมของแต่ละขั้นตอน: 
// - 'pending': รอดำเนินการ (สีเทา)
// - 'active': อยู่ระหว่างรับบริการที่จุดนี้ (สีน้ำเงิน / กะพริบ)
// - 'completed': เสร็จสิ้นขั้นตอนเรียบร้อยแล้ว (สีเขียว)
export type StepStatus = 'pending' | 'active' | 'completed';

export interface ClinicStatus {
  clinicId: string;           // ไอดีแผนกที่เชื่อมโยง
  navigatorNumber?: string;   // เลขรหัสนำทางเดี่ยวระบบคิว (Navigator Number) เช่น 3032

  // 1. ลงทะเบียนตรวจสอบสิทธิ์ (เวชระเบียน)
  registration: RegistrationStatus; 
  
  // 2. ชั่งน้ำหนัก วัดความดัน บันทึกสัญญาณชีพ
  vitalSigns: StepStatus;            
  
  // 3. เข้าพบแพทย์ในห้องตรวจ
  meetDoctor: StepStatus;            
  
  // 4. บันทึกและจัดทำรายการคำสั่งยาและเวชภัณฑ์
  prescription: StepStatus;          
  
  // 5. ชำระเงินค่ารักษา/ยื่นเอกสารการเงิน
  finance: StepStatus;               
  
  // 6. เตรียมคิวและตรวจสอบรับยาที่หน้าห้องยา
  receiveMedicine: StepStatus;       
  
  // รายละเอียดเพิ่มเติมเฉพาะแต่ละขั้นตอน (ใช้แสดงบนหน้าจอสมาร์ตโฟนและแผงแอดมิน)
  details?: {
    queueNo?: string;          // หมายเลขคิวรายวันเฉพาะของแต่ละห้อง/คลินิก เช่น E-012, O-025
    roomNo?: string;           // ตัวระบุสถานที่หรือหมายเลขห้องตรวจ เช่น "ห้องตรวจตา 4"
    doctorName?: string;       // รายชื่อแพทย์ที่ออกให้บริการตรวจ
    vitals?: {                 // ข้อมูลสัญญาณชีพ
      bp?: string;             // ความดันโลหิต (Blood Pressure) เช่น "120/80 mmHg"
      pulse?: string;          // อัตราการเต้นหัวใจ (Pulse) เช่น "76 bpm"
      temp?: string;           // อุณหภูมิร่างกาย (Temperature) เช่น "36.5 °C"
      weight?: string;         // น้ำหนักตัว (Weight) เช่น "68 kg"
    };
    prescriptionBill?: string; // รายการใบสั่งยา/รายการยาคร่าวๆ
    financeAmount?: string;     // ยอดค่าใช้จ่ายที่ต้องชำระ เช่น "1,500 บาท"
    medicineCounter?: string;  // ช่องตรวจรับยา เช่น "ช่องจ่ายยาที่ 3"
  };
}

export interface Patient {
  hn: string;              // เลขประวัติผู้ป่วยนอก (Hospital Number) เช่น '51019319'
  firstName: string;       // ชื่อจริง
  lastName: string;        // นามสกุล
  age: number;             // อายุ (ปี)
  gender: 'ชาย' | 'หญิง';   // เพศ
  navigatorNumber: string; // เลขนำทางคิวรวมของวัน
  clinics: Clinic[];       // รายการคลินิกที่ผู้ป่วยนัดตรวจวันนี้
  statuses: { [clinicId: string]: ClinicStatus }; // แผนภูมิตัวสเตตัสแยกรายคลินิก (Key = คลินิกไอดี)
  coverage?: string;       // สิทธิ์การรักษา เช่น สิทธิ์ประกันสังคม, สิทธิ์ข้าราชการ, สิทธิ์บัตรทอง 30 บาท
  bloodType?: string;      // กรุ๊ปเลือด (เช่น O, A, B, AB)
  allergies?: string;      // ข้อมูลประวัติแพ้ยา (ถ้ามี)
  citizenId?: string;      // เลขบัตรประจำตัวประชาชน 13 หลัก
}

// รายการแผนกคัดกรองจำลองทั้งหมดของสถาบันโรงพยาบาลนี้
export const MOCK_CLINICS: Clinic[] = [
  { id: 'eye', name: 'Eye Clinic', thaiName: 'คลินิกตา (ชั้น 2 อาคาร 150 ปี)' },
  { id: 'ortho', name: 'Orthopedic Clinic', thaiName: 'คลินิกกระดูกและข้อ (ชั้น 1 อาคาร 150 ปี)' },
  { id: 'med', name: 'Internal Medicine Clinic', thaiName: 'คลินิกอายุรกรรม (ชั้น 3 อาคาร 150 ปี)' },
  { id: 'dental', name: 'Dental Clinic', thaiName: 'คลินิกทันตกรรม (ชั้น 4 อาคาร 150 ปี)' },
];

// ชุดข้อมูลจำลองตั้งต้น (Mock Seed Data) สำหรับผู้ใช้สาธิต "คุณปัญญากร โลหะวิบูลทรัพย์"
export const INITIAL_PATIENTS: Patient[] = [
  {
    hn: '51019319',
    citizenId: '1100851019319',
    firstName: 'ปัญญากร',
    lastName: 'โลหะวิบูลทรัพย์',
    age: 45,
    gender: 'ชาย',
    navigatorNumber: '3032',
    coverage: 'สิทธิประกันสังคม',
    clinics: [
      { id: 'eye', name: 'Eye Clinic', thaiName: 'คลินิกตา (ชั้น 2 อาคาร 150 ปี)' },
      { id: 'ortho', name: 'Orthopedic Clinic', thaiName: 'คลินิกกระดูกและข้อ (ชั้น 1 อาคาร 150 ปี)' },
      { id: 'med', name: 'Internal Medicine Clinic', thaiName: 'คลินิกอายุรกรรม (ชั้น 3 อาคาร 150 ปี)' },
      { id: 'dental', name: 'Dental Clinic', thaiName: 'คลินิกทันตกรรม (ชั้น 4 อาคาร 150 ปี)' }
    ],
    statuses: {
      eye: {
        clinicId: 'eye',
        registration: 'completed',
        vitalSigns: 'completed',
        meetDoctor: 'active',
        prescription: 'pending',
        finance: 'pending',
        receiveMedicine: 'pending',
        details: {
          queueNo: 'E-012',
          roomNo: 'ห้องตรวจตา 4 ชั้น 2 อาคาร 150 ปี',
          doctorName: 'พญ. นวพร จักษุพิศาล',
          vitals: { bp: '120/80 mmHg', pulse: '76 bpm', temp: '36.5 °C', weight: '68 kg' }
        }
      },
      ortho: {
        clinicId: 'ortho',
        registration: 'completed',
        vitalSigns: 'completed',
        meetDoctor: 'pending',
        prescription: 'pending',
        finance: 'pending',
        receiveMedicine: 'pending',
        details: {
          queueNo: 'O-025',
          roomNo: 'ห้องตรวจกระดูก 1 ชั้น 1 อาคาร 150 ปี',
          doctorName: 'นพ. เกรียงไกร กระดูกดี',
          vitals: { bp: '118/76 mmHg', pulse: '72 bpm', temp: '36.6 °C', weight: '68 kg' }
        }
      },
      med: {
        clinicId: 'med',
        registration: 'completed',
        vitalSigns: 'completed',
        meetDoctor: 'pending',
        prescription: 'pending',
        finance: 'pending',
        receiveMedicine: 'pending',
        details: {
          queueNo: 'M-180',
          roomNo: 'ห้องตรวจอายุรกรรม 3 ชั้น 3 อาคาร 150 ปี',
          doctorName: 'นพ. วรุตม์ วิเศษกุล',
          vitals: { bp: '122/82 mmHg', pulse: '78 bpm', temp: '36.4 °C', weight: '68 kg' }
        }
      },
      dental: {
        clinicId: 'dental',
        registration: 'completed',
        vitalSigns: 'completed',
        meetDoctor: 'pending',
        prescription: 'pending',
        finance: 'pending',
        receiveMedicine: 'pending',
        details: {
          queueNo: 'D-004',
          roomNo: 'ห้องทำฟัน 2 ชั้น 4 อาคาร 150 ปี',
          doctorName: 'ทพ. ธวัชชัย ฟันสวย',
          vitals: { bp: '120/80 mmHg', pulse: '74 bpm', temp: '36.5 °C', weight: '68 kg' }
        }
      }
    }
  }
];
