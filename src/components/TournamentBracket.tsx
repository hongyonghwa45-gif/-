import React from 'react';
import { motion } from 'motion/react';
import { Trophy, Zap } from 'lucide-react';
import { League } from '../types';

interface TournamentBracketProps {
  league: League;
  allTeams: { id: string; name: string; logo?: string }[];
  isAdmin?: boolean;
  onSelectWinner?: (roundKey: keyof NonNullable<League['bracket']>, matchIdx: number, teamId: string) => void;
}

const TournamentBracket: React.FC<TournamentBracketProps> = ({ league, allTeams, isAdmin, onSelectWinner }) => {
  const bracket = league.bracket || {};
  const bracketSize = league.bracketSize || 0;
  
  const getTeamName = (id: string) => {
    if (!id) return 'TBD';
    return allTeams.find(t => t.id === id)?.name || 'Unknown';
  };

  const isWinner = (teamId: string, nextRound: string[] | undefined, matchIdx: number) => {
    if (!teamId || !nextRound) return false;
    // For most rounds, two teams from a match go to one slot in the next round
    // But our structure is: Match 1 (T1, T2) -> Next Round Slot X
    // Actually, in a standard bracket, Match 1 winner goes to Slot 1 of next round, Match 2 winner goes to Slot 2, etc.
    // Wait, our data structure is: roundOf16 (16 teams) -> quarterFinals (8 teams) -> semiFinals (4 teams) -> final (2 teams)
    // So Match 1 (R16[0], R16[1]) winner goes to QF[0]
    // Match 2 (R16[2], R16[3]) winner goes to QF[1]
    return nextRound[matchIdx] === teamId;
  };

  const MatchCard = ({ 
    team1, 
    team2, 
    title, 
    className = "", 
    isWinner1 = false, 
    isWinner2 = false,
    roundKey,
    matchIdx
  }: { 
    team1: string; 
    team2: string; 
    title?: string; 
    className?: string; 
    isWinner1?: boolean; 
    isWinner2?: boolean;
    roundKey?: keyof NonNullable<League['bracket']>;
    matchIdx?: number;
  }) => (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`relative z-10 ${className}`}
    >
      {title && (
        <div className="absolute -top-3 left-2 z-20">
          <span className="text-[7px] font-black text-orange-500 bg-[#0F1113] px-2 py-0.5 rounded-full border border-orange-500/30 shadow-[0_0_10px_rgba(234,88,12,0.2)] uppercase tracking-widest">
            {title}
          </span>
        </div>
      )}
      <div className={`bg-[#16181A] border rounded-xl overflow-hidden shadow-2xl w-36 group transition-all duration-500 ${isWinner1 || isWinner2 ? 'border-orange-500/40' : 'border-white/10 hover:border-orange-500/50'}`}>
        <div className="p-1.5 space-y-1">
          <div 
            onClick={() => isAdmin && onSelectWinner && roundKey && matchIdx !== undefined && team1 && onSelectWinner(roundKey, matchIdx, team1)}
            className={`flex items-center justify-between p-2 rounded-lg transition-all ${isWinner1 ? 'bg-orange-600/20' : 'bg-white/2'} ${isAdmin && team1 ? 'cursor-pointer hover:bg-orange-600/10' : 'cursor-default'} group-hover:bg-white/5`}
          >
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <div className={`w-5 h-5 rounded-md flex items-center justify-center text-[9px] font-black shadow-inner ${team1 ? 'bg-orange-600 text-white' : 'bg-white/5 text-gray-600'}`}>
                {team1 ? '1' : '?'}
              </div>
              <span className={`text-[11px] font-bold truncate ${!team1 ? 'text-gray-600 italic' : 'text-white'} ${isWinner1 ? 'text-orange-400' : ''}`}>
                {getTeamName(team1)}
              </span>
            </div>
            {isWinner1 ? (
              <Trophy size={10} className="text-orange-500" />
            ) : (
              isAdmin && team1 && (
                <span className="text-[7px] font-black text-orange-500 opacity-0 group-hover:opacity-100 transition-opacity bg-orange-500/10 px-1 rounded border border-orange-500/20">WIN</span>
              )
            )}
          </div>
          <div 
            onClick={() => isAdmin && onSelectWinner && roundKey && matchIdx !== undefined && team2 && onSelectWinner(roundKey, matchIdx, team2)}
            className={`flex items-center justify-between p-2 rounded-lg transition-all ${isWinner2 ? 'bg-orange-600/20' : 'bg-white/2'} ${isAdmin && team2 ? 'cursor-pointer hover:bg-orange-600/10' : 'cursor-default'} group-hover:bg-white/5`}
          >
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <div className={`w-5 h-5 rounded-md flex items-center justify-center text-[9px] font-black shadow-inner ${team2 ? 'bg-orange-600 text-white' : 'bg-white/5 text-gray-600'}`}>
                {team2 ? '2' : '?'}
              </div>
              <span className={`text-[11px] font-bold truncate ${!team2 ? 'text-gray-600 italic' : 'text-white'} ${isWinner2 ? 'text-orange-400' : ''}`}>
                {getTeamName(team2)}
              </span>
            </div>
            {isWinner2 ? (
              <Trophy size={10} className="text-orange-500" />
            ) : (
              isAdmin && team2 && (
                <span className="text-[7px] font-black text-orange-500 opacity-0 group-hover:opacity-100 transition-opacity bg-orange-500/10 px-1 rounded border border-orange-500/20">WIN</span>
              )
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );

  const SeedCard = ({ 
    team, 
    title, 
    className = "", 
    isWinner = false,
    roundKey,
    matchIdx
  }: { 
    team: string; 
    title?: string; 
    className?: string; 
    isWinner?: boolean;
    roundKey?: keyof NonNullable<League['bracket']>;
    matchIdx?: number;
  }) => (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`relative z-10 ${className}`}
    >
      {title && (
        <div className="absolute -top-3 left-2 z-20">
          <span className="text-[7px] font-black text-blue-400 bg-[#0F1113] px-2 py-0.5 rounded-full border border-blue-500/30 shadow-[0_0_10px_rgba(59,130,246,0.2)] uppercase tracking-widest">
            {title}
          </span>
        </div>
      )}
      <div className={`bg-[#16181A] border rounded-xl overflow-hidden shadow-2xl w-36 group transition-all duration-500 ${isWinner ? 'border-blue-500/40' : 'border-blue-500/20 hover:border-blue-500/50'}`}>
        <div className="p-1.5">
          <div 
            onClick={() => isAdmin && onSelectWinner && roundKey && matchIdx !== undefined && team && onSelectWinner(roundKey, matchIdx, team)}
            className={`flex items-center justify-between p-2 rounded-lg transition-all ${isWinner ? 'bg-blue-600/20' : 'bg-blue-600/5'} ${isAdmin && team ? 'cursor-pointer hover:bg-blue-600/10' : 'cursor-default'} group-hover:bg-blue-600/10`}
          >
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <div className={`w-5 h-5 rounded-md flex items-center justify-center text-[9px] font-black shadow-inner ${team ? 'bg-blue-600 text-white' : 'bg-white/5 text-gray-600'}`}>
                {team ? 'S' : '?'}
              </div>
              <span className={`text-[11px] font-bold truncate ${!team ? 'text-gray-600 italic' : 'text-white'} ${isWinner ? 'text-blue-400' : ''}`}>
                {getTeamName(team)}
              </span>
            </div>
            {isWinner ? (
              <Zap size={10} className="text-blue-400 animate-pulse" fill="currentColor" />
            ) : (
              isAdmin && team && (
                <span className="text-[7px] font-black text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity bg-blue-600/10 px-1 rounded border border-blue-500/20">WIN</span>
              )
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );

  const is16 = bracketSize === 16;
  const is12 = bracketSize === 12;
  const is8 = bracketSize === 8;
  const is6 = bracketSize === 6;
  const is4 = bracketSize === 4;

  const SLOT_H = 84;
  const CARD_H = 76;

  const getScaleValue = () => {
    if (is16) return 0.65;
    if (is12) return 0.75;
    if (is8 || is6) return 0.85;
    return 0.95;
  };

  const scale = getScaleValue();

  return (
    <div className="w-full overflow-x-auto custom-scrollbar pt-4 pb-16 bg-[#0F1113] rounded-[3rem] border border-white/5 shadow-inner">
      <div 
        className="min-w-max flex items-start justify-center gap-16 px-8 relative transition-all duration-500 origin-top"
        style={{ 
          zoom: scale
        } as any}
      >
        
        {/* Round 1 */}
        <div className="flex flex-col pt-6">
          <div className="text-center mb-8 h-8 flex items-center justify-center">
            <h3 className="text-[8px] font-black text-gray-500 uppercase tracking-[0.5em] bg-white/5 py-1 px-4 rounded-full inline-block border border-white/5">
              {is16 ? 'ROUND OF 16' : is12 ? 'ROUND OF 12' : is8 ? 'QUARTER FINALS' : is6 ? 'ROUND OF 6' : is4 ? 'SEMI FINALS' : 'START'}
            </h3>
          </div>
          <div className="flex flex-col">
            {is16 && bracket.roundOf16?.map((_, i, arr) => {
              if (i % 2 !== 0) return null;
              const matchIdx = i / 2;
              const vHeight = SLOT_H / 2;
              const t1 = arr[i] || '';
              const t2 = arr[i+1] || '';
              return (
                <div key={i} className="relative flex items-center justify-center" style={{ height: `${SLOT_H}px` }}>
                  <MatchCard 
                    team1={t1} 
                    team2={t2} 
                    title={`M${matchIdx + 1}`} 
                    isWinner1={isWinner(t1, bracket.quarterFinals, matchIdx)}
                    isWinner2={isWinner(t2, bracket.quarterFinals, matchIdx)}
                    roundKey="roundOf16"
                    matchIdx={matchIdx}
                  />
                  <div className="absolute left-full w-8 h-px bg-white/10" />
                  <div className={`absolute left-[calc(100%+32px)] w-px bg-white/10 ${matchIdx % 2 === 0 ? 'top-1/2' : 'bottom-1/2'}`} 
                       style={{ height: vHeight }} />
                  <div className={`absolute left-[calc(100%+32px)] w-8 h-px bg-white/10`} 
                       style={{ [matchIdx % 2 === 0 ? 'top' : 'bottom']: `calc(50% + ${vHeight}px)` }} />
                </div>
              );
            })}
            {is12 && [0, 1, 2, 3].map(i => {
              const t1 = bracket.roundOf12?.[i*2] || '';
              const t2 = bracket.roundOf12?.[i*2+1] || '';
              const seed = bracket.roundOf12?.[8+i] || '';
              const vHeight = SLOT_H / 2;
              return (
                <React.Fragment key={i}>
                  <div className="relative flex items-center justify-center" style={{ height: `${SLOT_H}px` }}>
                    <MatchCard 
                      team1={t1} 
                      team2={t2} 
                      title={`M${i+1}`} 
                      isWinner1={isWinner(t1, bracket.quarterFinals, i*2)}
                      isWinner2={isWinner(t2, bracket.quarterFinals, i*2)}
                      roundKey="roundOf12"
                      matchIdx={i}
                    />
                    <div className="absolute left-full w-8 h-px bg-white/10" />
                    <div className="absolute left-[calc(100%+32px)] w-px bg-white/10 top-1/2" style={{ height: vHeight }} />
                    <div className="absolute left-[calc(100%+32px)] w-8 h-px bg-white/10" style={{ top: `calc(50% + ${vHeight}px)` }} />
                  </div>
                  <div className="relative flex items-center justify-center" style={{ height: `${SLOT_H}px` }}>
                    <SeedCard 
                      team={seed} 
                      title={`SEED ${i+1}`} 
                      isWinner={isWinner(seed, bracket.quarterFinals, i*2+1)}
                      roundKey="roundOf12"
                      matchIdx={i + 4}
                    />
                    <div className="absolute left-full w-8 h-px bg-blue-500/20" />
                    <div className="absolute left-[calc(100%+32px)] w-px bg-blue-500/20 bottom-1/2" style={{ height: vHeight }} />
                  </div>
                </React.Fragment>
              );
            })}
            {is8 && bracket.quarterFinals?.map((_, i, arr) => {
              if (i % 2 !== 0) return null;
              const matchIdx = i / 2;
              const vHeight = SLOT_H / 2;
              const t1 = arr[i] || '';
              const t2 = arr[i+1] || '';
              return (
                <div key={i} className="relative flex items-center justify-center" style={{ height: `${SLOT_H}px` }}>
                  <MatchCard 
                    team1={t1} 
                    team2={t2} 
                    title={`QF${matchIdx + 1}`} 
                    isWinner1={isWinner(t1, bracket.semiFinals, matchIdx)}
                    isWinner2={isWinner(t2, bracket.semiFinals, matchIdx)}
                    roundKey="quarterFinals"
                    matchIdx={matchIdx}
                  />
                  <div className="absolute left-full w-8 h-px bg-white/10" />
                  <div className={`absolute left-[calc(100%+32px)] w-px bg-white/10 ${matchIdx % 2 === 0 ? 'top-1/2' : 'bottom-1/2'}`} 
                       style={{ height: vHeight }} />
                  <div className={`absolute left-[calc(100%+32px)] w-8 h-px bg-white/10`} 
                       style={{ [matchIdx % 2 === 0 ? 'top' : 'bottom']: `calc(50% + ${vHeight}px)` }} />
                </div>
              );
            })}
            {is6 && (
              <>
                <div className="relative flex items-center justify-center" style={{ height: `${SLOT_H}px` }}>
                  <MatchCard 
                    team1={bracket.roundOf6?.[0] || ''} 
                    team2={bracket.roundOf6?.[1] || ''} 
                    title="M1" 
                    isWinner1={isWinner(bracket.roundOf6?.[0] || '', bracket.semiFinals, 0)}
                    isWinner2={isWinner(bracket.roundOf6?.[1] || '', bracket.semiFinals, 0)}
                    roundKey="roundOf6"
                    matchIdx={0}
                  />
                  <div className="absolute left-full w-8 h-px bg-white/10" />
                  <div className="absolute left-[calc(100%+32px)] w-px bg-white/10 top-1/2" style={{ height: SLOT_H / 2 }} />
                  <div className="absolute left-[calc(100%+32px)] w-8 h-px bg-white/10" style={{ top: `calc(50% + ${SLOT_H / 2}px)` }} />
                </div>
                <div className="relative flex items-center justify-center" style={{ height: `${SLOT_H}px` }}>
                  <SeedCard 
                    team={bracket.roundOf6?.[4] || ''} 
                    title="SEED 1" 
                    isWinner={isWinner(bracket.roundOf6?.[4] || '', bracket.semiFinals, 1)}
                    roundKey="roundOf6"
                    matchIdx={2}
                  />
                  <div className="absolute left-full w-8 h-px bg-blue-500/20" />
                  <div className="absolute left-[calc(100%+32px)] w-px bg-blue-500/20 bottom-1/2" style={{ height: SLOT_H / 2 }} />
                </div>
                <div className="relative flex items-center justify-center" style={{ height: `${SLOT_H}px` }}>
                  <MatchCard 
                    team1={bracket.roundOf6?.[2] || ''} 
                    team2={bracket.roundOf6?.[3] || ''} 
                    title="M2" 
                    isWinner1={isWinner(bracket.roundOf6?.[2] || '', bracket.semiFinals, 2)}
                    isWinner2={isWinner(bracket.roundOf6?.[3] || '', bracket.semiFinals, 2)}
                    roundKey="roundOf6"
                    matchIdx={1}
                  />
                  <div className="absolute left-full w-8 h-px bg-white/10" />
                  <div className="absolute left-[calc(100%+32px)] w-px bg-white/10 top-1/2" style={{ height: SLOT_H / 2 }} />
                  <div className="absolute left-[calc(100%+32px)] w-8 h-px bg-white/10" style={{ top: `calc(50% + ${SLOT_H / 2}px)` }} />
                </div>
                <div className="relative flex items-center justify-center" style={{ height: `${SLOT_H}px` }}>
                  <SeedCard 
                    team={bracket.roundOf6?.[5] || ''} 
                    title="SEED 2" 
                    isWinner={isWinner(bracket.roundOf6?.[5] || '', bracket.semiFinals, 3)}
                    roundKey="roundOf6"
                    matchIdx={3}
                  />
                  <div className="absolute left-full w-8 h-px bg-blue-500/20" />
                  <div className="absolute left-[calc(100%+32px)] w-px bg-blue-500/20 bottom-1/2" style={{ height: SLOT_H / 2 }} />
                </div>
              </>
            )}
            {is4 && bracket.semiFinals?.map((_, i, arr) => {
              if (i % 2 !== 0) return null;
              const matchIdx = i / 2;
              const vHeight = SLOT_H / 2;
              const t1 = arr[i] || '';
              const t2 = arr[i+1] || '';
              return (
                <div key={i} className="relative flex items-center justify-center" style={{ height: `${SLOT_H}px` }}>
                  <MatchCard 
                    team1={t1} 
                    team2={t2} 
                    title={`SF${matchIdx + 1}`} 
                    isWinner1={isWinner(t1, bracket.final, matchIdx)}
                    isWinner2={isWinner(t2, bracket.final, matchIdx)}
                    roundKey="semiFinals"
                    matchIdx={matchIdx}
                  />
                  <div className="absolute left-full w-8 h-px bg-white/10" />
                  <div className={`absolute left-[calc(100%+32px)] w-px bg-white/10 ${matchIdx % 2 === 0 ? 'top-1/2' : 'bottom-1/2'}`} 
                       style={{ height: vHeight }} />
                  <div className={`absolute left-[calc(100%+32px)] w-8 h-px bg-white/10`} 
                       style={{ [matchIdx % 2 === 0 ? 'top' : 'bottom']: `calc(50% + ${vHeight}px)` }} />
                </div>
              );
            })}
          </div>
        </div>

        {/* Round 2 */}
        {(is16 || is12 || is8 || is6) && (
          <div className="flex flex-col pt-6">
            <div className="text-center mb-8 h-8 flex items-center justify-center">
              <h3 className="text-[8px] font-black text-gray-500 uppercase tracking-[0.5em] bg-white/5 py-1 px-4 rounded-full inline-block border border-white/5">
                {(is16 || is12) ? 'QUARTER FINALS' : 'SEMI FINALS'}
              </h3>
            </div>
            <div className="flex flex-col" style={{ paddingTop: `${SLOT_H - CARD_H/2}px`, gap: `${SLOT_H * 2 - CARD_H}px` }}>
            {((is16 || is12) ? (bracket.quarterFinals || []) : (bracket.semiFinals || [])).map((_, i, arr) => {
                if (i % 2 !== 0) return null;
                const matchIdx = i / 2;
                const vHeight = SLOT_H;
                const t1 = arr[i] || '';
                const t2 = arr[i+1] || '';
                const nextRound = (is16 || is12) ? bracket.semiFinals : bracket.final;
                const roundKey = (is16 || is12) ? 'quarterFinals' : 'semiFinals';
                return (
                  <div key={i} className="relative flex items-center justify-center" style={{ height: `${CARD_H}px` }}>
                    <MatchCard 
                      team1={t1} 
                      team2={t2} 
                      title={(is16 || is12) ? `QF${matchIdx + 1}` : `SF${matchIdx + 1}`}
                      isWinner1={isWinner(t1, nextRound, matchIdx)}
                      isWinner2={isWinner(t2, nextRound, matchIdx)}
                      roundKey={roundKey}
                      matchIdx={matchIdx}
                    />
                    <div className="absolute left-full w-8 h-px bg-white/10" />
                    <div className={`absolute left-[calc(100%+32px)] w-px bg-white/10 ${matchIdx % 2 === 0 ? 'top-1/2' : 'bottom-1/2'}`} 
                         style={{ height: vHeight }} />
                    <div className={`absolute left-[calc(100%+32px)] w-8 h-px bg-white/10`} 
                         style={{ [matchIdx % 2 === 0 ? 'top' : 'bottom']: `calc(50% + ${vHeight}px)` }} />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Round 3 (Only for 16/12) */}
        {(is16 || is12) && (
          <div className="flex flex-col pt-6">
            <div className="text-center mb-8 h-8 flex items-center justify-center">
              <h3 className="text-[8px] font-black text-gray-500 uppercase tracking-[0.5em] bg-white/5 py-1 px-4 rounded-full inline-block border border-white/5">SEMI FINALS</h3>
            </div>
            <div className="flex flex-col" style={{ paddingTop: `${SLOT_H * 2 - CARD_H/2}px`, gap: `${SLOT_H * 4 - CARD_H}px` }}>
              {[0, 1].map((i) => {
                const t1 = bracket.semiFinals?.[i*2] || '';
                const t2 = bracket.semiFinals?.[i*2+1] || '';
                const vHeight = SLOT_H * 2;
                return (
                  <div key={i} className="relative flex items-center justify-center" style={{ height: `${CARD_H}px` }}>
                    <MatchCard 
                      team1={t1} 
                      team2={t2} 
                      title={`SF${i+1}`}
                      isWinner1={isWinner(t1, bracket.final, i)}
                      isWinner2={isWinner(t2, bracket.final, i)}
                      roundKey="semiFinals"
                      matchIdx={i}
                    />
                    <div className="absolute left-full w-8 h-px bg-white/10" />
                    <div className={`absolute left-[calc(100%+32px)] w-px bg-white/10 ${i === 0 ? 'top-1/2' : 'bottom-1/2'}`} 
                         style={{ height: vHeight }} />
                    <div className={`absolute left-[calc(100%+32px)] w-8 h-px bg-white/10`} 
                         style={{ [i === 0 ? 'top' : 'bottom']: `calc(50% + ${vHeight}px)` }} />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Final Round */}
        <div className="flex flex-col pt-6">
          <div className="text-center mb-8 h-8 flex items-center justify-center">
            <h3 className="text-[8px] font-black text-orange-500 uppercase tracking-[0.5em] bg-orange-500/5 py-1 px-4 rounded-full inline-block border border-orange-500/10">
              GRAND FINAL
            </h3>
          </div>
          
          <div className="flex flex-col" style={{ 
            paddingTop: is16 || is12 ? `${SLOT_H * 4 - CARD_H/2}px` : 
                        is8 || is6 ? `${SLOT_H * 2 - CARD_H/2}px` : 
                        is4 ? `${SLOT_H - CARD_H/2}px` : '0px'
          }}>
            <div className="relative flex items-center justify-center">
              <div className="absolute -top-24 flex flex-col items-center pointer-events-none">
                <motion.div
                  animate={{ 
                    scale: [1, 1.1, 1],
                    rotate: [0, 5, -5, 0],
                    filter: ["drop-shadow(0 0 0px rgba(234,88,12,0))", "drop-shadow(0 0 20px rgba(234,88,12,0.4))", "drop-shadow(0 0 0px rgba(234,88,12,0))"]
                  }}
                  transition={{ duration: 4, repeat: Infinity }}
                  className="p-3 bg-orange-600/10 rounded-full border border-orange-500/20 mb-2"
                >
                  <Trophy className="text-orange-500" size={24} />
                </motion.div>
              </div>
              <MatchCard 
                team1={bracket.final?.[0] || ''} 
                team2={bracket.final?.[1] || ''} 
                title="FINAL"
                className="scale-110"
                isWinner1={bracket.winner === bracket.final?.[0] && !!bracket.winner}
                isWinner2={bracket.winner === bracket.final?.[1] && !!bracket.winner}
                roundKey="final"
                matchIdx={0}
              />
              {/* Line to Champion */}
              <div className="absolute left-full w-16 h-px bg-orange-500/30" />
            </div>
          </div>
        </div>

        {/* Champion Round */}
        <div className="flex flex-col pt-6">
          <div className="text-center mb-8 h-8 flex items-center justify-center">
            <h3 className="text-[8px] font-black text-orange-500 uppercase tracking-[0.5em] bg-orange-500/5 py-1 px-4 rounded-full inline-block border border-orange-500/10">
              CHAMPION
            </h3>
          </div>
          
          <div className="flex flex-col" style={{ 
            paddingTop: is16 || is12 ? `${SLOT_H * 4 - 60}px` : 
                        is8 || is6 ? `${SLOT_H * 2 - 60}px` : 
                        is4 ? `${SLOT_H - 60}px` : '0px'
          }}>
            <div className="text-center">
              <div className="text-[9px] font-black text-orange-500/60 uppercase tracking-[0.5em] mb-6 flex items-center justify-center gap-4">
                <div className="h-px w-8 bg-gradient-to-r from-transparent to-orange-500/30" />
                VICTOR
                <div className="h-px w-8 bg-gradient-to-l from-transparent to-orange-500/30" />
              </div>
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="relative group cursor-default"
              >
                <div className="absolute inset-0 bg-orange-600 blur-[80px] opacity-20 group-hover:opacity-40 transition-all duration-1000 animate-pulse" />
                <div className="relative px-12 py-5 bg-gradient-to-br from-[#1A1C1E] to-[#0A0A0A] rounded-[2.5rem] shadow-[0_30px_60px_rgba(0,0,0,0.6)] border border-orange-500/20 flex flex-col items-center gap-2 overflow-hidden">
                  <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-transparent via-orange-500 to-transparent opacity-70" />
                  <div className="absolute -right-4 -top-4 opacity-10 rotate-12">
                    <Trophy size={60} className="text-orange-500" />
                  </div>
                  <span className="text-2xl font-black text-white tracking-tighter drop-shadow-2xl">
                    {getTeamName(bracket.winner || '')}
                  </span>
                  <div className="flex items-center gap-2 text-[9px] font-black text-orange-500 uppercase tracking-[0.4em]">
                    <Zap size={10} fill="currentColor" className="animate-bounce" />
                    CHAMPION
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default TournamentBracket;
