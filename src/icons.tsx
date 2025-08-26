import React from 'react';
import type { IconProps } from 'phosphor-react';
import {
  Calendar as PCalendar,
  User as PUser,
  SignOut as PSignOut,
  ChartBar as PChartBar,
  GraduationCap as PGraduationCap,
  CreditCard as PCreditCard,
  BookOpen as PBookOpen,
  Book as PBook,
  ArrowCounterClockwise as PArrowCounterClockwise,
  Question as PQuestion,
  ChatText as PChatText,
  FileText as PFileText,
  ArrowSquareOut as PArrowSquareOut,
  CheckSquare as PCheckSquare,
  Clock as PClock,
  CaretDown as PCaretDown,
  CaretUp as PCaretUp,
  CaretRight as PCaretRight,
  CaretLeft as PCaretLeft,
  Plus as PPlus,
  X as PX,
  Gear as PGear,
  Lock as PLock,
  MagnifyingGlass as PMagnifyingGlass,
  Moon as PMoon,
  Sun as PSun,
  Paperclip as PPaperclip,
  PaperPlaneRight as PPaperPlaneRight,
  Play as PPlay,
  Users as PUsers,
  List as PList,
  Lightning as PLightning,
  Notebook as PNotebook,
  FilePlus as PFilePlus,
  Info as PInfo,
} from 'phosphor-react';

// Helper to enforce a consistent premium look
const premium = (Icon: React.ComponentType<IconProps>) =>
  function PremiumIcon(props: IconProps) {
    return <Icon weight={props.weight ?? 'duotone'} {...props} />;
  };

// Direct mappings
export const Calendar = premium(PCalendar);
export const User = premium(PUser);
export const LogOut = premium(PSignOut);
export const BarChart3 = premium(PChartBar);
// Not available in this phosphor version; alias to FileText for backward compatibility
export const FileQuestion = premium(PFileText);
export const GraduationCap = premium(PGraduationCap);
export const CreditCard = premium(PCreditCard);
export const BookOpen = premium(PBookOpen);
export const Book = premium(PBook);
export const RotateCcw = premium(PArrowCounterClockwise);
export const HelpCircle = premium(PQuestion);
export const MessageSquare = premium(PChatText);
export const FileText = premium(PFileText);
export const ExternalLink = premium(PArrowSquareOut);
export const CheckSquare = premium(PCheckSquare);
export const Clock = premium(PClock);
export const ChevronDown = premium(PCaretDown);
export const ChevronUp = premium(PCaretUp);
export const ChevronRight = premium(PCaretRight);
export const ChevronLeft = premium(PCaretLeft);
export const Plus = premium(PPlus);
export const X = premium(PX);
export const Settings = premium(PGear);
export const Lock = premium(PLock);
export const Search = premium(PMagnifyingGlass);
export const Moon = premium(PMoon);
export const Sun = premium(PSun);
export const Paperclip = premium(PPaperclip);
export const Send = premium(PPaperPlaneRight);
export const Play = premium(PPlay);
export const Users = premium(PUsers);
export const Menu = premium(PList);
export const Lightning = premium(PLightning);
export const Notebook = premium(PNotebook);
export const FilePlus = premium(PFilePlus);
export const Info = premium(PInfo);


// Custom circular arrow icons
export const CircularArrowLeft = (props: IconProps) => (
  <div className="w-6 h-6 rounded-full bg-white border border-slate-200 flex items-center justify-center shadow-sm">
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M15 18L9 12L15 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  </div>
);

export const CircularArrowRight = (props: IconProps) => (
  <div className="w-6 h-6 rounded-full bg-white border border-slate-200 flex items-center justify-center shadow-sm">
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M9 18L15 12L9 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  </div>
);

export type { IconProps } from 'phosphor-react';

