import { createElement } from "react";
import {
  BookOpen,
  Eye,
  FileSearch,
  FileSpreadsheet,
  FlaskConical,
  FolderTree,
  Gauge,
  History,
  Key,
  Layers,
  LayoutDashboard,
  List,
  ListChecks,
  Network,
  Pencil,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react";

const iconMap: Record<string, LucideIcon> = {
  gauge: Gauge,
  users: Users,
  list: List,
  "list-checks": ListChecks,
  eye: Eye,
  plus: Plus,
  pencil: Pencil,
  "trash-2": Trash2,
  history: History,
  search: Search,
  "file-spreadsheet": FileSpreadsheet,
  "file-search": FileSearch,
  "flask-conical": FlaskConical,
  network: Network,
  "shield-check": ShieldCheck,
  key: Key,
  layers: Layers,
  settings: Settings,
  "book-open": BookOpen,
  "user-cog": UserCog,
  "folder-tree": FolderTree,
  "layout-dashboard": LayoutDashboard,
};

export function iconFor(icon?: string | null): LucideIcon {
  if (!icon) return LayoutDashboard;
  return iconMap[icon.trim().toLowerCase()] ?? LayoutDashboard;
}

export function MenuIcon({ name, className }: { name?: string | null; className?: string }) {
  return createElement(iconFor(name), { className, "aria-hidden": true });
}
