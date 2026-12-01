import {
  Award,
  BedDouble,
  BookOpen,
  CalendarClock,
  HeartPulse,
  Lock,
  Shirt,
  UtensilsCrossed,
  DoorClosed,
  Gavel,
  ListChecks,
  LogOut,
  BookUser,
  BellRing,
  GalleryHorizontal,
  Building2,
  BusFront,
  Gauge,
  Network,
  Shapes,
  CalendarCheck,
  CalendarRange,
  ChartColumnBig,
  ClipboardCheck,
  ClipboardList,
  ClipboardClock,
  FileQuestion,
  DoorOpen,
  Repeat,
  Route,
  Wallet,
  GraduationCap,
  IdCard,
  Grid3x3,
  IndianRupee,
  Library,
  Landmark,
  // HeartHandshake,
  History,
  LayoutDashboard,
  School,
  ShieldAlert,
  ShieldCheck,
  // Smartphone,
  // TabletSmartphone,
  Siren,
  Star,
  Trophy,
  Truck,
  UserRoundCheck,
  UsersRound,
  Video,
  BookOpenCheck,
  BarChart3,
  Images,
  ScrollText,
  Settings2,
  Sparkles,
  Trash2,
  Boxes,
  ChefHat,
  ReceiptText,
  CreditCard,
  MessageSquareWarning,
  ShoppingBasket,
  Soup,
  Users,
  Megaphone,
  MessagesSquare,
  Scale,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import type { ShortcutId } from './shortcuts'

export type NavPath =
  | '/'
  | '/parent-preview'
  | '/teacher-preview'
  | '/students'
  | '/admissions'
  | '/alumni'
  | '/guardians'
  | '/staff'
  | '/staff/assignments'
  | '/staff/appraisals'
  | '/crew'
  | '/attendance'
  | '/timetable'
  | '/substitutes'
  | '/payroll'
  | '/fees'
  | '/accounts'
  | '/library'
  | '/exams'
  | '/quizzes'
  | '/class-performance'
  | '/teacher-feedback'
  | '/emergency'
  | '/surveys'
  | '/gate'
  | '/office'
  | '/office/dashboard'
  | '/office/monitor'
  | '/office/wings'
  | '/activities'
  | '/transport'
  | '/transport/operations'
  | '/transport/driver-attendance'
  | '/transport/bus-attendance'
  | '/transport/incidents'
  | '/notifications'
  | '/meetings'
  | '/diary'
  | '/announcements'
  | '/events'
  | '/grievances'
  | '/chat'
  | '/app-banners'
  | '/gallery'
  | '/gallery/trash'
  | '/gallery/cleanup'
  | '/gallery/reports'
  | '/gallery/audit'
  | '/gallery/settings'
  | '/fleet'
  | '/fleet/alerts'
  | '/fleet/history'
  | '/fleet/maintenance'
  | '/inventory'
  | '/canteen'
  | '/canteen/orders'
  | '/canteen/menu'
  | '/canteen/diners'
  | '/canteen/wallet'
  | '/canteen/kitchen'
  | '/canteen/stock'
  | '/canteen/staff'
  | '/canteen/feedback'
  | '/canteen/reports'
  | '/canteen/setup'
  | '/hostel'
  | '/hostel/residents'
  | '/hostel/rooms'
  | '/hostel/roll-call'
  | '/hostel/leaves'
  | '/hostel/visitors'
  | '/hostel/fees'
  | '/hostel/discipline'
  | '/hostel/complaints'
  | '/hostel/setup'
  | '/hostel/audit'
  | '/hostel/reports'
  | '/hostel/safety'
  | '/hostel/mess'
  | '/hostel/health'
  | '/hostel/laundry'
  | '/hostel/duty'
  | '/hostel/study'
  | '/hostel/lockers'
  | '/hostel/inspections'
  | '/setup'
  | '/schools'
  | '/users'

export interface NavItem {
  to: NavPath
  label: string
  description: string
  icon: LucideIcon
  shortcut?: ShortcutId
  permission?: string
  under?: NavPath
  sidebarLabel?: string
}

export interface NavGroup {
  label: string
  items: NavItem[]
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      {
        to: '/',
        label: 'Dashboard',
        description: 'School at a glance',
        icon: LayoutDashboard,
        shortcut: 'nav.dashboard',
      },
    ],
  },
  // {
  //   label: 'App previews',
  //   items: [
  //     {
  //       to: '/parent-preview',
  //       label: 'Parent app',
  //       description:
  //         'What a parent sees for their child: attendance, bus, results, fees, diary, meetings, chat and news',
  //       icon: Smartphone,
  //       shortcut: 'nav.parentPreview',
  //       permission: 'students.view',
  //     },
  //     {
  //       to: '/teacher-preview',
  //       label: 'Teacher app',
  //       description:
  //         'What a teacher sees: today’s periods, classes, diary posts, parent meetings, chat and news',
  //       icon: TabletSmartphone,
  //       shortcut: 'nav.teacherPreview',
  //       permission: 'staff.view',
  //     },
  //   ],
  // },
  {
    label: 'Office',
    items: [
      {
        to: '/office/dashboard',
        label: 'Office dashboard',
        description: 'Today in your wings: attendance, fees, approvals waiting, exams and alerts',
        icon: LayoutDashboard,
        shortcut: 'nav.officeDashboard',
        permission: 'office.view',
      },
      {
        to: '/office',
        label: 'Classes & students',
        description: 'Wing, class and section drill-down with every student’s full history',
        icon: Shapes,
        shortcut: 'nav.office',
        permission: 'office.view',
      },
      {
        to: '/office/monitor',
        label: 'AO monitor',
        description: 'Pending approvals, fees and attendance for every AO',
        icon: Gauge,
        shortcut: 'nav.aoMonitor',
        permission: 'office.monitor',
      },
      {
        to: '/office/wings',
        label: 'Wings & AOs',
        description: 'School wings and the AO who looks after each one',
        icon: Network,
        shortcut: 'nav.wings',
        permission: 'office.view',
      },
    ],
  },
  {
    label: 'People',
    items: [
      {
        to: '/students',
        label: 'Students',
        description: 'Profiles, classes and roll numbers',
        icon: GraduationCap,
        shortcut: 'nav.students',
        permission: 'students.view',
      },
      {
        to: '/admissions',
        label: 'Admissions',
        description: 'Applications and enrolment',
        icon: ClipboardList,
        shortcut: 'nav.admissions',
        permission: 'students.view',
      },
      {
        to: '/alumni',
        label: 'Alumni',
        description: 'Former students, their batches, careers and contact details',
        icon: BookUser,
        shortcut: 'nav.alumni',
        permission: 'alumni.view',
      },
      // {
      //   to: '/guardians',
      //   label: 'Parents',
      //   description: 'Parents and guardians with their children',
      //   icon: HeartHandshake,
      //   shortcut: 'nav.guardians',
      //   permission: 'students.view',
      // },
      {
        to: '/staff',
        label: 'Staff',
        description: 'Teachers and staff with load, documents and bank details',
        icon: UsersRound,
        shortcut: 'nav.staff',
        permission: 'staff.view',
      },
      {
        to: '/staff/assignments',
        label: 'Teacher assignments',
        description: 'Who teaches each subject in each section',
        icon: Grid3x3,
        shortcut: 'nav.assignments',
        permission: 'staff.view',
      },
      {
        to: '/staff/appraisals',
        label: 'Performance & Appraisals',
        description:
          'Appraisal groups with their own KRAs, cycles with self, HOD and Principal review, and appeals',
        icon: Award,
        shortcut: 'nav.appraisals',
        permission: 'appraisals.view',
      },
      {
        to: '/crew',
        label: 'Drivers & attendants',
        description: 'Bus crew, licence expiry and clearance for duty',
        icon: IdCard,
        shortcut: 'nav.crew',
        permission: 'fleet.view',
      },
    ],
  },
  {
    label: 'Academics',
    items: [
      {
        to: '/attendance',
        label: 'Attendance',
        description: 'Daily attendance, staff check-ins and leave requests',
        icon: CalendarCheck,
        permission: 'attendance.view',
      },
      {
        to: '/timetable',
        label: 'Timetable',
        description: 'Weekly timetables, teacher workload and the bell schedule',
        icon: CalendarRange,
        shortcut: 'nav.timetable',
        permission: 'timetable.view',
      },
      {
        to: '/substitutes',
        label: 'Proxy',
        description: 'Cover for absent teachers, period by period',
        icon: Repeat,
        shortcut: 'nav.substitutes',
        permission: 'timetable.view',
      },
      {
        to: '/exams',
        label: 'Exams',
        description: 'Exams, student marks, ranked results and top rank holders',
        icon: ClipboardCheck,
        shortcut: 'nav.exams',
        permission: 'exams.view',
      },
      {
        to: '/quizzes',
        label: 'Online Quizzes',
        description: 'Online quizzes, teacher submissions, approvals, exam windows and analytics',
        icon: FileQuestion,
        shortcut: 'nav.quizzes',
        permission: 'exams.view',
      },
      {
        to: '/class-performance',
        label: 'Class performance',
        description:
          'Class-wise average, pass, fail and attendance, students below average and special classes',
        icon: ChartColumnBig,
        shortcut: 'nav.performance',
        permission: 'exams.view',
      },
      {
        to: '/teacher-feedback',
        label: 'Teacher feedback',
        description:
          'Parent ratings of teachers, teacher ranking, teacher-wise results by class and subject, and feedback on students',
        icon: Star,
        shortcut: 'nav.feedback',
        permission: 'feedback.view',
      },
      {
        to: '/library',
        label: 'Library',
        description:
          'Books and barcodes, issue and return desk, overdue follow-ups, fines and library attendance',
        icon: Library,
        shortcut: 'nav.library',
        permission: 'library.view',
      },
      {
        to: '/activities',
        label: 'Sports & activities',
        description: 'Students ranked by sports, competitions and activities, not only marks',
        icon: Trophy,
        shortcut: 'nav.activities',
        permission: 'students.view',
      },
    ],
  },
  {
    label: 'Finance',
    items: [
      {
        to: '/payroll',
        label: 'Payroll',
        description: 'Salaries, monthly payroll runs and payslips',
        icon: Wallet,
        shortcut: 'nav.payroll',
        permission: 'payroll.view',
      },
      {
        to: '/fees',
        label: 'Fees',
        description: 'Fee plans, invoices, payments, receipts and dues',
        icon: IndianRupee,
        shortcut: 'nav.fees',
        permission: 'fees.view',
      },
      {
        to: '/accounts',
        label: 'Accounts',
        description: 'School expenses, other income and income vs expense reports',
        icon: Landmark,
        shortcut: 'nav.accounts',
        permission: 'accounts.view',
      },
    ],
  },
  {
    label: 'Communication',
    items: [
      {
        to: '/notifications',
        label: 'Notifications',
        description: 'Outbox and delivery status',
        icon: BellRing,
        shortcut: 'nav.notifications',
        permission: 'notifications.view',
      },
      {
        to: '/meetings',
        label: 'Meetings',
        description: 'Teacher and parent video meetings, who booked whom and the call log',
        icon: Video,
        shortcut: 'nav.meetings',
        permission: 'meetings.view',
      },
      {
        to: '/diary',
        label: 'Homework',
        description: 'Homework, remarks, feedback and notes teachers send to parents',
        icon: BookOpenCheck,
        shortcut: 'nav.diary',
        permission: 'diary.view',
      },
      {
        to: '/emergency',
        label: 'Emergency broadcast',
        description:
          'Urgent message to all parents, staff or chosen classes by app, push and SMS, with read and acknowledged',
        icon: Siren,
        shortcut: 'nav.emergency',
        permission: 'emergency.view',
      },
      {
        to: '/surveys',
        label: 'Surveys & forms',
        description: 'Feedback forms and surveys for parents and staff, answered in the apps',
        icon: ClipboardList,
        shortcut: 'nav.surveys',
        permission: 'surveys.view',
      },
      {
        to: '/gate',
        label: 'Gate & visitors',
        description:
          'Student early release passes, emergency pickups, visitor management and campus security log',
        icon: DoorOpen,
        shortcut: 'nav.gate',
        permission: 'gate.view',
      },
      {
        to: '/announcements',
        label: 'Announcements',
        description: 'Notices to parents, staff or classes, and who read them',
        icon: Megaphone,
        shortcut: 'nav.announcements',
        permission: 'announcements.view',
      },
      {
        to: '/events',
        label: 'Events',
        description: 'School events on the parent calendar, with replies for each child',
        icon: CalendarCheck,
        shortcut: 'nav.events',
        permission: 'events.view',
      },
      {
        to: '/grievances',
        label: 'Grievances',
        description: 'Complaints, investigation notes, and SLA tracking for parents and staff',
        icon: Scale,
        shortcut: 'nav.grievances',
        permission: 'notifications.view',
      },
      {
        to: '/chat',
        label: 'Chat audit',
        description: 'Teacher and parent conversations and reported messages',
        icon: MessagesSquare,
        shortcut: 'nav.chat',
        permission: 'chat.audit',
      },
      {
        to: '/app-banners',
        label: 'App banners',
        description: 'Image banners for the Staff and Parent app home screens',
        icon: GalleryHorizontal,
        shortcut: 'nav.appBanners',
        permission: 'notifications.view',
      },
    ],
  },
  {
    label: 'Gallery',
    items: [
      {
        to: '/gallery',
        label: 'Gallery',
        description: 'Photo and video albums for the App Media Gallery and every class and section',
        icon: Images,
        shortcut: 'nav.gallery',
        permission: 'gallery.view',
      },
      {
        to: '/gallery/trash',
        label: 'Gallery trash',
        description: 'Deleted albums, photos and videos you can restore before they go for good',
        icon: Trash2,
        shortcut: 'nav.galleryTrash',
        permission: 'gallery.manage',
      },
      {
        to: '/gallery/cleanup',
        label: 'Gallery cleanup',
        description: 'Automatic media cleanup: last and next run, history and failures',
        icon: Sparkles,
        shortcut: 'nav.galleryCleanup',
        permission: 'gallery.view',
      },
      {
        to: '/gallery/reports',
        label: 'Gallery reports',
        description: 'Usage, uploads, storage, deletions and cleanup reports with export',
        icon: BarChart3,
        shortcut: 'nav.galleryReports',
        permission: 'gallery.view',
      },
      {
        to: '/gallery/audit',
        label: 'Gallery audit log',
        description: 'Every upload, edit, deletion, restore and setting change',
        icon: ScrollText,
        shortcut: 'nav.galleryAudit',
        permission: 'gallery.audit',
      },
      {
        to: '/gallery/settings',
        label: 'Gallery settings',
        description: 'Switches, upload limits, storage, retention, categories and holds',
        icon: Settings2,
        shortcut: 'nav.gallerySettings',
        permission: 'gallery.view',
      },
    ],
  },
  {
    label: 'Hostel',
    items: [
      {
        to: '/hostel',
        label: 'Hostel dashboard',
        sidebarLabel: 'Hostel',
        description: 'Beds, residents, roll call, leave, complaints and fees at a glance',
        icon: BedDouble,
        shortcut: 'nav.hostel',
        permission: 'hostel.view',
      },
      {
        to: '/hostel/residents',
        under: '/hostel',
        label: 'Residents',
        description: 'Applications, admission, bed allocation, transfers and checkout',
        icon: UsersRound,
        shortcut: 'nav.hostelResidents',
        permission: 'hostel.view',
      },
      {
        to: '/hostel/rooms',
        under: '/hostel',
        label: 'Rooms & beds',
        description: 'Every room and bed, who sleeps where and what is vacant',
        icon: DoorClosed,
        shortcut: 'nav.hostelRooms',
        permission: 'hostel.view',
      },
      {
        to: '/hostel/roll-call',
        under: '/hostel',
        label: 'Hostel roll call',
        description: 'Morning, evening and night roll call with absent alerts to parents',
        icon: ListChecks,
        shortcut: 'nav.hostelRollCall',
        permission: 'hostel.view',
      },
      {
        to: '/hostel/leaves',
        under: '/hostel',
        label: 'Leave & passes',
        description: 'Home leave and outings, parent consent, hostel gate out and in, late returns',
        icon: LogOut,
        shortcut: 'nav.hostelLeaves',
        permission: 'hostel.view',
      },
      {
        to: '/hostel/visitors',
        under: '/hostel',
        label: 'Hostel visitors',
        description: 'Visitor log, who is inside now and the blocked list',
        icon: DoorOpen,
        shortcut: 'nav.hostelVisitors',
        permission: 'hostel.view',
      },
      {
        to: '/hostel/fees',
        under: '/hostel',
        label: 'Hostel fees',
        description: 'Fee instalments, billing, dues and caution deposits',
        icon: IndianRupee,
        shortcut: 'nav.hostelFees',
        permission: 'hostel.view',
      },
      {
        to: '/hostel/discipline',
        under: '/hostel',
        label: 'Hostel discipline',
        description: 'Conduct cases, actions, fines and strikes',
        icon: Gavel,
        shortcut: 'nav.hostelDiscipline',
        permission: 'hostel.view',
      },
      {
        to: '/hostel/complaints',
        under: '/hostel',
        label: 'Complaints & repairs',
        description: 'Resident complaints with parent rating and maintenance tickets',
        icon: Wrench,
        shortcut: 'nav.hostelComplaints',
        permission: 'hostel.view',
      },
      {
        to: '/hostel/safety',
        under: '/hostel',
        label: 'Hostel safety',
        description:
          'Emergency alerts and drills with live headcount, and parents who agreed to the rules',
        icon: Siren,
        shortcut: 'nav.hostelSafety',
        permission: 'hostel.view',
      },
      {
        to: '/hostel/reports',
        under: '/hostel',
        label: 'Hostel reports',
        description:
          'Occupancy, attendance, leave, fees, discipline, complaints, mess and health reports',
        icon: BarChart3,
        shortcut: 'nav.hostelReports',
        permission: 'hostel.reports',
      },
      {
        to: '/hostel/setup',
        under: '/hostel',
        label: 'Hostel setup',
        description: 'Hostels, blocks, floors, room types, timings and optional modules',
        icon: Settings2,
        shortcut: 'nav.hostelSetup',
        permission: 'hostel.view',
      },
      {
        to: '/hostel/audit',
        under: '/hostel',
        label: 'Hostel audit log',
        description: 'Who admitted, moved, billed or checked out whom',
        icon: ScrollText,
        shortcut: 'nav.hostelAudit',
        permission: 'hostel.view',
      },
    ],
  },
  {
    label: 'Hostel life',
    items: [
      {
        to: '/hostel/mess',
        label: 'Mess',
        sidebarLabel: 'Hostel life',
        description: 'Weekly menu, meal headcount by diet, meal attendance, skips and feedback',
        icon: UtensilsCrossed,
        shortcut: 'nav.hostelMess',
        permission: 'hostel.view',
      },
      {
        to: '/hostel/health',
        under: '/hostel/mess',
        label: 'Health & sick bay',
        description: 'Health log, students in the sick bay and medication rounds',
        icon: HeartPulse,
        shortcut: 'nav.hostelHealth',
        permission: 'hostel.view',
      },
      {
        to: '/hostel/study',
        under: '/hostel/mess',
        label: 'Study hours',
        description: 'Study schedules, study attendance, study halls and seats',
        icon: BookOpen,
        shortcut: 'nav.hostelStudy',
        permission: 'hostel.view',
      },
      {
        to: '/hostel/duty',
        under: '/hostel/mess',
        label: 'Staff duty',
        description: 'Hostel staff shifts, duty roster, check-in, swaps and night rounds',
        icon: CalendarClock,
        shortcut: 'nav.hostelDuty',
        permission: 'hostel.view',
      },
      {
        to: '/hostel/lockers',
        under: '/hostel/mess',
        label: 'Lockers',
        description: 'Student lockers, keys and returns',
        icon: Lock,
        shortcut: 'nav.hostelLockers',
        permission: 'hostel.view',
      },
      {
        to: '/hostel/inspections',
        under: '/hostel/mess',
        label: 'Inspections & assets',
        description: 'Room inspections, rooms due for a check and room furniture',
        icon: ClipboardCheck,
        shortcut: 'nav.hostelInspections',
        permission: 'hostel.view',
      },
      {
        to: '/hostel/laundry',
        under: '/hostel/mess',
        label: 'Laundry',
        description: 'Laundry batches, returns and missing clothes',
        icon: Shirt,
        shortcut: 'nav.hostelLaundry',
        permission: 'hostel.view',
      },
    ],
  },
  {
    label: 'Fleet',
    items: [
      {
        to: '/fleet',
        label: 'Bus tracking',
        description: 'Where every bus is and whether it is moving',
        icon: Truck,
        shortcut: 'nav.fleet',
        permission: 'fleet.view',
      },
      {
        to: '/fleet/alerts',
        label: 'Alerts',
        description: 'SOS from drivers and safety alerts from the buses',
        icon: Siren,
        shortcut: 'nav.alerts',
        permission: 'fleet.view',
      },
      {
        to: '/fleet/history',
        label: 'Trip history',
        description: 'Past trips by date, route and bus, with a replay of each one',
        icon: History,
        shortcut: 'nav.tripHistory',
        permission: 'fleet.view',
      },
      {
        to: '/fleet/maintenance',
        label: 'Maintenance',
        description: 'Repair tickets from engine faults and the fuel log',
        icon: Wrench,
        shortcut: 'nav.maintenance',
        permission: 'fleet.view',
      },
      {
        to: '/transport',
        label: 'Buses and routes',
        description: 'Buses, drivers, routes, stops and students on each bus',
        icon: Route,
        shortcut: 'nav.transport',
        permission: 'fleet.view',
      },
      {
        to: '/transport/operations',
        label: 'Transport operations',
        description: 'Today’s board: every pickup and drop, delays, boarding and exceptions',
        icon: BusFront,
        shortcut: 'nav.transportOps',
        permission: 'fleet.view',
      },
      {
        to: '/transport/driver-attendance',
        label: 'Driver attendance',
        description: 'Driver check-in with selfie, late minutes, attendant and check-out',
        icon: UserRoundCheck,
        shortcut: 'nav.driverAttendance',
        permission: 'fleet.view',
      },
      {
        to: '/transport/bus-attendance',
        label: 'Bus attendance',
        description: 'Morning and evening boarding per student, hand-over and class mismatches',
        icon: ClipboardClock,
        shortcut: 'nav.busAttendance',
        permission: 'fleet.view',
      },
      {
        to: '/transport/incidents',
        label: 'Incidents',
        description: 'Breakdowns, accidents and injuries reported by drivers',
        icon: ShieldAlert,
        shortcut: 'nav.incidents',
        permission: 'fleet.view',
      },
    ],
  },
  {
    label: 'Canteen',
    items: [
      {
        to: '/canteen',
        label: 'Canteen dashboard',
        sidebarLabel: 'Canteen',
        description: 'Orders, revenue, tokens, wallets, stock, waste and complaints at a glance',
        icon: Soup,
        shortcut: 'nav.canteen',
        permission: 'canteen.view',
      },
      {
        to: '/canteen/orders',
        under: '/canteen',
        label: 'Canteen orders',
        description: 'Take orders, issue tokens, bill and refund',
        icon: ReceiptText,
        shortcut: 'nav.canteenOrders',
        permission: 'canteen.view',
      },
      {
        to: '/canteen/menu',
        under: '/canteen',
        label: 'Menu & daily menu',
        description: 'Categories, food items, meals and combos, and the daily menu',
        icon: UtensilsCrossed,
        shortcut: 'nav.canteenMenu',
        permission: 'canteen.view',
      },
      {
        to: '/canteen/diners',
        under: '/canteen',
        label: 'Meal cards',
        description: 'Students and staff who eat at the canteen, and their meal cards',
        icon: CreditCard,
        shortcut: 'nav.canteenDiners',
        permission: 'canteen.view',
      },
      {
        to: '/canteen/wallet',
        under: '/canteen',
        label: 'Canteen wallets',
        description: 'Advance payments, top-ups, refunds and low balances',
        icon: Wallet,
        shortcut: 'nav.canteenWallet',
        permission: 'canteen.wallet',
      },
      {
        to: '/canteen/kitchen',
        under: '/canteen',
        label: 'Kitchen & tables',
        description: 'Preparation queue, batches, tables and seating',
        icon: ChefHat,
        shortcut: 'nav.canteenKitchen',
        permission: 'canteen.view',
      },
      {
        to: '/canteen/stock',
        under: '/canteen',
        label: 'Canteen stock',
        description: 'Ingredients, suppliers, purchase orders and food waste',
        icon: ShoppingBasket,
        shortcut: 'nav.canteenStock',
        permission: 'canteen.view',
      },
      {
        to: '/canteen/staff',
        under: '/canteen',
        label: 'Canteen staff',
        description: 'Canteen staff and their daily attendance',
        icon: Users,
        shortcut: 'nav.canteenStaff',
        permission: 'canteen.view',
      },
      {
        to: '/canteen/feedback',
        under: '/canteen',
        label: 'Canteen feedback',
        description: 'Feedback and complaints with resolution',
        icon: MessageSquareWarning,
        shortcut: 'nav.canteenFeedback',
        permission: 'canteen.view',
      },
      {
        to: '/canteen/reports',
        under: '/canteen',
        label: 'Canteen reports',
        description: 'Sales, items, wallet, stock, waste, staff and profit reports',
        icon: ChartColumnBig,
        shortcut: 'nav.canteenReports',
        permission: 'canteen.reports',
      },
      {
        to: '/canteen/setup',
        under: '/canteen',
        label: 'Canteen setup',
        description: 'Opening hours, tax, tokens, wallet rules and counters',
        icon: Settings2,
        shortcut: 'nav.canteenSetup',
        permission: 'canteen.manage',
      },
    ],
  },
  {
    label: 'Settings',
    items: [
      {
        to: '/inventory',
        label: 'Inventory',
        description:
          'Assets with tags, allocations, transfers, repairs, store stock, requisitions, audits and disposals',
        icon: Boxes,
        shortcut: 'nav.inventory',
        permission: 'inventory.view',
      },
      {
        to: '/setup',
        label: 'School setup',
        description: 'Profile, years, classes, subjects, holidays',
        icon: School,
        shortcut: 'nav.setup',
        permission: 'schools.view',
      },
      {
        to: '/schools',
        label: 'Schools',
        description: 'Every school on the platform',
        icon: Building2,
        shortcut: 'nav.schools',
        permission: 'platform.schools',
      },
      {
        to: '/users',
        label: 'Users & access',
        description: 'Logins, roles and access',
        icon: ShieldCheck,
        shortcut: 'nav.users',
        permission: 'users.view',
      },
    ],
  },
]

export const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((group) => group.items)

const isPlayback = (pathname: string) =>
  pathname.startsWith('/fleet/trips/') && pathname.endsWith('/playback')

const matches = (pathname: string, to: string) =>
  to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`)

export function sidebarActive(pathname: string): NavPath {
  const { item } = currentNav(pathname)
  return item.under ?? item.to
}

export function currentNav(pathname: string): { group: string; item: NavItem } {
  const target: string = isPlayback(pathname) ? '/fleet/history' : pathname
  let best: { group: string; item: NavItem } | null = null
  for (const group of NAV_GROUPS) {
    for (const item of group.items) {
      if (matches(target, item.to) && (!best || item.to.length > best.item.to.length)) {
        best = { group: group.label, item }
      }
    }
  }
  return best ?? { group: NAV_GROUPS[0].label, item: NAV_GROUPS[0].items[0] }
}
