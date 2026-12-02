import type { LucideIcon } from "lucide-react";
import {
  Activity,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  FolderOpen,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Users,
} from "lucide-react";

export type NavSubItem = {
  name: string;
  href: string;
  icon: LucideIcon;
  keywords?: string;
};

export type NavItem = {
  name: string;
  href?: string;
  icon: LucideIcon;
  keywords?: string;
  submenu?: NavSubItem[];
};

export type NavGroup = {
  header: string;
  items: NavItem[];
};

export const ADMIN_NAV_GROUPS: NavGroup[] = [
  {
    header: "BERANDA",
    items: [
      {
        name: "Dashboard",
        href: "/admin/dashboard",
        icon: LayoutDashboard,
        keywords: "beranda ringkasan statistik status ujian",
      },
    ],
  },
  {
    header: "PERSIAPAN",
    items: [
      {
        name: "Siswa & Kelas",
        href: "/admin/siswa",
        icon: Users,
        keywords: "peserta daftar manual impor csv kelas jurusan",
      },
      {
        name: "Bank Soal",
        href: "/admin/bank-soal",
        icon: FolderOpen,
        keywords: "koleksi soal word docx mapel kategori topik",
      },
    ],
  },
  {
    header: "PELAKSANAAN",
    items: [
      {
        name: "Ujian",
        href: "/admin/ujian",
        icon: BookOpen,
        keywords: "jadwal soal pg isian durasi acak aktifkan",
      },
      {
        name: "Monitor Live",
        href: "/admin/monitor",
        icon: Activity,
        keywords: "pantau live pengawas peserta aktif pelanggaran lepas kunci perangkat",
      },
      {
        name: "Keamanan Ujian",
        href: "/admin/keamanan",
        icon: ShieldCheck,
        keywords: "anti cheat pengawasan fullscreen copy paste pindah tab",
      },
    ],
  },
  {
    header: "HASIL UJIAN",
    items: [
      {
        name: "Koreksi Isian",
        href: "/admin/koreksi",
        icon: ClipboardCheck,
        keywords: "nilai uraian esai koreksi manual",
      },
      {
        name: "Rekap & Nilai",
        href: "/admin/rekap",
        icon: BarChart3,
        keywords: "nilai pelanggaran ekspor hasil lembar kerja pdf cetak",
      },
    ],
  },
  {
    header: "SISTEM",
    items: [
      {
        name: "Pengaturan Akun",
        href: "/admin/akun",
        icon: Settings,
        keywords: "username password admin profil",
      },
    ],
  },
];

export type QuickSearchEntry = {
  group: string;
  title: string;
  subtitle: string;
  href: string;
  icon: LucideIcon;
  keywords: string;
};

export const QUICK_SEARCH_ITEMS: QuickSearchEntry[] = ADMIN_NAV_GROUPS.flatMap((g) =>
  g.items.flatMap((item) => {
    if (item.submenu) {
      return item.submenu.map((sub) => ({
        group: item.name,
        title: sub.name,
        subtitle: sub.href,
        href: sub.href,
        icon: sub.icon,
        keywords: `${g.header} ${item.name} ${sub.name} ${sub.keywords || ""}`.toLowerCase(),
      }));
    }
    if (!item.href) return [];
    return [
      {
        group: g.header,
        title: item.name,
        subtitle: item.href,
        href: item.href,
        icon: item.icon,
        keywords: `${g.header} ${item.name} ${item.keywords || ""}`.toLowerCase(),
      },
    ];
  })
);
