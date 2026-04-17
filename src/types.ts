/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Line = 1 | 5 | 3;
export type SubPosition = 'L' | 'LC' | 'C' | 'RC' | 'R';

export interface Player {
  id: string;
  name: string;
  number: number;
  line: Line;
  subPos: SubPosition;
  x: number; // Percentage from left (0-100)
  y: number; // Percentage from top (0-100)
  onCourt: boolean;
  isPro?: boolean; // 선수출신 여부
  hasPaidFees?: boolean; // 회비 납부 여부
}

export interface Tournament {
  id: string;
  name: string;
  date: string;
}

export interface SetScore {
  setNumber: number;
  ourScore: number;
  opponentScore: number;
}

export interface Match {
  id: string;
  date: string;
  opponent: string;
  opponentTeamId?: string;
  tournamentId: string;
  leagueId?: string;
  setScores: SetScore[];
}

export interface StatRecord {
  id?: string;
  playerId: string;
  matchId: string;
  setNumber: number;
  
  // Attack
  attackKill: number;
  attackError: number;
  attackBlocked: number;
  attackRebound: number;
  
  // Serve
  serveAce: number;
  serveError: number;
  serveSuccess: number;
  
  // Blocking
  blockKill: number;
  blockSuccess: number;
  
  // Defense/Receive
  digSuccess: number;
  digFail: number;
  receiveExcellent: number;
  receiveSuccess: number;
  receiveFail: number;
  
  // Misc
  netError: number;
  lineOut: number;
  otherError: number;
  
  // Set
  setAssist: number;
  setError: number;

  // Clutch
  clutchPoints?: number; // Points scored after 20 points
}

export interface FormationPlayer {
  playerId: string;
  x: number;
  y: number;
  line: Line;
}

export interface Formation {
  id: string;
  name: string;
  players: FormationPlayer[];
}

export interface LeagueJoinRequest {
  teamId: string;
  teamName: string;
  playerIds: string[];
  playerNames: string[];
  requestedAt: string;
}

export interface League {
  id: string;
  name: string;
  location?: string;
  date?: string;
  time?: string;
  description: string;
  ownerId: string;
  createdAt: string;
  teamIds: string[];
  joinRequests?: string[];
  joinRequestsData?: { [teamId: string]: LeagueJoinRequest };
  teamsData?: { [teamId: string]: LeagueJoinRequest };
  status: 'active' | 'completed' | 'draft' | 'pending';
  type: 'league' | 'tournament';
  bracketSize?: number;
  groups?: { [key: string]: string[] };
  bracket?: {
    roundOf16?: string[];
    roundOf12?: string[];
    quarterFinals?: string[];
    roundOf6?: string[];
    semiFinals?: string[];
    final?: string[];
    winner?: string;
  };
}

export interface LeagueMatch {
  id: string;
  leagueId: string;
  date: string;
  time: string;
  homeTeamId: string;
  homeTeamName: string;
  awayTeamId: string;
  awayTeamName: string;
  status: 'scheduled' | 'completed';
  result?: {
    homeScore: number;
    awayScore: number;
  };
}

export interface Post {
  id: string;
  title: string;
  content: string;
  authorId: string;
  authorName: string;
  category: 'notice' | 'free';
  createdAt: string;
  views?: number;
}

export interface LeagueMatchRecord {
  id: string;
  leagueMatchId: string;
  teamId: string;
  playerId: string;
  playerName: string;
  setNumber: number;
  attackKill: number;
  attackError: number;
  attackBlocked: number;
  attackRebound: number;
  serveAce: number;
  serveError: number;
  serveSuccess: number;
  blockKill: number;
  blockSuccess: number;
  digSuccess: number;
  digFail: number;
  receiveExcellent: number;
  receiveSuccess: number;
  receiveFail: number;
  netError: number;
  lineOut: number;
  otherError: number;
  setAssist: number;
  setError: number;
}

export type StatKey = keyof Omit<StatRecord, 'playerId' | 'matchId' | 'setNumber'>;
