/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Radar, 
  RadarChart, 
  PolarGrid, 
  PolarAngleAxis, 
  PolarRadiusAxis, 
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip
} from 'recharts';
import { 
  Trophy, 
  Users, 
  BarChart3, 
  Plus, 
  Minus,
  ChevronRight, 
  ChevronLeft, 
  ChevronUp,
  ChevronDown,
  RotateCcw,
  Save,
  Trash2,
  Home,
  Zap,
  Pencil,
  Check,
  Shield,
  Activity,
  User,
  LogOut,
  Settings,
  TrendingUp,
  TrendingDown,
  Copy,
  ShieldAlert,
  ArrowRight,
  LogIn,
  Globe,
  Lock,
  ArrowLeft,
  MapPin,
  Calendar,
  X,
  Bell,
  Medal,
  UserCircle,
  ShieldCheck,
  Flame,
  Sword,
  Target,
  CheckCircle2,
  AlertCircle,
  Star,
} from 'lucide-react';
import { Player, Match, StatRecord, StatKey, Line, SubPosition, Tournament, SetScore, Formation, FormationPlayer, League, LeagueJoinRequest, LeagueMatch, Post, LeagueMatchRecord } from './types';
import { STAT_CATEGORIES, LINE_LABELS } from './constants';
import { db, auth, safeAddDoc, safeSetDoc, safeUpdateDoc, safeDeleteDoc, handleFirestoreError, OperationType, cleanUndefined } from './firebase';
import { Toaster, toast } from 'sonner';
import { 
  collection, 
  collectionGroup,
  addDoc, 
  setDoc, 
  updateDoc,
  deleteDoc,
  doc, 
  getDocs, 
  query, 
  where, 
  onSnapshot,
  getDocFromServer,
  Timestamp,
  getDoc,
  deleteField,
  DocumentReference,
  WithFieldValue,
  UpdateData,
  DocumentData
} from 'firebase/firestore';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class AppErrorBoundary extends React.Component<any, any> {
  constructor(props: any) {
    super(props);
    (this as any).state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }

  render() {
    const self = this as any;
    if (self.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0F1113] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#1A1C1E] border border-white/5 rounded-[2.5rem] p-8 text-center space-y-6">
            <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mx-auto">
              <ShieldAlert className="text-red-500" size={40} />
            </div>
            <h1 className="text-2xl font-black text-white">문제가 발생했습니다</h1>
            <p className="text-gray-400 text-sm leading-relaxed">
              애플리케이션 실행 중 예기치 않은 오류가 발생했습니다. 페이지를 새로고침하거나 잠시 후 다시 시도해주세요.
            </p>
            <div className="p-4 bg-black/20 rounded-2xl text-left overflow-auto max-h-40">
              <code className="text-xs text-red-400/80 font-mono">
                {self.state.error?.message || "알 수 없는 오류"}
              </code>
            </div>
            <button 
              onClick={() => window.location.reload()}
              className="w-full py-4 bg-white text-black font-black rounded-2xl hover:bg-gray-200 transition-all"
            >
              페이지 새로고침
            </button>
          </div>
        </div>
      );
    }

    return self.props.children;
  }
}
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged,
  User as FirebaseUser
} from 'firebase/auth';

import TournamentBracket from './components/TournamentBracket';

// --- Firestore Helpers moved to firebase.ts ---

// 9-Man Formation Mock Data
const INITIAL_PLAYERS: Player[] = [];

const VBTI_TYPES: Record<string, { title: string, desc: string }> = {
  "ESTP": { title: "활동가", desc: "거침없는 공격과 서브로 코트의 분위기를 주도하는 야생마" },
  "ISFJ": { title: "권유가", desc: "범실 없는 리시브와 헌신적인 디그로 팀을 지키는 든든한 방패" },
  "ENTJ": { title: "지도자", desc: "압도적인 공격력과 블로킹으로 네트 위를 지배하는 사령관" },
  "INFP": { title: "중재자", desc: "예측 불가능한 변칙 플레이와 연결로 팀의 빈틈을 메우는 조커" },
  "ISTP": { title: "장인", desc: "정교한 기술과 냉철한 판단으로 결정적인 순간을 해결하는 해결사" },
  "ISFP": { title: "예술가", desc: "유연한 몸놀림과 감각적인 수비로 코트의 흐름을 조율하는 아티스트" },
  "INTP": { title: "아이디어", desc: "데이터 기반의 영리한 플레이로 상대의 허를 찌르는 전략가" },
  "INTJ": { title: "전략가", desc: "철저한 분석과 완벽한 위치 선정으로 경기를 설계하는 설계자" },
  "ESTJ": { title: "관리자", desc: "강력한 리더십과 체계적인 수비 라인 구축으로 팀의 중심을 잡는 기둥" },
  "ESFJ": { title: "협력자", desc: "활기찬 에너지와 끈끈한 팀워크로 동료들의 사기를 북돋는 분위기 메이커" },
  "ENFJ": { title: "선도자", desc: "열정적인 플레이와 헌신적인 서포트로 팀을 승리로 이끄는 등대" },
  "ENFP": { title: "활동가", desc: "창의적인 공격과 지치지 않는 활동량으로 코트를 휘젓는 에너자이저" },
  "ISTJ": { title: "검사관", desc: "원칙에 충실한 기본기와 흔들림 없는 집중력으로 팀의 안정을 책임지는 수호자" },
  "ESFP": { title: "연예인", desc: "화려한 퍼포먼스와 폭발적인 득점력으로 관중을 사로잡는 코트의 스타" },
  "INFJ": { title: "예언자", desc: "상대의 공격 경로를 미리 읽고 차단하는 신비로운 통찰력의 소유자" },
  "ENTP": { title: "발명가", desc: "상식을 파괴하는 공격 루트와 과감한 서브로 변수를 창출하는 혁신가" }
};

const PROVINCES = ['서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종', '경기', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주'];

export default function App() {
  const [view, setView] = useState<'home' | 'match' | 'stats' | 'setup' | 'playerDetail' | 'mypage' | 'community' | 'league' | 'team-hub' | 'admin-tournament' | 'league-detail' | 'league-match-record'>('home');
  const [userTeams, setUserTeams] = useState<{id: string, name: string, code: string, ownerId: string, authorizedRecorders?: string[], members?: string[], memberNames?: any, gender?: string, region?: { province: string, cityDistrict: string }, status?: string}[]>([]);
  const [isDeleteTeamModalOpen, setIsDeleteTeamModalOpen] = useState(false);
  const [isTeamSettingsModalOpen, setIsTeamSettingsModalOpen] = useState(false);
  const [teamToManage, setTeamToManage] = useState<{id: string, name: string, ownerId: string} | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [teamName, setTeamName] = useState('우리팀');
  const [savedFormations, setSavedFormations] = useState<Formation[]>([]);
  const [newTeamGender, setNewTeamGender] = useState('mixed');
  const [newTeamProvince, setNewTeamProvince] = useState('');
  const [newTeamCity, setNewTeamCity] = useState('');
  const [teamGender, setTeamGender] = useState('mixed');
  const [teamProvince, setTeamProvince] = useState('');
  const [teamCity, setTeamCity] = useState('');

  const [isMatchEndModalOpen, setIsMatchEndModalOpen] = useState(false);
  const [isSaveFormationModalOpen, setIsSaveFormationModalOpen] = useState(false);
  const [isLoadFormationModalOpen, setIsLoadFormationModalOpen] = useState(false);
  const [isEndingAfterSave, setIsEndingAfterSave] = useState(false);
  const [newFormationName, setNewFormationName] = useState('');
  const [isSubstituting, setIsSubstituting] = useState(false);
  const [selectedBenchPlayerId, setSelectedBenchPlayerId] = useState<string | null>(null);

  const saveCurrentFormation = (name: string, shouldEndMatch: boolean = false) => {
    const onCourtPlayers = players.filter(p => p.onCourt);
    const newFormation: Formation = {
      id: `formation-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name,
      players: onCourtPlayers.map(p => ({
        playerId: p.id,
        x: p.x,
        y: p.y,
        line: p.line
      }))
    };
    setSavedFormations(prev => [...prev, newFormation]);
    setIsSaveFormationModalOpen(false);
    setNewFormationName('');
    
    if (shouldEndMatch) {
      setCurrentMatch(null);
      setView('home');
    }
  };

  const loadFormation = (formation: Formation) => {
    setPlayers(prev => prev.map(p => {
      const formationPlayer = formation.players.find(fp => fp.playerId === p.id);
      if (formationPlayer) {
        return {
          ...p,
          onCourt: true,
          x: formationPlayer.x,
          y: formationPlayer.y,
          line: formationPlayer.line
        };
      }
      return { ...p, onCourt: false };
    }));
    setIsLoadFormationModalOpen(false);
  };

  const [isEditMode, setIsEditMode] = useState(false);
  const constraintsRef = React.useRef<HTMLDivElement>(null);
  
  const [tournaments, setTournaments] = useState<Tournament[]>([{ id: 't-default', name: '일반 연습', date: new Date().toISOString() }]);
  const [notices, setNotices] = useState<{id: string, content: string, createdAt: string, authorId: string, authorName: string}[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [allRecords, setAllRecords] = useState<StatRecord[]>([]);
  const [actionHistory, setActionHistory] = useState<{
    playerId: string;
    statKey: StatKey;
    matchId: string;
    setNumber: number;
    clutchPointAdded?: boolean;
  }[]>([]);
  const [currentMatch, setCurrentMatch] = useState<Match | null>(null);
  const [currentSet, setCurrentSet] = useState(1);
  const [selectedTournamentId, setSelectedTournamentId] = useState<string>('all');
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [historyFilter, setHistoryFilter] = useState<5 | 10 | 'all'>(5);
  const [recordingTab, setRecordingTab] = useState<'attack' | 'defense'>('attack');
  const [analysisTab, setAnalysisTab] = useState<'summary' | 'attack' | 'defense' | 'serveSet' | 'tournaments'>('summary');
  const [pendingAction, setPendingAction] = useState<StatKey | null>(null);
  const [isStartingMatch, setIsStartingMatch] = useState(false);
  const [isAddingTournament, setIsAddingTournament] = useState(false);
  const [newTournamentName, setNewTournamentName] = useState('');
  const [editingTournamentId, setEditingTournamentId] = useState<string | null>(null);
  const [editTournamentName, setEditTournamentName] = useState('');
  const [deletingTournamentId, setDeletingTournamentId] = useState<string | null>(null);
  const [deletingMatchId, setDeletingMatchId] = useState<string | null>(null);
  const [newMatchOpponent, setNewMatchOpponent] = useState('');
  const [newMatchOpponentTeamId, setNewMatchOpponentTeamId] = useState<string>('');
  const [newMatchTournamentId, setNewMatchTournamentId] = useState('t-default');
  const [newMatchLeagueId, setNewMatchLeagueId] = useState<string>('');

  // Firebase & Auth States
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [currentTeamId, setCurrentTeamId] = useState<string | null>(null);
  const [teamOwnerId, setTeamOwnerId] = useState<string | null>(null);
  const [members, setMembers] = useState<string[]>([]);
  const [authorizedRecorders, setAuthorizedRecorders] = useState<string[]>([]);
  const [myMemberName, setMyMemberName] = useState<string>('');
  const [userName, setUserName] = useState<string>('');
  const [teamCode, setTeamCode] = useState<string | null>(null);
  const [linkedPlayers, setLinkedPlayers] = useState<{[teamId: string]: string}>({});
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isUserDocLoaded, setIsUserDocLoaded] = useState(false);
  const [selectedDbMatchId, setSelectedDbMatchId] = useState<string | null>(null);
  const [rawServerData, setRawServerData] = useState<any>(null);
  const [globalStats, setGlobalStats] = useState<any>(null);
  const [leagues, setLeagues] = useState<League[]>([]);
  const [leagueMatches, setLeagueMatches] = useState<LeagueMatch[]>([]);
  const [allTeams, setAllTeams] = useState<{id: string, name: string}[]>([]);
  const [isCreateLeagueModalOpen, setIsCreateLeagueModalOpen] = useState(false);
  const [isLeagueSettingsModalOpen, setIsLeagueSettingsModalOpen] = useState(false);
  const [newLeagueName, setNewLeagueName] = useState('');
  const [newLeagueLocation, setNewLeagueLocation] = useState('');
  const [newLeagueDate, setNewLeagueDate] = useState('');
  const [newLeagueTime, setNewLeagueTime] = useState('');
  const [newLeagueDescription, setNewLeagueDescription] = useState('');
  const [newLeagueType, setNewLeagueType] = useState<'league' | 'tournament'>('league');
  const [newLeagueBracketSize, setNewLeagueBracketSize] = useState<number>(8);
  const [selectedLeagueTeams, setSelectedLeagueTeams] = useState<string[]>([]);
  const [selectedLeagueId, setSelectedLeagueId] = useState<string | null>(null);
  const [leagueDetailTab, setLeagueDetailTab] = useState<'standings' | 'schedule' | 'results' | 'groups' | 'participation'>('standings');
  const [selectedScheduleDate, setSelectedScheduleDate] = useState<string | null>(null);
  const [selectedResultsDate, setSelectedResultsDate] = useState<string | null>(null);
  
  // League Settings State
  const [newMatchDate, setNewMatchDate] = useState('');
  const [newMatchTime, setNewMatchTime] = useState('');
  const [newMatchHomeTeamId, setNewMatchHomeTeamId] = useState('');
  const [newMatchAwayTeamId, setNewMatchAwayTeamId] = useState('');
  const [editingMatchId, setEditingMatchId] = useState<string | null>(null);
  const [matchHomeScore, setMatchHomeScore] = useState<number>(0);
  const [matchAwayScore, setMatchAwayScore] = useState<number>(0);
  const [isLeagueJoinModalOpen, setIsLeagueJoinModalOpen] = useState(false);
  const [leagueToJoinId, setLeagueToJoinId] = useState<string | null>(null);
  const [selectedJoinPlayerIds, setSelectedJoinPlayerIds] = useState<string[]>([]);
  const [isDeleteLeagueModalOpen, setIsDeleteLeagueModalOpen] = useState(false);
  const [isCompleteLeagueModalOpen, setIsCompleteLeagueModalOpen] = useState(false);
  const [leagueToDelete, setLeagueToDelete] = useState<League | null>(null);
  const [isLeagueSidesSwapped, setIsLeagueSidesSwapped] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [adminSubView, setAdminSubView] = useState<'tournament' | 'users' | 'teams'>('tournament');

  // Community States
  const [posts, setPosts] = useState<Post[]>([]);
  const [communityTab, setCommunityTab] = useState<'notice' | 'free'>('notice');
  const [isCreatePostModalOpen, setIsCreatePostModalOpen] = useState(false);
  const [newPostTitle, setNewPostTitle] = useState('');
  const [newPostContent, setNewPostContent] = useState('');
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);

  // League Match Recording States
  const [recordingLeagueMatch, setRecordingLeagueMatch] = useState<LeagueMatch | null>(null);
  const [leagueMatchRecords, setLeagueMatchRecords] = useState<LeagueMatchRecord[]>([]);
  const [recordingLeagueSet, setRecordingLeagueSet] = useState(1);
  const [leagueStatTab, setLeagueStatTab] = useState<'attack' | 'defense'>('attack');
  const [leaguePlayerPositions, setLeaguePlayerPositions] = useState<{[playerId: string]: {x: number, y: number}}>({});
  const leagueCourtRef = useRef<HTMLDivElement>(null);
  const homeCourtRef = useRef<HTMLDivElement>(null);
  const awayCourtRef = useRef<HTMLDivElement>(null);
  const [leagueRecordingSide, setLeagueRecordingSide] = useState<'home' | 'away'>('home');
  const [activeHomePlayerId, setActiveHomePlayerId] = useState<string | null>(null);
  const [activeAwayPlayerId, setActiveAwayPlayerId] = useState<string | null>(null);
  const [isLeagueMatchEndModalOpen, setIsLeagueMatchEndModalOpen] = useState(false);
  const [isSavingLeagueMatch, setIsSavingLeagueMatch] = useState(false);

  const recordingLeague = useMemo(() => {
    if (!recordingLeagueMatch) return null;
    return leagues.find(l => l.id === recordingLeagueMatch.leagueId);
  }, [recordingLeagueMatch, leagues]);

  const homeRoster = useMemo(() => {
    if (!recordingLeague || !recordingLeagueMatch) return [];
    const request = recordingLeague.teamsData?.[recordingLeagueMatch.homeTeamId] || 
                   recordingLeague.joinRequestsData?.[recordingLeagueMatch.homeTeamId];
    if (!request) return [];
    return request.playerIds.map((id, index) => ({
      id,
      name: request.playerNames[index]
    }));
  }, [recordingLeague, recordingLeagueMatch]);

  const awayRoster = useMemo(() => {
    if (!recordingLeague || !recordingLeagueMatch) return [];
    const request = recordingLeague.teamsData?.[recordingLeagueMatch.awayTeamId] || 
                   recordingLeague.joinRequestsData?.[recordingLeagueMatch.awayTeamId];
    if (!request) return [];
    return request.playerIds.map((id, index) => ({
      id,
      name: request.playerNames[index]
    }));
  }, [recordingLeague, recordingLeagueMatch]);

  // Sync player positions when sides are swapped
  useEffect(() => {
    if (view === 'league-match-record') {
      setLeaguePlayerPositions(prev => {
        const next = { ...prev };
        let changed = false;
        
        homeRoster.forEach(p => {
          const pos = next[p.id];
          if (pos) {
            if (isLeagueSidesSwapped && pos.x < 50) {
              next[p.id] = { ...pos, x: 100 - pos.x };
              changed = true;
            } else if (!isLeagueSidesSwapped && pos.x > 50) {
              next[p.id] = { ...pos, x: 100 - pos.x };
              changed = true;
            }
          }
        });
        
        awayRoster.forEach(p => {
          const pos = next[p.id];
          if (pos) {
            if (isLeagueSidesSwapped && pos.x > 50) {
              next[p.id] = { ...pos, x: 100 - pos.x };
              changed = true;
            } else if (!isLeagueSidesSwapped && pos.x < 50) {
              next[p.id] = { ...pos, x: 100 - pos.x };
              changed = true;
            }
          }
        });
        
        return changed ? next : prev;
      });
    }
  }, [isLeagueSidesSwapped, view, homeRoster, awayRoster]);

  const handleRecordLeagueStat = async (teamId: string, playerId: string, playerName: string, statKey: string) => {
    if (!recordingLeagueMatch) return;
    
    try {
      const recordId = `record-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const newRecord: any = {
        id: recordId,
        leagueMatchId: recordingLeagueMatch.id,
        teamId,
        playerId,
        playerName,
        setNumber: recordingLeagueSet,
        [statKey]: 1
      };
      
      await safeSetDoc(doc(db, 'leagueMatchRecords', recordId), newRecord);
      // toast.success(`${playerName} 기록 완료`);
    } catch (error) {
      toast.error('기록 저장에 실패했습니다.');
    }
  };

  const handleDecrementLeagueStat = async (teamId: string, playerId: string, statKey: string) => {
    if (!recordingLeagueMatch) return;
    
    try {
      const recentRecord = leagueMatchRecords
        .filter(r => r.playerId === playerId && r.leagueMatchId === recordingLeagueMatch.id && r.setNumber === recordingLeagueSet && (r as any)[statKey] === 1)
        .sort((a, b) => b.id.localeCompare(a.id))[0];
        
      if (recentRecord) {
        await safeDeleteDoc(doc(db, 'leagueMatchRecords', recentRecord.id));
      }
    } catch (error) {
      toast.error('기록 취소에 실패했습니다.');
    }
  };

  const handleUndoLastLeagueRecord = async () => {
    if (!recordingLeagueMatch) return;
    const lastRecord = leagueMatchRecords
      .filter(r => r.leagueMatchId === recordingLeagueMatch.id && r.setNumber === recordingLeagueSet)
      .sort((a, b) => b.id.localeCompare(a.id))[0];
      
    if (lastRecord) {
      await handleDeleteLeagueRecord(lastRecord.id);
    } else {
      toast.info('취소할 기록이 없습니다.');
    }
  };

  const handleClearAllLeagueRecords = async () => {
    if (!recordingLeagueMatch) return;
    
    const recordsToDelete = leagueMatchRecords.filter(r => r.leagueMatchId === recordingLeagueMatch.id && r.setNumber === recordingLeagueSet);
    if (recordsToDelete.length === 0) {
      toast.info('삭제할 기록이 없습니다.');
      return;
    }

    try {
      const deletePromises = recordsToDelete.map(r => safeDeleteDoc(doc(db, 'leagueMatchRecords', r.id)));
      await Promise.all(deletePromises);
      toast.success('현재 세트의 모든 기록이 삭제되었습니다.');
    } catch (error) {
      toast.error('기록 삭제 중 오류가 발생했습니다.');
    }
  };

  const handleEndLeagueMatch = async (homeScore: number, awayScore: number) => {
    if (!recordingLeagueMatch) return;
    setIsSavingLeagueMatch(true);
    try {
      await safeUpdateDoc(doc(db, 'leagueMatches', recordingLeagueMatch.id), {
        status: 'completed',
        result: {
          homeScore,
          awayScore
        }
      });
      toast.success('경기가 종료되고 결과가 저장되었습니다.');
      setIsLeagueMatchEndModalOpen(false);
      setView('league-detail');
      setLeagueDetailTab('schedule');
    } catch (error) {
      toast.error('경기 결과 저장에 실패했습니다.');
    } finally {
      setIsSavingLeagueMatch(false);
    }
  };

  const handleDeleteLeagueRecord = async (recordId: string) => {
    try {
      await safeDeleteDoc(doc(db, 'leagueMatchRecords', recordId));
      toast.success('기록이 취소되었습니다.');
    } catch (error) {
      toast.error('취소에 실패했습니다.');
    }
  };

  const handleImportTeamRoster = async (teamId: string) => {
    if (!recordingLeagueMatch) return;
    try {
      const playersSnap = await getDocs(collection(db, 'teams', teamId, 'players'));
      const teamPlayers = playersSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Player));
      
      if (teamPlayers.length === 0) {
        toast.error('팀에 등록된 선수가 없습니다.');
        return;
      }

      const playerIds = teamPlayers.map(p => p.id);
      const playerNames = teamPlayers.map(p => p.name);

      const requestData: LeagueJoinRequest = {
        teamId,
        teamName: allTeams.find(t => t.id === teamId)?.name || '알 수 없는 팀',
        playerIds,
        playerNames,
        requestedAt: new Date().toISOString()
      };

      await safeUpdateDoc(doc(db, 'leagues', recordingLeagueMatch.leagueId), {
        [`teamsData.${teamId}`]: requestData
      });
      
      toast.success('팀 명단을 불러왔습니다.');
    } catch (error) {
      toast.error('명단 불러오기에 실패했습니다.');
    }
  };

  const isAdmin = user?.email === 'hongyonghwa45@gmail.com' || userRole === 'admin';

  const canViewPlayerDetail = (playerId: string) => {
    if (isAdmin || hasManagementPermission) return true;
    // Allow if user is part of the current team
    if (currentTeamId) return true;
    return false;
  };

  const handleUpdateUserName = async (newName: string) => {
    setUserName(newName);
    if (!user) return;
    try {
      // 1. Update user doc
      await safeUpdateDoc(doc(db, 'users', user.uid), {
        name: newName
      });
      
      // 2. Update in all teams user belongs to
      const updatePromises = userTeams.map(team => 
        safeUpdateDoc(doc(db, 'teams', team.id), {
          [`memberNames.${user.uid}`]: newName
        })
      );
      
      await Promise.all(updatePromises);
      toast.success('프로필 이름이 모든 팀에 업데이트되었습니다.');
    } catch (error) {
      toast.error('이름 업데이트 중 오류가 발생했습니다.');
    }
  };

  const handleCreateLeagueMatch = async () => {
    if (!selectedLeagueId || !newMatchHomeTeamId || !newMatchAwayTeamId || !newMatchDate) {
      toast.error('모든 정보를 입력해주세요.');
      return;
    }
    if (newMatchHomeTeamId === newMatchAwayTeamId) {
      toast.error('서로 다른 팀을 선택해주세요.');
      return;
    }

    try {
      const homeTeam = allTeams.find(t => t.id === newMatchHomeTeamId);
      const awayTeam = allTeams.find(t => t.id === newMatchAwayTeamId);

      const matchData: Omit<LeagueMatch, 'id'> = {
        leagueId: selectedLeagueId,
        date: newMatchDate,
        time: newMatchTime,
        homeTeamId: newMatchHomeTeamId,
        homeTeamName: homeTeam?.name || '알 수 없는 팀',
        awayTeamId: newMatchAwayTeamId,
        awayTeamName: awayTeam?.name || '알 수 없는 팀',
        status: 'scheduled'
      };

      await safeAddDoc(collection(db, 'leagueMatches'), matchData);
      toast.success('경기가 일정에 추가되었습니다.');
      setNewMatchHomeTeamId('');
      setNewMatchAwayTeamId('');
      setNewMatchTime('');
    } catch (error) {
      // Error handled by safeAddDoc
    }
  };

  const handleUpdateLeagueSettings = async (leagueId: string, data: Partial<League>) => {
    try {
      await safeUpdateDoc(doc(db, 'leagues', leagueId), data);
      toast.success('대회 설정이 저장되었습니다.');
    } catch (error) {
      // Error handled by safeUpdateDoc
    }
  };

  const handleCompleteLeague = async (leagueId: string) => {
    try {
      await safeUpdateDoc(doc(db, 'leagues', leagueId), {
        status: 'completed'
      });
      setIsCompleteLeagueModalOpen(false);
      toast.success('대회가 종료되었습니다.');
    } catch (error) {
      // Error handled by safeUpdateDoc
    }
  };

  const handleUpdateLeagueMatchResult = async (matchId: string) => {
    try {
      await safeUpdateDoc(doc(db, 'leagueMatches', matchId), {
        status: 'completed',
        result: {
          homeScore: matchHomeScore,
          awayScore: matchAwayScore
        }
      });
      toast.success('경기 결과가 저장되었습니다.');
      setEditingMatchId(null);
    } catch (error) {
      // Error handled by safeUpdateDoc
    }
  };

  const handleSelectBracketWinner = async (roundKey: keyof NonNullable<League['bracket']>, matchIdx: number, teamId: string) => {
    if (!selectedLeagueId || !isAdmin || !teamId) return;
    
    const league = leagues.find(l => l.id === selectedLeagueId);
    if (!league || !league.bracket) return;

    try {
      const currentBracket = { ...league.bracket };
      let nextRoundKey: keyof NonNullable<League['bracket']> | null = null;
      let nextSlotIdx = -1;

      // Determine next round mapping
      if (roundKey === 'roundOf16') {
        nextRoundKey = 'quarterFinals';
        nextSlotIdx = matchIdx;
      } else if (roundKey === 'roundOf12') {
        nextRoundKey = 'quarterFinals';
        // In R12, matchIdx 0-3 are matches, 4-7 are seeds
        if (matchIdx < 4) nextSlotIdx = matchIdx * 2;
        else nextSlotIdx = (matchIdx - 4) * 2 + 1;
      } else if (roundKey === 'quarterFinals') {
        nextRoundKey = 'semiFinals';
        nextSlotIdx = matchIdx;
      } else if (roundKey === 'roundOf6') {
        nextRoundKey = 'semiFinals';
        // In R6, matchIdx 0 is M1, 1 is M2, 2 is Seed1, 3 is Seed2
        if (matchIdx === 0) nextSlotIdx = 0;
        else if (matchIdx === 1) nextSlotIdx = 2;
        else if (matchIdx === 2) nextSlotIdx = 1; // Seed 1
        else if (matchIdx === 3) nextSlotIdx = 3; // Seed 2
      } else if (roundKey === 'semiFinals') {
        nextRoundKey = 'final';
        nextSlotIdx = matchIdx;
      } else if (roundKey === 'final') {
        // Final match winner
        const newBracket = {
          ...currentBracket,
          winner: teamId
        };
        await safeUpdateDoc(doc(db, 'leagues', selectedLeagueId), {
          bracket: newBracket
        });
        toast.success(`${allTeams.find(t => t.id === teamId)?.name} 팀이 최종 우승했습니다! 🏆`);
        return;
      }

      if (nextRoundKey && nextSlotIdx !== -1) {
        const nextRoundArray = [...(currentBracket[nextRoundKey] || [])];
        
        // If the team is already there, maybe toggle/remove? 
        // But usually we just want to set it.
        nextRoundArray[nextSlotIdx] = teamId;
        
        const newBracket = {
          ...currentBracket,
          [nextRoundKey]: nextRoundArray
        };

        await safeUpdateDoc(doc(db, 'leagues', selectedLeagueId), {
          bracket: newBracket
        });
        toast.success(`${allTeams.find(t => t.id === teamId)?.name} 팀이 다음 라운드로 진출했습니다.`);
      }
    } catch (error) {
      // Error handled by safeUpdateDoc
    }
  };

  const handleDeleteLeagueMatch = async (matchId: string) => {
    try {
      await safeDeleteDoc(doc(db, 'leagueMatches', matchId));
      toast.success('경기가 삭제되었습니다.');
    } catch (error) {
      // Error handled by safeDeleteDoc
    }
  };

  const handleCreateLeague = async () => {
    if (!user) return;
    
    if (!isAdmin) {
      toast.error('대회 생성 권한이 없습니다. 관리자에게 문의하세요.');
      return;
    }

    if (!newLeagueName.trim()) {
      toast.error('리그 이름을 입력해주세요.');
      return;
    }

    try {
      const leagueData: Omit<League, 'id'> = {
        name: newLeagueName,
        location: newLeagueLocation,
        date: newLeagueDate,
        time: newLeagueTime,
        description: newLeagueDescription,
        ownerId: user.uid,
        createdAt: new Date().toISOString(),
        teamIds: selectedLeagueTeams,
        status: isAdmin ? 'active' : 'pending',
        type: newLeagueType,
        ...(newLeagueType === 'tournament' ? { bracketSize: newLeagueBracketSize } : {})
      } as any;

      await safeAddDoc(collection(db, 'leagues'), leagueData);
      
      if (isAdmin) {
        toast.success('대회가 생성되었습니다.');
      } else {
        toast.success('대회 생성 신청이 완료되었습니다. 관리자 승인 후 개설됩니다.');
      }
      
      setIsCreateLeagueModalOpen(false);
      setNewLeagueName('');
      setNewLeagueLocation('');
      setNewLeagueDate('');
      setNewLeagueTime('');
      setNewLeagueDescription('');
      setNewLeagueType('league');
      setSelectedLeagueTeams([]);
    } catch (error) {
      // Error handled by safeAddDoc
    }
  };

  const handleApplyToLeague = async (leagueId: string, playerIds: string[]) => {
    if (!user || !currentTeamId) {
      toast.error('팀을 먼저 선택해주세요.');
      return;
    }

    if (playerIds.length === 0) {
      toast.error('참가할 선수를 최소 한 명 이상 선택해주세요.');
      return;
    }
    
    try {
      const leagueRef = doc(db, 'leagues', leagueId);
      const leagueSnap = await getDoc(leagueRef);
      
      if (!leagueSnap.exists()) {
        toast.error('리그를 찾을 수 없습니다.');
        return;
      }
      
      const leagueData = leagueSnap.data() as League;
      
      if (leagueData.teamIds.includes(currentTeamId)) {
        toast.info('이미 참가 중인 대회입니다.');
        return;
      }
      
      const joinRequests = leagueData.joinRequests || [];
      if (joinRequests.includes(currentTeamId)) {
        toast.info('이미 참가 신청을 보냈습니다.');
        return;
      }

      const teamName = userTeams.find(t => t.id === currentTeamId)?.name || '알 수 없는 팀';
      const playerNames = playerIds.map(id => players.find(p => p.id === id)?.name || '알 수 없는 선수');

      const requestData: LeagueJoinRequest = {
        teamId: currentTeamId,
        teamName,
        playerIds,
        playerNames,
        requestedAt: new Date().toISOString()
      };
      
      await safeUpdateDoc(leagueRef, {
        joinRequests: [...joinRequests, currentTeamId],
        [`joinRequestsData.${currentTeamId}`]: requestData
      });
      
      toast.success('리그 참가 신청을 보냈습니다.');
      setIsLeagueJoinModalOpen(false);
      setLeagueToJoinId(null);
      setSelectedJoinPlayerIds([]);
    } catch (error) {
      toast.error('참가 신청에 실패했습니다.');
    }
  };

  const handleApproveTeamJoin = async (leagueId: string, teamId: string, approve: boolean) => {
    if (!isAdmin) return;
    
    try {
      const leagueRef = doc(db, 'leagues', leagueId);
      const leagueSnap = await getDoc(leagueRef);
      
      if (!leagueSnap.exists()) return;
      
      const leagueData = leagueSnap.data() as League;
      const joinRequests = (leagueData.joinRequests || []).filter(id => id !== teamId);
      
      if (approve) {
        const teamIds = [...new Set([...leagueData.teamIds, teamId])];
        const requestData = leagueData.joinRequestsData?.[teamId];
        
        await safeUpdateDoc(leagueRef, {
          joinRequests,
          [`joinRequestsData.${teamId}`]: deleteField(),
          [`teamsData.${teamId}`]: requestData || null,
          teamIds
        });
        toast.success('참가 신청을 승인했습니다.');
      } else {
        await safeUpdateDoc(leagueRef, {
          joinRequests,
          [`joinRequestsData.${teamId}`]: deleteField()
        });
        toast.success('참가 신청을 거절했습니다.');
      }
    } catch (error) {
      toast.error('처리에 실패했습니다.');
    }
  };

  const handleDeleteLeague = async () => {
    if (!isAdmin || !leagueToDelete) return;
    
    const isPending = leagueToDelete.status === 'pending';
    
    try {
      await safeDeleteDoc(doc(db, 'leagues', leagueToDelete.id));
      toast.success(isPending ? '대회 생성 신청을 거절했습니다.' : '대회가 삭제되었습니다.');
      setIsDeleteLeagueModalOpen(false);
      setLeagueToDelete(null);
    } catch (error) {
      toast.error(isPending ? '거절 처리에 실패했습니다.' : '리그 삭제에 실패했습니다.');
    }
  };

  const handleApproveLeague = async (leagueId: string, approve: boolean) => {
    if (!isAdmin) return;
    try {
      const leagueRef = doc(db, 'leagues', leagueId);
      if (approve) {
        await safeUpdateDoc(leagueRef, { status: 'active' });
        toast.success('대회 생성을 승인했습니다.');
      }
    } catch (error) {
      toast.error('처리에 실패했습니다.');
    }
  };

  // Fetch global stats for My Page
  useEffect(() => {
    if (view !== 'mypage' || !user || userTeams.length === 0) return;

    const fetchGlobalStats = async () => {
      try {
        let totalMatches = 0;
        let totalPoints = 0;
        let totalAces = 0;
        let totalBlocks = 0;
        let totalAttacks = 0;
        let totalAttackKills = 0;

        for (const team of userTeams) {
          const linkedPlayerId = linkedPlayers[team.id];
          if (!linkedPlayerId) continue;

          const recordsSnap = await getDocs(query(
            collection(db, 'teams', team.id, 'records'),
            where('playerId', '==', linkedPlayerId)
          ));

          const teamRecords = recordsSnap.docs.map(d => d.data() as StatRecord);
          if (teamRecords.length === 0) continue;

          const teamPoints = teamRecords.reduce((sum, r) => sum + (r.attackKill || 0) + (r.serveAce || 0) + (r.blockKill || 0), 0);
          const teamAces = teamRecords.reduce((sum, r) => sum + (r.serveAce || 0), 0);
          const teamBlocks = teamRecords.reduce((sum, r) => sum + (r.blockKill || 0), 0);
          const teamAttacks = teamRecords.reduce((sum, r) => sum + (r.attackKill || 0) + (r.attackError || 0) + (r.attackBlocked || 0) + (r.attackRebound || 0), 0);
          const teamAttackKills = teamRecords.reduce((sum, r) => sum + (r.attackKill || 0), 0);
          
          const matchIds = new Set(teamRecords.map(r => r.matchId));
          
          totalMatches += matchIds.size;
          totalPoints += teamPoints;
          totalAces += teamAces;
          totalBlocks += teamBlocks;
          totalAttacks += teamAttacks;
          totalAttackKills += teamAttackKills;
        }

        setGlobalStats({
          totalMatches,
          totalPoints,
          totalAces,
          totalBlocks,
          avgAttackSuccessRate: totalAttacks > 0 ? (totalAttackKills / totalAttacks * 100).toFixed(1) : '0.0'
        });
      } catch (error) {
        console.error("Error fetching global stats:", error);
      }
    };

    fetchGlobalStats();
  }, [view, user, userTeams, linkedPlayers]);

  const handleRequestPlayerLink = async (playerId: string) => {
    if (!user || !currentTeamId) return;
    try {
      await safeUpdateDoc(doc(db, 'teams', currentTeamId), {
        [`linkRequests.${user.uid}`]: playerId
      });
      toast.success('선수 매칭 신청이 완료되었습니다. 방장의 승인을 기다려주세요.');
    } catch (error) {
      toast.error('매칭 신청에 실패했습니다.');
    }
  };

  const handleApprovePlayerLink = async (targetUid: string, playerId: string) => {
    if (!currentTeamId) return;
    try {
      // 1. Update team's linkedPlayers (for visibility to owner)
      await safeUpdateDoc(doc(db, 'teams', currentTeamId), {
        [`linkedPlayers.${targetUid}`]: playerId,
        [`linkRequests.${targetUid}`]: deleteField()
      });
      
      toast.success('매칭 신청을 승인했습니다.');
    } catch (error) {
      toast.error('승인 처리에 실패했습니다.');
    }
  };

  const handleRejectPlayerLink = async (targetUid: string) => {
    if (!currentTeamId) return;
    try {
      await safeUpdateDoc(doc(db, 'teams', currentTeamId), {
        [`linkRequests.${targetUid}`]: deleteField()
      });
      
      toast.success('매칭 신청을 거절했습니다.');
    } catch (error) {
      toast.error('거절 처리에 실패했습니다.');
    }
  };

  const clearTeamState = useCallback(() => {
    setPlayers([]);
    setTournaments([]);
    setSavedFormations([]);
    setTeamName('');
    setCurrentMatch(null);
    setCurrentSet(1);
    setMatches([]);
    setAllRecords([]);
    setMembers([]);
    setAuthorizedRecorders([]);
    setTeamOwnerId(null);
    setTeamCode(null);
    setSelectedTournamentId('all');
    setSelectedPlayerId(null);
    setRawServerData(null);
    lastServerDataRef.current = null;
    lastServerTeamIdRef.current = null;
  }, []);

  const teamMembers = useMemo(() => {
    if (!rawServerData || rawServerData.id !== currentTeamId) return [];
    const membersList = rawServerData.members || [];
    const memberEmails = rawServerData.memberEmails || {};
    const memberNames = rawServerData.memberNames || {};
    
    return membersList.map(uid => ({
      uid,
      email: memberEmails[uid] || '알 수 없음',
      name: memberNames[uid] || memberEmails[uid]?.split('@')[0] || '멤버'
    }));
  }, [rawServerData, currentTeamId]);

  const hasRecordingPermission = useMemo(() => {
    if (!user || !teamOwnerId) return false;
    return user.uid === teamOwnerId || authorizedRecorders.includes(user.uid);
  }, [user, teamOwnerId, authorizedRecorders]);

  const isOwner = useMemo(() => {
    if (!user || !teamOwnerId) return false;
    return user.uid === teamOwnerId;
  }, [user, teamOwnerId]);

  const hasManagementPermission = useMemo(() => {
    if (!user) return false;
    if (isAdmin) return true;
    if (!teamOwnerId) return false;
    // Management permission is strictly for the owner now as per user request
    return user.uid === teamOwnerId;
  }, [user, teamOwnerId, isAdmin]);

  const lastServerDataRef = useRef<{
    name: string, 
    players: Player[], 
    tournaments: Tournament[], 
    formations: Formation[],
    currentMatch: Match | null,
    currentSet: number,
    notices: {id: string, content: string, createdAt: string, authorId: string, authorName: string}[],
    ownerId: string | null,
    authorizedRecorders: string[]
  } | null>(null);
  const lastServerTeamIdRef = useRef<string | null>(null);

  // Set End Modal States
  const [isSetEndModalOpen, setIsSetEndModalOpen] = useState(false);
  const [ourScore, setOurScore] = useState(0);
  const [opponentScore, setOpponentScore] = useState(0);

  const [isSaving, setIsSaving] = useState(false);

  const [isSpikeModalOpen, setIsSpikeModalOpen] = useState(false);
  const [spikePlayerId, setSpikePlayerId] = useState<string | null>(null);
  const [isServeModalOpen, setIsServeModalOpen] = useState(false);
  const [servePlayerId, setServePlayerId] = useState<string | null>(null);
  const [isReceiveModalOpen, setIsReceiveModalOpen] = useState(false);
  const [receivePlayerId, setReceivePlayerId] = useState<string | null>(null);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [isResetAllModalOpen, setIsResetAllModalOpen] = useState(false);
  const [transferTarget, setTransferTarget] = useState<{uid: string, name: string, email: string} | null>(null);

  // Community Posts Listener
  useEffect(() => {
    const q = query(collection(db, 'posts'), where('category', '==', communityTab));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const postsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Post[];
      
      const uniquePosts = Array.from(new Map(postsData.map(p => [p.id, p])).values());
      
      // Sort by createdAt descending
      uniquePosts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setPosts(uniquePosts);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'posts');
    });

    return () => unsubscribe();
  }, [communityTab]);

  // League Match Records Listener
  useEffect(() => {
    if (!recordingLeagueMatch) return;
    const q = query(collection(db, 'leagueMatchRecords'), where('leagueMatchId', '==', recordingLeagueMatch.id));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const recordsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as LeagueMatchRecord));
      const uniqueRecords = Array.from(new Map(recordsData.map(r => [r.id, r])).values());
      setLeagueMatchRecords(uniqueRecords);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'leagueMatchRecords');
    });
    return () => unsubscribe();
  }, [recordingLeagueMatch]);

  const handleCreatePost = async () => {
    if (!user) return toast.error('로그인이 필요합니다.');
    if (!newPostTitle.trim()) return toast.error('제목을 입력해주세요.');
    if (!newPostContent.trim()) return toast.error('내용을 입력해주세요.');

    if (communityTab === 'notice' && !isAdmin) {
      return toast.error('공지사항은 관리자만 작성할 수 있습니다.');
    }

    try {
      const postId = `post-${Date.now()}`;
      await safeSetDoc(doc(db, 'posts', postId), {
        id: postId,
        title: newPostTitle.trim(),
        content: newPostContent.trim(),
        authorId: user.uid,
        authorName: userName || user.email?.split('@')[0] || '익명',
        category: communityTab,
        createdAt: new Date().toISOString(),
        views: 0
      } as any);

      setNewPostTitle('');
      setNewPostContent('');
      setIsCreatePostModalOpen(false);
      toast.success('게시글이 등록되었습니다.');
    } catch (error) {
      toast.error('게시글 등록에 실패했습니다.');
    }
  };

  const handleDeletePost = async (postId: string) => {
    try {
      await safeDeleteDoc(doc(db, 'posts', postId));
      toast.success('게시글이 삭제되었습니다.');
    } catch (error) {
      toast.error('삭제에 실패했습니다.');
    }
  };

  // Auth & User Document Listener
  useEffect(() => {
    let userDocUnsubscribe: (() => void) | null = null;

    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      
      if (userDocUnsubscribe) {
        userDocUnsubscribe();
        userDocUnsubscribe = null;
      }

      if (u) {
        // Listen to user document for real-time team updates
        userDocUnsubscribe = onSnapshot(doc(db, 'users', u.uid), async (userSnap) => {
          setIsUserDocLoaded(true);
          if (userSnap.exists()) {
            const userData = userSnap.data();
            const teamIds = userData.teamIds || (userData.teamId ? [userData.teamId] : []);
            const lastTeamId = userData.lastTeamId || (teamIds.length > 0 ? teamIds[0] : null);
            setLinkedPlayers(userData.linkedPlayers || {});
            setUserName(userData.name || '');
            setUserRole(userData.role || null);
            
            // Fetch all teams the user belongs to
            const teamsData: {id: string, name: string, code: string, ownerId: string, members: string[], memberNames: any, authorizedRecorders: string[], status?: string, gender?: string, region?: { province: string, cityDistrict: string }}[] = [];
            const validTeamIds: string[] = [];
            
            for (const tId of teamIds) {
              try {
                let teamDoc = await getDocFromServer(doc(db, 'teams', tId));
                let actualId = tId;
                
                // Fallback: if direct fetch by ID fails, it might be an old code stored as ID
                if (!teamDoc.exists()) {
                  const q = query(collection(db, 'teams'), where('code', '==', tId));
                  const querySnap = await getDocs(q);
                  if (!querySnap.empty) {
                    teamDoc = querySnap.docs[0];
                    actualId = teamDoc.id;
                  }
                }

                if (teamDoc.exists()) {
                  const data = teamDoc.data();
                  teamsData.push({ 
                    id: teamDoc.id, 
                    name: data.name, 
                    code: data.code,
                    ownerId: data.ownerId,
                    members: data.members || [],
                    memberNames: data.memberNames || {},
                    authorizedRecorders: data.authorizedRecorders || [],
                    status: data.status || 'approved',
                    gender: data.gender,
                    region: data.region
                  });
                  validTeamIds.push(actualId);
                }
              } catch (e) {
                console.error("Error fetching team:", tId, e);
              }
            }
            
            // Clean up invalid team IDs if necessary
            if (validTeamIds.length !== teamIds.length) {
              await safeUpdateDoc(doc(db, 'users', u.uid), {
                teamIds: validTeamIds,
                lastTeamId: validTeamIds.includes(lastTeamId) ? lastTeamId : (validTeamIds[0] || null)
              });
            }
            
            setUserTeams(teamsData);

            if (lastTeamId) {
              // Use ref to avoid stale closure issues with currentTeamId
              if (lastTeamId !== lastServerTeamIdRef.current) {
                // Clear states before switching to avoid data leakage/flicker
                clearTeamState();
                setCurrentTeamId(lastTeamId);
                
                // Fetch team code for the new team
                const teamDoc = await getDocFromServer(doc(db, 'teams', lastTeamId));
                if (teamDoc.exists()) {
                  setTeamCode(teamDoc.data().code);
                }
              }
            } else {
              clearTeamState();
              setCurrentTeamId(null);
              if (view !== 'mypage') setView('mypage');
            }
          } else {
            // New user
            await safeSetDoc(doc(db, 'users', u.uid), {
              uid: u.uid,
              email: u.email || '',
              teamIds: []
            } as any);
            setCurrentTeamId(null);
            setTeamCode(null);
            setView('mypage');
          }
          setIsAuthReady(true);
        }, (error) => {
          console.error("User doc listener error:", error);
          setIsAuthReady(true);
        });
      } else {
        setCurrentTeamId(null);
        setTeamCode(null);
        setUserTeams([]);
        setIsUserDocLoaded(false);
        setIsAuthReady(true);
      }
    });

    return () => {
      unsubscribe();
      if (userDocUnsubscribe) userDocUnsubscribe();
    };
  }, []);

  // Fetch Matches from DB
  useEffect(() => {
    if (!currentTeamId) {
      setMatches([]);
      return;
    }

    const q = collection(db, 'teams', currentTeamId, 'matches');
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedMatches = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Match));
      const uniqueMatches = Array.from(new Map(fetchedMatches.map(m => [m.id, m])).values());
      setMatches(uniqueMatches);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `teams/${currentTeamId}/matches`);
    });

    return () => unsubscribe();
  }, [currentTeamId]);

  // Fetch Leagues from DB
  useEffect(() => {
    if (!user) {
      setLeagues([]);
      return;
    }

    // Admins see all leagues, others see all leagues to apply
    // For now, we fetch all leagues to ensure team leaders can see leagues to join
    const q = collection(db, 'leagues');
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const leagueList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as League[];
      
      const uniqueLeagues = Array.from(new Map(leagueList.map(l => [l.id, l])).values());
      
      // Sort: Active first, then by creation date
      const sortedLeagues = [...uniqueLeagues].sort((a, b) => {
        if (a.status === 'active' && b.status !== 'active') return -1;
        if (a.status !== 'active' && b.status === 'active') return 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
      
      setLeagues(sortedLeagues);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'leagues');
    });

    return () => unsubscribe();
  }, [user, isAdmin]);

  // Fetch League Matches from DB
  useEffect(() => {
    if (!selectedLeagueId) {
      setLeagueMatches([]);
      setSelectedScheduleDate(null);
      setSelectedResultsDate(null);
      return;
    }

    setSelectedScheduleDate(null); // Reset when switching leagues
    setSelectedResultsDate(null);
    const q = query(collection(db, 'leagueMatches'), where('leagueId', '==', selectedLeagueId));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const matches = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as LeagueMatch));
      const uniqueMatches = Array.from(new Map(matches.map(m => [m.id, m])).values());
      setLeagueMatches(uniqueMatches);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'leagueMatches');
    });

    return () => unsubscribe();
  }, [selectedLeagueId]);

  // Fetch All Teams for Admin
  useEffect(() => {
    if (!isAdmin) {
      setAllTeams([]);
      return;
    }

    const q = collection(db, 'teams');
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const teamList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as any[];
      const uniqueTeams = Array.from(new Map(teamList.map(t => [t.id, t])).values());
      setAllTeams(uniqueTeams);
    }, (error) => {
      console.error("Error fetching all teams:", error);
    });

    return () => unsubscribe();
  }, [isAdmin]);

  // Fetch All Users for Admin
  useEffect(() => {
    if (!isAdmin) {
      setAllUsers([]);
      return;
    }

    const q = collection(db, 'users');
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const userList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      const uniqueUsers = Array.from(new Map(userList.map(u => [u.id, u])).values());
      setAllUsers(uniqueUsers);
    }, (error) => {
      console.error("Error fetching all users:", error);
    });

    return () => unsubscribe();
  }, [isAdmin]);

  // Fetch Records from DB
  useEffect(() => {
    if (!currentTeamId) {
      setAllRecords([]);
      return;
    }

    const q = collection(db, 'teams', currentTeamId, 'records');
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedRecords = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as StatRecord));
      // Deduplicate by ID to prevent key errors
      const uniqueRecords = Array.from(new Map(fetchedRecords.map(r => [r.id, r])).values());
      setAllRecords(uniqueRecords);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `teams/${currentTeamId}/records`);
    });

    return () => unsubscribe();
  }, [currentTeamId]);

  // Sync Team Data from DB
  useEffect(() => {
    if (!currentTeamId) {
      setRawServerData(null);
      return;
    }
    
    const unsubscribe = onSnapshot(doc(db, 'teams', currentTeamId), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setRawServerData({
          id: docSnap.id,
          ...data
        });
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `teams/${currentTeamId}`);
    });
    return () => unsubscribe();
  }, [currentTeamId]);

  // Sync linkedPlayers from Team doc to User doc
  useEffect(() => {
    if (!user || !currentTeamId || !rawServerData || rawServerData.id !== currentTeamId) return;
    
    const teamLinkedPlayer = rawServerData.linkedPlayers?.[user.uid];
    const currentLinkedPlayer = linkedPlayers[currentTeamId];
    
    if (teamLinkedPlayer && teamLinkedPlayer !== currentLinkedPlayer) {
      // Team doc says I'm linked, but my user doc doesn't know yet
      const syncLink = async () => {
        try {
          await safeUpdateDoc(doc(db, 'users', user.uid), {
            [`linkedPlayers.${currentTeamId}`]: teamLinkedPlayer
          });
          // State will be updated by the user doc listener
        } catch (error) {
          // Error handled by safeUpdateDoc
        }
      };
      syncLink();
    }
  }, [user, currentTeamId, rawServerData, linkedPlayers]);

  // Handle Raw Server Data -> Local State
  useEffect(() => {
    if (!rawServerData || rawServerData.id !== currentTeamId) return;

    const serverData = { 
      name: rawServerData.name || '우리팀', 
      players: Array.from(new Map((rawServerData.players || []).map((p: any) => [p.id, p])).values()) as Player[],
      tournaments: Array.from(new Map((rawServerData.tournaments || []).map((t: any) => [t.id, t])).values()) as Tournament[],
      formations: Array.from(new Map((rawServerData.formations || []).map((f: any) => [f.id, f])).values()) as Formation[],
      currentMatch: rawServerData.currentMatch || null,
      currentSet: rawServerData.currentSet || 1,
      notices: rawServerData.notices || [],
      ownerId: rawServerData.ownerId || null,
      authorizedRecorders: rawServerData.authorizedRecorders || [],
      members: rawServerData.members || [],
      memberEmails: rawServerData.memberEmails || {},
      memberNames: rawServerData.memberNames || {},
      gender: rawServerData.gender || 'mixed',
      region: rawServerData.region || { province: '', cityDistrict: '' }
    };
    
    const isNewTeam = lastServerTeamIdRef.current !== currentTeamId;
    
    // If it's a new team, we MUST sync from server first
    if (isNewTeam) {
      setPlayers(serverData.players);
      setTournaments(serverData.tournaments);
      setSavedFormations(serverData.formations);
      setTeamName(serverData.name);
      setTeamGender(serverData.gender);
      setTeamProvince(serverData.region.province);
      setTeamCity(serverData.region.cityDistrict);
      setNotices(serverData.notices);
      setCurrentMatch(serverData.currentMatch);
      setCurrentSet(serverData.currentSet);
      setAuthorizedRecorders(serverData.authorizedRecorders);
      setMembers(serverData.members);
      setTeamOwnerId(serverData.ownerId);
      
      lastServerDataRef.current = serverData;
      lastServerTeamIdRef.current = currentTeamId;
      // Do not return here, continue to self-healing logic
    }

    // Check what's different between server and our LAST known server state
    const isLocalPlayersDifferent = lastServerDataRef.current && JSON.stringify(players) !== JSON.stringify(lastServerDataRef.current.players);
    const isLocalTournamentsDifferent = lastServerDataRef.current && JSON.stringify(tournaments) !== JSON.stringify(lastServerDataRef.current.tournaments);
    const isLocalFormationsDifferent = lastServerDataRef.current && JSON.stringify(savedFormations) !== JSON.stringify(lastServerDataRef.current.formations);
    const isLocalNameDifferent = lastServerDataRef.current && teamName !== lastServerDataRef.current.name;
    const isLocalGenderDifferent = lastServerDataRef.current && teamGender !== lastServerDataRef.current.gender;
    const isLocalRegionDifferent = lastServerDataRef.current && (teamProvince !== lastServerDataRef.current.region.province || teamCity !== lastServerDataRef.current.region.cityDistrict);
    const isLocalMatchDifferent = lastServerDataRef.current && JSON.stringify(currentMatch) !== JSON.stringify(lastServerDataRef.current.currentMatch);
    const isLocalSetDifferent = lastServerDataRef.current && currentSet !== lastServerDataRef.current.currentSet;
    const isLocalAuthorizedRecordersDifferent = lastServerDataRef.current && JSON.stringify(authorizedRecorders) !== JSON.stringify(lastServerDataRef.current.authorizedRecorders);
    const isLocalMembersDifferent = lastServerDataRef.current && JSON.stringify(members) !== JSON.stringify(lastServerDataRef.current.members);
    const isLocalNoticesDifferent = lastServerDataRef.current && JSON.stringify(notices) !== JSON.stringify(lastServerDataRef.current.notices);

    // Update local state ONLY if it hasn't been modified locally
    if (!isLocalPlayersDifferent) setPlayers(prev => JSON.stringify(prev) !== JSON.stringify(serverData.players) ? serverData.players : prev);
    if (!isLocalTournamentsDifferent) setTournaments(prev => JSON.stringify(prev) !== JSON.stringify(serverData.tournaments) ? serverData.tournaments : prev);
    if (!isLocalFormationsDifferent) setSavedFormations(prev => JSON.stringify(prev) !== JSON.stringify(serverData.formations) ? serverData.formations : prev);
    if (!isLocalNameDifferent) setTeamName(prev => prev !== serverData.name ? serverData.name : prev);
    if (!isLocalMatchDifferent) setCurrentMatch(prev => JSON.stringify(prev) !== JSON.stringify(serverData.currentMatch) ? serverData.currentMatch : prev);
    if (!isLocalSetDifferent) setCurrentSet(prev => prev !== serverData.currentSet ? serverData.currentSet : prev);
    if (!isLocalAuthorizedRecordersDifferent) setAuthorizedRecorders(prev => JSON.stringify(prev) !== JSON.stringify(serverData.authorizedRecorders) ? serverData.authorizedRecorders : prev);
    if (!isLocalMembersDifferent) setMembers(prev => JSON.stringify(prev) !== JSON.stringify(serverData.members) ? serverData.members : prev);
    if (!isLocalNoticesDifferent) setNotices(prev => JSON.stringify(prev) !== JSON.stringify(serverData.notices) ? serverData.notices : prev);
    
    setTeamOwnerId(serverData.ownerId);

    // Update team members list
    const memberNames = serverData.memberNames;
    const memberEmails = serverData.memberEmails;
    const membersList = serverData.members;
    
    // Self-healing: if current user is owner or member but missing from emails/names, add them
    if (user?.uid && membersList.includes(user.uid) && (!memberEmails[user.uid] || !memberNames[user.uid])) {
      const updatedEmails = { ...memberEmails };
      const updatedNames = { ...memberNames };
      let changed = false;
      
      if (!updatedEmails[user.uid]) {
        updatedEmails[user.uid] = user.email || '';
        changed = true;
      }
      if (!updatedNames[user.uid]) {
        updatedNames[user.uid] = user.email?.split('@')[0] || '멤버';
        changed = true;
      }
      
      if (changed) {
        safeUpdateDoc(doc(db, 'teams', currentTeamId), {
          memberEmails: updatedEmails,
          memberNames: updatedNames
        });
      }
    }

    // Update the "last known server state" ref
    lastServerDataRef.current = serverData;
  }, [rawServerData, currentTeamId, user]);

  // Write to DB when local state changes
  useEffect(() => {
    if (!currentTeamId || !lastServerDataRef.current || lastServerTeamIdRef.current !== currentTeamId || !hasRecordingPermission) return;
    
    const hasLocalChanges = 
      JSON.stringify(players) !== JSON.stringify(lastServerDataRef.current.players) || 
      JSON.stringify(tournaments) !== JSON.stringify(lastServerDataRef.current.tournaments) || 
      JSON.stringify(savedFormations) !== JSON.stringify(lastServerDataRef.current.formations) || 
      teamName !== lastServerDataRef.current.name ||
      teamGender !== lastServerDataRef.current.gender ||
      teamProvince !== lastServerDataRef.current.region.province ||
      teamCity !== lastServerDataRef.current.region.cityDistrict ||
      JSON.stringify(currentMatch) !== JSON.stringify(lastServerDataRef.current.currentMatch) ||
      currentSet !== lastServerDataRef.current.currentSet ||
      JSON.stringify(authorizedRecorders) !== JSON.stringify(lastServerDataRef.current.authorizedRecorders) ||
      JSON.stringify(notices) !== JSON.stringify(lastServerDataRef.current.notices) ||
      JSON.stringify(members) !== JSON.stringify(lastServerDataRef.current.members);

    if (hasLocalChanges) {
      const timer = setTimeout(async () => {
        // Re-check conditions
        if (!currentTeamId || !lastServerDataRef.current || lastServerTeamIdRef.current !== currentTeamId || !hasRecordingPermission) return;

        try {
          const updateData: any = {};
          const lastData = lastServerDataRef.current;

          if (JSON.stringify(players) !== JSON.stringify(lastData.players)) updateData.players = players;
          if (JSON.stringify(tournaments) !== JSON.stringify(lastData.tournaments)) updateData.tournaments = tournaments;
          if (JSON.stringify(savedFormations) !== JSON.stringify(lastData.formations)) updateData.formations = savedFormations;
          if (teamName !== lastData.name) updateData.name = teamName;
          if (teamGender !== lastData.gender) updateData.gender = teamGender;
          if (teamProvince !== lastData.region.province || teamCity !== lastData.region.cityDistrict) {
            updateData.region = { province: teamProvince, cityDistrict: teamCity.trim() };
          }
          if (JSON.stringify(currentMatch) !== JSON.stringify(lastData.currentMatch)) updateData.currentMatch = currentMatch;
          if (currentSet !== lastData.currentSet) updateData.currentSet = currentSet;
          if (JSON.stringify(authorizedRecorders) !== JSON.stringify(lastData.authorizedRecorders)) updateData.authorizedRecorders = authorizedRecorders;
          if (JSON.stringify(notices) !== JSON.stringify(lastData.notices)) updateData.notices = notices;
          if (JSON.stringify(members) !== JSON.stringify(lastData.members)) updateData.members = members;

          if (Object.keys(updateData).length > 0) {
            const cleanedData = cleanUndefined(updateData);
            await safeUpdateDoc(doc(db, 'teams', currentTeamId), cleanedData);
            
            // Update lastServerDataRef to reflect what we just wrote
            lastServerDataRef.current = {
              ...lastServerDataRef.current,
              ...cleanedData
            };
          }
        } catch (error) {
          // Error already logged by safeUpdateDoc
        }
      }, 1500); 
      return () => clearTimeout(timer);
    }
  }, [players, tournaments, savedFormations, teamName, teamGender, teamProvince, teamCity, currentMatch, currentSet, currentTeamId, authorizedRecorders, teamOwnerId, members, notices]);

  const handleLogin = async () => {
    toast.info('로그인을 시도합니다...');
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      // Ensure user document exists
      try {
        const userDoc = await getDocFromServer(doc(db, 'users', user.uid));
        if (!userDoc.exists()) {
          await safeSetDoc(doc(db, 'users', user.uid), {
            uid: user.uid,
            email: user.email || ''
          } as any);
        }
      } catch (error) {
        // Error handled by safeSetDoc
      }
      toast.success('로그인되었습니다.');
    } catch (error) {
      console.error("Login failed:", error);
      toast.error('로그인에 실패했습니다.');
    }
  };

  const handleDeleteTeam = async (teamId: string) => {
    if (!user) return;
    toast.info('팀을 삭제하는 중...');
    try {
      // 1. Delete team document
      await safeDeleteDoc(doc(db, 'teams', teamId));
      
      // 2. Update user's teamIds
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (userDoc.exists()) {
        const userData = userDoc.data();
        const teamIds = (userData.teamIds || []).filter((id: string) => id !== teamId);
        const lastTeamId = userData.lastTeamId === teamId ? (teamIds[0] || null) : userData.lastTeamId;
        
        await safeUpdateDoc(doc(db, 'users', user.uid), {
          teamIds,
          lastTeamId
        });
      }
      
      toast.success('팀이 완전히 삭제되었습니다.');
      if (currentTeamId === teamId) {
        clearTeamState();
        setCurrentTeamId(null);
      }
      setIsDeleteTeamModalOpen(false);
      setTeamToManage(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `teams/${teamId}`);
      toast.error('팀 삭제에 실패했습니다.');
    }
  };

  const handleLeaveTeam = async (teamId: string) => {
    if (!user) return;
    toast.info('팀에서 나가는 중...');
    try {
      // 1. Remove user from team members
      const teamDoc = await getDoc(doc(db, 'teams', teamId));
      if (teamDoc.exists()) {
        const teamData = teamDoc.data();
        const members = (teamData.members || []).filter((uid: string) => uid !== user.uid);
        const memberEmails = { ...teamData.memberEmails };
        delete memberEmails[user.uid];
        const memberNames = { ...teamData.memberNames };
        delete memberNames[user.uid];
        const authorizedRecorders = (teamData.authorizedRecorders || []).filter((uid: string) => uid !== user.uid);
        
        await safeUpdateDoc(doc(db, 'teams', teamId), {
          members,
          memberEmails,
          memberNames,
          authorizedRecorders
        });
      }
      
      // 2. Update user's teamIds
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (userDoc.exists()) {
        const userData = userDoc.data();
        const teamIds = (userData.teamIds || []).filter((id: string) => id !== teamId);
        const lastTeamId = userData.lastTeamId === teamId ? (teamIds[0] || null) : userData.lastTeamId;
        
        await safeUpdateDoc(doc(db, 'users', user.uid), {
          teamIds,
          lastTeamId
        });
      }
      
      toast.success('팀에서 탈퇴했습니다.');
      if (currentTeamId === teamId) {
        clearTeamState();
        setCurrentTeamId(null);
      }
      setIsDeleteTeamModalOpen(false);
      setIsTeamSettingsModalOpen(false);
      setTeamToManage(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `teams/${teamId}`);
      toast.error('팀 탈퇴에 실패했습니다.');
    }
  };

  const handleRestoreTeamData = async () => {
    if (!currentTeamId || !user || !hasManagementPermission) return;
    
    toast.info('팀 데이터를 복구하는 중...');
    try {
      const teamDoc = await getDoc(doc(db, 'teams', currentTeamId));
      if (teamDoc.exists()) {
        const teamData = teamDoc.data();
        const members = teamData.members || [];
        const memberEmails = teamData.memberEmails || {};
        const memberNames = teamData.memberNames || {};
        
        // Ensure owner is in members
        if (!members.includes(teamOwnerId!)) {
          members.push(teamOwnerId!);
        }
        
        // Ensure owner is in emails/names
        if (!memberEmails[teamOwnerId!]) {
          memberEmails[teamOwnerId!] = user.email || '';
        }
        if (!memberNames[teamOwnerId!]) {
          memberNames[teamOwnerId!] = user.email?.split('@')[0] || '방장';
        }
        
        await safeUpdateDoc(doc(db, 'teams', currentTeamId), {
          members: [...new Set(members)],
          memberEmails,
          memberNames
        });
        
        toast.success('팀 데이터가 복구되었습니다. 멤버들이 다시 표시됩니다.');
      }
    } catch (error) {
      toast.error('데이터 복구에 실패했습니다.');
    }
  };

  const saveMatchToDb = async (match: Match, records: StatRecord[]) => {
    if (!currentTeamId) return;

    try {
      // Save Match
      await safeSetDoc(doc(db, 'teams', currentTeamId, 'matches', match.id), {
        ...match,
        updatedAt: Timestamp.now()
      } as any);

      // Save Records (batch-like)
      for (const record of records) {
        const recordId = `${record.playerId}_${record.matchId}_${record.setNumber}`;
        await safeSetDoc(doc(db, 'teams', currentTeamId, 'records', recordId), record as any);
      }
      
      console.log("Match saved to DB successfully");
      toast.success('데이터가 클라우드에 저장되었습니다.');
    } catch (error) {
      console.error("Error in saveMatchToDb:", error);
      toast.error('데이터 저장에 실패했습니다.');
      throw error; // Re-throw to handle in UI
    }
  };

  // Player Management
  const [isAddingPlayer, setIsAddingPlayer] = useState(false);
  const [newPlayerName, setNewPlayerName] = useState('');
  const [newPlayerNumber, setNewPlayerNumber] = useState<string>('');
  const [newPlayerIsPro, setNewPlayerIsPro] = useState(false);
  const [newPlayerHasPaidFees, setNewPlayerHasPaidFees] = useState(false);

  const handleAddPlayer = () => {
    if (!hasManagementPermission) {
      toast.error('팀 관리자만 선수를 추가할 수 있습니다.');
      return;
    }
    const num = parseInt(newPlayerNumber);
    if (!newPlayerName || isNaN(num) || num <= 0) {
      toast.error('이름과 올바른 등번호를 입력해주세요.');
      return;
    }
    
    // Default positions (Middle)
    const x = 50, y = 45;

    const playersOnCourt = (players || []).filter(p => p.onCourt).length;

    const newPlayer: Player = {
      id: `player-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name: newPlayerName,
      number: num,
      line: 5, // Default to Middle
      subPos: 'C',
      x,
      y,
      onCourt: playersOnCourt < 9,
      isPro: newPlayerIsPro,
      hasPaidFees: newPlayerHasPaidFees
    };

    setPlayers(prev => [...(prev || []), newPlayer]);
    
    setIsAddingPlayer(false);
    setNewPlayerName('');
    setNewPlayerNumber('');
    setNewPlayerIsPro(false);
    setNewPlayerHasPaidFees(false);
  };

  const [newNoticeContent, setNewNoticeContent] = useState('');
  const [isAddingNotice, setIsAddingNotice] = useState(false);

  const handleAddNotice = () => {
    if (!hasRecordingPermission) {
      toast.error('공지사항 작성 권한이 없습니다.');
      return;
    }
    if (!newNoticeContent.trim()) {
      toast.error('공지 내용을 입력해주세요.');
      return;
    }

    const newNotice = {
      id: `notice-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      content: newNoticeContent.trim(),
      createdAt: new Date().toISOString(),
      authorId: user?.uid || '',
      authorName: userName || '멤버'
    };

    setNotices(prev => [newNotice, ...(prev || [])]);
    setNewNoticeContent('');
    setIsAddingNotice(false);
    toast.success('공지사항이 등록되었습니다.');
  };

  const handleDeleteNotice = (id: string) => {
    if (!hasRecordingPermission) {
      toast.error('공지사항 삭제 권한이 없습니다.');
      return;
    }
    setNotices(prev => (prev || []).filter(n => n.id !== id));
    toast.success('공지사항이 삭제되었습니다.');
  };

  const handleDeletePlayer = (id: string) => {
    if (!hasManagementPermission) {
      toast.error('팀 관리자만 선수를 삭제할 수 있습니다.');
      return;
    }
    setPlayers(prev => prev.filter(p => p.id !== id));
  };

  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);
  const [editPlayerName, setEditPlayerName] = useState('');
  const [editPlayerNumber, setEditPlayerNumber] = useState<string>('');
  const [editPlayerIsPro, setEditPlayerIsPro] = useState(false);
  const [editPlayerHasPaidFees, setEditPlayerHasPaidFees] = useState(false);

  const startEditing = (player: Player) => {
    setEditingPlayerId(player.id);
    setEditPlayerName(player.name);
    setEditPlayerNumber(player.number.toString());
    setEditPlayerIsPro(player.isPro || false);
    setEditPlayerHasPaidFees(player.hasPaidFees || false);
  };

  const handleUpdatePlayer = () => {
    if (!hasManagementPermission) {
      toast.error('팀 관리자만 선수 정보를 수정할 수 있습니다.');
      return;
    }
    const num = parseInt(editPlayerNumber);
    if (!editPlayerName || isNaN(num) || num <= 0) {
      return;
    }

    setPlayers(prev => prev.map(p => 
      p.id === editingPlayerId 
        ? { ...p, name: editPlayerName, number: num, isPro: editPlayerIsPro, hasPaidFees: editPlayerHasPaidFees } 
        : p
    ));

    setEditingPlayerId(null);
  };

  const handleSubstitute = (onCourtId: string, benchId: string) => {
    setPlayers(prev => {
      const onCourtPlayer = prev.find(p => p.id === onCourtId);
      const benchPlayer = prev.find(p => p.id === benchId);

      if (!onCourtPlayer || !benchPlayer) return prev;

      return prev.map(p => {
        if (p.id === onCourtId) {
          return { ...p, onCourt: false };
        }
        if (p.id === benchId) {
          return { 
            ...p, 
            onCourt: true, 
            x: onCourtPlayer.x, 
            y: onCourtPlayer.y,
            line: onCourtPlayer.line,
            subPos: onCourtPlayer.subPos
          };
        }
        return p;
      });
    });

    setIsSubstituting(false);
    setSelectedPlayerId(benchId);
  };

  // Handle Match Start
  const startMatch = async (opponent: string, tournamentId: string, leagueId?: string, opponentTeamId?: string) => {
    const newMatch: Match = {
      id: `match-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      date: new Date().toISOString().split('T')[0],
      opponent,
      opponentTeamId: opponentTeamId || null,
      tournamentId,
      leagueId: leagueId || null,
      setScores: []
    };
    
    // Reset all players to off-court for the new match
    setPlayers(prev => prev.map(p => ({ ...p, onCourt: false })));
    
    setMatches(prev => [...prev, newMatch]);
    setCurrentMatch(newMatch);
    setCurrentSet(1);
    
    // Initialize records for the new match
    const initialRecords: StatRecord[] = players.map(p => ({
      id: `record-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      playerId: p.id,
      matchId: newMatch.id,
      setNumber: 1,
      attackKill: 0,
      attackError: 0,
      attackBlocked: 0,
      attackRebound: 0,
      serveAce: 0,
      serveError: 0,
      serveSuccess: 0,
      blockKill: 0,
      blockSuccess: 0,
      digSuccess: 0,
      digFail: 0,
      receiveExcellent: 0,
      receiveSuccess: 0,
      receiveFail: 0,
      netError: 0,
      lineOut: 0,
      otherError: 0,
      setAssist: 0,
      setError: 0,
      clutchPoints: 0,
    }));
    // Ensure we don't have duplicates for this match in state
    setAllRecords(prev => {
      const filtered = prev.filter(r => r.matchId !== newMatch.id);
      return [...filtered, ...initialRecords];
    });

    // Sync initial records to DB if in team context
    if (currentTeamId) {
      try {
        for (const record of initialRecords) {
          const recordId = `${record.playerId}_${record.matchId}_${record.setNumber}`;
          await safeSetDoc(doc(db, 'teams', currentTeamId, 'records', recordId), record as any);
        }
      } catch (error) {
        // Error handled by safeSetDoc
      }
    }

    setView('match');
  };

  // Initialize records for new set
  useEffect(() => {
    if (currentMatch && currentSet > 1) {
      const createNextSetRecords = async () => {
        // Use functional update to check existence safely and avoid race conditions
        setAllRecords(prev => {
          const setExists = prev.some(r => r.matchId === currentMatch.id && r.setNumber === currentSet);
          if (setExists) return prev;

          const newSetRecords: StatRecord[] = players.map(p => ({
            id: `record-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            playerId: p.id,
            matchId: currentMatch.id,
            setNumber: currentSet,
            attackKill: 0, attackError: 0, attackBlocked: 0, attackRebound: 0,
            serveAce: 0, serveError: 0, serveSuccess: 0,
            blockKill: 0, blockSuccess: 0,
            digSuccess: 0, digFail: 0,
            receiveExcellent: 0, receiveSuccess: 0, receiveFail: 0,
            netError: 0, lineOut: 0, otherError: 0,
            setAssist: 0, setError: 0,
            clutchPoints: 0,
          }));

          // Side effect: Sync to DB
          if (currentTeamId) {
            newSetRecords.forEach(record => {
              const recordId = `${record.playerId}_${record.matchId}_${record.setNumber}`;
              safeSetDoc(doc(db, 'teams', currentTeamId, 'records', recordId), record as any);
            });
          }

          return [...prev, ...newSetRecords];
        });
      };
      createNextSetRecords();
    }
  }, [currentSet, currentMatch, players, currentTeamId]);

  const undoLastAction = async () => {
    if (actionHistory.length === 0 || !currentMatch) return;
    
    if (!hasRecordingPermission) {
      toast.error('기록 권한이 없습니다.');
      return;
    }

    const lastAction = actionHistory[actionHistory.length - 1];
    const { playerId, statKey, matchId, setNumber, clutchPointAdded } = lastAction;

    setAllRecords(prev => {
      const next = prev.map(r => {
        if (r.playerId === playerId && r.matchId === matchId && r.setNumber === setNumber) {
          let updated = { ...r, [statKey]: Math.max(0, (r[statKey] || 0) - 1) };
          if (clutchPointAdded) {
            updated = { ...updated, clutchPoints: Math.max(0, (updated.clutchPoints || 0) - 1) };
          }
          
          // Sync this specific record update to DB
          if (currentTeamId) {
            const recordId = `${updated.playerId}_${updated.matchId}_${updated.setNumber}`;
            safeSetDoc(doc(db, 'teams', currentTeamId, 'records', recordId), updated);
          }
          
          return updated;
        }
        return r;
      });
      
      // Sync the entire match state to DB to ensure consistency
      if (user) {
        const matchRecords = next.filter(r => r.matchId === currentMatch.id);
        saveMatchToDb(currentMatch, matchRecords);
      }
      
      return next;
    });

    setActionHistory(prev => prev.slice(0, -1));
    toast.success('마지막 기록이 취소되었습니다.');
  };

  const resetAllRecords = async () => {
    if (!currentMatch) return;
    
    if (!hasRecordingPermission) {
      toast.error('기록 권한이 없습니다.');
      return;
    }

    // Reset all records for the current match and set
    const nextRecords = allRecords.map(r => {
      if (r.matchId === currentMatch.id && r.setNumber === currentSet) {
        return {
          ...r,
          attackKill: 0, attackError: 0, attackBlocked: 0, attackRebound: 0,
          serveAce: 0, serveError: 0, serveSuccess: 0,
          blockKill: 0, blockSuccess: 0,
          digSuccess: 0, digFail: 0,
          receiveExcellent: 0, receiveSuccess: 0, receiveFail: 0,
          netError: 0, lineOut: 0, otherError: 0,
          setAssist: 0, setError: 0,
          clutchPoints: 0,
        };
      }
      return r;
    });
    
    setAllRecords(nextRecords);
    setActionHistory([]); // Clear history as well
    setIsResetAllModalOpen(false);
    toast.success('현재 세트의 모든 기록이 초기화되었습니다.');
    
    // Sync to DB if logged in
    if (user) {
      const matchRecords = nextRecords.filter(r => r.matchId === currentMatch.id);
      await saveMatchToDb(currentMatch, matchRecords);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        if (view === 'match' && actionHistory.length > 0) {
          e.preventDefault();
          undoLastAction();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [actionHistory, view, hasRecordingPermission, currentMatch]);

  const handleRecord = async (key: StatKey, delta: number = 1) => {
    if (isEditMode || !currentMatch) return;
    
    if (!hasRecordingPermission) {
      toast.error('기록 권한이 없습니다.');
      return;
    }
    
    if (selectedPlayerId) {
      setAllRecords(prev => {
        const existingIndex = prev.findIndex(r => r.playerId === selectedPlayerId && r.matchId === currentMatch.id && r.setNumber === currentSet);
        let targetRecord: StatRecord;
        let nextRecords = [...prev];

        if (existingIndex === -1) {
          targetRecord = {
            id: `record-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            playerId: selectedPlayerId,
            matchId: currentMatch.id,
            setNumber: currentSet,
            attackKill: 0, attackError: 0, attackBlocked: 0, attackRebound: 0,
            serveAce: 0, serveError: 0, serveSuccess: 0,
            blockKill: 0, blockSuccess: 0,
            digSuccess: 0, digFail: 0,
            receiveExcellent: 0, receiveSuccess: 0, receiveFail: 0,
            netError: 0, lineOut: 0, otherError: 0,
            setAssist: 0, setError: 0,
            clutchPoints: 0,
          };
          nextRecords.push(targetRecord);
        } else {
          targetRecord = prev[existingIndex];
        }

        const newValue = Math.max(0, (targetRecord[key as keyof StatRecord] as number || 0) + delta);
        let updatedRecord = { ...targetRecord, [key]: newValue };
        let clutchPointAdded = false;
        
        if (delta > 0 && (key === 'attackKill' || key === 'serveAce' || key === 'blockKill') && ourScore >= 20) {
          updatedRecord = { ...updatedRecord, clutchPoints: (updatedRecord.clutchPoints || 0) + 1 };
          clutchPointAdded = true;
        }

        if (existingIndex === -1) {
          nextRecords[nextRecords.length - 1] = updatedRecord;
        } else {
          nextRecords[existingIndex] = updatedRecord;
        }

        if (delta > 0) {
          setActionHistory(h => [...h, {
            playerId: selectedPlayerId!,
            statKey: key,
            matchId: currentMatch.id,
            setNumber: currentSet,
            clutchPointAdded
          }].slice(-20));
        }

        // Sync to DB immediately
        if (currentTeamId) {
          const recordId = `${updatedRecord.playerId}_${updatedRecord.matchId}_${updatedRecord.setNumber}`;
          safeSetDoc(doc(db, 'teams', currentTeamId, 'records', recordId), updatedRecord);
          
          // Also update the match in DB to keep it in sync
          saveMatchToDb(currentMatch, nextRecords.filter(r => r.matchId === currentMatch.id));
        }

        return nextRecords;
      });
      setPendingAction(null);
    } else {
      // Flow B: No player selected, set as pending action
      // For pending action, we only support incrementing (+1)
      if (delta > 0) {
        setPendingAction(prev => prev === key ? null : key);
      }
    }
  };

  const handlePlayerClick = async (id: string) => {
    if (isEditMode) {
      setSelectedPlayerId(id);
      return;
    }

    if (pendingAction && !hasRecordingPermission) {
      toast.error('기록 권한이 없습니다.');
      setPendingAction(null);
      return;
    }

    if (pendingAction && currentMatch) {
      setAllRecords(prev => {
        const existingIndex = prev.findIndex(r => r.playerId === id && r.matchId === currentMatch.id && r.setNumber === currentSet);
        let targetRecord: StatRecord;
        let nextRecords = [...prev];

        if (existingIndex === -1) {
          targetRecord = {
            id: `record-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            playerId: id,
            matchId: currentMatch.id,
            setNumber: currentSet,
            attackKill: 0, attackError: 0, attackBlocked: 0, attackRebound: 0,
            serveAce: 0, serveError: 0, serveSuccess: 0,
            blockKill: 0, blockSuccess: 0,
            digSuccess: 0, digFail: 0,
            receiveExcellent: 0, receiveSuccess: 0, receiveFail: 0,
            netError: 0, lineOut: 0, otherError: 0,
            setAssist: 0, setError: 0,
            clutchPoints: 0,
          };
          nextRecords.push(targetRecord);
        } else {
          targetRecord = prev[existingIndex];
        }

        const key = pendingAction;
        const newValue = Math.max(0, (targetRecord[key as keyof StatRecord] as number || 0) + 1);
        let updatedRecord = { ...targetRecord, [key]: newValue };
        let clutchPointAdded = false;

        if ((key === 'attackKill' || key === 'serveAce' || key === 'blockKill') && ourScore >= 20) {
          updatedRecord = { ...updatedRecord, clutchPoints: (updatedRecord.clutchPoints || 0) + 1 };
          clutchPointAdded = true;
        }

        if (existingIndex === -1) {
          nextRecords[nextRecords.length - 1] = updatedRecord;
        } else {
          nextRecords[existingIndex] = updatedRecord;
        }

        setActionHistory(h => [...h, {
          playerId: id,
          statKey: key,
          matchId: currentMatch.id,
          setNumber: currentSet,
          clutchPointAdded
        }].slice(-20));

        // Sync to DB immediately
        if (currentTeamId) {
          const recordId = `${updatedRecord.playerId}_${updatedRecord.matchId}_${updatedRecord.setNumber}`;
          safeSetDoc(doc(db, 'teams', currentTeamId, 'records', recordId), updatedRecord);
          
          // Also update the match in DB
          saveMatchToDb(currentMatch, nextRecords.filter(r => r.matchId === currentMatch.id));
        }

        return nextRecords;
      });
      
      setPendingAction(null);
      setSelectedPlayerId(id);
    } else {
      // Flow A: Select player for next action or substitution
      // Allow deselecting by clicking the same player
      setSelectedPlayerId(prev => prev === id ? null : id);
    }
  };

  const selectedPlayer = useMemo(() => 
    players.find(p => p.id === selectedPlayerId), 
    [players, selectedPlayerId]
  );

  const currentPlayerRecord = useMemo(() => 
    allRecords.find(r => 
      r.playerId === selectedPlayerId && 
      r.matchId === currentMatch?.id && 
      r.setNumber === currentSet
    ),
  [allRecords, selectedPlayerId, currentMatch, currentSet]);

  const handlePlayerMove = (id: string, x: number, y: number) => {
    setPlayers(prev => prev.map(p => {
      if (p.id === id) {
        let line: Line = 5;
        if (y < 33) line = 1;
        else if (y > 66) line = 3;
        return { ...p, x, y, line };
      }
      return p;
    }));
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const playerId = e.dataTransfer.getData('playerId');
    if (!playerId) return;

    if (constraintsRef.current) {
      const rect = constraintsRef.current.getBoundingClientRect();
      const x = Math.max(2, Math.min(98, ((e.clientX - rect.left) / rect.width) * 100));
      const y = Math.max(2, Math.min(98, ((e.clientY - rect.top) / rect.height) * 100));
      
      // Check if court is full (max 9 players)
      if (players.filter(p => p.onCourt).length >= 9) {
        toast.error("코트에는 최대 9명까지만 배치할 수 있습니다.");
        return;
      }

      setPlayers(prev => prev.map(p => {
        if (p.id === playerId) {
          let line: Line = 5;
          if (y < 33) line = 1;
          else if (y > 66) line = 3;
          return { ...p, onCourt: true, x, y, line };
        }
        return p;
      }));
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleCourtClick = (e: React.MouseEvent) => {
    if (!isEditMode || !constraintsRef.current) return;
    
    // Check if we clicked on a player (bubble prevention)
    if ((e.target as HTMLElement).closest('.court-player-node')) return;

    // If a player is selected, move them to the clicked position
    if (selectedPlayerId) {
      const rect = constraintsRef.current.getBoundingClientRect();
      const x = Math.max(2, Math.min(98, ((e.clientX - rect.left) / rect.width) * 100));
      const y = Math.max(2, Math.min(98, ((e.clientY - rect.top) / rect.height) * 100));
      
      handlePlayerMove(selectedPlayerId, x, y);
    }
  };

  // Special Features (Nicknames) Calculation
  const getSpecialFeatures = (
    stats: any, 
    allPlayersStats: any[], 
    teamAvgStats: any,
    radarScores: any
  ) => {
    const features: { emoji: string, title: string, category: string, desc: string }[] = [];
    
    // Helper to check if player is 1st in a metric
    const isFirst = (metric: string) => {
      return allPlayersStats.every(p => (p[metric] || 0) <= (stats[metric] || 0)) && (stats[metric] || 0) > 0;
    };

    // Helper to check if player is top N%
    const isTopPercent = (metric: string, percent: number) => {
      const values = allPlayersStats.map(p => p[metric] || 0).sort((a, b) => b - a);
      const thresholdIndex = Math.max(0, Math.floor(values.length * (percent / 100)));
      return (stats[metric] || 0) >= values[thresholdIndex] && (stats[metric] || 0) > 0;
    };

    // 🔱 압도적 지배자 (Dominators)
    const attackPlusServe = stats.attackKill + stats.serveAce;
    const isTopAttackPlusServe = allPlayersStats.every(p => (p.attackKill + p.serveAce) <= attackPlusServe) && attackPlusServe > 0;
    if (isTopAttackPlusServe) features.push({ emoji: "🔱", title: "태양의 에이스", category: "Dominators", desc: "공격+서브 1위 (팀의 상징)" });

    const blockPlusToss = stats.blockKill + stats.setAssist;
    const isTopBlockPlusToss = allPlayersStats.every(p => (p.blockKill + p.setAssist) <= blockPlusToss) && blockPlusToss > 0;
    if (isTopBlockPlusToss) features.push({ emoji: "🔱", title: "네트의 사령관", category: "Dominators", desc: "블로킹+토스 1위 (전술의 핵)" });

    if (isTopPercent('receiveEff', 15) && isTopPercent('digPerSet', 15) && radarScores.stability >= 80) {
      features.push({ emoji: "🔱", title: "무결점 수호신", category: "Dominators", desc: "리시브+디그+안정성 모두 상위권 (철벽)" });
    }

    const totalAttackAttempts = stats.attackKill + stats.attackError + stats.attackBlocked + stats.attackRebound;
    const isTopAttackAttempts = allPlayersStats.every(p => {
      const pAttempts = p.attackKill + p.attackError + p.attackBlocked + p.attackRebound;
      return pAttempts <= totalAttackAttempts;
    }) && totalAttackAttempts > 0;
    if (isTopAttackAttempts && Number(stats.attackSuccessRate) < teamAvgStats.attackSuccessRate) {
      features.push({ emoji: "🔱", title: "코트의 폭군", category: "Dominators", desc: "공격 시도 횟수 압도적 1위 (분위기 메이커)" });
    }

    // 🏹 공격 특화 (Sharpshooters)
    if (isFirst('serveAce')) features.push({ emoji: "🏹", title: "서브 아티스트", category: "Sharpshooters", desc: "서브 에이스 팀 내 1위" });
    if (radarScores.attackPower > 80 && stats.attackError > teamAvgStats.attackError) {
      features.push({ emoji: "🏹", title: "직선타 마스터", category: "Sharpshooters", desc: "화끈한 공격력을 가진 거포" });
    }

    // 🛡️ 수비 & 살림 (Guardians)
    const digRate = stats.digSuccess / (stats.digSuccess + stats.digFail || 1);
    const isTopDigRate = allPlayersStats.every(p => {
      const pRate = p.digSuccess / (p.digSuccess + p.digFail || 1);
      return pRate <= digRate;
    }) && (stats.digSuccess + stats.digFail) >= 5;
    if (isTopDigRate) features.push({ emoji: "🛡️", title: "인간 청소기", category: "Guardians", desc: "디그 성공률 팀 내 1위" });

    const receiveExRate = stats.receiveExcellent / (stats.totalReceive || 1);
    const isTopReceiveExRate = allPlayersStats.every(p => {
      const pRate = p.receiveExcellent / (p.totalReceive || 1);
      return pRate <= receiveExRate;
    }) && stats.totalReceive >= 5;
    if (isTopReceiveExRate) features.push({ emoji: "🛡️", title: "서브 리시브 장인", category: "Guardians", desc: "리시브 정확도 팀 내 1위" });

    if (isFirst('blockSuccess')) features.push({ emoji: "🛡️", title: "블로킹 벽돌공", category: "Guardians", desc: "유효 블로킹 횟수 1위" });
    
    if (radarScores.dig + radarScores.receive > radarScores.attackPower + 40) {
      features.push({ emoji: "🛡️", title: "후위의 지배자", category: "Guardians", desc: "수비 지표가 공격보다 압도적으로 높음" });
    }

    // ⚙️ 연결 & 조율 (Engineers)
    const setRate = stats.setAssist / (stats.setAssist + stats.setError || 1);
    const isTopSetRate = allPlayersStats.every(p => {
      const pRate = p.setAssist / (p.setAssist + p.setError || 1);
      return pRate <= setRate;
    }) && stats.setAssist >= 5;
    if (isTopSetRate) features.push({ emoji: "⚙️", title: "황금 손가락", category: "Engineers", desc: "토스 성공률이 가장 높은 세터형" });
    if (isTopSetRate && stats.setError === 0) features.push({ emoji: "⚙️", title: "코트의 마술사", category: "Engineers", desc: "범실 없는 완벽한 조율사" });

    if (radarScores.contribution > 85 && stats.totalErrors < teamAvgStats.totalErrors * 0.5) {
      features.push({ emoji: "⚙️", title: "전술 가이드", category: "Engineers", desc: "기여도가 높고 범실이 적은 브레인" });
    }

    const totalTouches = stats.totalTouches;
    if (allPlayersStats.every(p => p.totalTouches <= totalTouches) && totalTouches > 0) {
      features.push({ emoji: "⚙️", title: "코트의 심장", category: "Engineers", desc: "팀의 모든 연결의 시작점" });
    }

    // 💎 유니크 & 하이브리드 (Hybrids)
    const allRadarHigh = Object.values(radarScores).every((v: any) => v >= 70);
    if (allRadarHigh) features.push({ emoji: "💎", title: "올라운더 킹", category: "Hybrids", desc: "모든 지표가 우수한 만능 플레이어" });

    if (stats.receiveEff > 60 && stats.digPerSet > 3) {
      features.push({ emoji: "💎", title: "강철 리베로", category: "Hybrids", desc: "어떤 공도 놓치지 않는 철벽 수비" });
    }

    if (stats.totalPoints === 0 && radarScores.contribution > 80 && radarScores.stability > 80) {
      features.push({ emoji: "💎", title: "언성 히어로", category: "Hybrids", desc: "득점은 없지만 팀의 안정을 책임지는 영웅" });
    }

    if (totalTouches < teamAvgStats.totalTouches * 0.6 && radarScores.overallScore > teamAvgStats.overallScore) {
      features.push({ emoji: "💎", title: "조용한 강자", category: "Hybrids", desc: "적은 터치로도 높은 효율을 내는 선수" });
    }

    if (isFirst('totalReceive')) features.push({ emoji: "💎", title: "코트의 살림꾼", category: "Hybrids", desc: "리시브 범위가 가장 넓은 선수" });

    // 🌪️ 변칙 & 조커 (Jokers)
    if (radarScores.attackPower > 75 && radarScores.receive > 75) {
      features.push({ emoji: "🌪️", title: "수비형 거포", category: "Jokers", desc: "공격력과 리시브 능력을 모두 겸비" });
    }
    if (radarScores.receive > 75 && radarScores.serve > 75) {
      features.push({ emoji: "🌪️", title: "공격형 방패", category: "Jokers", desc: "수비수임에도 강력한 서브를 보유" });
    }

    // Fallback logic for players with no features
    if (features.length === 0) {
      if (stats.overallScore >= teamAvgStats.overallScore * 0.8) {
        features.push({ emoji: "💎", title: "성장형 올라운더", category: "Fallback", desc: "팀 평균에 근접한 잠재력을 가진 올라운더" });
      } else if (radarScores.stability > 0 || radarScores.contribution > 0) {
        features.push({ emoji: "🛡️", title: "조용한 헌신자", category: "Fallback", desc: "드러나지 않아도 팀을 위해 헌신하는 선수" });
      } else {
        features.push({ emoji: "✨", title: "코트의 숨은 원석", category: "Fallback", desc: "아직 다듬어지지 않은 무한한 가능성의 소유자" });
      }
    }

    return features;
  };

  // Salary and Tier Calculation
  const calculateSalary = (
    stats: any,
    history: any[],
    specialFeatures: any[],
    allPlayersStats: any[]
  ) => {
    const baseSalary = stats.overallScore * 10000;
    let premiumMultiplier = 1.0;
    const bonusDetails: string[] = [];

    // 2. Position Premium
    const legendTitles = ['태양의 에이스', '무결점 수호신', '네트의 사령관'];
    const rareTitles = ['코트의 마술사', '강철 리베로', '서브 아티스트', '인간 청소기', '황금 손가락', '올라운더 킹'];

    if (specialFeatures.some(f => legendTitles.includes(f.title))) {
      premiumMultiplier += 0.2;
      bonusDetails.push("전설 등급 칭호 보너스 (+20%)");
    } else if (specialFeatures.some(f => rareTitles.includes(f.title))) {
      premiumMultiplier += 0.1;
      bonusDetails.push("희귀 등급 칭호 보너스 (+10%)");
    }

    let finalSalary = baseSalary * premiumMultiplier;

    // 3. Volatility (Stock System)
    let volatilityMultiplier = 1.0;
    let volatilityText = "";
    let isLimitUp = false;
    let isLimitDown = false;

    const prevMatch = history.length > 1 ? history[history.length - 2] : null;
    const currentMatchScore = stats.overallScore;
    const prevMatchScore = prevMatch ? prevMatch.totalScore : currentMatchScore;

    // Limit Up
    const scoreDiff = currentMatchScore - prevMatchScore;
    const clutchPoints = stats.clutchPoints || 0;

    if (scoreDiff >= 15 || clutchPoints >= 2) {
      volatilityMultiplier = 1.3;
      isLimitUp = true;
      volatilityText = "🚨 [급등] 이적 시장 최대어 등극!";
    } 
    // Limit Down
    else if (scoreDiff <= -15 || ((stats.attackError + stats.serveError >= 5) && stats.attackSuccessRate < 20)) {
      volatilityMultiplier = 0.7;
      isLimitDown = true;
      volatilityText = "📉 거품 붕괴! 훈련 강도 상향 요망";
    }

    finalSalary *= volatilityMultiplier;

    // 4. Special Option Allowances
    let extraBonus = 0;
    
    // Iron Man (5 consecutive matches)
    if (history.length >= 5) {
      extraBonus += 500000;
      bonusDetails.push("철강왕 수당 (+500,000 CP)");
    }

    // Unsung Hero
    const digPlusBlockRebound = stats.digSuccess + stats.attackRebound;
    const isTopUnsung = stats.attackKill === 0 && allPlayersStats.every(p => (p.digSuccess + p.attackRebound) <= digPlusBlockRebound) && digPlusBlockRebound > 0;
    if (isTopUnsung) {
      extraBonus += 300000;
      bonusDetails.push("언성 히어로 수당 (+300,000 CP)");
    }

    // Impact Allowance
    const impactBonus = (stats.serveAce + stats.blockKill) * 50000;
    if (impactBonus > 0) {
      extraBonus += impactBonus;
      bonusDetails.push(`임팩트 수당 (+${impactBonus.toLocaleString()} CP)`);
    }

    finalSalary += extraBonus;

    // 5. Tier System
    let tier = "🌱 연습생";
    let tierColor = "text-green-500";
    let tierBg = "bg-green-500/10";

    if (finalSalary >= 8000000) {
      tier = "💎 언터처블";
      tierColor = "text-cyan-400";
      tierBg = "bg-cyan-400/10";
    } else if (finalSalary >= 5000000) {
      tier = "🥇 프랜차이즈 스타";
      tierColor = "text-yellow-500";
      tierBg = "bg-yellow-500/10";
    } else if (finalSalary >= 3000000) {
      tier = "🥈 주전 선수";
      tierColor = "text-gray-300";
      tierBg = "bg-gray-300/10";
    } else if (finalSalary >= 1000000) {
      tier = "🥉 로테이션 멤버";
      tierColor = "text-orange-500";
      tierBg = "bg-orange-500/10";
    }

    return {
      finalSalary: Math.floor(finalSalary),
      changeRate: Math.round((volatilityMultiplier - 1) * 100),
      isLimitUp,
      isLimitDown,
      volatilityText,
      bonusDetails,
      tier,
      tierColor,
      tierBg
    };
  };

  // Radar Data Calculation Helper
  const calculateRadarData = (stats: any, teamTotalAttackKill: number, teamAvgTScore: number = 65) => {
    const cap = (v: number) => Math.min(100, Math.max(0, v));
    const safeDiv = (n: number, d: number) => d === 0 ? 0 : n / d;

    const totalAttack = stats.attackKill + stats.attackError + stats.attackBlocked + stats.attackRebound;
    const totalReceive = stats.receiveExcellent + stats.receiveSuccess + stats.receiveFail;
    const totalServe = stats.serveAce + stats.serveError + stats.serveSuccess;
    const totalErrors = stats.attackError + stats.serveError + stats.setError + (stats.digFail * 0.4) + (stats.receiveFail * 0.4) + stats.netError + stats.lineOut + stats.otherError;
    const totalTouches = totalAttack + totalServe + stats.blockKill + stats.blockSuccess + stats.setAssist + stats.setError + stats.digSuccess + stats.digFail + totalReceive + stats.netError + stats.lineOut + stats.otherError;
    const setsPlayed = stats.setsPlayed || 1;

    const totalPositiveActions = stats.attackKill + stats.serveAce + stats.blockKill + stats.receiveExcellent + stats.receiveSuccess + stats.digSuccess + stats.setAssist + stats.blockSuccess;

    const scores = {
      attackPower: cap(safeDiv(stats.attackKill - stats.attackError, totalAttack) * 100),
      receive: cap(safeDiv(stats.receiveExcellent - stats.receiveFail, totalReceive) * 100),
      toss: cap(safeDiv(stats.setAssist, teamTotalAttackKill) * 100),
      stability: totalTouches < 5 ? 50 : cap(100 - (safeDiv(totalErrors, totalTouches) * 100)),
      serve: cap(50 + ((stats.serveAce - stats.serveError) * 16.7)),
      dig: cap(safeDiv(stats.digSuccess / setsPlayed, 5) * 100),
      blocking: cap(safeDiv(stats.blockKill / setsPlayed, 2) * 100),
      contribution: cap(50 + ((totalPositiveActions - totalErrors) * 5))
    };

    const radarData = [
      { subject: '안정성', A: scores.stability },
      { subject: '기여도', A: scores.contribution },
      { subject: '디그', A: scores.dig },
      { subject: '리시브', A: scores.receive },
      { subject: '블로킹 득점', A: scores.blocking },
      { subject: '토스 성공', A: scores.toss },
      { subject: '공격 파워', A: scores.attackPower },
      { subject: '서브 득점', A: scores.serve }
    ];

    // Weighted Overall Score Calculation
    const weights: Record<string, number> = {
      '리시브': 1.2,
      '디그': 1.2,
      '공격 파워': 0.8,
      '서브 득점': 0.8,
      '안정성': 1.0,
      '기여도': 1.0,
      '블로킹 득점': 1.0,
      '토스 성공': 1.0
    };

    const weightedSum = radarData.reduce((acc, curr) => acc + (curr.A * (weights[curr.subject] || 1.0)), 0);
    const totalWeight = radarData.reduce((acc, curr) => acc + (weights[curr.subject] || 1.0), 0);
    const overallScore = Number((weightedSum / totalWeight).toFixed(1));
    
    // V-BTI Calculation with new thresholds
    const attackAttemptRate = totalTouches > 0 ? (totalAttack / totalTouches) * 100 : 0;
    const tScoreAvg = (scores.toss + scores.blocking) / 2;
    const offensivePower = scores.attackPower + scores.blocking;
    const defensivePower = scores.dig + scores.contribution;
    const jDiff = offensivePower - defensivePower;

    // Thresholds
    const tThreshold = Math.max(65, teamAvgTScore * 1.1);

    // Percentages for Gauges (normalized around 50 for the UI)
    const ePercent = Math.min(100, Math.max(0, (attackAttemptRate / 30) * 50));
    const sPercent = Math.min(100, Math.max(0, (scores.stability / 75) * 50));
    const tPercent = Math.min(100, Math.max(0, (tScoreAvg / tThreshold) * 50));
    const jPercent = Math.min(100, Math.max(0, 50 + (jDiff - 8) * 3));

    const vbti = [
      attackAttemptRate >= 30 ? 'E' : 'I',
      scores.stability >= 75 ? 'S' : 'N',
      tScoreAvg >= tThreshold ? 'T' : 'F',
      jDiff >= 8 ? 'J' : 'P'
    ].join('');

    const vbtiInfo = VBTI_TYPES[vbti] || { title: "분석 중", desc: "충분한 데이터가 쌓이면 성향이 나타납니다." };

    const vbtiGauges = [
      { label: ['E', 'I'], value: ePercent },
      { label: ['S', 'N'], value: sPercent },
      { label: ['T', 'F'], value: tPercent },
      { label: ['J', 'P'], value: jPercent }
    ];

    return { radarData, overallScore, vbti, vbtiInfo, vbtiGauges, contributionScore: scores.contribution };
  };

  useEffect(() => {
    // Test Console for Radar Calculation
    const testStatsEmpty = {
      attackKill: 0, attackError: 0, attackBlocked: 0, attackRebound: 0,
      receiveExcellent: 0, receiveSuccess: 0, receiveFail: 0,
      serveAce: 0, serveError: 0, serveSuccess: 0,
      digSuccess: 0, digFail: 0,
      blockKill: 0, blockSuccess: 0,
      setAssist: 0, setError: 0,
      netError: 0, lineOut: 0, otherError: 0,
      setsPlayed: 1, clutchPoints: 0
    };

    const testStatsHigh = {
      attackKill: 20, attackError: 2, attackBlocked: 1, attackRebound: 5,
      receiveExcellent: 15, receiveSuccess: 10, receiveFail: 1,
      serveAce: 5, serveError: 1, serveSuccess: 10,
      digSuccess: 12, digFail: 2,
      blockKill: 4, blockSuccess: 8,
      setAssist: 30, setError: 2,
      netError: 1, lineOut: 0, otherError: 1,
      setsPlayed: 2, clutchPoints: 3
    };

    console.log("--- Radar Calculation Test (Empty) ---");
    console.log(calculateRadarData(testStatsEmpty, 100));
    console.log("--- Radar Calculation Test (High Stats) ---");
    console.log(calculateRadarData(testStatsHigh, 100));
  }, []);

  // Stats Calculation
  // Auto-select current match when entering stats view if nothing selected
  const lastViewRef = useRef(view);
  useEffect(() => {
    if (view === 'stats' && lastViewRef.current !== 'stats' && currentMatch && !selectedDbMatchId && selectedTournamentId === 'all') {
      setSelectedDbMatchId(currentMatch.id);
      setSelectedTournamentId('none');
    }
    lastViewRef.current = view;
  }, [view, currentMatch, selectedDbMatchId, selectedTournamentId]);

  const calculatedStats = useMemo(() => {
    // Determine source records based on selection
    let sourceRecords = allRecords;
    
    if (selectedDbMatchId && allRecords.length > 0) {
      sourceRecords = allRecords.filter(r => r.matchId === selectedDbMatchId);
    } else if (selectedTournamentId !== 'all' && selectedTournamentId !== 'none') {
      const tournamentMatches = matches.filter(m => m.tournamentId === selectedTournamentId);
      const matchIds = tournamentMatches.map(m => m.id);
      sourceRecords = allRecords.filter(r => matchIds.includes(r.matchId));
    }

    // Calculate team total attack kills for the selected context
    const teamTotalAttackKill = sourceRecords.reduce((sum, r) => sum + (r.attackKill || 0), 0);

    // Calculate team average T-Score for relative threshold
    const playersWithStats = players.map(player => {
      const filteredRecords = sourceRecords.filter(r => r.playerId === player.id);
      const totalActions = filteredRecords.reduce((sum, r) => 
        sum + (r.attackKill || 0) + (r.attackError || 0) + (r.attackBlocked || 0) + (r.attackRebound || 0) +
        (r.blockKill || 0) + (r.blockSuccess || 0) + (r.serveAce || 0) + (r.serveError || 0) + (r.serveSuccess || 0) +
        (r.digSuccess || 0) + (r.digFail || 0) + (r.receiveExcellent || 0) + (r.receiveSuccess || 0) + (r.receiveFail || 0) +
        (r.setAssist || 0) + (r.setError || 0), 0
      );
      if (totalActions === 0) return null;

      const total = filteredRecords.reduce((acc, r) => ({
        attackKill: acc.attackKill + (r.attackKill || 0),
        attackError: acc.attackError + (r.attackError || 0),
        attackBlocked: acc.attackBlocked + (r.attackBlocked || 0),
        attackRebound: acc.attackRebound + (r.attackRebound || 0),
        blockKill: acc.blockKill + (r.blockKill || 0),
        blockSuccess: acc.blockSuccess + (r.blockSuccess || 0),
        receiveExcellent: acc.receiveExcellent + (r.receiveExcellent || 0),
        receiveSuccess: (acc.receiveSuccess || 0) + (r.receiveSuccess || 0),
        receiveFail: acc.receiveFail + (r.receiveFail || 0),
        digSuccess: acc.digSuccess + (r.digSuccess || 0),
        digFail: (acc.digFail || 0) + (r.digFail || 0),
        setAssist: acc.setAssist + (r.setAssist || 0),
        setError: (acc.setError || 0) + (r.setError || 0),
        serveAce: acc.serveAce + (r.serveAce || 0),
        serveError: acc.serveError + (r.serveError || 0),
        serveSuccess: acc.serveSuccess + (r.serveSuccess || 0),
        netError: (acc.netError || 0) + (r.netError || 0),
        lineOut: (acc.lineOut || 0) + (r.lineOut || 0),
        otherError: (acc.otherError || 0) + (r.otherError || 0),
        setsPlayed: Math.max(acc.setsPlayed, r.setNumber || 1)
      }), { 
        attackKill: 0, attackError: 0, attackBlocked: 0, attackRebound: 0,
        blockKill: 0, blockSuccess: 0,
        receiveExcellent: 0, receiveSuccess: 0, receiveFail: 0,
        digSuccess: 0, digFail: 0, setAssist: 0, setError: 0, 
        serveAce: 0, serveError: 0, serveSuccess: 0,
        netError: 0, lineOut: 0, otherError: 0,
        setsPlayed: 1 
      });

      const totalAttack = total.attackKill + total.attackError + total.attackBlocked + total.attackRebound;
      const totalReceive = total.receiveExcellent + total.receiveSuccess + total.receiveFail;
      const totalServe = total.serveAce + total.serveError + total.serveSuccess;
      const totalErrors = total.attackError + total.serveError + total.setError + (total.digFail * 0.4) + (total.receiveFail * 0.4) + total.netError + total.lineOut + total.otherError;
      const totalTouches = totalAttack + totalServe + total.blockKill + total.blockSuccess + total.setAssist + total.setError + total.digSuccess + total.digFail + totalReceive + total.netError + total.lineOut + total.otherError;

      const toss = Math.min(100, Math.max(0, (teamTotalAttackKill === 0 ? 0 : total.setAssist / teamTotalAttackKill) * 100));
      const blocking = Math.min(100, Math.max(0, (total.blockKill / total.setsPlayed / 2) * 100));
      
      const attackSuccessRate = totalAttack > 0 ? (total.attackKill / totalAttack * 100) : 0;
      const receiveEff = totalReceive > 0 ? ((total.receiveExcellent - total.receiveFail) / totalReceive * 100) : 0;
      const digPerSet = total.digSuccess / total.setsPlayed;

      const radarResults = calculateRadarData({ ...total, setsPlayed: total.setsPlayed }, teamTotalAttackKill, 65);

      return {
        ...total,
        tScore: (toss + blocking) / 2,
        attackSuccessRate,
        receiveEff,
        digPerSet,
        totalAttack,
        totalReceive,
        totalTouches,
        totalErrors,
        overallScore: radarResults.overallScore
      };
    }).filter((s): s is NonNullable<typeof s> => s !== null);

    const teamAvgTScore = playersWithStats.length > 0 
      ? playersWithStats.reduce((a, b) => a + b.tScore, 0) / playersWithStats.length 
      : 65;

    const teamAvgStats = {
      attackSuccessRate: playersWithStats.length > 0 ? playersWithStats.reduce((a, b) => a + b.attackSuccessRate, 0) / playersWithStats.length : 0,
      attackError: playersWithStats.length > 0 ? playersWithStats.reduce((a, b) => a + b.attackError, 0) / playersWithStats.length : 0,
      totalErrors: playersWithStats.length > 0 ? playersWithStats.reduce((a, b) => a + b.totalErrors, 0) / playersWithStats.length : 0,
      totalTouches: playersWithStats.length > 0 ? playersWithStats.reduce((a, b) => a + b.totalTouches, 0) / playersWithStats.length : 0,
      overallScore: playersWithStats.length > 0 ? playersWithStats.reduce((a, b) => a + b.overallScore, 0) / playersWithStats.length : 50,
    };

    // Group all records by match for history calculation
    const recordsByMatch = allRecords.reduce((acc, r) => {
      if (!acc[r.matchId]) acc[r.matchId] = [];
      acc[r.matchId].push(r);
      return acc;
    }, {} as Record<string, StatRecord[]>);

    return players.map(player => {
      const filteredRecords = sourceRecords.filter(r => r.playerId === player.id);
      
      // Calculate total actions to see if player should be shown
      const totalActions = filteredRecords.reduce((sum, r) => 
        sum + (r.attackKill || 0) + (r.attackError || 0) + (r.attackBlocked || 0) + (r.attackRebound || 0) +
        (r.blockKill || 0) + (r.blockSuccess || 0) + (r.serveAce || 0) + (r.serveError || 0) + (r.serveSuccess || 0) +
        (r.digSuccess || 0) + (r.digFail || 0) + (r.receiveExcellent || 0) + (r.receiveSuccess || 0) + (r.receiveFail || 0) +
        (r.setAssist || 0) + (r.setError || 0), 0
      );

      if (totalActions === 0) return null;

      // Calculate History
      const playerHistory = matches
        .filter(m => allRecords.some(r => r.matchId === m.id && r.playerId === player.id))
        .map(match => {
          const matchRecords = allRecords.filter(r => r.matchId === match.id && r.playerId === player.id);
          const matchTeamTotalAttack = allRecords
            .filter(r => r.matchId === match.id)
            .reduce((sum, r) => sum + (r.attackKill || 0), 0);
          
          const matchTotal = matchRecords.reduce((acc, r) => ({
            attackKill: acc.attackKill + (r.attackKill || 0),
            attackError: acc.attackError + (r.attackError || 0),
            attackBlocked: acc.attackBlocked + (r.attackBlocked || 0),
            attackRebound: acc.attackRebound + (r.attackRebound || 0),
            blockKill: acc.blockKill + (r.blockKill || 0),
            blockSuccess: acc.blockSuccess + (r.blockSuccess || 0),
            receiveExcellent: acc.receiveExcellent + (r.receiveExcellent || 0),
            receiveSuccess: (acc.receiveSuccess || 0) + (r.receiveSuccess || 0),
            receiveFail: acc.receiveFail + (r.receiveFail || 0),
            digSuccess: acc.digSuccess + (r.digSuccess || 0),
            digFail: (acc.digFail || 0) + (r.digFail || 0),
            setAssist: acc.setAssist + (r.setAssist || 0),
            setError: (acc.setError || 0) + (r.setError || 0),
            serveAce: acc.serveAce + (r.serveAce || 0),
            serveError: acc.serveError + (r.serveError || 0),
            serveSuccess: acc.serveSuccess + (r.serveSuccess || 0),
            netError: (acc.netError || 0) + (r.netError || 0),
            lineOut: (acc.lineOut || 0) + (r.lineOut || 0),
            otherError: (acc.otherError || 0) + (r.otherError || 0),
            setsPlayed: acc.setsPlayed + 1
          }), {
            attackKill: 0, attackError: 0, attackBlocked: 0, attackRebound: 0,
            blockKill: 0, blockSuccess: 0,
            receiveExcellent: 0, receiveSuccess: 0, receiveFail: 0,
            digSuccess: 0, digFail: 0, setAssist: 0, setError: 0, 
            serveAce: 0, serveError: 0, serveSuccess: 0,
            netError: 0, lineOut: 0, otherError: 0,
            setsPlayed: 0
          });

          const res = calculateRadarData(matchTotal, matchTeamTotalAttack, teamAvgTScore);
          return {
            date: new Date(match.date).toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' }),
            fullDate: match.date,
            totalScore: res.overallScore,
            vbti: res.vbti
          };
        })
        .sort((a, b) => new Date(a.fullDate).getTime() - new Date(b.fullDate).getTime());

      const total = filteredRecords.reduce((acc, r) => ({
        attackKill: acc.attackKill + (r.attackKill || 0),
        attackError: acc.attackError + (r.attackError || 0),
        attackBlocked: acc.attackBlocked + (r.attackBlocked || 0),
        attackRebound: acc.attackRebound + (r.attackRebound || 0),
        blockKill: acc.blockKill + (r.blockKill || 0),
        blockSuccess: acc.blockSuccess + (r.blockSuccess || 0),
        receiveExcellent: acc.receiveExcellent + (r.receiveExcellent || 0),
        receiveSuccess: (acc.receiveSuccess || 0) + (r.receiveSuccess || 0),
        receiveFail: acc.receiveFail + (r.receiveFail || 0),
        digSuccess: acc.digSuccess + (r.digSuccess || 0),
        digFail: (acc.digFail || 0) + (r.digFail || 0),
        setAssist: acc.setAssist + (r.setAssist || 0),
        setError: (acc.setError || 0) + (r.setError || 0),
        serveAce: acc.serveAce + (r.serveAce || 0),
        serveError: acc.serveError + (r.serveError || 0),
        serveSuccess: acc.serveSuccess + (r.serveSuccess || 0),
        netError: (acc.netError || 0) + (r.netError || 0),
        lineOut: (acc.lineOut || 0) + (r.lineOut || 0),
        otherError: (acc.otherError || 0) + (r.otherError || 0),
        setsPlayed: Math.max(acc.setsPlayed, r.setNumber || 1)
      }), {
        attackKill: 0, attackError: 0, attackBlocked: 0, attackRebound: 0,
        blockKill: 0, blockSuccess: 0,
        receiveExcellent: 0, receiveSuccess: 0, receiveFail: 0,
        digSuccess: 0, digFail: 0, setAssist: 0, setError: 0, 
        serveAce: 0, serveError: 0, serveSuccess: 0,
        netError: 0, lineOut: 0, otherError: 0,
        setsPlayed: 1
      });

      const totalAttack = total.attackKill + total.attackError + total.attackBlocked + total.attackRebound;
      const attackSuccessRate = totalAttack > 0
        ? (total.attackKill / totalAttack * 100).toFixed(1)
        : '0.0';
      const attackEff = totalAttack > 0 
        ? ((total.attackKill - total.attackError) / totalAttack * 100).toFixed(1)
        : '0.0';

      const totalReceive = total.receiveExcellent + total.receiveSuccess + total.receiveFail;
      const receiveEff = totalReceive > 0
        ? ((total.receiveExcellent - total.receiveFail) / totalReceive * 100).toFixed(1)
        : '0.0';
      const receiveSuccessRate = totalReceive > 0
        ? ((total.receiveExcellent + total.receiveSuccess) / totalReceive * 100).toFixed(1)
        : '0.0';

      const setsPlayed = filteredRecords.length || 1;
      const radarResults = calculateRadarData({ ...total, setsPlayed }, teamTotalAttackKill, teamAvgTScore);
      
      // Calculate radar scores for feature detection
      const radarScores = radarResults.radarData.reduce((acc, curr) => {
        const keyMap: Record<string, string> = {
          '안정성': 'stability',
          '기여도': 'contribution',
          '디그': 'dig',
          '리시브': 'receive',
          '블로킹 득점': 'blocking',
          '토스 성공': 'toss',
          '공격 파워': 'attackPower',
          '서브 득점': 'serve'
        };
        acc[keyMap[curr.subject]] = curr.A;
        return acc;
      }, {} as Record<string, number>);

      const totalServeAce = total.serveAce;
      const digPerSet = setsPlayed > 0 ? (total.digSuccess / setsPlayed).toFixed(1) : '0.0';
      const totalServe = total.serveAce + total.serveError + total.serveSuccess;

      const totalTouches = totalAttack + totalServe + total.blockKill + total.blockSuccess + total.setAssist + total.setError + total.digSuccess + total.digFail + totalReceive + total.netError + total.lineOut + total.otherError;
      const totalErrors = total.attackError + total.serveError + total.setError + (total.digFail * 0.4) + (total.receiveFail * 0.4) + total.netError + total.lineOut + total.otherError;

      const serveSuccessRate = totalServe > 0
        ? (((total.serveAce - total.serveError) / totalServe) * 100).toFixed(1)
        : '0.0';
      
      const setSuccessRate = teamTotalAttackKill > 0
        ? ((total.setAssist / teamTotalAttackKill) * 100).toFixed(1)
        : '0.0';

      const playerStatsForFeatures = {
        ...total,
        attackSuccessRate: Number(attackSuccessRate),
        receiveEff: Number(receiveEff),
        digPerSet: Number(digPerSet),
        totalAttack,
        totalReceive,
        totalTouches,
        totalErrors,
        totalPoints: total.attackKill + totalServeAce + total.blockKill,
        overallScore: radarResults.overallScore
      };

      const specialFeatures = getSpecialFeatures(
        playerStatsForFeatures,
        playersWithStats,
        teamAvgStats,
        radarScores
      );

      const salaryInfo = calculateSalary(
        playerStatsForFeatures,
        playerHistory,
        specialFeatures,
        playersWithStats
      );

      return {
        ...player,
        attackSuccessRate,
        attackEff,
        receiveEff,
        receiveEfficiency: receiveEff,
        receiveSuccessRate,
        totalReceive,
        receiveCount: totalReceive,
        receiveFail: total.receiveFail,
        totalDig: total.digSuccess,
        digSuccess: total.digSuccess,
        digPerSet,
        blockKill: total.blockKill,
        blockSuccess: total.blockSuccess,
        contribution: radarResults.contributionScore.toFixed(1),
        totalPoints: total.attackKill + totalServeAce + total.blockKill,
        attackKill: total.attackKill,
        attackError: total.attackError,
        attackRebound: total.attackRebound,
        attackBlocked: total.attackBlocked,
        totalAttack,
        attackSuccess: total.attackKill,
        attackEfficiency: attackEff,
        blockRebound: total.blockSuccess,
        serveAce: total.serveAce,
        serveError: total.serveError,
        serveSuccess: total.serveSuccess,
        serveSuccessRate,
        serveEfficiency: serveSuccessRate,
        setAssist: total.setAssist,
        setError: total.setError,
        setSuccessRate,
        setEfficiency: setSuccessRate,
        radarData: radarResults.radarData,
        overallScore: radarResults.overallScore,
        vbti: radarResults.vbti,
        vbtiInfo: radarResults.vbtiInfo,
        vbtiGauges: radarResults.vbtiGauges,
        history: playerHistory,
        specialFeatures,
        salaryInfo
      };
    }).filter((s): s is NonNullable<typeof s> => s !== null)
      .sort((a, b) => b.overallScore - a.overallScore);
  }, [allRecords, players, selectedTournamentId, matches, selectedDbMatchId]);

  const topScorer = useMemo(() => 
    [...calculatedStats].sort((a, b) => Number(b.contribution) - Number(a.contribution))[0],
    [calculatedStats]
  );

  if (!isAuthReady) {
    return (
      <div className="min-h-[100dvh] bg-[#0F1113] flex items-center justify-center">
        <div className="text-white text-xl font-bold animate-pulse">로딩 중...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-[100dvh] bg-[#0F1113] flex flex-col items-center justify-center p-4 relative overflow-hidden">
        {/* Background glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-blue-600/10 blur-[120px] rounded-full pointer-events-none" />
        
        <div className="relative z-10 bg-[#1A1C1E] p-8 md:p-12 rounded-[3rem] border border-white/5 shadow-2xl max-w-md w-full text-center space-y-8">
          <div className="w-20 h-20 bg-blue-600 rounded-3xl mx-auto flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
            <Zap size={40} fill="currentColor" />
          </div>
          <div>
            <h1 className="text-4xl font-black text-white tracking-tighter mb-2 italic">V-COURT</h1>
            <p className="text-gray-500 text-sm">팀 로스터와 경기 기록을 실시간으로 공유하세요.</p>
          </div>
          <button
            onClick={handleLogin}
            className="w-full bg-white text-black py-4 rounded-2xl font-black text-lg hover:bg-gray-200 transition-all flex items-center justify-center gap-3 shadow-xl"
          >
            <svg className="w-6 h-6" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            Google로 로그인
          </button>
        </div>
      </div>
    );
  }

  return (
    <AppErrorBoundary>
      <div className="min-h-[100dvh] bg-[#0F1113] text-[#E0E0E0] font-sans overflow-hidden">
        <Toaster position="top-center" richColors theme="dark" />
        {/* Navigation Rail / Bottom Bar */}
      <nav className="fixed bottom-0 left-0 w-full h-16 md:top-0 md:h-[100dvh] md:w-20 bg-[#1A1C1E] flex flex-row md:flex-col items-center justify-between py-0 md:py-8 z-50 border-t md:border-t-0 md:border-r border-white/5">
        <div className="flex flex-row md:flex-col items-center gap-2 md:gap-8 w-full md:w-auto justify-around md:justify-start px-4 md:px-0">
          <div className="hidden md:flex w-12 h-12 bg-blue-600 rounded-xl items-center justify-center text-white shadow-lg shadow-blue-500/20 mb-4">
            <Zap size={24} fill="currentColor" />
          </div>
          <NavButton active={view === 'home'} onClick={() => setView('home')} icon={<Home size={24} />} label="홈" />
          <NavButton active={['team-hub', 'match', 'stats', 'setup'].includes(view)} onClick={() => setView('team-hub')} icon={<ShieldCheck size={24} />} label="팀관리" />
          <NavButton active={view === 'community'} onClick={() => setView('community')} icon={<Globe size={24} />} label="커뮤니티" />
          <NavButton active={view === 'league'} onClick={() => setView('league')} icon={<Medal size={24} />} label="대회관리" />
          <NavButton active={view === 'mypage'} onClick={() => setView('mypage')} icon={<UserCircle size={24} />} label="마이페이지" />
        </div>
        
        {isAdmin && (
          <div className="hidden md:flex flex-col items-center gap-4 mb-4">
            <div className="w-8 h-px bg-white/10" />
            <NavButton 
              active={view === 'admin-tournament'} 
              onClick={() => setView('admin-tournament')} 
              icon={<ShieldAlert size={24} className="text-red-500" />} 
              label="관리자" 
            />
          </div>
        )}
      </nav>

      <main className="pb-20 md:pb-0 md:pl-20 h-[100dvh] overflow-y-auto custom-scrollbar">
        {['match', 'stats', 'setup'].includes(view) && (
          <div className="sticky top-0 z-40 bg-[#0F1113]/80 backdrop-blur-md border-b border-white/5 p-4 flex items-center justify-between">
            <div className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity" onClick={() => setView('team-hub')}>
              <div className="w-8 h-8 bg-blue-600/20 rounded-lg flex items-center justify-center text-blue-500">
                <ShieldCheck size={18} />
              </div>
              <h2 className="text-sm font-black text-white uppercase tracking-widest">팀관리</h2>
              <ChevronLeft size={14} className="text-gray-600" />
            </div>
            <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/5">
              <button 
                onClick={() => setView('match')}
                className={`px-4 py-1.5 rounded-lg font-black text-[10px] uppercase tracking-widest transition-all ${view === 'match' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-gray-500 hover:text-white hover:bg-white/5'}`}
              >
                기록
              </button>
              <button 
                onClick={() => setView('stats')}
                className={`px-4 py-1.5 rounded-lg font-black text-[10px] uppercase tracking-widest transition-all ${view === 'stats' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-gray-500 hover:text-white hover:bg-white/5'}`}
              >
                분석
              </button>
              <button 
                onClick={() => setView('setup')}
                className={`px-4 py-1.5 rounded-lg font-black text-[10px] uppercase tracking-widest transition-all ${view === 'setup' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-gray-500 hover:text-white hover:bg-white/5'}`}
              >
                팀
              </button>
            </div>
          </div>
        )}
        <AnimatePresence mode="wait">
          {(() => {
            const renderDashboard = (showTitle: boolean) => (
              <motion.div 
                key={view === 'home' ? 'home-dashboard' : 'match-dashboard'}
                initial={view === 'home' ? { opacity: 0, scale: 0.98 } : { opacity: 0, x: 100 }}
                animate={view === 'home' ? { opacity: 1, scale: 1 } : { opacity: 1, x: 0 }}
                exit={view === 'home' ? { opacity: 0, scale: 0.98 } : { opacity: 0, x: -100 }}
                className="p-4 md:p-6 flex flex-col max-w-7xl mx-auto w-full min-h-[calc(100dvh-5rem)]"
              >
                {showTitle && (
                  <header className="mb-8 md:mb-12 flex items-center justify-between">
                    <div>
                      <h1 className="text-3xl md:text-5xl font-black italic tracking-tighter text-white">V-COURT</h1>
                    </div>
                    <button 
                      onClick={() => setIsTeamSettingsModalOpen(true)}
                      className="w-12 h-12 bg-white/5 hover:bg-white/10 rounded-2xl border border-white/10 flex items-center justify-center text-gray-400 hover:text-white transition-all"
                    >
                      <Settings size={24} />
                    </button>
                  </header>
                )}

                {view === 'home' ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center space-y-12 py-12">
                    <div className="space-y-6 max-w-3xl">
                      <div className="inline-block px-4 py-1.5 bg-blue-600/20 border border-blue-500/30 rounded-full">
                        <span className="text-blue-400 text-xs font-bold tracking-widest uppercase">Professional Volleyball Analysis</span>
                      </div>
                      <h2 className="text-5xl md:text-7xl font-black text-white leading-tight tracking-tighter italic">
                        COURT VISION,<br/>
                        <span className="text-blue-500">PERFECT RECORD.</span>
                      </h2>
                      <p className="text-gray-400 text-lg md:text-xl font-medium leading-relaxed max-w-2xl mx-auto">
                        V-COURT는 생활체육 배구인을 위한 최적의 전술 분석 플랫폼입니다.<br/>
                        실시간 경기 기록부터 정밀한 데이터 분석까지,<br/>
                        당신의 팀을 승리로 이끄는 가장 스마트한 방법을 경험하세요.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col lg:grid lg:grid-cols-12 gap-4 md:gap-6 flex-1">
                    <div className="lg:col-span-8 bg-blue-600 rounded-[2.5rem] md:rounded-[3.5rem] p-8 md:p-14 text-white relative overflow-hidden shadow-2xl flex flex-col justify-between min-h-[450px]">
                      <div className="relative z-10">
                        <div className="inline-block px-5 py-1.5 bg-white/20 rounded-full text-xs md:text-sm font-bold mb-8 md:mb-10 backdrop-blur-md uppercase tracking-widest">
                          NEW SESSION
                        </div>
                        {!isStartingMatch ? (
                          <>
                            <h2 className="text-4xl md:text-7xl font-bold mb-10 md:mb-14 leading-tight tracking-tight">전술 맞춤형<br/>실전 기록 시작</h2>
                            <button 
                              onClick={() => {
                                if (!hasRecordingPermission) {
                                  toast.error('기록 권한이 없습니다. 팀 관리자에게 문의하세요.');
                                  return;
                                }
                                setIsStartingMatch(true);
                              }}
                              className={`px-10 py-5 md:px-12 md:py-6 rounded-2xl font-black text-xl md:text-2xl transition-all flex items-center gap-4 shadow-2xl ${
                                hasRecordingPermission 
                                  ? 'bg-white text-blue-600 hover:scale-105 active:scale-95' 
                                  : 'bg-white/50 text-blue-900/50 cursor-not-allowed'
                              }`}
                            >
                              기록 시작하기
                              <ChevronRight size={32} strokeWidth={3} />
                            </button>
                          </>
                        ) : (
                          <div className="space-y-6 max-w-md">
                            <h2 className="text-3xl font-bold mb-4">경기 정보 입력</h2>
                            <div className="space-y-4">
                              <div>
                                <label className="text-xs font-bold text-blue-200 uppercase tracking-widest block mb-2">리그 선택 (선택사항)</label>
                                <select 
                                  value={newMatchLeagueId}
                                  onChange={(e) => setNewMatchLeagueId(e.target.value)}
                                  className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-white/50"
                                >
                                  <option value="" className="bg-[#1A1C1E]">리그 선택 안함</option>
                                  {leagues.filter(l => l.teamIds.includes(currentTeamId || '')).map(l => (
                                    <option key={l.id} value={l.id} className="bg-[#1A1C1E]">{l.name}</option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label className="text-xs font-bold text-blue-200 uppercase tracking-widest block mb-2">상대 팀명</label>
                                {newMatchLeagueId ? (
                                  <select 
                                    value={newMatchOpponentTeamId}
                                    onChange={(e) => {
                                      setNewMatchOpponentTeamId(e.target.value);
                                      const team = allTeams.find(t => t.id === e.target.value);
                                      setNewMatchOpponent(team?.name || '');
                                    }}
                                    className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-white/50"
                                  >
                                    <option value="" className="bg-[#1A1C1E]">상대 팀 선택</option>
                                    {leagues.find(l => l.id === newMatchLeagueId)?.teamIds
                                      .filter(id => id !== currentTeamId)
                                      .map(id => {
                                        const team = allTeams.find(t => t.id === id);
                                        return <option key={id} value={id} className="bg-[#1A1C1E]">{team?.name || '알 수 없는 팀'}</option>;
                                      })
                                    }
                                  </select>
                                ) : (
                                  <input 
                                    type="text" 
                                    value={newMatchOpponent}
                                    onChange={(e) => setNewMatchOpponent(e.target.value)}
                                    placeholder="상대 팀 이름을 입력하세요"
                                    className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:border-white/50"
                                  />
                                )}
                              </div>
                              <div>
                                <label className="text-xs font-bold text-blue-200 uppercase tracking-widest block mb-2">대회 선택</label>
                                {!isAddingTournament ? (
                                  <select 
                                    value={newMatchTournamentId}
                                    onChange={(e) => {
                                      if (e.target.value === 'new') {
                                        if (!hasManagementPermission) {
                                          toast.error('팀 관리자만 새 대회를 추가할 수 있습니다.');
                                          return;
                                        }
                                        setIsAddingTournament(true);
                                      } else {
                                        setNewMatchTournamentId(e.target.value);
                                      }
                                    }}
                                    className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-white/50"
                                  >
                                    {tournaments.map(t => (
                                      <option key={t.id} value={t.id} className="bg-[#1A1C1E]">{t.name}</option>
                                    ))}
                                    {hasManagementPermission && (
                                      <option value="new" className="bg-[#1A1C1E]">+ 새 대회 추가...</option>
                                    )}
                                  </select>
                                ) : (
                                  <div className="flex gap-2">
                                    <input 
                                      type="text"
                                      autoFocus
                                      value={newTournamentName}
                                      onChange={(e) => setNewTournamentName(e.target.value)}
                                      placeholder="대회 이름 입력"
                                      className="flex-1 bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:border-white/50"
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                          e.preventDefault();
                                          if (newTournamentName.trim()) {
                                            const id = `t-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
                                            const newTournament = { id, name: newTournamentName.trim(), date: new Date().toISOString() };
                                            setTournaments(prev => [...prev, newTournament]);
                                            setNewMatchTournamentId(id);
                                            setNewTournamentName('');
                                            setIsAddingTournament(false);
                                          }
                                        }
                                      }}
                                    />
                                    <button 
                                      onClick={() => {
                                        if (!hasManagementPermission) {
                                          toast.error('팀 관리자만 새 대회를 추가할 수 있습니다.');
                                          return;
                                        }
                                        if (newTournamentName.trim()) {
                                          const id = `t-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
                                          const newTournament = { id, name: newTournamentName.trim(), date: new Date().toISOString() };
                                          setTournaments(prev => [...prev, newTournament]);
                                          setNewMatchTournamentId(id);
                                          setNewTournamentName('');
                                          setIsAddingTournament(false);
                                        }
                                      }}
                                      disabled={!hasManagementPermission}
                                      className={`px-4 rounded-xl font-bold text-sm ${
                                        hasManagementPermission ? 'bg-blue-600' : 'bg-gray-700 cursor-not-allowed opacity-50'
                                      }`}
                                    >
                                      추가
                                    </button>
                                    <button 
                                      onClick={() => {
                                        setIsAddingTournament(false);
                                        setNewTournamentName('');
                                        setNewMatchTournamentId(tournaments[0]?.id || 't-default');
                                      }}
                                      className="bg-white/10 px-4 rounded-xl font-bold text-sm"
                                    >
                                      취소
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="flex gap-3 pt-4">
                              <button 
                                onClick={() => setIsStartingMatch(false)}
                                className="flex-1 bg-white/10 hover:bg-white/20 text-white py-4 rounded-xl font-bold transition-all"
                              >
                                취소
                              </button>
                              <button 
                                onClick={() => {
                                  if (!newMatchOpponent) {
                                    toast.error('상대 팀 이름을 입력해주세요.');
                                    return;
                                  }
                                  startMatch(newMatchOpponent, newMatchTournamentId, newMatchLeagueId || undefined, newMatchOpponentTeamId || undefined);
                                  setIsStartingMatch(false);
                                }}
                                className="flex-[2] bg-white text-blue-700 py-4 rounded-xl font-black transition-all hover:scale-105 active:scale-95"
                              >
                                기록 시작하기
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                      <div className="absolute right-[-10%] bottom-[-10%] opacity-30 pointer-events-none">
                        <Zap size={500} fill="currentColor" />
                      </div>
                    </div>

                    <div className="lg:col-span-4 flex flex-col gap-6 md:gap-8">
                      <div className="bg-[#121416] rounded-[2.5rem] md:rounded-[3.5rem] p-8 md:p-12 border border-white/5 flex flex-col flex-1 shadow-2xl">
                        <h3 className="text-2xl font-bold mb-12 flex items-center gap-3 text-white">
                          <Users size={28} className="text-blue-500" />
                          팀 전력 요약
                        </h3>
                        <div className="space-y-12 flex-1">
                          <div className="flex justify-between items-center">
                            <span className="text-gray-500 font-bold text-sm">등록 선수</span>
                            <span className="text-5xl font-black text-white">{players.length}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-gray-500 font-bold text-sm">진행 경기</span>
                            <span className="text-5xl font-black text-white">{matches.length}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-gray-500 font-bold text-sm">총 세트</span>
                            <span className="text-5xl font-black text-white">
                              {matches.reduce((acc, m) => acc + (m.sets?.length || 0), 0)}
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-gray-500 font-bold text-sm">포메이션</span>
                            <span className="text-3xl font-black text-blue-500">9인제</span>
                          </div>
                          <div className="pt-12 border-t border-white/5">
                            <h4 className="text-xs font-black text-gray-500 uppercase tracking-widest mb-8">TOP PERFORMERS</h4>
                            <div className="space-y-4">
                              {calculatedStats.slice(0, 3).map((stat, idx) => (
                                <div 
                                  key={stat.id}
                                  onClick={() => {
                                    setSelectedPlayerId(stat.id);
                                    setView('playerDetail');
                                  }}
                                  className="flex items-center justify-between p-4 bg-[#1A1C1E] rounded-2xl border border-white/5 hover:bg-white/10 transition-all cursor-pointer group"
                                >
                                  <div className="flex items-center gap-4">
                                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm ${
                                      idx === 0 ? 'bg-yellow-500/20 text-yellow-500' : 
                                      idx === 1 ? 'bg-gray-400/20 text-gray-400' : 
                                      'bg-orange-500/20 text-orange-500'
                                    }`}>
                                      {idx + 1}
                                    </div>
                                    <span className="font-bold text-lg text-white group-hover:text-blue-400 transition-colors">{stat.name}</span>
                                  </div>
                                  <div className="flex flex-col items-end">
                                    <span className="text-sm font-black text-blue-500">{stat.totalPoints} pts</span>
                                    <span className="text-[10px] text-gray-500 uppercase font-bold">{stat.vbti}</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            );

            switch(view) {
              case 'team-hub': return (
                <motion.div 
                  key="team-hub"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="p-4 md:p-6 flex flex-col max-w-6xl mx-auto w-full gap-6"
                >
              <header className="mb-4 md:mb-6">
                <h1 className="text-3xl md:text-4xl font-black text-white tracking-tighter">팀관리</h1>
              </header>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button 
                  onClick={() => setView('match')}
                  className="bg-[#1A1C1E] p-6 rounded-[2.5rem] border border-white/5 shadow-2xl hover:border-blue-500/50 hover:bg-blue-600/5 transition-all group text-left relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/5 blur-3xl rounded-full -mr-16 -mt-16 group-hover:bg-blue-600/10 transition-all" />
                  <div className="w-12 h-12 bg-blue-600/20 rounded-2xl flex items-center justify-center text-blue-500 mb-4 group-hover:scale-110 transition-transform">
                    <Plus size={24} />
                  </div>
                  <h3 className="text-xl font-black text-white mb-1">경기 기록</h3>
                  <p className="text-gray-500 text-xs font-bold leading-relaxed">실시간으로 경기를 기록하고 전술을 관리합니다.</p>
                  <div className="mt-4 flex items-center gap-2 text-blue-500 font-black text-[10px] uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-all">
                    바로가기 <ArrowRight size={14} />
                  </div>
                </button>

                <button 
                  onClick={() => setView('stats')}
                  className="bg-[#1A1C1E] p-6 rounded-[2.5rem] border border-white/5 shadow-2xl hover:border-purple-500/50 hover:bg-purple-600/5 transition-all group text-left relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 w-32 h-32 bg-purple-600/5 blur-3xl rounded-full -mr-16 -mt-16 group-hover:bg-purple-600/10 transition-all" />
                  <div className="w-12 h-12 bg-purple-600/20 rounded-2xl flex items-center justify-center text-purple-500 mb-4 group-hover:scale-110 transition-transform">
                    <Activity size={24} />
                  </div>
                  <h3 className="text-xl font-black text-white mb-1">데이터 분석</h3>
                  <p className="text-gray-500 text-xs font-bold leading-relaxed">팀과 개인의 성과를 시각화된 데이터로 확인합니다.</p>
                  <div className="mt-4 flex items-center gap-2 text-purple-500 font-black text-[10px] uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-all">
                    바로가기 <ArrowRight size={14} />
                  </div>
                </button>

                <button 
                  onClick={() => setView('setup')}
                  className="bg-[#1A1C1E] p-6 rounded-[2.5rem] border border-white/5 shadow-2xl hover:border-green-500/50 hover:bg-green-600/5 transition-all group text-left relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 w-32 h-32 bg-green-600/5 blur-3xl rounded-full -mr-16 -mt-16 group-hover:bg-green-600/10 transition-all" />
                  <div className="w-12 h-12 bg-green-600/20 rounded-2xl flex items-center justify-center text-green-500 mb-4 group-hover:scale-110 transition-transform">
                    <ShieldCheck size={24} />
                  </div>
                  <h3 className="text-xl font-black text-white mb-1">팀 관리</h3>
                  <p className="text-gray-500 text-xs font-bold leading-relaxed">로스터를 관리하고 팀의 권한을 설정합니다.</p>
                  <div className="mt-4 flex items-center gap-2 text-green-500 font-black text-[10px] uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-all">
                    바로가기 <ArrowRight size={14} />
                  </div>
                </button>
              </div>
                </motion.div>
              );
              case 'home': return renderDashboard(true);
              case 'match': 
                if (!currentMatch) {
                  return renderDashboard(false);
                }
                return (
                <motion.div 
                  key="match-court"
                  initial={{ opacity: 0, x: 100 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -100 }}
                  className="flex flex-col lg:flex-row min-h-full lg:h-full lg:overflow-hidden"
                >
              {/* Left: Court View */}
              <div className="w-full lg:w-[60%] flex-1 lg:h-full p-4 lg:p-8 flex flex-col border-b lg:border-b-0 lg:border-r border-white/5 bg-[#0F1113] min-h-[500px] lg:min-h-0">
                <div className="flex flex-col gap-4 mb-4 lg:mb-6">
                  {/* Top Row: Team Info & Match Status */}
                  <div className="flex items-center justify-between bg-[#1A1C1E] p-3 rounded-2xl border border-white/5 shadow-xl">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-blue-600/20 flex-shrink-0">
                        <Trophy size={20} />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <h2 className="text-base md:text-lg font-black text-white whitespace-nowrap flex items-center gap-2">
                          <span className="truncate">{currentMatch ? `${currentMatch.opponent} vs ${teamName}` : teamName || '커스텀 코트 뷰'}</span>
                          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-green-500/10 border border-green-500/20 flex-shrink-0">
                            <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                            <span className="text-[9px] font-black text-green-500 uppercase tracking-widest">Live</span>
                          </div>
                        </h2>
                        <p className="text-[10px] text-gray-500 font-bold uppercase tracking-tighter">Volleyball Tactics Board</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 bg-black/20 px-3 py-1.5 rounded-xl border border-white/5">
                      <button 
                        onClick={() => {
                          if (!hasRecordingPermission) {
                            toast.error('권한이 없습니다.');
                            return;
                          }
                          setCurrentSet(Math.max(1, currentSet - 1));
                        }}
                        className="w-7 h-7 flex items-center justify-center bg-white/5 hover:bg-white/10 rounded-lg text-gray-400 transition-all"
                      >
                        <ChevronLeft size={14} />
                      </button>
                      <div className="flex items-center gap-1 px-1">
                        <span className="text-[8px] font-black text-gray-500 uppercase tracking-widest">SET</span>
                        <span className="font-black text-sm text-blue-500 leading-none">{currentSet}</span>
                      </div>
                      <button 
                        onClick={() => {
                          if (!hasRecordingPermission) {
                            toast.error('권한이 없습니다.');
                            return;
                          }
                          setIsSetEndModalOpen(true);
                        }} 
                        className="bg-blue-600/10 text-blue-500 px-2.5 py-1.5 rounded-lg font-black text-[10px] hover:bg-blue-600 hover:text-white transition-all border border-blue-500/20 whitespace-nowrap"
                      >
                        세트 종료
                      </button>
                    </div>
                  </div>
                  
                  {/* Bottom Row: Action Buttons */}
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <div className="flex items-center gap-1 bg-[#1A1C1E] p-1 rounded-xl border border-white/5 shadow-lg">
                      <button 
                        onClick={() => {
                          if (!hasRecordingPermission) {
                            toast.error('권한이 없습니다.');
                            return;
                          }
                          setIsMatchEndModalOpen(true);
                        }}
                        className="px-3 py-2 rounded-lg font-bold text-[10px] md:text-xs bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500 hover:text-white transition-all flex items-center gap-1.5"
                        title="경기 종료"
                      >
                        <LogOut size={14} />
                        <span className="hidden sm:inline">경기 종료</span>
                      </button>
                      <button 
                        onClick={() => {
                          if (!hasRecordingPermission) {
                            toast.error('권한이 없습니다.');
                            return;
                          }
                          setIsLoadFormationModalOpen(true);
                        }}
                        className="px-3 py-2 rounded-lg font-bold text-[10px] md:text-xs bg-blue-500/10 text-blue-500 border border-blue-500/20 hover:bg-blue-500 hover:text-white transition-all flex items-center gap-1.5"
                        title="불러오기"
                      >
                        <RotateCcw size={14} />
                        <span className="hidden sm:inline">불러오기</span>
                      </button>
                      <button 
                        onClick={() => {
                          if (!hasRecordingPermission) {
                            toast.error('권한이 없습니다.');
                            return;
                          }
                          setIsSaveFormationModalOpen(true);
                        }}
                        className="px-3 py-2 rounded-lg font-bold text-[10px] md:text-xs bg-green-500/10 text-green-400 border border-green-500/20 hover:bg-green-500 hover:text-white transition-all flex items-center gap-1.5"
                        title="저장"
                      >
                        <Save size={14} />
                        <span className="hidden sm:inline">저장</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1 bg-[#1A1C1E] p-1 rounded-xl border border-white/5 shadow-lg">
                      <button 
                        onClick={() => {
                          if (!hasRecordingPermission) {
                            toast.error('권한이 없습니다.');
                            return;
                          }
                          const defaultGrid = [
                            {x: 25, y: 25}, {x: 50, y: 25}, {x: 75, y: 25},
                            {x: 25, y: 50}, {x: 50, y: 50}, {x: 75, y: 50},
                            {x: 25, y: 75}, {x: 50, y: 75}, {x: 75, y: 75}
                          ];
                          setPlayers(prev => {
                            let courtIdx = 0;
                            return prev.map(p => {
                              if (p.onCourt) {
                                const pos = defaultGrid[courtIdx] || {x: 50, y: 50};
                                courtIdx++;
                                return { ...p, x: pos.x, y: pos.y };
                              }
                              return p;
                            });
                          });
                          toast.success("위치가 초기화되었습니다.");
                        }}
                        className="px-3 py-2 rounded-lg font-bold text-[10px] md:text-xs bg-orange-500/10 text-orange-500 border border-orange-500/20 hover:bg-orange-500 hover:text-white transition-all flex items-center gap-1.5"
                        title="위치 초기화"
                      >
                        <RotateCcw size={14} />
                        <span className="hidden sm:inline">위치 초기화</span>
                      </button>
                      <button 
                        onClick={() => {
                          if (!hasRecordingPermission) {
                            toast.error('권한이 없습니다.');
                            return;
                          }
                          setIsEditMode(!isEditMode);
                        }}
                        className={`px-3 py-2 rounded-lg font-bold text-[10px] md:text-xs transition-all border flex items-center gap-1.5 ${
                          isEditMode 
                            ? 'bg-blue-600 border-blue-400 text-white' 
                            : 'bg-white/5 border-white/10 text-gray-400 hover:text-white'
                        }`}
                        title={isEditMode ? '배치 완료' : '위치 수정'}
                      >
                        <Pencil size={14} />
                        <span className="hidden sm:inline">{isEditMode ? '배치 완료' : '위치 수정'}</span>
                        <span className="sm:hidden">{isEditMode ? '완료' : '수정'}</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div 
                  ref={constraintsRef}
                  onClick={handleCourtClick}
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                  className="flex-1 relative bg-orange-500 rounded-[2rem] lg:rounded-[3rem] border-4 border-white/20 p-4 lg:p-12 shadow-inner overflow-hidden min-h-[300px] lg:min-h-0"
                >
                  {/* Attack Line (1/3 from top) */}
                  <div className="absolute top-[33%] left-0 w-full h-1 bg-white/40 pointer-events-none" />
                  
                  {players.filter(p => p.onCourt).map(p => (
                    <CourtPlayer 
                      key={p.id}
                      player={p} 
                      selected={selectedPlayerId === p.id}
                      isEditMode={isEditMode}
                      constraintsRef={constraintsRef}
                      onClick={() => handlePlayerClick(p.id)}
                      onMove={(x, y) => handlePlayerMove(p.id, x, y)}
                    />
                  ))}

                  {/* Quick Add Modal */}
                  <AnimatePresence>
                  </AnimatePresence>

                  {/* Net Line Indicator */}
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[80%] h-1 bg-blue-500/20 rounded-full blur-sm" />
                </div>

                {/* Bench Players Section (Below Court) */}
                <div className="mt-4 bg-white/5 rounded-2xl p-4 border border-white/5">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 bg-blue-600/20 rounded-lg flex items-center justify-center text-blue-500">
                        <Users size={14} />
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-white uppercase tracking-widest">교체 대기 (BENCH)</h4>
                        <p className="text-[9px] text-gray-500 font-bold">코트 위 선수 선택 후 벤치 선수 선택</p>
                      </div>
                    </div>
                    {selectedPlayerId && selectedBenchPlayerId && (
                      <motion.button
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        onClick={() => {
                          handleSubstitute(selectedPlayerId, selectedBenchPlayerId);
                          setSelectedBenchPlayerId(null);
                        }}
                        className="px-4 py-1.5 bg-blue-600 text-white rounded-lg font-black text-xs shadow-lg shadow-blue-600/20 hover:bg-blue-500 transition-all flex items-center gap-1.5"
                      >
                        <RotateCcw size={14} />
                        선수 교체
                      </motion.button>
                    )}
                  </div>
                  <div className="flex gap-2 overflow-x-auto pb-1 custom-scrollbar">
                    {players.filter(p => !p.onCourt).length > 0 ? (
                      players.filter(p => !p.onCourt).map(benchPlayer => (
                        <button
                          key={benchPlayer.id}
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData('playerId', benchPlayer.id);
                          }}
                          onClick={() => {
                            if (selectedPlayerId) {
                              setSelectedBenchPlayerId(benchPlayer.id === selectedBenchPlayerId ? null : benchPlayer.id);
                            } else {
                              // Check if court is full (max 9 players)
                              if (players.filter(p => p.onCourt).length >= 9) {
                                toast.error("코트에는 최대 9명까지만 배치할 수 있습니다.");
                                return;
                              }
                              // No court player selected, just add to court at center
                              setPlayers(prev => prev.map(p => p.id === benchPlayer.id ? { ...p, onCourt: true, x: 50, y: 50 } : p));
                            }
                          }}
                          className={`flex-shrink-0 flex items-center gap-2 p-2.5 rounded-xl border transition-all ${
                            selectedBenchPlayerId === benchPlayer.id 
                              ? 'bg-blue-600 border-blue-400 text-white shadow-lg shadow-blue-600/20' 
                              : 'bg-[#1A1C1E] border-white/10 text-gray-400 hover:border-white/20'
                          }`}
                        >
                          <div className={`w-7 h-7 rounded-full flex items-center justify-center font-black text-xs ${
                            selectedBenchPlayerId === benchPlayer.id ? 'bg-white text-blue-600' : 'bg-white/5 text-blue-500'
                          }`}>
                            {benchPlayer.number}
                          </div>
                          <span className={`font-black text-xs whitespace-nowrap ${
                            selectedBenchPlayerId === benchPlayer.id ? 'text-white' : 'text-gray-200'
                          }`}>{benchPlayer.name}</span>
                        </button>
                      ))
                    ) : (
                      <div className="w-full py-4 text-center border border-dashed border-white/10 rounded-xl">
                        <p className="text-gray-500 text-[10px] italic">벤치에 선수가 없습니다.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Right: Action Buttons */}
              <div className="w-full lg:w-[40%] h-auto lg:h-full bg-[#1A1C1E] p-4 lg:p-6 flex flex-col gap-4 overflow-y-auto lg:overflow-hidden shrink-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 lg:w-12 lg:h-12 bg-white/5 rounded-2xl flex items-center justify-center text-blue-500 border border-white/5">
                      <Users size={20} className="lg:w-6 lg:h-6" />
                    </div>
                    <div>
                      <h3 className="text-lg lg:text-xl font-black text-white">
                        {selectedPlayer ? `${selectedPlayer.name} #${selectedPlayer.number}` : '선수 선택 대기'}
                      </h3>
                      <p className="text-blue-500 font-bold text-[10px] uppercase tracking-widest">
                        {selectedPlayer ? LINE_LABELS[selectedPlayer.line] : '코트에서 선수를 터치하세요'}
                      </p>
                    </div>
                  </div>
                  {user && currentMatch && (
                    <button 
                      onClick={async () => {
                        const matchRecords = allRecords.filter(r => r.matchId === currentMatch.id);
                        await saveMatchToDb(currentMatch, matchRecords);
                        toast.success("현재까지의 기록이 클라우드에 저장되었습니다.");
                      }}
                      className="p-3 bg-blue-600/10 text-blue-500 rounded-xl hover:bg-blue-600 hover:text-white transition-all border border-blue-500/20 flex items-center gap-2"
                      title="클라우드 저장"
                    >
                      <Save size={18} />
                      <span className="text-[10px] font-black uppercase tracking-widest">저장</span>
                    </button>
                  )}
                </div>

                {/* Undo & Reset Buttons */}
                <div className="flex gap-2">
                  <button 
                    onClick={undoLastAction}
                    disabled={actionHistory.length === 0}
                    className={`flex-1 py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-2 border shadow-lg ${
                      actionHistory.length > 0 
                        ? 'bg-red-500/10 border-red-500/30 text-red-500 hover:bg-red-500 hover:text-white shadow-red-500/10' 
                        : 'bg-white/5 border-white/10 text-gray-600 cursor-not-allowed'
                    }`}
                    title="방금 입력한 기록 1개 취소"
                  >
                    <RotateCcw size={16} className={actionHistory.length > 0 ? 'animate-pulse' : ''} />
                    방금 기록 취소 (Undo)
                    {actionHistory.length > 0 && (
                      <span className="ml-1 px-1.5 py-0.5 rounded-md bg-red-500 text-white text-[8px]">
                        {actionHistory.length}
                      </span>
                    )}
                  </button>
                  <button 
                    onClick={() => setIsResetAllModalOpen(true)}
                    className="px-4 py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-2 border border-red-500/30 bg-red-500/5 text-red-500 hover:bg-red-600 hover:text-white"
                    title="현재 세트 전체 기록 초기화"
                  >
                    <Trash2 size={16} />
                    전체 취소
                  </button>
                </div>

                {/* Tab Switcher */}
                <div className="flex p-1 bg-white/5 rounded-2xl border border-white/5">
                  <button 
                    onClick={() => setRecordingTab('defense')}
                    className={`flex-1 py-3 rounded-xl font-black text-[11px] uppercase tracking-widest transition-all ${
                      recordingTab === 'defense' ? 'bg-green-600 text-white shadow-lg shadow-green-500/20' : 'text-gray-500 hover:text-white'
                    }`}
                  >
                    수비 (DEFENSE)
                  </button>
                  <button 
                    onClick={() => setRecordingTab('attack')}
                    className={`flex-1 py-3 rounded-xl font-black text-[11px] uppercase tracking-widest transition-all ${
                      recordingTab === 'attack' ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'text-gray-500 hover:text-white'
                    }`}
                  >
                    공격 (ATTACK)
                  </button>
                </div>

                <div className="flex-1 flex flex-col gap-4 overflow-y-auto pr-2 custom-scrollbar">
                  {recordingTab === 'attack' ? (
                    <>
                      {/* Serve Group */}
                      <div className="space-y-2">
                        <h4 className="text-[11px] font-black text-blue-400 uppercase tracking-[0.1em] mb-1">서브 득점 (SERVE)</h4>
                        <div className="grid grid-cols-3 gap-2">
                          {STAT_CATEGORIES.filter(c => c.group === 'serve').map(cat => (
                            <ActionButton 
                              key={cat.key} 
                              cat={cat} 
                              value={selectedPlayer && currentMatch ? allRecords.filter(r => r.playerId === selectedPlayer.id && r.matchId === currentMatch.id && r.setNumber === currentSet && (r as any)[cat.key] === 1).length : 0}
                              active={pendingAction === cat.key}
                              disabled={isEditMode} 
                              onRecord={(delta) => handleRecord(cat.key, delta)} 
                              small
                            />
                          ))}
                        </div>
                      </div>

                      {/* Set Group */}
                      <div className="space-y-2">
                        <h4 className="text-[11px] font-black text-blue-500 uppercase tracking-[0.1em] mb-1">세트 (SET)</h4>
                        <div className="grid grid-cols-3 gap-2">
                          {STAT_CATEGORIES.filter(c => c.group === 'set').map(cat => (
                            <ActionButton 
                              key={cat.key} 
                              cat={cat} 
                              value={selectedPlayer && currentMatch ? allRecords.filter(r => r.playerId === selectedPlayer.id && r.matchId === currentMatch.id && r.setNumber === currentSet && (r as any)[cat.key] === 1).length : 0}
                              active={pendingAction === cat.key}
                              disabled={isEditMode} 
                              onRecord={(delta) => handleRecord(cat.key, delta)} 
                              small
                            />
                          ))}
                        </div>
                      </div>

                      {/* Attack Group */}
                      <div className="space-y-2">
                        <h4 className="text-[11px] font-black text-blue-500 uppercase tracking-[0.1em] mb-1">공격 (ATTACK)</h4>
                        <div className="grid grid-cols-3 gap-2">
                          {STAT_CATEGORIES.filter(c => c.group === 'attack').map(cat => (
                            <ActionButton 
                              key={cat.key} 
                              cat={cat} 
                              value={selectedPlayer && currentMatch ? allRecords.filter(r => r.playerId === selectedPlayer.id && r.matchId === currentMatch.id && r.setNumber === currentSet && (r as any)[cat.key] === 1).length : 0}
                              active={pendingAction === cat.key}
                              disabled={isEditMode} 
                              onRecord={(delta) => handleRecord(cat.key, delta)} 
                              small
                            />
                          ))}
                        </div>
                      </div>

                      {/* Blocking Group */}
                      <div className="space-y-2">
                        <h4 className="text-[11px] font-black text-cyan-500 uppercase tracking-[0.1em] mb-1">블로킹 득점 (BLOCKING)</h4>
                        <div className="grid grid-cols-3 gap-2">
                          {STAT_CATEGORIES.filter(c => c.group === 'blocking').map(cat => (
                            <ActionButton 
                              key={cat.key} 
                              cat={cat} 
                              value={selectedPlayer && currentMatch ? allRecords.filter(r => r.playerId === selectedPlayer.id && r.matchId === currentMatch.id && r.setNumber === currentSet && (r as any)[cat.key] === 1).length : 0}
                              active={pendingAction === cat.key}
                              disabled={isEditMode} 
                              onRecord={(delta) => handleRecord(cat.key, delta)} 
                              small
                            />
                          ))}
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      {/* Dig Group */}
                      <div className="space-y-2">
                        <h4 className="text-[11px] font-black text-green-600 uppercase tracking-[0.1em] mb-1">디그 (DIG)</h4>
                        <div className="grid grid-cols-2 gap-2">
                          {STAT_CATEGORIES.filter(c => c.group === 'dig').map(cat => (
                            <ActionButton 
                              key={cat.key} 
                              cat={cat} 
                              value={selectedPlayer && currentMatch ? allRecords.filter(r => r.playerId === selectedPlayer.id && r.matchId === currentMatch.id && r.setNumber === currentSet && (r as any)[cat.key] === 1).length : 0}
                              active={pendingAction === cat.key}
                              disabled={isEditMode} 
                              onRecord={(delta) => handleRecord(cat.key, delta)} 
                              small
                            />
                          ))}
                        </div>
                      </div>

                      {/* Receive Group */}
                      <div className="space-y-2">
                        <h4 className="text-[11px] font-black text-green-500 uppercase tracking-[0.1em] mb-1">리시브 정확</h4>
                        <div className="grid grid-cols-3 gap-2">
                          {STAT_CATEGORIES.filter(c => c.group === 'receive').map(cat => (
                            <ActionButton 
                              key={cat.key} 
                              cat={cat} 
                              value={selectedPlayer && currentMatch ? allRecords.filter(r => r.playerId === selectedPlayer.id && r.matchId === currentMatch.id && r.setNumber === currentSet && (r as any)[cat.key] === 1).length : 0}
                              active={pendingAction === cat.key}
                              disabled={isEditMode} 
                              onRecord={(delta) => handleRecord(cat.key, delta)} 
                              small
                            />
                          ))}
                        </div>
                      </div>

                      {/* Misc Group */}
                      <div className="space-y-2">
                        <h4 className="text-[11px] font-black text-gray-500 uppercase tracking-[0.1em] mb-1">기타 (MISC)</h4>
                        <div className="grid grid-cols-3 gap-2">
                          {STAT_CATEGORIES.filter(c => c.group === 'misc').map(cat => (
                            <ActionButton 
                              key={cat.key} 
                              cat={cat} 
                              value={selectedPlayer && currentMatch ? allRecords.filter(r => r.playerId === selectedPlayer.id && r.matchId === currentMatch.id && r.setNumber === currentSet && (r as any)[cat.key] === 1).length : 0}
                              active={pendingAction === cat.key}
                              disabled={isEditMode} 
                              onRecord={(delta) => handleRecord(cat.key, delta)} 
                              small
                            />
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Current Stats Summary */}
                {selectedPlayer && (
                  <div className="mt-auto pt-3 border-t border-white/10 bg-[#1A1C1E] px-1">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 bg-blue-600 rounded-full flex items-center justify-center text-white font-black text-[10px]">
                          {selectedPlayer.number}
                        </div>
                        <div>
                          <h4 className="text-xs font-black text-white leading-none">{selectedPlayer.name}</h4>
                          <p className="text-[8px] font-bold text-gray-500 uppercase tracking-widest mt-0.5">기록 요약</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => setSelectedPlayerId(null)}
                        className="p-1.5 text-gray-500 hover:text-white transition-colors"
                        title="선택 해제"
                      >
                        <RotateCcw size={14} />
                      </button>
                    </div>
                    
                    <div className="space-y-4 max-h-[35vh] overflow-y-auto custom-scrollbar pr-1">
                      {/* Match Total Summary - Compact */}
                      <div className="bg-orange-600/5 border border-orange-500/20 rounded-xl p-3">
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-[9px] font-black text-orange-500 uppercase tracking-widest flex items-center gap-1.5">
                            <Trophy size={10} />
                            경기 전체 기록
                          </p>
                        </div>
                        {(() => {
                          const matchRecords = allRecords.filter(r => r.playerId === selectedPlayerId && r.matchId === currentMatch?.id);
                          const total = matchRecords.reduce((acc, r) => ({
                            attack: acc.attack + (r.attackKill || 0),
                            serve: acc.serve + (r.serveAce || 0),
                            blocking: acc.blocking + (r.blockKill || 0),
                            errors: acc.errors + (r.attackError || 0) + (r.serveError || 0) + (r.receiveFail || 0) + (r.digFail || 0) + (r.netError || 0) + (r.lineOut || 0) + (r.otherError || 0) + (r.setError || 0),
                          }), { attack: 0, serve: 0, blocking: 0, errors: 0 });

                          return (
                            <div className="grid grid-cols-3 gap-1.5">
                              <div className="flex flex-col items-center p-1.5 bg-white/2 rounded-lg">
                                <span className="text-[7px] font-black text-gray-500 uppercase">득점</span>
                                <span className="text-sm font-black text-white">{total.attack + total.serve + total.blocking}</span>
                              </div>
                              <div className="flex flex-col items-center p-1.5 bg-white/2 rounded-lg">
                                <span className="text-[7px] font-black text-gray-500 uppercase">공격</span>
                                <span className="text-sm font-black text-blue-400">{total.attack}</span>
                              </div>
                              <div className="flex flex-col items-center p-1.5 bg-white/2 rounded-lg">
                                <span className="text-[7px] font-black text-gray-500 uppercase">범실</span>
                                <span className="text-sm font-black text-red-400">{total.errors}</span>
                              </div>
                            </div>
                          );
                        })()}
                      </div>

                      {/* Sets Breakdown - Compact Vertical List */}
                      <div className="space-y-2">
                        <p className="text-[9px] font-black text-blue-500 uppercase tracking-widest flex items-center gap-1.5 px-1">
                          <Activity size={10} />
                          세트별 상세 기록
                        </p>
                        <div className="space-y-2">
                          {(() => {
                            const matchRecords = allRecords
                              .filter(r => r.playerId === selectedPlayerId && r.matchId === currentMatch?.id)
                              .sort((a, b) => b.setNumber - a.setNumber);
                            
                            if (matchRecords.length === 0) {
                              return <p className="text-gray-500 text-[9px] italic px-1">기록된 세트가 없습니다.</p>;
                            }

                            return matchRecords.map((r, idx) => (
                              <div key={r.id || `${r.matchId}-${r.playerId}-${r.setNumber}-${idx}`} className={`p-3 rounded-xl border transition-all ${
                                r.setNumber === currentSet 
                                  ? 'bg-blue-600/10 border-blue-500/30 shadow-md shadow-blue-500/5' 
                                  : 'bg-white/2 border-white/5'
                              }`}>
                                <div className="flex items-center justify-between mb-2">
                                  <div className="flex items-center gap-1.5">
                                    <span className={`w-1.5 h-1.5 rounded-full ${r.setNumber === currentSet ? 'bg-blue-500 animate-pulse' : 'bg-gray-600'}`} />
                                    <span className="text-[10px] font-black text-white">{r.setNumber}세트</span>
                                  </div>
                                  {r.setNumber === currentSet && (
                                    <span className="text-[7px] font-black text-blue-500 bg-blue-500/10 px-1.5 py-0.5 rounded-full uppercase tracking-widest">진행중</span>
                                  )}
                                </div>
                                <div className="grid grid-cols-3 gap-1.5">
                                  <StatBox label="공격" value={r.attackKill || 0} color="blue" compact />
                                  <StatBox label="서브 득점" value={r.serveAce || 0} color="blue" compact />
                                  <StatBox label="블로킹 득점" value={r.blockKill || 0} color="cyan" compact />
                                  <StatBox label="디그" value={r.digSuccess || 0} color="green" compact />
                                  <StatBox label="리시브" value={r.receiveExcellent || 0} color="green" compact />
                                  <StatBox label="범실" value={(r.attackError || 0) + (r.serveError || 0) + (r.receiveFail || 0) + (r.digFail || 0) + (r.netError || 0) + (r.lineOut || 0) + (r.otherError || 0) + (r.setError || 0)} color="red" compact />
                                </div>
                              </div>
                            ));
                          })()}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Set End Modal */}
              <AnimatePresence>
                {isSetEndModalOpen && (
                  <motion.div 
                    key="set-end-modal-container"
                    className="fixed inset-0 z-[100] flex items-center justify-center p-4"
                  >
                    <motion.div 
                      key="set-end-overlay"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 bg-black/80 backdrop-blur-sm"
                      onClick={() => setIsSetEndModalOpen(false)}
                    />
                    <motion.div 
                      key="set-end-modal"
                      initial={{ opacity: 0, scale: 0.9, y: 20 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.9, y: 20 }}
                      className="relative bg-[#1A1C1E] rounded-[2rem] p-6 md:p-8 border border-white/10 w-full max-w-md shadow-2xl"
                    >
                      <h3 className="text-2xl font-black text-white mb-2">{currentSet}세트 종료</h3>
                      <p className="text-gray-500 text-sm mb-6">세트 점수를 기록하고 다음 단계로 진행합니다.</p>
                      
                      <div className="grid grid-cols-2 gap-8 mb-8">
                        <div className="flex flex-col items-center gap-4">
                          <span className="text-[10px] font-black text-blue-500 uppercase tracking-widest">{teamName}</span>
                          <div className="flex items-center gap-4">
                            <button 
                              onClick={() => setOurScore(Math.max(0, ourScore - 1))}
                              className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-white"
                            >
                              <Minus size={20} />
                            </button>
                            <input 
                              type="number" 
                              value={ourScore} 
                              onChange={(e) => setOurScore(parseInt(e.target.value) || 0)}
                              className="text-4xl font-black text-white w-20 text-center bg-transparent border-none focus:outline-none"
                            />
                            <button 
                              onClick={() => setOurScore(ourScore + 1)}
                              className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white"
                            >
                              <Plus size={20} />
                            </button>
                          </div>
                        </div>
                        <div className="flex flex-col items-center gap-4">
                          <span className="text-[10px] font-black text-red-500 uppercase tracking-widest">상대팀</span>
                          <div className="flex items-center gap-4">
                            <button 
                              onClick={() => setOpponentScore(Math.max(0, opponentScore - 1))}
                              className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-white"
                            >
                              <Minus size={20} />
                            </button>
                            <input 
                              type="number" 
                              value={opponentScore} 
                              onChange={(e) => setOpponentScore(parseInt(e.target.value) || 0)}
                              className="text-4xl font-black text-white w-20 text-center bg-transparent border-none focus:outline-none"
                            />
                            <button 
                              onClick={() => setOpponentScore(opponentScore + 1)}
                              className="w-10 h-10 rounded-xl bg-red-600 flex items-center justify-center text-white"
                            >
                              <Plus size={20} />
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col gap-3">
                        <button 
                          disabled={isSaving || !hasRecordingPermission}
                          onClick={async () => {
                            if (!hasRecordingPermission) {
                              toast.error('권한이 없습니다.');
                              return;
                            }
                            if (!currentMatch) {
                              toast.error("현재 진행 중인 경기가 없습니다.");
                              return;
                            }
                            
                            setIsSaving(true);
                            try {
                              const newSetScore: SetScore = {
                                setNumber: currentSet,
                                ourScore,
                                opponentScore
                              };
                              
                              const updatedMatch = {
                                ...currentMatch,
                                setScores: [...(currentMatch.setScores || []), newSetScore]
                              };
                              
                              // Update local state
                              setMatches(prev => prev.map(m => m.id === currentMatch.id ? updatedMatch : m));
                              setCurrentMatch(updatedMatch);

                              // Save to DB if logged in
                              if (user) {
                                try {
                                  const matchRecords = allRecords.filter(r => r.matchId === currentMatch.id);
                                  await saveMatchToDb(updatedMatch, matchRecords);
                                  console.log("Match saved successfully during set transition");
                                } catch (err) {
                                  console.error("Failed to save match during set transition:", err);
                                  toast.error("데이터베이스 저장에 실패했습니다. 다시 시도해주세요.");
                                  setIsSaving(false);
                                  return;
                                }
                              }

                              // Proceed to next set
                              const nextSet = currentSet + 1;
                              const nextSetExists = allRecords.some(r => r.matchId === currentMatch.id && r.setNumber === nextSet);
                              
                              if (!nextSetExists) {
                                const nextSetRecords: StatRecord[] = players.map(p => ({
                                  id: `record-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                                  playerId: p.id,
                                  matchId: currentMatch.id,
                                  setNumber: nextSet,
                                  attackKill: 0,
                                  attackError: 0,
                                  attackBlocked: 0,
                                  attackRebound: 0,
                                  serveAce: 0,
                                  serveError: 0,
                                  serveSuccess: 0,
                                  blockKill: 0,
                                  blockSuccess: 0,
                                  digSuccess: 0,
                                  digFail: 0,
                                  receiveExcellent: 0,
                                  receiveSuccess: 0,
                                  receiveFail: 0,
                                  netError: 0,
                                  lineOut: 0,
                                  otherError: 0,
                                  setAssist: 0,
                                  setError: 0,
                                  clutchPoints: 0,
                                }));
                                setAllRecords(prev => [...prev, ...nextSetRecords]);
                              }
                              
                              setCurrentSet(nextSet);
                              setIsSetEndModalOpen(false);
                              setOurScore(0);
                              setOpponentScore(0);
                              toast.success("세트가 저장되었습니다. 다음 세트를 시작합니다.");
                            } finally {
                              setIsSaving(false);
                            }
                          }}
                          className={`w-full ${isSaving ? 'bg-blue-600/50' : 'bg-blue-600'} text-white py-4 rounded-2xl font-black text-lg shadow-xl shadow-blue-600/20 flex items-center justify-center gap-2`}
                        >
                          {isSaving ? '저장 중...' : '다음 세트로 진행'}
                        </button>
                        <button 
                          disabled={isSaving || !hasRecordingPermission}
                          onClick={async () => {
                            if (!hasRecordingPermission) {
                              toast.error('권한이 없습니다.');
                              return;
                            }
                            if (!currentMatch) {
                              toast.error("현재 진행 중인 경기가 없습니다.");
                              return;
                            }

                            setIsSaving(true);
                            try {
                              const newSetScore: SetScore = {
                                setNumber: currentSet,
                                ourScore,
                                opponentScore
                              };
                              
                              const updatedMatch = {
                                ...currentMatch,
                                setScores: [...(currentMatch.setScores || []), newSetScore]
                              };
                              
                              // Update local state
                              setMatches(prev => prev.map(m => m.id === currentMatch.id ? updatedMatch : m));
                              
                              // Save to DB if logged in
                              if (user) {
                                try {
                                  const matchRecords = allRecords.filter(r => r.matchId === currentMatch.id);
                                  await saveMatchToDb(updatedMatch, matchRecords);
                                  console.log("Match saved successfully during match end");
                                } catch (err) {
                                  console.error("Failed to save match during match end:", err);
                                  toast.error("데이터베이스 저장에 실패했습니다. 다시 시도해주세요.");
                                  setIsSaving(false);
                                  return;
                                }
                              }

                              setCurrentMatch(null);
                              setView('home');
                              setIsSetEndModalOpen(false);
                              setOurScore(0);
                              setOpponentScore(0);
                              toast.success("경기가 종료되고 저장되었습니다.");
                            } finally {
                              setIsSaving(false);
                            }
                          }}
                          className={`w-full ${isSaving ? 'bg-white/5 opacity-50' : 'bg-white/5'} text-white py-4 rounded-2xl font-bold border border-white/10 flex items-center justify-center gap-2`}
                        >
                          {isSaving ? '저장 중...' : '경기 종료 및 저장'}
                        </button>
                      </div>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Serve Outcome Modal */}
              <AnimatePresence>
                {isServeModalOpen && (
                  <motion.div 
                    key="serve-modal-container"
                    className="fixed inset-0 z-[110] flex items-center justify-center p-6"
                  >
                    <motion.div 
                      key="serve-modal-overlay"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 bg-black/80 backdrop-blur-sm"
                      onClick={() => {
                        setIsServeModalOpen(false);
                        setServePlayerId(null);
                      }}
                    />
                    <motion.div 
                      key="serve-modal-content"
                      initial={{ scale: 0.9, y: 20, opacity: 0 }}
                      animate={{ scale: 1, y: 0, opacity: 1 }}
                      exit={{ scale: 0.9, y: 20, opacity: 0 }}
                      className="relative w-full max-w-md bg-[#1A1C1E] rounded-[2rem] md:rounded-[3rem] p-6 md:p-8 border border-white/10 shadow-2xl"
                    >
                      <div className="flex flex-col items-center text-center mb-8">
                        <div className="w-16 h-16 bg-blue-600/20 rounded-2xl flex items-center justify-center text-blue-500 mb-4">
                          <Zap size={32} />
                        </div>
                        <h3 className="text-2xl font-black text-white mb-2">서브 결과 선택</h3>
                        <p className="text-gray-500 font-bold text-sm">
                          {players.find(p => p.id === servePlayerId)?.name} 선수의 서브 결과를 선택하세요
                        </p>
                      </div>

                      <div className="grid grid-cols-3 gap-4 mb-8">
                        {[
                          { label: '서브 에이스', key: 'serveAce', color: 'bg-blue-600', icon: <Trophy size={20} /> },
                          { label: '서브 범실', key: 'serveError', color: 'bg-red-600', icon: <Minus size={20} /> },
                          { label: '서브 성공', key: 'serveSuccess', color: 'bg-green-600', icon: <Check size={20} /> },
                        ].map((outcome) => (
                          <button
                            key={outcome.key}
                            onClick={() => {
                              if (servePlayerId && currentMatch) {
                                const clutchPointAdded = outcome.key === 'serveAce' && ourScore >= 20;
                                setAllRecords(prev => prev.map(r => {
                                  if (r.playerId === servePlayerId && r.matchId === currentMatch.id && r.setNumber === currentSet) {
                                    let updated = { ...r, [outcome.key]: (r[outcome.key as StatKey] || 0) + 1 };
                                    if (clutchPointAdded) {
                                      updated = { ...updated, clutchPoints: (updated.clutchPoints || 0) + 1 };
                                    }
                                    return updated;
                                  }
                                  return r;
                                }));
                                setActionHistory(prev => [...prev, {
                                  playerId: servePlayerId,
                                  statKey: outcome.key as StatKey,
                                  matchId: currentMatch.id,
                                  setNumber: currentSet,
                                  clutchPointAdded
                                }].slice(-20));
                              }
                              setIsServeModalOpen(false);
                              setServePlayerId(null);
                            }}
                            className={`${outcome.color} text-white p-4 md:p-6 rounded-2xl md:rounded-3xl flex flex-col items-center justify-center gap-3 transition-all hover:scale-105 active:scale-95 shadow-xl shadow-black/20`}
                          >
                            {outcome.icon}
                            <span className="font-black text-[10px] text-center leading-tight">{outcome.label}</span>
                          </button>
                        ))}
                      </div>

                      <button 
                        onClick={() => {
                          setIsServeModalOpen(false);
                          setServePlayerId(null);
                        }}
                        className="w-full bg-white/5 text-white py-4 rounded-2xl font-bold border border-white/10"
                      >
                        취소
                      </button>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
              
              {/* Spike Outcome Modal */}
              <AnimatePresence>
                {isSpikeModalOpen && (
                  <motion.div 
                    key="spike-modal-container"
                    className="fixed inset-0 z-[110] flex items-center justify-center p-6"
                  >
                    <motion.div 
                      key="spike-modal-overlay"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 bg-black/80 backdrop-blur-sm"
                      onClick={() => {
                        setIsSpikeModalOpen(false);
                        setSpikePlayerId(null);
                      }}
                    />
                    <motion.div 
                      key="spike-modal-content"
                      initial={{ scale: 0.9, y: 20, opacity: 0 }}
                      animate={{ scale: 1, y: 0, opacity: 1 }}
                      exit={{ scale: 0.9, y: 20, opacity: 0 }}
                      className="relative w-full max-w-md bg-[#1A1C1E] rounded-[2rem] md:rounded-[3rem] p-6 md:p-8 border border-white/10 shadow-2xl"
                    >
                      <div className="flex flex-col items-center text-center mb-8">
                        <div className="w-16 h-16 bg-blue-600/20 rounded-2xl flex items-center justify-center text-blue-500 mb-4">
                          <Sword size={32} />
                        </div>
                        <h3 className="text-2xl font-black text-white mb-2">스파이크 결과 선택</h3>
                        <p className="text-gray-500 font-bold text-sm">
                          {players.find(p => p.id === spikePlayerId)?.name} 선수의 공격 결과를 선택하세요
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-4 mb-8">
                        {[
                          { label: '득점 (Kill)', key: 'attackKill', color: 'bg-blue-600', icon: <Medal size={20} /> },
                          { label: '범실 (Error)', key: 'attackError', color: 'bg-red-600', icon: <X size={20} /> },
                          { label: '공격 리바운드', key: 'attackRebound', color: 'bg-blue-400', icon: <RotateCcw size={20} /> },
                        ].map((outcome) => (
                          <button
                            key={outcome.key}
                            onClick={() => {
                              if (spikePlayerId && currentMatch) {
                                const clutchPointAdded = outcome.key === 'attackKill' && ourScore >= 20;
                                setAllRecords(prev => prev.map(r => {
                                  if (r.playerId === spikePlayerId && r.matchId === currentMatch.id && r.setNumber === currentSet) {
                                    let updated = { ...r, [outcome.key]: (r[outcome.key as StatKey] || 0) + 1 };
                                    if (clutchPointAdded) {
                                      updated = { ...updated, clutchPoints: (updated.clutchPoints || 0) + 1 };
                                    }
                                    return updated;
                                  }
                                  return r;
                                }));
                                setActionHistory(prev => [...prev, {
                                  playerId: spikePlayerId,
                                  statKey: outcome.key as StatKey,
                                  matchId: currentMatch.id,
                                  setNumber: currentSet,
                                  clutchPointAdded
                                }].slice(-20));
                              }
                              setIsSpikeModalOpen(false);
                              setSpikePlayerId(null);
                            }}
                            className={`${outcome.color} text-white p-4 md:p-6 rounded-2xl md:rounded-3xl flex flex-col items-center justify-center gap-3 transition-all hover:scale-105 active:scale-95 shadow-xl shadow-black/20`}
                          >
                            {outcome.icon}
                            <span className="font-black text-sm text-center leading-tight">{outcome.label}</span>
                          </button>
                        ))}
                      </div>

                      <button 
                        onClick={() => {
                          setIsSpikeModalOpen(false);
                          setSpikePlayerId(null);
                        }}
                        className="w-full bg-white/5 text-white py-4 rounded-2xl font-bold border border-white/10"
                      >
                        취소
                      </button>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Receive Outcome Modal */}
              <AnimatePresence>
                {isReceiveModalOpen && (
                  <motion.div 
                    key="receive-modal-container"
                    className="fixed inset-0 z-[110] flex items-center justify-center p-6"
                  >
                    <motion.div 
                      key="receive-modal-overlay"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 bg-black/80 backdrop-blur-sm"
                      onClick={() => {
                        setIsReceiveModalOpen(false);
                        setReceivePlayerId(null);
                      }}
                    />
                    <motion.div 
                      key="receive-modal-content"
                      initial={{ scale: 0.9, y: 20, opacity: 0 }}
                      animate={{ scale: 1, y: 0, opacity: 1 }}
                      exit={{ scale: 0.9, y: 20, opacity: 0 }}
                      className="relative w-full max-w-md bg-[#1A1C1E] rounded-[2rem] md:rounded-[3rem] p-6 md:p-8 border border-white/10 shadow-2xl"
                    >
                      <div className="flex flex-col items-center text-center mb-8">
                        <div className="w-16 h-16 bg-green-600/20 rounded-2xl flex items-center justify-center text-green-500 mb-4">
                          <Shield size={32} />
                        </div>
                        <h3 className="text-2xl font-black text-white mb-2">리시브 결과 선택</h3>
                        <p className="text-gray-500 font-bold text-sm">
                          {players.find(p => p.id === receivePlayerId)?.name} 선수의 리시브 결과를 선택하세요
                        </p>
                      </div>

                      <div className="grid grid-cols-3 gap-4 mb-8">
                        {[
                          { label: '정확 (Ex)', key: 'receiveExcellent', color: 'bg-green-500', icon: <Check size={20} /> },
                          { label: '성공 (OK)', key: 'receiveSuccess', color: 'bg-green-400', icon: <Check size={20} /> },
                          { label: '실패 (Fail)', key: 'receiveFail', color: 'bg-red-600', icon: <Minus size={20} /> },
                        ].map((outcome) => (
                          <button
                            key={outcome.key}
                            onClick={() => {
                              if (receivePlayerId && currentMatch) {
                                setAllRecords(prev => prev.map(r => {
                                  if (r.playerId === receivePlayerId && r.matchId === currentMatch.id && r.setNumber === currentSet) {
                                    return { ...r, [outcome.key]: (r[outcome.key as StatKey] || 0) + 1 };
                                  }
                                  return r;
                                }));
                                setActionHistory(prev => [...prev, {
                                  playerId: receivePlayerId,
                                  statKey: outcome.key as StatKey,
                                  matchId: currentMatch.id,
                                  setNumber: currentSet,
                                  clutchPointAdded: false
                                }].slice(-20));
                              }
                              setIsReceiveModalOpen(false);
                              setReceivePlayerId(null);
                            }}
                            className={`${outcome.color} text-white p-4 md:p-6 rounded-2xl md:rounded-3xl flex flex-col items-center justify-center gap-3 transition-all hover:scale-105 active:scale-95 shadow-xl shadow-black/20`}
                          >
                            {outcome.icon}
                            <span className="font-black text-[10px] text-center leading-tight">{outcome.label}</span>
                          </button>
                        ))}
                      </div>

                      <button 
                        onClick={() => {
                          setIsReceiveModalOpen(false);
                          setReceivePlayerId(null);
                        }}
                        className="w-full bg-white/5 text-white py-4 rounded-2xl font-bold border border-white/10"
                      >
                        취소
                      </button>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Reset All Records Modal */}
              <AnimatePresence>
                {isResetAllModalOpen && (
                  <motion.div 
                    key="reset-all-modal-container"
                    className="fixed inset-0 z-[120] flex items-center justify-center p-6"
                  >
                    <motion.div 
                      key="reset-all-modal-overlay"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 bg-black/90 backdrop-blur-md"
                      onClick={() => setIsResetAllModalOpen(false)}
                    />
                    <motion.div 
                      key="reset-all-modal-content"
                      initial={{ scale: 0.9, y: 20, opacity: 0 }}
                      animate={{ scale: 1, y: 0, opacity: 1 }}
                      exit={{ scale: 0.9, y: 20, opacity: 0 }}
                      className="relative w-full max-w-md bg-[#1A1C1E] rounded-[2.5rem] p-8 border border-red-500/30 shadow-2xl overflow-hidden"
                    >
                      {/* Danger Background Glow */}
                      <div className="absolute -top-24 -right-24 w-48 h-48 bg-red-600/20 rounded-full blur-[80px]" />
                      
                      <div className="flex flex-col items-center text-center mb-8 relative z-10">
                        <div className="w-20 h-20 bg-red-600/20 rounded-3xl flex items-center justify-center text-red-500 mb-6 border border-red-500/30">
                          <ShieldAlert size={40} />
                        </div>
                        <h3 className="text-3xl font-black text-white mb-4 tracking-tighter">전체 기록 초기화</h3>
                        <div className="space-y-2">
                          <p className="text-red-400 font-black text-sm uppercase tracking-widest">주의: 되돌릴 수 없습니다</p>
                          <p className="text-gray-400 font-bold text-sm leading-relaxed">
                            현재 진행 중인 <span className="text-white font-black">{currentSet}세트</span>의 모든 선수 기록이 0으로 초기화됩니다. 정말 진행하시겠습니까?
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col gap-3 relative z-10">
                        <button 
                          onClick={resetAllRecords}
                          className="w-full bg-red-600 text-white py-5 rounded-2xl font-black text-lg shadow-xl shadow-red-600/20 hover:bg-red-500 transition-all flex items-center justify-center gap-3"
                        >
                          <Trash2 size={24} />
                          네, 모두 삭제합니다
                        </button>
                        <button 
                          onClick={() => setIsResetAllModalOpen(false)}
                          className="w-full bg-white/5 text-white py-4 rounded-2xl font-bold border border-white/10 hover:bg-white/10 transition-all"
                        >
                          아니오, 돌아가기
                        </button>
                      </div>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
                </motion.div>
              );
              case 'stats': return (
                <motion.div 
                  key="stats"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="p-3 md:p-6 flex flex-col max-w-7xl mx-auto w-full"
                >
              <header className="flex flex-col lg:flex-row lg:items-center justify-between mb-4 md:mb-6 gap-4">
                <div className="flex flex-col md:flex-row md:items-center gap-4 md:gap-8">
                  <div>
                    <h1 className="text-2xl md:text-3xl font-black italic tracking-tighter text-white">
                      V-COURT <span className="ml-2 not-italic">전술 분석</span>
                    </h1>
                  </div>
                  
                  <div className="hidden md:block h-12 w-px bg-white/10 mx-4" />
                  
                  <div className="flex flex-col gap-1 w-full md:w-auto">
                    <span className="text-[10px] font-black text-blue-500 uppercase tracking-widest">데이터 소스</span>
                    <div className="flex flex-col sm:flex-row gap-2 w-full">
                      <select 
                        value={selectedTournamentId}
                        onChange={(e) => {
                          setSelectedTournamentId(e.target.value);
                          setSelectedDbMatchId(null);
                        }}
                        className="bg-[#1A1C1E] border border-white/10 rounded-xl px-3 py-2 text-xs md:text-sm font-bold text-white focus:outline-none focus:border-blue-500 w-full sm:w-auto"
                      >
                        <option value="all">전체 로컬 데이터</option>
                        {selectedTournamentId === 'none' && <option value="none">개별 경기 선택됨</option>}
                        {tournaments.map(t => (
                          <option key={t.id} value={t.id}>{t.name}</option>
                        ))}
                      </select>
                      
                      {user && (
                        <select 
                          value={selectedDbMatchId || ''}
                          onChange={(e) => {
                            setSelectedDbMatchId(e.target.value || null);
                            setSelectedTournamentId('none');
                          }}
                          className="bg-[#1A1C1E] border border-blue-500/30 rounded-xl px-3 py-2 text-xs md:text-sm font-bold text-white focus:outline-none focus:border-blue-500 w-full sm:w-auto"
                        >
                          <option value="">{selectedTournamentId !== 'all' && selectedTournamentId !== 'none' ? '대회 전체 데이터' : '데이터베이스 경기 선택...'}</option>
                          {matches.map(m => (
                            <option key={m.id} value={m.id}>{m.date} - {m.opponent}</option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>
                </div>
                {!user ? (
                  <button 
                    onClick={handleLogin}
                    className="bg-white text-black px-6 py-3 md:px-8 md:py-4 rounded-2xl font-black flex items-center gap-3 shadow-xl hover:scale-105 transition-all w-full md:w-auto justify-center"
                  >
                    Google 로그인하여 저장
                  </button>
                ) : (
                  <div className="flex items-center gap-4 w-full md:w-auto justify-end">
                    <div className="text-right">
                      <p className="text-[10px] md:text-xs font-bold text-gray-500 uppercase">Logged in as</p>
                      <p className="text-xs md:text-sm font-black text-white">{user.displayName}</p>
                    </div>
                    <img src={user.photoURL || ''} className="w-8 h-8 md:w-10 md:h-10 rounded-full border border-white/10" referrerPolicy="no-referrer" />
                  </div>
                )}
              </header>

              <div className="mb-6 flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-4">
                <div className="flex p-1 bg-white/5 rounded-2xl border border-white/5 w-full lg:w-fit overflow-x-auto custom-scrollbar no-scrollbar">
                  <button 
                    onClick={() => setAnalysisTab('summary')}
                    className={`flex-1 lg:flex-none px-4 md:px-6 py-2 md:py-3 rounded-xl font-black text-[10px] md:text-[11px] uppercase tracking-widest transition-all whitespace-nowrap ${
                      analysisTab === 'summary' ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'text-gray-500 hover:text-white'
                    }`}
                  >
                    종합 분석
                  </button>
                  <button 
                    onClick={() => setAnalysisTab('attack')}
                    className={`flex-1 lg:flex-none px-4 md:px-6 py-2 md:py-3 rounded-xl font-black text-[10px] md:text-[11px] uppercase tracking-widest transition-all whitespace-nowrap ${
                      analysisTab === 'attack' ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'text-gray-500 hover:text-white'
                    }`}
                  >
                    공격 분석
                  </button>
                  <button 
                    onClick={() => setAnalysisTab('defense')}
                    className={`flex-1 lg:flex-none px-4 md:px-6 py-2 md:py-3 rounded-xl font-black text-[10px] md:text-[11px] uppercase tracking-widest transition-all whitespace-nowrap ${
                      analysisTab === 'defense' ? 'bg-green-600 text-white shadow-lg shadow-green-500/20' : 'text-gray-500 hover:text-white'
                    }`}
                  >
                    수비 분석
                  </button>
                  <button 
                    onClick={() => setAnalysisTab('serveSet')}
                    className={`flex-1 lg:flex-none px-4 md:px-6 py-2 md:py-3 rounded-xl font-black text-[10px] md:text-[11px] uppercase tracking-widest transition-all whitespace-nowrap ${
                      analysisTab === 'serveSet' ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/20' : 'text-gray-500 hover:text-white'
                    }`}
                  >
                    서브/세트 분석
                  </button>
                  <button 
                    onClick={() => setAnalysisTab('tournaments')}
                    className={`flex-1 lg:flex-none px-4 md:px-6 py-2 md:py-3 rounded-xl font-black text-[10px] md:text-[11px] uppercase tracking-widest transition-all whitespace-nowrap ${
                      analysisTab === 'tournaments' ? 'bg-orange-600 text-white shadow-lg shadow-orange-500/20' : 'text-gray-500 hover:text-white'
                    }`}
                  >
                    대회 관리
                  </button>
                </div>
              </div>

              <div className="bg-[#1A1C1E] rounded-[2rem] md:rounded-[3rem] border border-white/5 flex-1 mb-10">
                {analysisTab === 'tournaments' ? (
                  <div className="p-4 sm:p-10 space-y-6 sm:space-y-8">
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                      <div className="flex flex-col gap-1 sm:gap-2">
                        <h3 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2 sm:gap-3">
                          <Trophy className="text-orange-500" size={24} />
                          참가 대회 관리
                        </h3>
                        <p className="text-gray-500 text-[10px] sm:text-sm font-bold uppercase tracking-widest">대회별 경기 기록 및 통계 관리</p>
                      </div>
                      <div className="flex gap-2 w-full sm:w-auto">
                        <input 
                          type="text" 
                          placeholder="새 대회 이름"
                          value={newTournamentName}
                          onChange={(e) => setNewTournamentName(e.target.value)}
                          className="bg-white/5 border border-white/10 rounded-xl px-3 sm:px-4 py-2 text-white focus:outline-none focus:border-orange-500 text-xs sm:text-sm flex-1 sm:w-64"
                        />
                        <button 
                          onClick={async () => {
                            if (!hasManagementPermission || !currentTeamId) {
                              toast.error('팀 관리자만 대회를 추가할 수 있습니다.');
                              return;
                            }
                            if (!newTournamentName.trim()) return;
                            const id = `t-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
                            const newTournament = { id, name: newTournamentName.trim(), date: new Date().toISOString() };
                            
                            try {
                              const updatedTournaments = [...tournaments, newTournament];
                              await safeUpdateDoc(doc(db, 'teams', currentTeamId), {
                                tournaments: updatedTournaments
                              });
                              setTournaments(updatedTournaments);
                              setNewTournamentName('');
                              toast.success('대회가 추가되었습니다.');
                            } catch (error) {
                              console.error("Error adding tournament:", error);
                              toast.error('대회 추가 중 오류가 발생했습니다.');
                            }
                          }}
                          disabled={!hasManagementPermission}
                          className={`text-white px-4 sm:px-6 py-2 rounded-xl font-black text-xs sm:text-sm transition-all flex items-center gap-2 shadow-lg shrink-0 ${
                            hasManagementPermission 
                              ? 'bg-orange-600 hover:bg-orange-500 shadow-orange-500/20' 
                              : 'bg-gray-600 cursor-not-allowed opacity-50'
                          }`}
                        >
                          <Plus size={16} />
                          <span className="hidden sm:inline">대회 추가</span>
                          <span className="sm:hidden">추가</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                      {tournaments.map(tournament => {
                        const tournamentMatches = matches.filter(m => m.tournamentId === tournament.id);
                        return (
                          <div key={tournament.id} className="bg-white/2 border border-white/5 p-4 sm:p-6 rounded-2xl sm:rounded-[2rem] flex flex-col gap-4 sm:gap-6 hover:border-orange-500/30 transition-all group relative overflow-hidden">
                            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-orange-500 to-transparent opacity-30" />
                            
                            {deletingTournamentId === tournament.id ? (
                              <div className="space-y-3 sm:space-y-4 bg-red-500/10 p-3 sm:p-4 rounded-xl sm:rounded-2xl border border-red-500/20">
                                <p className="text-[10px] sm:text-xs font-bold text-red-400 text-center">이 대회의 모든 경기 기록이 함께 삭제됩니다. 정말 삭제하시겠습니까?</p>
                                <div className="flex gap-2">
                                  <button 
                                    onClick={async () => {
                                      if (!currentTeamId) return;
                                      
                                      // 1. Delete from Firestore
                                      const associatedMatchIds = matches.filter(m => m.tournamentId === tournament.id).map(m => m.id);
                                      
                                      try {
                                        // Delete matches
                                        for (const matchId of associatedMatchIds) {
                                          await safeDeleteDoc(doc(db, 'teams', currentTeamId, 'matches', matchId));
                                          
                                          // Delete records for this match
                                          const recordsToDelete = allRecords.filter(r => r.matchId === matchId);
                                          for (const record of recordsToDelete) {
                                            // Records don't have a simple ID, they are identified by playerId_matchId_setNumber
                                            const recordId = `${record.playerId}_${record.matchId}_${record.setNumber}`;
                                            await safeDeleteDoc(doc(db, 'teams', currentTeamId, 'records', recordId));
                                          }
                                        }
                                        
                                        // 2. Update local state (which will trigger write-back for tournaments array)
                                        setTournaments(prev => prev.filter(t => t.id !== tournament.id));
                                        setMatches(prev => prev.filter(m => m.tournamentId !== tournament.id));
                                        setAllRecords(prev => prev.filter(r => !associatedMatchIds.includes(r.matchId)));
                                        setDeletingTournamentId(null);
                                        toast.success('대회가 삭제되었습니다.');
                                      } catch (error) {
                                        console.error("Error deleting tournament:", error);
                                        toast.error('대회 삭제 중 오류가 발생했습니다.');
                                      }
                                    }}
                                    className="flex-1 bg-red-600 text-white py-2 sm:py-3 rounded-lg sm:rounded-xl font-black text-[10px] sm:text-xs"
                                  >
                                    삭제 확인
                                  </button>
                                  <button 
                                    onClick={() => setDeletingTournamentId(null)}
                                    className="flex-1 bg-white/5 text-gray-400 py-2 sm:py-3 rounded-lg sm:rounded-xl font-black text-[10px] sm:text-xs"
                                  >
                                    취소
                                  </button>
                                </div>
                              </div>
                            ) : editingTournamentId === tournament.id ? (
                              <div className="space-y-3 sm:space-y-4">
                                <input 
                                  type="text" 
                                  value={editTournamentName}
                                  onChange={(e) => setEditTournamentName(e.target.value)}
                                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 sm:px-4 py-2 sm:py-3 text-white focus:outline-none focus:border-orange-500 text-sm sm:text-base font-black"
                                  autoFocus
                                />
                                <div className="flex gap-2">
                                  <button 
                                    onClick={async () => {
                                      if (!editTournamentName.trim() || !currentTeamId) return;
                                      
                                      try {
                                        const updatedTournaments = tournaments.map(t => t.id === tournament.id ? { ...t, name: editTournamentName.trim() } : t);
                                        await safeUpdateDoc(doc(db, 'teams', currentTeamId), {
                                          tournaments: updatedTournaments
                                        });
                                        setTournaments(updatedTournaments);
                                        setEditingTournamentId(null);
                                        toast.success('대회 정보가 수정되었습니다.');
                                      } catch (error) {
                                        console.error("Error updating tournament:", error);
                                        toast.error('대회 수정 중 오류가 발생했습니다.');
                                      }
                                    }}
                                    className="flex-1 bg-orange-600 text-white py-2 sm:py-3 rounded-lg sm:rounded-xl font-black text-xs sm:text-sm shadow-lg shadow-orange-500/20"
                                  >
                                    저장
                                  </button>
                                  <button 
                                    onClick={() => setEditingTournamentId(null)}
                                    className="flex-1 bg-white/5 text-gray-400 py-2 sm:py-3 rounded-lg sm:rounded-xl font-black text-xs sm:text-sm"
                                  >
                                    취소
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <>
                                <div className="flex justify-between items-start gap-2">
                                  <div className="min-w-0 flex-1">
                                    <h4 className="text-base sm:text-xl font-black text-white mb-1 sm:mb-2 leading-tight truncate">{tournament.name}</h4>
                                    <div className="flex items-center gap-1 sm:gap-2 text-gray-500 text-[8px] sm:text-[9px] font-black uppercase tracking-widest">
                                      <Activity size={10} className="text-orange-500" />
                                      {new Date(tournament.date).toLocaleDateString()}
                                    </div>
                                  </div>
                                  <div className="flex gap-1 shrink-0">
                                    <button 
                                      onClick={() => {
                                        if (!hasManagementPermission) {
                                          toast.error('팀 관리자만 대회 정보를 수정할 수 있습니다.');
                                          return;
                                        }
                                        setEditingTournamentId(tournament.id);
                                        setEditTournamentName(tournament.name);
                                      }}
                                      disabled={!hasManagementPermission}
                                      className={`p-1.5 sm:p-2 transition-all rounded-lg sm:rounded-xl border ${
                                        hasManagementPermission 
                                          ? 'text-blue-400 bg-blue-600/10 hover:bg-blue-600 hover:text-white border-blue-500/30 group/edit' 
                                          : 'text-gray-700 bg-white/2 border-white/5 cursor-not-allowed opacity-30'
                                      }`}
                                      title="수정"
                                    >
                                      <Pencil size={14} className={hasManagementPermission ? "text-blue-400 group-hover/edit:text-white" : "text-gray-700"} />
                                    </button>
                                    <button 
                                      onClick={() => {
                                        if (!hasManagementPermission) {
                                          toast.error('팀 관리자만 대회를 삭제할 수 있습니다.');
                                          return;
                                        }
                                        if (tournament.id === 't-default') {
                                          return;
                                        }
                                        setDeletingTournamentId(tournament.id);
                                      }}
                                      disabled={!hasManagementPermission || tournament.id === 't-default'}
                                      className={`p-1.5 sm:p-2 transition-all rounded-lg sm:rounded-xl border ${
                                        !hasManagementPermission || tournament.id === 't-default' 
                                          ? 'text-gray-700 bg-white/2 border-white/5 cursor-not-allowed opacity-30' 
                                          : 'text-white bg-red-600/20 hover:bg-red-600 border-red-500/30 group/del'
                                      }`}
                                      title={tournament.id === 't-default' ? '기본 대회는 삭제할 수 없습니다.' : '삭제'}
                                    >
                                      <Trash2 size={14} className={!hasManagementPermission || tournament.id === 't-default' ? 'text-gray-700' : 'text-red-400 group-hover/del:text-white'} />
                                    </button>
                                  </div>
                                </div>

                                <div className="space-y-2 sm:space-y-3 flex-1">
                                  <p className="text-[8px] sm:text-[9px] font-black text-gray-600 uppercase tracking-widest">경기 목록 ({tournamentMatches.length})</p>
                                  <div className="space-y-1.5 sm:space-y-2 max-h-24 sm:max-h-32 overflow-y-auto custom-scrollbar pr-2">
                                    {tournamentMatches.length > 0 ? (
                                      tournamentMatches.map(match => (
                                        <div key={match.id} className="flex flex-col gap-1 sm:gap-2 bg-white/2 p-2 sm:p-3 rounded-lg sm:rounded-xl border border-white/5">
                                          {deletingMatchId === match.id ? (
                                            <div className="flex items-center justify-between gap-2">
                                              <span className="text-[10px] font-bold text-red-400">삭제하시겠습니까?</span>
                                              <div className="flex gap-1">
                                                <button 
                                                  onClick={async () => {
                                                    if (!hasManagementPermission || !currentTeamId) {
                                                      toast.error('팀 관리자만 경기를 삭제할 수 있습니다.');
                                                      return;
                                                    }
                                                    
                                                    try {
                                                      // 1. Delete match from Firestore
                                                      await safeDeleteDoc(doc(db, 'teams', currentTeamId, 'matches', match.id));
                                                      
                                                      // 2. Delete records for this match from Firestore
                                                      const recordsToDelete = allRecords.filter(r => r.matchId === match.id);
                                                      for (const record of recordsToDelete) {
                                                        const recordId = `${record.playerId}_${record.matchId}_${record.setNumber}`;
                                                        await safeDeleteDoc(doc(db, 'teams', currentTeamId, 'records', recordId));
                                                      }
                                                      
                                                      // 3. Update local state
                                                      setMatches(prev => prev.filter(m => m.id !== match.id));
                                                      setAllRecords(prev => prev.filter(r => r.matchId !== match.id));
                                                      setDeletingMatchId(null);
                                                      toast.success('경기가 삭제되었습니다.');
                                                    } catch (error) {
                                                      console.error("Error deleting match:", error);
                                                      toast.error('경기 삭제 중 오류가 발생했습니다.');
                                                    }
                                                  }}
                                                  className="bg-red-600 text-white px-2 py-1 rounded-lg text-[10px] font-black"
                                                >
                                                  확인
                                                </button>
                                                <button 
                                                  onClick={() => setDeletingMatchId(null)}
                                                  className="bg-white/10 text-gray-400 px-2 py-1 rounded-lg text-[10px] font-black"
                                                >
                                                  취소
                                                </button>
                                              </div>
                                            </div>
                                          ) : (
                                            <div className="flex justify-between items-center">
                                              <div className="flex items-center gap-2 overflow-hidden">
                                                <span className="text-sm font-bold text-white truncate">{match.opponent}</span>
                                                <span className="text-[10px] font-black text-gray-600 whitespace-nowrap">{match.date}</span>
                                              </div>
                                              <button 
                                                onClick={() => {
                                                  if (!hasManagementPermission) {
                                                    toast.error('팀 관리자만 경기를 삭제할 수 있습니다.');
                                                    return;
                                                  }
                                                  setDeletingMatchId(match.id);
                                                }}
                                                disabled={!hasManagementPermission}
                                                className={`p-1.5 transition-colors ${
                                                  hasManagementPermission ? 'text-gray-500 hover:text-red-500' : 'text-gray-800 cursor-not-allowed opacity-30'
                                                }`}
                                              >
                                                <Trash2 size={14} />
                                              </button>
                                            </div>
                                          )}
                                        </div>
                                      ))
                                    ) : (
                                      <p className="text-xs text-gray-700 italic py-2">기록된 경기가 없습니다.</p>
                                    )}
                                  </div>
                                </div>

                                <div className="pt-6 border-t border-white/5 flex gap-3">
                                  <button 
                                    onClick={() => {
                                      setSelectedTournamentId(tournament.id);
                                      setAnalysisTab('attack');
                                    }}
                                    className="flex-1 bg-orange-600/10 text-orange-500 py-3 rounded-xl font-black text-xs border border-orange-500/20 hover:bg-orange-600 hover:text-white transition-all flex items-center justify-center gap-2"
                                  >
                                    <BarChart3 size={14} />
                                    통계 분석 보기
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="bg-[#1A1C1E] rounded-[1.5rem] md:rounded-[3rem] border border-white/10 overflow-hidden shadow-2xl relative">
                    {/* Mobile Scroll Hint */}
                    <div className="md:hidden absolute right-2 top-1/2 -translate-y-1/2 z-20 pointer-events-none">
                      <div className="bg-blue-600/80 text-white p-1 rounded-full animate-pulse">
                        <ChevronRight size={16} />
                      </div>
                    </div>
                    
                    <div className="overflow-x-auto custom-scrollbar no-scrollbar scroll-smooth">
                      <table className="w-full text-left border-collapse min-w-[800px] lg:min-w-full table-fixed">
                        <thead className="sticky top-0 z-30">
                          <tr className="bg-[#1A1C1E] border-b border-white/10">
                            <th className="p-3 md:p-6 font-black text-gray-500 text-[9px] md:text-[11px] uppercase tracking-[0.1em] md:tracking-[0.2em] whitespace-nowrap sticky left-0 bg-[#1A1C1E] z-10 shadow-[2px_0_5px_rgba(0,0,0,0.3)] w-[60px] md:w-[100px]">순위</th>
                            <th className="p-3 md:p-6 font-black text-gray-500 text-[9px] md:text-[11px] uppercase tracking-[0.1em] md:tracking-[0.2em] whitespace-nowrap sticky left-[60px] md:left-[100px] bg-[#1A1C1E] z-10 shadow-[2px_0_5px_rgba(0,0,0,0.3)] w-[140px] md:w-[220px]">선수</th>
                            {analysisTab === 'summary' ? (
                              <>
                                <th className="p-3 md:p-6 font-black text-gray-500 text-[9px] md:text-[11px] uppercase tracking-[0.1em] md:tracking-[0.2em] text-center whitespace-nowrap w-[100px] md:w-[140px]">종합점수</th>
                                <th className="p-3 md:p-6 font-black text-gray-500 text-[9px] md:text-[11px] uppercase tracking-[0.1em] md:tracking-[0.2em] text-center whitespace-nowrap w-[100px] md:w-[140px]">성향</th>
                                <th className="p-3 md:p-6 font-black text-gray-500 text-[9px] md:text-[11px] uppercase tracking-[0.1em] md:tracking-[0.2em] text-center whitespace-nowrap w-[100px] md:w-[140px]">총 득점</th>
                                <th className="p-3 md:p-6 font-black text-gray-500 text-[9px] md:text-[11px] uppercase tracking-[0.1em] md:tracking-[0.2em] text-center whitespace-nowrap w-[100px] md:w-[140px]">성공률</th>
                                <th className="p-3 md:p-6 font-black text-gray-500 text-[9px] md:text-[11px] uppercase tracking-[0.1em] md:tracking-[0.2em] text-center whitespace-nowrap w-[100px] md:w-[140px]">디그/S</th>
                                <th className="p-3 md:p-6 font-black text-gray-500 text-[9px] md:text-[11px] uppercase tracking-[0.1em] md:tracking-[0.2em] text-center whitespace-nowrap w-[100px] md:w-[140px]">기여도</th>
                              </>
                            ) : analysisTab === 'attack' ? (
                              <>
                                <th className="p-3 md:p-6 font-black text-gray-500 text-[9px] md:text-[11px] uppercase tracking-[0.1em] md:tracking-[0.2em] text-center whitespace-nowrap w-[100px] md:w-[140px]">총 득점</th>
                                <th className="p-3 md:p-6 font-black text-gray-500 text-[9px] md:text-[11px] uppercase tracking-[0.1em] md:tracking-[0.2em] text-center whitespace-nowrap w-[80px] md:w-[120px]">시도</th>
                                <th className="p-3 md:p-6 font-black text-gray-500 text-[9px] md:text-[11px] uppercase tracking-[0.1em] md:tracking-[0.2em] text-center whitespace-nowrap w-[80px] md:w-[120px]">성공</th>
                                <th className="p-3 md:p-6 font-black text-gray-500 text-[9px] md:text-[11px] uppercase tracking-[0.1em] md:tracking-[0.2em] text-center whitespace-nowrap w-[80px] md:w-[120px]">범실</th>
                                <th className="p-3 md:p-6 font-black text-gray-500 text-[9px] md:text-[11px] uppercase tracking-[0.1em] md:tracking-[0.2em] text-center whitespace-nowrap w-[80px] md:w-[120px]">리바운드</th>
                                <th className="p-3 md:p-6 font-black text-gray-500 text-[9px] md:text-[11px] uppercase tracking-[0.1em] md:tracking-[0.2em] text-center whitespace-nowrap w-[100px] md:w-[140px]">성공률</th>
                                <th className="p-3 md:p-6 font-black text-gray-500 text-[9px] md:text-[11px] uppercase tracking-[0.1em] md:tracking-[0.2em] text-center whitespace-nowrap w-[100px] md:w-[140px]">효율</th>
                                <th className="p-3 md:p-6 font-black text-gray-500 text-[9px] md:text-[11px] uppercase tracking-[0.1em] md:tracking-[0.2em] text-center whitespace-nowrap w-[80px] md:w-[120px]">B.리바</th>
                              </>
                            ) : analysisTab === 'defense' ? (
                              <>
                                <th className="p-3 md:p-6 font-black text-gray-500 text-[9px] md:text-[11px] uppercase tracking-[0.1em] md:tracking-[0.2em] text-center whitespace-nowrap w-[100px] md:w-[140px]">총 디그</th>
                                <th className="p-3 md:p-6 font-black text-gray-500 text-[9px] md:text-[11px] uppercase tracking-[0.1em] md:tracking-[0.2em] text-center whitespace-nowrap w-[100px] md:w-[140px]">세트당 디그</th>
                                <th className="p-3 md:p-6 font-black text-gray-500 text-[9px] md:text-[11px] uppercase tracking-[0.1em] md:tracking-[0.2em] text-center whitespace-nowrap w-[100px] md:w-[140px]">총 리시브</th>
                                <th className="p-3 md:p-6 font-black text-gray-500 text-[9px] md:text-[11px] uppercase tracking-[0.1em] md:tracking-[0.2em] text-center whitespace-nowrap w-[100px] md:w-[140px]">성공률</th>
                                <th className="p-3 md:p-6 font-black text-gray-500 text-[9px] md:text-[11px] uppercase tracking-[0.1em] md:tracking-[0.2em] text-center whitespace-nowrap w-[100px] md:w-[140px]">효율</th>
                                <th className="p-3 md:p-6 font-black text-gray-500 text-[9px] md:text-[11px] uppercase tracking-[0.1em] md:tracking-[0.2em] text-center whitespace-nowrap w-[100px] md:w-[140px]">범실</th>
                              </>
                            ) : (
                              <>
                                <th className="p-3 md:p-6 font-black text-gray-500 text-[9px] md:text-[11px] uppercase tracking-[0.1em] md:tracking-[0.2em] text-center whitespace-nowrap w-[100px] md:w-[140px]">서브 성공</th>
                                <th className="p-3 md:p-6 font-black text-gray-500 text-[9px] md:text-[11px] uppercase tracking-[0.1em] md:tracking-[0.2em] text-center whitespace-nowrap w-[100px] md:w-[140px]">서브 득점</th>
                                <th className="p-3 md:p-6 font-black text-gray-500 text-[9px] md:text-[11px] uppercase tracking-[0.1em] md:tracking-[0.2em] text-center whitespace-nowrap w-[100px] md:w-[140px]">서브 범실</th>
                                <th className="p-3 md:p-6 font-black text-gray-500 text-[9px] md:text-[11px] uppercase tracking-[0.1em] md:tracking-[0.2em] text-center whitespace-nowrap w-[100px] md:w-[140px]">서브 효율</th>
                                <th className="p-3 md:p-6 font-black text-gray-500 text-[9px] md:text-[11px] uppercase tracking-[0.1em] md:tracking-[0.2em] text-center whitespace-nowrap w-[100px] md:w-[140px]">토스 성공</th>
                                <th className="p-3 md:p-6 font-black text-gray-500 text-[9px] md:text-[11px] uppercase tracking-[0.1em] md:tracking-[0.2em] text-center whitespace-nowrap w-[100px] md:w-[140px]">토스 범실</th>
                                <th className="p-3 md:p-6 font-black text-gray-500 text-[9px] md:text-[11px] uppercase tracking-[0.1em] md:tracking-[0.2em] text-center whitespace-nowrap w-[100px] md:w-[140px]">토스 효율</th>
                              </>
                            )}
                          </tr>
                        </thead>
                        <tbody>
                          {calculatedStats.map((stat, idx) => (
                            <tr 
                              key={stat.id} 
                              onClick={() => {
                                setSelectedPlayerId(stat.id);
                                setView('playerDetail');
                              }}
                              className="border-b border-white/5 hover:bg-white/5 transition-colors cursor-pointer group/row"
                            >
                              <td className="p-3 md:p-6 text-center font-black text-gray-400 group-hover/row:text-blue-500 transition-colors sticky left-0 bg-[#1A1C1E] z-10 shadow-[2px_0_5px_rgba(0,0,0,0.3)] w-[60px] md:w-[100px]">
                                #{idx + 1}
                              </td>
                              <td className="p-3 md:p-6 sticky left-[60px] md:left-[100px] bg-[#1A1C1E] z-10 shadow-[2px_0_5px_rgba(0,0,0,0.3)] w-[140px] md:w-[220px]">
                                <div className="flex items-center gap-2 md:gap-4 overflow-hidden">
                                  <div className="flex-shrink-0 w-8 h-8 md:w-10 md:h-10 bg-blue-600 rounded-lg flex items-center justify-center text-white font-black text-xs md:text-sm">
                                    {stat.number}
                                  </div>
                                  <span className="font-black text-white text-xs md:text-sm truncate">{stat.name}</span>
                                </div>
                              </td>
                              {analysisTab === 'summary' ? (
                                <>
                                  <td className="p-3 md:p-6 text-center font-mono font-black text-xl text-blue-500 w-[100px] md:w-[140px]">{stat.overallScore}</td>
                                  <td className="p-3 md:p-6 text-center w-[100px] md:w-[140px]">
                                    <div className="flex flex-col items-center">
                                      <span className="text-[11px] font-black text-purple-400 uppercase tracking-tighter leading-none">{stat.vbti}</span>
                                      <span className="text-[8px] font-bold text-gray-600 truncate max-w-[60px]">{stat.vbtiInfo.title}</span>
                                    </div>
                                  </td>
                                  <td className="p-3 md:p-6 text-center font-mono font-black text-white w-[100px] md:w-[140px]">{stat.totalPoints}</td>
                                  <td className="p-3 md:p-6 text-center font-mono font-bold text-blue-400 w-[100px] md:w-[140px]">{stat.attackSuccessRate}%</td>
                                  <td className="p-3 md:p-6 text-center font-mono font-bold text-cyan-400 w-[100px] md:w-[140px]">{stat.digPerSet}</td>
                                  <td className="p-3 md:p-6 text-center font-mono font-bold text-gray-400 w-[100px] md:w-[140px]">{stat.contribution}</td>
                                </>
                              ) : analysisTab === 'attack' ? (
                                <>
                                  <td className="p-3 md:p-6 text-center font-mono font-black text-xl text-blue-500 bg-blue-500/5 w-[100px] md:w-[140px]">{stat.totalPoints}</td>
                                  <td className="p-3 md:p-6 text-center font-mono font-bold text-gray-300 w-[80px] md:w-[120px]">{stat.totalAttack}</td>
                                  <td className="p-3 md:p-6 text-center font-mono font-black text-blue-500 w-[80px] md:w-[120px]">{stat.attackKill}</td>
                                  <td className="p-3 md:p-6 text-center font-mono font-bold text-red-500 w-[80px] md:w-[120px]">{stat.attackError}</td>
                                  <td className="p-3 md:p-6 text-center font-mono font-bold text-gray-300 w-[80px] md:w-[120px]">{stat.attackRebound}</td>
                                  <td className="p-3 md:p-6 text-center font-mono font-bold text-blue-400 w-[100px] md:w-[140px]">{stat.attackSuccessRate}%</td>
                                  <td className="p-3 md:p-6 text-center font-mono font-bold text-purple-400 w-[100px] md:w-[140px]">{stat.attackEfficiency}%</td>
                                  <td className="p-3 md:p-6 text-center font-mono font-bold text-gray-300 w-[80px] md:w-[120px]">{stat.blockRebound}</td>
                                </>
                              ) : analysisTab === 'defense' ? (
                                <>
                                  <td className="p-3 md:p-6 text-center font-mono font-bold text-gray-300 w-[100px] md:w-[140px]">{stat.digSuccess}</td>
                                  <td className="p-3 md:p-6 text-center font-mono font-bold text-blue-400 w-[100px] md:w-[140px]">{stat.digPerSet}</td>
                                  <td className="p-3 md:p-6 text-center font-mono font-bold text-gray-300 w-[100px] md:w-[140px]">{stat.receiveCount}</td>
                                  <td className="p-3 md:p-6 text-center font-mono font-bold text-blue-500 w-[100px] md:w-[140px]">{stat.receiveSuccessRate}%</td>
                                  <td className="p-3 md:p-6 text-center font-mono font-bold text-purple-400 w-[100px] md:w-[140px]">{stat.receiveEfficiency}%</td>
                                  <td className="p-3 md:p-6 text-center font-mono font-bold text-red-500 w-[100px] md:w-[140px]">{stat.receiveFail}</td>
                                </>
                              ) : (
                                <>
                                  <td className="p-3 md:p-6 text-center font-mono font-bold text-gray-300 w-[100px] md:w-[140px]">{stat.serveSuccess}</td>
                                  <td className="p-3 md:p-6 text-center font-mono font-black text-blue-500 w-[100px] md:w-[140px]">{stat.serveAce}</td>
                                  <td className="p-3 md:p-6 text-center font-mono font-bold text-red-500 w-[100px] md:w-[140px]">{stat.serveError}</td>
                                  <td className="p-3 md:p-6 text-center font-mono font-bold text-purple-400 w-[100px] md:w-[140px]">{stat.serveEfficiency}%</td>
                                  <td className="p-3 md:p-6 text-center font-mono font-bold text-blue-400 w-[100px] md:w-[140px]">{stat.setAssist}</td>
                                  <td className="p-3 md:p-6 text-center font-mono font-bold text-red-500 w-[100px] md:w-[140px]">{stat.setError}</td>
                                  <td className="p-3 md:p-6 text-center font-mono font-bold text-purple-400 w-[100px] md:w-[140px]">{stat.setEfficiency}%</td>
                                </>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>

                {/* --- 선수 관리 섹션 --- moved to case 'setup' --- */}
                {/* --- 서비스 멤버 관리 섹션 --- moved to case 'setup' --- */}
                {/* Matching Requests Section --- moved to case 'setup' --- */}
                </motion.div>
              );
              case 'setup': return (
                <motion.div 
                  key="setup"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="p-3 md:p-6 flex flex-col max-w-7xl mx-auto w-full gap-8"
                >
                  <header className="flex flex-col gap-2">
                    <h1 className="text-3xl md:text-4xl font-black italic tracking-tighter text-white">
                      V-COURT <span className="text-blue-500 not-italic">팀 관리</span>
                    </h1>
                    <p className="text-gray-500 text-[10px] md:text-sm font-bold uppercase tracking-[0.2em] px-1">Manage your team roster and service permissions</p>
                  </header>

                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 items-start">
                    {/* --- 선수 명단 관리 섹션 --- */}
                    <section className="space-y-6 bg-[#1A1C1E]/30 p-6 md:p-8 rounded-[2.5rem] border border-white/5 shadow-2xl">
                      <div className="flex items-center justify-between px-1">
                        <div className="flex items-center gap-3">
                          <div className="p-2.5 bg-blue-600/20 rounded-xl text-blue-500">
                            <Users size={20} />
                          </div>
                          <div className="flex flex-col">
                            <h3 className="text-lg font-black text-white tracking-tight leading-none">선수 명단 관리</h3>
                            <p className="text-[9px] font-bold text-gray-500 uppercase tracking-widest mt-1">Player Roster</p>
                          </div>
                        </div>
                        {!isAddingPlayer && hasManagementPermission && (
                          <button 
                            onClick={() => setIsAddingPlayer(true)}
                            className="bg-blue-600 text-white p-2 rounded-xl hover:bg-blue-500 transition-all shadow-lg shadow-blue-600/20 flex items-center gap-2 px-4"
                          >
                            <Plus size={18} />
                            <span className="text-[10px] font-black uppercase">Add Player</span>
                          </button>
                        )}
                      </div>

                      {isAddingPlayer && (
                        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="bg-white/5 p-5 rounded-[2rem] border border-blue-500/30 mb-2 space-y-4">
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                              <label className="text-[9px] font-black text-gray-500 ml-1 uppercase">Name</label>
                              <input type="text" placeholder="선수 이름" value={newPlayerName} onChange={(e) => setNewPlayerName(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm font-bold focus:border-blue-500/50 focus:outline-none transition-all" />
                            </div>
                            <div className="space-y-1.5">
                              <label className="text-[9px] font-black text-gray-500 ml-1 uppercase">Jersey No.</label>
                              <input type="number" placeholder="등번호" value={newPlayerNumber} onChange={(e) => setNewPlayerNumber(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm font-bold focus:border-blue-500/50 focus:outline-none transition-all" />
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <button onClick={() => setNewPlayerIsPro(!newPlayerIsPro)} className={`flex items-center justify-center py-3 rounded-xl text-[10px] font-black border transition-all gap-2 ${newPlayerIsPro ? 'bg-blue-600/10 border-blue-500 text-blue-400' : 'bg-white/5 border-white/10 text-gray-500'}`}>
                              <Zap size={10} /> PRO OPTION {newPlayerIsPro ? 'ON' : 'OFF'}
                            </button>
                            <button onClick={() => setNewPlayerHasPaidFees(!newPlayerHasPaidFees)} className={`flex items-center justify-center py-3 rounded-xl text-[10px] font-black border transition-all gap-2 ${newPlayerHasPaidFees ? 'bg-green-600/10 border-green-500 text-green-400' : 'bg-white/5 border-white/10 text-gray-500'}`}>
                              <Check size={10} /> FEES {newPlayerHasPaidFees ? 'PAID' : 'PENDING'}
                            </button>
                          </div>
                          <div className="flex gap-3 pt-2">
                            <button onClick={handleAddPlayer} className="flex-1 bg-blue-600 text-white py-3.5 rounded-xl font-black text-xs shadow-lg shadow-blue-600/20">선수 등록하기</button>
                            <button onClick={() => setIsAddingPlayer(false)} className="flex-1 bg-white/5 text-gray-500 py-3.5 rounded-xl font-black text-xs hover:bg-white/10 transition-all">취소</button>
                          </div>
                        </motion.div>
                      )}

                      <div className="space-y-2.5 max-h-[60svh] overflow-y-auto pr-1 custom-scrollbar">
                        <AnimatePresence mode="popLayout">
                          {players.length === 0 ? (
                            <div className="py-12 text-center bg-white/2 rounded-[2rem] border border-dashed border-white/5">
                              <p className="text-gray-600 font-bold text-sm">등록된 선수가 없습니다.</p>
                            </div>
                          ) : (
                            players.sort((a,b) => a.number - b.number).map(player => {
                              const isSelf = user && (rawServerData?.linkedPlayers?.[user.uid] === player.id || linkedPlayers[currentTeamId!] === player.id);
                              const showFees = isSelf || hasManagementPermission;
                              
                              return (
                                <motion.div key={player.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center justify-between p-3.5 bg-white/2 rounded-2xl border border-white/5 hover:bg-white/5 transition-all group gap-4">
                                  {editingPlayerId === player.id ? (
                                    <div className="flex-1 grid grid-cols-2 lg:grid-cols-4 gap-2">
                                      <input type="text" value={editPlayerName} onChange={(e) => setEditPlayerName(e.target.value)} className="bg-white/10 border border-white/20 rounded-lg px-3 py-1.5 text-white text-xs font-bold" />
                                      <input type="number" value={editPlayerNumber} onChange={(e) => setEditPlayerNumber(e.target.value)} className="bg-white/10 border border-white/20 rounded-lg px-3 py-1.5 text-white text-xs font-bold text-center" />
                                      <button onClick={() => setEditPlayerHasPaidFees(!editPlayerHasPaidFees)} className={`px-2 py-1.5 rounded-lg text-[10px] font-black ${editPlayerHasPaidFees ? 'bg-green-600 text-white' : 'bg-white/10 text-gray-500'}`}>FEES: {editPlayerHasPaidFees ? 'PAID' : 'NO'}</button>
                                      <div className="flex gap-1 justify-end">
                                        <button onClick={handleUpdatePlayer} className="p-1 px-3 bg-blue-600 text-white rounded-lg text-[10px] font-black">저장</button>
                                        <button onClick={() => setEditingPlayerId(null)} className="p-1 px-3 bg-white/10 text-gray-400 rounded-lg text-[10px] font-black">취소</button>
                                      </div>
                                    </div>
                                  ) : (
                                    <>
                                      <div className="flex items-center gap-4 min-w-0 flex-1">
                                        <div className="w-10 h-10 bg-[#1A1C1E] rounded-xl flex items-center justify-center border border-white/5 shadow-inner">
                                          <span className="font-mono font-black text-blue-500 italic tracking-tighter text-sm">#{player.number}</span>
                                        </div>
                                        <div className="flex flex-col min-w-0">
                                          <div className="flex items-center gap-2">
                                            <span className="font-black text-white text-sm truncate">{player.name}</span>
                                            {player.isPro && <span className="text-[7px] bg-blue-600 text-white px-1.5 py-0.5 rounded font-black shrink-0 tracking-widest leading-none">PRO</span>}
                                          </div>
                                          {showFees && (
                                            <div className="flex items-center gap-1.5 mt-0.5">
                                              <div className={`w-1 h-1 rounded-full ${player.hasPaidFees ? 'bg-green-500' : 'bg-red-500'}`} />
                                              <span className={`text-[9px] font-black uppercase tracking-widest ${player.hasPaidFees ? 'text-green-500' : 'text-red-500'}`}>
                                                {player.hasPaidFees ? '회비 납입 완료' : '회비 미납'}
                                              </span>
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                      
                                      <div className="flex items-center gap-2">
                                        {hasManagementPermission && (
                                          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-all">
                                            <button onClick={(e) => { e.stopPropagation(); startEditing(player); }} className="p-2 bg-white/5 text-gray-500 hover:text-blue-500 hover:bg-blue-500/10 rounded-xl transition-all"><Pencil size={14} /></button>
                                            <button onClick={(e) => { e.stopPropagation(); handleDeletePlayer(player.id); }} className="p-2 bg-white/5 text-gray-500 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all"><Trash2 size={14} /></button>
                                          </div>
                                        )}
                                        <button onClick={() => { setSelectedPlayerId(player.id); setView('playerDetail'); }} className="p-2 text-gray-700 hover:text-blue-500 transition-colors">
                                          <ChevronRight size={20} />
                                        </button>
                                      </div>
                                    </>
                                  )}
                                </motion.div>
                              );
                            })
                          )}
                        </AnimatePresence>
                      </div>
                    </section>

                    {/* --- 서비스 멤버 관리 섹션 --- */}
                    <div className="space-y-8">
                      {/* --- 팀 공지사항 섹션 --- */}
                      <section className="space-y-6 bg-[#1A1C1E]/30 p-6 md:p-8 rounded-[2.5rem] border border-white/5 shadow-2xl h-full flex flex-col">
                        <div className="flex items-center justify-between px-1">
                          <div className="flex items-center gap-3">
                            <div className="p-2.5 bg-amber-600/20 rounded-xl text-amber-500">
                              <Bell size={20} />
                            </div>
                            <div className="flex flex-col">
                              <h3 className="text-lg font-black text-white tracking-tight leading-none">팀 공지사항</h3>
                              <p className="text-[9px] font-bold text-gray-500 uppercase tracking-widest mt-1">Team Notice</p>
                            </div>
                          </div>
                          {!isAddingNotice && hasRecordingPermission && (
                            <button 
                              onClick={() => setIsAddingNotice(true)}
                              className="bg-amber-600 text-white p-2 rounded-xl hover:bg-amber-500 transition-all shadow-lg shadow-amber-600/20 flex items-center gap-2 px-4"
                            >
                              <Plus size={18} />
                              <span className="text-[10px] font-black uppercase">Add Notice</span>
                            </button>
                          )}
                        </div>

                        {isAddingNotice && (
                          <motion.div 
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            className="bg-white/5 border border-white/10 rounded-3xl p-5 space-y-4"
                          >
                            <textarea
                              value={newNoticeContent}
                              onChange={(e) => setNewNoticeContent(e.target.value)}
                              placeholder="공지 내용을 입력하세요..."
                              className="w-full bg-black/40 border border-white/5 rounded-2xl p-4 text-sm text-white focus:outline-none focus:border-amber-500/50 min-h-[120px] resize-none"
                            />
                            <div className="flex gap-3">
                              <button 
                                onClick={handleAddNotice}
                                className="flex-1 bg-amber-600 text-white py-3 rounded-xl font-black text-xs shadow-lg shadow-amber-600/20 hover:bg-amber-500 transition-all"
                              >
                                등록하기
                              </button>
                              <button 
                                onClick={() => {
                                  setIsAddingNotice(false);
                                  setNewNoticeContent('');
                                }}
                                className="flex-1 bg-white/5 text-gray-400 py-3 rounded-xl font-black text-xs hover:bg-white/10 transition-all"
                              >
                                취소
                              </button>
                            </div>
                          </motion.div>
                        )}

                        <div className="flex-1 space-y-4 max-h-[40svh] overflow-y-auto pr-1 custom-scrollbar">
                          {notices.length === 0 ? (
                            <div className="h-40 flex flex-col items-center justify-center text-center opacity-30">
                              <Bell className="text-gray-400 mb-2" size={32} />
                              <p className="text-xs font-bold text-gray-400">등록된 공지사항이 없습니다.</p>
                            </div>
                          ) : (
                            <AnimatePresence mode="popLayout">
                              {notices.map((notice) => (
                                <motion.div 
                                  key={notice.id}
                                  layout
                                  initial={{ opacity: 0, scale: 0.95 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  exit={{ opacity: 0, scale: 0.95 }}
                                  className="group bg-[#1A1C1E] border border-white/5 rounded-3xl p-5 space-y-3 hover:border-amber-500/20 transition-all"
                                >
                                  <div className="flex items-start justify-between">
                                    <div className="flex items-center gap-3">
                                      <div className="w-8 h-8 rounded-full bg-amber-600/10 border border-amber-500/20 flex items-center justify-center">
                                        <User size={14} className="text-amber-500" />
                                      </div>
                                      <div className="flex flex-col">
                                        <span className="text-[11px] font-black text-white">{notice.authorName}</span>
                                        <span className="text-[9px] font-medium text-gray-500">
                                          {new Date(notice.createdAt).toLocaleDateString()} {new Date(notice.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                      </div>
                                    </div>
                                    {hasRecordingPermission && (
                                      <button 
                                        onClick={() => handleDeleteNotice(notice.id)}
                                        className="p-2 text-gray-500 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                                      >
                                        <Trash2 size={16} />
                                      </button>
                                    )}
                                  </div>
                                  <p className="text-sm text-gray-300 leading-relaxed break-all whitespace-pre-wrap">
                                    {notice.content}
                                  </p>
                                </motion.div>
                              ))}
                            </AnimatePresence>
                          )}
                        </div>
                      </section>
                      <section className="space-y-6 bg-[#1A1C1E]/30 p-6 md:p-8 rounded-[2.5rem] border border-white/5 shadow-2xl">
                        <div className="flex items-center gap-3 px-1">
                          <div className="p-2.5 bg-orange-600/20 rounded-xl text-orange-500">
                            <Shield size={20} />
                          </div>
                          <div className="flex flex-col">
                            <h3 className="text-lg font-black text-white tracking-tight leading-none">팀 멤버 권한 관리</h3>
                            <p className="text-[9px] font-bold text-gray-500 uppercase tracking-widest mt-1">Service Access Control</p>
                          </div>
                        </div>

                        <div className="bg-[#1A1C1E] border border-white/5 rounded-[2rem] overflow-hidden shadow-2xl">
                          <div className="max-h-[50svh] overflow-y-auto custom-scrollbar">
                            <div className="overflow-x-auto no-scrollbar">
                              <table className="w-full border-collapse">
                                <thead>
                                  <tr className="bg-white/2 border-b border-white/5">
                                    <th className="p-4 text-[9px] font-black text-gray-500 uppercase tracking-widest text-left">Member</th>
                                    <th className="p-4 text-[9px] font-black text-gray-500 uppercase tracking-widest text-center">Permission</th>
                                    {hasManagementPermission && <th className="p-4 text-[9px] font-black text-gray-500 uppercase tracking-widest text-center">Action</th>}
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5">
                                  {teamMembers.map((member) => (
                                  <tr key={member.uid} className="hover:bg-white/[0.01] transition-colors group">
                                    <td className="p-4">
                                      <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/5 flex items-center justify-center text-gray-500 font-black text-xs uppercase shadow-inner">
                                          {(member.name || member.email)[0]}
                                        </div>
                                        <div className="flex flex-col min-w-0">
                                          <div className="flex items-center gap-2">
                                            <span className="text-white font-bold text-sm truncate">{member.name || member.email.split('@')[0]}</span>
                                            {member.uid === teamOwnerId && <span className="text-[7px] font-black bg-orange-600 text-white px-1.5 py-0.5 rounded uppercase tracking-wider">Owner</span>}
                                          </div>
                                          <span className="text-[10px] text-gray-600 truncate">{member.email}</span>
                                          {rawServerData?.linkedPlayers?.[member.uid] && (
                                            <div className="flex items-center gap-1.5 mt-1 text-blue-500/80">
                                              <div className="w-1 h-1 bg-current rounded-full" />
                                              <span className="text-[8px] font-black uppercase tracking-tight">Status: Linked to #{players.find(p => p.id === rawServerData.linkedPlayers[member.uid])?.number}</span>
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    </td>
                                    <td className="p-4 text-center">
                                      {member.uid === teamOwnerId ? (
                                        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-orange-600/10 border border-orange-500/20">
                                          <ShieldCheck size={10} className="text-orange-500" />
                                          <span className="text-[9px] font-black text-orange-500 uppercase tracking-widest">Admin</span>
                                        </div>
                                      ) : hasManagementPermission ? (
                                        <button 
                                          onClick={async () => {
                                            if (!currentTeamId) return;
                                            const isAuthorized = authorizedRecorders.includes(member.uid);
                                            const newAuth = isAuthorized ? authorizedRecorders.filter(id => id !== member.uid) : [...authorizedRecorders, member.uid];
                                            setAuthorizedRecorders(newAuth);
                                            try { await safeUpdateDoc(doc(db, 'teams', currentTeamId), { authorizedRecorders: newAuth }); toast.success('권한 업데이트 완료'); }
                                            catch (e) { setAuthorizedRecorders(authorizedRecorders); }
                                          }}
                                          className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${authorizedRecorders.includes(member.uid) ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'bg-white/5 text-gray-600 hover:text-white'}`}
                                        >
                                          {authorizedRecorders.includes(member.uid) ? 'Recorder' : 'Grant Power'}
                                        </button>
                                      ) : (
                                        <span className={`text-[9px] font-black uppercase tracking-widest ${authorizedRecorders.includes(member.uid) ? 'text-blue-500' : 'text-gray-700'}`}>
                                          {authorizedRecorders.includes(member.uid) ? 'Recorder' : 'Member'}
                                        </span>
                                      )}
                                    </td>
                                    {hasManagementPermission && (
                                      <td className="p-4 text-center">
                                        {member.uid !== teamOwnerId && (
                                          <button 
                                            onClick={() => { setTransferTarget({ uid: member.uid, name: member.name || member.email.split('@')[0], email: member.email }); setIsTransferModalOpen(true); }}
                                            className="p-2.5 text-gray-700 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all"
                                            title="방장 권한 위임"
                                          >
                                            <LogOut size={16} />
                                          </button>
                                        )}
                                      </td>
                                    )}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    </section>

                      {/* Matching Requests Section */}
                      {hasManagementPermission && rawServerData?.linkRequests && Object.keys(rawServerData.linkRequests).length > 0 && (
                        <div className="space-y-4 px-1">
                          <h4 className="text-[10px] font-black text-gray-500 uppercase tracking-widest flex items-center gap-2">
                            <Activity size={12} className="text-blue-500" />
                            Verification Requests
                          </h4>
                          <div className="space-y-3">
                            {Object.entries(rawServerData.linkRequests).map(([uid, playerId]) => {
                              const member = teamMembers.find(m => m.uid === uid);
                              const player = players.find(p => p.id === playerId as string);
                              if (!member || !player) return null;
                              return (
                                <div key={uid} className="bg-blue-600/5 border border-blue-500/20 p-5 rounded-[2rem] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                  <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-blue-600/10 flex items-center justify-center text-blue-500 font-black text-xs">{(member.name || 'U')[0]}</div>
                                    <div className="flex flex-col">
                                      <span className="text-white font-black text-sm">{member.name}</span>
                                      <div className="flex items-center gap-2 mt-1">
                                         <ArrowRight size={12} className="text-gray-600" />
                                         <div className="flex items-center gap-1.5 bg-blue-600 px-2 py-0.5 rounded-lg">
                                           <span className="text-white font-black text-[9px]">#{player.number}</span>
                                           <span className="text-white font-bold text-[9px]">{player.name}</span>
                                         </div>
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex gap-2">
                                    <button onClick={() => handleApprovePlayerLink(uid, player.id)} className="flex-1 sm:flex-none bg-blue-600 hover:bg-blue-500 text-white px-5 py-2.5 rounded-xl text-xs font-black transition-all shadow-lg shadow-blue-600/20">Accept</button>
                                    <button onClick={() => handleRejectPlayerLink(uid)} className="flex-1 sm:flex-none bg-white/5 text-gray-500 hover:bg-red-500/20 hover:text-red-500 px-5 py-2.5 rounded-xl text-xs font-black transition-all">Reject</button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <AnimatePresence>
                    {isTransferModalOpen && transferTarget && (
                      <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
                        <motion.div 
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          className="bg-[#1A1C1E] border border-white/10 rounded-[2.5rem] p-8 md:p-10 w-full max-w-md shadow-2xl relative overflow-hidden"
                        >
                          <div className="absolute top-0 right-0 p-8 opacity-5">
                            <ShieldAlert size={100} />
                          </div>
                          <div className="flex flex-col items-center text-center gap-6 relative z-10">
                            <div className="w-20 h-20 rounded-3xl bg-red-600/20 border border-red-500/30 flex items-center justify-center text-red-500 mb-2">
                              <LogOut size={40} />
                            </div>
                            <div className="space-y-3">
                              <h3 className="text-2xl font-black text-white tracking-tighter">방장 권한 위임</h3>
                              <p className="text-gray-500 text-sm leading-relaxed font-bold">
                                <span className="text-white font-black underline decoration-red-500 underline-offset-4">{transferTarget.name}</span>님에게 팀의 모든 관리 권한을 위임하시겠습니까?<br/>
                                <span className="text-red-400">이 작업은 취소할 수 없습니다.</span>
                              </p>
                            </div>
                            <div className="flex flex-col gap-3 w-full mt-2">
                              <button 
                                onClick={async () => {
                                  if (!currentTeamId || !user) return;
                                  try {
                                    const newAuthorizedRecorders = Array.from(new Set([user.uid, ...authorizedRecorders])).slice(0, 2);
                                    await safeUpdateDoc(doc(db, 'teams', currentTeamId), {
                                      ownerId: transferTarget.uid,
                                      authorizedRecorders: newAuthorizedRecorders
                                    });
                                    setTeamOwnerId(transferTarget.uid);
                                    setAuthorizedRecorders(newAuthorizedRecorders);
                                    setIsTransferModalOpen(false);
                                    setTransferTarget(null);
                                    toast.success('방장 권한이 성공적으로 위임되었습니다.');
                                  } catch (error) {
                                    console.error("Error transferring ownership:", error);
                                    toast.error('권한 위임 중 오류가 발생했습니다.');
                                  }
                                }}
                                className="w-full px-6 py-4 rounded-2xl bg-red-600 text-white font-black text-sm shadow-xl shadow-red-600/30 hover:bg-red-500 transition-all"
                              >
                                위임 확인
                              </button>
                              <button 
                                onClick={() => setIsTransferModalOpen(false)}
                                className="w-full px-6 py-4 rounded-2xl bg-white/5 text-gray-400 font-black text-sm hover:bg-white/10 transition-all border border-white/5"
                              >
                                취소
                              </button>
                            </div>
                          </div>
                        </motion.div>
                      </div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
              case 'playerDetail': 
                if (!selectedPlayer) return null;
                return canViewPlayerDetail(selectedPlayer.id) ? (
                <motion.div 
                  key="playerDetail"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="p-4 md:p-10 flex flex-col max-w-5xl mx-auto w-full"
                >
              <div className="flex items-center gap-3 md:gap-4 mb-6 md:mb-8">
                <button 
                  onClick={() => setView('stats')}
                  className="w-8 h-8 md:w-10 md:h-10 bg-white/5 rounded-lg md:rounded-xl flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 transition-all shrink-0"
                >
                  <ChevronLeft size={20} />
                </button>
                <div className="flex items-center gap-3 md:gap-4">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 bg-blue-600 rounded-full flex items-center justify-center text-white font-black text-xl sm:text-2xl md:text-3xl shadow-2xl shadow-blue-600/20 shrink-0">
                    {selectedPlayer.number}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 md:gap-3">
                      <h1 className="text-lg sm:text-xl md:text-2xl font-black text-white tracking-tighter truncate">{selectedPlayer.name}</h1>
                      {selectedPlayer.isPro && (
                        <span className="bg-blue-600 text-white text-[8px] sm:text-[10px] font-black px-1.5 sm:px-2 py-0.5 sm:py-1 rounded sm:rounded-lg uppercase tracking-widest shrink-0">
                          선수출신
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] sm:text-xs font-bold text-gray-500">{selectedPlayer.position}</span>
                      <span className="w-1 h-1 rounded-full bg-gray-700" />
                      <span className="text-[10px] sm:text-xs font-bold text-gray-500">{selectedPlayer.height}cm</span>
                    </div>
                  </div>
                </div>
              </div>

              {(() => {
                const stats = calculatedStats.find(s => s.id === selectedPlayerId);
                if (!stats) return <p className="text-gray-500 italic">데이터를 불러올 수 없습니다.</p>;

                return (
                  <div className="space-y-8">
                    {/* Top Summary Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-4">
                      <div className="bg-[#1A1C1E] p-2.5 sm:p-4 rounded-2xl sm:rounded-[1.5rem] border border-white/5 shadow-xl flex flex-col items-center justify-center text-center relative overflow-hidden group">
                        <div className="absolute top-0 left-0 w-full h-1 bg-blue-600" />
                        <p className="text-[7px] sm:text-[9px] font-black text-gray-500 uppercase tracking-widest mb-0.5">종합 점수 (Overall)</p>
                        <div className="flex items-baseline gap-1">
                          <span className="text-xl sm:text-3xl font-black text-white tracking-tighter">{stats.overallScore}</span>
                          <span className="text-[8px] sm:text-[10px] font-bold text-gray-600">/ 100</span>
                        </div>
                      </div>
                      
                      <div className="bg-[#1A1C1E] p-2.5 sm:p-4 rounded-2xl sm:rounded-[1.5rem] border border-white/5 shadow-xl flex flex-col items-center justify-center text-center relative overflow-hidden group">
                        <div className="absolute top-0 left-0 w-full h-1 bg-purple-600" />
                        <p className="text-[7px] sm:text-[9px] font-black text-gray-500 uppercase tracking-widest mb-0.5">배구 MBTI (V-BTI)</p>
                        <div className="flex flex-col items-center">
                          <span className="text-lg sm:text-2xl font-black text-purple-500 tracking-tighter">{stats.vbti}</span>
                          <span className="text-[8px] sm:text-[10px] font-bold text-gray-400 mt-0">{stats.vbtiInfo.title}</span>
                        </div>
                      </div>

                      <div className="bg-[#1A1C1E] p-2.5 sm:p-4 rounded-2xl sm:rounded-[1.5rem] border border-white/5 shadow-xl flex flex-col items-center justify-center text-center relative overflow-hidden group">
                        <div className="absolute top-0 left-0 w-full h-1 bg-orange-600" />
                        <p className="text-[7px] sm:text-[9px] font-black text-gray-500 uppercase tracking-widest mb-0.5">주요 특징</p>
                        <div className="flex flex-col items-center">
                          <span className="text-sm sm:text-lg font-black text-orange-500 leading-tight truncate w-full px-2">
                            {stats.specialFeatures.length > 0 ? stats.specialFeatures[0].title : [...stats.radarData].sort((a: any, b: any) => b.A - a.A)[0].subject}
                          </span>
                          <span className="text-[7px] sm:text-[9px] font-bold text-gray-400 mt-0">
                            {stats.specialFeatures.length > 0 ? stats.specialFeatures[0].emoji : '최고 능력치'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Salary & Tier Section */}
                    <div className="bg-[#1A1C1E] p-3 sm:p-5 md:p-6 rounded-2xl sm:rounded-[1.5rem] md:rounded-[2rem] border border-white/5 shadow-2xl relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-4 md:p-6 opacity-5">
                        <Trophy size={40} className="sm:w-16 sm:h-16 md:w-20 md:h-20" />
                      </div>
                      
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 relative z-10">
                        <div className="flex items-center gap-2 sm:gap-4">
                          <div className={`w-10 h-10 sm:w-14 sm:h-14 ${stats.salaryInfo.tierBg} rounded-full flex items-center justify-center text-lg sm:text-2xl border border-white/5 shadow-inner shrink-0`}>
                            {stats.salaryInfo.tier.split(' ')[0]}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 sm:gap-2 mb-0 overflow-hidden">
                              <span className={`text-[7px] sm:text-[9px] font-black uppercase tracking-[0.1em] sm:tracking-[0.2em] whitespace-nowrap ${stats.salaryInfo.tierColor}`}>
                                {stats.salaryInfo.tier.split(' ')[1]}
                              </span>
                              <span className="w-1 h-1 rounded-full bg-gray-700 shrink-0" />
                              <span className="text-[7px] sm:text-[9px] font-black text-gray-500 uppercase tracking-[0.1em] sm:tracking-[0.2em] whitespace-nowrap">예상 연봉 티어</span>
                            </div>
                            <h2 className={`text-base sm:text-xl md:text-2xl font-black tracking-tighter truncate ${stats.salaryInfo.tierColor}`}>
                              {stats.salaryInfo.tier}
                            </h2>
                          </div>
                        </div>

                        <div className="flex flex-col md:items-end">
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className="text-[8px] sm:text-[9px] font-black text-gray-500 uppercase tracking-[0.1em] sm:tracking-[0.2em]">현재 시장 가치 (ESTIMATED SALARY)</span>
                            {stats.salaryInfo.isLimitUp && (
                              <span className="bg-red-500/20 text-red-500 text-[7px] font-black px-1 py-0.5 rounded-full animate-pulse">LIMIT UP</span>
                            )}
                            {stats.salaryInfo.isLimitDown && (
                              <span className="bg-blue-500/20 text-blue-500 text-[7px] font-black px-1 py-0.5 rounded-full animate-pulse">LIMIT DOWN</span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-baseline gap-1 sm:gap-1.5">
                            <span className="text-2xl sm:text-3xl md:text-4xl font-black text-white tracking-tighter">
                              {stats.salaryInfo.finalSalary.toLocaleString()}
                            </span>
                            <span className="text-sm sm:text-lg font-black text-gray-500">CP</span>
                            <div className={`flex items-center gap-1 ml-1 px-1.5 py-0.5 rounded-lg text-[9px] sm:text-[10px] font-black ${
                              stats.salaryInfo.changeRate > 0 ? 'bg-red-500/10 text-red-500' : 
                              stats.salaryInfo.changeRate < 0 ? 'bg-blue-500/10 text-blue-500' : 
                              'bg-white/5 text-gray-500'
                            }`}>
                              {stats.salaryInfo.changeRate > 0 ? <TrendingUp size={10} className="sm:w-3 sm:h-3" /> : 
                               stats.salaryInfo.changeRate < 0 ? <TrendingDown size={10} className="sm:w-3 sm:h-3" /> : null}
                              {stats.salaryInfo.changeRate > 0 ? '+' : ''}{stats.salaryInfo.changeRate}%
                            </div>
                          </div>
                          {stats.salaryInfo.volatilityText && (
                            <p className={`text-[9px] sm:text-[10px] font-bold mt-1 ${stats.salaryInfo.isLimitUp ? 'text-red-400' : 'text-blue-400'}`}>
                              {stats.salaryInfo.volatilityText}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Special Features List */}
                    {stats.specialFeatures.length > 0 && (
                      <div className="bg-[#1A1C1E] p-6 md:p-8 rounded-[2rem] md:rounded-[3rem] border border-white/5 shadow-2xl">
                        <h3 className="text-lg font-black text-white mb-6 flex items-center gap-3">
                          <Trophy className="text-orange-500" size={20} />
                          선수 고유 특징 (Nicknames)
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {stats.specialFeatures.map((feature: any, idx: number) => (
                            <div key={idx} className="p-4 bg-white/2 rounded-2xl border border-white/5 flex items-center gap-4">
                              <div className="text-3xl">{feature.emoji}</div>
                              <div>
                                <h4 className="text-white font-black text-sm">{feature.title}</h4>
                                <p className="text-gray-500 text-[10px] font-bold uppercase tracking-widest">{feature.desc}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                      {/* Left Column: Radar Chart & V-BTI Gauges */}
                      <div className="lg:col-span-5 space-y-8">
                        <div className="bg-[#1A1C1E] p-6 md:p-8 rounded-[2rem] md:rounded-[3rem] border border-white/5 shadow-2xl relative overflow-hidden group">
                          <h3 className="text-lg font-black text-white mb-6 flex items-center gap-3">
                            <Activity className="text-blue-500" size={20} />
                            능력치 밸런스
                          </h3>
                          
                          <div className="h-[300px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                              <RadarChart cx="50%" cy="50%" outerRadius="80%" data={stats.radarData}>
                                <defs>
                                  <linearGradient id="radarGradient" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.8}/>
                                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.2}/>
                                  </linearGradient>
                                </defs>
                                <PolarGrid stroke="#ffffff15" gridType="circle" />
                                <PolarAngleAxis 
                                  dataKey="subject" 
                                  tick={{ fill: '#94A3B8', fontSize: 11, fontWeight: 900 }}
                                />
                                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                                <Radar
                                  name={selectedPlayer.name}
                                  dataKey="A"
                                  stroke="none"
                                  fill="#3B82F6"
                                  fillOpacity={0.2}
                                />
                                <Radar
                                  name={selectedPlayer.name}
                                  dataKey="A"
                                  stroke="#3B82F6"
                                  strokeWidth={3}
                                  fill="url(#radarGradient)"
                                  fillOpacity={0.7}
                                  dot={{ r: 4, fill: '#3B82F6', stroke: '#fff', strokeWidth: 2 }}
                                  activeDot={{ r: 6, strokeWidth: 0 }}
                                />
                              </RadarChart>
                            </ResponsiveContainer>
                          </div>

                          {/* V-BTI Gauges Integrated */}
                          <div className="mt-8 pt-8 border-t border-white/5 space-y-4">
                            <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-4">플레이 성향 분석</p>
                            <div className="grid grid-cols-2 gap-x-8 gap-y-4">
                              {stats.vbtiGauges.map((gauge: any, idx: number) => (
                                <div key={idx} className="space-y-1.5">
                                  <div className="flex justify-between text-[9px] font-black tracking-tighter">
                                    <span className={gauge.value > 50 ? 'text-blue-500' : 'text-gray-600'}>{gauge.label[0]}</span>
                                    <span className={gauge.value <= 50 ? 'text-blue-500' : 'text-gray-600'}>{gauge.label[1]}</span>
                                  </div>
                                  <div className="h-1 bg-white/5 rounded-full overflow-hidden flex">
                                    <div 
                                      className={`h-full transition-all duration-1000 ${gauge.value > 50 ? 'bg-blue-600' : 'bg-gray-800'}`}
                                      style={{ width: `${gauge.value}%` }}
                                    />
                                    <div 
                                      className={`h-full transition-all duration-1000 ${gauge.value <= 50 ? 'bg-blue-600' : 'bg-gray-800'}`}
                                      style={{ width: `${100 - gauge.value}%` }}
                                    />
                                  </div>
                                </div>
                              ))}
                            </div>
                            <div className="mt-6 p-4 bg-white/2 rounded-2xl border border-white/5">
                              <p className="text-[11px] text-gray-300 font-medium leading-relaxed italic text-center">
                                "{stats.vbtiInfo.desc}"
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Right Column: Trend & Detailed Stats */}
                      <div className="lg:col-span-7 space-y-8">
                        {/* Trend Graph */}
                        <div className="bg-[#1A1C1E] p-6 md:p-8 rounded-[2rem] md:rounded-[3rem] border border-white/5 shadow-2xl relative overflow-hidden">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                            <h3 className="text-lg font-black text-white flex items-center gap-3">
                              <Zap className="text-yellow-500" size={20} />
                              성장 추이
                            </h3>
                            <div className="flex gap-1 bg-white/5 p-1 rounded-xl">
                              {[5, 10, 'all'].map((f) => (
                                <button
                                  key={f}
                                  onClick={() => setHistoryFilter(f as any)}
                                  className={`px-3 py-1.5 rounded-lg text-[10px] font-black transition-all ${
                                    historyFilter === f 
                                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' 
                                      : 'text-gray-500 hover:text-gray-300'
                                  }`}
                                >
                                  {f === 'all' ? '전체' : `${f}경기`}
                                </button>
                              ))}
                            </div>
                          </div>
                          
                          <div className="h-[220px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                              <AreaChart data={stats.history.slice(historyFilter === 'all' ? 0 : -historyFilter)}>
                                <defs>
                                  <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3}/>
                                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                                  </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                                <XAxis 
                                  dataKey="date" 
                                  axisLine={false} 
                                  tickLine={false} 
                                  tick={{ fill: '#666', fontSize: 10, fontWeight: 700 }}
                                  dy={10}
                                />
                                <YAxis 
                                  domain={[0, 100]} 
                                  axisLine={false} 
                                  tickLine={false} 
                                  tick={{ fill: '#666', fontSize: 10, fontWeight: 700 }}
                                />
                                <RechartsTooltip 
                                  content={({ active, payload }) => {
                                    if (active && payload && payload.length) {
                                      const data = payload[0].payload;
                                      return (
                                        <div className="bg-[#1A1C1E] border border-white/10 p-3 rounded-xl shadow-2xl backdrop-blur-md">
                                          <p className="text-[10px] font-black text-gray-500 mb-1">{data.fullDate}</p>
                                          <div className="flex items-center gap-2">
                                            <span className="text-blue-500 font-black text-lg">{data.totalScore}</span>
                                            <span className="bg-blue-500/10 text-blue-500 text-[10px] px-1.5 py-0.5 rounded font-black">{data.vbti}</span>
                                          </div>
                                        </div>
                                      );
                                    }
                                    return null;
                                  }}
                                />
                                <Area 
                                  type="monotone" 
                                  dataKey="totalScore" 
                                  stroke="#3B82F6" 
                                  strokeWidth={3}
                                  fillOpacity={1} 
                                  fill="url(#colorScore)" 
                                  animationDuration={1500}
                                  dot={{ r: 3, fill: '#3B82F6', strokeWidth: 2, stroke: '#1A1C1E' }}
                                  activeDot={{ r: 5, fill: '#60A5FA', strokeWidth: 0 }}
                                />
                              </AreaChart>
                            </ResponsiveContainer>
                          </div>
                        </div>

                        <div className="bg-[#1A1C1E] p-8 md:p-10 rounded-[2rem] md:rounded-[3rem] border border-white/5 shadow-2xl">
                          <h3 className="text-lg font-black text-white mb-8 flex items-center gap-3">
                            <BarChart3 className="text-blue-500" size={20} />
                            상세 스탯 리포트
                          </h3>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                            <DetailStat label="총 득점" value={stats.totalPoints} unit="pts" color="text-blue-500" />
                            <DetailStat label="공격 성공률" value={stats.attackSuccessRate} unit="%" color="text-blue-500" />
                            <DetailStat label="공격 효율" value={stats.attackEff} unit="%" color="text-cyan-500" />
                            <DetailStat label="전술 공헌도" value={stats.contribution} unit="" color="text-purple-500" />
                          </div>

                          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-10 pt-10 border-t border-white/5">
                            <div className="space-y-5">
                              <h4 className="text-[10px] font-black text-orange-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <span className="w-1.5 h-1.5 rounded-full bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.5)]" />
                                공격 & 서브
                              </h4>
                              <div className="space-y-3">
                                <StatRow label="유효공격" value={stats.attackRebound} />
                                <StatRow label="공격 득점" value={stats.attackKill} />
                                <StatRow label="공격 범실" value={stats.attackError} />
                                <div className="h-px bg-white/5 my-4" />
                                <StatRow label="서브 성공" value={stats.serveSuccess} />
                                <StatRow label="서브 득점" value={stats.serveAce} />
                                <StatRow label="서브 효율" value={`${stats.serveSuccessRate}%`} />
                              </div>
                            </div>

                            <div className="space-y-5">
                              <h4 className="text-[10px] font-black text-green-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <span className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]" />
                                수비 & 세트
                              </h4>
                              <div className="space-y-3">
                                <StatRow label="총 디그" value={stats.totalDig} />
                                <StatRow label="세트당 디그" value={stats.digPerSet} />
                                <StatRow label="리시브 범실" value={stats.receiveFail} />
                                <StatRow label="리시브 효율" value={`${stats.receiveEff}%`} />
                                <div className="h-px bg-white/5 my-4" />
                                <StatRow label="블로킹 득점" value={stats.blockKill} />
                                <StatRow label="토스 성공" value={stats.setAssist} />
                                <StatRow label="토스 효율" value={`${stats.setSuccessRate}%`} />
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="bg-[#1A1C1E] p-6 md:p-8 rounded-[2rem] md:rounded-[2.5rem] border border-white/5">
                          <h4 className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-6">최근 경기 퍼포먼스</h4>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            {stats.history.slice(-3).reverse().map((historyItem, idx) => {
                              const match = matches.find(m => m.date === historyItem.fullDate);
                              return (
                                <div key={idx} className="p-4 bg-white/2 rounded-2xl border border-white/5 hover:bg-white/5 transition-all cursor-default">
                                  <p className="text-white font-bold text-xs truncate mb-1">{match?.opponent || '경기'}</p>
                                  <p className="text-gray-600 text-[9px] font-bold mb-3 uppercase tracking-tighter">{historyItem.date}</p>
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-baseline gap-1">
                                      <span className="text-blue-500 font-black text-xl">{historyItem.totalScore}</span>
                                      <span className="text-gray-600 text-[9px] font-black uppercase">Score</span>
                                    </div>
                                    <div className="w-8 h-8 bg-blue-600/10 rounded-lg flex items-center justify-center text-blue-500">
                                      <Trophy size={14} />
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                            {stats.history.length === 0 && (
                              <p className="text-gray-600 text-xs italic text-center py-8 col-span-3">최근 경기 데이터가 없습니다.</p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
                </motion.div>
              ) : (
                <motion.div 
                  key="no-access"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="p-20 text-center"
                >
                  <div className="w-20 h-20 bg-red-600/20 rounded-3xl flex items-center justify-center text-red-500 mx-auto mb-6">
                    <Lock size={40} />
                  </div>
                  <h3 className="text-2xl font-black text-white mb-2">접근 권한이 없습니다</h3>
                  <p className="text-gray-500">본인의 상세 기록만 확인할 수 있습니다.</p>
                  <button 
                    onClick={() => setView('stats')}
                    className="mt-8 px-8 py-3 bg-white/5 hover:bg-white/10 text-white rounded-xl font-bold transition-all"
                  >
                    돌아가기
                  </button>
                </motion.div>
              );
              case 'league': return (
                <motion.div 
                  key="league"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="p-4 md:p-6 flex flex-col max-w-6xl mx-auto w-full gap-4"
                >
              <header className="flex flex-col md:flex-row md:items-end justify-between gap-2 mb-4">
                <div>
                  <h1 className="text-3xl md:text-4xl font-black text-white tracking-tighter">대회관리</h1>
                </div>
                {isAdmin && (
                  <button 
                    onClick={() => setIsCreateLeagueModalOpen(true)}
                    className="px-6 py-3 bg-orange-600 hover:bg-orange-500 text-white rounded-2xl font-black text-sm transition-all flex items-center gap-2 shadow-lg shadow-orange-600/20"
                  >
                    <Plus size={18} />
                    대회 생성
                  </button>
                )}
              </header>

              {leagues.filter(l => l.status === 'active' || l.status === 'completed').length === 0 ? (
                <div className="bg-[#1A1C1E] p-8 rounded-[3rem] border border-white/5 text-center">
                  <div className="w-20 h-20 bg-orange-600/20 rounded-3xl flex items-center justify-center text-orange-500 mx-auto mb-6">
                    <Trophy size={40} />
                  </div>
                  <h3 className="text-2xl font-black text-white mb-2">생성된 대회가 없습니다</h3>
                  <p className="text-gray-500">새로운 대회를 생성하여 대회를 시작해보세요.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {leagues.filter(l => l.status === 'active' || l.status === 'completed').map(league => (
                    <div key={league.id} className="bg-[#1A1C1E] p-8 rounded-[2.5rem] border border-white/5 shadow-2xl flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-2">
                            <h3 className="text-2xl font-black text-white tracking-tight">{league.name}</h3>
                            <span className={`px-2 py-0.5 rounded-lg text-[8px] font-black uppercase tracking-widest border ${
                              league.type === 'tournament' 
                                ? 'bg-orange-600/10 border-orange-500/20 text-orange-500' 
                                : 'bg-blue-600/10 border-blue-500/20 text-blue-500'
                            }`}>
                              {league.type === 'tournament' ? '토너먼트' : '리그'}
                            </span>
                          </div>
                          <span className="px-3 py-1 bg-green-500/10 text-green-500 text-[10px] font-black uppercase tracking-widest rounded-full border border-green-500/20">
                            {league.status}
                          </span>
                        </div>
                        <p className="text-gray-500 text-sm mb-6 line-clamp-2">{league.description || '설명이 없습니다.'}</p>
                        <div className="flex items-center gap-4 text-xs font-bold text-gray-400">
                          <div className="flex items-center gap-1.5">
                            <Users size={14} className="text-orange-500" />
                            <span>{league.teamIds.length}개 팀 참가</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Activity size={14} className="text-blue-500" />
                            <span>대회 진행 중</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2 mt-8">
                        <button 
                          onClick={() => {
                            setSelectedLeagueId(league.id);
                            setLeagueDetailTab(league.type === 'tournament' ? 'groups' : 'standings');
                            setView('league-detail');
                          }}
                          className="flex-1 py-4 bg-white/5 hover:bg-white/10 text-white rounded-2xl font-black text-sm transition-all border border-white/5"
                        >
                          상세보기
                        </button>
                        <button 
                          onClick={() => {
                            if (!user) return toast.error('로그인이 필요합니다.');
                            if (!currentTeamId) return toast.error('먼저 팀을 선택해주세요 (상단 팀 선택 메뉴).');
                            
                            const isOwner = userTeams.find(t => t.id === currentTeamId)?.ownerId === user.uid;
                            if (!isAdmin && !isOwner) return toast.error('팀 리더만 참가 신청을 할 수 있습니다.');
                            
                            if (league.joinRequests?.includes(currentTeamId)) return toast.info('이미 참가 신청을 보냈습니다.');
                            if (league.teamIds.includes(currentTeamId)) return toast.info('이미 참가 중인 대회입니다.');
                            
                            setLeagueToJoinId(league.id);
                            setIsLeagueJoinModalOpen(true);
                            setSelectedJoinPlayerIds([]);
                          }}
                          className="flex-1 py-4 bg-orange-600/10 hover:bg-orange-600/20 text-orange-500 rounded-2xl font-black text-sm transition-all border border-orange-500/20"
                        >
                          참가신청
                        </button>
                        {isAdmin && (
                          <button 
                            onClick={() => {
                              setLeagueToDelete(league);
                              setIsDeleteLeagueModalOpen(true);
                            }}
                            className="p-4 bg-red-600/10 text-red-500 rounded-2xl hover:bg-red-600 hover:text-white transition-all border border-red-500/20"
                            title="대회 삭제"
                          >
                            <Trash2 size={20} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
                </motion.div>
              );
              case 'league-detail': return selectedLeagueId ? (
                <motion.div 
                  key="league-detail"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="p-4 md:p-6 flex flex-col max-w-6xl mx-auto w-full gap-4"
                >
              {(() => {
                const league = leagues.find(l => l.id === selectedLeagueId);
                if (!league) return null;

                // Calculate standings
                const teamStats: { [teamId: string]: any } = {};
                league.teamIds.forEach(id => {
                  teamStats[id] = {
                    id,
                    name: allTeams.find(t => t.id === id)?.name || '알 수 없는 팀',
                    points: 0,
                    played: 0,
                    wins: 0,
                    losses: 0,
                    setsWon: 0,
                    setsLost: 0,
                    pointsScored: 0,
                    pointsConceded: 0
                  };
                });

                leagueMatches.forEach((m: LeagueMatch) => {
                  if (m.status !== 'completed' || !m.result) return;

                  const homeId = m.homeTeamId;
                  const awayId = m.awayTeamId;
                  
                  if (!teamStats[homeId] || !teamStats[awayId]) return;

                  const homeSets = m.result.homeScore;
                  const awaySets = m.result.awayScore;
                  
                  teamStats[homeId].played += 1;
                  teamStats[awayId].played += 1;
                  teamStats[homeId].setsWon += homeSets;
                  teamStats[homeId].setsLost += awaySets;
                  teamStats[awayId].setsWon += awaySets;
                  teamStats[awayId].setsLost += homeSets;

                  if (homeSets > awaySets) {
                    teamStats[homeId].wins += 1;
                    teamStats[awayId].losses += 1;
                    if (awaySets === 0) teamStats[homeId].points += 3;
                    else teamStats[homeId].points += 2;
                    if (homeSets === 2 && awaySets === 1) teamStats[awayId].points += 1;
                  } else {
                    teamStats[awayId].wins += 1;
                    teamStats[homeId].losses += 1;
                    if (homeSets === 0) teamStats[awayId].points += 3;
                    else teamStats[awayId].points += 2;
                    if (awaySets === 2 && homeSets === 1) teamStats[homeId].points += 1;
                  }
                });

                const standings = Object.values(teamStats).sort((a, b) => {
                  // 1. Points
                  if (b.points !== a.points) return b.points - a.points;
                  // 2. Wins
                  if (b.wins !== a.wins) return b.wins - a.wins;
                  // 3. Set Ratio
                  const aSetRatio = a.setsLost === 0 ? (a.setsWon > 0 ? 999999 : 0) : a.setsWon / a.setsLost;
                  const bSetRatio = b.setsLost === 0 ? (b.setsWon > 0 ? 999999 : 0) : b.setsWon / b.setsLost;
                  if (bSetRatio !== aSetRatio) return bSetRatio - aSetRatio;
                  // 4. Point Ratio
                  const aPointRatio = a.pointsConceded === 0 ? (a.pointsScored > 0 ? 999999 : 0) : a.pointsScored / a.pointsConceded;
                  const bPointRatio = b.pointsConceded === 0 ? (b.pointsScored > 0 ? 999999 : 0) : b.pointsScored / b.pointsConceded;
                  return bPointRatio - aPointRatio;
                });

                return (
                  <>
                    <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                      <div>
                        <button 
                          onClick={() => setView('league')}
                          className="flex items-center gap-2 text-gray-500 hover:text-white transition-all mb-4 font-bold text-sm"
                        >
                          <ArrowLeft size={16} />
                          대회 목록으로 돌아가기
                        </button>
                        <div className="flex items-center gap-3 mb-1">
                          <h1 className="text-3xl md:text-4xl font-black text-white tracking-tighter">{league.name}</h1>
                          <span className={`px-3 py-1 rounded-xl text-[10px] font-black uppercase tracking-widest border ${
                            league.type === 'tournament' 
                              ? 'bg-orange-600/10 border-orange-500/20 text-orange-500' 
                              : 'bg-blue-600/10 border-blue-500/20 text-blue-500'
                          }`}>
                            {league.type === 'tournament' ? '토너먼트' : '리그'}
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        {league.status === 'active' && (
                          <button 
                            onClick={() => {
                              if (!user) return toast.error('로그인이 필요합니다.');
                              if (!currentTeamId) return toast.error('먼저 팀을 선택해주세요.');
                              
                              const isOwner = userTeams.find(t => t.id === currentTeamId)?.ownerId === user.uid;
                              if (!isAdmin && !isOwner) return toast.error('팀 리더만 참가 신청을 할 수 있습니다.');
                              
                              if (league.joinRequests?.includes(currentTeamId)) return toast.info('이미 참가 신청을 보냈습니다.');
                              if (league.teamIds.includes(currentTeamId)) return toast.info('이미 참가 중인 대회입니다.');
                              
                              setLeagueToJoinId(league.id);
                              setIsLeagueJoinModalOpen(true);
                              setSelectedJoinPlayerIds([]);
                            }}
                            className="px-6 py-3 bg-orange-600 hover:bg-orange-500 text-white rounded-2xl font-black text-sm transition-all shadow-lg shadow-orange-600/20"
                          >
                            참가 신청하기
                          </button>
                        )}
                        {isAdmin && league.status === 'active' && (
                          <button 
                            onClick={() => setIsCompleteLeagueModalOpen(true)}
                            className="px-6 py-3 bg-red-600/10 hover:bg-red-600 text-red-500 hover:text-white rounded-2xl font-black text-sm transition-all border border-red-500/20"
                          >
                            대회 종료
                          </button>
                        )}
                        {isAdmin && (
                          <button 
                            onClick={() => setIsLeagueSettingsModalOpen(true)}
                            className="px-6 py-3 bg-white/5 hover:bg-white/10 text-white rounded-2xl font-black text-sm transition-all border border-white/5"
                          >
                            대회 설정
                          </button>
                        )}
                      </div>
                    </header>

                    <div className="flex border-b border-white/5 px-4 overflow-x-auto custom-scrollbar">
                      <button 
                        onClick={() => setLeagueDetailTab('participation')}
                        className={`px-6 py-4 font-black text-sm transition-all relative whitespace-nowrap ${leagueDetailTab === 'participation' ? 'text-orange-500' : 'text-gray-500 hover:text-white'}`}
                      >
                        참가현황
                        {leagueDetailTab === 'participation' && <motion.div layoutId="leagueTab" className="absolute bottom-0 left-0 right-0 h-1 bg-orange-500 rounded-t-full" />}
                      </button>

                      {league.type === 'league' ? (
                        <button 
                          onClick={() => setLeagueDetailTab('standings')}
                          className={`px-6 py-4 font-black text-sm transition-all relative whitespace-nowrap ${leagueDetailTab === 'standings' ? 'text-orange-500' : 'text-gray-500 hover:text-white'}`}
                        >
                          순위표
                          {leagueDetailTab === 'standings' && <motion.div layoutId="leagueTab" className="absolute bottom-0 left-0 right-0 h-1 bg-orange-500 rounded-t-full" />}
                        </button>
                      ) : (
                        <>
                          <button 
                            onClick={() => setLeagueDetailTab('groups')}
                            className={`px-6 py-4 font-black text-sm transition-all relative whitespace-nowrap ${leagueDetailTab === 'groups' ? 'text-orange-500' : 'text-gray-500 hover:text-white'}`}
                          >
                            조편성
                            {leagueDetailTab === 'groups' && <motion.div layoutId="leagueTab" className="absolute bottom-0 left-0 right-0 h-1 bg-orange-500 rounded-t-full" />}
                          </button>
                          <button 
                            onClick={() => setLeagueDetailTab('bracket')}
                            className={`px-6 py-4 font-black text-sm transition-all relative whitespace-nowrap ${leagueDetailTab === 'bracket' ? 'text-orange-500' : 'text-gray-500 hover:text-white'}`}
                          >
                            본선 토너먼트
                            {leagueDetailTab === 'bracket' && <motion.div layoutId="leagueTab" className="absolute bottom-0 left-0 right-0 h-1 bg-orange-500 rounded-t-full" />}
                          </button>
                        </>
                      )}
                      <button 
                        onClick={() => setLeagueDetailTab('schedule')}
                        className={`px-6 py-4 font-black text-sm transition-all relative whitespace-nowrap ${leagueDetailTab === 'schedule' ? 'text-orange-500' : 'text-gray-500 hover:text-white'}`}
                      >
                        경기일정
                        {leagueDetailTab === 'schedule' && <motion.div layoutId="leagueTab" className="absolute bottom-0 left-0 right-0 h-1 bg-orange-500 rounded-t-full" />}
                      </button>
                      <button 
                        onClick={() => setLeagueDetailTab('results')}
                        className={`px-6 py-4 font-black text-sm transition-all relative whitespace-nowrap ${leagueDetailTab === 'results' ? 'text-orange-500' : 'text-gray-500 hover:text-white'}`}
                      >
                        경기결과
                        {leagueDetailTab === 'results' && <motion.div layoutId="leagueTab" className="absolute bottom-0 left-0 right-0 h-1 bg-orange-500 rounded-t-full" />}
                      </button>
                    </div>

                    <div className="bg-[#1A1C1E] rounded-b-[3rem] border border-white/5 shadow-2xl overflow-hidden">
                      {leagueDetailTab === 'standings' && (
                        <>
                        <div className="p-6 border-b border-white/5 flex items-center justify-between">
                          <h2 className="text-xl font-black text-white flex items-center gap-3">
                            <Trophy className="text-orange-500" size={20} />
                            리그 순위표
                          </h2>
                        </div>
                          
                          <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                              <thead>
                                <tr className="bg-white/2">
                                  <th className="px-6 py-3 text-[10px] font-black text-gray-500 uppercase tracking-widest">순위</th>
                                  <th className="px-6 py-3 text-[10px] font-black text-gray-500 uppercase tracking-widest">팀명</th>
                                  <th className="px-6 py-3 text-[10px] font-black text-gray-500 uppercase tracking-widest text-center">승점</th>
                                  <th className="px-6 py-3 text-[10px] font-black text-gray-500 uppercase tracking-widest text-center">경기수</th>
                                  <th className="px-6 py-3 text-[10px] font-black text-gray-500 uppercase tracking-widest text-center">승</th>
                                  <th className="px-6 py-3 text-[10px] font-black text-gray-500 uppercase tracking-widest text-center">패</th>
                                  <th className="px-6 py-3 text-[10px] font-black text-gray-500 uppercase tracking-widest text-center">세트득실률</th>
                                  <th className="px-6 py-3 text-[10px] font-black text-gray-500 uppercase tracking-widest text-center">점수득실률</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-white/5">
                                {standings.map((team, idx) => {
                                  const setRatio = team.setsLost === 0 ? (team.setsWon > 0 ? 'MAX' : '0.000') : (team.setsWon / team.setsLost).toFixed(3);
                                  const pointRatio = team.pointsConceded === 0 ? (team.pointsScored > 0 ? 'MAX' : '0.000') : (team.pointsScored / team.pointsConceded).toFixed(3);
                                  
                                  return (
                                    <tr key={team.id} className="hover:bg-white/2 transition-all group">
                                      <td className="px-6 py-4">
                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-sm ${
                                          idx === 0 ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/20' : 
                                          idx === 1 ? 'bg-gray-400 text-white' :
                                          idx === 2 ? 'bg-amber-700 text-white' :
                                          'bg-white/5 text-gray-500'
                                        }`}>
                                          {idx + 1}
                                        </div>
                                      </td>
                                      <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                          <div className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center text-white font-black group-hover:bg-orange-600/20 group-hover:text-orange-500 transition-all">
                                            {team.name.charAt(0)}
                                          </div>
                                          <span className="text-white font-black text-lg">{team.name}</span>
                                        </div>
                                      </td>
                                      <td className="px-6 py-4 text-center">
                                        <span className="text-xl font-black text-orange-500">{team.points}</span>
                                      </td>
                                      <td className="px-6 py-4 text-center text-gray-400 font-bold">{team.played}</td>
                                      <td className="px-6 py-4 text-center text-green-500 font-bold">{team.wins}</td>
                                      <td className="px-6 py-4 text-center text-red-500 font-bold">{team.losses}</td>
                                      <td className="px-6 py-4 text-center text-gray-400 font-bold">{setRatio}</td>
                                      <td className="px-6 py-4 text-center text-gray-400 font-bold">{pointRatio}</td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                          
                          {standings.length === 0 && (
                            <div className="p-20 text-center">
                              <p className="text-gray-600 font-bold">참가 중인 팀이 없습니다.</p>
                            </div>
                          )}
                        </>
                      )}

                      {leagueDetailTab === 'groups' && (
                        <div className="p-6">
                          <div className="flex items-center justify-between mb-8">
                            <h2 className="text-xl font-black text-white flex items-center gap-3">
                              <Users className="text-orange-500" size={20} />
                              조편성
                            </h2>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            {Object.keys(league.groups || { 'A': [], 'B': [] }).sort().map(groupName => (
                              <div key={groupName} className={`bg-white/2 rounded-[2rem] border border-white/5 overflow-hidden group-${groupName.toLowerCase()}`}>
                                <div className={`${groupName === 'A' ? 'bg-orange-600/10' : groupName === 'B' ? 'bg-blue-600/10' : 'bg-green-600/10'} px-6 py-4 border-b border-white/5`}>
                                  <h3 className="text-lg font-black text-white">{groupName}조</h3>
                                </div>
                                <div className="p-4 space-y-2">
                                  {(league.groups?.[groupName] || []).map((teamId, idx) => {
                                    const teamStanding = standings.find(s => s.id === teamId);
                                    return (
                                      <div key={teamId} className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5">
                                        <div className="flex items-center gap-3">
                                          <span className="text-gray-500 font-black text-xs w-4">{idx + 1}</span>
                                          <span className="text-white font-bold">{allTeams.find(t => t.id === teamId)?.name || teamId}</span>
                                        </div>
                                        <span className="text-orange-500 font-black text-sm">{teamStanding?.points || 0}pt</span>
                                      </div>
                                    );
                                  })}
                                  {(!league.groups?.[groupName] || league.groups[groupName].length === 0) && (
                                    <p className="text-center py-8 text-gray-600 text-sm">편성된 팀이 없습니다.</p>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {leagueDetailTab === 'bracket' && (
                        <div className="p-0 pb-12">
                          <TournamentBracket 
                            league={league} 
                            allTeams={allTeams} 
                            isAdmin={isAdmin}
                            onSelectWinner={handleSelectBracketWinner}
                          />
                        </div>
                      )}

                      {leagueDetailTab === 'participation' && (
                        <div className="p-6">
                          <div className="flex items-center justify-between mb-8">
                            <h2 className="text-xl font-black text-white flex items-center gap-3">
                              <Users className="text-blue-500" size={20} />
                              참가 현황
                            </h2>
                            <div className="px-4 py-2 bg-white/5 rounded-xl border border-white/5">
                              <span className="text-gray-500 text-xs font-black uppercase tracking-widest">총 {league.teamIds.length}개 팀 참가 중</span>
                            </div>
                          </div>

                          <div className="space-y-8">
                            {/* Confirmed Teams */}
                            <div className="space-y-4">
                              <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">확정된 참가 팀</h3>
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {league.teamIds.map(teamId => {
                                  const team = allTeams.find(t => t.id === teamId);
                                  return (
                                    <div key={teamId} className="bg-white/2 p-4 rounded-2xl border border-white/5 flex items-center gap-4 group hover:bg-white/5 transition-all">
                                      <div className="w-12 h-12 bg-white/5 rounded-xl flex items-center justify-center text-white font-black text-lg group-hover:bg-blue-600/20 group-hover:text-blue-500 transition-all">
                                        {team?.name.charAt(0) || '?'}
                                      </div>
                                      <div>
                                        <p className="text-white font-black">{team?.name || '알 수 없는 팀'}</p>
                                        <p className="text-[10px] text-gray-600 font-bold uppercase">ID: {teamId.substring(0, 8)}</p>
                                      </div>
                                    </div>
                                  );
                                })}
                                {league.teamIds.length === 0 && (
                                  <div className="col-span-full py-12 text-center bg-white/2 rounded-3xl border border-dashed border-white/10">
                                    <p className="text-gray-600 font-bold">아직 참가 확정된 팀이 없습니다.</p>
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Pending Requests (Admin Only) */}
                            {isAdmin && league.status === 'active' && (
                              <div className="space-y-4 pt-8 border-t border-white/5">
                                <h3 className="text-[10px] font-black text-orange-500 uppercase tracking-widest ml-1">참가 신청 대기 ({league.joinRequests?.length || 0})</h3>
                                <div className="grid grid-cols-1 gap-3">
                                  {league.joinRequests?.map(teamId => {
                                    const request = league.joinRequestsData?.[teamId];
                                    return (
                                      <div key={teamId} className="bg-orange-600/5 p-6 rounded-3xl border border-orange-500/10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                                        <div className="flex items-center gap-4">
                                          <div className="w-12 h-12 bg-orange-600/20 rounded-xl flex items-center justify-center text-orange-500 font-black text-lg">
                                            {request?.teamName.charAt(0) || '?'}
                                          </div>
                                          <div>
                                            <p className="text-white font-black text-lg">{request?.teamName}</p>
                                            <p className="text-xs text-gray-500 font-bold">신청일: {request?.requestedAt ? new Date(request.requestedAt).toLocaleDateString() : '-'}</p>
                                          </div>
                                        </div>
                                        
                                        <div className="flex items-center gap-3">
                                          <button 
                                            onClick={() => handleApproveTeamJoin(league.id, teamId, false)}
                                            className="px-6 py-2 bg-white/5 hover:bg-red-500/10 text-gray-500 hover:text-red-500 rounded-xl font-black text-xs transition-all border border-white/5"
                                          >
                                            거절
                                          </button>
                                          <button 
                                            onClick={() => handleApproveTeamJoin(league.id, teamId, true)}
                                            className="px-6 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-xl font-black text-xs transition-all shadow-lg shadow-orange-600/20"
                                          >
                                            승인
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })}
                                  {(!league.joinRequests || league.joinRequests.length === 0) && (
                                    <p className="text-center py-8 text-gray-600 text-sm font-bold">대기 중인 참가 신청이 없습니다.</p>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {leagueDetailTab === 'schedule' && (
                        <div className="p-6">
                          <div className="flex items-center justify-between mb-6">
                            <h2 className="text-xl font-black text-white flex items-center gap-3">
                              <Calendar className="text-blue-500" size={20} />
                              경기 일정
                            </h2>
                          </div>
                          
                          {(() => {
                            const matchesByDate: { [date: string]: LeagueMatch[] } = {};
                            leagueMatches.forEach(m => {
                              if (!matchesByDate[m.date]) matchesByDate[m.date] = [];
                              matchesByDate[m.date].push(m);
                            });

                            const sortedDates = Object.keys(matchesByDate).sort();

                            if (sortedDates.length === 0) {
                              return (
                                <div className="bg-white/2 p-12 rounded-[2rem] border border-white/5 text-center">
                                  <div className="w-16 h-16 bg-blue-600/20 rounded-2xl flex items-center justify-center text-blue-500 mx-auto mb-4">
                                    <Calendar size={32} />
                                  </div>
                                  <h3 className="text-xl font-black text-white mb-2">등록된 경기가 없습니다</h3>
                                  <p className="text-gray-500 text-sm">리그 운영진이 일정을 등록하면 여기에 표시됩니다.</p>
                                </div>
                              );
                            }

                            const activeDate = selectedScheduleDate || sortedDates[0];

                            return (
                              <div className="space-y-8">
                                {/* Date Tabs */}
                                <div className="flex items-center gap-2 overflow-x-auto pb-2 custom-scrollbar">
                                  {sortedDates.map(date => (
                                    <button
                                      key={date}
                                      onClick={() => setSelectedScheduleDate(date)}
                                      className={`px-4 py-2 rounded-xl font-black text-sm whitespace-nowrap transition-all border ${
                                        activeDate === date 
                                          ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-600/20' 
                                          : 'bg-white/5 border-white/5 text-gray-500 hover:text-white hover:bg-white/10'
                                      }`}
                                    >
                                      {date}
                                    </button>
                                  ))}
                                </div>

                                {/* Matches for Selected Date */}
                                <div className="grid grid-cols-1 gap-3">
                                  {(matchesByDate[activeDate] || []).sort((a, b) => a.time.localeCompare(b.time)).map(match => (
                                    <div key={match.id} className="bg-white/2 p-6 rounded-3xl border border-white/5 flex flex-col gap-4 group hover:bg-white/5 transition-all">
                                      <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-6 flex-1">
                                          <div className="text-right flex-1">
                                            <span className="text-white font-black text-lg">{match.homeTeamName}</span>
                                          </div>
                                          
                                          {match.status === 'completed' ? (
                                            <div className="flex items-center gap-3 px-6 py-2 bg-white/5 rounded-2xl border border-white/5">
                                              <span className={`text-2xl font-black ${(match.result?.homeScore || 0) > (match.result?.awayScore || 0) ? 'text-orange-500' : 'text-gray-500'}`}>
                                                {match.result?.homeScore}
                                              </span>
                                              <span className="text-gray-700 font-black text-lg">:</span>
                                              <span className={`text-2xl font-black ${(match.result?.awayScore || 0) > (match.result?.homeScore || 0) ? 'text-blue-500' : 'text-gray-500'}`}>
                                                {match.result?.awayScore}
                                              </span>
                                            </div>
                                          ) : (
                                            <div className="px-4 py-2 bg-white/5 rounded-xl border border-white/5 text-gray-500 font-black text-xs">
                                              VS
                                            </div>
                                          )}

                                          <div className="text-left flex-1">
                                            <span className="text-white font-black text-lg">{match.awayTeamName}</span>
                                          </div>
                                        </div>
                                        
                                        <div className="ml-8 pl-8 border-l border-white/5 flex items-center gap-4">
                                          <div className="text-right">
                                            <p className="text-[10px] font-black text-gray-500 mb-1">{match.date}</p>
                                            <p className="text-white font-black text-sm">{match.time}</p>
                                            <p className={`text-[10px] font-bold uppercase ${match.status === 'completed' ? 'text-green-500' : 'text-gray-500'}`}>
                                              {match.status}
                                            </p>
                                          </div>
                                        </div>
                                      </div>

                                      {/* Admin Result Entry */}
                                      {isAdmin && match.status === 'scheduled' && (
                                        <div className="pt-4 border-t border-white/5 flex items-center justify-end gap-2">
                                          <button 
                                            onClick={() => {
                                              setRecordingLeagueMatch(match);
                                              setView('league-match-record');
                                            }}
                                            className="px-4 py-2 bg-blue-600/20 hover:bg-blue-600/30 text-blue-500 rounded-xl font-black text-xs transition-all flex items-center gap-2"
                                          >
                                            <Activity size={14} />
                                            기록 입력하기
                                          </button>
                                          <div className="w-px h-4 bg-white/10 mx-2" />
                                          {editingMatchId === match.id ? (
                                            <div className="flex items-center gap-3">
                                              <div className="flex items-center gap-2">
                                                <input 
                                                  type="number"
                                                  value={matchHomeScore}
                                                  onChange={(e) => setMatchHomeScore(parseInt(e.target.value) || 0)}
                                                  className="w-16 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white font-black text-center focus:border-orange-500 outline-none"
                                                />
                                                <span className="text-gray-500">:</span>
                                                <input 
                                                  type="number"
                                                  value={matchAwayScore}
                                                  onChange={(e) => setMatchAwayScore(parseInt(e.target.value) || 0)}
                                                  className="w-16 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white font-black text-center focus:border-orange-500 outline-none"
                                                />
                                              </div>
                                              <button 
                                                onClick={() => handleUpdateLeagueMatchResult(match.id)}
                                                className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-xl font-black text-xs transition-all"
                                              >
                                                결과 저장
                                              </button>
                                              <button 
                                                onClick={() => setEditingMatchId(null)}
                                                className="px-4 py-2 bg-white/5 hover:bg-white/10 text-gray-400 rounded-xl font-black text-xs transition-all"
                                              >
                                                취소
                                              </button>
                                            </div>
                                          ) : (
                                            <button 
                                              onClick={() => {
                                                setEditingMatchId(match.id);
                                                setMatchHomeScore(0);
                                                setMatchAwayScore(0);
                                              }}
                                              className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white rounded-xl font-black text-xs transition-all border border-white/5"
                                            >
                                              <Pencil size={12} />
                                              결과 입력
                                            </button>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                          })()}
                        </div>
                      )}

                      {leagueDetailTab === 'results' && (
                        <div className="p-6">
                          <div className="flex items-center justify-between mb-6">
                            <h2 className="text-xl font-black text-white flex items-center gap-3">
                              <Activity className="text-green-500" size={20} />
                              최근 경기 결과
                            </h2>
                          </div>
                          
                          {(() => {
                            const completedMatches = leagueMatches.filter(m => m.status === 'completed');
                            const matchesByDate: { [date: string]: LeagueMatch[] } = {};
                            completedMatches.forEach(m => {
                              if (!matchesByDate[m.date]) matchesByDate[m.date] = [];
                              matchesByDate[m.date].push(m);
                            });

                            const sortedDates = Object.keys(matchesByDate).sort((a, b) => b.localeCompare(a));

                            if (sortedDates.length === 0) {
                              return (
                                <div className="bg-white/2 p-12 rounded-[2rem] border border-white/5 text-center">
                                  <div className="w-16 h-16 bg-green-600/20 rounded-2xl flex items-center justify-center text-green-500 mx-auto mb-4">
                                    <Activity size={32} />
                                  </div>
                                  <h3 className="text-xl font-black text-white mb-2">기록된 경기가 없습니다</h3>
                                  <p className="text-gray-500 text-sm">경기가 진행되면 결과가 여기에 실시간으로 업데이트됩니다.</p>
                                </div>
                              );
                            }

                            const activeDate = selectedResultsDate || sortedDates[0];

                            return (
                              <div className="space-y-8">
                                {/* Date Tabs */}
                                <div className="flex items-center gap-2 overflow-x-auto pb-2 custom-scrollbar">
                                  {sortedDates.map(date => (
                                    <button
                                      key={date}
                                      onClick={() => setSelectedResultsDate(date)}
                                      className={`px-4 py-2 rounded-xl font-black text-sm whitespace-nowrap transition-all border ${
                                        activeDate === date 
                                          ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-600/20' 
                                          : 'bg-white/5 border-white/5 text-gray-500 hover:text-white hover:bg-white/10'
                                      }`}
                                    >
                                      {date}
                                    </button>
                                  ))}
                                </div>

                                {/* Matches for Selected Date */}
                                <div className="grid grid-cols-1 gap-3">
                                  {(matchesByDate[activeDate] || []).sort((a, b) => b.time.localeCompare(a.time)).map(match => (
                                    <div key={match.id} className="bg-white/2 p-6 rounded-3xl border border-white/5 flex items-center justify-between group hover:bg-white/5 transition-all">
                                      <div className="flex items-center gap-6 flex-1">
                                        <div className="text-right flex-1">
                                          <span className="text-white font-black text-lg">{match.homeTeamName}</span>
                                        </div>
                                        <div className="flex items-center gap-3 px-6 py-2 bg-white/5 rounded-2xl border border-white/5">
                                          <span className={`text-2xl font-black ${(match.result?.homeScore || 0) > (match.result?.awayScore || 0) ? 'text-orange-500' : 'text-gray-500'}`}>
                                            {match.result?.homeScore}
                                          </span>
                                          <span className="text-gray-700 font-black text-lg">:</span>
                                          <span className={`text-2xl font-black ${(match.result?.awayScore || 0) > (match.result?.homeScore || 0) ? 'text-blue-500' : 'text-gray-500'}`}>
                                            {match.result?.awayScore}
                                          </span>
                                        </div>
                                        <div className="text-left flex-1">
                                          <span className="text-white font-black text-lg">{match.awayTeamName}</span>
                                        </div>
                                      </div>
                                      <div className="ml-8 pl-8 border-l border-white/5 flex items-center gap-4">
                                        <div className="text-right">
                                          <p className="text-[10px] font-black text-gray-500 mb-1">{match.date}</p>
                                          <p className="text-white font-black text-sm">{match.time}</p>
                                          <p className="text-[10px] text-green-500 font-bold uppercase">Completed</p>
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                          })()}
                        </div>
                      )}
                      {/* Join Requests for League Owner */}
                      {(isAdmin || league.ownerId === user?.uid) && (league.joinRequests?.length || 0) > 0 && (
                        <div className="p-6 border-t border-white/5 bg-orange-500/5">
                          <div className="flex items-center justify-between mb-4">
                            <div>
                              <h3 className="text-lg font-black text-white flex items-center gap-2">
                                <Users className="text-orange-500" size={18} />
                                참가 신청 현황
                              </h3>
                              <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mt-1">이 리그에 참가를 신청한 팀들입니다.</p>
                            </div>
                            <span className="px-3 py-1 bg-orange-500 text-white text-[10px] font-black rounded-full">
                              {league.joinRequests?.length}건 대기 중
                            </span>
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {league.joinRequests?.map(teamId => {
                              const requestData = league.joinRequestsData?.[teamId];
                              const team = allTeams.find(t => t.id === teamId);
                              return (
                                <div key={teamId} className="p-6 bg-white/5 rounded-3xl border border-white/10 space-y-4">
                                  <div className="flex items-center justify-between">
                                    <div>
                                      <p className="text-white font-black text-lg">{requestData?.teamName || team?.name || '알 수 없는 팀'}</p>
                                      <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">
                                        {requestData?.requestedAt ? new Date(requestData.requestedAt).toLocaleDateString() : ''} 신청
                                      </p>
                                    </div>
                                    <div className="flex gap-2">
                                      <button 
                                        onClick={() => handleApproveTeamJoin(league.id, teamId, true)}
                                        className="px-4 py-2 bg-green-600 text-white text-[10px] font-black rounded-xl hover:bg-green-500 transition-all"
                                      >
                                        승인
                                      </button>
                                      <button 
                                        onClick={() => handleApproveTeamJoin(league.id, teamId, false)}
                                        className="px-4 py-2 bg-red-600 text-white text-[10px] font-black rounded-xl hover:bg-red-500 transition-all"
                                      >
                                        거절
                                      </button>
                                    </div>
                                  </div>
                                  {requestData && (
                                    <div className="pt-4 border-t border-white/5">
                                      <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">신청 선수 명단</p>
                                      <div className="flex flex-wrap gap-2">
                                        {requestData.playerNames.map((name, i) => (
                                          <span key={i} className="px-3 py-1 bg-white/5 text-white text-[10px] font-bold rounded-full border border-white/5">
                                            {name}
                                          </span>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                );
              })()}
                </motion.div>
              ) : null;
              case 'league-match-record': return recordingLeagueMatch ? (
                <motion.div 
                  key="league-match-record"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="p-2 md:p-4 flex flex-col max-w-[1600px] mx-auto w-full gap-4 h-full"
                >
                  {(() => {
                    const homeScore = leagueMatchRecords.filter(r => 
                      (r.teamId === recordingLeagueMatch.homeTeamId && r.setNumber === recordingLeagueSet && STAT_CATEGORIES.find(cat => cat.key === Object.entries(r).find(([k, v]) => v === 1 && !['id', 'leagueMatchId', 'teamId', 'playerId', 'playerName', 'setNumber'].includes(k))?.[0])?.isPoint) ||
                      (r.teamId === recordingLeagueMatch.awayTeamId && r.setNumber === recordingLeagueSet && STAT_CATEGORIES.find(cat => cat.key === Object.entries(r).find(([k, v]) => v === 1 && !['id', 'leagueMatchId', 'teamId', 'playerId', 'playerName', 'setNumber'].includes(k))?.[0])?.isError)
                    ).length;
                    const awayScore = leagueMatchRecords.filter(r => 
                      (r.teamId === recordingLeagueMatch.awayTeamId && r.setNumber === recordingLeagueSet && STAT_CATEGORIES.find(cat => cat.key === Object.entries(r).find(([k, v]) => v === 1 && !['id', 'leagueMatchId', 'teamId', 'playerId', 'playerName', 'setNumber'].includes(k))?.[0])?.isPoint) ||
                      (r.teamId === recordingLeagueMatch.homeTeamId && r.setNumber === recordingLeagueSet && STAT_CATEGORIES.find(cat => cat.key === Object.entries(r).find(([k, v]) => v === 1 && !['id', 'leagueMatchId', 'teamId', 'playerId', 'playerName', 'setNumber'].includes(k))?.[0])?.isError)
                    ).length;
                    
                    // Calculate set score
                    const setScores = [1, 2, 3, 4, 5].map(setNum => {
                      const h = leagueMatchRecords.filter(r => 
                        (r.teamId === recordingLeagueMatch.homeTeamId && r.setNumber === setNum && STAT_CATEGORIES.find(cat => cat.key === Object.entries(r).find(([k, v]) => v === 1 && !['id', 'leagueMatchId', 'teamId', 'playerId', 'playerName', 'setNumber'].includes(k))?.[0])?.isPoint) ||
                        (r.teamId === recordingLeagueMatch.awayTeamId && r.setNumber === setNum && STAT_CATEGORIES.find(cat => cat.key === Object.entries(r).find(([k, v]) => v === 1 && !['id', 'leagueMatchId', 'teamId', 'playerId', 'playerName', 'setNumber'].includes(k))?.[0])?.isError)
                      ).length;
                      const a = leagueMatchRecords.filter(r => 
                        (r.teamId === recordingLeagueMatch.awayTeamId && r.setNumber === setNum && STAT_CATEGORIES.find(cat => cat.key === Object.entries(r).find(([k, v]) => v === 1 && !['id', 'leagueMatchId', 'teamId', 'playerId', 'playerName', 'setNumber'].includes(k))?.[0])?.isPoint) ||
                        (r.teamId === recordingLeagueMatch.homeTeamId && r.setNumber === setNum && STAT_CATEGORIES.find(cat => cat.key === Object.entries(r).find(([k, v]) => v === 1 && !['id', 'leagueMatchId', 'teamId', 'playerId', 'playerName', 'setNumber'].includes(k))?.[0])?.isError)
                      ).length;
                      return { h, a };
                    });
                    
                    const homeSetsWon = setScores.filter((s, idx) => idx + 1 < recordingLeagueSet && s.h > s.a).length;
                    const awaySetsWon = setScores.filter((s, idx) => idx + 1 < recordingLeagueSet && s.a > s.h).length;

                    return (
                      <>
                  {/* Header */}
                  <header className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => {
                      if (recordingLeagueMatch) {
                        setSelectedScheduleDate(recordingLeagueMatch.date);
                      }
                      setView('league-detail');
                      setLeagueDetailTab('schedule');
                    }}
                    className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center text-gray-400 hover:text-white transition-all border border-white/5"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <div>
                    <h1 className="text-xl font-black text-white tracking-tighter leading-none">경기 기록</h1>
                    <p className="text-[9px] font-bold text-gray-500 uppercase tracking-widest mt-1">
                      {recordingLeagueMatch.homeTeamName} VS {recordingLeagueMatch.awayTeamName}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center gap-2 bg-[#1A1C1E] p-1.5 rounded-xl border border-white/5">
                  {[1, 2, 3, 4, 5].map(set => (
                    <button
                      key={set}
                      onClick={() => {
                        setRecordingLeagueSet(set);
                        // Standard volleyball: switch sides every set
                        setIsLeagueSidesSwapped(set % 2 === 0);
                      }}
                      className={`px-3 py-1.5 rounded-lg font-black text-[10px] transition-all ${
                        recordingLeagueSet === set 
                          ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' 
                          : 'text-gray-500 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      {set}세트
                    </button>
                  ))}
                  <div className="w-px h-4 bg-white/10 mx-1" />
                  <button
                    onClick={() => setIsLeagueSidesSwapped(!isLeagueSidesSwapped)}
                    className={`px-3 py-1.5 rounded-lg font-black text-[10px] transition-all border flex items-center gap-2 ${
                      isLeagueSidesSwapped 
                        ? 'bg-orange-600/20 border-orange-500/30 text-orange-500' 
                        : 'bg-white/5 border-white/5 text-gray-400 hover:text-white'
                    }`}
                  >
                    <RotateCcw size={12} />
                    코트 변경
                  </button>
                </div>
              </header>

              {/* Recording Area */}
              <div className="lg:grid lg:grid-cols-[1fr_450px] gap-4 flex-1 overflow-hidden">
                {/* Combined Court View */}
                <div className="flex flex-col gap-4">
                  <div className="bg-[#1A1C1E] p-3 md:p-4 rounded-[2rem] border border-white/5 shadow-2xl relative">
                    {/* Scoreboard Overlay */}
                    <div className="absolute top-6 left-1/2 -translate-x-1/2 z-[40] flex items-center gap-4 md:gap-6 pointer-events-none">
                      <div className={`flex items-center gap-4 ${isLeagueSidesSwapped ? 'order-3' : 'order-1'}`}>
                        <span className="text-sm font-black text-white uppercase tracking-widest">{recordingLeagueMatch.homeTeamName}</span>
                      </div>
                      
                      <div className="order-2 flex items-center gap-4 bg-black/60 backdrop-blur-xl px-8 py-4 rounded-[2.5rem] border border-white/10 shadow-2xl">
                        <div className="flex items-center gap-4">
                          <span className="text-4xl md:text-5xl font-black text-orange-500 tabular-nums leading-none">
                            {isLeagueSidesSwapped ? awayScore : homeScore}
                          </span>
                          <span className="text-xl font-black text-white/20">:</span>
                          <span className="text-4xl md:text-5xl font-black text-blue-500 tabular-nums leading-none">
                            {isLeagueSidesSwapped ? homeScore : awayScore}
                          </span>
                        </div>
                      </div>

                      <div className={`flex items-center gap-6 ${isLeagueSidesSwapped ? 'order-1' : 'order-3'}`}>
                        <span className="text-sm font-black text-white uppercase tracking-widest">{recordingLeagueMatch.awayTeamName}</span>
                        <div className="flex items-center justify-center w-10 h-10 bg-white/5 rounded-xl border border-white/10">
                          <span className="text-xl font-black text-white">
                            {isLeagueSidesSwapped ? homeSetsWon : awaySetsWon}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div 
                      ref={leagueCourtRef}
                      className="relative aspect-[2/1] bg-orange-500 rounded-[1.5rem] border-4 border-white/20 overflow-hidden shadow-2xl"
                    >
                      {/* Half Court Constraints */}
                      <div ref={homeCourtRef} className={`absolute top-0 bottom-0 ${isLeagueSidesSwapped ? 'right-0' : 'left-0'} w-1/2 pointer-events-none`} />
                      <div ref={awayCourtRef} className={`absolute top-0 bottom-0 ${isLeagueSidesSwapped ? 'left-0' : 'right-0'} w-1/2 pointer-events-none`} />

                      {/* Net Line */}
                      <div className="absolute top-0 bottom-0 left-1/2 w-1.5 bg-white/40 -translate-x-1/2 z-20 shadow-[0_0_15px_rgba(255,255,255,0.3)] flex flex-col justify-around overflow-hidden">
                        {Array.from({ length: 20 }).map((_, i) => (
                          <div key={i} className="w-full h-px bg-white/20" />
                        ))}
                      </div>
                      
                      {/* Attack Lines */}
                      <div className="absolute top-0 bottom-0 left-[33.33%] w-0.5 bg-white/20 -translate-x-1/2 z-10" />
                      <div className="absolute top-0 bottom-0 left-[66.66%] w-0.5 bg-white/20 -translate-x-1/2 z-10" />

                      {/* Court Markings */}
                      <div className="absolute top-0 bottom-0 left-0 right-0 border-2 border-white/10 pointer-events-none" />

                      {/* Team Names Background */}
                      <div className={`absolute top-4 ${isLeagueSidesSwapped ? 'right-6 text-right' : 'left-6 text-left'} text-white/30 font-black text-2xl pointer-events-none select-none uppercase tracking-widest`}>
                        {recordingLeagueMatch.homeTeamName}
                      </div>
                      <div className={`absolute top-4 ${isLeagueSidesSwapped ? 'left-6 text-left' : 'right-6 text-right'} text-white/30 font-black text-2xl pointer-events-none select-none uppercase tracking-widest`}>
                        {recordingLeagueMatch.awayTeamName}
                      </div>

                      {/* Home Side Players */}
                      {homeRoster.slice(0, 6).map((player, idx) => {
                        const defaultPositions = isLeagueSidesSwapped ? [
                          { x: 85, y: 25 }, { x: 70, y: 25 }, { x: 55, y: 25 },
                          { x: 85, y: 75 }, { x: 70, y: 75 }, { x: 55, y: 75 }
                        ] : [
                          { x: 15, y: 25 }, { x: 30, y: 25 }, { x: 45, y: 25 },
                          { x: 15, y: 75 }, { x: 30, y: 75 }, { x: 45, y: 75 }
                        ];
                        const pos = leaguePlayerPositions[player.id] || defaultPositions[idx];
                        const isActive = activeHomePlayerId === player.id;
                        return (
                            <motion.div
                              drag
                              dragMomentum={false}
                              dragElastic={0}
                              onDragEnd={(e, info) => {
                                if (!leagueCourtRef.current) return;
                                const rect = leagueCourtRef.current.getBoundingClientRect();
                                if (rect.width === 0 || rect.height === 0) return;

                                // Account for border-4 (4px on each side)
                                const border = 4;
                                const x = ((info.point.x - (rect.left + border)) / (rect.width - border * 2)) * 100;
                                const y = ((info.point.y - (rect.top + border)) / (rect.height - border * 2)) * 100;
                                
                                if (isNaN(x) || isNaN(y)) return;

                                const minX = isLeagueSidesSwapped ? 52 : 2;
                                const maxX = isLeagueSidesSwapped ? 98 : 48;
                                
                                setLeaguePlayerPositions(prev => ({
                                  ...prev,
                                  [player.id]: { x: Math.max(minX, Math.min(maxX, x)), y: Math.max(2, Math.min(98, y)) }
                                }));
                              }}
                              style={{
                                position: 'absolute',
                                left: `${pos.x}%`,
                                top: `${pos.y}%`,
                                zIndex: isActive ? 100 : 25,
                              }}
                              animate={{ x: "-50%", y: "-50%" }}
                              transition={{ duration: 0 }}
                              className="touch-none league-player-node"
                            >
                              <button
                                onClick={() => {
                                  setActiveHomePlayerId(player.id);
                                  setActiveAwayPlayerId(null);
                                  setLeagueRecordingSide('home');
                                }}
                                className={`w-12 h-12 md:w-12 md:h-12 rounded-full flex flex-col items-center justify-center transition-all border-2 shadow-xl ${
                                  isActive 
                                    ? 'bg-orange-600 text-white border-white scale-110 shadow-[0_0_20px_rgba(251,146,60,0.4)]' 
                                    : 'bg-orange-950/40 border-orange-500/30 text-orange-200 hover:bg-orange-900/60'
                                }`}
                              >
                                <span className="font-black text-[10px] md:text-xs leading-none">{player.number || idx + 1}</span>
                                <span className="text-[7px] md:text-[8px] font-bold opacity-70 truncate w-full px-1 text-center">{player.name}</span>
                              </button>
                            </motion.div>
                        );
                      })}

                      {/* Away Side Players */}
                      {awayRoster.slice(0, 6).map((player, idx) => {
                        const defaultPositions = isLeagueSidesSwapped ? [
                          { x: 15, y: 25 }, { x: 30, y: 25 }, { x: 45, y: 25 },
                          { x: 15, y: 75 }, { x: 30, y: 75 }, { x: 45, y: 75 }
                        ] : [
                          { x: 55, y: 25 }, { x: 70, y: 25 }, { x: 85, y: 25 },
                          { x: 55, y: 75 }, { x: 70, y: 75 }, { x: 85, y: 75 }
                        ];
                        const pos = leaguePlayerPositions[player.id] || defaultPositions[idx];
                        const isActive = activeAwayPlayerId === player.id;
                        return (
                            <motion.div
                              drag
                              dragMomentum={false}
                              dragElastic={0}
                              onDragEnd={(e, info) => {
                                if (!leagueCourtRef.current) return;
                                const rect = leagueCourtRef.current.getBoundingClientRect();
                                if (rect.width === 0 || rect.height === 0) return;

                                // Account for border-4 (4px on each side)
                                const border = 4;
                                const x = ((info.point.x - (rect.left + border)) / (rect.width - border * 2)) * 100;
                                const y = ((info.point.y - (rect.top + border)) / (rect.height - border * 2)) * 100;
                                
                                if (isNaN(x) || isNaN(y)) return;

                                const minX = isLeagueSidesSwapped ? 2 : 52;
                                const maxX = isLeagueSidesSwapped ? 48 : 98;
                                
                                setLeaguePlayerPositions(prev => ({
                                  ...prev,
                                  [player.id]: { x: Math.max(minX, Math.min(maxX, x)), y: Math.max(2, Math.min(98, y)) }
                                }));
                              }}
                              style={{
                                position: 'absolute',
                                left: `${pos.x}%`,
                                top: `${pos.y}%`,
                                zIndex: isActive ? 100 : 25,
                              }}
                              animate={{ x: "-50%", y: "-50%" }}
                              transition={{ duration: 0 }}
                              className="touch-none league-player-node"
                            >
                              <button
                                onClick={() => {
                                  setActiveAwayPlayerId(player.id);
                                  setActiveHomePlayerId(null);
                                  setLeagueRecordingSide('away');
                                }}
                                className={`w-12 h-12 md:w-12 md:h-12 rounded-full flex flex-col items-center justify-center transition-all border-2 shadow-xl ${
                                  isActive 
                                    ? 'bg-blue-600 text-white border-white scale-110 shadow-[0_0_20px_rgba(59,130,246,0.4)]' 
                                    : 'bg-blue-950/40 border-blue-500/30 text-blue-200 hover:bg-blue-900/60'
                                }`}
                              >
                                <span className="font-black text-[10px] md:text-xs leading-none">{player.number || idx + 1}</span>
                                <span className="text-[7px] md:text-[8px] font-bold opacity-70 truncate w-full px-1 text-center">{player.name}</span>
                              </button>
                            </motion.div>
                        );
                      })}

                      <div className={`absolute bottom-2 ${isLeagueSidesSwapped ? 'right-4 text-right' : 'left-4 text-left'} text-white/5 font-black text-4xl pointer-events-none select-none`}>HOME</div>
                      <div className={`absolute bottom-2 ${isLeagueSidesSwapped ? 'left-4 text-left' : 'right-4 text-right'} text-white/5 font-black text-4xl pointer-events-none select-none`}>AWAY</div>
                    </div>
                  </div>

                  {/* Recent Records (Compact) */}
                  <div className="bg-[#1A1C1E] p-4 rounded-2xl border border-white/5 flex-1 overflow-y-auto max-h-[200px]">
                    <h3 className="text-[9px] font-black text-gray-500 uppercase tracking-widest mb-3">최근 기록</h3>
                    <div className="flex flex-wrap gap-2">
                      {leagueMatchRecords
                        .filter(r => r.setNumber === recordingLeagueSet)
                        .sort((a, b) => b.id.localeCompare(a.id))
                        .slice(0, 12)
                        .map(record => (
                          <div key={record.id} className="flex items-center gap-2 px-3 py-1.5 bg-white/5 rounded-lg border border-white/5">
                            <span className={`w-1.5 h-1.5 rounded-full ${record.teamId === recordingLeagueMatch.homeTeamId ? 'bg-orange-500' : 'bg-blue-500'}`} />
                            <span className="text-white font-black text-[10px]">{record.playerName}</span>
                            <span className="text-gray-500 text-[9px] font-bold">
                              {STAT_CATEGORIES.find(cat => cat.key === Object.entries(record).find(([k, v]) => v === 1 && !['id', 'leagueMatchId', 'teamId', 'playerId', 'playerName', 'setNumber'].includes(k))?.[0])?.label || '기록'}
                            </span>
                            <button onClick={() => handleDeleteLeagueRecord(record.id)} className="text-gray-600 hover:text-red-500 transition-colors">
                              <Trash2 size={12} />
                            </button>
                          </div>
                        ))}
                      {leagueMatchRecords.filter(r => r.setNumber === recordingLeagueSet).length === 0 && (
                        <p className="text-gray-600 text-[10px] font-bold">기록 없음</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Controls for Active Player */}
                <div className="flex flex-col gap-4 overflow-y-auto pr-1 custom-scrollbar">
                  {(() => {
                    const activePlayerId = activeHomePlayerId || activeAwayPlayerId;
                    const activeTeamId = activeHomePlayerId ? recordingLeagueMatch.homeTeamId : recordingLeagueMatch.awayTeamId;
                    const activeTeamName = activeHomePlayerId ? recordingLeagueMatch.homeTeamName : recordingLeagueMatch.awayTeamName;
                    const activePlayer = activeHomePlayerId 
                      ? homeRoster.find(p => p.id === activeHomePlayerId) 
                      : awayRoster.find(p => p.id === activeAwayPlayerId);
                    
                    return (
                      <div className="bg-[#1A1C1E] p-5 rounded-[2rem] border border-white/5 space-y-5">
                        {/* Fallback for empty rosters */}
                        {isAdmin && (homeRoster.length === 0 || awayRoster.length === 0) && (
                          <div className="flex flex-col gap-2">
                            {homeRoster.length === 0 && (
                              <button 
                                onClick={() => handleImportTeamRoster(recordingLeagueMatch.homeTeamId)}
                                className="w-full py-2 bg-orange-600/10 border border-orange-500/20 text-orange-500 rounded-xl font-black text-[10px] hover:bg-orange-600/20 transition-all"
                              >
                                {recordingLeagueMatch.homeTeamName} 명단 불러오기
                              </button>
                            )}
                            {awayRoster.length === 0 && (
                              <button 
                                onClick={() => handleImportTeamRoster(recordingLeagueMatch.awayTeamId)}
                                className="w-full py-2 bg-blue-600/10 border border-blue-500/20 text-blue-500 rounded-xl font-black text-[10px] hover:bg-blue-600/20 transition-all"
                              >
                                {recordingLeagueMatch.awayTeamName} 명단 불러오기
                              </button>
                            )}
                          </div>
                        )}

                        {/* Active Player Info & Global Actions */}
                        <div className="flex flex-col gap-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className={`w-2 h-6 rounded-full ${activeHomePlayerId ? 'bg-orange-500' : activeAwayPlayerId ? 'bg-blue-500' : 'bg-gray-700'}`} />
                              <div>
                                <h2 className="text-lg font-black text-white tracking-tight leading-none">
                                  {activePlayer ? activePlayer.name : '선수 선택'}
                                </h2>
                                <p className="text-[8px] font-bold text-gray-500 uppercase tracking-widest mt-1">
                                  {activePlayer ? activeTeamName : '코트의 선수를 클릭하세요'}
                                </p>
                              </div>
                            </div>
                            {activePlayer && (
                              <div className="px-3 py-1 bg-white/5 rounded-lg border border-white/5">
                                <span className="text-white font-black text-xs">#{activePlayer.number || '-'}</span>
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <button 
                              onClick={handleUndoLastLeagueRecord}
                              className="flex-1 py-2.5 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white rounded-xl font-black text-[10px] transition-all border border-white/5 flex items-center justify-center gap-2 uppercase tracking-widest"
                            >
                              <RotateCcw size={12} />
                              실행 취소
                            </button>
                            <button 
                              onClick={handleClearAllLeagueRecords}
                              className="px-4 py-2.5 bg-red-600/10 hover:bg-red-600/20 text-red-500 rounded-xl font-black text-[10px] transition-all border border-red-500/10 flex items-center justify-center gap-2 uppercase tracking-widest"
                            >
                              <Trash2 size={12} />
                              초기화
                            </button>
                          </div>
                        </div>

                        {/* Stat Tabs */}
                        <div className="flex p-1 bg-white/5 rounded-xl border border-white/5">
                          <button 
                            onClick={() => setLeagueStatTab('defense')}
                            className={`flex-1 py-2 rounded-lg font-black text-xs transition-all flex items-center justify-center gap-2 ${
                              leagueStatTab === 'defense' 
                                ? 'bg-green-600 text-white shadow-lg shadow-green-600/20' 
                                : 'text-gray-500 hover:text-white'
                            }`}
                          >
                            <ShieldCheck size={14} />
                            수비
                          </button>
                          <button 
                            onClick={() => setLeagueStatTab('attack')}
                            className={`flex-1 py-2 rounded-lg font-black text-xs transition-all flex items-center justify-center gap-2 ${
                              leagueStatTab === 'attack' 
                                ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' 
                                : 'text-gray-500 hover:text-white'
                            }`}
                          >
                            공격
                          </button>
                        </div>

                        {/* Match End Button */}
                        <button 
                          onClick={() => {
                            setMatchHomeScore(0);
                            setMatchAwayScore(0);
                            setIsLeagueMatchEndModalOpen(true);
                          }}
                          className="w-full py-4 bg-red-600 hover:bg-red-500 text-white rounded-2xl font-black text-sm transition-all shadow-lg shadow-red-600/20 flex items-center justify-center gap-2"
                        >
                          <Medal size={18} />
                          경기 종료 및 결과 저장
                        </button>

                        {/* Stat Controls */}
                        <div className="space-y-6">
                          {leagueStatTab === 'attack' ? (
                            <div className="space-y-6">
                              {/* Serve */}
                              <div className="space-y-3">
                                <h3 className="text-[8px] font-black text-blue-500 uppercase tracking-widest ml-1">서브</h3>
                                <div className="grid grid-cols-2 gap-2">
                                  {STAT_CATEGORIES.filter(cat => cat.group === 'serve').map(cat => (
                                    <ActionButton 
                                      key={cat.key}
                                      cat={cat}
                                      small={true}
                                      value={activePlayer ? leagueMatchRecords.filter(r => r.playerId === activePlayer.id && r.leagueMatchId === recordingLeagueMatch.id && r.setNumber === recordingLeagueSet && (r as any)[cat.key] === 1).length : 0}
                                      disabled={!activePlayer}
                                      onRecord={(delta) => {
                                        if (!activePlayer) return;
                                        if (delta === 1) handleRecordLeagueStat(activeTeamId, activePlayer.id, activePlayer.name, cat.key);
                                        else handleDecrementLeagueStat(activeTeamId, activePlayer.id, cat.key);
                                      }}
                                    />
                                  ))}
                                </div>
                              </div>
                              {/* Set */}
                              <div className="space-y-3">
                                <h3 className="text-[8px] font-black text-blue-500 uppercase tracking-widest ml-1">세트</h3>
                                <div className="grid grid-cols-2 gap-2">
                                  {STAT_CATEGORIES.filter(cat => cat.group === 'set').map(cat => (
                                    <ActionButton 
                                      key={cat.key}
                                      cat={cat}
                                      small={true}
                                      value={activePlayer ? leagueMatchRecords.filter(r => r.playerId === activePlayer.id && r.leagueMatchId === recordingLeagueMatch.id && r.setNumber === recordingLeagueSet && (r as any)[cat.key] === 1).length : 0}
                                      disabled={!activePlayer}
                                      onRecord={(delta) => {
                                        if (!activePlayer) return;
                                        if (delta === 1) handleRecordLeagueStat(activeTeamId, activePlayer.id, activePlayer.name, cat.key);
                                        else handleDecrementLeagueStat(activeTeamId, activePlayer.id, cat.key);
                                      }}
                                    />
                                  ))}
                                </div>
                              </div>
                              {/* Attack */}
                              <div className="space-y-3">
                                <h3 className="text-[8px] font-black text-blue-500 uppercase tracking-widest ml-1">공격</h3>
                                <div className="grid grid-cols-2 gap-2">
                                  {STAT_CATEGORIES.filter(cat => cat.group === 'attack').map(cat => (
                                    <ActionButton 
                                      key={cat.key}
                                      cat={cat}
                                      small={true}
                                      value={activePlayer ? leagueMatchRecords.filter(r => r.playerId === activePlayer.id && r.leagueMatchId === recordingLeagueMatch.id && r.setNumber === recordingLeagueSet && (r as any)[cat.key] === 1).length : 0}
                                      disabled={!activePlayer}
                                      onRecord={(delta) => {
                                        if (!activePlayer) return;
                                        if (delta === 1) handleRecordLeagueStat(activeTeamId, activePlayer.id, activePlayer.name, cat.key);
                                        else handleDecrementLeagueStat(activeTeamId, activePlayer.id, cat.key);
                                      }}
                                    />
                                  ))}
                                </div>
                              </div>
                              {/* Blocking */}
                              <div className="space-y-3">
                                <h3 className="text-[8px] font-black text-blue-500 uppercase tracking-widest ml-1">블로킹</h3>
                                <div className="grid grid-cols-2 gap-2">
                                  {STAT_CATEGORIES.filter(cat => cat.group === 'blocking').map(cat => (
                                    <ActionButton 
                                      key={cat.key}
                                      cat={cat}
                                      small={true}
                                      value={activePlayer ? leagueMatchRecords.filter(r => r.playerId === activePlayer.id && r.leagueMatchId === recordingLeagueMatch.id && r.setNumber === recordingLeagueSet && (r as any)[cat.key] === 1).length : 0}
                                      disabled={!activePlayer}
                                      onRecord={(delta) => {
                                        if (!activePlayer) return;
                                        if (delta === 1) handleRecordLeagueStat(activeTeamId, activePlayer.id, activePlayer.name, cat.key);
                                        else handleDecrementLeagueStat(activeTeamId, activePlayer.id, cat.key);
                                      }}
                                    />
                                  ))}
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-6">
                              {/* Dig */}
                              <div className="space-y-3">
                                <h3 className="text-[8px] font-black text-green-500 uppercase tracking-widest ml-1">디그</h3>
                                <div className="grid grid-cols-2 gap-2">
                                  {STAT_CATEGORIES.filter(cat => cat.group === 'dig').map(cat => (
                                    <ActionButton 
                                      key={cat.key}
                                      cat={cat}
                                      small={true}
                                      value={activePlayer ? leagueMatchRecords.filter(r => r.playerId === activePlayer.id && r.leagueMatchId === recordingLeagueMatch.id && r.setNumber === recordingLeagueSet && (r as any)[cat.key] === 1).length : 0}
                                      disabled={!activePlayer}
                                      onRecord={(delta) => {
                                        if (!activePlayer) return;
                                        if (delta === 1) handleRecordLeagueStat(activeTeamId, activePlayer.id, activePlayer.name, cat.key);
                                        else handleDecrementLeagueStat(activeTeamId, activePlayer.id, cat.key);
                                      }}
                                    />
                                  ))}
                                </div>
                              </div>
                              {/* Receive */}
                              <div className="space-y-3">
                                <h3 className="text-[8px] font-black text-green-500 uppercase tracking-widest ml-1">리시브</h3>
                                <div className="grid grid-cols-2 gap-2">
                                  {STAT_CATEGORIES.filter(cat => cat.group === 'receive').map(cat => (
                                    <ActionButton 
                                      key={cat.key}
                                      cat={cat}
                                      small={true}
                                      value={activePlayer ? leagueMatchRecords.filter(r => r.playerId === activePlayer.id && r.leagueMatchId === recordingLeagueMatch.id && r.setNumber === recordingLeagueSet && (r as any)[cat.key] === 1).length : 0}
                                      disabled={!activePlayer}
                                      onRecord={(delta) => {
                                        if (!activePlayer) return;
                                        if (delta === 1) handleRecordLeagueStat(activeTeamId, activePlayer.id, activePlayer.name, cat.key);
                                        else handleDecrementLeagueStat(activeTeamId, activePlayer.id, cat.key);
                                      }}
                                    />
                                  ))}
                                </div>
                              </div>
                              {/* Misc */}
                              <div className="space-y-3">
                                <h3 className="text-[8px] font-black text-green-500 uppercase tracking-widest ml-1">기타</h3>
                                <div className="grid grid-cols-2 gap-2">
                                  {STAT_CATEGORIES.filter(cat => cat.group === 'misc').map(cat => (
                                    <ActionButton 
                                      key={cat.key}
                                      cat={cat}
                                      small={true}
                                      value={activePlayer ? leagueMatchRecords.filter(r => r.playerId === activePlayer.id && r.leagueMatchId === recordingLeagueMatch.id && r.setNumber === recordingLeagueSet && (r as any)[cat.key] === 1).length : 0}
                                      disabled={!activePlayer}
                                      onRecord={(delta) => {
                                        if (!activePlayer) return;
                                        if (delta === 1) handleRecordLeagueStat(activeTeamId, activePlayer.id, activePlayer.name, cat.key);
                                        else handleDecrementLeagueStat(activeTeamId, activePlayer.id, cat.key);
                                      }}
                                    />
                                  ))}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* League Match End Modal */}
              <AnimatePresence>
                {isLeagueMatchEndModalOpen && recordingLeagueMatch && (
                  <motion.div 
                    className="fixed inset-0 z-[120] flex items-center justify-center p-6"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <div className="absolute inset-0 bg-black/90 backdrop-blur-md" onClick={() => !isSavingLeagueMatch && setIsLeagueMatchEndModalOpen(false)} />
                    <motion.div 
                      initial={{ scale: 0.9, y: 20, opacity: 0 }}
                      animate={{ scale: 1, y: 0, opacity: 1 }}
                      exit={{ scale: 0.9, y: 20, opacity: 0 }}
                      className="relative w-full max-w-md bg-[#1A1C1E] rounded-[3rem] p-8 border border-white/10 shadow-2xl overflow-hidden"
                    >
                      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-red-500 to-transparent opacity-50" />
                      
                      <div className="text-center space-y-6">
                        <div className="w-20 h-20 bg-red-500/10 rounded-3xl flex items-center justify-center mx-auto border border-red-500/20">
                          <Trophy size={40} className="text-red-500" />
                        </div>
                        
                        <div className="space-y-2">
                          <h2 className="text-3xl font-black text-white tracking-tighter">경기 종료</h2>
                          <p className="text-gray-500 font-bold text-sm uppercase tracking-widest">최종 스코어를 입력해주세요</p>
                        </div>
    
                        <div className="flex items-center justify-center gap-8 py-4">
                          <div className="flex flex-col items-center gap-4">
                            <span className="text-[10px] font-black text-orange-500 uppercase tracking-widest">{recordingLeagueMatch.homeTeamName}</span>
                            <input 
                              type="number" 
                              value={matchHomeScore}
                              onChange={(e) => setMatchHomeScore(parseInt(e.target.value) || 0)}
                              className="w-24 h-24 bg-white/5 border-2 border-white/10 rounded-[2rem] text-center text-4xl font-black text-white focus:outline-none focus:border-orange-500 transition-all"
                            />
                          </div>
                          <div className="text-4xl font-black text-white/20 mt-8">:</div>
                          <div className="flex flex-col items-center gap-4">
                            <span className="text-[10px] font-black text-blue-500 uppercase tracking-widest">{recordingLeagueMatch.awayTeamName}</span>
                            <input 
                              type="number" 
                              value={matchAwayScore}
                              onChange={(e) => setMatchAwayScore(parseInt(e.target.value) || 0)}
                              className="w-24 h-24 bg-white/5 border-2 border-white/10 rounded-[2rem] text-center text-4xl font-black text-white focus:outline-none focus:border-blue-500 transition-all"
                            />
                          </div>
                        </div>
    
                        <div className="flex flex-col gap-3 pt-4">
                          <button 
                            onClick={() => handleEndLeagueMatch(matchHomeScore, matchAwayScore)}
                            disabled={isSavingLeagueMatch}
                            className="w-full py-5 bg-red-600 hover:bg-red-500 text-white rounded-[1.5rem] font-black text-lg transition-all shadow-xl shadow-red-600/20 flex items-center justify-center gap-3"
                          >
                            {isSavingLeagueMatch ? (
                              <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                              <>
                                <Trophy size={20} />
                                경기 종료 및 저장
                              </>
                            )}
                          </button>
                          <button 
                            onClick={() => setIsLeagueMatchEndModalOpen(false)}
                            disabled={isSavingLeagueMatch}
                            className="w-full py-4 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white rounded-[1.5rem] font-bold text-sm transition-all"
                          >
                            취소
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
                      </>
                    );
                  })()}
                </motion.div>
              ) : null;
      case 'community': return (
                <motion.div 
                  key="community"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="p-4 md:p-6 flex flex-col max-w-6xl mx-auto w-full gap-4"
                >
              <header className="flex items-center justify-between mb-4">
                <h1 className="text-3xl md:text-4xl font-black text-white tracking-tighter">커뮤니티</h1>
                {(communityTab === 'free' || isAdmin) && (
                  <button 
                    onClick={() => setIsCreatePostModalOpen(true)}
                    className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-black text-sm transition-all flex items-center gap-2 shadow-lg shadow-blue-600/20"
                  >
                    <Plus size={18} />
                    글쓰기
                  </button>
                )}
              </header>

              {/* Tabs */}
              <div className="flex items-center gap-2 mb-6">
                <button 
                  onClick={() => setCommunityTab('notice')}
                  className={`px-6 py-3 rounded-2xl font-black text-sm transition-all flex items-center gap-2 border ${
                    communityTab === 'notice' 
                      ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-600/20' 
                      : 'bg-white/5 border-white/5 text-gray-500 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Bell size={18} />
                  공지사항
                </button>
                <button 
                  onClick={() => setCommunityTab('free')}
                  className={`px-6 py-3 rounded-2xl font-black text-sm transition-all flex items-center gap-2 border ${
                    communityTab === 'free' 
                      ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-600/20' 
                      : 'bg-white/5 border-white/5 text-gray-500 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Globe size={18} />
                  자유게시판
                </button>
              </div>

              {/* Post List */}
              <div className="space-y-4">
                {posts.length > 0 ? (
                  posts.map(post => (
                    <div 
                      key={post.id}
                      className="bg-[#1A1C1E] p-6 rounded-[2rem] border border-white/5 hover:border-white/10 transition-all group"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            {post.category === 'notice' && (
                              <span className="bg-red-500/10 text-red-500 text-[9px] font-black px-2 py-1 rounded-lg uppercase tracking-widest border border-red-500/20">NOTICE</span>
                            )}
                            <span className="text-gray-500 text-[10px] font-black uppercase tracking-widest">{post.authorName}</span>
                            <span className="text-gray-700 text-[10px] font-black">•</span>
                            <span className="text-gray-500 text-[10px] font-black uppercase tracking-widest">{new Date(post.createdAt).toLocaleDateString()}</span>
                          </div>
                          <h3 className="text-xl font-black text-white mb-3 group-hover:text-blue-400 transition-colors">{post.title}</h3>
                          <p className="text-gray-400 text-sm leading-relaxed whitespace-pre-wrap line-clamp-3">{post.content}</p>
                        </div>
                        {(isAdmin || post.authorId === user?.uid) && (
                          <button 
                            onClick={() => handleDeletePost(post.id)}
                            className="p-2 text-gray-600 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all"
                          >
                            <Trash2 size={18} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="bg-[#1A1C1E] p-16 rounded-[3rem] border border-white/5 text-center">
                    <div className="w-20 h-20 bg-white/5 rounded-3xl flex items-center justify-center text-gray-600 mx-auto mb-6">
                      <Globe size={40} />
                    </div>
                    <h3 className="text-2xl font-black text-white mb-2">게시글이 없습니다</h3>
                    <p className="text-gray-500">첫 번째 게시글을 작성해보세요!</p>
                  </div>
                )}
              </div>
                </motion.div>
              );
              case 'mypage': return (
                <motion.div 
                  key="mypage"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="p-4 md:p-6 flex flex-col max-w-6xl mx-auto w-full gap-4"
                >
              <header className="flex flex-col md:flex-row md:items-end justify-between gap-2 mb-4">
                <div>
                  <h1 className="text-3xl md:text-4xl font-black text-white tracking-tighter">마이페이지</h1>
                </div>
                <button 
                  onClick={async () => {
                    await auth.signOut();
                    toast.success('로그아웃되었습니다.');
                  }}
                  className="px-6 py-3 bg-white/5 hover:bg-red-500/10 text-gray-500 hover:text-red-500 rounded-2xl font-black text-sm transition-all flex items-center gap-2 border border-white/5"
                >
                  <LogOut size={18} />
                  로그아웃
                </button>
              </header>

              <div className="flex flex-col gap-8">
                {/* Top Section: Profile & Matching */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Profile Card */}
                  <div className="md:col-span-1 bg-[#1A1C1E] p-8 rounded-[2.5rem] border border-white/5 shadow-2xl relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/10 blur-3xl rounded-full -mr-16 -mt-16 group-hover:bg-blue-600/20 transition-all" />
                    <h2 className="text-xl font-black text-white flex items-center gap-3 mb-8">
                      <div className="w-10 h-10 bg-blue-600/20 rounded-xl flex items-center justify-center text-blue-500">
                        <User size={20} />
                      </div>
                      내 프로필
                    </h2>
                    <div className="space-y-4">
                      <div className="flex flex-col gap-2">
                        <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">이름</span>
                        <div className="relative">
                          <input 
                            type="text"
                            value={userName}
                            onChange={(e) => handleUpdateUserName(e.target.value)}
                            placeholder="이름을 입력하세요"
                            className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white font-bold focus:outline-none focus:border-blue-500/50 transition-all"
                          />
                          <Pencil size={18} className="absolute right-6 top-1/2 -translate-y-1/2 text-gray-600" />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Player Matching Card */}
                  <div className="md:col-span-2 bg-[#1A1C1E] p-8 rounded-[2.5rem] border border-white/5 shadow-2xl relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-orange-600/10 blur-3xl rounded-full -mr-16 -mt-16 group-hover:bg-orange-600/20 transition-all" />
                    <h2 className="text-xl font-black text-white flex items-center gap-3 mb-8">
                      <div className="w-10 h-10 bg-orange-600/20 rounded-xl flex items-center justify-center text-orange-500">
                        <Activity size={20} />
                      </div>
                      선수 매칭
                    </h2>
                    
                    {!currentTeamId ? (
                      <div className="text-center py-8">
                        <p className="text-gray-500 text-sm font-bold">팀을 먼저 선택해주세요.</p>
                      </div>
                    ) : linkedPlayers[currentTeamId] ? (
                      <div className="space-y-6">
                        <div className="p-6 bg-gradient-to-br from-blue-600/20 to-blue-900/20 border border-blue-500/30 rounded-[2rem]">
                          <p className="text-blue-400 font-black text-[10px] mb-3 uppercase tracking-widest">현재 매칭된 선수</p>
                          <div className="flex items-center gap-4">
                            <div className="w-14 h-14 bg-blue-600 rounded-full flex items-center justify-center text-white font-black text-2xl shadow-lg shadow-blue-600/40">
                              {players.find(p => p.id === linkedPlayers[currentTeamId])?.number || '?'}
                            </div>
                            <div>
                              <h3 className="text-white font-black text-2xl">
                                {players.find(p => p.id === linkedPlayers[currentTeamId])?.name || '알 수 없는 선수'}
                              </h3>
                              <p className="text-blue-500/70 text-xs font-bold uppercase tracking-widest">Active Player</p>
                            </div>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-3">
                          {(() => {
                            const myStat = calculatedStats.find(s => s.id === linkedPlayers[currentTeamId]);
                            if (!myStat) return null;
                            return (
                              <>
                                <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                                  <span className="text-[9px] font-black text-gray-500 uppercase tracking-widest block mb-1">총 득점</span>
                                  <span className="text-xl font-black text-blue-500">{myStat.totalPoints}</span>
                                </div>
                                <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                                  <span className="text-[9px] font-black text-gray-500 uppercase tracking-widest block mb-1">공격 성공</span>
                                  <span className="text-xl font-black text-white">{myStat.attackSuccessRate}%</span>
                                </div>
                              </>
                            );
                          })()}
                        </div>
                        
                        <button 
                          onClick={() => {
                            const myPlayerId = linkedPlayers[currentTeamId];
                            if (!myPlayerId) {
                              toast.error('먼저 선수 매칭을 완료해주세요.');
                              return;
                            }
                            setSelectedPlayerId(myPlayerId);
                            setView('playerDetail');
                          }}
                          className="w-full py-4 bg-white/5 hover:bg-white/10 text-white rounded-2xl font-black text-sm border border-white/10 transition-all flex items-center justify-center gap-2"
                        >
                          상세 기록 대시보드
                          <ChevronRight size={18} />
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {rawServerData?.linkRequests?.[user?.uid || ''] ? (
                          <div className="p-8 bg-orange-600/10 border border-orange-500/20 rounded-[2rem] text-center">
                            <div className="w-12 h-12 bg-orange-600/20 rounded-full flex items-center justify-center mx-auto mb-4 text-orange-500">
                              <RotateCcw size={24} className="animate-spin-slow" />
                            </div>
                            <p className="text-orange-500 font-black text-sm mb-2">승인 대기 중</p>
                            <p className="text-gray-400 text-xs font-bold leading-relaxed">
                              [{players.find(p => p.id === rawServerData.linkRequests[user!.uid])?.name}] 선수로<br/>매칭 신청을 보냈습니다.
                            </p>
                            <button 
                              onClick={async () => {
                                if (!currentTeamId || !user) return;
                                try {
                                  const newRequests = { ... (rawServerData.linkRequests || {}) };
                                  delete newRequests[user.uid];
                                  await safeUpdateDoc(doc(db, 'teams', currentTeamId), {
                                    linkRequests: newRequests
                                  });
                                  toast.success('매칭 신청을 취소했습니다.');
                                } catch (error) {
                                  toast.error('취소에 실패했습니다.');
                                }
                              }}
                              className="mt-6 text-[10px] font-black text-gray-500 hover:text-red-500 uppercase tracking-widest transition-colors"
                            >
                              신청 취소하기
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-4">
                            <p className="text-gray-400 text-xs font-bold leading-relaxed bg-white/5 p-4 rounded-2xl border border-white/5">
                              팀의 선수 명단 중 본인을 선택하여 매칭 신청을 하세요. 방장이 승인하면 자신의 기록을 모아볼 수 있습니다.
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-64 overflow-y-auto custom-scrollbar pr-2">
                              {players.map(player => {
                                const isAlreadyLinked = Object.values(linkedPlayers).includes(player.id);
                                return (
                                  <button 
                                    key={player.id}
                                    onClick={() => handleRequestPlayerLink(player.id)}
                                    disabled={isAlreadyLinked}
                                    className={`p-4 rounded-2xl border flex items-center justify-between group transition-all ${
                                      isAlreadyLinked 
                                        ? 'bg-white/2 border-white/5 opacity-50 cursor-not-allowed' 
                                        : 'bg-white/5 border-white/10 hover:border-blue-500/50 hover:bg-blue-600/5'
                                    }`}
                                  >
                                    <div className="flex items-center gap-3">
                                      <div className="w-8 h-8 bg-white/5 rounded-lg flex items-center justify-center text-gray-400 font-black text-sm group-hover:bg-blue-600 group-hover:text-white transition-all">
                                        {player.number}
                                      </div>
                                      <span className="text-white font-bold">{player.name}</span>
                                    </div>
                                    {isAlreadyLinked ? (
                                      <span className="text-[9px] font-black text-gray-600 uppercase tracking-widest">이미 매칭됨</span>
                                    ) : (
                                      <span className="text-[9px] font-black text-blue-500 opacity-0 group-hover:opacity-100 uppercase tracking-widest transition-all">매칭 신청</span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Middle Row: My Teams */}
                <div>
                  {/* My Teams Card */}
                  <div className="bg-[#1A1C1E] p-8 rounded-[2.5rem] border border-white/5 shadow-2xl relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-600/10 blur-3xl rounded-full -mr-16 -mt-16 group-hover:bg-indigo-600/20 transition-all" />
                    <div className="flex items-center justify-between mb-8">
                      <h2 className="text-xl font-black text-white flex items-center gap-3">
                        <div className="w-10 h-10 bg-indigo-600/20 rounded-xl flex items-center justify-center text-indigo-500">
                          <Users size={20} />
                        </div>
                        내 팀 목록
                      </h2>
                      <span className="bg-white/5 text-gray-500 text-[10px] font-black px-4 py-2 rounded-full border border-white/5 uppercase tracking-widest">
                        Total {userTeams.length}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                      {userTeams.length > 0 ? (
                        userTeams.map(team => (
                          <div 
                            key={team.id}
                            onClick={async () => {
                              if (team.status === 'pending') {
                                return toast.error('관리자 승인 대기 중인 팀입니다.');
                              }
                              if (currentTeamId === team.id) return;
                              clearTeamState();
                              setCurrentTeamId(team.id);
                              setTeamCode(team.code);
                              try {
                                await safeUpdateDoc(doc(db, 'users', user!.uid), {
                                  lastTeamId: team.id
                                });
                                toast.success(`${team.name} 팀으로 전환되었습니다.`);
                              } catch (error) {
                                // Error already logged by safeUpdateDoc
                              }
                            }}
                            className={`p-6 flex flex-col justify-between h-auto min-h-[180px] rounded-3xl border transition-all cursor-[${team.status === 'pending' ? 'not-allowed' : 'pointer'}] relative group/team ${
                              team.status === 'pending' 
                                ? 'bg-orange-500/5 border-orange-500/20 opacity-70' 
                                : currentTeamId === team.id 
                                  ? 'bg-blue-600/10 border-blue-500 shadow-lg shadow-blue-500/10' 
                                  : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20'
                            }`}
                          >
                            <div className="flex items-start justify-between mb-4">
                              <div className="min-w-0 pr-4">
                                <h3 className={`font-black text-xl truncate transition-colors ${team.status === 'pending' ? 'text-gray-400' : 'text-white group-hover/team:text-blue-400'}`}>
                                  {team.name}
                                </h3>
                                <div className="flex items-center gap-2 mt-2">
                                  <p className="text-gray-500 text-[10px] font-mono uppercase tracking-widest">CODE: {team.code}</p>
                                  {team.status === 'pending' && <span className="text-[8px] bg-orange-500/20 text-orange-400 px-1.5 py-0.5 rounded border border-orange-500/20 uppercase tracking-widest flex-shrink-0">대기중</span>}
                                </div>
                                {(team.gender || team.region) && (
                                  <p className="text-[9px] text-gray-500 font-bold mt-2 truncate w-full">
                                    {[
                                      team.gender === 'male' ? '남자' : team.gender === 'female' ? '여자' : team.gender === 'mixed' ? '혼성' : '',
                                      team.region ? `${team.region.province} ${team.region.cityDistrict}` : ''
                                    ].filter(Boolean).join(' / ')}
                                  </p>
                                )}
                              </div>
                              {currentTeamId === team.id && (
                                <div className="w-8 h-8 flex-shrink-0 bg-blue-600 rounded-full flex items-center justify-center text-white shadow-lg shadow-blue-600/40">
                                  <Check size={16} />
                                </div>
                              )}
                            </div>

                            <div className="flex items-center gap-3 mb-6">
                              {team.ownerId === user?.uid ? (
                                <span className="bg-yellow-500/10 text-yellow-500 text-[9px] font-black px-2 py-1 rounded-lg uppercase tracking-widest border border-yellow-500/20">방장</span>
                              ) : team.authorizedRecorders?.includes(user?.uid || '') ? (
                                <span className="bg-blue-600/10 text-blue-500 text-[9px] font-black px-2 py-1 rounded-lg uppercase tracking-widest border border-blue-600/20 flex items-center gap-1">
                                  <Pencil size={10} />
                                  기록 권한
                                </span>
                              ) : (
                                <span className="bg-gray-500/10 text-gray-500 text-[9px] font-black px-2 py-1 rounded-lg uppercase tracking-widest border border-white/5">멤버</span>
                              )}
                            </div>

                            <div className="flex items-center justify-between pt-4 border-t border-white/5">
                              <div className="flex items-center -space-x-2">
                                {Object.values(team.memberNames || {}).slice(0, 3).map((name: any, idx) => (
                                  <div key={idx} className="w-7 h-7 rounded-full bg-gradient-to-br from-gray-700 to-gray-800 border-2 border-[#1A1C1E] flex items-center justify-center text-[10px] font-black text-white uppercase">
                                    {name.charAt(0)}
                                  </div>
                                ))}
                                {(team.members?.length || 0) > 3 && (
                                  <div className="w-7 h-7 rounded-full bg-white/5 border-2 border-[#1A1C1E] flex items-center justify-center text-[8px] font-black text-gray-500">
                                    +{team.members.length - 3}
                                  </div>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    navigator.clipboard.writeText(team.code);
                                    toast.success('초대 코드가 복사되었습니다.');
                                  }}
                                  className="p-2 hover:bg-white/10 rounded-xl transition-all text-gray-500 hover:text-white"
                                >
                                  <Copy size={16} />
                                </button>
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setTeamToManage(team);
                                    setIsDeleteTeamModalOpen(true);
                                  }}
                                  className="p-2 hover:bg-red-500/20 rounded-xl transition-all text-gray-500 hover:text-red-500"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="col-span-full py-16 text-center border-2 border-dashed border-white/5 rounded-[2.5rem] bg-white/2">
                          <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mx-auto mb-4 text-gray-600">
                            <Users size={32} />
                          </div>
                          <p className="text-gray-500 font-bold">소속된 팀이 없습니다.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Team Actions Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Create Team Card */}
                    <div className="bg-[#1A1C1E] p-8 rounded-[2.5rem] border border-white/5 shadow-2xl relative overflow-hidden group">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-green-600/10 blur-3xl rounded-full -mr-16 -mt-16 group-hover:bg-green-600/20 transition-all" />
                      <h3 className="text-xl font-black text-white flex items-center gap-3 mb-8">
                        <div className="w-10 h-10 bg-green-600/20 rounded-xl flex items-center justify-center text-green-500">
                          <Plus size={20} />
                        </div>
                        새 팀 만들기
                      </h3>
                      <div className="space-y-4">
                        <div className="relative">
                          <input 
                            type="text" 
                            placeholder="팀 이름을 입력하세요" 
                            id="mypageNewTeamName"
                            className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white font-bold focus:outline-none focus:border-green-500/50 transition-all"
                          />
                        </div>
                        <div className="relative">
                          <select 
                            value={newTeamGender} 
                            onChange={(e) => setNewTeamGender(e.target.value)}
                            className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white font-bold focus:outline-none focus:border-green-500/50 transition-all appearance-none"
                          >
                            <option value="male" className="bg-[#1A1C1E]">남자</option>
                            <option value="female" className="bg-[#1A1C1E]">여자</option>
                            <option value="mixed" className="bg-[#1A1C1E]">혼성</option>
                          </select>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <select 
                            value={newTeamProvince} 
                            onChange={(e) => setNewTeamProvince(e.target.value)}
                            className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white font-bold focus:outline-none focus:border-green-500/50 transition-all appearance-none"
                          >
                             <option value="" disabled className="bg-[#1A1C1E]">시/도 선택</option>
                             {PROVINCES.map(p => <option key={p} value={p} className="bg-[#1A1C1E]">{p}</option>)}
                          </select>
                          <input 
                            type="text" 
                            value={newTeamCity}
                            onChange={(e) => setNewTeamCity(e.target.value)}
                            placeholder="시/군/구" 
                            className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white font-bold focus:outline-none focus:border-green-500/50 transition-all"
                          />
                        </div>
                        <button 
                          onClick={async () => {
                            const nameInput = document.getElementById('mypageNewTeamName') as HTMLInputElement;
                            if (!nameInput.value.trim()) return toast.error('팀 이름을 입력해주세요.');
                            if (!newTeamProvince || !newTeamCity.trim()) return toast.error('지역(시/도, 시/군/구)을 모두 입력해주세요.');
                            
                            let code = '';
                            let isUnique = false;
                            let attempts = 0;
                            const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
                            
                            while (!isUnique && attempts < 10) {
                              code = '';
                              for (let i = 0; i < 6; i++) {
                                code += chars.charAt(Math.floor(Math.random() * chars.length));
                              }
                              const teamSnap = await getDocFromServer(doc(db, 'teams', code));
                              if (!teamSnap.exists()) isUnique = true;
                              attempts++;
                            }

                            try {
                              await safeSetDoc(doc(db, 'teams', code), {
                                name: nameInput.value.trim(),
                                code,
                                ownerId: user!.uid,
                                members: [user!.uid],
                                memberEmails: { [user!.uid]: user!.email || '' },
                                memberNames: { [user!.uid]: user!.email?.split('@')[0] || '새 멤버' },
                                authorizedRecorders: [],
                                gender: newTeamGender,
                                region: {
                                  province: newTeamProvince,
                                  cityDistrict: newTeamCity.trim()
                                },
                                status: 'pending',
                                createdAt: new Date().toISOString()
                              });
                              
                              const userDoc = await getDoc(doc(db, 'users', user!.uid));
                              const userData = userDoc.data();
                              const teamIds = userData?.teamIds || [];
                              
                              await safeUpdateDoc(doc(db, 'users', user!.uid), {
                                teamIds: [...new Set([...teamIds, code])]
                              });
                              
                              nameInput.value = '';
                              setNewTeamProvince('');
                              setNewTeamCity('');
                              toast.success('새 팀 생성을 신청했습니다. 관리자 승인 후 활성화됩니다.');
                            } catch (error) {
                              toast.error('팀 생성 신청에 실패했습니다.');
                            }
                          }}
                          className="w-full bg-green-600 text-white py-4 rounded-2xl font-black shadow-lg shadow-green-600/20 hover:bg-green-500 hover:shadow-green-500/30 transition-all flex items-center justify-center gap-2"
                        >
                          팀 생성 신청
                          <ArrowRight size={18} />
                        </button>
                      </div>
                    </div>

                    {/* Join Team Card */}
                    <div className="bg-[#1A1C1E] p-8 rounded-[2.5rem] border border-white/5 shadow-2xl relative overflow-hidden group">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-purple-600/10 blur-3xl rounded-full -mr-16 -mt-16 group-hover:bg-purple-600/20 transition-all" />
                      <h3 className="text-xl font-black text-white flex items-center gap-3 mb-8">
                        <div className="w-10 h-10 bg-purple-600/20 rounded-xl flex items-center justify-center text-purple-500">
                          <LogIn size={20} />
                        </div>
                        초대 코드로 참여
                      </h3>
                      <div className="space-y-4">
                        <div className="relative">
                          <input 
                            type="text" 
                            placeholder="6자리 초대 코드" 
                            id="mypageJoinTeamCode"
                            maxLength={6}
                            className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white font-bold focus:outline-none focus:border-purple-500/50 transition-all uppercase"
                          />
                        </div>
                        <button 
                          onClick={async () => {
                            const codeInput = document.getElementById('mypageJoinTeamCode') as HTMLInputElement;
                            const rawCode = codeInput.value.trim();
                            const code = rawCode.toUpperCase();
                            
                            if (code.length !== 6) return toast.error('6자리 초대 코드를 입력해주세요.');
                            
                            try {
                              let teamSnap = await getDocFromServer(doc(db, 'teams', code));
                              let teamId = code;
                              
                              if (!teamSnap.exists()) {
                                const q = query(collection(db, 'teams'), where('code', '==', code));
                                const querySnap = await getDocs(q);
                                if (!querySnap.empty) {
                                  teamSnap = querySnap.docs[0];
                                  teamId = teamSnap.id;
                                }
                              }
                              
                              if (!teamSnap.exists()) {
                                return toast.error('유효하지 않은 코드입니다.');
                              }
                              
                              const teamData = teamSnap.data();
                              if (teamData.status === 'pending') {
                                return toast.error('관리자의 승인을 대기 중인 팀입니다.');
                              }
                              
                              const memberEmails = teamData.memberEmails || {};
                              memberEmails[user!.uid] = user!.email || '';
                              const memberNames = teamData.memberNames || {};
                              if (!memberNames[user!.uid]) {
                                memberNames[user!.uid] = user!.email?.split('@')[0] || '새 멤버';
                              }
                              
                              await safeUpdateDoc(doc(db, 'teams', teamId), {
                                members: [...new Set([...(teamData.members || []), user!.uid])],
                                memberEmails: memberEmails,
                                memberNames: memberNames
                              });
                              
                              const userDoc = await getDoc(doc(db, 'users', user!.uid));
                              const userData = userDoc.data();
                              const teamIds = userData?.teamIds || [];
                              
                              await safeUpdateDoc(doc(db, 'users', user!.uid), {
                                teamIds: [...new Set([...teamIds, teamId])],
                                lastTeamId: teamId
                              });
                              
                              codeInput.value = '';
                              toast.success('팀에 참여했습니다.');
                            } catch (error) {
                              toast.error('팀 참여에 실패했습니다.');
                            }
                          }}
                          className="w-full bg-purple-600 text-white py-4 rounded-2xl font-black shadow-lg shadow-purple-600/20 hover:bg-purple-500 hover:shadow-purple-500/30 transition-all flex items-center justify-center gap-2"
                        >
                          팀 참여하기
                          <ArrowRight size={18} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
              );
              case 'admin-tournament': return isAdmin ? (
                <motion.div 
                  key="admin-tournament"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="p-4 md:p-6 flex flex-col max-w-6xl mx-auto w-full gap-4"
                >
              <header className="mb-4">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-red-600/20 rounded-xl flex items-center justify-center text-red-500">
                    <ShieldAlert size={24} />
                  </div>
                  <h1 className="text-3xl md:text-4xl font-black text-white tracking-tighter">관리자 모드</h1>
                </div>
              </header>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-1 space-y-4">
                  <button 
                    onClick={() => setAdminSubView('tournament')}
                    className={`w-full p-6 rounded-[2rem] font-black text-left flex items-center justify-between shadow-xl transition-all ${
                      adminSubView === 'tournament' 
                        ? 'bg-red-600 text-white shadow-red-600/20' 
                        : 'bg-[#1A1C1E] text-gray-400 border border-white/5 hover:bg-white/5'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <Trophy size={24} />
                      <span className="text-lg">대회 운영</span>
                    </div>
                    <ChevronRight size={20} />
                  </button>
                  <button 
                    onClick={() => setAdminSubView('users')}
                    className={`w-full p-6 rounded-[2rem] font-black text-left flex items-center justify-between shadow-xl transition-all ${
                      adminSubView === 'users' 
                        ? 'bg-red-600 text-white shadow-red-600/20' 
                        : 'bg-[#1A1C1E] text-gray-400 border border-white/5 hover:bg-white/5'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <Users size={24} />
                      <span className="text-lg">사용자 관리</span>
                    </div>
                    <ChevronRight size={20} />
                  </button>
                  <button 
                    onClick={() => setAdminSubView('teams')}
                    className={`w-full p-6 rounded-[2rem] font-black text-left flex items-center justify-between shadow-xl transition-all ${
                      adminSubView === 'teams' 
                        ? 'bg-red-600 text-white shadow-red-600/20' 
                        : 'bg-[#1A1C1E] text-gray-400 border border-white/5 hover:bg-white/5'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <Shield size={24} />
                      <span className="text-lg">팀 관리</span>
                    </div>
                    <ChevronRight size={20} />
                  </button>
                  <button className="w-full p-6 bg-[#1A1C1E] hover:bg-white/5 text-gray-400 rounded-[2rem] font-black text-left flex items-center justify-between border border-white/5 transition-all">
                    <div className="flex items-center gap-4">
                      <Settings size={24} />
                      <span className="text-lg">시스템 설정</span>
                    </div>
                    <ChevronRight size={20} />
                  </button>
                </div>

                <div className="md:col-span-2">
                  <div className="bg-[#1A1C1E] p-8 md:p-10 rounded-[3rem] border border-white/5 shadow-2xl h-full">
                    {adminSubView === 'tournament' && (
                      <>
                        <div className="flex items-center justify-between mb-8">
                          <h2 className="text-2xl font-black text-white flex items-center gap-3">
                            <Trophy className="text-orange-500" size={24} />
                            대회 운영 센터
                          </h2>
                          <button 
                            onClick={() => {
                              setView('league');
                              setIsCreateLeagueModalOpen(true);
                            }}
                            className="px-6 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-xl font-black text-sm transition-all"
                          >
                            새 대회 생성
                          </button>
                        </div>

                        <div className="space-y-6">
                          <div className="grid grid-cols-2 gap-4">
                            <div className="p-6 bg-white/2 rounded-[2rem] border border-white/5">
                              <p className="text-gray-500 font-bold text-[10px] uppercase tracking-widest mb-1">활성 대회</p>
                              <p className="text-3xl font-black text-white">{leagues.filter(l => l.status === 'active').length}</p>
                            </div>
                            <div className="p-6 bg-white/2 rounded-[2rem] border border-white/5">
                              <p className="text-gray-500 font-bold text-[10px] uppercase tracking-widest mb-1">총 참가 팀</p>
                              <p className="text-3xl font-black text-white">{allTeams.length}</p>
                            </div>
                          </div>

                          <div className="pt-6 border-t border-white/5">
                            <h3 className="text-sm font-black text-gray-500 uppercase tracking-widest mb-4">활성 대회 관리</h3>
                            <div className="space-y-3">
                              {leagues.filter(l => l.status === 'active').map(league => (
                                <div key={league.id} className="p-4 bg-white/2 rounded-2xl border border-white/5 flex items-center justify-between group">
                                  <div>
                                    <p className="text-white font-bold">{league.name}</p>
                                    <p className="text-[10px] text-gray-600 font-bold uppercase">{league.teamIds.length}개 팀 참가 중</p>
                                  </div>
                                  <div className="flex gap-2">
                                    <button 
                                      onClick={() => {
                                        setSelectedLeagueId(league.id);
                                        setLeagueDetailTab(league.type === 'tournament' ? 'groups' : 'standings');
                                        setView('league-detail');
                                      }}
                                      className="px-4 py-2 bg-white/5 text-white text-[10px] font-black rounded-xl hover:bg-white/10 transition-all"
                                    >
                                      상세보기
                                    </button>
                                    <button 
                                      onClick={() => {
                                        setLeagueToDelete(league);
                                        setIsDeleteLeagueModalOpen(true);
                                      }}
                                      className="p-2 bg-red-600/10 text-red-500 rounded-xl hover:bg-red-600 hover:text-white transition-all"
                                      title="리그 삭제"
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  </div>
                                </div>
                              ))}
                              {leagues.filter(l => l.status === 'active').length === 0 && (
                                <p className="text-gray-600 text-xs italic text-center py-4">활성화된 대회가 없습니다.</p>
                              )}
                            </div>
                          </div>

                          <div className="pt-6 border-t border-white/5">
                            <h3 className="text-sm font-black text-gray-500 uppercase tracking-widest mb-4">종료된 대회 관리</h3>
                            <div className="space-y-3">
                              {leagues.filter(l => l.status === 'completed').map(league => (
                                <div key={league.id} className="p-4 bg-white/2 rounded-2xl border border-white/5 flex items-center justify-between group grayscale hover:grayscale-0 transition-all opacity-60 hover:opacity-100">
                                  <div>
                                    <p className="text-white font-bold">{league.name}</p>
                                    <p className="text-[10px] text-gray-600 font-bold uppercase">{league.teamIds.length}개 팀 참가 종료</p>
                                  </div>
                                  <div className="flex gap-2">
                                    <button 
                                      onClick={() => {
                                        setSelectedLeagueId(league.id);
                                        setLeagueDetailTab(league.type === 'tournament' ? 'groups' : 'standings');
                                        setView('league-detail');
                                      }}
                                      className="px-4 py-2 bg-white/5 text-white text-[10px] font-black rounded-xl hover:bg-white/10 transition-all"
                                    >
                                      상세보기
                                    </button>
                                    <button 
                                      onClick={() => {
                                        setLeagueToDelete(league);
                                        setIsDeleteLeagueModalOpen(true);
                                      }}
                                      className="p-2 bg-red-600/10 text-red-500 rounded-xl hover:bg-red-600 hover:text-white transition-all"
                                      title="대회 삭제"
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  </div>
                                </div>
                              ))}
                              {leagues.filter(l => l.status === 'completed').length === 0 && (
                                <p className="text-gray-600 text-xs italic text-center py-4">종료된 대회가 없습니다.</p>
                              )}
                            </div>
                          </div>

                          {/* Join Requests Section */}
                          <div className="pt-8 border-t border-white/10">
                            <div className="flex items-center justify-between mb-6">
                              <div>
                                <h3 className="text-lg font-black text-white uppercase tracking-tight">리그 참가 신청 현황</h3>
                                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mt-1">팀 리더들이 보낸 참가 신청을 검토하세요.</p>
                              </div>
                              <div className="px-3 py-1 bg-orange-500/10 border border-orange-500/20 rounded-full">
                                <span className="text-[10px] font-black text-orange-500">
                                  대기 중: {leagues.reduce((acc, l) => acc + (l.joinRequests?.length || 0), 0)}건
                                </span>
                              </div>
                            </div>
                            
                            <div className="space-y-4">
                              {leagues.some(l => l.joinRequests && l.joinRequests.length > 0) ? (
                                <div className="grid grid-cols-1 gap-4">
                                  {leagues.map(league => (
                                    (league.joinRequests || []).map(teamId => {
                                      const requestData = league.joinRequestsData?.[teamId];
                                      const team = allTeams.find(t => t.id === teamId);
                                      return (
                                        <div key={`${league.id}-${teamId}`} className="p-6 bg-white/2 rounded-[2rem] border border-white/5 space-y-4">
                                          <div className="flex items-center justify-between">
                                            <div>
                                              <p className="text-white text-lg font-black">{requestData?.teamName || team?.name || '알 수 없는 팀'}</p>
                                              <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">신청 리그: {league.name}</p>
                                            </div>
                                            <div className="flex gap-2">
                                              <button 
                                                onClick={() => handleApproveTeamJoin(league.id, teamId, true)}
                                                className="px-4 py-2 bg-green-600 text-white text-[10px] font-black rounded-xl shadow-lg shadow-green-600/20 hover:bg-green-500 transition-all"
                                              >
                                                승인
                                              </button>
                                              <button 
                                                onClick={() => handleApproveTeamJoin(league.id, teamId, false)}
                                                className="px-4 py-2 bg-red-600 text-white text-[10px] font-black rounded-xl shadow-lg shadow-red-600/20 hover:bg-red-500 transition-all"
                                              >
                                                거절
                                              </button>
                                            </div>
                                          </div>
                                          {requestData && (
                                            <div className="pt-4 border-t border-white/5">
                                              <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">참가 신청 선수 ({requestData.playerNames.length})</p>
                                              <div className="flex flex-wrap gap-2">
                                                {requestData.playerNames.map((name, i) => (
                                                  <span key={i} className="px-3 py-1 bg-white/5 text-white text-[10px] font-bold rounded-full border border-white/5">
                                                    {name}
                                                  </span>
                                                ))}
                                              </div>
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })
                                  ))}
                                </div>
                              ) : (
                                <p className="text-gray-600 text-xs italic text-center py-4">대기 중인 신청이 없습니다.</p>
                              )}
                            </div>
                          </div>
                        </div>
                      </>
                    )}

                    {adminSubView === 'users' && (
                      <>
                        <div className="flex items-center justify-between mb-8">
                          <h2 className="text-2xl font-black text-white flex items-center gap-3">
                            <Users className="text-blue-500" size={24} />
                            사용자 관리
                          </h2>
                          <span className="text-xs font-black text-gray-500 uppercase tracking-widest">
                            총 {allUsers.length}명
                          </span>
                        </div>
                        <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                          {allUsers.map(u => (
                            <div key={u.id} className="p-4 bg-white/2 rounded-2xl border border-white/5 flex items-center justify-between group hover:bg-white/5 transition-all">
                              <div className="flex items-center gap-4">
                                <div className="w-10 h-10 bg-blue-600/20 rounded-xl flex items-center justify-center text-blue-500 font-black">
                                  {u.name?.charAt(0) || u.email?.charAt(0) || '?'}
                                </div>
                                <div>
                                  <p className="text-white font-bold">{u.name || '이름 없음'}</p>
                                  <p className="text-[10px] text-gray-500 font-bold">{u.email}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                {u.role === 'admin' && (
                                  <span className="px-2 py-0.5 bg-red-500/10 text-red-500 text-[8px] font-black rounded uppercase tracking-widest border border-red-500/20">
                                    ADMIN
                                  </span>
                                )}
                                <span className="text-[10px] text-gray-600 font-bold">
                                  UID: {u.id.substring(0, 6)}...
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </>
                    )}

                    {adminSubView === 'teams' && (
                      <>
                        <div className="flex items-center justify-between mb-8">
                          <h2 className="text-2xl font-black text-white flex items-center gap-3">
                            <Shield className="text-green-500" size={24} />
                            팀 관리
                          </h2>
                          <span className="text-xs font-black text-gray-500 uppercase tracking-widest">
                            총 {allTeams.length}개 팀
                          </span>
                        </div>
                        <div className="space-y-8 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                          {/* Pending Teams */}
                          {allTeams.filter((t: any) => t.status === 'pending').length > 0 && (
                            <div className="space-y-4">
                              <h3 className="text-lg font-black text-orange-500">대기 중인 팀 생성 요청</h3>
                              {allTeams.filter((t: any) => t.status === 'pending').map((t: any) => (
                                <div key={t.id} className="p-6 bg-orange-500/10 rounded-[2rem] border border-orange-500/20 space-y-4">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                      <div className="w-12 h-12 bg-orange-500/20 rounded-2xl flex items-center justify-center text-orange-500 font-black text-xl">
                                        {t.name?.charAt(0)}
                                      </div>
                                      <div>
                                        <h3 className="text-white font-black text-lg flex items-center gap-2">
                                          {t.name}
                                          <span className="text-[10px] bg-orange-500/20 text-orange-400 px-2 py-0.5 rounded-full border border-orange-500/20 uppercase tracking-widest">승인 대기</span>
                                        </h3>
                                        <p className="text-[10px] text-gray-300 font-bold tracking-widest">
                                          {t.gender === 'male' ? '남자' : t.gender === 'female' ? '여자' : '혼성'} / {t.region ? `${t.region.province} ${t.region.cityDistrict}` : '지역 미상'}
                                        </p>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <button 
                                        onClick={async () => {
                                          try {
                                            await safeUpdateDoc(doc(db, 'teams', t.id), { status: 'approved' });
                                            toast.success('팀 생성을 승인했습니다.');
                                          } catch (error) {
                                            toast.error('오류가 발생했습니다.');
                                          }
                                        }}
                                        className="px-4 py-2 bg-green-600 text-white rounded-xl font-black text-xs hover:bg-green-500 transition-all"
                                      >
                                        승인
                                      </button>
                                      <button 
                                        onClick={async () => {
                                          if (confirm('팀 생성을 거절하고 삭제하시겠습니까?')) {
                                            try {
                                              await safeDeleteDoc(doc(db, 'teams', t.id));
                                              toast.success('팀 생성을 거절했습니다.');
                                            } catch (error) {
                                              toast.error('오류가 발생했습니다.');
                                            }
                                          }
                                        }}
                                        className="px-4 py-2 bg-white/10 text-red-500 rounded-xl font-black text-xs hover:bg-red-500 hover:text-white transition-all"
                                      >
                                        거절
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Approved Teams */}
                          <div className="space-y-4">
                            <h3 className="text-lg font-black text-white">활성화된 팀</h3>
                            {allTeams.filter((t: any) => t.status !== 'pending').map((t: any) => (
                              <div key={t.id} className="p-6 bg-white/2 rounded-[2rem] border border-white/5 space-y-4">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 bg-green-600/20 rounded-2xl flex items-center justify-center text-green-500 font-black text-xl">
                                      {t.name?.charAt(0)}
                                    </div>
                                    <div>
                                      <h3 className="text-white font-black text-lg">{t.name}</h3>
                                      <div className="flex items-center gap-2">
                                        <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">CODE: {t.code}</p>
                                        <span className="text-gray-600">·</span>
                                        <p className="text-[10px] text-gray-400 font-bold tracking-widest">
                                          {t.gender === 'male' ? '남자' : t.gender === 'female' ? '여자' : t.gender === 'mixed' ? '혼성' : '미설정'} / {t.region ? `${t.region.province} ${t.region.cityDistrict}` : '미설정'}
                                        </p>
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <div className="text-right mr-2">
                                      <p className="text-[10px] text-gray-500 font-black uppercase tracking-widest">멤버 수</p>
                                      <p className="text-xl font-black text-white">{t.members?.length || 0}명</p>
                                    </div>
                                    <button 
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setTeamToManage(t);
                                        setIsDeleteTeamModalOpen(true);
                                      }}
                                      className="p-3 bg-red-600/10 hover:bg-red-600/20 text-red-500 rounded-xl transition-all border border-red-500/20"
                                      title="팀 삭제"
                                    >
                                      <Trash2 size={18} />
                                    </button>
                                  </div>
                                </div>
                                
                                <div className="pt-4 border-t border-white/5">
                                  <p className="text-[9px] font-black text-gray-600 uppercase tracking-widest mb-3">소속 멤버</p>
                                  <div className="flex flex-col gap-2">
                                    {Object.entries(t.memberNames || {}).map(([uid, name]: [string, any]) => (
                                      <div key={uid} className="px-4 py-2 bg-white/5 rounded-xl border border-white/5 flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                          <div className="w-6 h-6 bg-blue-600/20 rounded-lg flex items-center justify-center text-[10px] font-black text-blue-500">
                                            {uid === t.ownerId ? 'L' : 'M'}
                                          </div>
                                          <span className="text-xs font-bold text-gray-300">{name}</span>
                                        </div>
                                        <span className="text-[10px] text-gray-600 font-bold uppercase tracking-widest">
                                          {uid === t.ownerId ? '방장' : '멤버'}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          ) : null;
          default: return null;
        }
      })()}
    </AnimatePresence>

        {/* Welcome Modal (Mandatory Name Input) */}
        <AnimatePresence>
          {user && isUserDocLoaded && !userName && (
            <motion.div 
              key="welcome-modal-container"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-[#0F1113] backdrop-blur-xl"
            >
              <motion.div 
                key="welcome-modal"
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="bg-[#1A1C1E] rounded-[3rem] border border-white/10 p-10 w-full max-w-md shadow-2xl text-center space-y-8"
              >
                <div className="w-20 h-20 bg-blue-600 rounded-3xl mx-auto flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
                  <User size={40} />
                </div>
                <div>
                  <h2 className="text-3xl font-black text-white tracking-tighter mb-2">환영합니다!</h2>
                  <p className="text-gray-500 text-sm font-bold">서비스 이용을 위해 이름을 입력해주세요.</p>
                </div>
                
                <div className="space-y-4">
                  <div className="relative">
                    <input 
                      type="text" 
                      id="welcomeNameInput"
                      placeholder="이름을 입력하세요" 
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white font-bold focus:outline-none focus:border-blue-500 transition-all text-center"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          const val = (e.target as HTMLInputElement).value;
                          if (val.trim()) handleUpdateUserName(val.trim());
                        }
                      }}
                    />
                  </div>
                  <button 
                    onClick={() => {
                      const input = document.getElementById('welcomeNameInput') as HTMLInputElement;
                      if (input.value.trim()) {
                        handleUpdateUserName(input.value.trim());
                      } else {
                        toast.error('이름을 입력해주세요.');
                      }
                    }}
                    className="w-full bg-blue-600 text-white py-4 rounded-2xl font-black text-lg shadow-lg shadow-blue-600/20 hover:bg-blue-500 transition-all"
                  >
                    시작하기
                  </button>
                </div>
                
                <p className="text-[10px] text-gray-600 font-bold uppercase tracking-widest">
                  입력하신 이름은 팀원들에게 표시됩니다.
                </p>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Match End Confirmation Modal */}
        <AnimatePresence>
          {isMatchEndModalOpen && (
            <motion.div 
              key="match-end-modal-container"
                className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
              >
                <motion.div 
                  key="match-end-modal"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-[#1A1C1E] rounded-[2rem] md:rounded-[2.5rem] border border-white/10 p-6 md:p-8 w-full max-w-md shadow-2xl"
                >
                  <div className="w-16 h-16 bg-red-500/20 rounded-2xl flex items-center justify-center text-red-500 mb-6">
                    <Trash2 size={32} />
                  </div>
                  <h3 className="text-2xl font-black text-white mb-2">경기를 종료하시겠습니까?</h3>
                  <p className="text-gray-400 font-bold text-sm mb-8">현재까지의 기록이 모두 저장됩니다. 종료 전 현재 포메이션을 저장하시겠습니까?</p>
                  
                  <div className="grid grid-cols-1 gap-3">
                    <button 
                      onClick={() => {
                        setIsMatchEndModalOpen(false);
                        setIsEndingAfterSave(true);
                        setIsSaveFormationModalOpen(true);
                      }}
                      className="w-full py-4 bg-blue-600 text-white rounded-2xl font-black text-sm shadow-lg shadow-blue-600/20 hover:bg-blue-500 transition-all flex items-center justify-center gap-2"
                    >
                      <Save size={18} />
                      포메이션 저장 후 종료
                    </button>
                    <button 
                      onClick={() => {
                        setIsMatchEndModalOpen(false);
                        setCurrentMatch(null);
                        setView('home');
                      }}
                      className="w-full py-4 bg-white/5 text-white rounded-2xl font-black text-sm border border-white/10 hover:bg-white/10 transition-all"
                    >
                      저장 없이 종료
                    </button>
                    <button 
                      onClick={() => setIsMatchEndModalOpen(false)}
                      className="w-full py-4 text-gray-500 font-black text-sm hover:text-white transition-all"
                    >
                      취소
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Save Formation Modal */}
          <AnimatePresence>
            {isSaveFormationModalOpen && (
              <motion.div 
                key="save-formation-modal-container"
                className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
              >
                <motion.div 
                  key="save-formation-modal"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-[#1A1C1E] rounded-[2rem] md:rounded-[2.5rem] border border-white/10 p-6 md:p-8 w-full max-w-md shadow-2xl"
                >
                  <div className="w-16 h-16 bg-blue-600/20 rounded-2xl flex items-center justify-center text-blue-500 mb-6">
                    <Save size={32} />
                  </div>
                  <h3 className="text-2xl font-black text-white mb-2">포메이션 저장</h3>
                  <p className="text-gray-400 font-bold text-sm mb-6">포메이션의 이름을 입력해주세요.</p>
                  
                  <input 
                    autoFocus
                    type="text"
                    value={newFormationName}
                    onChange={(e) => setNewFormationName(e.target.value)}
                    placeholder="예: 주전 포메이션, 수비형 등"
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white font-bold mb-8 focus:outline-none focus:border-blue-500 transition-all"
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <button 
                      onClick={() => {
                        setIsSaveFormationModalOpen(false);
                        setIsEndingAfterSave(false);
                      }}
                      className="py-4 bg-white/5 text-white rounded-2xl font-black text-sm border border-white/10 hover:bg-white/10 transition-all"
                    >
                      취소
                    </button>
                    <button 
                      disabled={!newFormationName.trim()}
                      onClick={() => {
                        saveCurrentFormation(newFormationName, isEndingAfterSave);
                        setIsEndingAfterSave(false);
                      }}
                      className="py-4 bg-blue-600 text-white rounded-2xl font-black text-sm shadow-lg shadow-blue-600/20 hover:bg-blue-500 transition-all disabled:opacity-50"
                    >
                      저장 {isEndingAfterSave ? '및 종료' : ''}
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Load Formation Modal */}
          <AnimatePresence>
            {isLoadFormationModalOpen && (
              <motion.div 
                key="load-formation-modal-container"
                className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
              >
                <motion.div 
                  key="load-formation-modal"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-[#1A1C1E] rounded-[2rem] md:rounded-[2.5rem] border border-white/10 p-6 md:p-8 w-full max-w-md shadow-2xl max-h-[80vh] flex flex-col"
                >
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-600/20 rounded-xl flex items-center justify-center text-blue-500">
                        <RotateCcw size={20} />
                      </div>
                      <h3 className="text-xl font-black text-white">포메이션 불러오기</h3>
                    </div>
                    <button onClick={() => setIsLoadFormationModalOpen(false)} className="text-gray-500 hover:text-white">
                      <Plus size={24} className="rotate-45" />
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-3">
                    {savedFormations.length > 0 ? (
                      savedFormations.map(formation => (
                        <div key={formation.id} className="group relative">
                          <button 
                            onClick={() => loadFormation(formation)}
                            className="w-full p-5 bg-white/5 hover:bg-blue-600/10 border border-white/5 hover:border-blue-500/30 rounded-2xl transition-all text-left flex items-center justify-between"
                          >
                            <div>
                              <p className="text-white font-black text-base mb-1">{formation.name}</p>
                              <p className="text-gray-500 text-[10px] font-bold uppercase tracking-widest">
                                {formation.players.length}명 배치됨
                              </p>
                            </div>
                            <ChevronRight size={18} className="text-gray-600 group-hover:text-blue-500 transition-colors" />
                          </button>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setSavedFormations(prev => prev.filter(f => f.id !== formation.id));
                            }}
                            className="absolute -top-2 -right-2 w-7 h-7 bg-red-500/20 text-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity border border-red-500/30 hover:bg-red-500 hover:text-white"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))
                    ) : (
                      <div className="py-12 text-center border-2 border-dashed border-white/5 rounded-[2rem]">
                        <p className="text-gray-600 font-bold text-sm">저장된 포메이션이 없습니다.</p>
                      </div>
                    )}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
          {/* Create League Modal */}
      <AnimatePresence>
        {isCreateLeagueModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCreateLeagueModalOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg bg-[#1A1C1E] rounded-[3rem] border border-white/10 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-8 border-b border-white/5">
                <h2 className="text-3xl font-black text-white tracking-tighter flex items-center gap-3">
                  <Trophy className="text-orange-500" size={32} />
                  {isAdmin ? '대회 생성' : '대회 생성 신청'}
                </h2>
                <p className="text-gray-500 font-bold mt-1">
                  {isAdmin ? '대회 정보를 입력하세요.' : '대회 개설을 위해 정보를 입력해주세요. 관리자 승인 후 생성됩니다.'}
                </p>
              </div>

              <div className="p-8 space-y-6 overflow-y-auto custom-scrollbar">
                <div className="space-y-4">
                  <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">대회 방식</label>
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      onClick={() => setNewLeagueType('league')}
                      className={`py-4 rounded-2xl border font-black text-sm transition-all flex flex-col items-center gap-2 ${
                        newLeagueType === 'league'
                          ? 'bg-orange-600/10 border-orange-500 text-white shadow-lg shadow-orange-600/10'
                          : 'bg-white/2 border-white/5 text-gray-500 hover:bg-white/5'
                      }`}
                    >
                      <Trophy size={20} className={newLeagueType === 'league' ? 'text-orange-500' : 'text-gray-600'} />
                      리그
                    </button>
                    <button
                      onClick={() => setNewLeagueType('tournament')}
                      className={`py-4 rounded-2xl border font-black text-sm transition-all flex flex-col items-center gap-2 ${
                        newLeagueType === 'tournament'
                          ? 'bg-orange-600/10 border-orange-500 text-white shadow-lg shadow-orange-600/10'
                          : 'bg-white/2 border-white/5 text-gray-500 hover:bg-white/5'
                      }`}
                    >
                      <Zap size={20} className={newLeagueType === 'tournament' ? 'text-orange-500' : 'text-gray-600'} />
                      토너먼트
                    </button>
                  </div>
                </div>

                {newLeagueType === 'tournament' && (
                  <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                    <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">토너먼트 규모 (팀 수)</label>
                    <div className="grid grid-cols-3 gap-3">
                      {[4, 6, 8, 12, 16].map((size) => (
                        <button
                          key={size}
                          onClick={() => setNewLeagueBracketSize(size)}
                          className={`py-3 rounded-xl border font-black text-xs transition-all ${
                            newLeagueBracketSize === size
                              ? 'bg-blue-600/10 border-blue-500 text-blue-500 shadow-lg shadow-blue-600/5'
                              : 'bg-white/2 border-white/5 text-gray-500 hover:bg-white/5'
                          }`}
                        >
                          {size}강
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">대회 이름</label>
                  <input 
                    type="text"
                    value={newLeagueName}
                    onChange={(e) => setNewLeagueName(e.target.value)}
                    placeholder="예: 2024 하계 클럽 대회"
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white font-bold focus:outline-none focus:border-orange-500 transition-all"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">장소</label>
                  <input 
                    type="text"
                    value={newLeagueLocation}
                    onChange={(e) => setNewLeagueLocation(e.target.value)}
                    placeholder="예: 서울 체육관"
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white font-bold focus:outline-none focus:border-orange-500 transition-all"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">날짜</label>
                    <input 
                      type="date"
                      value={newLeagueDate}
                      onChange={(e) => setNewLeagueDate(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white font-bold focus:outline-none focus:border-orange-500 transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">시간</label>
                    <input 
                      type="time"
                      value={newLeagueTime}
                      onChange={(e) => setNewLeagueTime(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white font-bold focus:outline-none focus:border-orange-500 transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">대회 설명</label>
                  <textarea 
                    value={newLeagueDescription}
                    onChange={(e) => setNewLeagueDescription(e.target.value)}
                    placeholder="대회에 대한 상세 설명이나 공지사항을 입력하세요."
                    rows={4}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white font-bold focus:outline-none focus:border-orange-500 transition-all resize-none"
                  />
                </div>
              </div>

              <div className="p-8 bg-white/2 border-t border-white/5 flex gap-4">
                <button 
                  onClick={() => setIsCreateLeagueModalOpen(false)}
                  className="flex-1 py-4 bg-white/5 hover:bg-white/10 text-white rounded-2xl font-black text-sm transition-all"
                >
                  취소
                </button>
                <button 
                  onClick={handleCreateLeague}
                  className="flex-1 py-4 bg-orange-600 hover:bg-orange-500 text-white rounded-2xl font-black text-sm transition-all shadow-lg shadow-orange-600/20"
                >
                  {isAdmin ? '대회 생성하기' : '신청하기'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* League Join Modal */}
      <AnimatePresence>
        {isLeagueJoinModalOpen && leagueToJoinId && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setIsLeagueJoinModalOpen(false);
                setLeagueToJoinId(null);
                setSelectedJoinPlayerIds([]);
              }}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-[#1A1C1E] rounded-[3rem] border border-white/10 shadow-2xl overflow-hidden flex flex-col"
            >
              <div className="p-8 border-b border-white/5">
                <h3 className="text-2xl font-black text-white mb-1">리그 참가 신청</h3>
                <p className="text-gray-500 font-bold text-sm">참가할 선수를 선택해주세요.</p>
              </div>

              <div className="p-8 space-y-6 max-h-[60vh] overflow-y-auto custom-scrollbar">
                <div className="space-y-4">
                  <div className="flex items-center justify-between ml-1">
                    <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest">선수 선택 ({selectedJoinPlayerIds.length})</label>
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {players.length === 0 ? (
                      <p className="text-gray-600 text-xs font-bold text-center py-4">등록된 선수가 없습니다.</p>
                    ) : (
                      players.map(player => (
                        <button
                          key={player.id}
                          onClick={() => {
                            setSelectedJoinPlayerIds(prev => 
                              prev.includes(player.id) 
                                ? prev.filter(id => id !== player.id)
                                : [...prev, player.id]
                            );
                          }}
                          className={`flex items-center justify-between p-4 rounded-2xl border transition-all ${
                            selectedJoinPlayerIds.includes(player.id)
                              ? 'bg-orange-600/10 border-orange-500 text-white'
                              : 'bg-white/2 border-white/5 text-gray-400 hover:bg-white/5'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-black ${
                              selectedJoinPlayerIds.includes(player.id) ? 'bg-orange-600 text-white' : 'bg-white/5 text-gray-500'
                            }`}>
                              {player.number}
                            </div>
                            <span className="font-bold text-sm">{player.name}</span>
                          </div>
                          {selectedJoinPlayerIds.includes(player.id) && <Check size={16} className="text-orange-500" />}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div className="p-8 bg-white/2 border-t border-white/5 flex gap-4">
                <button 
                  onClick={() => {
                    setIsLeagueJoinModalOpen(false);
                    setLeagueToJoinId(null);
                    setSelectedJoinPlayerIds([]);
                  }}
                  className="flex-1 py-4 bg-white/5 hover:bg-white/10 text-white rounded-2xl font-black text-sm transition-all"
                >
                  취소
                </button>
                <button 
                  onClick={() => handleApplyToLeague(leagueToJoinId, selectedJoinPlayerIds)}
                  className="flex-1 py-4 bg-orange-600 hover:bg-orange-500 text-white rounded-2xl font-black text-sm transition-all shadow-lg shadow-orange-600/20"
                >
                  신청하기
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* League Settings Modal */}
      <AnimatePresence>
        {isLeagueSettingsModalOpen && selectedLeagueId && (
          <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setIsLeagueSettingsModalOpen(false);
                setEditingMatchId(null);
              }}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-2xl bg-[#1A1C1E] rounded-[3rem] border border-white/10 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-8 border-b border-white/5 flex items-center justify-between">
                <div>
                  <h3 className="text-2xl font-black text-white mb-1">
                    {leagues.find(l => l.id === selectedLeagueId)?.type === 'tournament' ? '토너먼트 설정' : '리그 설정'}
                  </h3>
                  <p className="text-gray-500 font-bold text-sm">경기 일정 및 결과를 관리하세요.</p>
                </div>
                <button 
                  onClick={() => setIsLeagueSettingsModalOpen(false)}
                  className="p-2 hover:bg-white/5 rounded-xl text-gray-500 transition-all"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="p-8 space-y-8 overflow-y-auto custom-scrollbar">
                {leagues.find(l => l.id === selectedLeagueId)?.type === 'tournament' && (
                  <>
                    {/* Group Assignment */}
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <h4 className="text-lg font-black text-white flex items-center gap-2">
                          <Users className="text-orange-500" size={20} />
                          조 편성 관리
                        </h4>
                        <button 
                          onClick={() => {
                            const league = leagues.find(l => l.id === selectedLeagueId)!;
                            const currentGroups = league.groups || {};
                            const groupCount = Object.keys(currentGroups).length;
                            const nextGroupName = String.fromCharCode(65 + groupCount); // A, B, C, D...
                            handleUpdateLeagueSettings(selectedLeagueId, {
                              groups: {
                                ...currentGroups,
                                [nextGroupName]: []
                              }
                            });
                          }}
                          className="px-4 py-2 bg-orange-600/20 text-orange-500 rounded-xl font-black text-xs hover:bg-orange-600/30 transition-all border border-orange-500/20"
                        >
                          조 추가 +
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {Object.keys(leagues.find(l => l.id === selectedLeagueId)?.groups || { 'A': [], 'B': [] }).sort().map(groupName => (
                          <div key={groupName} className="bg-white/2 rounded-2xl border border-white/5 p-4 space-y-4 relative group">
                            <div className="flex items-center justify-between">
                              <h5 className="text-sm font-black text-white">{groupName}조</h5>
                              {Object.keys(leagues.find(l => l.id === selectedLeagueId)?.groups || {}).length > 1 && (
                                <button 
                                  onClick={() => {
                                    const league = leagues.find(l => l.id === selectedLeagueId)!;
                                    const { [groupName]: removed, ...remainingGroups } = league.groups || {};
                                    handleUpdateLeagueSettings(selectedLeagueId, {
                                      groups: remainingGroups
                                    });
                                  }}
                                  className="p-1 text-red-500 hover:bg-red-500/10 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                                >
                                  <Trash2 size={14} />
                                </button>
                              )}
                            </div>
                            <div className="space-y-2">
                              {leagues.find(l => l.id === selectedLeagueId)?.teamIds.map(teamId => {
                                const league = leagues.find(l => l.id === selectedLeagueId)!;
                                const isInGroup = league.groups?.[groupName]?.includes(teamId);
                                return (
                                  <button
                                    key={teamId}
                                    onClick={() => {
                                      const currentGroups = league.groups || {};
                                      let newGroups = { ...currentGroups };
                                      
                                      if (isInGroup) {
                                        newGroups[groupName] = newGroups[groupName].filter(id => id !== teamId);
                                      } else {
                                        // Remove from all other groups first
                                        Object.keys(newGroups).forEach(gn => {
                                          newGroups[gn] = newGroups[gn].filter(id => id !== teamId);
                                        });
                                        newGroups[groupName] = [...(newGroups[groupName] || []), teamId];
                                      }
                                      
                                      handleUpdateLeagueSettings(selectedLeagueId, {
                                        groups: newGroups
                                      });
                                    }}
                                    className={`w-full p-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-between ${
                                      isInGroup 
                                        ? 'bg-orange-600/10 border-orange-500 text-white' 
                                        : 'bg-white/5 border-white/5 text-gray-500 hover:bg-white/10'
                                    }`}
                                  >
                                    {allTeams.find(t => t.id === teamId)?.name || teamId}
                                    {isInGroup && <Check size={14} />}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Bracket Management */}
                    <div className="space-y-6 pt-8 border-t border-white/5">
                      <div className="flex items-center justify-between">
                        <h4 className="text-lg font-black text-white flex items-center gap-2">
                          <Zap className="text-orange-500" size={20} />
                          본선 토너먼트 대진표 관리
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {[16, 12, 8, 6, 4, 2].map(size => {
                            const league = leagues.find(l => l.id === selectedLeagueId);
                            const currentBracket = league?.bracket || {};
                            let key: keyof NonNullable<League['bracket']> = 'roundOf16';
                            if (size === 16) key = 'roundOf16';
                            else if (size === 12) key = 'roundOf12';
                            else if (size === 8) key = 'quarterFinals';
                            else if (size === 6) key = 'roundOf6';
                            else if (size === 4) key = 'semiFinals';
                            else if (size === 2) key = 'final';

                            const isActive = !!currentBracket[key];

                            return (
                              <button
                                key={size}
                                onClick={() => {
                                  const league = leagues.find(l => l.id === selectedLeagueId)!;
                                  const currentBracket = league.bracket || {};
                                  
                                  const newBracket = { ...currentBracket };
                                  if (isActive) {
                                    delete (newBracket as any)[key];
                                  } else {
                                    (newBracket as any)[key] = Array(size).fill('');
                                  }

                                  const activeSizes = [
                                    newBracket.roundOf16 ? 16 : 0,
                                    newBracket.roundOf12 ? 12 : 0,
                                    newBracket.quarterFinals ? 8 : 0,
                                    newBracket.roundOf6 ? 6 : 0,
                                    newBracket.semiFinals ? 4 : 0,
                                    newBracket.final ? 2 : 0
                                  ];
                                  const maxId = Math.max(...activeSizes);

                                  handleUpdateLeagueSettings(selectedLeagueId, { 
                                    bracket: newBracket,
                                    bracketSize: maxId > 0 ? maxId : deleteField() as any
                                  });
                                }}
                                className={`px-3 py-1.5 rounded-lg text-[10px] font-black transition-all border ${
                                  isActive
                                    ? 'bg-orange-600 border-orange-500 text-white shadow-lg shadow-orange-600/20'
                                    : 'bg-white/5 border-white/10 text-gray-500 hover:text-white'
                                }`}
                              >
                                {size === 2 ? '결승' : `${size}강`} {isActive ? '제거' : '활성'}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-10">
                        {/* 16강 slots */}
                        {leagues.find(l => l.id === selectedLeagueId)?.bracket?.roundOf16 && (
                          <div className="bg-white/2 rounded-2xl p-4 border border-white/5 space-y-4">
                            <div className="flex items-center justify-between">
                              <label className="text-[10px] font-black text-orange-500 uppercase tracking-widest flex items-center gap-2">
                                <div className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
                                16강 대진 설정
                              </label>
                              <button 
                                onClick={() => {
                                  const league = leagues.find(l => l.id === selectedLeagueId)!;
                                  handleUpdateLeagueSettings(selectedLeagueId, {
                                    bracket: { ...league.bracket, roundOf16: Array(16).fill('') }
                                  });
                                }}
                                className="text-[9px] font-bold text-gray-500 hover:text-white transition-colors"
                              >
                                초기화
                              </button>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                              {[...Array(8)].map((_, matchIdx) => (
                                <div key={matchIdx} className="space-y-1.5 p-2 bg-white/5 rounded-xl border border-white/5">
                                  <div className="text-[8px] font-black text-gray-600 uppercase tracking-tighter">Match {matchIdx + 1}</div>
                                  {[0, 1].map(teamIdx => (
                                    <select
                                      key={teamIdx}
                                      value={leagues.find(l => l.id === selectedLeagueId)?.bracket?.roundOf16?.[matchIdx * 2 + teamIdx] || ''}
                                      onChange={(e) => {
                                        const league = leagues.find(l => l.id === selectedLeagueId)!;
                                        const currentBracket = league.bracket || {};
                                        const r16 = [...(currentBracket.roundOf16 || Array(16).fill(''))];
                                        r16[matchIdx * 2 + teamIdx] = e.target.value;
                                        handleUpdateLeagueSettings(selectedLeagueId, {
                                          bracket: { ...currentBracket, roundOf16: r16 }
                                        });
                                      }}
                                      className="w-full bg-[#1A1C1E] border border-white/10 rounded-lg px-2 py-1.5 text-white font-bold text-[10px] focus:outline-none focus:border-orange-500 transition-all appearance-none"
                                    >
                                      <option value="">Team {teamIdx + 1}</option>
                                      {leagues.find(l => l.id === selectedLeagueId)?.teamIds.map(teamId => (
                                        <option key={teamId} value={teamId}>
                                          {allTeams.find(t => t.id === teamId)?.name || teamId}
                                        </option>
                                      ))}
                                    </select>
                                  ))}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* 12강 slots */}
                        {leagues.find(l => l.id === selectedLeagueId)?.bracket?.roundOf12 && (
                          <div className="bg-white/2 rounded-2xl p-4 border border-white/5 space-y-4">
                            <div className="flex items-center justify-between">
                              <label className="text-[10px] font-black text-blue-400 uppercase tracking-widest flex items-center gap-2">
                                <div className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
                                12강 대진 설정 (8팀 매치 + 4팀 부전승)
                              </label>
                              <button 
                                onClick={() => {
                                  const league = leagues.find(l => l.id === selectedLeagueId)!;
                                  handleUpdateLeagueSettings(selectedLeagueId, {
                                    bracket: { ...league.bracket, roundOf12: Array(12).fill('') }
                                  });
                                }}
                                className="text-[9px] font-bold text-gray-500 hover:text-white transition-colors"
                              >
                                초기화
                              </button>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                              {[...Array(4)].map((_, matchIdx) => (
                                <div key={matchIdx} className="space-y-1.5 p-2 bg-white/5 rounded-xl border border-white/5">
                                  <div className="text-[8px] font-black text-gray-600 uppercase tracking-tighter">Match {matchIdx + 1}</div>
                                  {[0, 1].map(teamIdx => (
                                    <select
                                      key={teamIdx}
                                      value={leagues.find(l => l.id === selectedLeagueId)?.bracket?.roundOf12?.[matchIdx * 2 + teamIdx] || ''}
                                      onChange={(e) => {
                                        const league = leagues.find(l => l.id === selectedLeagueId)!;
                                        const currentBracket = league.bracket || {};
                                        const r12 = [...(currentBracket.roundOf12 || Array(12).fill(''))];
                                        r12[matchIdx * 2 + teamIdx] = e.target.value;
                                        handleUpdateLeagueSettings(selectedLeagueId, {
                                          bracket: { ...currentBracket, roundOf12: r12 }
                                        });
                                      }}
                                      className="w-full bg-[#1A1C1E] border border-white/10 rounded-lg px-2 py-1.5 text-white font-bold text-[10px] focus:outline-none focus:border-orange-500 transition-all appearance-none"
                                    >
                                      <option value="">Team {teamIdx + 1}</option>
                                      {leagues.find(l => l.id === selectedLeagueId)?.teamIds.map(teamId => (
                                        <option key={teamId} value={teamId}>
                                          {allTeams.find(t => t.id === teamId)?.name || teamId}
                                        </option>
                                      ))}
                                    </select>
                                  ))}
                                  <div className="pt-2 border-t border-white/5 mt-2">
                                    <div className="text-[7px] font-black text-blue-400/50 uppercase mb-1">Seed Team</div>
                                    <select
                                      value={leagues.find(l => l.id === selectedLeagueId)?.bracket?.roundOf12?.[8 + matchIdx] || ''}
                                      onChange={(e) => {
                                        const league = leagues.find(l => l.id === selectedLeagueId)!;
                                        const currentBracket = league.bracket || {};
                                        const r12 = [...(currentBracket.roundOf12 || Array(12).fill(''))];
                                        r12[8 + matchIdx] = e.target.value;
                                        handleUpdateLeagueSettings(selectedLeagueId, {
                                          bracket: { ...currentBracket, roundOf12: r12 }
                                        });
                                      }}
                                      className="w-full bg-blue-500/5 border border-blue-500/20 rounded-lg px-2 py-1.5 text-blue-400 font-bold text-[10px] focus:outline-none focus:border-blue-500 transition-all appearance-none"
                                    >
                                      <option value="" className="text-gray-500">Seed Slot {matchIdx + 1}</option>
                                      {leagues.find(l => l.id === selectedLeagueId)?.teamIds.map(teamId => (
                                        <option key={teamId} value={teamId}>
                                          {allTeams.find(t => t.id === teamId)?.name || teamId}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* 8강 slots */}
                        {leagues.find(l => l.id === selectedLeagueId)?.bracket?.quarterFinals && (
                          <div className="bg-white/2 rounded-2xl p-4 border border-white/5 space-y-4">
                            <div className="flex items-center justify-between">
                              <label className="text-[10px] font-black text-orange-500 uppercase tracking-widest flex items-center gap-2">
                                <div className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
                                8강 대진 설정
                              </label>
                              <button 
                                onClick={() => {
                                  const league = leagues.find(l => l.id === selectedLeagueId)!;
                                  handleUpdateLeagueSettings(selectedLeagueId, {
                                    bracket: { ...league.bracket, quarterFinals: Array(8).fill('') }
                                  });
                                }}
                                className="text-[9px] font-bold text-gray-500 hover:text-white transition-colors"
                              >
                                초기화
                              </button>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                              {[...Array(4)].map((_, matchIdx) => (
                                <div key={matchIdx} className="space-y-1.5 p-2 bg-white/5 rounded-xl border border-white/5">
                                  <div className="text-[8px] font-black text-gray-600 uppercase tracking-tighter">QF Match {matchIdx + 1}</div>
                                  {[0, 1].map(teamIdx => (
                                    <select
                                      key={teamIdx}
                                      value={leagues.find(l => l.id === selectedLeagueId)?.bracket?.quarterFinals?.[matchIdx * 2 + teamIdx] || ''}
                                      onChange={(e) => {
                                        const league = leagues.find(l => l.id === selectedLeagueId)!;
                                        const currentBracket = league.bracket || {};
                                        const qf = [...(currentBracket.quarterFinals || Array(8).fill(''))];
                                        qf[matchIdx * 2 + teamIdx] = e.target.value;
                                        handleUpdateLeagueSettings(selectedLeagueId, {
                                          bracket: { ...currentBracket, quarterFinals: qf }
                                        });
                                      }}
                                      className="w-full bg-[#1A1C1E] border border-white/10 rounded-lg px-2 py-1.5 text-white font-bold text-[10px] focus:outline-none focus:border-orange-500 transition-all appearance-none"
                                    >
                                      <option value="">Team {teamIdx + 1}</option>
                                      {leagues.find(l => l.id === selectedLeagueId)?.teamIds.map(teamId => (
                                        <option key={teamId} value={teamId}>
                                          {allTeams.find(t => t.id === teamId)?.name || teamId}
                                        </option>
                                      ))}
                                    </select>
                                  ))}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* 6강 slots */}
                        {leagues.find(l => l.id === selectedLeagueId)?.bracket?.roundOf6 && (
                          <div className="bg-white/2 rounded-2xl p-4 border border-white/5 space-y-4">
                            <div className="flex items-center justify-between">
                              <label className="text-[10px] font-black text-blue-400 uppercase tracking-widest flex items-center gap-2">
                                <div className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
                                6강 대진 설정 (4팀 매치 + 2팀 부전승)
                              </label>
                              <button 
                                onClick={() => {
                                  const league = leagues.find(l => l.id === selectedLeagueId)!;
                                  handleUpdateLeagueSettings(selectedLeagueId, {
                                    bracket: { ...league.bracket, roundOf6: Array(6).fill('') }
                                  });
                                }}
                                className="text-[9px] font-bold text-gray-500 hover:text-white transition-colors"
                              >
                                초기화
                              </button>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                              {[...Array(2)].map((_, matchIdx) => (
                                <div key={matchIdx} className="space-y-1.5 p-2 bg-white/5 rounded-xl border border-white/5">
                                  <div className="text-[8px] font-black text-gray-600 uppercase tracking-tighter">Match {matchIdx + 1}</div>
                                  {[0, 1].map(teamIdx => (
                                    <select
                                      key={teamIdx}
                                      value={leagues.find(l => l.id === selectedLeagueId)?.bracket?.roundOf6?.[matchIdx * 2 + teamIdx] || ''}
                                      onChange={(e) => {
                                        const league = leagues.find(l => l.id === selectedLeagueId)!;
                                        const currentBracket = league.bracket || {};
                                        const r6 = [...(currentBracket.roundOf6 || Array(6).fill(''))];
                                        r6[matchIdx * 2 + teamIdx] = e.target.value;
                                        handleUpdateLeagueSettings(selectedLeagueId, {
                                          bracket: { ...currentBracket, roundOf6: r6 }
                                        });
                                      }}
                                      className="w-full bg-[#1A1C1E] border border-white/10 rounded-lg px-2 py-1.5 text-white font-bold text-[10px] focus:outline-none focus:border-orange-500 transition-all appearance-none"
                                    >
                                      <option value="">Team {teamIdx + 1}</option>
                                      {leagues.find(l => l.id === selectedLeagueId)?.teamIds.map(teamId => (
                                        <option key={teamId} value={teamId}>
                                          {allTeams.find(t => t.id === teamId)?.name || teamId}
                                        </option>
                                      ))}
                                    </select>
                                  ))}
                                  <div className="pt-2 border-t border-white/5 mt-2">
                                    <div className="text-[7px] font-black text-blue-400/50 uppercase mb-1">Seed Team</div>
                                    <select
                                      value={leagues.find(l => l.id === selectedLeagueId)?.bracket?.roundOf6?.[4 + matchIdx] || ''}
                                      onChange={(e) => {
                                        const league = leagues.find(l => l.id === selectedLeagueId)!;
                                        const currentBracket = league.bracket || {};
                                        const r6 = [...(currentBracket.roundOf6 || Array(6).fill(''))];
                                        r6[4 + matchIdx] = e.target.value;
                                        handleUpdateLeagueSettings(selectedLeagueId, {
                                          bracket: { ...currentBracket, roundOf6: r6 }
                                        });
                                      }}
                                      className="w-full bg-blue-500/5 border border-blue-500/20 rounded-lg px-2 py-1.5 text-blue-400 font-bold text-[10px] focus:outline-none focus:border-blue-500 transition-all appearance-none"
                                    >
                                      <option value="" className="text-gray-500">Seed Slot {matchIdx + 1}</option>
                                      {leagues.find(l => l.id === selectedLeagueId)?.teamIds.map(teamId => (
                                        <option key={teamId} value={teamId}>
                                          {allTeams.find(t => t.id === teamId)?.name || teamId}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* 4강 slots */}
                        {leagues.find(l => l.id === selectedLeagueId)?.bracket?.semiFinals && (
                          <div className="bg-white/2 rounded-2xl p-4 border border-white/5 space-y-4">
                            <div className="flex items-center justify-between">
                              <label className="text-[10px] font-black text-orange-500 uppercase tracking-widest flex items-center gap-2">
                                <div className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
                                4강 대진 설정
                              </label>
                              <button 
                                onClick={() => {
                                  const league = leagues.find(l => l.id === selectedLeagueId)!;
                                  handleUpdateLeagueSettings(selectedLeagueId, {
                                    bracket: { ...league.bracket, semiFinals: Array(4).fill('') }
                                  });
                                }}
                                className="text-[9px] font-bold text-gray-500 hover:text-white transition-colors"
                              >
                                초기화
                              </button>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                              {[...Array(2)].map((_, matchIdx) => (
                                <div key={matchIdx} className="space-y-1.5 p-2 bg-white/5 rounded-xl border border-white/5">
                                  <div className="text-[8px] font-black text-gray-600 uppercase tracking-tighter">SF Match {matchIdx + 1}</div>
                                  {[0, 1].map(teamIdx => (
                                    <select
                                      key={teamIdx}
                                      value={leagues.find(l => l.id === selectedLeagueId)?.bracket?.semiFinals?.[matchIdx * 2 + teamIdx] || ''}
                                      onChange={(e) => {
                                        const league = leagues.find(l => l.id === selectedLeagueId)!;
                                        const currentBracket = league.bracket || {};
                                        const sf = [...(currentBracket.semiFinals || Array(4).fill(''))];
                                        sf[matchIdx * 2 + teamIdx] = e.target.value;
                                        handleUpdateLeagueSettings(selectedLeagueId, {
                                          bracket: { ...currentBracket, semiFinals: sf }
                                        });
                                      }}
                                      className="w-full bg-[#1A1C1E] border border-white/10 rounded-lg px-2 py-1.5 text-white font-bold text-[10px] focus:outline-none focus:border-orange-500 transition-all appearance-none"
                                    >
                                      <option value="">Team {teamIdx + 1}</option>
                                      {leagues.find(l => l.id === selectedLeagueId)?.teamIds.map(teamId => (
                                        <option key={teamId} value={teamId}>
                                          {allTeams.find(t => t.id === teamId)?.name || teamId}
                                        </option>
                                      ))}
                                    </select>
                                  ))}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* 결승 slots */}
                        {leagues.find(l => l.id === selectedLeagueId)?.bracket?.final && (
                          <div className="bg-white/2 rounded-2xl p-4 border border-white/5 space-y-4">
                            <div className="flex items-center justify-between">
                              <label className="text-[10px] font-black text-orange-500 uppercase tracking-widest flex items-center gap-2">
                                <div className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
                                결승 대진 설정
                              </label>
                              <button 
                                onClick={() => {
                                  const league = leagues.find(l => l.id === selectedLeagueId)!;
                                  handleUpdateLeagueSettings(selectedLeagueId, {
                                    bracket: { ...league.bracket, final: Array(2).fill('') }
                                  });
                                }}
                                className="text-[9px] font-bold text-gray-500 hover:text-white transition-colors"
                              >
                                초기화
                              </button>
                            </div>
                            <div className="p-2 bg-white/5 rounded-xl border border-white/5">
                              <div className="grid grid-cols-2 gap-3">
                                {[0, 1].map(slotIdx => (
                                  <select
                                    key={slotIdx}
                                    value={leagues.find(l => l.id === selectedLeagueId)?.bracket?.final?.[slotIdx] || ''}
                                    onChange={(e) => {
                                      const league = leagues.find(l => l.id === selectedLeagueId)!;
                                      const currentBracket = league.bracket || {};
                                      const f = [...(currentBracket.final || Array(2).fill(''))];
                                      f[slotIdx] = e.target.value;
                                      handleUpdateLeagueSettings(selectedLeagueId, {
                                        bracket: { ...currentBracket, final: f }
                                      });
                                    }}
                                    className="w-full bg-[#1A1C1E] border border-white/10 rounded-lg px-2 py-1.5 text-white font-bold text-[10px] focus:outline-none focus:border-orange-500 transition-all appearance-none"
                                  >
                                    <option value="">Finalist {slotIdx + 1}</option>
                                    {leagues.find(l => l.id === selectedLeagueId)?.teamIds.map(teamId => (
                                      <option key={teamId} value={teamId}>
                                        {allTeams.find(t => t.id === teamId)?.name || teamId}
                                      </option>
                                    ))}
                                  </select>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}

                {/* Add Match Schedule */}
                <div className="space-y-6">
                  <h4 className="text-lg font-black text-white flex items-center gap-2">
                    <Calendar className="text-blue-500" size={20} />
                    새 경기 일정 추가
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">날짜</label>
                      <input 
                        type="date"
                        value={newMatchDate}
                        onChange={(e) => setNewMatchDate(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white font-bold focus:outline-none focus:border-blue-500 transition-all"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">시간</label>
                      <input 
                        type="time"
                        value={newMatchTime}
                        onChange={(e) => setNewMatchTime(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white font-bold focus:outline-none focus:border-blue-500 transition-all"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">홈 팀</label>
                      <select 
                        value={newMatchHomeTeamId}
                        onChange={(e) => setNewMatchHomeTeamId(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white font-bold focus:outline-none focus:border-blue-500 transition-all appearance-none"
                      >
                        <option value="" className="bg-[#1A1C1E]">팀 선택</option>
                        {leagues.find(l => l.id === selectedLeagueId)?.teamIds.map(teamId => (
                          <option key={teamId} value={teamId} className="bg-[#1A1C1E]">
                            {allTeams.find(t => t.id === teamId)?.name || teamId}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">어웨이 팀</label>
                      <select 
                        value={newMatchAwayTeamId}
                        onChange={(e) => setNewMatchAwayTeamId(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white font-bold focus:outline-none focus:border-blue-500 transition-all appearance-none"
                      >
                        <option value="" className="bg-[#1A1C1E]">팀 선택</option>
                        {leagues.find(l => l.id === selectedLeagueId)?.teamIds.map(teamId => (
                          <option key={teamId} value={teamId} className="bg-[#1A1C1E]">
                            {allTeams.find(t => t.id === teamId)?.name || teamId}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <button 
                    onClick={handleCreateLeagueMatch}
                    className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-black text-sm transition-all shadow-lg shadow-blue-600/20"
                  >
                    일정 추가하기
                  </button>
                </div>

                {/* Manage Existing Matches */}
                <div className="space-y-6 pt-8 border-t border-white/5">
                  <h4 className="text-lg font-black text-white flex items-center gap-2">
                    <Activity className="text-green-500" size={20} />
                    경기 일정 및 결과 관리
                  </h4>
                  <div className="space-y-4">
                    {leagueMatches.length === 0 ? (
                      <p className="text-gray-600 text-xs font-bold text-center py-8">등록된 경기가 없습니다.</p>
                    ) : (
                      leagueMatches.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(match => (
                        <div key={match.id} className="p-6 bg-white/2 rounded-3xl border border-white/5 space-y-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">{match.date} {match.time}</span>
                              <span className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest ${
                                match.status === 'completed' ? 'bg-green-500/10 text-green-500' : 'bg-blue-500/10 text-blue-500'
                              }`}>
                                {match.status}
                              </span>
                            </div>
                            <button 
                              onClick={() => handleDeleteLeagueMatch(match.id)}
                              className="p-2 text-red-500 hover:bg-red-500/10 rounded-xl transition-all"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>

                          <div className="flex items-center justify-between gap-4">
                            <div className="flex-1 text-right">
                              <p className="text-white font-black">{match.homeTeamName}</p>
                            </div>
                            
                            {editingMatchId === match.id ? (
                              <div className="flex items-center gap-2">
                                <input 
                                  type="number"
                                  value={matchHomeScore}
                                  onChange={(e) => setMatchHomeScore(parseInt(e.target.value))}
                                  className="w-12 bg-white/5 border border-white/10 rounded-lg p-2 text-center text-white font-black"
                                />
                                <span className="text-gray-700 font-black">:</span>
                                <input 
                                  type="number"
                                  value={matchAwayScore}
                                  onChange={(e) => setMatchAwayScore(parseInt(e.target.value))}
                                  className="w-12 bg-white/5 border border-white/10 rounded-lg p-2 text-center text-white font-black"
                                />
                              </div>
                            ) : (
                              <div className="px-4 py-2 bg-white/5 rounded-xl border border-white/5">
                                {match.status === 'completed' ? (
                                  <span className="text-white font-black">{match.result?.homeScore} : {match.result?.awayScore}</span>
                                ) : (
                                  <span className="text-gray-600 font-black text-xs uppercase">VS</span>
                                )}
                              </div>
                            )}

                            <div className="flex-1 text-left">
                              <p className="text-white font-black">{match.awayTeamName}</p>
                            </div>
                          </div>

                          <div className="flex justify-center">
                            {editingMatchId === match.id ? (
                              <div className="flex gap-2 w-full">
                                <button 
                                  onClick={() => setEditingMatchId(null)}
                                  className="flex-1 py-2 bg-white/5 text-white rounded-xl font-black text-[10px] hover:bg-white/10 transition-all"
                                >
                                  취소
                                </button>
                                <button 
                                  onClick={() => handleUpdateLeagueMatchResult(match.id)}
                                  className="flex-1 py-2 bg-green-600 text-white rounded-xl font-black text-[10px] hover:bg-green-500 transition-all"
                                >
                                  결과 저장
                                </button>
                              </div>
                            ) : (
                              <button 
                                onClick={() => {
                                  setEditingMatchId(match.id);
                                  setMatchHomeScore(match.result?.homeScore || 0);
                                  setMatchAwayScore(match.result?.awayScore || 0);
                                }}
                                className="w-full py-2 bg-white/5 text-white rounded-xl font-black text-[10px] hover:bg-white/10 transition-all"
                              >
                                {match.status === 'completed' ? '결과 수정' : '결과 입력'}
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete League Confirmation Modal */}
      <AnimatePresence>
        {isDeleteLeagueModalOpen && leagueToDelete && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDeleteLeagueModalOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-sm bg-[#1A1C1E] rounded-[2.5rem] border border-white/10 shadow-2xl overflow-hidden p-8 text-center"
            >
              <div className="w-20 h-20 bg-red-600/20 rounded-3xl flex items-center justify-center text-red-500 mx-auto mb-6">
                <Trash2 size={40} />
              </div>
              <h3 className="text-2xl font-black text-white mb-2">
                {leagueToDelete.status === 'pending' ? '대회 생성 거절' : '대회 삭제'}
              </h3>
              <div className="text-gray-500 font-bold mb-8">
                {leagueToDelete.status === 'pending' 
                  ? <p><span className="text-white">'{leagueToDelete.name}'</span> 대회 생성 신청을 거절하시겠습니까?<br/>이 작업은 신청 데이터를 삭제합니다.</p>
                  : <p><span className="text-white">'{leagueToDelete.name}'</span> 대회를 삭제하시겠습니까?<br/>이 작업은 되돌릴 수 없으며 모든 데이터가 삭제됩니다.</p>
                }
              </div>
              <div className="flex gap-4">
                <button 
                  onClick={() => {
                    setIsDeleteLeagueModalOpen(false);
                    setLeagueToDelete(null);
                  }}
                  className="flex-1 py-4 bg-white/5 hover:bg-white/10 text-white rounded-2xl font-black text-sm transition-all"
                >
                  취소
                </button>
                <button 
                  onClick={handleDeleteLeague}
                  className="flex-1 py-4 bg-red-600 hover:bg-red-500 text-white rounded-2xl font-black text-sm transition-all shadow-lg shadow-red-600/20"
                >
                  {leagueToDelete.status === 'pending' ? '거절하기' : '삭제하기'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Complete League Confirmation Modal */}
      <AnimatePresence>
        {isCompleteLeagueModalOpen && selectedLeagueId && (
          <div className="fixed inset-0 z-[400] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCompleteLeagueModalOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-sm bg-[#1A1C1E] rounded-[2.5rem] border border-white/10 shadow-2xl overflow-hidden p-8 text-center"
            >
              <div className="w-20 h-20 bg-green-600/20 rounded-3xl flex items-center justify-center text-green-500 mx-auto mb-6">
                <Check size={40} />
              </div>
              <h3 className="text-2xl font-black text-white mb-2">대회 종료</h3>
              <div className="text-gray-500 font-bold mb-8">
                <p>현재 대회를 종료하시겠습니까?<br/>종료된 대회는 '종료됨' 상태로 변경되며 더 이상 수정할 수 없습니다.</p>
              </div>
              <div className="flex gap-4">
                <button 
                  onClick={() => setIsCompleteLeagueModalOpen(false)}
                  className="flex-1 py-4 bg-white/5 hover:bg-white/10 text-white rounded-2xl font-black text-sm transition-all"
                >
                  취소
                </button>
                <button 
                  onClick={() => handleCompleteLeague(selectedLeagueId)}
                  className="flex-1 py-4 bg-green-600 hover:bg-green-500 text-white rounded-2xl font-black text-sm transition-all shadow-lg shadow-green-600/20"
                >
                  종료하기
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Create Post Modal */}
      <AnimatePresence>
        {isCreatePostModalOpen && (
          <div className="fixed inset-0 z-[500] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCreatePostModalOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-2xl bg-[#1A1C1E] rounded-[3rem] border border-white/10 shadow-2xl overflow-hidden"
            >
              <div className="p-8">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-2xl font-black text-white flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-600/20 rounded-xl flex items-center justify-center text-blue-500">
                      <Pencil size={20} />
                    </div>
                    {communityTab === 'notice' ? '공지사항 작성' : '자유게시판 글쓰기'}
                  </h3>
                  <button 
                    onClick={() => setIsCreatePostModalOpen(false)}
                    className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center text-gray-500 hover:text-white transition-all"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">제목</label>
                    <input 
                      type="text"
                      value={newPostTitle}
                      onChange={(e) => setNewPostTitle(e.target.value)}
                      placeholder="제목을 입력하세요"
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white font-bold focus:outline-none focus:border-blue-500 transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">내용</label>
                    <textarea 
                      value={newPostContent}
                      onChange={(e) => setNewPostContent(e.target.value)}
                      placeholder="내용을 입력하세요"
                      rows={10}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white font-bold focus:outline-none focus:border-blue-500 transition-all resize-none custom-scrollbar"
                    />
                  </div>
                </div>

                <div className="flex gap-4 mt-8">
                  <button 
                    onClick={() => setIsCreatePostModalOpen(false)}
                    className="flex-1 py-4 bg-white/5 hover:bg-white/10 text-white rounded-2xl font-black text-sm transition-all"
                  >
                    취소
                  </button>
                  <button 
                    onClick={handleCreatePost}
                    className="flex-1 py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-black text-sm transition-all shadow-lg shadow-blue-600/20"
                  >
                    등록하기
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Team Settings Modal */}
          <AnimatePresence>
            {isTeamSettingsModalOpen && (
              <motion.div 
                key="team-settings-modal-container"
                className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
              >
                <motion.div 
                  key="team-settings-modal"
                  initial={{ opacity: 0, scale: 0.95, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 20 }}
                  className="bg-[#1A1C1E] rounded-[2.5rem] border border-white/10 p-8 w-full max-w-lg shadow-2xl overflow-y-auto max-h-[90vh]"
                >
                  <div className="flex items-center justify-between mb-8">
                    <h3 className="text-2xl font-black text-white">팀 설정</h3>
                    <button 
                      onClick={() => setIsTeamSettingsModalOpen(false)}
                      className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center text-gray-500 hover:text-white transition-all"
                    >
                      <RotateCcw size={20} />
                    </button>
                  </div>
                  
                  <div className="space-y-6">
                    <div className="p-6 bg-white/5 rounded-3xl border border-white/5">
                      <h4 className="text-xs font-black text-blue-500 uppercase tracking-widest mb-4">팀 정보</h4>
                      <div className="space-y-4">
                        <div>
                          <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest block mb-1 ml-1">팀 이름</label>
                          <div className="flex gap-2">
                            <input 
                              type="text"
                              value={teamName}
                              onChange={(e) => setTeamName(e.target.value)}
                              disabled={!hasManagementPermission}
                              className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 disabled:opacity-50"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest block mb-1 ml-1">초대 코드</label>
                          <div className="bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-blue-500 font-black tracking-widest flex items-center justify-between">
                            {teamCode}
                            <button 
                              onClick={() => {
                                navigator.clipboard.writeText(teamCode || '');
                                toast.success('코드가 복사되었습니다.');
                              }}
                              className="text-[10px] bg-blue-600/20 text-blue-500 px-2 py-1 rounded uppercase"
                            >
                              복사
                            </button>
                          </div>
                        </div>
                        <div>
                          <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest block mb-1 ml-1">팀 성별</label>
                          <select 
                            value={teamGender} 
                            onChange={(e) => setTeamGender(e.target.value)}
                            disabled={!hasManagementPermission}
                            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 disabled:opacity-50 appearance-none"
                          >
                            <option value="male" className="bg-[#1A1C1E]">남자</option>
                            <option value="female" className="bg-[#1A1C1E]">여자</option>
                            <option value="mixed" className="bg-[#1A1C1E]">혼성</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest block mb-1 ml-1">지역</label>
                          <div className="grid grid-cols-2 gap-2">
                            <select 
                              value={teamProvince} 
                              onChange={(e) => setTeamProvince(e.target.value)}
                              disabled={!hasManagementPermission}
                              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 disabled:opacity-50 appearance-none"
                            >
                               <option value="" disabled className="bg-[#1A1C1E]">시/도 선택</option>
                               {PROVINCES.map(p => <option key={p} value={p} className="bg-[#1A1C1E]">{p}</option>)}
                            </select>
                            <input 
                              type="text" 
                              value={teamCity}
                              onChange={(e) => setTeamCity(e.target.value)}
                              disabled={!hasManagementPermission}
                              placeholder="시/군/구" 
                              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 disabled:opacity-50"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="p-6 bg-white/5 rounded-3xl border border-white/5">
                      <div className="flex flex-col gap-1 mb-6">
                        <h4 className="text-xs font-black text-blue-500 uppercase tracking-widest">
                          {hasManagementPermission ? '팀 멤버 권한 관리' : '팀 멤버 목록'}
                        </h4>
                        <p className="text-[10px] font-bold text-gray-500">
                          {hasManagementPermission ? '기록 권한 부여 및 방장 권한 위임' : '팀에 소속된 멤버들을 확인할 수 있습니다.'}
                        </p>
                      </div>
                      
                      <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
                        <div className="overflow-x-auto">
                          <table className="w-full border-collapse">
                            <thead>
                              <tr className="border-b border-white/10 bg-white/5">
                                <th className="p-3 text-[9px] font-black text-gray-500 uppercase tracking-widest text-left">멤버</th>
                                <th className="p-3 text-[9px] font-black text-gray-500 uppercase tracking-widest text-center">기록 권한</th>
                                {hasManagementPermission && <th className="p-3 text-[9px] font-black text-gray-500 uppercase tracking-widest text-center">관리</th>}
                              </tr>
                            </thead>
                            <tbody>
                              {teamMembers.map((member) => (
                                <tr key={member.uid} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                                  <td className="p-3">
                                    <div className="flex items-center gap-2">
                                      <div className="w-7 h-7 rounded-full bg-blue-600/10 flex items-center justify-center text-blue-500 font-black text-[10px]">
                                        {(member.name || member.email)[0].toUpperCase()}
                                      </div>
                                      <div className="flex flex-col min-w-0">
                                        <span className="text-white font-bold text-xs truncate max-w-[100px]">{member.name || member.email.split('@')[0]}</span>
                                        {member.uid === teamOwnerId && <span className="text-yellow-500 text-[8px] font-black uppercase tracking-widest">방장</span>}
                                      </div>
                                    </div>
                                  </td>
                                  <td className="p-3 text-center">
                                    {member.uid !== teamOwnerId ? (
                                      hasManagementPermission ? (
                                        <button 
                                          onClick={() => {
                                            const isAuthorized = authorizedRecorders.includes(member.uid);
                                            if (isAuthorized) {
                                              setAuthorizedRecorders(prev => prev.filter(id => id !== member.uid));
                                              toast.success(`${member.name || member.email}의 기록 권한을 해제했습니다.`);
                                            } else {
                                              if (authorizedRecorders.length >= 2) {
                                                return toast.error('기록 권한은 방장을 제외하고 최대 2명까지만 부여할 수 있습니다.');
                                              }
                                              setAuthorizedRecorders(prev => [...prev, member.uid]);
                                              toast.success(`${member.name || member.email}에게 기록 권한을 부여했습니다.`);
                                            }
                                          }}
                                          className={`px-3 py-1.5 rounded-lg font-black text-[8px] uppercase tracking-widest transition-all ${
                                            authorizedRecorders.includes(member.uid)
                                              ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                                              : 'bg-white/5 text-gray-500 hover:text-white hover:bg-white/10'
                                          }`}
                                        >
                                          {authorizedRecorders.includes(member.uid) ? '권한 있음' : '권한 부여'}
                                        </button>
                                      ) : (
                                        <span className={`text-[8px] font-black uppercase tracking-widest ${authorizedRecorders.includes(member.uid) ? 'text-blue-500' : 'text-gray-600'}`}>
                                          {authorizedRecorders.includes(member.uid) ? '기록 권한 있음' : '-'}
                                        </span>
                                      )
                                    ) : (
                                      <span className="text-[8px] font-black text-blue-500 uppercase tracking-widest">기본 권한</span>
                                    )}
                                  </td>
                                  {hasManagementPermission && (
                                    <td className="p-3 text-center">
                                      {member.uid !== teamOwnerId && (
                                        <button 
                                          onClick={() => {
                                            setTransferTarget({
                                              uid: member.uid,
                                              name: member.name || member.email.split('@')[0],
                                              email: member.email
                                            });
                                            setIsTransferModalOpen(true);
                                          }}
                                          className="px-3 py-1.5 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white font-black text-[8px] uppercase tracking-widest transition-all"
                                        >
                                          위임
                                        </button>
                                      )}
                                    </td>
                                  )}
                                </tr>
                              ))}
                              {teamMembers.length <= 1 && (
                                <tr>
                                  <td colSpan={hasManagementPermission ? 3 : 2} className="p-6 text-center text-gray-600 text-[10px] font-bold">
                                    아직 팀에 다른 멤버가 없습니다.
                                  </td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                        {hasManagementPermission && (
                          <div className="p-3 bg-red-500/5 border-t border-white/5">
                            <p className="text-[9px] font-black text-red-400/80 uppercase tracking-widest flex items-center gap-2">
                              <ShieldAlert size={12} />
                              위임 후에는 해당 팀의 설정을 더 이상 관리할 수 없습니다.
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {hasManagementPermission && (
                      <div className="p-6 bg-red-500/5 rounded-3xl border border-red-500/10">
                        <h4 className="text-xs font-black text-red-500 uppercase tracking-widest mb-4">위험 구역</h4>
                        <div className="space-y-3">
                          <button 
                            onClick={handleRestoreTeamData}
                            className="w-full py-4 bg-orange-600/10 hover:bg-orange-600/20 text-orange-500 rounded-2xl font-black text-sm border border-orange-500/20 transition-all flex items-center justify-center gap-2"
                          >
                            <RotateCcw size={18} />
                            멤버 데이터 복구
                          </button>
                          <button 
                            onClick={() => {
                              setTeamToManage({ id: currentTeamId!, name: teamName, ownerId: teamOwnerId! });
                              setIsDeleteTeamModalOpen(true);
                            }}
                            className="w-full py-4 bg-red-600/10 hover:bg-red-600/20 text-red-500 rounded-2xl font-black text-sm border border-red-500/20 transition-all flex items-center justify-center gap-2"
                          >
                            <Trash2 size={18} />
                            팀 영구 삭제
                          </button>
                        </div>
                      </div>
                    )}
                    
                    {!hasManagementPermission && (
                      <button 
                        onClick={() => {
                          setTeamToManage({ id: currentTeamId!, name: teamName, ownerId: teamOwnerId! });
                          setIsDeleteTeamModalOpen(true);
                        }}
                        className="w-full py-4 bg-orange-600/10 hover:bg-orange-600/20 text-orange-500 rounded-2xl font-black text-sm border border-orange-500/20 transition-all flex items-center justify-center gap-2"
                      >
                        <LogOut size={18} />
                        팀 탈퇴하기
                      </button>
                    )}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Team Delete/Leave Confirmation Modal */}
          <AnimatePresence>
            {isDeleteTeamModalOpen && teamToManage && (
              <motion.div 
                key="delete-team-modal-container"
                className="fixed inset-0 z-[250] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
              >
                <motion.div 
                  key="delete-team-modal"
                  initial={{ opacity: 0, scale: 0.95, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 20 }}
                  className="bg-[#1A1C1E] rounded-[2.5rem] border border-white/10 p-8 w-full max-w-md shadow-2xl"
                >
                  <div className={`w-16 h-16 ${(isAdmin || teamToManage.ownerId === user?.uid) ? 'bg-red-500/20 text-red-500' : 'bg-orange-500/20 text-orange-500'} rounded-2xl flex items-center justify-center mb-6`}>
                    {(isAdmin || teamToManage.ownerId === user?.uid) ? <Trash2 size={32} /> : <LogOut size={32} />}
                  </div>
                  
                  <h3 className="text-2xl font-black text-white mb-2">
                    {(isAdmin || teamToManage.ownerId === user?.uid) ? '팀을 삭제하시겠습니까?' : '팀에서 나가시겠습니까?'}
                  </h3>
                  <p className="text-gray-400 font-bold text-sm mb-8 leading-relaxed">
                    {(isAdmin || teamToManage.ownerId === user?.uid) 
                      ? `[${teamToManage.name}] 팀의 모든 데이터(선수, 경기 기록, 포메이션 등)가 영구적으로 삭제되며 복구할 수 없습니다.` 
                      : `[${teamToManage.name}] 팀에서 탈퇴합니다. 다시 참여하려면 초대 코드가 필요합니다.`}
                  </p>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <button 
                      onClick={() => {
                        setIsDeleteTeamModalOpen(false);
                        setTeamToManage(null);
                      }}
                      className="py-4 bg-white/5 text-white rounded-2xl font-black text-sm border border-white/10 hover:bg-white/10 transition-all"
                    >
                      취소
                    </button>
                    <button 
                      onClick={() => {
                        if (isAdmin || teamToManage.ownerId === user?.uid) {
                          handleDeleteTeam(teamToManage.id);
                        } else {
                          handleLeaveTeam(teamToManage.id);
                        }
                      }}
                      className={`py-4 ${(isAdmin || teamToManage.ownerId === user?.uid) ? 'bg-red-600 shadow-red-600/20' : 'bg-orange-600 shadow-orange-600/20'} text-white rounded-2xl font-black text-sm shadow-lg hover:opacity-90 transition-all`}
                    >
                      {(isAdmin || teamToManage.ownerId === user?.uid) ? '영구 삭제' : '팀 탈퇴'}
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
      </main>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255,255,255,0.1);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255,255,255,0.2);
        }
      `}</style>
      </div>
    </AppErrorBoundary>
  );
}

function DetailStat({ label, value, unit, color }: { label: string, value: any, unit: string, color: string }) {
  return (
    <div className="flex flex-col bg-white/2 p-4 rounded-2xl border border-white/5">
      <span className="text-[9px] font-black text-gray-500 uppercase tracking-widest mb-2">{label}</span>
      <div className="flex items-baseline gap-1">
        <span className={`text-2xl font-black ${color} tracking-tighter`}>{value}</span>
        <span className="text-[10px] font-bold text-gray-600 uppercase">{unit}</span>
      </div>
    </div>
  );
}

function StatRow({ label, value }: { label: string, value: any }) {
  return (
    <div className="flex items-center justify-between group">
      <span className="text-[11px] font-bold text-gray-500 group-hover:text-gray-400 transition-colors">{label}</span>
      <div className="flex-1 border-b border-dotted border-white/10 mx-2 mb-1" />
      <span className="text-xs font-black text-white">{value}</span>
    </div>
  );
}

interface NavButtonProps {
  key?: React.Key;
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}

function NavButton({ active, onClick, icon, label }: NavButtonProps) {
  return (
    <button 
      onClick={onClick}
      className={`relative group flex flex-col items-center justify-center w-12 h-12 md:w-14 md:h-14 rounded-2xl transition-all ${
        active ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'text-gray-500 hover:text-white hover:bg-white/5'
      }`}
    >
      {icon}
      <span className="hidden md:block absolute left-20 bg-[#1A1C1E] text-white text-[10px] font-black uppercase tracking-widest py-2 px-3 rounded-xl opacity-0 group-hover:opacity-100 transition-all whitespace-nowrap pointer-events-none border border-white/5 shadow-2xl">
        {label}
      </span>
      {active && (
        <motion.div 
          layoutId="nav-active"
          className="absolute -bottom-2 md:bottom-auto md:-left-8 w-8 h-1 md:w-1 md:h-8 bg-blue-500 rounded-t-full md:rounded-r-full md:rounded-t-none"
        />
      )}
    </button>
  );
}

interface CourtPlayerProps {
  key?: React.Key;
  player: Player;
  selected: boolean;
  isEditMode: boolean;
  constraintsRef: React.RefObject<HTMLDivElement | null>;
  onClick: () => void;
  onMove: (x: number, y: number) => void;
}

function CourtPlayer({ player, selected, isEditMode, constraintsRef, onClick, onMove }: CourtPlayerProps) {
  return (
    <div
      style={{
        position: 'absolute',
        left: `${player.x}%`,
        top: `${player.y}%`,
        zIndex: selected ? 100 : 20,
        transform: 'translate(-50%, -50%)'
      }}
      className={`touch-none court-player-node select-none ${isEditMode ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'}`}
      onPointerDown={(e) => {
        e.stopPropagation();
        onClick();
        if (isEditMode) {
          (e.currentTarget as any).setPointerCapture(e.pointerId);
        }
      }}
      onPointerMove={(e) => {
        if (!isEditMode) return;
        if ((e.currentTarget as any).hasPointerCapture(e.pointerId)) {
          if (!constraintsRef.current) return;
          const rect = constraintsRef.current.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) return;

          const x = ((e.clientX - rect.left) / rect.width) * 100;
          const y = ((e.clientY - rect.top) / rect.height) * 100;

          if (!isNaN(x) && !isNaN(y)) {
            onMove(
              Math.max(2, Math.min(98, x)), 
              Math.max(2, Math.min(98, y))
            );
          }
        }
      }}
      onPointerUp={(e) => {
        if (isEditMode) {
          (e.currentTarget as any).releasePointerCapture(e.pointerId);
        }
      }}
    >
      <button
        draggable="false"
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        className={`relative flex flex-col items-center transition-all ${selected ? 'scale-110' : 'opacity-90 hover:opacity-100'} select-none`}
      >
        <div 
          draggable="false"
          className={`w-12 h-12 md:w-16 md:h-16 rounded-full flex items-center justify-center font-black text-sm md:text-2xl border-2 md:border-4 transition-all shadow-2xl select-none ${
          selected ? 'bg-blue-600 border-white text-white rotate-12' : 'bg-white border-white/50 text-orange-600'
        } ${isEditMode ? 'border-blue-500/50 border-dashed' : ''}`}>
          {player.number}
        </div>
        <div 
          draggable="false"
          className={`mt-1 md:mt-2 px-2 py-0.5 md:px-3 md:py-1 rounded-full backdrop-blur-md shadow-lg transition-all select-none ${
          selected 
            ? 'bg-blue-600 text-white scale-110' 
            : 'bg-black/40 text-white border border-white/10'
        }`}>
          <span className="text-[9px] md:text-[11px] font-black uppercase tracking-wider whitespace-nowrap select-none">
            {player.name}
          </span>
        </div>
        {isEditMode && selected && (
          <div className="absolute -top-2 -right-2 w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center shadow-lg border-2 border-white animate-pulse">
            <Pencil size={10} className="text-white" />
          </div>
        )}
      </button>
    </div>
  );
}

function StatBox({ label, value, color, compact }: { label: string, value: string | number, color: string, compact?: boolean }) {
  const colorClasses: Record<string, string> = {
    blue: 'bg-blue-500/10 border-blue-500/20 text-blue-400',
    green: 'bg-green-500/10 border-green-500/20 text-green-400',
    red: 'bg-red-500/10 border-red-500/20 text-red-400',
    gray: 'bg-white/5 border-white/10 text-gray-400',
    orange: 'bg-orange-500/10 border-orange-500/20 text-orange-400',
    cyan: 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400',
  };

  return (
    <div className={`${colorClasses[color] || colorClasses.gray} ${compact ? 'p-1.5 rounded-xl min-h-[42px]' : 'p-2.5 rounded-2xl min-h-[54px]'} border flex flex-col items-center justify-center gap-0.5 shadow-sm`}>
      <p className={`${compact ? 'text-[7px]' : 'text-[9px]'} font-black uppercase tracking-tighter opacity-70 leading-none`}>{label}</p>
      <p className={`${compact ? 'text-xs' : 'text-base'} font-black text-white leading-none`}>{value || 0}</p>
    </div>
  );
}

function StatCounterButton({ 
  label, 
  value, 
  onIncrement, 
  onDecrement, 
  color = 'blue',
  disabled = false 
}: { 
  label: string, 
  value: number, 
  onIncrement: () => void, 
  onDecrement: () => void, 
  color?: 'blue' | 'red' | 'green' | 'orange' | 'cyan' | 'purple',
  disabled?: boolean
}) {
  const colorClasses = {
    blue: 'bg-blue-600',
    red: 'bg-red-600',
    green: 'bg-green-600',
    orange: 'bg-orange-600',
    cyan: 'bg-cyan-600',
    purple: 'bg-purple-600'
  };

  return (
    <div className="flex items-center h-16 rounded-2xl overflow-hidden border border-white/10 shadow-lg">
      <button 
        onClick={onDecrement}
        disabled={disabled || value === 0}
        className="w-12 h-full bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center text-white/50 hover:text-white transition-all border-r border-white/5"
      >
        <Minus size={16} />
      </button>
      <button 
        onClick={onIncrement}
        disabled={disabled}
        className={`flex-1 h-full ${colorClasses[color]} hover:opacity-90 disabled:bg-gray-800/50 disabled:text-gray-600 flex flex-col items-center justify-center gap-0.5 transition-all`}
      >
        <span className="text-[10px] font-black text-white/70 uppercase tracking-tighter leading-none">{label}</span>
        <span className="text-lg font-black text-white leading-none">{value}</span>
      </button>
      <button 
        onClick={onIncrement}
        disabled={disabled}
        className="w-12 h-full bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center text-white/50 hover:text-white transition-all border-l border-white/5"
      >
        <Plus size={16} />
      </button>
    </div>
  );
}

interface ActionButtonProps {
  key?: React.Key;
  cat: any;
  value: number;
  active?: boolean;
  disabled: boolean;
  onRecord: (delta: number) => void;
  small?: boolean;
}

const IconMap: Record<string, any> = {
  Trophy, Users, BarChart3, Plus, Minus, ChevronRight, ChevronLeft, ChevronUp, ChevronDown, RotateCcw, Save, Trash2, Home, Zap, Pencil, Check, Shield, Activity, User, LogOut, Settings, TrendingUp, TrendingDown, Copy, ShieldAlert, ArrowRight, LogIn, Globe, Lock, ArrowLeft, MapPin, Calendar, X, Bell, Medal, UserCircle, ShieldCheck, Flame, Sword, Target, CheckCircle2, AlertCircle, Star
};

function ActionButton({ cat, value, active, disabled, onRecord, small }: ActionButtonProps) {
  const IconComponent = IconMap[cat.icon] || Activity;

  return (
    <div className={`flex items-stretch ${disabled ? 'opacity-20 grayscale' : ''} shadow-lg rounded-xl overflow-hidden border border-white/5`}>
      {/* Minus Button */}
      <button
        disabled={disabled || value === 0}
        onClick={(e) => {
          e.stopPropagation();
          onRecord(-1);
        }}
        className={`w-8 ${small ? 'h-10' : 'h-12'} ${cat.color} hover:brightness-125 active:brightness-75 flex items-center justify-center transition-all border-r border-white/10`}
      >
        <Minus size={12} className="text-white/80" />
      </button>
      
      {/* Main Button (Label + Value + Increment) */}
      <motion.button
        whileTap={{ scale: 0.96 }}
        disabled={disabled}
        onClick={() => onRecord(1)}
        className={`flex-1 ${active ? 'bg-blue-600' : cat.color} text-white ${small ? 'h-10' : 'h-12'} flex flex-col items-center justify-center gap-0 transition-all hover:brightness-110 active:brightness-90 relative overflow-hidden`}
      >
        <div className="absolute right-[-5%] top-[-10%] opacity-20 rotate-12">
          <IconComponent size={small ? 24 : 32} />
        </div>
        <span className="font-black uppercase tracking-tighter text-center px-1 leading-none text-[9px] opacity-70 z-10">{cat.label}</span>
        <span className={`${small ? 'text-sm' : 'text-base'} font-black leading-none z-10`}>{value}</span>
      </motion.button>

      {/* Plus Button */}
      <button
        disabled={disabled}
        onClick={(e) => {
          e.stopPropagation();
          onRecord(1);
        }}
        className={`w-8 ${small ? 'h-10' : 'h-12'} ${cat.color} hover:brightness-125 active:brightness-75 flex items-center justify-center transition-all border-l border-white/10`}
      >
        <Plus size={12} className="text-white" />
      </button>
    </div>
  );
}
