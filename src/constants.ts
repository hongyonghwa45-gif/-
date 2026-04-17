import { StatKey } from './types';

export interface StatCategory {
  label: string;
  key: StatKey;
  group: 'attack' | 'serve' | 'dig' | 'receive' | 'misc' | 'blocking' | 'set';
  color: string;
  isPoint?: boolean;
  isError?: boolean;
  icon?: string;
}

export const STAT_CATEGORIES: StatCategory[] = [
  // Attack (Blue/Red)
  { label: '유효공격', key: 'attackRebound', group: 'attack', color: 'bg-blue-400', icon: 'RotateCcw' },
  { label: '공격 득점', key: 'attackKill', group: 'attack', color: 'bg-blue-600', isPoint: true, icon: 'Sword' },
  { label: '공격 범실', key: 'attackError', group: 'attack', color: 'bg-red-600', isError: true, icon: 'X' },
  
  // Serve (Blue/Red)
  { label: '서브 성공', key: 'serveSuccess', group: 'serve', color: 'bg-blue-400', icon: 'Check' },
  { label: '서브 득점', key: 'serveAce', group: 'serve', color: 'bg-blue-600', isPoint: true, icon: 'Zap' },
  { label: '서브 범실', key: 'serveError', group: 'serve', color: 'bg-red-600', isError: true, icon: 'X' },

  // Blocking (Cyan/Green)
  { label: '블로킹 득점', key: 'blockKill', group: 'blocking', color: 'bg-cyan-600', isPoint: true, icon: 'ShieldCheck' },
  { label: '블로킹 바운드', key: 'blockSuccess', group: 'blocking', color: 'bg-green-500', icon: 'Shield' },
  
  // Set (Blue/Red)
  { label: '토스 성공', key: 'setAssist', group: 'set', color: 'bg-blue-400', icon: 'ChevronUp' },
  { label: '토스 범실', key: 'setError', group: 'set', color: 'bg-red-600', isError: true, icon: 'X' },

  // Dig (Green)
  { label: '디그', key: 'digSuccess', group: 'dig', color: 'bg-green-600', icon: 'Activity' },
  { label: '디그 실패', key: 'digFail', group: 'dig', color: 'bg-red-500', isError: true, icon: 'X' },

  // Receive (Green/Red)
  { label: '리시브 정확', key: 'receiveExcellent', group: 'receive', color: 'bg-green-500', icon: 'CheckCircle2' },
  { label: '리시브 성공', key: 'receiveSuccess', group: 'receive', color: 'bg-green-400', icon: 'Check' },
  { label: '리시브 범실', key: 'receiveFail', group: 'receive', color: 'bg-red-600', isError: true, icon: 'X' },
  
  // Misc (Red)
  { label: '네트 터치 범실', key: 'netError', group: 'misc', color: 'bg-red-700', isError: true, icon: 'Lock' },
  { label: '라인 아웃', key: 'lineOut', group: 'misc', color: 'bg-red-700', isError: true, icon: 'ArrowRight' },
  { label: '기타 범실', key: 'otherError', group: 'misc', color: 'bg-red-800', isError: true, icon: 'AlertCircle' },
  { label: '클러치 득점', key: 'clutchPoints', group: 'attack', color: 'bg-orange-500', isPoint: true, icon: 'Flame' },
];

export const LINE_LABELS = {
  1: '전위 (1명)',
  5: '중위 (5명)',
  3: '후위 (3명)',
};
