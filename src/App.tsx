import React, { useState, useEffect, useRef, useLayoutEffect } from 'react';
import {
  Search,
  QrCode,
  Activity,
  CreditCard,
  Pill,
  Stethoscope,
  User,
  Calendar,
  RefreshCw,
  CheckCircle2,
  Circle,
  Printer,
  Bell,
  Info,
  ChevronRight,
  X,
  Clock,
  HelpCircle,
  Smartphone,
  Sliders,
  Laptop,
  Monitor,
  Eye,
  EyeOff,
  Bone,
  Smile
} from 'lucide-react';
import {
  INITIAL_PATIENTS,
  Patient,
  Clinic,
  ClinicStatus,
  StepStatus,
  RegistrationStatus,
  MOCK_CLINICS
} from './patients';
import { subscribeToQueue, updateQueue } from './firebase';
import { PhonePreview } from './PhonePreview';
import { TabletView } from './TabletView';
import { AdminView } from './AdminView';

export default function App() {
  // State for patients list and current active patient with LocalStorage support
  const [patients, setPatients] = useState<Patient[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('hospital_queue_patients');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            return parsed.map((p: any) => {
              let updated = { ...p };
              if (updated.hn === '58493012') {
                updated.hn = '51019319';
                updated.citizenId = p.citizenId === '1100858493012' ? '1100851019319' : p.citizenId;
              }
              if (updated.hn === '51019319') {
                updated.navigatorNumber = '3032';
                updated.firstName = 'ปัญญากร';
                updated.lastName = 'โลหะวิบูลทรัพย์';
                updated.gender = 'ชาย';
              } else if (updated.navigatorNumber) {
                updated.navigatorNumber = updated.navigatorNumber.replace(/NAV-/gi, '');
              }
              return updated;
            });
          }
          return parsed;
        } catch (e) {
          console.error('Error parsing localStorage patients:', e);
        }
      }
    }
    return INITIAL_PATIENTS;
  });
  const [activePatientHN, setActivePatientHN] = useState<string>('51019319'); // Starts with Patrawadee
  const [searchHN, setSearchHN] = useState<string>('');
  const [activeClinicId, setActiveClinicId] = useState<string>('eye');

  // Simulation settings
  const [showQRScanner, setShowQRScanner] = useState<boolean>(false);
  const [scanStatus, setScanStatus] = useState<string>('');
  const [isKioskMode, setIsKioskMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const isCustomView = params.get('mode') === 'kiosk' || params.get('view') === 'kiosk' || params.get('mode') === 'com' || params.get('view') === 'com' || params.get('mode') === 'phone' || params.get('view') === 'phone' || params.get('mode') === 'mobile' || params.get('view') === 'mobile';
      if (isCustomView) {
        return true;
      }
    }
    return false; // Default is FALSE to preserve normal desktop simulation controls initially
  });

  const [deviceMode, setDeviceMode] = useState<'responsive' | 'mobile-only' | 'desktop-patient' | 'mobile-patient'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const isCustomView = params.get('mode') === 'kiosk' || params.get('view') === 'kiosk' || params.get('mode') === 'com' || params.get('view') === 'com';
      if (isCustomView) {
        return 'desktop-patient';
      }
      const isMobilePatient = params.get('mode') === 'phone' || params.get('view') === 'phone' || params.get('mode') === 'mobile' || params.get('view') === 'mobile';
      if (isMobilePatient) {
        return 'mobile-patient';
      }
    }
    return 'responsive'; // Default is responsive!
  });

  const [showControlPanel, setShowControlPanel] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const isCustomView = params.get('mode') === 'kiosk' || params.get('view') === 'kiosk' || params.get('mode') === 'com' || params.get('view') === 'com' || params.get('mode') === 'phone' || params.get('view') === 'phone' || params.get('mode') === 'mobile' || params.get('view') === 'mobile';
      if (isCustomView) {
        return false;
      }
    }
    return true; // Default is shown!
  });

  // Custom states for Staff Backoffice Patient Search & Filter
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'active' | 'completed'>('all');

  // Custom states for New Patient Registration
  const [showAddPatientModal, setShowAddPatientModal] = useState<boolean>(false);
  const [newPatientFields, setNewPatientFields] = useState({
    hn: '',
    firstName: '',
    lastName: '',
    age: '45',
    gender: 'ชาย' as 'ชาย' | 'หญิง',
    coverage: 'สิทธิประกันสังคม',
    navigatorNumber: '3032',
    selectedClinics: [] as string[]
  });

  // Simple refs and states to synchronize with Firestore in real-time
  const [isFirestoreLoaded, setIsFirestoreLoaded] = useState<boolean>(false);
  const lastSyncedStr = useRef<string>('');
  const isFromSync = useRef<boolean>(false);

  // 1. Subscribe to Live Real-time Firestore changes on mount
  useEffect(() => {
    const unsubscribe = subscribeToQueue((remoteData) => {
      if (!remoteData.exists) {
        // Doc doesn't exist yet, we'll initialize it synchronously in the layout effect!
        setIsFirestoreLoaded(true);
        return;
      }

      // Auto-migrate old mock HN database references if loaded
      const migratedPatients = (remoteData.patients || []).map((p: any) => {
        let updated = { ...p };
        if (updated.hn === '58493012') {
          updated.hn = '51019319';
          updated.citizenId = p.citizenId === '1100858493012' ? '1100851019319' : p.citizenId;
        }
        if (updated.hn === '51019319') {
          updated.navigatorNumber = '3032';
          updated.firstName = 'ปัญญากร';
          updated.lastName = 'โลหะวิบูลทรัพย์';
          updated.gender = 'ชาย';
        } else if (updated.navigatorNumber) {
          updated.navigatorNumber = updated.navigatorNumber.replace(/NAV-/gi, '');
        }
        return updated;
      });

      const migratedActivePatientHN = remoteData.activePatientHN === '58493012' 
        ? '51019319' 
        : (remoteData.activePatientHN || '51019319');

      const remoteStr = JSON.stringify({
        patients: migratedPatients,
        activePatientHN: migratedActivePatientHN,
        activeClinicId: remoteData.activeClinicId || 'eye'
      });

      // Avoid infinite loops by updating state ONLY when Firestore has actual updates
      if (remoteStr !== lastSyncedStr.current) {
        lastSyncedStr.current = remoteStr;
        isFromSync.current = true; // Mark as sync update to prevent write-back loop

        setPatients(migratedPatients);
        setActivePatientHN(migratedActivePatientHN);
        if (remoteData.activeClinicId) {
          setActiveClinicId(remoteData.activeClinicId);
        }
      }

      setIsFirestoreLoaded(true);
    });
    return () => unsubscribe();
  }, []);

  // 2. Save and sync state changes to Firestore & LocalStorage
  useLayoutEffect(() => {
    if (!isFirestoreLoaded) return;

    const currentStr = JSON.stringify({
      patients,
      activePatientHN,
      activeClinicId
    });

    localStorage.setItem('hospital_queue_patients', JSON.stringify(patients));

    // Only update Firestore if the local state has changed since the last sync
    if (currentStr !== lastSyncedStr.current) {
      lastSyncedStr.current = currentStr;

      const isPassivePatientView = deviceMode === 'mobile-patient';
      // ONLY write if we're not passive view and NOT triggered by Firestore sync
      if (!isPassivePatientView && !isFromSync.current) {
        updateQueue(patients, activePatientHN, activeClinicId);
      }
    }

    // Reset sync flag on every layout effect process to keep states clean
    isFromSync.current = false;
  }, [patients, activePatientHN, activeClinicId, isFirestoreLoaded, deviceMode]);

  // Tablet Kiosk Search & Inactivity Mode
  const [isTabletLocked, setIsTabletLocked] = useState<boolean>(true);
  const [tabletSearchValue, setTabletSearchValue] = useState<string>('');
  const [tabletSearchError, setTabletSearchError] = useState<string>('');
  const [tabletInactivitySeconds, setTabletInactivitySeconds] = useState<number>(20);

  // Tablet Inactivity Monitor: auto-locks after 20 seconds of no interaction
  useEffect(() => {
    if (deviceMode !== 'desktop-patient' || isTabletLocked) {
      return;
    }

    setTabletInactivitySeconds(20);

    const interval = setInterval(() => {
      setTabletInactivitySeconds(prev => {
        if (prev <= 1) {
          setIsTabletLocked(true);
          setTabletSearchValue('');
          setTabletSearchError('');
          return 20;
        }
        return prev - 1;
      });
    }, 1000);

    const handleUserActivity = () => {
      setTabletInactivitySeconds(20);
    };

    // Listen for any interactions to reset countdown
    window.addEventListener('mousedown', handleUserActivity);
    window.addEventListener('keypress', handleUserActivity);
    window.addEventListener('touchstart', handleUserActivity);
    window.addEventListener('scroll', handleUserActivity);

    return () => {
      clearInterval(interval);
      window.removeEventListener('mousedown', handleUserActivity);
      window.removeEventListener('keypress', handleUserActivity);
      window.removeEventListener('touchstart', handleUserActivity);
      window.removeEventListener('scroll', handleUserActivity);
    };
  }, [deviceMode, isTabletLocked]);

  const [notification, setNotification] = useState<{ message: string, type: 'info' | 'success' } | null>(null);
  const [kioskClicks, setKioskClicks] = useState<number>(0); // Hidden click counter for Admin Mode escape on tablets/TVs
  const [showTabletUrlModal, setShowTabletUrlModal] = useState<boolean>(false); // Modal displaying direct Kiosk tablet URL for simulation

  // Interaction states for Phone Preview (inline only)
  const [lineSubscribed, setLineSubscribed] = useState<boolean>(false);
  const [ticketPrinted, setTicketPrinted] = useState<boolean>(false);

  // Custom states for Computer View (ค้นหาและแก้ไขข้อมูล)
  const [isEditingPatient, setIsEditingPatient] = useState<boolean>(false);
  const [desktopSearchQuery, setDesktopSearchQuery] = useState<string>('');

  // Active patient object
  const currentPatient = patients.find(p => p.hn === activePatientHN) || patients[0];

  const hasMultipleClinics = currentPatient ? currentPatient.clinics.length > 1 : false;
  const incompleteDoctorClinics = currentPatient
    ? currentPatient.clinics.filter(c => currentPatient.statuses[c.id]?.meetDoctor !== 'completed')
    : [];
  const hasIncompleteDoctorClinics = incompleteDoctorClinics.length > 0;

  const allClinicsCompleted = currentPatient
    ? currentPatient.clinics.every(c => {
      const cStatus = currentPatient.statuses[c.id];
      return cStatus?.meetDoctor === 'completed' || cStatus?.receiveMedicine === 'completed';
    })
    : false;

  const filteredPatients = patients.filter(p => {
    const matchesSearch =
      p.firstName.includes(searchQuery) ||
      p.lastName.includes(searchQuery) ||
      p.hn.includes(searchQuery) ||
      p.navigatorNumber.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;
    if (statusFilter === 'all') return true;

    const statuses = Object.values(p.statuses) as ClinicStatus[];
    if (statusFilter === 'pending') {
      return statuses.some(s => s.registration === 'none' || s.vitalSigns === 'pending');
    }
    if (statusFilter === 'active') {
      return statuses.some(s => s.meetDoctor === 'active' || s.vitalSigns === 'active' || s.prescription === 'active');
    }
    if (statusFilter === 'completed') {
      return statuses.some(s => s.receiveMedicine === 'completed' || s.finance === 'completed');
    }

    return true;
  });

  // 1. Auto-heal activePatientHN if it becomes an orphan (e.g. not found in the live patients list)
  useEffect(() => {
    if (patients.length > 0) {
      const exists = patients.some(p => p.hn === activePatientHN);
      if (!exists) {
        // Fallback to the first patient's HN to avoid breaking updates of currentPatient
        setActivePatientHN(patients[0].hn);
      }
    }
  }, [patients, activePatientHN]);

  // 2. Auto handle clinic selection change (shifting blue focus frame to the next incomplete clinic when a clinic is completed)
  useEffect(() => {
    if (currentPatient && currentPatient.clinics.length > 0) {
      const activeClinicStatus = currentPatient.statuses[activeClinicId];
      const isCurrentClinicCompleted = activeClinicStatus?.meetDoctor === 'completed';
      const hasClinic = currentPatient.clinics.some(c => c.id === activeClinicId);

      // Auto-transition clinic focus to the first incomplete clinic if the current selection is completed, Or if it's invalid
      if (!hasClinic || isCurrentClinicCompleted) {
        const firstIncomplete = currentPatient.clinics.find(
          c => currentPatient.statuses[c.id]?.meetDoctor !== 'completed'
        );
        if (firstIncomplete) {
          if (firstIncomplete.id !== activeClinicId) {
            setActiveClinicId(firstIncomplete.id);
          }
        } else if (!hasClinic) {
          // Fall back to the first clinic of this patient if no incomplete clinics are left
          setActiveClinicId(currentPatient.clinics[0].id);
        }
      }
    }
    setTicketPrinted(false);
  }, [activePatientHN, patients, activeClinicId, currentPatient]);

  // Handle Search Patients (for backwards compatibility/fallbacks)
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchHN.trim()) return;

    const cleanHN = searchHN.trim();
    const found = patients.find(p => p.hn === cleanHN);

    if (found) {
      setActivePatientHN(found.hn);
    } else {
      showToast(`ไม่พบข้อมูลคนไข้ที่ระบุ (ค้นหาด้วยตัวอย่าง HN บนขวา)`, 'info');
    }
  };

  const updatePatientNavigatorNumber = (value: string) => {
    setPatients(prev => prev.map(p => {
      if (p.hn === activePatientHN) {
        return {
          ...p,
          navigatorNumber: value
        };
      }
      return p;
    }));
  };

  const updatePatientField = (fieldName: string, value: any) => {
    setPatients(prev => prev.map(p => {
      if (p.hn === activePatientHN) {
        return {
          ...p,
          [fieldName]: value
        };
      }
      return p;
    }));
  };

  const handleCreatePatient = (e: React.FormEvent) => {
    e.preventDefault();
    const { hn, firstName, lastName, age, gender, coverage, navigatorNumber, selectedClinics } = newPatientFields;

    if (!hn.trim() || !firstName.trim() || !lastName.trim() || !navigatorNumber.trim()) {
      showToast('กรุณากรอกข้อมูลผู้ป่วยให้ครบถ้วน', 'info');
      return;
    }

    if (selectedClinics.length === 0) {
      showToast('กรุณาเลือกแผนกตรวจอย่างน้อย 1 แผนก', 'info');
      return;
    }

    if (patients.some(p => p.hn === hn.trim())) {
      showToast('ไม่สามารถสร้างได้ เนื่องจากมีรหัส HN นี้ในระบบแล้ว', 'info');
      return;
    }

    const newStatuses: { [clinicId: string]: ClinicStatus } = {};
    const clinicsObj: Clinic[] = [];

    selectedClinics.forEach(cid => {
      const parentClinic = MOCK_CLINICS.find(c => c.id === cid);
      if (parentClinic) {
        clinicsObj.push(parentClinic);
        newStatuses[cid] = {
          clinicId: cid,
          registration: 'completed',
          vitalSigns: 'active',
          meetDoctor: 'pending',
          prescription: 'pending',
          finance: 'pending',
          receiveMedicine: 'pending',
          details: {
            queueNo: `${cid.charAt(0).toUpperCase()}-005`,
            roomNo: `อาคารบริการผู้ป่วยนอก ชั้น 1`,
            doctorName: 'พิทักษ์ชัย ศรสุวรรณ (แพทย์เวร)',
            vitals: { bp: '120/80 mmHg', pulse: '72 bpm', temp: '36.5 °C', weight: '65 kg' }
          }
        };
      }
    });

    const newPatient: Patient = {
      hn: hn.trim(),
      citizenId: '11008' + hn.trim().padStart(8, '0').slice(-8),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      age: parseInt(age) || 30,
      gender,
      coverage,
      navigatorNumber: navigatorNumber.trim().toUpperCase(),
      clinics: clinicsObj,
      statuses: newStatuses
    };

    setPatients(prev => [...prev, newPatient]);
    setActivePatientHN(newPatient.hn);
    setActiveClinicId(selectedClinics[0]);
    setShowAddPatientModal(false);

    // reset patient fields setup
    setNewPatientFields({
      hn: '',
      firstName: '',
      lastName: '',
      age: '45',
      gender: 'ชาย',
      coverage: 'สิทธิประกันสังคม',
      navigatorNumber: `${Math.floor(1000 + Math.random() * 9000)}`,
      selectedClinics: []
    });

    showToast(`ลงทะเบียนคนไข้ใหม่ ${firstName} สำเร็จ! (เลขนำทางเดี่ยว: ${newPatient.navigatorNumber})`, 'success');
  };

  // Helper code to show toast alerts
  const showToast = (message: string, type: 'info' | 'success') => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  // Preset quick patient loader
  const loadPatientPreset = (hn: string) => {
    setActivePatientHN(hn);
    showToast(`โหลดตัวอย่างคนไข้สำเร็จ`, 'success');
  };

  // Update dynamic state for active patient's selected clinic
  const updateStepStatus = (
    clinicId: string,
    stepName: keyof ClinicStatus,
    newStatus: StepStatus | RegistrationStatus
  ) => {
    // Check if we are completing meetDoctor for the clinic
    if (stepName === 'meetDoctor' && newStatus === 'completed') {
      const activePatient = patients.find(p => p.hn === activePatientHN);
      if (activePatient) {
        // Find another clinic of this active patient that has meetDoctor !== 'completed'
        const nextIncompleteClinic = activePatient.clinics.find(
          c => c.id !== clinicId && activePatient.statuses[c.id]?.meetDoctor !== 'completed'
        );
        if (nextIncompleteClinic) {
          const transThaiName = nextIncompleteClinic.id === 'eye' ? 'คลินิกตา' : nextIncompleteClinic.id === 'ortho' ? 'คลินิกกระดูก' : nextIncompleteClinic.id === 'med' ? 'อายุรกรรม' : 'ทันตกรรม';
          setActiveClinicId(nextIncompleteClinic.id);
          showToast(`ตรวจพบแพทย์เสร็จแล้ว! ระบบสลับไปนำทาง ${transThaiName} ให้คุณอัตโนมัติ`, 'success');
        }
      }
    }

    setPatients(prev => prev.map(p => {
      if (p.hn === activePatientHN) {
        const isClinicSpecific = stepName === 'meetDoctor';

        const nextStatuses = { ...p.statuses } as Record<string, ClinicStatus>;
        if (isClinicSpecific) {
          nextStatuses[clinicId] = {
            ...nextStatuses[clinicId],
            [stepName]: newStatus as any
          };

          // If we completed meetDoctor and we have a next incomplete clinic, set its status to 'active'
          if (stepName === 'meetDoctor' && newStatus === 'completed') {
            const nextIncompleteClinic = p.clinics.find(
              c => c.id !== clinicId && nextStatuses[c.id]?.meetDoctor !== 'completed'
            );
            if (nextIncompleteClinic) {
              nextStatuses[nextIncompleteClinic.id] = {
                ...nextStatuses[nextIncompleteClinic.id],
                meetDoctor: 'active'
              };
            }
          }
        } else {
          // Sync across all clinics for this patient
          Object.keys(nextStatuses).forEach(cid => {
            nextStatuses[cid] = {
              ...nextStatuses[cid],
              [stepName]: newStatus as any
            };
          });
        }

        // --- AUTOMATIC TRANSITIONS ---
        // 1. If registration is completed -> vitalSigns automatically becomes active
        if (stepName === 'registration' && newStatus === 'completed') {
          Object.keys(nextStatuses).forEach(cid => {
            if (nextStatuses[cid].vitalSigns === 'pending') {
              nextStatuses[cid].vitalSigns = 'active';
            }
          });
        }

        // 2. If vitalSigns is completed -> meetDoctor automatically becomes active across all clinics
        if (stepName === 'vitalSigns' && newStatus === 'completed') {
          Object.keys(nextStatuses).forEach(cid => {
            if (nextStatuses[cid].meetDoctor === 'pending') {
              nextStatuses[cid].meetDoctor = 'active';
            }
          });
        }

        // 3. If meetDoctor is completed -> check if all clinics of this patient have completed meetDoctor
        if (stepName === 'meetDoctor' && newStatus === 'completed') {
          const allMeetDoctorCompleted = Object.values(nextStatuses).every(
            status => status.meetDoctor === 'completed'
          );
          if (allMeetDoctorCompleted) {
            // Automatically set prescription to active
            Object.keys(nextStatuses).forEach(cid => {
              if (nextStatuses[cid].prescription === 'pending') {
                nextStatuses[cid].prescription = 'active';
              }
            });
          }
        }

        // 4. If prescription is completed -> automatically set finance to active
        if (stepName === 'prescription' && newStatus === 'completed') {
          Object.keys(nextStatuses).forEach(cid => {
            if (nextStatuses[cid].finance === 'pending') {
              nextStatuses[cid].finance = 'active';
            }
          });
        }

        // 5. If finance is completed -> automatically set receiveMedicine to active
        if (stepName === 'finance' && newStatus === 'completed') {
          Object.keys(nextStatuses).forEach(cid => {
            if (nextStatuses[cid].receiveMedicine === 'pending') {
              nextStatuses[cid].receiveMedicine = 'active';
            }
          });
        }

        return {
          ...p,
          statuses: nextStatuses
        };
      }
      return p;
    }));
    showToast(`อัปเดตสถานะสำเร็จ`, 'success');
  };

  // Update vital signs mock details
  const updateVitalField = (field: string, value: string) => {
    setPatients(prev => prev.map(p => {
      if (p.hn === activePatientHN) {
        const nextStatuses = { ...p.statuses };
        // Sync vital signs across all clinics of the patient
        Object.keys(nextStatuses).forEach(cid => {
          const status = nextStatuses[cid];
          const prevDetails = status.details || {};
          const prevVitals = prevDetails.vitals || {};
          nextStatuses[cid] = {
            ...status,
            details: {
              ...prevDetails,
              vitals: {
                ...prevVitals,
                [field]: value
              }
            }
          };
        });
        return {
          ...p,
          statuses: nextStatuses
        };
      }
      return p;
    }));
  };

  // Update main details field like roomNo, doctorName, etc.
  const updateDetailField = (field: string, value: string) => {
    setPatients(prev => prev.map(p => {
      if (p.hn === activePatientHN) {
        const isClinicSpecific = field === 'doctorName' || field === 'roomNo' || field === 'queueNo';

        const nextStatuses = { ...p.statuses };
        if (isClinicSpecific) {
          const status = nextStatuses[activeClinicId];
          const prevDetails = status.details || {};
          nextStatuses[activeClinicId] = {
            ...status,
            details: {
              ...prevDetails,
              [field]: value
            }
          };
        } else {
          // Sync across all clinics of the patient
          Object.keys(nextStatuses).forEach(cid => {
            const status = nextStatuses[cid];
            const prevDetails = status.details || {};
            nextStatuses[cid] = {
              ...status,
              details: {
                ...prevDetails,
                [field]: value
              }
            };
          });
        }

        return {
          ...p,
          statuses: nextStatuses
        };
      }
      return p;
    }));
  };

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

  // Scanner Simulator action
  const handleScanSimulation = (hn: string) => {
    setScanStatus('กำลังสแกนบาร์โค้ดบัตรนำทาง...');
    setTimeout(() => {
      setActivePatientHN(hn);
      setShowQRScanner(false);
      setScanStatus('');
      showToast(`สแกนบาร์โค้ดสำเร็จ โหลดข้อมูลผู้ป่วยเรียบร้อย`, 'success');
    }, 1200);
  };

  // Master reset back to initial state
  const handleResetData = () => {
    setPatients(JSON.parse(JSON.stringify(INITIAL_PATIENTS)));
    setActivePatientHN('51019319');
    setActiveClinicId('eye');
    showToast(`รีเซ็ตข้อมูลตัวอย่างกลับเป็นค่าเริ่มต้นแล้ว`, 'success');
  };

  // Handler for printing physical ticket (for people without mobile phones)
  const handlePrintTicket = () => {
    setTimeout(() => {
      window.print();
    }, 450);
  };

  // Handler for tablet self-service search submit
  const handleTabletSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const len = tabletSearchValue.length;
    if (!((len >= 3 && len <= 8) || len === 13)) {
      setTabletSearchError('กรอกไม่ถูกต้อง');
      return;
    }

    const found = patients.find(p => {
      const normalizedHn = p.hn.trim();
      const normalizedCid = (p.citizenId || '').trim() || ('11008' + normalizedHn.padStart(8, '0'));
      return normalizedHn === tabletSearchValue || normalizedCid === tabletSearchValue;
    });

    if (found) {
      setActivePatientHN(found.hn);
      setIsTabletLocked(false);
      setTabletSearchError('');
    } else {
      setTabletSearchError('ไม่พบข้อมูลผู้ป่วย / Registration not found');
    }
  };

  // Colors mapping for UI components
  const getStepBorderColor = (status: StepStatus | RegistrationStatus) => {
    if (status === 'completed') return 'border-emerald-500 bg-emerald-50 text-emerald-600';
    if (status === 'active') return 'border-blue-600 bg-blue-50 text-blue-600 pulse-active';
    return 'border-slate-300 bg-slate-50 text-slate-400';
  };

  const getStepCircleColor = (status: StepStatus | RegistrationStatus) => {
    if (status === 'completed') return 'bg-emerald-500 text-white ring-2 ring-emerald-100';
    if (status === 'active') return 'bg-blue-600 text-white ring-4 ring-blue-100';
    return 'bg-slate-200 text-slate-500';
  };

  const getStepTextColor = (status: StepStatus | RegistrationStatus) => {
    if (status === 'completed') return 'text-emerald-700 font-semibold';
    if (status === 'active') return 'text-blue-700 font-bold';
    return 'text-slate-500';
  };

  const getClinicLocationName = (clinicId: string) => {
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

  // Unified component representing the simulator view
  const PhonePreviewDeprecated = ({ isNativeFullScreen = false }: { isNativeFullScreen?: boolean }) => {
    return (
      <div className={isNativeFullScreen
        ? "w-full max-w-md min-h-[100dvh] bg-slate-100 flex flex-col relative shadow-md border-x border-slate-200/80 mx-auto"
        : "w-[375px] h-[780px] bg-slate-100 rounded-[3rem] shadow-2xl border-[12px] border-slate-900 flex flex-col overflow-hidden relative"
      }>
        {/* Phone Notch/Header Spacer (No-Referrer / Sleek styling) */}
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

        {/* Sleek App Header with patient info (No "Patient Profile" Box) */}
        <div className="bg-white/75 backdrop-blur-sm pt-5 pb-5 px-5 text-slate-800 rounded-b-[2.5rem] border-b border-slate-250/20 shadow-xs relative shrink-0 z-10">
          {/* Inline Patient Info Strip */}
          <div className="flex flex-col">
            <div className="flex justify-between items-baseline min-w-0">
              <h1 className="text-base font-black tracking-tight truncate text-slate-900">{currentPatient.firstName} {currentPatient.lastName}</h1>
              <span className="bg-slate-100 text-slate-600 border border-slate-220 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold shrink-0">HN: {currentPatient.hn}</span>
            </div>
            <p className="text-[11px] text-slate-500 leading-tight mt-0.5 font-semibold">
              อายุ {currentPatient.age} ปี • เพศ {currentPatient.gender}
            </p>

            {/* เอาสิทธิสังคมมาไว้อีกบรรทัด */}
            {currentPatient.coverage && (
              <p className="text-[10.5px] font-extrabold text-emerald-600 flex items-center gap-1 mt-1.5">
                <span>สิทธิการรักษา:</span>
                <span className="bg-emerald-50/70 border border-emerald-200 text-emerald-700 px-1.5 py-0.2 rounded">{currentPatient.coverage}</span>
              </p>
            )}
          </div>
        </div>

        {/* Patient Tracking Screen Body (Scrollable inside Phone) */}
        <div className="flex-1 overflow-y-auto bg-slate-100 pb-16 pt-3 px-4" style={{ WebkitOverflowScrolling: 'touch' }}>





          {/* EXTREMELY BIG NAVIGATOR CARD (Design Match) */}
          <div className="bg-white rounded-[2rem] p-5 text-center border border-slate-200/80 shadow-xs mb-4 relative overflow-hidden">
            <div className={`absolute top-0 left-0 right-0 h-1 ${receiveMedicineStatus === 'completed' || allClinicsCompleted ? 'bg-emerald-500' : 'bg-blue-500'}`}></div>
            <span className="text-slate-500 text-[10px] font-extrabold uppercase tracking-widest block">เลขนำทางของคุณ (คิวเดี่ยว)</span>
            <div className="text-6xl font-black text-slate-800 my-1 font-mono tracking-tight tabular-nums select-all">
              {currentPatient.navigatorNumber}
            </div>

            <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold mt-1 ${receiveMedicineStatus === 'completed' || allClinicsCompleted
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'bg-blue-50 text-blue-600'
              }`}>
              <span className="relative flex h-2 w-2">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${receiveMedicineStatus === 'completed' || allClinicsCompleted ? 'bg-emerald-400' : 'bg-blue-400'
                  }`}></span>
                <span className={`relative inline-flex rounded-full h-2 w-2 ${receiveMedicineStatus === 'completed' || allClinicsCompleted ? 'bg-emerald-500' : 'bg-blue-500'
                  }`}></span>
              </span>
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

          {/* MODERN BENTO GRID SWITCHER - ELDERLY FRIENDLY NO SCROLL */}
          <div className="bg-white rounded-[2rem] p-5 border border-slate-200/80 shadow-xs mb-4">

            {/* Header Section: จัดระยะห่างระหว่างตัวหนังสือและยอดรวมให้โปร่งขึ้น */}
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

            {/* Grid Container: แสดงครบถ้วนในมิติเดียว ไม่ต้องปัดเลื่อน ป้องกันตกหล่น */}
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
                    /* 
                      - w-full: ขยายเต็มความกว้างคอลัมน์
                      - h-[68px]: ปรับความสูงให้กระชับเหมาะสมขึ้นเมื่อไม่มีไอคอน
                      - px-3.5 py-2.5: จัดระเบียบช่องไฟด้านในให้สวยงาม
                    */
                    className={`relative flex flex-col justify-between w-full h-[68px] px-3.5 py-2.5 rounded-2xl border transition-all duration-200 cursor-pointer text-left ${isClinicSelected
                      ? `${isCompleted ? 'bg-emerald-50/20 border-emerald-500 shadow-xs ring-2 ring-emerald-500/25' : 'bg-blue-50/60 border-blue-500 shadow-xs ring-2 ring-blue-500/25'}`
                      : isCompleted
                        ? 'bg-emerald-50/30 border-emerald-500/35 text-emerald-800 shadow-3xs hover:bg-emerald-50/40'
                        : 'bg-white text-slate-800 border-slate-200 shadow-3xs hover:bg-slate-50'
                      }`}
                  >
                    {/* แถวบน: ชื่อคลินิก */}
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

                    {/* แถวล่าง: แสดงสถานะปัจจุบัน */}
                    <div className="flex items-center justify-between gap-1 mt-1 font-sans">
                      <p className={`text-[10px] font-extrabold tracking-wide truncate ${isClinicSelected
                        ? isCompleted ? 'text-emerald-700 font-extrabold' : 'text-blue-700 font-extrabold'
                        : isCompleted
                          ? 'text-emerald-700 font-extrabold'
                          : 'text-slate-550'
                        }`}>
                        {statusText}
                      </p>
                      {isClinicSelected ? (
                        <span className={`w-2.5 h-2.5 ${isCompleted ? 'bg-emerald-500' : 'bg-blue-500'} rounded-full flex items-center justify-center shrink-0`}>
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-1.5 h-1.5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        </span>
                      ) : isCompleted ? (
                        <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full flex items-center justify-center shrink-0">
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
                <p className={`text-[10px] ${allClinicsCompleted ? 'text-emerald-950' : 'text-blue-900'} font-extrabold tracking-wider uppercase leading-relaxed pb-0.5`}>สถานที่เข้ารับบริการ</p>
                <h3 className={`text-[15px] font-black ${allClinicsCompleted ? 'text-emerald-955' : 'text-blue-955'} mt-1 leading-relaxed py-0.5`}>
                  {getClinicLocationName(activeClinicId)}
                </h3>
              </div>
            </div>
          </div>

          {/* STEP-BY-STEP CHECKPOINTS */}
          <div className="bg-white rounded-[2rem] p-5 border border-slate-200/80 shadow-xs space-y-5 relative">

            {/* Timeline Connector background line */}
            <div className="absolute left-[29px] top-8 bottom-8 w-[2px] bg-slate-100 z-0"></div>

            {/* Helper functions inside return for styling nodes strictly according to theme */}

            {/* Checkpoint 1: งานลงทะเบียน */}
            {/* Note Rule: "1.งานลงทะเบียน สีแรกยังไม่ได้ลงทะเบียน / สีเขียวผ่านแล้ว เป็นแบบเดิมพี่ใช้ วงกลมเล็กๆ แทนด้านหน้า" */}
            <div
              className="flex gap-3 items-start relative z-10 transition-opacity duration-300"
              id="checkpoint-registration"
            >
              {/* Visual Icon */}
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

              {/* Checkpoint Info body */}
              <div className={`flex-1 p-2.5 rounded-xl border transition-all ${activeStatus.registration === 'completed'
                ? 'bg-emerald-50/30 border-emerald-500/30 shadow-3xs'
                : 'bg-slate-50/60 border-slate-100'
                }`}>
                <div className="flex justify-between items-start">
                  <h4 className={`text-xs font-black ${activeStatus.registration === 'completed' ? 'text-slate-800' : 'text-slate-650'
                    }`}>
                    1. งานลงทะเบียน
                  </h4>
                  <span className={`text-[8px] px-1.5 py-0.2 rounded font-extrabold uppercase ${activeStatus.registration === 'completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500 border border-slate-200'
                    }`}>
                    {activeStatus.registration === 'completed' ? 'ลงทะเบียนแล้ว' : 'ยังไม่ได้ลงทะเบียน'}
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 mt-0.5 font-medium">จุดลงทะเบียนตู้ Kiosk หลักอาคารโรงพยาบาล</p>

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
            <div
              className="flex gap-3 items-start relative z-10 transition-opacity duration-300"
              id="checkpoint-vitals"
            >
              {/* Visual Icon */}
              <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                {activeStatus.vitalSigns === 'completed' && (
                  <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center shadow-xs shadow-emerald-200">
                    <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                  </div>
                )}
                {activeStatus.vitalSigns === 'active' && (
                  <div className="w-5 h-5 rounded-full bg-blue-500 ring-4 ring-blue-100 flex items-center justify-center shadow-sm">
                    <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                  </div>
                )}
                {activeStatus.vitalSigns === 'pending' && (
                  <div className="w-5 h-5 rounded-full bg-slate-300 flex items-center justify-center"></div>
                )}
              </div>

              {/* Checkpoint Info body */}
              <div className={`flex-1 p-2.5 rounded-xl border transition-all ${activeStatus.vitalSigns === 'completed'
                ? 'bg-emerald-50/30 border-emerald-500/30 shadow-3xs'
                : activeStatus.vitalSigns === 'active'
                  ? 'bg-blue-50/85 border-blue-200 shadow-2xs'
                  : 'bg-slate-50/45 border-slate-100'
                }`}>
                <div className="flex justify-between items-start">
                  <h4 className={`text-xs font-black ${activeStatus.vitalSigns === 'active' ? 'text-blue-700' : 'text-slate-800'
                    }`}>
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
            <div
              className="flex gap-3 items-start relative z-10 transition-opacity duration-300"
              id="checkpoint-doctor"
            >
              {/* Visual Icon */}
              <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                {activeStatus.meetDoctor === 'completed' && (
                  <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center shadow-xs shadow-emerald-200">
                    <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                  </div>
                )}
                {activeStatus.meetDoctor === 'active' && (
                  <div className="w-5 h-5 rounded-full bg-blue-500 ring-4 ring-blue-100 flex items-center justify-center shadow-sm">
                    <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                  </div>
                )}
                {activeStatus.meetDoctor === 'pending' && (
                  <div className="w-5 h-5 rounded-full bg-slate-300 flex items-center justify-center"></div>
                )}
              </div>

              {/* Checkpoint Info body */}
              <div className={`flex-1 p-2.5 rounded-xl border transition-all ${activeStatus.meetDoctor === 'completed'
                ? 'bg-emerald-50/30 border-emerald-500/30 shadow-3xs'
                : activeStatus.meetDoctor === 'active'
                  ? 'bg-blue-50/85 border-blue-200'
                  : 'bg-slate-50/45 border-slate-100'
                }`}>
                <div className="flex justify-between items-start">
                  <h4 className={`text-xs font-black ${activeStatus.meetDoctor === 'active' ? 'text-blue-700' : 'text-slate-800'
                    }`}>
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

            {/* Checkpoint 4: ใบยา (รวมกันทุกคลินิก) */}
            <div
              className="flex gap-3 items-start relative z-10 transition-opacity duration-300"
              id="checkpoint-prescription"
            >
              {/* Visual Icon */}
              <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                {prescriptionStatus === 'completed' && (
                  <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center shadow-xs shadow-emerald-200">
                    <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                  </div>
                )}
                {!isPrescriptionBlocked && prescriptionStatus === 'active' && (
                  <div className="w-5 h-5 rounded-full bg-blue-500 ring-4 ring-blue-100 flex items-center justify-center shadow-sm">
                    <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                  </div>
                )}
                {isPrescriptionBlocked && (
                  <div className="w-5 h-5 rounded-full bg-amber-400 flex items-center justify-center shadow-xs ring-2 ring-amber-100/60">
                    <span className="text-[9px] text-amber-950 font-black">!</span>
                  </div>
                )}
                {!isPrescriptionBlocked && prescriptionStatus === 'pending' && (
                  <div className="w-5 h-5 rounded-full bg-slate-300 flex items-center justify-center"></div>
                )}
              </div>

              {/* Checkpoint Info body */}
              <div className={`flex-1 p-2.5 rounded-xl border transition-all ${prescriptionStatus === 'completed'
                ? 'bg-emerald-50/30 border-emerald-500/30 shadow-3xs'
                : !isPrescriptionBlocked && prescriptionStatus === 'active'
                  ? 'bg-blue-50/85 border-blue-200 shadow-2xs'
                  : isPrescriptionBlocked
                    ? 'bg-amber-50/65 border-amber-200'
                    : 'bg-slate-50/45 border-slate-100'
                }`}>
                <div className="flex justify-between items-start">
                  <h4 className={`text-xs font-black ${!isPrescriptionBlocked && prescriptionStatus === 'active' ? 'text-blue-700' : 'text-slate-800'
                    }`}>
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
            <div
              className="flex gap-3 items-start relative z-10 transition-opacity duration-300"
              id="checkpoint-finance"
            >
              {/* Visual Icon */}
              <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                {financeStatus === 'completed' && (
                  <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center shadow-xs shadow-emerald-200">
                    <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                  </div>
                )}
                {financeStatus === 'active' && (
                  <div className="w-5 h-5 rounded-full bg-blue-500 ring-4 ring-blue-100 flex items-center justify-center shadow-sm">
                    <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                  </div>
                )}
                {financeStatus === 'pending' && (
                  <div className="w-5 h-5 rounded-full bg-slate-300 flex items-center justify-center"></div>
                )}
              </div>

              {/* Checkpoint Info body */}
              <div className={`flex-1 p-2.5 rounded-xl border transition-all ${financeStatus === 'completed'
                ? 'bg-emerald-50/30 border-emerald-500/30 shadow-3xs'
                : financeStatus === 'active'
                  ? 'bg-blue-50/85 border-blue-200 shadow-2xs'
                  : 'bg-slate-50/45 border-slate-100'
                }`}>
                <div className="flex justify-between items-start">
                  <h4 className={`text-xs font-black ${financeStatus === 'active' ? 'text-blue-700' : 'text-slate-800'
                    }`}>
                    5. การเงิน
                  </h4>
                  <span className={`text-[8px] px-1.5 py-0.2 rounded font-extrabold uppercase ${financeStatus === 'completed' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                    financeStatus === 'active' ? 'bg-blue-105 text-blue-700 animate-pulse border border-blue-200' : 'bg-slate-100 text-slate-550 border border-slate-200'
                    }`}>
                    {financeStatus === 'completed' ? 'จ่ายเงินแล้ว' : financeStatus === 'active' ? 'รอเรียกชำระเงิน' : 'รอสรุปยอด'}
                  </span>
                </div>
                <p className="text-[10px] text-slate-505 mt-0.5 font-medium">คำนวณสิทธิ์หักลดค่ารักษาและการออกใบเสร็จทางการเงิน</p>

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
            <div
              className="flex gap-3 items-start relative z-10 transition-opacity duration-300"
              id="checkpoint-medication-receive"
            >
              {/* Visual Icon */}
              <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                {receiveMedicineStatus === 'completed' && (
                  <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center shadow-xs shadow-emerald-200">
                    <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                  </div>
                )}
                {!isReceiveMedicineBlocked && receiveMedicineStatus === 'active' && (
                  <div className="w-5 h-5 rounded-full bg-blue-500 ring-4 ring-blue-100 flex items-center justify-center shadow-sm">
                    <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                  </div>
                )}
                {isReceiveMedicineBlocked && (
                  <div className="w-5 h-5 rounded-full bg-slate-200 flex items-center justify-center border border-slate-300/40">
                    <div className="w-1.5 h-1.5 bg-slate-400 rounded-full"></div>
                  </div>
                )}
                {!isReceiveMedicineBlocked && receiveMedicineStatus === 'pending' && (
                  <div className="w-5 h-5 rounded-full bg-slate-300 flex items-center justify-center"></div>
                )}
              </div>

              {/* Checkpoint Info body */}
              <div className={`flex-1 p-2.5 rounded-xl border transition-all ${receiveMedicineStatus === 'completed'
                ? 'bg-emerald-50/30 border-emerald-500/30 shadow-3xs'
                : !isReceiveMedicineBlocked && receiveMedicineStatus === 'active'
                  ? 'bg-blue-50/85 border-blue-200 shadow-2xs'
                  : 'bg-slate-50/45 border-slate-100'
                }`}>
                <div className="flex justify-between items-start">
                  <h4 className={`text-xs font-black ${receiveMedicineStatus === 'active' ? 'text-blue-700' : 'text-slate-800'
                    }`}>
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

          {/* Home bottom indicator bar match Sleek Theme */}
          <div className="p-4 flex justify-center bg-transparent mt-3 pb-8">
            <div className="w-28 h-1 bg-slate-300 rounded-full"></div>
          </div>

        </div>

        {/* Camera Scanner Overlay */}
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
              <div className="absolute left-0 right-0 h-[2px] bg-blue-500 shadow-[0_0_10px_#3b82f6] animate-bounce top-1/2"></div>
              <p className="text-[10px] text-blue-300 font-semibold text-center z-10 bg-slate-950/80 px-2.5 py-1 rounded">
                {scanStatus || 'กรุณาแตะด้านล่าง'}
              </p>
            </div>

            <div className="text-slate-300 text-[10px] text-center pb-2">
              <p className="font-bold text-white mb-2">แตะบัญชีพื่อสแกน QR บัตรนำทาง:</p>
              <div className="grid grid-cols-2 gap-1.5">
                {patients.map(p => {
                  const nav = p.navigatorNumber;
                  return (
                    <button
                      key={p.hn}
                      onClick={() => handleScanSimulation(p.hn)}
                      className="p-2 bg-slate-800 hover:bg-slate-700 hover:text-white border border-slate-700 rounded-xl text-left text-[9px] transition-all cursor-pointer truncate"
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

  return (
    <>
      <div className="min-h-screen bg-slate-100 flex flex-col font-sans text-slate-800 print:hidden">

        {/* Toast Notification */}
        {notification && (
          <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 flex items-center gap-2.5 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-2xl border border-slate-800 text-sm max-w-sm w-11/12 animate-fade-in font-sans">
            <div className={`w-2 h-2 rounded-full ${notification.type === 'success' ? 'bg-emerald-400' : 'bg-blue-400'}`}></div>
            <span className="flex-1 font-semibold">{notification.message}</span>
            <button onClick={() => setNotification(null)} className="text-slate-400 hover:text-white font-mono text-xs font-bold">✕</button>
          </div>
        )}

        {/* Main Top Header Web App */}
        {!isKioskMode && deviceMode !== 'desktop-patient' && deviceMode !== 'mobile-patient' && (
          <header className="bg-white border-b border-slate-200 px-6 py-4 flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-blue-600 rounded-xl text-white shadow-md">
                <Stethoscope className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-lg font-extrabold text-slate-900">Hospital Interactive Queue Tracker</h1>
                  <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase border border-emerald-200">
                    พร้อมใช้งานบนมือถือ (Mobile Ready)
                  </span>
                </div>
                <p className="text-xs text-slate-500">ระบบจำลองการติดตามคิวบริการ แผงสลับสถานะคนไข้ ออกแบบเพื่อทดสอบทุกสเตจ (Gray, Blue, Green)</p>
              </div>
            </div>

            {/* Header Controls */}
            <div className="flex items-center gap-3">
              <button
                onClick={handleResetData}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all border border-slate-200 font-medium"
                title="คืนค่าข้อมูลตั้งต้นทั้งหมด"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>รีเซ็ตคิวทั้งหมด</span>
              </button>

              {deviceMode === 'responsive' && (
                <button
                  onClick={() => setShowControlPanel(!showControlPanel)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-xl border transition-all font-bold ${showControlPanel
                    ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                    : 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100'
                    }`}
                  title="สลับซ่อน/แสดงแผงสล็อตปรับสเตตัสทดสอบ"
                >
                  {showControlPanel ? <EyeOff className="w-3.5 h-3.5 text-amber-600" /> : <Eye className="w-3.5 h-3.5 text-indigo-600" />}
                  <span>{showControlPanel ? 'ซ่อนแผงทดสอบ (สลับเสร็จแล้ว)' : 'เปิดแผงทดสอบจำลอง'}</span>
                </button>
              )}

              {/* Layout Mode Selector (Only on large screens) */}
              <div className="hidden lg:flex items-center bg-slate-200 p-0.5 rounded-xl border border-slate-300 gap-0.5">
                <button
                  onClick={() => {
                    setDeviceMode('responsive');
                    setShowControlPanel(true);
                    setIsKioskMode(false);
                  }}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold tracking-tight transition-all ${deviceMode === 'responsive' && !isKioskMode
                    ? 'bg-white text-slate-900 shadow'
                    : 'text-slate-605 hover:text-slate-950'
                    }`}
                >
                  <Laptop className="w-3.5 h-3.5" />
                  <span>เลย์เอาต์จำลองสเตตัส</span>
                </button>
                <button
                  onClick={() => {
                    setDeviceMode('mobile-only');
                    setShowControlPanel(false);
                    setIsKioskMode(false);
                  }}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold tracking-tight transition-all ${deviceMode === 'mobile-only' && !isKioskMode
                    ? 'bg-white text-slate-900 shadow'
                    : 'text-slate-605 hover:text-slate-950'
                    }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>กรอบจำลองมือถือ</span>
                </button>
                <button
                  onClick={() => {
                    setDeviceMode('mobile-patient');
                    setShowControlPanel(false);
                    setIsKioskMode(true);
                    setShowTabletUrlModal(true);
                  }}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold tracking-tight transition-all ${deviceMode === 'mobile-patient'
                    ? 'bg-white text-slate-900 shadow'
                    : 'text-slate-605 hover:text-slate-900 bg-amber-50/50 hover:bg-amber-100 text-amber-800'
                    }`}
                  title="หน้าจอมือถือจริงเต็มจอสำหรับคนไข้"
                >
                  <Smartphone className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
                  <span>หน้าจอคนไข้บนมือถือจริง</span>
                </button>
                <button
                  onClick={() => {
                    setDeviceMode('desktop-patient');
                    setShowControlPanel(false);
                    setIsKioskMode(false);
                  }}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold tracking-tight transition-all ${deviceMode === 'desktop-patient' && !isKioskMode
                    ? 'bg-white text-slate-900 shadow'
                    : 'text-slate-605 hover:text-slate-950'
                    }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>แสดงผลบนคอมพิวเตอร์</span>
                </button>
                <button
                  onClick={() => {
                    setDeviceMode('desktop-patient');
                    setShowControlPanel(false);
                    setIsKioskMode(true);
                    setShowTabletUrlModal(true);
                  }}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold tracking-tight transition-all text-slate-605 hover:text-slate-900 bg-blue-150/40 hover:bg-blue-100 text-blue-800"
                  title="สลับเป็นหน้าจอคีออสก์แท็บเล็ตเฉพาะให้คนไข้กดส่องรันสเตตัส"
                >
                  <Monitor className="w-3.5 h-3.5 text-blue-600 animate-pulse" />
                  <span>หน้าจอคนไข้ (Tablet/Kiosk)</span>
                </button>
              </div>
            </div>
          </header>
        )}

        {/* Main Content Workspace Layout */}
        <main className={
          deviceMode === 'mobile-patient'
            ? "flex-1 w-full"
            : (deviceMode === 'desktop-patient' && isTabletLocked)
              ? "flex-1 p-4 md:p-6 lg:p-8 max-w-7xl mx-auto w-full flex flex-col justify-center"
              : "flex-1 p-4 md:p-6 lg:p-8 max-w-7xl mx-auto w-full"
        }>
          {deviceMode === 'mobile-only' ? (
            /* Mobile Frame Center Dedicated view for absolute check on small display spacing */
            <div className="flex flex-col items-center justify-center py-6">
              <div className="mb-4 text-center">
                <span className="text-xs text-slate-500 font-semibold bg-slate-200 px-3 py-1 rounded-full uppercase">
                  Smartphone View Only (จำลองดูเสมือนจริงบนมือถือ)
                </span>
                <p className="text-xs text-slate-400 mt-1">สามารถเปลี่ยนโหมดเป็นแบบ "เลย์เอาต์จำลองสเตตัส" ด้านบนขวา เพื่อเข้าถึงตัวแผงปรับแต่งค่า</p>
              </div>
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
          ) : deviceMode === 'mobile-patient' ? (
            /* Dedicated mobile patient screen view with full native layout without margins */
            <div className="w-full flex justify-center">
              <PhonePreview
                patients={patients}
                activePatientHN={activePatientHN}
                activeClinicId={activeClinicId}
                setActiveClinicId={setActiveClinicId}
                showQRScanner={showQRScanner}
                setShowQRScanner={setShowQRScanner}
                scanStatus={scanStatus}
                setScanStatus={setScanStatus}
                isNativeFullScreen={true}
                handleScanSimulation={handleScanSimulation}
              />
            </div>
          ) : deviceMode === 'desktop-patient' ? (
            <TabletView
              patients={patients}
              activePatientHN={activePatientHN}
              setActivePatientHN={setActivePatientHN}
              activeClinicId={activeClinicId}
              setActiveClinicId={setActiveClinicId}
              isTabletLocked={isTabletLocked}
              setIsTabletLocked={setIsTabletLocked}
              tabletSearchValue={tabletSearchValue}
              setTabletSearchValue={setTabletSearchValue}
              tabletSearchError={tabletSearchError}
              setTabletSearchError={setTabletSearchError}
              tabletInactivitySeconds={tabletInactivitySeconds}
              kioskClicks={kioskClicks}
              setKioskClicks={setKioskClicks}
              setIsKioskMode={setIsKioskMode}
              setDeviceMode={setDeviceMode}
              setShowControlPanel={setShowControlPanel}
              handlePrintTicket={handlePrintTicket}
              handleTabletSearchSubmit={handleTabletSearchSubmit}
            />
          ) : (
            <AdminView
              patients={patients}
              activePatientHN={activePatientHN}
              setActivePatientHN={setActivePatientHN}
              activeClinicId={activeClinicId}
              setActiveClinicId={setActiveClinicId}
              showControlPanel={showControlPanel}
              setShowControlPanel={setShowControlPanel}
              showQRScanner={showQRScanner}
              setShowQRScanner={setShowQRScanner}
              scanStatus={scanStatus}
              setScanStatus={setScanStatus}
              handleResetData={handleResetData}
              handlePrintTicket={handlePrintTicket}
              updateStepStatus={updateStepStatus}
              updateDetailField={updateDetailField}
              updateVitalField={updateVitalField}
              updatePatientNavigatorNumber={updatePatientNavigatorNumber}
              handleScanSimulation={handleScanSimulation}
            />
          )}
</main>

      </div>

      {/* PRINT-ONLY SECURE LAYOUT FOR PHYSICALLY PRINTED PATIENT QUEUE GUIDES (for people without mobile phones) */}
      <div className="hidden print:block bg-white text-black p-8 font-sans max-w-2xl mx-auto min-h-screen">
        <div className="border-4 border-double border-black p-6 space-y-6">
          {/* Hospital Brand Block */}
          <div className="text-center border-b-2 border-slate-900 pb-4 space-y-1">
            <h1 className="text-2xl font-black tracking-tight">โรงพยาบาลจักษุและกระดูกทั่วไป</h1>
            <p className="text-sm font-bold">บัตรตารางคิวนำทางอัตโนมัติ • Physical Queue Guide Card</p>
            <p className="text-xs text-slate-500 font-medium font-bold">สำหรับผู้ไม่มีสมาร์ทโฟน (กรุณาถือบัตรนี้เพื่อแสดงต่อเจ้าหน้าที่ประจำจุดบริการ)</p>
          </div>

          {/* Patient Details Section */}
          <div className="grid grid-cols-2 gap-4 text-sm font-medium border-b border-dashed border-slate-400 pb-4">
            <div>
              <p className="font-bold"><span className="font-semibold text-slate-600">ชื่อผู้ป่วย:</span> คุณ{currentPatient.firstName} {currentPatient.lastName}</p>
              <p className="font-bold"><span className="font-semibold text-slate-600">HN (เลขประจำตัว):</span> {currentPatient.hn}</p>
              <p className="font-bold"><span className="font-semibold text-slate-600">สิทธิ์รับการรักษา:</span> {currentPatient.coverage}</p>
            </div>
            <div className="text-right flex flex-col justify-between">
              <p className="font-bold"><span className="font-semibold text-slate-600 font-mono">อายุ:</span> {currentPatient.age} ปี • <span className="font-semibold text-slate-600">เพศ:</span> {currentPatient.gender}</p>
              <div>
                <p className="text-[10px] text-slate-500 font-bold uppercase font-mono leading-none">รหัสนำทางเดี่ยว / NAVIGATOR CODE</p>
                <p className="text-3xl font-black text-black tracking-tight font-mono">{currentPatient.navigatorNumber}</p>
              </div>
            </div>
          </div>

          {/* Core Checkpoints Timeline print view */}
          <div className="space-y-4">
            <h3 className="text-base font-bold border-b border-black pb-1.5 uppercase tracking-wide">ลำดับขั้นตอนการเข้ารับบริการคิวปัจจุบันของคนไข้</h3>

            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b-2 border-black">
                  <th className="py-2 font-bold w-12 text-center">ลำดับ</th>
                  <th className="py-2 font-bold">ขั้นตอนการบริการ / แผนกความรักษา</th>
                  <th className="py-2 font-bold w-28 text-center">สถานะ</th>
                  <th className="py-2 font-bold w-40">ข้อมูล / แอดเดรศห้องตรวจ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300">
                {/* 1. Registration */}
                <tr>
                  <td className="py-3 text-center font-bold">1</td>
                  <td className="py-3 font-semibold">
                    <p>ลงทะเบียนสแกนบัตรนำทางเข้าจุดคิว</p>
                    <p className="text-[10px] text-slate-500 font-medium">สิทธิ์หลักตรวจเช็ค: {currentPatient.coverage}</p>
                  </td>
                  <td className="py-3 text-center">
                    <span className="inline-block px-2 py-0.5 border border-black rounded text-[10px] font-bold">
                      {activeStatus.registration === 'completed' ? '✓ ลงทะเบียนสำเร็จ' : '⌛ รอดำเนินการ'}
                    </span>
                  </td>
                  <td className="py-3 text-slate-600 font-bold">-</td>
                </tr>

                {/* 2. Vital Signs */}
                <tr>
                  <td className="py-3 text-center font-bold">2</td>
                  <td className="py-3 font-semibold">
                    <p>ซักประวัติและวัดสัญญาณชีพพยาบาล (Vitals)</p>
                    {activeStatus.details?.vitals && (activeStatus.details.vitals.bp || activeStatus.details.vitals.pulse) && (
                      <p className="text-[10px] text-slate-500 font-mono">
                        BP: {activeStatus.details.vitals.bp} | Pulse: {activeStatus.details.vitals.pulse} | Temp: {activeStatus.details.vitals.temp}
                      </p>
                    )}
                  </td>
                  <td className="py-3 text-center">
                    <span className="inline-block px-2 py-0.5 border border-black rounded text-[10px] font-bold">
                      {activeStatus.vitalSigns === 'completed' ? '✓ เสร็จสมบูรณ์' : activeStatus.vitalSigns === 'active' ? '▶ กำลังวัดสัญญาณชีพ' : '⌛ รอซักประวัติ'}
                    </span>
                  </td>
                  <td className="py-3 font-medium text-slate-800">
                    {activeStatus.details?.roomNo || 'เคาน์เตอร์คัดกรองพยาบาล'}
                  </td>
                </tr>

                {/* 3. Meet Doctor */}
                {currentPatient.clinics.map((clinic, index) => {
                  const clinStatus = currentPatient.statuses[clinic.id];
                  const activeDetails = clinStatus?.details;
                  return (
                    <tr key={clinic.id}>
                      <td className="py-3 text-center font-bold">3.{index + 1}</td>
                      <td className="py-3 font-semibold">
                        <p>พบแพทย์ผู้วินิจฉัย: {clinic.thaiName}</p>
                        <p className="text-[10px] text-slate-500">{clinic.id === 'eye' ? 'แผนกจักษุวิทยา อาคาร 150 ปี ชั้น 3' : clinic.id === 'ortho' ? 'แผนกกระดูกและข้อ อาคาร 150 ปี ชั้น 3' : 'แผนกผู้ป่วยนอกทั่วไป'}</p>
                      </td>
                      <td className="py-3 text-center">
                        <span className="inline-block px-2 py-0.5 border border-black rounded text-[10px] font-bold">
                          {clinStatus?.meetDoctor === 'completed' ? '✓ ตรวจรักษาเสร็จแล้ว' : clinStatus?.meetDoctor === 'active' ? '▶ กำลังเข้าพบแพทย์' : '⌛ รอคิววินิจฉัย'}
                        </span>
                      </td>
                      <td className="py-3">
                        <p className="text-xs font-semibold text-slate-800">{activeDetails?.doctorName || 'แพทย์ประจำคลินิก'}</p>
                        <p className="text-[10px] text-slate-500 font-bold">{activeDetails?.roomNo || 'รอระบุช่องตรวจ'}</p>
                      </td>
                    </tr>
                  );
                })}

                {/* 4. Prescription */}
                <tr>
                  <td className="py-3 text-center font-bold">4</td>
                  <td className="py-3 font-semibold">
                    <p>รวบรวมบันทึกรหัสใบสั่งยาและคำแนะนำตรวจ</p>
                    <p className="text-[10px] text-slate-500">รวบรวมตารางยาเพื่อประสานงานรับยา ณ ห้องยาหลัก</p>
                  </td>
                  <td className="py-3 text-center">
                    <span className="inline-block px-2 py-0.5 border border-black rounded text-[10px] font-bold">
                      {activeStatus.prescription === 'completed' ? '✓ รวมรายการเสร็จสิ้น' : activeStatus.prescription === 'active' ? '▶ กำลังตรวจสอบใบยา' : '⌛ รอสรุปรายการยา'}
                    </span>
                  </td>
                  <td className="py-3 font-mono text-[10px] font-bold">
                    {activeStatus.details?.prescriptionBill ? `Ref Slip ID: ${activeStatus.details.prescriptionBill}` : 'กรุณารอใบสั่งตรวจจากแพทย์'}
                  </td>
                </tr>

                {/* 5. Finance */}
                <tr>
                  <td className="py-3 text-center font-bold">5</td>
                  <td className="py-3 font-semibold">
                    <p>คิวประเมินสิทธิ์และชำระทางการเงิน</p>
                    <p className="text-[10px] text-slate-500">ตรวจสอบสิทธิเคลม หักลด และรับใบเสร็จรับเงิน</p>
                  </td>
                  <td className="py-3 text-center">
                    <span className="inline-block px-2 py-0.5 border border-black rounded text-[10px] font-bold">
                      {activeStatus.finance === 'completed' ? '✓ ชำระค่ารักษาแล้ว' : activeStatus.finance === 'active' ? '▶ รอเรียกคิวชำระเงิน' : '⌛ รอสรุปยอดค่าบริการ'}
                    </span>
                  </td>
                  <td className="py-3 font-bold">
                    {activeStatus.details?.financeAmount || 'รอสรุปใบประเมิน'}
                  </td>
                </tr>

                {/* 6. Receive Medicine */}
                <tr>
                  <td className="py-3 text-center font-bold">6</td>
                  <td className="py-3 font-semibold">
                    <p>รับแผนเวชภัณฑ์และฟังแนะนำยาโดยเภสัชกร</p>
                    <p className="text-[10px] text-slate-500">รับมอบเวชภัณฑ์ยารวมทุกแผนกตรวจ ณ ห้องจ่ายยาหลัก</p>
                  </td>
                  <td className="py-3 text-center">
                    <span className="inline-block px-2 py-0.5 border border-black rounded text-[10px] font-bold">
                      {activeStatus.receiveMedicine === 'completed' ? '✓ รับมอบยาเรียบร้อย' : activeStatus.receiveMedicine === 'active' ? '▶ รอเรียกคิวรับยา' : '⌛ รอแผนกยาจัดยา'}
                    </span>
                  </td>
                  <td className="py-3 font-semibold">
                    {activeStatus.receiveMedicine === 'active' ? 'เคาน์เตอร์ห้องจ่ายยาหลัก' : 'ห้องจ่ายยาหลัก'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Footer Notice */}
          <div className="border-t-2 border-slate-900 pt-4 text-center text-xs space-y-1">
            <p className="font-extrabold text-black">กรุณาพกใบนำทางนี้และแสดงยื่นต่อเจ้าหน้าที่หรือพยาบาลทุกจุดที่ท่านแวะเข้ารับบริการ</p>
            <div className="flex justify-between text-slate-550 font-semibold text-[9.5px] pt-1.5">
              <span>พิมพ์จากระบบ: โรงพยาบาลจักษุและกระดูกทั่วไป</span>
              <span>วันที่พิมพ์รายงาน: {new Date().toLocaleDateString('th-TH')} ตารางรายงานสถานะกายภาพของผู้ป่วยออฟไลน์</span>
            </div>
          </div>
        </div>
      </div>

      {/* DIRECT TABLET URL SHARING MODAL */}
      {showTabletUrlModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
          <div className="bg-white rounded-[2rem] max-w-md w-full p-6 shadow-2xl border border-slate-100 flex flex-col gap-5 animate-fade-in text-slate-800">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
                  {deviceMode === 'mobile-patient' ? <Smartphone className="w-5 h-5 text-amber-600" /> : <Monitor className="w-5 h-5 text-blue-600" />}
                </div>
                <h3 className="text-base font-black text-slate-900">
                  {deviceMode === 'mobile-patient'
                    ? 'ลิงก์จำลองบนโทรศัพท์คนไข้จริง'
                    : 'การตั้งหน้าจอเครื่อง Tablet หรือ ทีวีคีออสก์'}
                </h3>
              </div>
              <button
                onClick={() => setShowTabletUrlModal(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5 text-left">
              <p className="text-xs font-bold text-slate-600 leading-relaxed">
                {deviceMode === 'mobile-patient'
                  ? '📱 ระบบเปิดเลย์เอาต์เฉพาะสำหรับหน้าจอคนไข้บนสมาร์ทโฟนเต็มหน้าจอแบบเสมือนจริงแล้วค่ะ! คุณสามารถนำลิงก์ด้านล่างไปเปิดบนเครื่องมือถือจริงหรือสแกนผ่าน AirDrop/Line เพื่อดูสถานะคิวไร้รอยต่อได้เลย'
                  : '🎉 ระบบเปิดหน้าจอโหมดตู้คีออสก์/หน้าจอทีวีแบบคลีนเรียบร้อยแล้ว! เลย์เอาต์จะปรับแต่งสมบูรณ์เต็มพื้นที่ ตัดชื่อแถบแอดมินจำลองออก เพื่อสำหรับการแสดงฉายหน้างานโดยเฉพาะ'}
              </p>

              <div className="space-y-3">
                {/* Option A: Mobile patient link */}
                <div className={`p-3 rounded-xl border transition-all ${deviceMode === 'mobile-patient' ? 'bg-amber-50/40 border-amber-200 shadow-3xs' : 'bg-slate-50/45 border-slate-100'}`}>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-[10px] text-amber-800 font-extrabold uppercase font-mono flex items-center gap-1">
                      <Smartphone className="w-3 h-3 text-amber-600" /> สำหรับโทรศัพท์มือถือคนไข้ (Mobile View):
                    </span>
                    {deviceMode === 'mobile-patient' && (
                      <span className="text-[8px] bg-amber-500 text-white font-extrabold px-1.5 py-0.2 rounded animate-pulse">เข้าใช้งานแล้ว</span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      readOnly
                      value={`${window.location.origin}${window.location.pathname}?view=mobile`}
                      className="flex-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-[11px] font-mono text-slate-700 outline-none font-bold"
                    />
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname}?view=mobile`);
                        showToast('📋 คัดลอกลิงก์หน้าจอมือถือคนไข้สำเร็จแล้วค่ะ!', 'success');
                      }}
                      className="bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-extrabold px-3 py-1.5 rounded-lg transition-all cursor-pointer active:scale-95 shadow-sm shrink-0"
                    >
                      คัดลอก
                    </button>
                  </div>
                </div>

                {/* Option B: Tablet Kiosk / Com display link */}
                <div className={`p-3 rounded-xl border transition-all ${deviceMode === 'desktop-patient' ? 'bg-blue-50/40 border-blue-200 shadow-3xs' : 'bg-slate-50/45 border-slate-100'}`}>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-[10px] text-blue-800 font-extrabold uppercase font-mono flex items-center gap-1">
                      <Monitor className="w-3 h-3 text-blue-600" /> สำหรับจอคอมฯ / แท็บเล็ตคีออสก์ (Kiosk/TV View):
                    </span>
                    {deviceMode === 'desktop-patient' && (
                      <span className="text-[8px] bg-blue-600 text-white font-extrabold px-1.5 py-0.2 rounded animate-pulse">เข้าใช้งานแล้ว</span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      readOnly
                      value={`${window.location.origin}${window.location.pathname}?view=kiosk`}
                      className="flex-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-[11px] font-mono text-slate-700 outline-none font-bold"
                    />
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname}?view=kiosk`);
                        showToast('📋 คัดลอกลิงก์คีออสก์แท็บเล็ตสำเร็จแล้วค่ะ!', 'success');
                      }}
                      className="bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-extrabold px-3 py-1.5 rounded-lg transition-all cursor-pointer active:scale-95 shadow-sm shrink-0"
                    >
                      คัดลอก
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-blue-50/55 border border-blue-100 rounded-xl p-3.5 text-xs text-blue-800 space-y-2 font-semibold leading-relaxed">
                <div className="flex gap-2 items-start">
                  <span className="text-base">🤫</span>
                  <div>
                    <span className="font-extrabold text-blue-900 block mb-0.5">เคล็ดลับการกู้คืนแผงควบคุม (Easter Egg):</span>
                    <span>ขณะปิดแท็บแอดมินในตู้คีออสก์หน้าจอคอมพิวเตอร์ หากต้องการกู้คืนแผงประมวลผลกลับมา ให้ <strong className="text-blue-950 underline">กดแตะ 5 ครั้งติดต่อกัน</strong> บนป้ายสีน้ำเงินยาวตัวหนังสือ <em className="not-italic text-blue-950 font-black">"Computer Fullscreen Display"</em> ทางด้านปีกซ้ายบนค่ะ!</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-3 flex justify-end">
              <button
                onClick={() => setShowTabletUrlModal(false)}
                className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-black px-4 py-2 rounded-xl transition-all cursor-pointer active:scale-95 shadow-sm"
              >
                รับทราบและดำเนินการต่อ
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
