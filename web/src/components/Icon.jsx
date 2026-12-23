import { Search, ArrowLeftRight, ChartColumn, CloudCog, Cpu, Eraser, FlaskConical, Globe, Info, MessageSquareText, MessageSquarePlus, Network, RotateCcw, SendHorizontal, SlidersHorizontal, Smartphone, WandSparkles, ChartBarDecreasing, GitCompareArrows, MessageCircleOff, Minus, Target, BrainCircuit, Cloud, CodeXml, Database, Eye, EyeOff, Lock, SquareTerminal, ArrowRight, ArrowUpRight, Bell, BriefcaseBusiness, Building2, Check, ChevronDown, ChevronLeft, ChevronRight, ChartNoAxesColumn, Compass, Flag,
  GraduationCap, House, Layers, LogOut, Map, Menu, Moon, NotebookText, Radar, ScanLine, Settings, ShieldCheck, Sparkle, Sparkles, Sun, User, X } from "lucide-react";

const ICONS = {
  home: House, radar: Radar, scan: ScanLine, map: Map, journal: NotebookText, admin: ShieldCheck, faculty: GraduationCap, user: User,
  sun: Sun, moon: Moon, check: Check, close: X, back: ChevronLeft, next: ChevronRight, down: ChevronDown, compass: Compass,
  chart: ChartNoAxesColumn, spark: Sparkles, flag: Flag, bell: Bell, menu: Menu, leave: LogOut, settings: Settings,
  offers: BriefcaseBusiness, layers: Layers, companies: Building2, go: ArrowRight, open: ArrowUpRight, star: Sparkle,
  search: Search, chat: MessageSquareText, fresh: MessageSquarePlus, erase: Eraser, send: SendHorizontal, retry: RotateCcw, form: SlidersHorizontal, info: Info, swap: ArrowLeftRight, magic: WandSparkles,
  analyst: ChartColumn, scientist: FlaskConical, phone: Smartphone, devops: CloudCog, network: Network, chip: Cpu, web: Globe,
  target: Target, gaps: ChartBarDecreasing, compare: GitCompareArrows, less: Minus, mute: MessageCircleOff,
  lock: Lock, visible: Eye, hidden: EyeOff, code: CodeXml, database: Database, brain: BrainCircuit, cloud: Cloud, terminal: SquareTerminal,
};

export default function Icon({ name }) {
  const Drawing = ICONS[name];
  return <Drawing className="icon" aria-hidden="true" />;
}
